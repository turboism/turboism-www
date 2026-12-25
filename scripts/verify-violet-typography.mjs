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
async function focusByTab(page, selector, maxTabs = 80) {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  for (let step = 0; step < maxTabs; step += 1) {
    await page.keyboard.press("Tab");
    const reached = await page.evaluate(
      (target) => document.activeElement?.matches?.(target) ?? false,
      selector,
    );
    if (reached) return true;
  }
  return false;
}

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
          "加速创作",
        );
      }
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
          .catch(() => {});
        check(
          `${locale}/${width}: preview tab keyboard navigation`,
          await page.locator("#vh-tab-perf").getAttribute("aria-selected"),
          "true",
        );
        const focused = await page.locator("#vh-tab-perf").evaluate((node) => {
          const css = getComputedStyle(node);
          return {
            outline: css.outlineStyle,
          };
        });
        check(
          `${locale}/${width}: preview tab has visible keyboard focus outline`,
          focused.outline,
          "solid",
        );
        await page.locator("#vh-tab-perf").press("Home");
        await page
          .waitForFunction(
            () => document.querySelector("#vh-tab-acp")?.getAttribute("aria-selected") === "true",
            undefined,
            { timeout: 4000 },
          )
          .catch(() => {});
        check(
          `${locale}/${width}: preview tab Home reset`,
          await firstTab.getAttribute("aria-selected"),
          "true",
        );
      }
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
      check(
        `${locale}/${width}: download link is reachable by keyboard`,
        await focusByTab(page, ".vh-actions .vh-primary"),
        true,
      );
      check(
        `${locale}/${width}: download link still has keyboard focus outline`,
        await page
          .locator(".vh-actions .vh-primary")
          .evaluate((node) => getComputedStyle(node).outlineStyle),
        "solid",
      );
      await page.evaluate(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        window.scrollTo(0, 0);
      });
      await page.screenshot({ path: `${directory}/${locale}-${width}.png`, fullPage: true });
      const panelFocus = await page.evaluate(() => {
        const tab = document.querySelector(".vh-acp-tab[aria-selected='true']");
        return tab ? getComputedStyle(tab).outlineStyle : "none";
      });
      report.push({ locale, width, focused: width >= 1024 ? panelFocus : "hidden", fonts });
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
