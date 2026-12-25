import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const startServer = process.argv.includes("--start-server");
const origin =
  process.env.SITE_ORIGIN || (startServer ? "http://127.0.0.1:3107" : "http://127.0.0.1:3000");
const serverCommand = process.argv.includes("--production") ? ["start"] : ["dev", "--webpack"];
const server = startServer
  ? spawn(
      process.execPath,
      [
        require.resolve("next/dist/bin/next"),
        ...serverCommand,
        "--hostname",
        "127.0.0.1",
        "--port",
        new URL(origin).port,
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    )
  : null;
let serverLog = "";
server?.stdout.on("data", (chunk) => {
  serverLog = (serverLog + chunk).slice(-12000);
});
server?.stderr.on("data", (chunk) => {
  serverLog = (serverLog + chunk).slice(-12000);
});
const report = [];
let browser;
await mkdir("artifacts/mobile-home", { recursive: true });
try {
  for (let attempt = 0; attempt < 90; attempt++) {
    try {
      if ((await fetch(origin, { signal: AbortSignal.timeout(2000) })).ok) break;
    } catch {}
    if (attempt === 89 || (server && server.exitCode !== null))
      throw new Error(`Test server failed: ${serverLog}`);
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  });
  const locales = (process.env.HOME_LOCALES || "en,zh,ja,ko").split(",");
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [430, 932],
    [667, 375],
    [844, 390],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const errors = [];
    // Exercise the real QQ dialog without launching an external app during QA.
    await page.addInitScript(() => {
      document.addEventListener(
        "click",
        (event) => {
          if (event.target.closest?.("[data-qq-launch]")) event.preventDefault();
        },
        true,
      );
    });
    page.on("pageerror", (error) => errors.push(error.message));
    for (const locale of locales) {
      await page.context().addCookies([{ name: "turboism-language", value: locale, url: origin }]);
      await page.goto(origin, { waitUntil: "networkidle" });
      await page.waitForFunction(
        (lang) => document.documentElement.lang === (lang === "zh" ? "zh-CN" : lang),
        locale,
      );
      await page.evaluate(() => document.fonts.ready);
      const geometry = await page.evaluate(() => {
        const copy = document.querySelector(".vh-copy").getBoundingClientRect();
        const header = document.querySelector(".tb-header").getBoundingClientRect();
        const footer = document.querySelector(".tb-footer").getBoundingClientRect();
        const core = [
          ...document.querySelectorAll(".vh-copy h1, .vh-description, .vh-actions a"),
        ].map((node) => {
          const r = node.getBoundingClientRect();
          return {
            text: node.textContent,
            left: r.left,
            right: r.right,
            top: r.top,
            bottom: r.bottom,
          };
        });
        return {
          width: innerWidth,
          height: innerHeight,
          scrollWidth: document.documentElement.scrollWidth,
          scrollHeight: document.documentElement.scrollHeight,
          overflowY: getComputedStyle(document.documentElement).overflowY,
          centerX: copy.x + copy.width / 2,
          centerY: copy.y + copy.height / 2,
          headerBottom: header.bottom,
          footerTop: footer.top,
          core,
        };
      });
      report.push({ locale, width, height, ...geometry });
      await page.screenshot({
        path: `artifacts/mobile-home/${locale}-${width}x${height}.png`,
        fullPage: true,
      });
      assert.ok(
        geometry.scrollWidth <= width + 1,
        `Horizontal scroll: ${JSON.stringify(report.at(-1))}`,
      );
      assert.notEqual(
        geometry.overflowY,
        "hidden",
        "Homepage must not lock vertical document scroll",
      );
      assert.ok(Math.abs(geometry.centerX - width / 2) <= 2, "Core must be horizontally centered");
      for (const rect of geometry.core) {
        assert.ok(
          rect.left >= -1 && rect.right <= width + 1,
          `Clipped core: ${JSON.stringify(rect)}`,
        );
        assert.ok(
          rect.top >= geometry.headerBottom && rect.bottom <= geometry.footerTop,
          `Core overlaps chrome: ${JSON.stringify(rect)}`,
        );
      }
      await page.evaluate(() => window.scrollTo(100, 100));
      await page.mouse.wheel(100, 500);
      const [panX, panY] = await page.evaluate(() => [scrollX, scrollY]);
      assert.equal(panX, 0, "Homepage must not pan horizontally");
      if (geometry.scrollHeight > height + 1)
        assert.ok(
          panY > 0,
          "Homepage must allow vertical scrolling when content exceeds viewport height",
        );
      await page.evaluate(() => window.scrollTo(0, 0));
      const menuBefore = await page.locator(".tb-menu").evaluate((node) => node.open);
      await page.locator(".tb-menu summary").click();
      await page
        .locator(".tb-menu-panel")
        .waitFor({ state: "visible", timeout: 5000 })
        .catch(async (error) => {
          console.error({
            width,
            height,
            locale,
            menuBefore,
            after: await page.locator(".tb-menu").evaluate((node) => node.outerHTML),
          });
          throw error;
        });
      const menu = await page.locator(".tb-menu-panel").boundingBox();
      assert.ok(menu && menu.y + menu.height <= height + 1, "Mobile menu must fit the viewport");
      await page.locator(".tb-menu summary").click();
      await page.locator(".tb-menu-panel").waitFor({ state: "hidden" });
      await page.locator("[data-qq-trigger]:not([disabled])").click();
      assert.equal(await page.locator(".tb-qq-panel").isVisible(), true);
      const qq = await page.locator(".tb-qq-panel").boundingBox();
      assert.ok(
        qq && qq.x >= 0 && qq.x + qq.width <= width + 1 && qq.y + qq.height <= height + 1,
        "QQ dialog must fit the viewport",
      );
      await page.mouse.click(4, height - 4);
      assert.equal(
        await page.locator(".tb-qq-panel").isHidden(),
        true,
        "Clicking outside must close the QQ dialog",
      );
      assert.deepEqual(errors, []);
    }
    // Long content routes remain vertically scrollable without horizontal overflow.
    await page.goto(`${origin}/about`, { waitUntil: "networkidle" });
    const about = await page.evaluate(() => {
      window.scrollTo(0, 100);
      return { overflow: getComputedStyle(document.documentElement).overflowY, scroll: scrollY };
    });
    assert.notEqual(about.overflow, "hidden");
    if (height < 700) assert.ok(about.scroll > 0, "Content pages must remain scrollable");
    // The sponsor page uses the shared fluid viewport shell and remains vertically scrollable on small viewports.
    await page.goto(`${origin}/sponsor`, { waitUntil: "networkidle" });
    const sponsor = await page.evaluate(() => {
      window.scrollTo(0, 100);
      return {
        overflow: getComputedStyle(document.documentElement).overflowY,
        scrollX,
        scrollY,
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.documentElement.scrollHeight,
        height: innerHeight,
      };
    });
    assert.notEqual(
      sponsor.overflow,
      "hidden",
      "Sponsor page must not lock vertical document scroll",
    );
    assert.ok(
      sponsor.scrollWidth <= width + 1,
      `Sponsor horizontal scroll: ${JSON.stringify(sponsor)}`,
    );
    assert.equal(sponsor.scrollX, 0, "Sponsor page must not pan horizontally");
    if (sponsor.scrollHeight > sponsor.height + 1)
      assert.ok(
        sponsor.scrollY > 0,
        "Sponsor page must allow vertical scrolling when content exceeds viewport height",
      );
    await page.close();
  }
  console.log(
    `Passed ${report.length} mobile locale/viewport checks, including menu, QQ and content-page scroll isolation.`,
  );
  if (process.argv.includes("--suite")) {
    for (const script of [
      "scripts/verify-violet-browser.mjs",
      "scripts/verify-violet-typography.mjs",
      "scripts/verify-downloads-offline.mjs",
    ]) {
      await new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [script], {
          stdio: "inherit",
          env: { ...process.env, SITE_ORIGIN: origin },
        });
        child.once("error", reject);
        child.once("exit", (code) =>
          code === 0 ? resolve() : reject(new Error(`${script} exited with ${code}`)),
        );
      });
    }
  }
} finally {
  await browser?.close();
  if (server) {
    server.kill("SIGTERM");
    await Promise.race([
      new Promise((resolve) => server.once("exit", resolve)),
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);
    if (server.exitCode === null) server.kill("SIGKILL");
  }
  await writeFile("artifacts/mobile-home/report.json", JSON.stringify(report, null, 2));
  if (serverLog) await writeFile("artifacts/mobile-home/server.log", serverLog);
}
