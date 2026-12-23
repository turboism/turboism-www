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
      assert.equal(await page.locator(".vh-word").count(), 21);
      const geometry = await page.evaluate(() => {
        const words = [...document.querySelectorAll(".vh-word span")].map((node) => ({
          text: node.textContent,
          rect: node.getBoundingClientRect().toJSON(),
        }));
        const collisions = [];
        for (let i = 0; i < words.length; i++)
          for (let j = i + 1; j < words.length; j++) {
            const a = words[i].rect,
              b = words[j].rect;
            if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
              collisions.push([words[i].text, words[j].text]);
          }
        const h = document.querySelector("#violet-heading").getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          collisions,
          outside: words
            .filter(({ rect: r }) => r.left < 0 || r.right > innerWidth)
            .map((x) => x.text),
          headingFits: h.left >= 0 && h.right <= innerWidth,
        };
      });
      assert.equal(geometry.overflow, false, JSON.stringify({ width, locale, geometry }));
      assert.equal(geometry.headingFits, true);
      assert.deepEqual(geometry.collisions, []);
      assert.deepEqual(geometry.outside, []);
      const first = page.locator(".vh-word").first();
      await first.focus();
      await first.press("ArrowRight");
      assert.equal(await first.getAttribute("data-x"), "12");
      await first.press("Home");
      assert.equal(await first.getAttribute("data-x"), "0");
      assert.equal(await page.locator(".vh-primary").getAttribute("href"), "/download");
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
