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
const changelogPageSource = readFileSync(
  new URL("../src/components/changelog-page.tsx", import.meta.url),
  "utf8",
);
const changelogPageCss = readFileSync(
  new URL("../src/components/changelog-page.module.css", import.meta.url),
  "utf8",
);
const revealSource = readFileSync(
  new URL("../src/components/motion/reveal.tsx", import.meta.url),
  "utf8",
);

test("ReleaseNotesSection keeps one persistent release notes toggle button with aria-expanded, aria-controls, and reduced-motion scrolling", () => {
  // DownloadPageView delegates release notes rendering to the isolated ReleaseNotesSection component.
  assert.match(downloadPageSource, /<ReleaseNotesSection\b/);

  // Creates a unique ID for the release notes container and binds it on notesBody.
  assert.match(releaseNotesSectionSource, /const\s+notesBodyId\s*=\s*useId\(\)/);
  assert.match(
    releaseNotesSectionSource,
    /<div\s+id=\{notesBodyId\}\s+ref=\{notesContentRef\}\s+className=\{styles\.notesBody\}\s+onFocusCapture=\{handleNotesBodyFocusCapture\}\s*>/,
  );

  // Renders exactly one persistent notesToggleButton instead of two conditionally swapped buttons.
  const toggleButtonMatches = releaseNotesSectionSource.match(
    /className=\{styles\.notesToggleButton\}/g,
  );
  assert.equal(
    toggleButtonMatches?.length ?? 0,
    1,
    "ReleaseNotesSection must render one persistent notesToggleButton so focus is preserved on toggle",
  );
  assert.doesNotMatch(releaseNotesSectionSource, /\{isTooLong\s*&&\s*!isExpanded\s*&&/);
  assert.doesNotMatch(releaseNotesSectionSource, /\{isTooLong\s*&&\s*isExpanded\s*&&/);
  assert.match(
    releaseNotesSectionSource,
    /\{isTooLong\s*&&\s*\(\s*<div\s+ref=\{toggleContainerRef\}\s+className=\{isExpanded\s*\?\s*styles\.notesCollapseRow\s*:\s*styles\.notesFade\}\s*>/,
  );

  // Exposes programmatic disclosure state and target container relationship.
  assert.match(releaseNotesSectionSource, /aria-expanded=\{isExpanded\}/);
  assert.match(releaseNotesSectionSource, /aria-controls=\{notesBodyId\}/);

  // Respects prefers-reduced-motion before smooth-scrolling on collapse.
  assert.match(releaseNotesSectionSource, /prefers-reduced-motion:\s*reduce/);
  assert.match(
    releaseNotesSectionSource,
    /scrollIntoView\(\{\s*behavior:\s*prefersReducedMotion\s*\?\s*['"]auto['"]\s*:\s*['"]smooth['"],\s*block:\s*['"]nearest['"],?\s*\}\)/,
  );
});

test("ReleaseNotesSection auto-expands and resets scrollTop when focus enters obscured or clipped release notes links", () => {
  // Preserves text selection, visible link clicks, and screen-reader readability without inert.
  assert.doesNotMatch(releaseNotesSectionSource, /\binert\b/);

  // Tracks the bottom fade/toggle container and pending focused element across expansion.
  assert.match(
    releaseNotesSectionSource,
    /const\s+toggleContainerRef\s*=\s*useRef<HTMLDivElement>\(null\)/,
  );
  assert.match(
    releaseNotesSectionSource,
    /const\s+pendingFocusedElementRef\s*=\s*useRef<HTMLElement\s*\|\s*null>\(null\)/,
  );

  // Focus capture handler checks collapsed state, .notesFade boundary, clipping, and scrollTop > 0.
  const focusCaptureMatch = releaseNotesSectionSource.match(
    /const\s+handleNotesBodyFocusCapture\s*=\s*\(event:\s*FocusEvent<HTMLDivElement>\)\s*=>\s*\{[\s\S]*?\n\s*\};/,
  );
  assert.ok(focusCaptureMatch, "handleNotesBodyFocusCapture must exist");
  const focusCaptureSource = focusCaptureMatch[0];
  assert.match(focusCaptureSource, /if\s*\(!isTooLong\s*\|\|\s*isExpanded\)\s*return;/);
  assert.match(focusCaptureSource, /notesRect\.height\s*<=\s*0/);
  assert.match(focusCaptureSource, /toggleContainerRef\.current\?\.getBoundingClientRect\(\)/);
  assert.match(focusCaptureSource, /Math\.min\(notesRect\.bottom,\s*toggleRect\.top\)/);
  assert.match(focusCaptureSource, /notes\.scrollTop\s*>\s*0/);
  assert.match(focusCaptureSource, /targetRect\.top\s*<\s*notesRect\.top/);
  assert.match(focusCaptureSource, /targetRect\.bottom\s*>\s*visibleBottom/);
  assert.match(focusCaptureSource, /notes\.scrollTop\s*=\s*0;/);
  assert.match(focusCaptureSource, /pendingFocusedElementRef\.current\s*=\s*target;/);
  assert.match(focusCaptureSource, /setIsExpanded\(true\);/);

  // Post-expansion effect verifies activeElement still matches target, resets scrollTop, and scrolls into view with reduced motion.
  assert.match(
    releaseNotesSectionSource,
    /useEffect\(\(\)\s*=>\s*\{[\s\S]*?if\s*\(!isExpanded\)\s*return;[\s\S]*?pendingFocusedElementRef\.current[\s\S]*?notesRef\.current\.scrollTop\s*=\s*0;[\s\S]*?document\.activeElement\s*===\s*target[\s\S]*?target\.scrollIntoView\(\{\s*behavior:\s*prefersReducedMotion\s*\?\s*['"]auto['"]\s*:\s*['"]smooth['"],\s*block:\s*['"]nearest['"],?\s*\}\);[\s\S]*?\},\s*\[isExpanded\]\);/,
  );

  // Resets scrollTop and clears pendingFocusedElementRef on media-query transitions and toggle clicks.
  const mediaChangeMatch = releaseNotesSectionSource.match(
    /const\s+handleMediaChange\s*=\s*\(event:\s*MediaQueryListEvent\)\s*=>\s*\{[\s\S]*?\n\s*\};/,
  );
  assert.ok(mediaChangeMatch, "handleMediaChange must exist");
  assert.match(mediaChangeMatch[0], /pendingFocusedElementRef\.current\s*=\s*null;/);
  assert.match(mediaChangeMatch[0], /notesRef\.current\.scrollTop\s*=\s*0;/);

  const toggleClickMatch = releaseNotesSectionSource.match(
    /onClick=\{\(\)\s*=>\s*\{[\s\S]*?\n\s*\}\}/,
  );
  assert.ok(toggleClickMatch, "notesToggleButton onClick handler must exist");
  assert.match(toggleClickMatch[0], /pendingFocusedElementRef\.current\s*=\s*null;/);
  assert.match(toggleClickMatch[0], /notesRef\.current\.scrollTop\s*=\s*0;/);
});

test("ChangelogPageView transfers focus to the first newly revealed entry after loadMore and clears pending focus on filter change", () => {
  // Records the first newly revealed entry index in loadMore before incrementing visibleCount.
  const loadMoreMatch = changelogPageSource.match(/function loadMore\(\)\s*\{[\s\S]*?\n\s*\}/);
  assert.ok(loadMoreMatch, "loadMore function must exist");
  assert.match(loadMoreMatch[0], /pendingFocusIndexRef\.current\s*=\s*visibleReleases\.length/);
  assert.match(loadMoreMatch[0], /setVisibleCount\(/);

  // Clears pending focus index when switching filters so filter changes never jump focus.
  const selectFilterMatch = changelogPageSource.match(
    /function selectFilter\([^)]*\)\s*\{[\s\S]*?\n\s*\}/,
  );
  assert.ok(selectFilterMatch, "selectFilter function must exist");
  assert.match(selectFilterMatch[0], /pendingFocusIndexRef\.current\s*=\s*null/);

  // Makes rendered entry headings programmatically focusable without adding Tab stops.
  assert.match(
    changelogPageSource,
    /<h2\s+tabIndex=\{-1\}\s+ref=\{\(node\)\s*=>\s*\{[\s\S]*?entryHeadingRefs\.current\.set\(index,\s*node\)[\s\S]*?entryHeadingRefs\.current\.delete\(index\)/,
  );

  // Moves focus in a useEffect after visibleCount updates.
  assert.match(
    changelogPageSource,
    /useEffect\(\(\)\s*=>\s*\{[\s\S]*?pendingFocusIndexRef\.current[\s\S]*?entryHeadingRefs\.current\.get\(targetIndex\)[\s\S]*?target\.focus\(\)/,
  );
});

test("DownloadPageView restores focus across SHA-256 verification states, scopes live regions, and exposes busy state on primary triggers", () => {
  // Outer .results container must only expose aria-busy, never aria-live="polite".
  assert.match(downloadPageSource, /<div\s+aria-busy=\{busy\}\s+className=\{styles\.results\}>/);
  assert.doesNotMatch(
    downloadPageSource,
    /<div[^>]*className=\{styles\.results\}[^>]*aria-live=|<div[^>]*aria-live=[^>]*className=\{styles\.results\}/,
  );

  // useVerifiedDownload manages deterministic focus restoration and cleans up pending focus on unmount/channel change.
  const hookMatch = downloadPageSource.match(
    /function useVerifiedDownload\([\s\S]*?\n\}\n\nfunction DownloadVerifyStatus/,
  );
  assert.ok(hookMatch, "useVerifiedDownload must exist");
  const hookSource = hookMatch[0];
  assert.match(hookSource, /const\s+primaryTriggerRef\s*=\s*useRef<HTMLAnchorElement>\(null\)/);
  assert.match(hookSource, /const\s+cancelButtonRef\s*=\s*useRef<HTMLButtonElement>\(null\)/);
  assert.match(
    hookSource,
    /const\s+pendingFocusTargetRef\s*=\s*useRef<PendingVerifyFocusTarget>\(null\)/,
  );
  assert.match(hookSource, /pendingFocusTargetRef\.current\s*=\s*null;/);
  assert.match(hookSource, /pendingFocusTargetRef\.current\s*=\s*['"]trigger['"]/);
  assert.match(hookSource, /pendingFocusTargetRef\.current\s*=\s*['"]cancel['"]/);
  assert.match(hookSource, /cancelButtonRef\.current\.focus\(\)/);
  assert.match(hookSource, /primaryTriggerRef\.current\?\.focus\(\)/);

  // DownloadVerifyStatus always mounts persistent sr-only status and alert live regions instead of returning null on idle.
  const statusMatch = downloadPageSource.match(
    /function DownloadVerifyStatus\([\s\S]*?\n\}\n\nfunction PortableDownloadSection/,
  );
  assert.ok(statusMatch, "DownloadVerifyStatus must exist");
  const statusSource = statusMatch[0];
  assert.doesNotMatch(statusSource, /if\s*\(state\.status\s*===\s*['"]idle['"]\)\s*return\s+null/);
  assert.match(
    statusSource,
    /className="sr-only"\s+role="status"\s+aria-live="polite"\s+aria-atomic="true"\s+data-download-verify-live/,
  );
  assert.match(
    statusSource,
    /className="sr-only"\s+role="alert"\s+aria-atomic="true"\s+data-download-verify-alert/,
  );
  assert.equal(
    statusSource.match(/ref=\{cancelButtonRef\}/g)?.length ?? 0,
    2,
    "Cancel button must bind cancelButtonRef in both downloading and verifying states",
  );
  assert.match(statusSource, /text\.verifyCanceled/);

  // PortableDownloadSection and AssetCard expose ref, aria-busy, and aria-disabled on primary triggers.
  const portableMatch = downloadPageSource.match(
    /function PortableDownloadSection\([\s\S]*?\n\}\n\nfunction AssetCard/,
  );
  assert.ok(portableMatch, "PortableDownloadSection must exist");
  assert.match(portableMatch[0], /ref=\{primaryTriggerRef\}/);
  assert.match(portableMatch[0], /aria-busy=\{isDownloadBusy \|\| undefined\}/);
  assert.match(portableMatch[0], /aria-disabled=\{isDownloadBusy \|\| undefined\}/);

  const cardMatch = downloadPageSource.match(
    /function AssetCard\([\s\S]*?\n\}\n\ntype LocalFileVerifyState/,
  );
  assert.ok(cardMatch, "AssetCard must exist");
  assert.match(cardMatch[0], /ref=\{primaryTriggerRef\}/);
  assert.match(cardMatch[0], /aria-busy=\{isDownloadBusy \|\| undefined\}/);
  assert.match(cardMatch[0], /aria-disabled=\{isDownloadBusy \|\| undefined\}/);

  // AssetIntegrity persistently mounts sr-only status/alert live regions for copy and local file verification.
  const integrityMatch = downloadPageSource.match(/function AssetIntegrity\([\s\S]*$/);
  assert.ok(integrityMatch, "AssetIntegrity must exist");
  const integritySource = integrityMatch[0];
  assert.match(
    integritySource,
    /className="sr-only"\s+role="status"\s+aria-live="polite"\s+aria-atomic="true"\s+data-copy-live/,
  );
  assert.match(
    integritySource,
    /className="sr-only"\s+role="status"\s+aria-live="polite"\s+aria-atomic="true"\s+data-file-verify-live/,
  );
  assert.match(
    integritySource,
    /className="sr-only"\s+role="alert"\s+aria-atomic="true"\s+data-file-verify-alert/,
  );
});

test("ChangelogPageView preserves load-more focus during loading, restores focus on error, renders paginated entries immediately, and styles focused headings", () => {
  // Binds loadMoreButtonRef and uses aria-disabled instead of native disabled so focus never drops to body.
  assert.match(
    changelogPageSource,
    /const\s+loadMoreButtonRef\s*=\s*useRef<HTMLButtonElement>\(null\)/,
  );
  const loadMoreButtonMatch = changelogPageSource.match(
    /<button[\s\S]*?data-changelog-load-more[\s\S]*?>/,
  );
  assert.ok(loadMoreButtonMatch, "load-more button must exist");
  const loadMoreButtonTag = loadMoreButtonMatch[0];
  assert.match(loadMoreButtonTag, /ref=\{loadMoreButtonRef\}/);
  assert.match(loadMoreButtonTag, /aria-disabled=\{isLoadingMore \|\| undefined\}/);
  assert.match(loadMoreButtonTag, /aria-busy=\{isLoadingMore \|\| undefined\}/);
  assert.doesNotMatch(loadMoreButtonTag, /\bdisabled=\{isLoadingMore\}/);

  // Restores focus to loadMoreButtonRef on both non-ready and catch error paths inside fetchNextBatch.
  const fetchNextBatchMatch = changelogPageSource.match(
    /const\s+fetchNextBatch\s*=\s*useCallback\([\s\S]*?\n\s*\);/,
  );
  assert.ok(fetchNextBatchMatch, "fetchNextBatch must exist");
  assert.equal(
    fetchNextBatchMatch[0].match(/loadMoreButtonRef\.current\?\.focus\(\)/g)?.length ?? 0,
    2,
    "fetchNextBatch must restore focus to loadMoreButtonRef on both non-ready and catch failure branches",
  );

  // Passes immediate prop to Reveal for paginated entries and Reveal supports immediate rendering.
  assert.match(revealSource, /immediate\?:\s*boolean;/);
  assert.match(
    revealSource,
    /if\s*\(immediate\)\s*\{\s*return\s*<div className=\{className\}>\{children\}<\/div>;\s*\}/,
  );
  assert.match(
    changelogPageSource,
    /<Reveal\s+key=\{entry\.tag\}\s+index=\{index\}\s+immediate=\{index\s*>=\s*CHANGELOG_PAGE_SIZE\}/,
  );

  // Marks programmatic heading focus and clears it on blur so focus ring is visible across browsers.
  assert.match(changelogPageSource, /target\.dataset\.programmaticFocus\s*=\s*"true"/);
  assert.match(
    changelogPageSource,
    /onBlur=\{\(event\)\s*=>\s*\{\s*delete event\.currentTarget\.dataset\.programmaticFocus;\s*\}\}/,
  );

  // Defines violet focus ring on .entryTitleRow h2 and aria-disabled styles on .loadMoreButton.
  assert.match(
    changelogPageCss,
    /\.entryTitleRow h2:focus:not\(:focus-visible\)\s*\{\s*outline:\s*none;\s*\}/,
  );
  assert.match(
    changelogPageCss,
    /\.entryTitleRow h2:focus-visible,\s*\.entryTitleRow h2\[data-programmatic-focus="true"\]:focus\s*\{[\s\S]*?outline:\s*2px solid var\(--tb-violet\);[\s\S]*?outline-offset:\s*3px;[\s\S]*?border-radius:\s*4px;[\s\S]*?\}/,
  );
  assert.match(
    changelogPageCss,
    /\.loadMoreButton:hover:not\(:disabled\):not\(\[aria-disabled="true"\]\)/,
  );
  assert.match(
    changelogPageCss,
    /\.loadMoreButton:disabled,\s*\.loadMoreButton\[aria-disabled="true"\]\s*\{[\s\S]*?opacity:\s*0\.65;[\s\S]*?cursor:\s*wait;[\s\S]*?\}/,
  );
});
