import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const origin = process.env.QQ_ORIGIN || process.env.SITE_ORIGIN || "http://127.0.0.1:3000";
const paths = (process.env.QQ_ROUTES || "/").split(",");
const site = process.env.QQ_SITE || "www";
const output = "artifacts/qq";
await mkdir(output, { recursive: true });
for (let i = 0; i < 60; i++) {
  try {
    const r = await fetch(origin + paths[0], { signal: AbortSignal.timeout(15000) });
    await r.body?.cancel();
    if (r.ok) break;
  } catch {}
  if (i === 59) throw new Error("Site not ready");
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
});
const report = { site, origin, nativeQQTested: false, checks: [] };
try {
  for (const route of paths)
    for (const width of [1440, 375, 320]) {
      const context = await browser.newContext({
        viewport: { width, height: 950 },
        reducedMotion: "reduce",
        ...(width < 700
          ? {
              userAgent:
                "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
            }
          : {}),
      });
      let page;
      const errors = [];
      try {
        await context.addInitScript(() => {
          window.__qqRequests = [];
          window.__qqClipboard = "";
          window.__qqDenyCopy = false;
          // Observe native-link attempts, not the icon's click. Prevent OS launches in QA.
          document.addEventListener(
            "click",
            (event) => {
              const link = event.target.closest?.("a[href]");
              if (link && /^(?:mqqapi|tencent):/.test(link.href)) {
                window.__qqRequests.push(link.href);
                event.preventDefault();
              }
            },
            true,
          );
          Object.defineProperty(navigator, "clipboard", {
            configurable: true,
            value: {
              writeText: async (text) => {
                if (window.__qqDenyCopy) throw new Error("Denied");
                window.__qqClipboard = text;
              },
            },
          });
        });
        page = await context.newPage();
        page.on("pageerror", (error) => errors.push(String(error)));
        const response = await page.goto(origin + route, {
          waitUntil: "domcontentloaded",
          timeout: 60000,
        });
        if (!response || !response.ok()) {
          const status = response ? response.status() : "no response";
          const finalUrl = response ? response.url() : origin + route;
          throw new Error(
            `QQ check failed for route "${route}" at width ${width}px: expected HTTP 2xx, received ${status} (${finalUrl})`,
          );
        }
        const header = page.locator("header.tb-header"),
          trigger = header.locator("[data-qq-trigger]"),
          panel = header.locator(".tb-qq-panel");
        await trigger.waitFor();
        assert.equal(await trigger.count(), 1);
        await page.waitForFunction(
          () => document.querySelector("[data-qq-trigger]")?.disabled === false,
        );
        assert.equal(
          await header.locator(".tb-socials").evaluate((node) => {
            const discord = [...node.children].find(
              (child) => child.getAttribute("title") === "Discord",
            );
            return Boolean(discord?.nextElementSibling?.querySelector("[data-qq-trigger]"));
          }),
          true,
          "QQ must immediately follow Discord",
        );
        for (const locale of ["zh", "en", "ja", "ko"]) {
          const language = locale === "zh" ? "zh-CN" : locale;
          const desktop = header.locator(".tb-header-row > .tb-language .tb-locale");
          if (await desktop.isVisible())
            await desktop.locator(`button[lang="${language}"]`).click();
          else {
            const menu = header.locator(".tb-menu");
            if (!(await menu.evaluate((node) => node.open))) await menu.locator("summary").click();
            await menu.locator(`button[lang="${language}"]`).click();
            if (await menu.evaluate((node) => node.open)) await menu.locator("summary").click();
          }
          const expected = {
            zh: "加入 Turboism QQ 群",
            en: "Join the Turboism QQ group",
            ja: "Turboism の QQ グループに参加",
            ko: "Turboism QQ 그룹 참여",
          }[locale];
          await page.waitForFunction(
            (label) =>
              document.querySelector("[data-qq-trigger]")?.getAttribute("aria-label") === label,
            expected,
          );
          const before = await page.evaluate(() => window.__qqRequests.length);
          const currentUrl = page.url();
          await trigger.click();
          await panel.waitFor({ state: "visible" });
          assert.equal(await trigger.evaluate((node) => node.tagName), "BUTTON");
          assert.equal(await trigger.getAttribute("href"), null);
          assert.equal(await trigger.getAttribute("aria-expanded"), "true");
          assert.equal(await panel.locator("[data-qq-number]").textContent(), "726739398");
          assert.equal(
            await panel.locator(".tb-qq-subtitle").textContent(),
            {
              zh: "Turboism QQ 交流群",
              en: "Turboism community on QQ",
              ja: "Turboism QQ コミュニティ",
              ko: "Turboism QQ 커뮤니티",
            }[locale],
          );
          assert.equal(await panel.locator("[data-qq-status]").textContent(), "");
          assert.equal(
            await page.evaluate(() => window.__qqRequests.length),
            before,
            "Opening the panel must not request QQ",
          );
          assert.equal(page.url(), currentUrl);
          assert.equal(
            await panel.locator("[data-qq-launch], [data-qq-close]").count(),
            0,
            "Panel offers no launch link or close button",
          );
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
            false,
          );
          const bounds = await panel.boundingBox();
          assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width);
          await panel.locator("[data-qq-copy]").click();
          await page.waitForFunction(() => window.__qqClipboard === "726739398");
          await page.waitForFunction(
            () => document.querySelector("[data-qq-status]")?.textContent.length > 0,
          );
          assert.equal(
            await page.evaluate(() => window.__qqRequests.length),
            before,
            "Copying must not request QQ",
          );
          await page.screenshot({
            path: `${output}/${site}-${route.replace(/[^a-z0-9]/gi, "_")}-${locale}-${width}.png`,
            fullPage: false,
          });
          await page.keyboard.press("Escape");
          assert.equal(await panel.isHidden(), true);
          assert.equal(await trigger.evaluate((node) => node === document.activeElement), true);
          for (const key of ["Enter", "Space"]) {
            await trigger.focus();
            await trigger.press(key);
            await panel.waitFor({ state: "visible" });
            assert.equal(
              await page.evaluate(() => window.__qqRequests.length),
              before,
              "Keyboard opening must not request QQ",
            );
            await page.keyboard.press("Escape");
          }
          await trigger.click();
          await page.mouse.click(4, 700);
          assert.equal(await panel.isHidden(), true);
          report.checks.push({
            route,
            width,
            locale,
            noLaunchLink: true,
            copy: true,
            keyboard: true,
            escape: true,
            close: true,
            layout: true,
          });
        }
        await trigger.click();
        await page.evaluate(() => {
          window.__qqDenyCopy = true;
        });
        await panel.locator("[data-qq-copy]").click();
        await page.waitForFunction(() => window.getSelection()?.toString() === "726739398");
        await page.mouse.click(4, 700);
        assert.equal(await panel.isHidden(), true);
        assert.deepEqual(errors, []);
      } catch (error) {
        const currentUrl = page ? page.url() : origin + route;
        const message = error instanceof Error ? error.message : String(error);
        const prefix = `QQ check failed for route "${route}" at width ${width}px`;
        const details = errors.length > 0 ? ` | pageerrors: ${JSON.stringify(errors)}` : "";
        if (message.startsWith(prefix)) {
          if (details) {
            throw new Error(`${message}${details}`, { cause: error });
          }
          throw error;
        }
        throw new Error(`${prefix} (url: ${currentUrl}): ${message}${details}`, { cause: error });
      } finally {
        await context.close();
      }
    }
} finally {
  await browser.close();
  await writeFile(output + "/report.json", JSON.stringify(report, null, 2));
}
console.log(
  JSON.stringify({ site, checks: report.checks.length, noLaunchLink: true, nativeQQTested: false }),
);
