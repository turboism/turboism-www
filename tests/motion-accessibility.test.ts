import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const bannerSource = readFileSync(
  new URL("../src/components/announcement-banner.tsx", import.meta.url),
  "utf8",
);
const violetHomeCss = readFileSync(new URL("../src/app/violet-home.css", import.meta.url), "utf8");
const violetHeroSource = readFileSync(
  new URL("../src/components/violet-hero.tsx", import.meta.url),
  "utf8",
);
const sponsorCss = readFileSync(
  new URL("../src/components/sponsor-page.module.css", import.meta.url),
  "utf8",
);

test('AnnouncementBanner renders a keyboard-operable pause toggle separated from role="status" with localized labels', () => {
  assert.match(bannerSource, /type="button"/);
  assert.match(bannerSource, /aria-pressed=\{paused\}/);
  assert.match(bannerSource, /data-paused=\{paused\}/);
  assert.match(bannerSource, /\.tb-announcement\[data-paused=true\] \.tb-announcement-track/);
  assert.match(bannerSource, /animation-play-state:paused/);
  assert.match(bannerSource, /\.tb-announcement-toggle:focus-visible\{outline:/);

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
      new RegExp(`${locale}:\\s*\\{\\s*pause:\\s*'[^']+',\\s*resume:\\s*'[^']+'\\s*\\}`),
    );
  }

  // Preserves reduced-motion handling.
  assert.match(bannerSource, /@media\(prefers-reduced-motion:reduce\)/);
});

test("VioletHero removes infinite vh-action-float and bounds vh-word drift within 5 seconds", () => {
  assert.doesNotMatch(violetHomeCss, /vh-action-float/);
  assert.match(violetHomeCss, /\.vh-word span\s*\{[^}]*animation:\s*vh-drift\b[^}]*\b1\b[^}]*\}/);
  assert.doesNotMatch(violetHomeCss, /\.vh-word span\s*\{[^}]*\binfinite\b/);
  assert.match(violetHomeCss, /@media\(prefers-reduced-motion:reduce\)\{[^}]*\.vh-word span/);

  // Verify wander() duration + delay stays strictly under 5 seconds for all 21 capability words.
  const r = (index: number, n: number) => {
    const v = Math.sin((index + 1) * 12.9898 + n * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  assert.match(violetHeroSource, /--dur.*3\.2 \+ r\(3\) \* 1\.2/);
  assert.match(violetHeroSource, /--delay.*r\(4\) \* 0\.4/);
  for (let i = 0; i < 21; i++) {
    const dur = Number((3.2 + r(i, 3) * 1.2).toFixed(2));
    const delay = Number((r(i, 4) * 0.4).toFixed(2));
    assert.ok(dur + delay <= 5, `word ${i} total animation time ${dur + delay}s must be <= 5s`);
  }

  // Keep Escape pause support intact.
  assert.match(violetHeroSource, /event\.key === 'Escape'/);
});

test("SponsorPage removes infinite sponsorFloat animation and keeps reduced-motion override", () => {
  assert.doesNotMatch(sponsorCss, /sponsorFloat/);
  assert.doesNotMatch(sponsorCss, /\.platformItem\s*\{[^}]*\binfinite\b/);
  assert.match(
    sponsorCss,
    /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.platformItem\s*\{\s*animation:\s*none;/,
  );
});

test('MotionProvider enforces global reducedMotion="user" with async LazyMotion and bounded BorderBeam', () => {
  const rootLayout = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");
  const motionProvider = readFileSync(
    new URL("../src/components/motion/motion-provider.tsx", import.meta.url),
    "utf8",
  );
  const layoutMotionProvider = readFileSync(
    new URL("../src/components/motion/layout-motion-provider.tsx", import.meta.url),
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

  assert.match(rootLayout, /<MotionProvider>/);
  assert.match(motionProvider, /<MotionConfig\s+reducedMotion="user">/);
  assert.doesNotMatch(motionProvider, /\bdomMax\b/);
  assert.match(
    motionProvider,
    /import\("\.\/dom-animation"\)[\s\S]*?\.catch\(\(\) => UNAVAILABLE_FEATURES\)/,
  );
  assert.match(motionProvider, /<LazyMotion\s+features=\{loadFeatures\}\s+strict>/);
  assert.match(
    layoutMotionProvider,
    /import\("\.\/dom-max"\)[\s\S]*?\.catch\(\(\) => UNAVAILABLE_FEATURES\)/,
  );
  assert.match(layoutMotionProvider, /<LazyMotion\s+features=\{loadFeatures\}\s+strict>/);
  assert.match(downloadSource, /<LayoutMotionProvider>/);
  assert.match(changelogSource, /<LayoutMotionProvider>/);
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

  const visibleGuardIndex = revealSource.indexOf("if (prefersReducedMotion || !featuresReady)");
  const hiddenInitialIndex = revealSource.indexOf(
    "initial={{ opacity: 0, y: REVEAL_OFFSET_PX }}",
  );
  assert.match(revealSource, /useMotionFeaturesReady\(\)/);
  assert.ok(
    visibleGuardIndex > -1,
    "Reveal must render static, visible output until async Motion features resolve",
  );
  assert.ok(
    hiddenInitialIndex > visibleGuardIndex,
    "Reveal must only hide content inside the guarded motion branch",
  );

  assert.doesNotMatch(textRevealSource, /opacity:\s*0/);
  assert.doesNotMatch(violetHeroSource, /initial=\{\{[^}]*opacity:\s*0/);
  assert.doesNotMatch(aboutSource, /initial=\{\{[^}]*opacity:\s*0/);
  assert.doesNotMatch(sponsorSource, /initial=\{\{[^}]*opacity:\s*0/);
  assert.doesNotMatch(featuresSource, /initial=\{\{[^}]*opacity:\s*0/);
  assert.doesNotMatch(changelogSource, /initial=\{\{[^}]*opacity:\s*0/);
});

test("Hidden motion initial states stay visible until LazyMotion features resolve", () => {
  const gatedSources = [
    ["../src/components/motion/text-reveal.tsx", 1],
    ["../src/components/motion/sliding-number.tsx", 1],
    ["../src/components/about-page.tsx", 2],
    ["../src/components/features-page.tsx", 1],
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
