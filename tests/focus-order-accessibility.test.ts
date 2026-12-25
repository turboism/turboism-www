import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const downloadPageSource = readFileSync(
  new URL("../src/components/download-page.tsx", import.meta.url),
  "utf8",
);
const changelogPageSource = readFileSync(
  new URL("../src/components/changelog-page.tsx", import.meta.url),
  "utf8",
);

test("DownloadPageView keeps one persistent release notes toggle button with aria-expanded, aria-controls, and reduced-motion scrolling", () => {
  // Creates a unique ID for the release notes container and binds it on notesBody.
  assert.match(downloadPageSource, /const\s+notesBodyId\s*=\s*useId\(\)/);
  assert.match(
    downloadPageSource,
    /<div\s+id=\{notesBodyId\}\s+ref=\{notesContentRef\}\s+className=\{styles\.notesBody\}>/,
  );

  // Renders exactly one persistent notesToggleButton instead of two conditionally swapped buttons.
  const toggleButtonMatches = downloadPageSource.match(/className=\{styles\.notesToggleButton\}/g);
  assert.equal(
    toggleButtonMatches?.length ?? 0,
    1,
    "DownloadPageView must render one persistent notesToggleButton so focus is preserved on toggle",
  );
  assert.doesNotMatch(downloadPageSource, /\{isTooLong\s*&&\s*!isExpanded\s*&&/);
  assert.doesNotMatch(downloadPageSource, /\{isTooLong\s*&&\s*isExpanded\s*&&/);
  assert.match(
    downloadPageSource,
    /\{isTooLong\s*&&\s*\(\s*<div\s+className=\{isExpanded\s*\?\s*styles\.notesCollapseRow\s*:\s*styles\.notesFade\}>/,
  );

  // Exposes programmatic disclosure state and target container relationship.
  assert.match(downloadPageSource, /aria-expanded=\{isExpanded\}/);
  assert.match(downloadPageSource, /aria-controls=\{notesBodyId\}/);

  // Respects prefers-reduced-motion before smooth-scrolling on collapse.
  assert.match(downloadPageSource, /prefers-reduced-motion:\s*reduce/);
  assert.match(
    downloadPageSource,
    /scrollIntoView\(\{\s*behavior:\s*prefersReducedMotion\s*\?\s*['"]auto['"]\s*:\s*['"]smooth['"],\s*block:\s*['"]nearest['"],?\s*\}\)/,
  );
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
