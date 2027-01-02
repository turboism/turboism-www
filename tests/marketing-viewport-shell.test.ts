import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const homePage = readFileSync("src/app/page.tsx", "utf8");
const homeCss = readFileSync("src/app/violet-home.css", "utf8");
const sponsorPage = readFileSync("src/components/sponsor-page.tsx", "utf8");
const sponsorCss = readFileSync("src/components/sponsor-page.module.css", "utf8");
const shellTsx = readFileSync("src/components/marketing-viewport-shell.tsx", "utf8");
const shellCss = readFileSync("src/components/marketing-viewport-shell.module.css", "utf8");
const verifyCrossSiteLive = readFileSync("scripts/verify-cross-site-live.mjs", "utf8");

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

test("both homepage and sponsor page render inside the shared MarketingViewportShell", () => {
  assert.match(shellTsx, /export function MarketingViewportShell/);
  assert.match(
    homePage,
    /import\s*\{\s*MarketingViewportShell\s*\}\s*from\s*'@\/components\/marketing-viewport-shell'/,
  );
  assert.match(homePage, /<MarketingViewportShell\b/);
  assert.match(
    sponsorPage,
    /import\s*\{\s*MarketingViewportShell\s*\}\s*from\s*'@\/components\/marketing-viewport-shell'/,
  );
  assert.match(sponsorPage, /<MarketingViewportShell\b/);
});

test("shared marketing viewport shell uses fluid min-height flex-column layout with horizontal clip only", () => {
  const css = stripComments(shellCss);
  assert.match(css, /min-height:\s*100dvh;/);
  assert.doesNotMatch(css, /--tb-announcement-height/);
  assert.match(css, /display:\s*flex/);
  assert.match(css, /flex-direction:\s*column/);
  assert.match(css, /overflow-x:\s*clip/);
  assert.match(css, /:global\(\.tb-footer\)[\s\S]*margin-top:\s*auto/);
  assert.doesNotMatch(css, /overflow:\s*(hidden|clip)/);
  assert.doesNotMatch(css, /max-height:\s*calc\(100dvh/);
});

test("neither marketing route locks html or body scroll or clips vertical viewport height", () => {
  for (const [label, rawCss] of [
    ["violet-home.css", homeCss],
    ["sponsor-page.module.css", sponsorCss],
    ["marketing-viewport-shell.module.css", shellCss],
  ] as const) {
    const css = stripComments(rawCss);
    assert.doesNotMatch(
      css,
      /(html|body)\s*:has\(/,
      `${label} must not lock html or body with :has(...) scroll rules`,
    );
    assert.doesNotMatch(
      css,
      /max-height:\s*calc\(100[sd]?vh/,
      `${label} must not clamp viewport max-height`,
    );
    assert.doesNotMatch(
      css,
      /overscroll-behavior:\s*none/,
      `${label} must not disable overscroll on marketing routes`,
    );
  }
  assert.doesNotMatch(stripComments(homeCss), /\.tb-homepage\s*\{[^}]*overflow:\s*(hidden|clip)/);
  assert.doesNotMatch(stripComments(homeCss), /\.tb-footer\s*\{[^}]*position:\s*absolute/);
});

test("homepage and sponsor page never hide .vh-compat, .vh-preview, .cardHint, or .more p", () => {
  const cleanHomeCss = stripComments(homeCss);
  const cleanSponsorCss = stripComments(sponsorCss);

  assert.doesNotMatch(cleanHomeCss, /\.vh-compat[^{]*\{[^}]*display:\s*none/);
  assert.doesNotMatch(cleanHomeCss, /\.vh-preview[^{]*\{[^}]*display:\s*none/);
  assert.doesNotMatch(cleanSponsorCss, /\.cardHint[^{]*\{[^}]*display:\s*none/);
  assert.doesNotMatch(cleanSponsorCss, /\.more\s+p[^{]*\{[^}]*display:\s*none/);
});

test("MarketingViewportShell provides a #main-content target paired with the shared BrandHeader skip link", () => {
  const brandShell = readFileSync("src/brand/shell.tsx", "utf8");
  const nav = JSON.parse(readFileSync("src/brand/navigation.json", "utf8"));
  assert.match(shellTsx, /<SiteHeader\b/);
  assert.match(shellTsx, /<main\s+id="main-content"\s+tabIndex=\{-1\}/);
  assert.doesNotMatch(shellTsx, /skipLink/);
  assert.match(brandShell, /skipHref = "#main-content"/);
  assert.match(brandShell, /className="tb-skip-link"/);
  for (const locale of ["en", "zh", "ja", "ko"]) {
    assert.ok(nav.labels[locale].skipToMain);
  }
});

test("homepage hero heading allows wrapping and the panel stacks cleanly on mobile", () => {
  const cleanHomeCss = stripComments(homeCss);
  assert.doesNotMatch(cleanHomeCss, /\.vh-copy\s+h1\s*\{[^}]*white-space:\s*nowrap/);
  assert.match(cleanHomeCss, /@media\s*\(max-width:\s*1023px\)/);
  assert.match(
    cleanHomeCss,
    /@media\s*\(max-width:\s*1023px\)\s*\{[^@]*\.vh-layout\s*\{\s*position:\s*static;\s*display:\s*block;/,
  );
  assert.match(
    cleanHomeCss,
    /@media\s*\(max-width:\s*1023px\)\s*\{[^@]*\.vh-acp\s*\{\s*display:\s*none;/,
  );
});

test("live cross-site mobile verification matches the scrollable fluid shell contract", () => {
  assert.doesNotMatch(
    verifyCrossSiteLive,
    /layout\.height\s*<=\s*844/,
    "verify-cross-site-live.mjs must not lock mobile homepage height to 844px",
  );
  assert.doesNotMatch(
    verifyCrossSiteLive,
    /Math\.abs\(layout\.y\s*-\s*422\)/,
    "verify-cross-site-live.mjs must not require vertical centering around 422px",
  );
  assert.match(
    verifyCrossSiteLive,
    /scrollWidth\s*<=\s*width\s*\+\s*1/,
    "verify-cross-site-live.mjs must assert no horizontal overflow on mobile",
  );
  assert.match(
    verifyCrossSiteLive,
    /overflowY[\s\S]*hidden/,
    "verify-cross-site-live.mjs must assert overflowY is not hidden",
  );
  assert.match(
    verifyCrossSiteLive,
    /Math\.abs\(layout\.x\s*-\s*width\s*\/\s*2\)\s*<=\s*2/,
    "verify-cross-site-live.mjs must assert horizontal centering of .vh-copy",
  );
  assert.match(
    verifyCrossSiteLive,
    /scrollHeight\s*>\s*layout\.innerHeight\s*\+\s*1/,
    "verify-cross-site-live.mjs must guard vertical scroll checks with scrollHeight > innerHeight + 1",
  );
  assert.match(
    verifyCrossSiteLive,
    /window\.scrollTo\(0,\s*0\)/,
    "verify-cross-site-live.mjs must reset scroll to (0, 0) after vertical scroll verification",
  );
});
