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
  assert.match(
    hookSource,
    /const\s+isBusy\s*=\s*verifyState\.status\s*===\s*['"]downloading['"]\s*\|\|\s*verifyState\.status\s*===\s*['"]verifying['"]/,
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
  assert.match(statusSource, /ref=\{cancelButtonRef\}/);
  assert.match(statusSource, /text\.verifyCanceled/);

  // PortableDownloadSection and AssetCard expose ref, aria-busy, and aria-disabled on primary triggers.
  const portableMatch = downloadPageSource.match(
    /function PortableDownloadSection\([\s\S]*?\n\}\n\nfunction AssetCard/,
  );
  assert.ok(portableMatch, "PortableDownloadSection must exist");
  assert.match(portableMatch[0], /ref=\{primaryTriggerRef\}/);
  assert.match(portableMatch[0], /aria-busy=\{isBusy \|\| undefined\}/);
  assert.match(portableMatch[0], /aria-disabled=\{isBusy \|\| undefined\}/);

  const cardMatch = downloadPageSource.match(
    /function AssetCard\([\s\S]*?\n\}\n\ntype LocalFileVerifyState/,
  );
  assert.ok(cardMatch, "AssetCard must exist");
  assert.match(cardMatch[0], /ref=\{primaryTriggerRef\}/);
  assert.match(cardMatch[0], /aria-busy=\{isBusy \|\| undefined\}/);
  assert.match(cardMatch[0], /aria-disabled=\{isBusy \|\| undefined\}/);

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
