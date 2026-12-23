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

test('MotionProvider enforces global reducedMotion="user" with async LazyMotion and bounded BorderBeam', () => {
  const rootLayout = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");
  const motionProvider = readFileSync(
    new URL("../src/components/motion/motion-provider.tsx", import.meta.url),
    "utf8",
  );
  const borderBeamCss = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
  const dialogSource = readFileSync(
    new URL("../src/components/ui/dialog.tsx", import.meta.url),
    "utf8",
  );

  assert.match(rootLayout, /<MotionProvider>/);
  assert.match(motionProvider, /<MotionConfig\s+reducedMotion="user">/);
  assert.doesNotMatch(
    motionProvider,
    /import\s*\{[^}]*\bdomMax\b[^}]*\}\s*from\s*["']motion\/react["']/,
    "MotionProvider must not synchronously import domMax on first paint",
  );
  assert.match(motionProvider, /import\(["']\.\/motion-features["']\)/);
  assert.match(motionProvider, /<LazyMotion\s+features=\{loadMotionFeatures\}\s+strict>/);
  assert.doesNotMatch(borderBeamCss, /\binfinite\b/);
  assert.match(borderBeamCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(dialogSource, /motion-reduce:transition-none/);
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
