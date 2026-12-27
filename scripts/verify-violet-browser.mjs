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
      ["zh", "中文", "加速创作"],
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
      assert.equal(await page.locator(".vh-acp-tab").count(), 4);
      const geometry = await page.evaluate(() => {
        const h = document.querySelector("#violet-heading").getBoundingClientRect();
        const panel = document.querySelector(".vh-acp").getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          headingFits: h.left >= 0 && h.right <= innerWidth,
          panelFits: panel.width > 0 && panel.left >= -1 && panel.right <= innerWidth + 1,
        };
      });
      assert.equal(geometry.overflow, false, JSON.stringify({ width, locale, geometry }));
      assert.equal(geometry.headingFits, true);
      if (width >= 1024) assert.equal(geometry.panelFits, true);
      else assert.equal(geometry.panelFits, false, "the panel is hidden below 1024px");
      if (width >= 1024) {
        const firstTab = page.locator("#vh-tab-acp");
        // Locale switches keep the panel state, so pick the first tab before testing the keys.
        await firstTab.click();
        await firstTab.focus();
        await firstTab.press("ArrowRight");
        await page
          .waitForFunction(
            () => document.querySelector("#vh-tab-perf")?.getAttribute("aria-selected") === "true",
            undefined,
            { timeout: 4000 },
          )
          .catch(async () => {
            assert.fail(
              `${locale}/${width}: ArrowRight must move the panel selection, saw ${await page
                .locator("#vh-tab-acp")
                .getAttribute("aria-selected")}`,
            );
          });
      }
      assert.equal(await page.locator(".vh-actions .vh-primary").getAttribute("href"), "/download");
      assert.equal(
        await page.locator(".vh-compat a").getAttribute("href"),
        `/docs/${locale}/use/compatibility`,
      );
      const hitTargets = await page.evaluate(() =>
        [...document.querySelectorAll(".vh-actions a, .vh-compat a")].map((link) => {
          const rect = link.getClientRects()[0] ?? link.getBoundingClientRect();
          const hit = document.elementFromPoint(
            rect.left + rect.width / 2,
            rect.top + rect.height / 2,
          );
          return {
            href: link.getAttribute("href"),
            pointerEvents: getComputedStyle(link).pointerEvents,
            clickable: Boolean(hit && link.contains(hit)),
          };
        }),
      );
      assert.equal(hitTargets.length, 4, `${locale}/${width}: expected 4 hero links`);
      for (const target of hitTargets) {
        assert.notEqual(target.pointerEvents, "none", JSON.stringify({ locale, width, target }));
        assert.equal(target.clickable, true, JSON.stringify({ locale, width, target }));
      }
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
      const githubTitlePattern = {
        en: /^GitHub(?: \([\d,]+ stars?\))?$/,
        zh: /^GitHub(?: 仓库|（[\d,]+ 个星标）)$/,
        ja: /^GitHub(?: リポジトリ|（[\d,]+ スター）)$/,
        ko: /^GitHub(?: 저장소| \([\d,]+ 스타\))$/,
      }[locale];
      assert.match(
        (await page.locator(".tb-socials [data-tb-github]").getAttribute("title")) || "",
        githubTitlePattern,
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
