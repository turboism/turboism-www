/** Read-only public-site acceptance: no account, catalog or download mutations. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const origin = "https://turboism.dev";
const routes = [
  "/",
  "/docs",
  "/sdk/index.html",
  "/learn",
  "/plugins",
  "/thanks",
  "/download",
  "/sponsor",
  "/",
];
const report = [];
await mkdir("artifacts/cross-site-language", { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      reducedMotion: "reduce",
    });
    await context.addCookies([
      { name: "turboism-language", value: "zh", url: origin + "/" },
      { name: "turboism-language", value: "en", domain: ".turboism.dev", path: "/", secure: true },
      { name: "language-test-unrelated", value: "keep", url: origin + "/" },
    ]);
    const page = await context.newPage(),
      errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      for (const [index, path] of routes.entries()) {
        errors.length = 0;
        const sdk = path.includes("/sdk/");
        const response = await page.goto(origin + path, {
          waitUntil: "domcontentloaded",
          timeout: 45000,
        });
        assert.equal(response.status(), 200, `${path}: HTTP ${response.status()}`);
        const header = page.locator("header.tb-header").first();
        await header.waitFor();
        // The server-rendered header is clickable before React hydrates, and such clicks are lost. The QQ trigger is
        // enabled by the same mount effect (or static script) that makes the language controls live.
        await page.waitForFunction(
          () => document.querySelector("header.tb-header [data-qq-trigger]")?.disabled === false,
          null,
          { timeout: 30000 },
        );
        // Do not seed a fresh language per page: every destination must inherit
        // the preference selected on the preceding independently deployed site.
        if (index > 0)
          await page.waitForFunction(
            (sdk) =>
              sdk
                ? document.querySelector("[data-turboism-nav]")?.lang === "ko"
                : document.documentElement.lang === "ko",
            sdk,
            { timeout: 15000 },
          );
        for (const locale of ["ko", "en", "zh", "ja", "ko"]) {
          const lang = locale === "zh" ? "zh-CN" : locale;
          const desktop = header.locator(`.tb-header-row > .tb-language button[lang="${lang}"]`);
          let button = desktop;
          if (!(await desktop.isVisible())) {
            const menu = header.locator(".tb-menu");
            if (!(await menu.evaluate((node) => node.open))) await menu.locator("summary").click();
            button = header.locator(`.tb-menu-panel button[lang="${lang}"]`);
          }
          await button.click();
          await page.waitForFunction(
            ({ sdk, lang }) =>
              sdk
                ? document.querySelector("[data-turboism-nav]")?.lang === lang
                : document.documentElement.lang === lang,
            { sdk, lang },
            { timeout: 15000 },
          );
          if (path === "/docs")
            await page.waitForURL((url) => url.pathname.startsWith(`/docs/${locale}`));
          assert.ok(
            (await header.locator(`button[lang="${lang}"][aria-pressed=true]`).count()) > 0,
          );
          const cookies = (await context.cookies()).filter(
            (cookie) => cookie.name === "turboism-language",
          );
          assert.equal(cookies.length, 1, JSON.stringify(cookies));
          assert.equal(cookies[0].value, locale);
          assert.equal(cookies[0].domain, ".turboism.dev");
          assert.equal(cookies[0].path, "/");
          assert.equal(
            (await context.cookies()).find((cookie) => cookie.name === "language-test-unrelated")
              ?.value,
            "keep",
          );
          const menu = header.locator(".tb-menu");
          if (await menu.evaluate((node) => node.open)) await menu.locator("summary").click();
        }
        await page.reload({ waitUntil: "domcontentloaded" });
        await page.waitForFunction(
          (sdk) =>
            sdk
              ? document.querySelector("[data-turboism-nav]")?.lang === "ko"
              : document.documentElement.lang === "ko",
          sdk,
        );
        if (!sdk)
          await page.waitForFunction(() =>
            /[가-힣]/.test(
              [...document.querySelectorAll("main, [data-language-fallback]")]
                .map((node) => node.textContent)
                .join(" "),
            ),
          );
        if (path === "/download") {
          await page.locator("[data-release-notes]").waitFor({ timeout: 30000 });
          const notes = page.locator("[data-notes-language]");
          const language = await notes.getAttribute("data-notes-language");
          assert.ok(language === "ko" || language === "en");
          if (language === "ko") assert.match(await notes.textContent(), /[가-힣]/);
          else assert.match(await page.locator("[data-notes-fallback]").textContent(), /한국어/);
          assert.ok(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight));
        }
        if (path === "/" && width < 1200) {
          const layout = await page.evaluate(() => {
            const r = document.querySelector(".vh-copy").getBoundingClientRect();
            return {
              scrollWidth: document.documentElement.scrollWidth,
              scrollHeight: document.documentElement.scrollHeight,
              innerHeight: window.innerHeight,
              overflowY: getComputedStyle(document.documentElement).overflowY,
              x: r.x + r.width / 2,
            };
          });
          assert.ok(
            layout.scrollWidth <= width + 1,
            `Mobile horizontal scroll (${width}px): ${JSON.stringify(layout)}`,
          );
          assert.notEqual(
            layout.overflowY,
            "hidden",
            `Homepage must not lock vertical document scroll: ${JSON.stringify(layout)}`,
          );
          assert.ok(
            Math.abs(layout.x - width / 2) <= 2,
            `Homepage core must be horizontally centered (${width}px): ${JSON.stringify(layout)}`,
          );
          if (layout.scrollHeight > layout.innerHeight + 1) {
            await page.evaluate(() => window.scrollTo(100, 100));
            await page.mouse.wheel(100, 500);
            const [panX, panY] = await page.evaluate(() => [window.scrollX, window.scrollY]);
            assert.equal(
              panX,
              0,
              `Homepage must not pan horizontally: ${JSON.stringify({ panX, panY, layout })}`,
            );
            assert.ok(
              panY > 0,
              `Homepage must allow vertical scrolling when content exceeds viewport height: ${JSON.stringify({ panX, panY, layout })}`,
            );
            await page.evaluate(() => window.scrollTo(0, 0));
          }
        }
        assert.deepEqual(errors, [], `${path} has browser errors`);
        report.push({
          path,
          width,
          url: page.url(),
          inheritedFromPreviousSite: index > 0,
          switches: 5,
          reload: true,
          sharedCookieOnly: true,
          browserErrors: 0,
        });
        console.log("PUBLIC_LANGUAGE_PASS", JSON.stringify(report.at(-1)));
        await page.screenshot({
          path: `artifacts/cross-site-language/${width}-${index}.png`,
          fullPage: path !== "/learn",
        });
      }
    } catch (error) {
      const failure = { width, url: page.url(), error: error.message, browserErrors: errors };
      report.push(failure);
      console.error("PUBLIC_LANGUAGE_FAILURE", JSON.stringify(failure));
      await page
        .screenshot({ path: `artifacts/cross-site-language/failure-${width}.png` })
        .catch(() => {});
      throw error;
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await writeFile("artifacts/cross-site-language/report.json", JSON.stringify(report, null, 2));
}
console.log(
  `PASS ${report.length} public cross-site workflows: actual clicks, inherited preferences, reloads and scrollable mobile layout.`,
);
