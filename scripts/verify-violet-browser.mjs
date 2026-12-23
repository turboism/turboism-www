import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const origin = process.env.SITE_ORIGIN || "http://127.0.0.1:3000";
await mkdir("artifacts/violet", { recursive: true });
for (let attempt = 0; attempt < 60; attempt++) {
  try {
    if ((await fetch(origin)).ok) break;
  } catch {}
  if (attempt === 59) throw new Error("Preview did not start");
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
});
const report = [];
try {
  for (const width of [1440, 1280, 375, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(origin, { waitUntil: "networkidle" });
    for (const [locale, label, title] of [
      ["en", "EN", "Just create"],
      ["zh", "中文", "专注创作"],
      ["ja", "日本語", "創作に集中"],
      ["ko", "한국어", "창작에 집중"],
    ]) {
      const mobile = width < 1200;
      if (mobile) await page.locator(".tb-menu summary").click();
      const controls = page.locator(
        mobile ? ".tb-menu-panel .tb-locale" : ".tb-header-row > .tb-language .tb-locale",
      );
      await controls.getByRole("button", { name: label, exact: true }).click();
      if (mobile) await page.locator(".tb-menu summary").click();
      await page.waitForFunction(
        (expected) => document.querySelector("#violet-heading")?.textContent === expected,
        title,
      );
      assert.equal(await page.locator(".vh-tab").count(), 3);
      assert.equal(await page.locator(".vh-section").count(), 3);
      const geometry = await page.evaluate(() => {
        const h = document.querySelector("#violet-heading").getBoundingClientRect();
        const preview = document.querySelector(".vh-preview").getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          headingFits: h.left >= 0 && h.right <= innerWidth,
          previewFits: preview.left >= -1 && preview.right <= innerWidth + 1,
        };
      });
      assert.equal(geometry.overflow, false, JSON.stringify({ width, locale, geometry }));
      assert.equal(geometry.headingFits, true);
      assert.equal(geometry.previewFits, true);
      const firstTab = page.locator('.vh-tab[data-tab="workflow"]');
      await firstTab.focus();
      await firstTab.press("ArrowRight");
      assert.equal(
        await page.locator('.vh-tab[data-tab="performance"]').getAttribute("aria-selected"),
        "true",
      );
      await page.locator('.vh-tab[data-tab="performance"]').press("Home");
      assert.equal(await firstTab.getAttribute("aria-selected"), "true");
      assert.equal(await page.locator(".vh-actions .vh-primary").getAttribute("href"), "/download");
      assert.equal(
        await page.locator(".vh-compat a").getAttribute("href"),
        `/docs/${locale}/use/compatibility`,
      );
      assert.deepEqual(
        await page
          .locator(".tb-socials")
          .evaluate((n) =>
            [...n.children].map((el) =>
              el.querySelector("[data-qq-trigger]")
                ? "QQ"
                : el.hasAttribute("data-tb-github")
                  ? "GitHub"
                  : el.getAttribute("title"),
            ),
          ),
        ["Discord", "QQ", "GitHub"],
      );
      assert.match(
        (await page.locator(".tb-socials [data-tb-github]").getAttribute("title")) || "",
        /^GitHub(?: \([\d,]+ stars\))?$/,
      );
      assert.equal(await page.locator(".tb-socials [data-qq-trigger]").count(), 1);
      await page.screenshot({ path: `artifacts/violet/${locale}-${width}.png`, fullPage: true });
      report.push({ locale, width, ...geometry });
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
  await writeFile("artifacts/violet/report.json", JSON.stringify(report, null, 2));
}
console.log(
  `Passed ${report.length} responsive language/keyboard workflows in the production Next.js build.`,
);
