import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const downloadPageSource = readFileSync(
  new URL("../src/components/download-page.tsx", import.meta.url),
  "utf8",
);
const releaseNotesSectionSource = readFileSync(
  new URL("../src/components/release-notes-section.tsx", import.meta.url),
  "utf8",
);
const downloadPageCss = readFileSync(
  new URL("../src/components/download-page.module.css", import.meta.url),
  "utf8",
);

test("Download page CSS uses CSS Grid equal-height collapse on desktop, natural flow on mobile, and no max-height transition", () => {
  // Desktop grid stretches columns so .notesCol matches .downloadCol height on SSR first paint.
  assert.match(downloadPageCss, /\.contentGrid\s*\{[^}]*align-items:\s*stretch;/);
  assert.match(downloadPageCss, /\.notesCol\s*\{[^}]*position:\s*relative;/);

  // Desktop collapsed .notes fills .notesCol via absolute inset: 0 without JS maxHeight.
  assert.match(
    downloadPageCss,
    /\.notes\s*\{[^}]*position:\s*absolute;[^}]*inset:\s*0;[^}]*overflow:\s*hidden;/,
  );

  // Expanded .notes returns to normal document flow.
  assert.match(
    downloadPageCss,
    /\.notes\[data-notes-expanded="true"\]\s*\{[^}]*position:\s*relative;[^}]*inset:\s*auto;[^}]*overflow:\s*visible;/,
  );

  // No layout-thrashing max-height transition anywhere in the stylesheet.
  assert.doesNotMatch(downloadPageCss, /transition:[^;]*max-height/);

  // Compositor-only transitions on .notesFade and .toggleArrow respect prefers-reduced-motion.
  assert.match(downloadPageCss, /\.notesFade\s*\{[^}]*transition:\s*opacity\b/);
  assert.match(downloadPageCss, /\.toggleArrow\s*\{[^}]*transition:\s*transform\b/);
  const reducedMotionBlock = downloadPageCss.slice(
    downloadPageCss.indexOf("@media (prefers-reduced-motion: reduce)"),
  );
  assert.match(reducedMotionBlock, /\.notesFade/);
  assert.match(reducedMotionBlock, /\.toggleArrow/);

  // Mobile single-column layout (<= 860px) restores natural flow and full visibility.
  const mobileStart = downloadPageCss.indexOf("@media (max-width: 860px)");
  const mobileEnd = downloadPageCss.indexOf("@media (max-width: 700px)");
  assert.ok(mobileStart !== -1 && mobileEnd > mobileStart);
  const mobileBlock = downloadPageCss.slice(mobileStart, mobileEnd);
  assert.match(
    mobileBlock,
    /\.notes\s*\{[^}]*position:\s*relative;[^}]*inset:\s*auto;[^}]*overflow:\s*visible;/,
  );
});

test("DownloadPageView isolates release notes state, memoizes previousReleases, and caches Intl.DateTimeFormat per language", () => {
  assert.match(
    downloadPageSource,
    /import\s+\{\s*ReleaseNotesSection\s*\}\s+from\s+['"]\.\/release-notes-section['"]/,
  );
  assert.match(downloadPageSource, /<ReleaseNotesSection\b/);

  // Release notes layout measurement and collapse state no longer live in DownloadPageView.
  assert.doesNotMatch(downloadPageSource, /maxCollapsedHeight/);
  assert.doesNotMatch(downloadPageSource, /isTooLong/);
  assert.doesNotMatch(downloadPageSource, /updateNotesHeight/);
  assert.doesNotMatch(downloadPageSource, /window\.addEventListener\(\s*['"]resize['"]/);
  assert.doesNotMatch(downloadPageSource, /new\s+ResizeObserver/);
  assert.doesNotMatch(downloadPageSource, /\.querySelector\(/);

  // filterPreviousReleases is memoized with useMemo.
  assert.match(
    downloadPageSource,
    /const\s+previousReleases\s*=\s*useMemo\(\s*\(\)\s*=>\s*filterPreviousReleases\(/,
  );

  // Intl.DateTimeFormat is cached in a Map by Language and constructed in only one helper.
  assert.match(downloadPageSource, /new\s+Map<Language,\s*Intl\.DateTimeFormat>\(\)/);
  const dateTimeFormatConstructors = downloadPageSource.match(/new\s+Intl\.DateTimeFormat\(/g);
  assert.equal(
    dateTimeFormatConstructors?.length ?? 0,
    1,
    "DownloadPageView should construct Intl.DateTimeFormat only inside its per-language cache helper",
  );
});

test("ReleaseNotesSection uses event-driven IntersectionObserver and matchMedia without resize polling or inline maxHeight", () => {
  assert.match(releaseNotesSectionSource, /new\s+IntersectionObserver\(/);
  assert.match(releaseNotesSectionSource, /window\.matchMedia\(MOBILE_SINGLE_COLUMN_QUERY\)/);
  assert.match(releaseNotesSectionSource, /\(max-width:\s*860px\)/);

  // Never uses resize listeners, querySelector, inline maxHeight, or polling timers.
  assert.doesNotMatch(releaseNotesSectionSource, /window\.addEventListener\(\s*['"]resize['"]/);
  assert.doesNotMatch(releaseNotesSectionSource, /\.querySelector\(/);
  assert.doesNotMatch(releaseNotesSectionSource, /maxHeight/);
  assert.doesNotMatch(releaseNotesSectionSource, /\bsetInterval\b/);
  assert.doesNotMatch(releaseNotesSectionSource, /\bsetTimeout\b/);
});
