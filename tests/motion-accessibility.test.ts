import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const bannerSource = readFileSync(
  new URL('../src/components/announcement-banner.tsx', import.meta.url),
  'utf8',
);
const violetHomeCss = readFileSync(
  new URL('../src/app/violet-home.css', import.meta.url),
  'utf8',
);
const sponsorCss = readFileSync(
  new URL('../src/components/sponsor-page.module.css', import.meta.url),
  'utf8',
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
  const statusCloseIdx = bannerSource.indexOf('</div>', statusIdx);
  const buttonIdx = bannerSource.indexOf('<button', statusIdx);
  assert.ok(statusIdx > -1, 'role="status" must be on the viewport container');
  assert.ok(statusCloseIdx > statusIdx && buttonIdx > statusCloseIdx, 'pause button must be outside the role="status" live region');

  // Localized pause and resume labels in en, zh, ja, ko.
  for (const locale of ['en', 'zh', 'ja', 'ko']) {
    assert.match(bannerSource, new RegExp(`${locale}:\\s*\\{\\s*pause:\\s*'[^']+',\\s*resume:\\s*'[^']+'\\s*\\}`));
  }

  // Preserves reduced-motion handling.
  assert.match(bannerSource, /@media\(prefers-reduced-motion:reduce\)/);
});

test('VioletHero keeps homepage motion bounded and reduced-motion safe', () => {
  assert.doesNotMatch(violetHomeCss, /vh-action-float/);
  assert.doesNotMatch(violetHomeCss, /animation:[^;}]*\binfinite\b/);
  assert.match(violetHomeCss, /@media\(prefers-reduced-motion:reduce\)\{\.vh-actions a\{animation:none\}/);
});

test('SponsorPage removes infinite sponsorFloat animation and keeps reduced-motion override', () => {
  assert.doesNotMatch(sponsorCss, /sponsorFloat/);
  assert.doesNotMatch(sponsorCss, /\.platformItem\s*\{[^}]*\binfinite\b/);
  assert.match(sponsorCss, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.platformItem\s*\{\s*animation:\s*none;/);
});
