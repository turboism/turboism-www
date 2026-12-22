import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const homePage = readFileSync('src/app/page.tsx', 'utf8');
const homeCss = readFileSync('src/app/violet-home.css', 'utf8');
const sponsorPage = readFileSync('src/components/sponsor-page.tsx', 'utf8');
const sponsorCss = readFileSync('src/components/sponsor-page.module.css', 'utf8');
const shellTsx = readFileSync('src/components/marketing-viewport-shell.tsx', 'utf8');
const shellCss = readFileSync('src/components/marketing-viewport-shell.module.css', 'utf8');

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

test('both homepage and sponsor page render inside the shared MarketingViewportShell', () => {
  assert.match(shellTsx, /export function MarketingViewportShell/);
  assert.match(homePage, /import\s*\{\s*MarketingViewportShell\s*\}\s*from\s*'@\/components\/marketing-viewport-shell'/);
  assert.match(homePage, /<MarketingViewportShell\b/);
  assert.match(sponsorPage, /import\s*\{\s*MarketingViewportShell\s*\}\s*from\s*'@\/components\/marketing-viewport-shell'/);
  assert.match(sponsorPage, /<MarketingViewportShell\b/);
});

test('shared marketing viewport shell uses fluid min-height flex-column layout with horizontal clip only', () => {
  const css = stripComments(shellCss);
  assert.match(css, /min-height:\s*calc\(100dvh - var\(--tb-announcement-height, 0px\)\)/);
  assert.match(css, /display:\s*flex/);
  assert.match(css, /flex-direction:\s*column/);
  assert.match(css, /overflow-x:\s*clip/);
  assert.match(css, /:global\(\.tb-footer\)[\s\S]*margin-top:\s*auto/);
  assert.doesNotMatch(css, /overflow:\s*(hidden|clip)/);
  assert.doesNotMatch(css, /max-height:\s*calc\(100dvh/);
});

test('neither marketing route locks html or body scroll or clips vertical viewport height', () => {
  for (const [label, rawCss] of [
    ['violet-home.css', homeCss],
    ['sponsor-page.module.css', sponsorCss],
    ['marketing-viewport-shell.module.css', shellCss],
  ] as const) {
    const css = stripComments(rawCss);
    assert.doesNotMatch(
      css,
      /(html|body)\s*:has\(/,
      `${label} must not lock html or body with :has(...) scroll rules`
    );
    assert.doesNotMatch(
      css,
      /max-height:\s*calc\(100[sd]?vh/,
      `${label} must not clamp viewport max-height`
    );
    assert.doesNotMatch(
      css,
      /overscroll-behavior:\s*none/,
      `${label} must not disable overscroll on marketing routes`
    );
  }
  assert.doesNotMatch(stripComments(homeCss), /\.tb-homepage\s*\{[^}]*overflow:\s*(hidden|clip)/);
  assert.doesNotMatch(stripComments(homeCss), /\.tb-footer\s*\{[^}]*position:\s*absolute/);
});

test('homepage and sponsor page never hide .vh-compat, .vh-field, .cardHint, or .more p', () => {
  const cleanHomeCss = stripComments(homeCss);
  const cleanSponsorCss = stripComments(sponsorCss);

  assert.doesNotMatch(cleanHomeCss, /\.vh-compat[^{]*\{[^}]*display:\s*none/);
  assert.doesNotMatch(cleanHomeCss, /\.vh-field[^{]*\{[^}]*display:\s*none/);
  assert.doesNotMatch(cleanHomeCss, /\.vh-word[^{]*\{[^}]*display:\s*none/);
  assert.doesNotMatch(cleanSponsorCss, /\.cardHint[^{]*\{[^}]*display:\s*none/);
  assert.doesNotMatch(cleanSponsorCss, /\.more\s+p[^{]*\{[^}]*display:\s*none/);
});

test('homepage hero heading allows wrapping and capability strip reflows in-flow on narrow or short viewports', () => {
  const cleanHomeCss = stripComments(homeCss);
  assert.doesNotMatch(cleanHomeCss, /\.vh-copy\s+h1\s*\{[^}]*white-space:\s*nowrap/);
  assert.match(cleanHomeCss, /@media\s*\(max-width:\s*1199px\)\s*,\s*\(max-height:\s*680px\)/);
  assert.match(cleanHomeCss, /\.vh-field\s*\{[^}]*position:\s*relative[^}]*display:\s*flex[^}]*flex-wrap:\s*wrap/);
});
