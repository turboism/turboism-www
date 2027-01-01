import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const bannerSource = readFileSync(
  new URL("../src/brand/announcement-banner.tsx", import.meta.url),
  "utf8",
);
const brandCss = readFileSync(new URL("../src/brand/brand.css", import.meta.url), "utf8");
const violetHomeCss = readFileSync(new URL("../src/app/violet-home.css", import.meta.url), "utf8");
const violetHeroSource = readFileSync(
  new URL("../src/components/violet-hero.tsx", import.meta.url),
  "utf8",
);
const sponsorCss = readFileSync(
  new URL("../src/components/sponsor-page.module.css", import.meta.url),
  "utf8",
);
const sponsorStubSource = readFileSync(
  new URL("../src/components/sponsor-ticket-stub.tsx", import.meta.url),
  "utf8",
);

test('AnnouncementBanner renders a keyboard-operable pause toggle separated from role="status" with localized labels', () => {
  assert.match(bannerSource, /type="button"/);
  assert.doesNotMatch(bannerSource, /aria-pressed/);
  assert.match(bannerSource, /aria-label=\{toggleLabel\}/);
  assert.match(bannerSource, /title=\{toggleLabel\}/);
  assert.match(bannerSource, /data-paused=\{paused\}/);
  assert.doesNotMatch(bannerSource, /<style>/);
  assert.match(brandCss, /\.tb-announcement\[data-paused=true\] \.tb-announcement-toggle/);
  assert.match(brandCss, /\.tb-announcement\[data-paused=true\] \.tb-announcement-track/);
  assert.match(brandCss, /animation-play-state:paused/);
  assert.match(brandCss, /\.tb-announcement-toggle:focus-visible\{outline:/);

  // Button must live outside the role="status" container so toggling does not re-announce the banner text.
  const statusIdx = bannerSource.indexOf('className="tb-announcement-viewport" role="status"');
  const statusCloseIdx = bannerSource.indexOf("</div>", statusIdx);
  const buttonIdx = bannerSource.indexOf("<button", statusIdx);
  assert.ok(statusIdx > -1, 'role="status" must be on the viewport container');
  assert.ok(
    statusCloseIdx > statusIdx && buttonIdx > statusCloseIdx,
    'pause button must be outside the role="status" live region',
  );

  // Localized pause and resume labels in en, zh, ja, ko.
  for (const locale of ["en", "zh", "ja", "ko"]) {
    assert.match(
      bannerSource,
      new RegExp(
        `${locale}:\\s*\\{\\s*pause:\\s*["'][^"']+["'],\\s*resume:\\s*["'][^"']+["']\\s*\\}`,
      ),
    );
  }

  // Preserves reduced-motion handling with multi-line wrapping and zero-CLS offset sync.
  assert.match(brandCss, /@media\(prefers-reduced-motion:reduce\)\{\.tb-announcement,/);
  assert.doesNotMatch(brandCss, /overflow-x:\s*auto/);
  assert.match(brandCss, /white-space:normal;overflow-wrap:anywhere/);
  assert.doesNotMatch(brandCss, /body:has\(\.tb-announcement\)/);
  assert.doesNotMatch(bannerSource, /body:has\(\.tb-announcement\)/);
  assert.match(brandCss, /:root:has\(\.tb-announcement\)\{--tb-announcement-offset:28px\}/);
  assert.match(bannerSource, /--tb-announcement-offset/);
});

test("VioletHero renders immediately visible on SSR without infinite animations and respects prefers-reduced-motion", () => {
  assert.doesNotMatch(violetHomeCss, /vh-action-float/);
  assert.doesNotMatch(violetHomeCss, /\binfinite\b/);
  assert.match(violetHomeCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.doesNotMatch(
    violetHeroSource,
    /initial=\{\{\s*opacity:\s*0/,
    "Hero headline, description, and CTA must render at opacity: 1 on SSR to avoid blocking LCP",
  );
  assert.doesNotMatch(
    violetHeroSource,
    /import\s*\{[^}]*\bm\b[^}]*\}\s*from\s*['"]motion\/react['"]/,
    "VioletHero must not depend on Framer Motion runtime on initial paint",
  );
});

test("SponsorPage removes infinite sponsorFloat animation and keeps reduced-motion override", () => {
  assert.doesNotMatch(sponsorCss, /sponsorFloat/);
  assert.doesNotMatch(sponsorCss, /\.platformItem\s*\{[^}]*\binfinite\b/);
  assert.match(
    sponsorCss,
    /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.platformItem\s*\{\s*animation:\s*none;/,
  );
});

test("SponsorPage ticket stub stops hover/focus motion after settling without infinite CSS or rAF loops", () => {
  assert.doesNotMatch(sponsorCss, /goldRimShimmer/);
  assert.doesNotMatch(sponsorCss, /\binfinite\b/);
  assert.doesNotMatch(sponsorStubSource, /BREATH_FREQUENCY|BREATH_AMPLITUDE/);
  assert.doesNotMatch(
    sponsorStubSource,
    /state\.hoverPeek\s*>\s*HOVER_SETTLE_EPSILON\s*\|\|\s*state\.isHovered/,
  );
  assert.match(
    sponsorStubSource,
    /const settled = Math\.abs\(state\.targetHoverPeek - state\.hoverPeek\) < HOVER_SETTLE_EPSILON;/,
  );
  assert.match(sponsorStubSource, /if \(settled\) \{\s*state\.rafId = null;\s*\}/);
});

test('Split Motion providers enforce reducedMotion="user", scope to motion routes, and avoid nesting', () => {
  const rootLayout = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");
  const motionProvider = readFileSync(
    new URL("../src/components/motion/motion-provider.tsx", import.meta.url),
    "utf8",
  );
  const layoutMotionProvider = readFileSync(
    new URL("../src/components/motion/layout-motion-provider.tsx", import.meta.url),
    "utf8",
  );
  const domAnimationModule = readFileSync(
    new URL("../src/components/motion/dom-animation.ts", import.meta.url),
    "utf8",
  );
  const domMaxModule = readFileSync(
    new URL("../src/components/motion/dom-max.ts", import.meta.url),
    "utf8",
  );
  const downloadSource = readFileSync(
    new URL("../src/components/download-page.tsx", import.meta.url),
    "utf8",
  );
  const changelogSource = readFileSync(
    new URL("../src/components/changelog-page.tsx", import.meta.url),
    "utf8",
  );
  const borderBeamCss = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
  const dialogSource = readFileSync(
    new URL("../src/components/ui/dialog.tsx", import.meta.url),
    "utf8",
  );

  // RootLayout must not wrap the site in a global Motion provider or import domMax.
  assert.doesNotMatch(rootLayout, /MotionProvider/);
  assert.doesNotMatch(rootLayout, /LayoutMotionProvider/);
  assert.doesNotMatch(rootLayout, /\bdomMax\b/);

  // Feature bundles are split into dom-animation.ts and dom-max.ts; legacy motion-features.ts is removed.
  assert.equal(
    existsSync(new URL("../src/components/motion/motion-features.ts", import.meta.url)),
    false,
    "Legacy shared motion-features.ts must be removed",
  );
  assert.match(
    domAnimationModule,
    /import\s*\{\s*domAnimation\s*\}\s*from\s*["']motion\/react["']/,
  );
  assert.match(domAnimationModule, /export\s+default\s+domAnimation/);
  assert.match(domMaxModule, /import\s*\{\s*domMax\s*\}\s*from\s*["']motion\/react["']/);
  assert.match(domMaxModule, /export\s+default\s+domMax/);

  // MotionProvider loads ./dom-animation with reducedMotion="user" and fallback.
  assert.match(motionProvider, /<MotionConfig\s+reducedMotion="user">/);
  assert.doesNotMatch(
    motionProvider,
    /import\s*\{[^}]*\bdomMax\b[^}]*\}\s*from\s*["']motion\/react["']/,
    "MotionProvider must not synchronously import domMax on first paint",
  );
  assert.doesNotMatch(motionProvider, /\.\/dom-max|\.\/motion-features/);
  assert.match(motionProvider, /import\(["']\.\/dom-animation["']\)/);
  assert.match(motionProvider, /\.catch\(\(\) => UNAVAILABLE_FEATURES\)/);
  assert.match(motionProvider, /<LazyMotion\s+features=\{loadFeatures\}\s+strict>/);

  // LayoutMotionProvider is standalone: loads ./dom-max with reducedMotion="user" and fallback.
  assert.match(layoutMotionProvider, /<MotionConfig\s+reducedMotion="user">/);
  assert.doesNotMatch(
    layoutMotionProvider,
    /import\s*\{[^}]*\bdomMax\b[^}]*\}\s*from\s*["']motion\/react["']/,
    "LayoutMotionProvider must not synchronously import domMax on first paint",
  );
  assert.doesNotMatch(layoutMotionProvider, /\.\/dom-animation|\.\/motion-features/);
  assert.match(layoutMotionProvider, /import\(["']\.\/dom-max["']\)/);
  assert.match(layoutMotionProvider, /\.catch\(\(\) => UNAVAILABLE_FEATURES\)/);
  assert.match(layoutMotionProvider, /<LazyMotion\s+features=\{loadFeatures\}\s+strict>/);

  // Route entrypoints mount a single provider matching their feature needs.
  const basicMotionRoutes = [
    ["../src/app/about/page.tsx", "../src/components/about-page.tsx"],
    ["../src/app/sponsor/page.tsx", "../src/components/sponsor-page.tsx"],
  ] as const;

  for (const [routePath, componentPath] of basicMotionRoutes) {
    const routeSource = readFileSync(new URL(routePath, import.meta.url), "utf8");
    const componentSource = readFileSync(new URL(componentPath, import.meta.url), "utf8");
    assert.match(
      componentSource,
      /from\s+["']motion\/react["']/,
      `${componentPath} is expected to use motion/react`,
    );
    assert.equal(
      routeSource.match(/<MotionProvider>/g)?.length ?? 0,
      1,
      `${routePath} must mount exactly one MotionProvider`,
    );
    assert.doesNotMatch(
      routeSource,
      /<LayoutMotionProvider>/,
      `${routePath} must not mount LayoutMotionProvider`,
    );
    assert.doesNotMatch(
      componentSource,
      /<(?:Layout)?MotionProvider>/,
      `${componentPath} must not nest a Motion provider`,
    );
  }

  const layoutMotionRoutes = [
    ["../src/app/changelog/page.tsx", "../src/components/changelog-page.tsx"],
    ["../src/app/download/page.tsx", "../src/components/download-page.tsx"],
  ] as const;

  for (const [routePath, componentPath] of layoutMotionRoutes) {
    const routeSource = readFileSync(new URL(routePath, import.meta.url), "utf8");
    const componentSource = readFileSync(new URL(componentPath, import.meta.url), "utf8");
    assert.match(
      componentSource,
      /from\s+["']motion\/react["']/,
      `${componentPath} is expected to use motion/react`,
    );
    assert.equal(
      routeSource.match(/<LayoutMotionProvider>/g)?.length ?? 0,
      1,
      `${routePath} must mount exactly one LayoutMotionProvider`,
    );
    assert.doesNotMatch(
      routeSource,
      /<MotionProvider>/,
      `${routePath} must not nest MotionProvider with LayoutMotionProvider`,
    );
    assert.doesNotMatch(
      componentSource,
      /<(?:Layout)?MotionProvider>/,
      `${componentPath} must not mount an inner Motion provider`,
    );
  }

  // Static routes must not import motion/react or mount any Motion provider.
  const staticRoutes = [
    "../src/app/page.tsx",
    "../src/app/privacy/page.tsx",
    "../src/app/terms/page.tsx",
  ] as const;

  for (const routePath of staticRoutes) {
    const routeSource = readFileSync(new URL(routePath, import.meta.url), "utf8");
    assert.doesNotMatch(
      routeSource,
      /motion\/react|MotionProvider|LayoutMotionProvider/,
      `${routePath} must stay free of Motion runtime imports and providers`,
    );
  }

  assert.doesNotMatch(downloadSource, /<LayoutMotionProvider>/);
  assert.doesNotMatch(changelogSource, /<LayoutMotionProvider>/);
  assert.doesNotMatch(borderBeamCss, /\binfinite\b/);
  assert.match(borderBeamCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(dialogSource, /motion-reduce:transition-none/);
});

test("SSR heroes and TextReveal render visible on initial paint without opacity: 0", () => {
  const textRevealSource = readFileSync(
    new URL("../src/components/motion/text-reveal.tsx", import.meta.url),
    "utf8",
  );
  const aboutSource = readFileSync(
    new URL("../src/components/about-page.tsx", import.meta.url),
    "utf8",
  );
  const sponsorSource = readFileSync(
    new URL("../src/components/sponsor-page.tsx", import.meta.url),
    "utf8",
  );
  const featuresSource = readFileSync(
    new URL("../src/components/features-page.tsx", import.meta.url),
    "utf8",
  );
  const changelogSource = readFileSync(
    new URL("../src/components/changelog-page.tsx", import.meta.url),
    "utf8",
  );
  const revealSource = readFileSync(
    new URL("../src/components/motion/reveal.tsx", import.meta.url),
    "utf8",
  );

  assert.match(revealSource, /useMotionFeaturesReady\(\)/);
  assert.match(
    revealSource,
    /initial=\{featuresReady \? \{ opacity: 0, y: REVEAL_OFFSET_PX \} : false\}/,
    "Reveal must gate its hidden initial state on featuresReady via initial={... : false}",
  );
  assert.doesNotMatch(
    revealSource,
    /if\s*\([^)]*!featuresReady[^)]*\)/,
    "Reveal must keep a stable <m.div> element type instead of swapping <div> to <m.div> when featuresReady flips",
  );
  assert.doesNotMatch(
    revealSource,
    /initial=\{\{/,
    "Reveal must not paint an initial hidden state before features resolve",
  );

  assert.doesNotMatch(textRevealSource, /opacity:\s*0/);
  assert.doesNotMatch(violetHeroSource, /initial=\{\{[^}]*opacity:\s*0/);
  assert.doesNotMatch(aboutSource, /initial=\{\{[^}]*opacity:\s*0/);
  assert.doesNotMatch(sponsorSource, /initial=\{\{[^}]*opacity:\s*0/);
  assert.doesNotMatch(featuresSource, /initial=\{\{[^}]*opacity:\s*0/);
  assert.doesNotMatch(changelogSource, /initial=\{\{[^}]*opacity:\s*0/);
});

test("Hidden motion initial states stay visible until LazyMotion features resolve without remounting", () => {
  const gatedSources = [
    ["../src/components/motion/reveal.tsx", 2],
    ["../src/components/motion/text-reveal.tsx", 1],
    ["../src/components/motion/sliding-number.tsx", 1],
    ["../src/components/about-page.tsx", 2],
    ["../src/components/changelog-page.tsx", 1],
    ["../src/components/sponsor-page.tsx", 2],
    ["../src/components/download-page.tsx", 2],
  ] as const;

  for (const [sourcePath, expected] of gatedSources) {
    const source = readFileSync(new URL(sourcePath, import.meta.url), "utf8");
    const gateCount = source.match(/initial=\{featuresReady \?/g)?.length ?? 0;

    assert.match(source, /useMotionFeaturesReady\(\)/, `${sourcePath} must read the feature gate`);
    assert.doesNotMatch(
      source,
      /initial=\{\{/,
      `${sourcePath} must not paint an initial hidden state before features resolve`,
    );
    assert.doesNotMatch(
      source,
      /key=\{[^}]*featuresReady/,
      `${sourcePath} must not flip React keys when featuresReady changes`,
    );
    assert.doesNotMatch(
      source,
      /pending-|-pending/,
      `${sourcePath} must not use pending key prefixes or suffixes that remount subtrees`,
    );
    assert.equal(
      gateCount,
      expected,
      `${sourcePath} must gate ${expected} hidden initial state(s)`,
    );
  }

  const revealSource = readFileSync(
    new URL("../src/components/motion/reveal.tsx", import.meta.url),
    "utf8",
  );
  assert.match(
    revealSource,
    /initial=\{featuresReady \? \{ opacity: 0, y: REVEAL_OFFSET_PX \} : false\}/,
  );
  assert.match(revealSource, /initial=\{featuresReady \? \{ opacity: 0, x: offset \} : false\}/);
});

test("Phase 2 pages use shared Violet motion primitives with reduced-motion guards and Violet filter pills", () => {
  const sponsorSource = readFileSync(
    new URL("../src/components/sponsor-page.tsx", import.meta.url),
    "utf8",
  );
  const changelogSource = readFileSync(
    new URL("../src/components/changelog-page.tsx", import.meta.url),
    "utf8",
  );
  const changelogCss = readFileSync(
    new URL("../src/components/changelog-page.module.css", import.meta.url),
    "utf8",
  );
  const aboutSource = readFileSync(
    new URL("../src/components/about-page.tsx", import.meta.url),
    "utf8",
  );

  assert.match(sponsorSource, /<TextReveal\b/);
  assert.match(changelogSource, /layoutId="changelog-filter-pill"/);
  assert.match(changelogCss, /\.filterIndicator\s*\{[^}]*background:\s*var\(--tb-violet\)/);
  assert.match(aboutSource, /<TextReveal\b/);
  assert.match(aboutSource, /<Reveal\b/);
});

test("FeaturesPage eagerly loads above-the-fold cards with high fetchPriority on the first row and immediate Reveal", () => {
  const featuresSource = readFileSync(
    new URL("../src/components/features-page.tsx", import.meta.url),
    "utf8",
  );

  // Threshold constants cover the first desktop row (3) and first two desktop rows (6).
  assert.match(featuresSource, /const\s+HIGH_PRIORITY_CARD_COUNT\s*=\s*3;/);
  assert.match(featuresSource, /const\s+ABOVE_THE_FOLD_CARD_COUNT\s*=\s*6;/);

  // VideoCard accepts dynamic loading and fetchPriority props instead of hardcoding loading="lazy".
  const videoCardMatch = featuresSource.match(
    /function VideoCard\([\s\S]*?\n\}\n\nexport function/,
  );
  assert.ok(videoCardMatch, "VideoCard function must exist");
  const videoCardSource = videoCardMatch[0];
  assert.match(videoCardSource, /loading\?:\s*['"]eager['"]\s*\|\s*['"]lazy['"]/);
  assert.match(videoCardSource, /fetchPriority\?:\s*['"]high['"]\s*\|\s*['"]auto['"]/);
  assert.doesNotMatch(videoCardSource, /<img[\s\S]*?loading=["']lazy["']/);
  assert.match(videoCardSource, /width=\{800\}/);
  assert.match(videoCardSource, /height=\{450\}/);
  assert.match(videoCardSource, /loading=\{loading\}/);
  assert.match(videoCardSource, /fetchPriority=\{fetchPriority\}/);
  assert.match(videoCardSource, /decoding="async"/);

  // FeaturesPage wires above-the-fold cards to immediate Reveal, eager loading, and high fetchPriority on row 1,
  // while keeping lazy loading and re-indexed stagger for below-the-fold cards.
  assert.match(
    featuresSource,
    /const\s+isAboveTheFold\s*=\s*index\s*<\s*ABOVE_THE_FOLD_CARD_COUNT;/,
  );
  assert.match(
    featuresSource,
    /const\s+isHighPriority\s*=\s*index\s*<\s*HIGH_PRIORITY_CARD_COUNT;/,
  );
  assert.match(
    featuresSource,
    /<Reveal[\s\S]*?index=\{isAboveTheFold\s*\?\s*0\s*:\s*index\s*-\s*ABOVE_THE_FOLD_CARD_COUNT\}[\s\S]*?immediate=\{isAboveTheFold\}/,
  );
  assert.match(
    featuresSource,
    /loading=\{isAboveTheFold\s*\?\s*['"]eager['"]\s*:\s*['"]lazy['"]\}/,
  );
  assert.match(
    featuresSource,
    /fetchPriority=\{isHighPriority\s*\?\s*['"]high['"]\s*:\s*undefined\}/,
  );
});
