import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
process.env.QQ_ROUTES ||= "/,/sponsor,/download";
await import("../src/brand/verify-qq.mjs");
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const origin = process.env.SITE_ORIGIN || "http://127.0.0.1:3000";
const descriptions = {
  en: "Tools, plugins, and automation.",
  zh: "工具、插件与自动化",
  ja: "ツール、プラグイン、そして自動化。",
  ko: "도구, 플러그인, 그리고 자동화.",
};
const removedSponsorLeads = {
  en: "Enjoy Turboism? Help it keep growing",
  zh: "喜欢 Turboism，也可以支持它继续生长",
  ja: "Turboism の成長を、一緒に支えませんか",
  ko: "Turboism이 마음에 드셨다면 성장을 함께 응원해 주세요",
};
const report = [];
await mkdir("artifacts/qq-explicit", { recursive: true });
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
});
try {
  for (const width of [1440, 390, 320])
    for (const locale of ["en", "zh", "ja", "ko"]) {
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        reducedMotion: "reduce",
      });
      await context.addCookies([{ name: "turboism-language", value: locale, url: origin }]);
      const page = await context.newPage(),
        errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(origin, { waitUntil: "networkidle" });
      await page.waitForFunction(
        (value) => document.documentElement.lang === value,
        locale === "zh" ? "zh-CN" : locale,
      );
      assert.equal(await page.locator(".vh-lead").count(), 0);
      assert.equal(await page.locator(".vh-description").innerText(), descriptions[locale]);
      assert.equal(await page.locator(".vh-description br").count(), 0);
      assert.equal(await page.locator(".vh-actions a").count(), 3);
      await page.screenshot({ path: `artifacts/qq-explicit/home-${locale}-${width}.png` });
      await page.goto(origin + "/sponsor", { waitUntil: "networkidle" });
      await page.waitForFunction(
        (value) => document.documentElement.lang === value,
        locale === "zh" ? "zh-CN" : locale,
      );
      const main = page.locator("main");
      const hero = page.locator('section[aria-labelledby="sponsor-title"]');
      assert.equal(await hero.locator('a[href="/thanks"]').count(), 0);
      assert.equal(
        await hero.locator("p").count(),
        1,
        "Explanation only; no eyebrow or tagline paragraph",
      );
      assert.equal(await hero.getByText(removedSponsorLeads[locale], { exact: true }).count(), 0);
      assert.ok(
        (await hero.locator("h1 + p").innerText()).trim(),
        "The explanation must immediately follow the title",
      );
      assert.equal(await hero.locator("h1").innerText(), "Help!");
      assert.ok((await hero.innerText()).includes("And I do appreciate you being round."));
      assert.equal(
        await main
          .locator('a[data-platform="afdian"][href="https://ifdian.net/a/raintrap341"]')
          .count(),
        1,
      );
      assert.equal(
        await main.locator('a[data-platform="kofi"][href="https://ko-fi.com/raintrap341"]').count(),
        1,
      );
      assert.equal(
        await main
          .locator('a[data-platform="unifans"][href="https://app.unifans.io/c/raintrap341"]')
          .count(),
        1,
      );
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
      );
      await page.screenshot({
        path: `artifacts/qq-explicit/sponsor-${locale}-${width}.png`,
        fullPage: true,
      });
      assert.deepEqual(errors, []);
      report.push({ width, locale, homepageCopy: true, sponsorCopy: true });
      await context.close();
    }
} finally {
  await browser.close();
  await writeFile("artifacts/qq-explicit/report.json", JSON.stringify(report, null, 2));
}
console.log(
  `Verified ${report.length} homepage/sponsor copy workflows in addition to explicit QQ interactions.`,
);
