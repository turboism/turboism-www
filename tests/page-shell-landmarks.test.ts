import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

function countMatches(source: string, pattern: RegExp): number {
  return [...source.matchAll(pattern)].length;
}

test("root layout defines a default and templated page title", () => {
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  const seo = readFileSync("src/lib/seo.ts", "utf8");
  assert.match(
    layout,
    /title:\s*\{[\s\S]*default:\s*SITE_NAME[\s\S]*template:\s*TITLE_TEMPLATE[\s\S]*\}/,
  );
  assert.match(seo, /export const SITE_NAME = siteConfig\.name;/);
  assert.match(seo, /export const TITLE_TEMPLATE = ['"]%s · Turboism['"];/);
  assert.equal(
    countMatches(layout, /<main\b/g),
    0,
    "RootLayout must not render <main> directly when pages own their shell",
  );
});

test("PageShell renders SiteHeader, a single main landmark, and SiteFooter", () => {
  const shell = readFileSync("src/components/page-shell.tsx", "utf8");
  assert.match(shell, /<SiteHeader\b/);
  assert.match(shell, /<SiteFooter\b/);
  assert.equal(countMatches(shell, /<main\b/g), 1);
  assert.equal(countMatches(shell, /<\/main>/g), 1);
});

test("/roadmap redirects permanently to /changelog and /changelog delegates to ChangelogPageView with unique titles and single h1", () => {
  const nextConfig = readFileSync("next.config.mjs", "utf8");
  assert.match(
    nextConfig,
    /source:\s*["']\/roadmap["'][\s\S]*destination:\s*["']\/changelog["'][\s\S]*permanent:\s*true/,
    "next.config.mjs must permanently redirect /roadmap to /changelog",
  );

  const changelogRoute = readFileSync("src/app/changelog/page.tsx", "utf8");
  assert.match(
    changelogRoute,
    /export const metadata:\s*Metadata\s*=\s*(?:buildPageMetadata\()?\s*\{[\s\S]*title:\s*["']Changelog["']/,
    'src/app/changelog/page.tsx must export route-specific metadata title "Changelog"',
  );
  assert.match(changelogRoute, /<ChangelogPageView\b/);

  const changelogView = readFileSync("src/components/changelog-page.tsx", "utf8");
  assert.match(changelogView, /<SiteHeader\b/);
  assert.match(changelogView, /<SiteFooter\b/);
  assert.equal(
    countMatches(changelogView, /<main\b/g),
    1,
    "ChangelogPageView must render exactly one <main>",
  );
  assert.equal(
    countMatches(changelogView, /<h1\b/g),
    1,
    "ChangelogPageView must render exactly one <h1>",
  );
});

test("/features renders a screen-reader-only localized h1 without a visible page heading", () => {
  const features = readFileSync("src/components/features-page.tsx", "utf8");
  assert.equal(countMatches(features, /<main\b/g), 1);
  assert.equal(countMatches(features, /<h1\b/g), 1);
  assert.match(features, /<h1 className="sr-only">\{text\.title\}<\/h1>/);
  assert.doesNotMatch(
    features,
    /\{text\.(?:eyebrow|lead)\}/,
    "the demo grid runs straight under the header, with no eyebrow or lead copy",
  );

  const mainStart = features.indexOf("<main");
  const h1Index = features.indexOf("<h1");
  assert.ok(mainStart !== -1 && h1Index > mainStart, "<h1> must appear inside <main>");

  const featuresCopy = readFileSync("src/components/features-copy.ts", "utf8");
  for (const locale of ["en", "zh", "ja", "ko"]) {
    assert.match(
      featuresCopy,
      new RegExp(`${locale}:\\s*\\{\\s*title:`),
      `FeaturesPage copy must define a title for ${locale}`,
    );
  }
});

test('route metadata titles do not duplicate the root "· Turboism" template suffix', () => {
  const routePages = [
    "src/app/features/page.tsx",
    "src/app/about/page.tsx",
    "src/app/sponsor/page.tsx",
    "src/app/privacy/page.tsx",
    "src/app/terms/page.tsx",
    "src/app/changelog/page.tsx",
  ];

  for (const file of routePages) {
    const source = readFileSync(file, "utf8");
    assert.doesNotMatch(
      source,
      /title:\s*['"][^'"]*· Turboism['"]/,
      `${file} should rely on root layout title template`,
    );
  }
});

test('SiteHeader only sets active="home" on "/" and leaves secondary routes inactive', () => {
  const header = readFileSync("src/components/site-header.tsx", "utf8");
  assert.match(header, /pathname === "\/"\s*\?\s*"home"/);
  assert.match(header, /:\s*undefined/);
});
