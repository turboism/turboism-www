import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const origin = process.env.SITE_ORIGIN || "http://127.0.0.1:3000";
const directory = "artifacts/violet/typography";
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
});
const report = [];
const failures = [];
const check = (name, actual, expected = true) => {
  try {
    assert.deepEqual(actual, expected, name);
  } catch (error) {
    failures.push(error.message);
  }
};
try {
  for (const width of [1440, 375]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(origin, { waitUntil: "networkidle" });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("DOM.enable");
    await cdp.send("CSS.enable");
    for (const [locale, label, expectedFont] of [
      ["zh", "中文", "NotoSerifSC"],
      ["en", "EN", "Tinos"],
      ["ja", "日本語", "NotoSerifJP"],
    ]) {
      if (width < 1200) await page.locator(".tb-menu summary").click();
      const controls = page.locator(
        width < 1200 ? ".tb-menu-panel .tb-locale" : ".tb-header-row > .tb-language .tb-locale",
      );
      await controls.getByRole("button", { name: label, exact: true }).click();
      if (width < 1200) await page.locator(".tb-menu summary").click();
      await page.waitForFunction(
        (value) => document.querySelector(".violet-home")?.getAttribute("lang") === value,
        locale === "zh" ? "zh-CN" : locale,
      );
      await page.evaluate(() => document.fonts.ready);
      if (locale === "zh") {
        check(
          `${width}: removed supporting lead leaves no empty element`,
          await page.locator(".vh-lead").count(),
          0,
        );
        check(
          `${width}: Chinese description has no terminal full stops`,
          await page.locator(".vh-description").innerText(),
          "工具、插件与自动化",
        );
        check(
          `${width}: headline carries no terminal full stop`,
          await page.locator("#violet-heading").innerText(),
          "专注创作",
        );
      }
      const first = page.locator(".vh-word").first();
      await first.focus();
      // Keyboard input must precede sampling :focus-visible. Merely calling
      // focus() after a pointer interaction can hide the original rectangle.
      await first.press("ArrowRight");
      check(
        `${locale}/${width}: keyboard movement retained`,
        await first.getAttribute("data-x"),
        "12",
      );
      await first.press("Home");
      check(`${locale}/${width}: Home reset retained`, await first.getAttribute("data-x"), "0");
      const focused = await first.evaluate((node) => {
        const css = getComputedStyle(node),
          text = getComputedStyle(node.firstElementChild);
        return {
          border: css.borderTopWidth,
          outline: css.outlineStyle,
          shadow: css.boxShadow,
          decoration: text.textDecorationLine,
        };
      });
      check(`${locale}/${width}: no focus rectangle`, focused.outline, "none");
      check(`${locale}/${width}: no capability border`, focused.border, "0px");
      check(`${locale}/${width}: no capability shadow`, focused.shadow, "none");
      check(
        `${locale}/${width}: keyboard focus remains visible as underline`,
        focused.decoration.includes("underline"),
      );
      const root = (await cdp.send("DOM.getDocument")).root.nodeId;
      const heading = (
        await cdp.send("DOM.querySelector", { nodeId: root, selector: "#violet-heading em" })
      ).nodeId;
      const fonts = (await cdp.send("CSS.getPlatformFontsForNode", { nodeId: heading })).fonts;
      const normalized = (value) => value.replace(/[^a-z]/gi, "").toLowerCase();
      check(
        `${locale}/${width}: actual rendered display font is a downloaded webfont`,
        fonts.some(
          (font) =>
            font.isCustomFont &&
            font.glyphCount > 0 &&
            normalized(`${font.familyName} ${font.postScriptName}`).includes(
              normalized(expectedFont),
            ),
        ),
      );
      if (locale !== "en") {
        const wordNode = (
          await cdp.send("DOM.querySelector", { nodeId: root, selector: ".vh-word-0 span" })
        ).nodeId;
        const wordFonts = (await cdp.send("CSS.getPlatformFontsForNode", { nodeId: wordNode }))
          .fonts;
        check(
          `${locale}/${width}: capability uses the original serif family`,
          wordFonts.some(
            (font) =>
              font.isCustomFont &&
              normalized(`${font.familyName} ${font.postScriptName}`).includes(
                normalized(expectedFont),
              ),
          ),
        );
      }
      await page.locator(".vh-primary").focus();
      check(
        `${locale}/${width}: download link still has keyboard focus outline`,
        await page.locator(".vh-primary").evaluate((node) => getComputedStyle(node).outlineStyle),
        "solid",
      );
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        window.scrollTo(0, 0);
      });
      await page.screenshot({ path: `${directory}/${locale}-${width}.png`, fullPage: true });
      report.push({ locale, width, focused, fonts });
    }
    check(`width ${width}: no client errors`, errors, []);
    await page.close();
  }
} finally {
  await browser.close();
  await writeFile(`${directory}/report.json`, JSON.stringify({ report, failures }, null, 2));
}
for (const failure of failures) console.error(failure);
assert.equal(failures.length, 0, "Typography/focus regressions; see report.json");
console.log(`Passed ${report.length} real-browser webfont and focus workflows.`);
