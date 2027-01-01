import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { downloadCopy } from "../src/components/download-copy";
import type { Language } from "../src/lib/i18n";

const downloadPageView = readFileSync(
  new URL("../src/components/download-page.tsx", import.meta.url),
  "utf8",
);

const LANGUAGES: Language[] = ["en", "ko", "zh", "ja"];

test("downloadCopy defines accessible previousVersionsLoading copy in all supported languages", () => {
  for (const lang of LANGUAGES) {
    const label = downloadCopy[lang].previousVersionsLoading;
    assert.equal(typeof label, "string", `${lang} previousVersionsLoading must be a string`);
    assert.ok(label.trim().length > 0, `${lang} previousVersionsLoading must be non-empty`);
  }
});

test("DownloadPageView conditionally mounts archive body and fetches /api/downloads/history only on expand click", () => {
  // No hidden={!isArchiveExpanded} eager mounting of archive items
  assert.doesNotMatch(downloadPageView, /hidden=\{!isArchiveExpanded\}/);
  assert.doesNotMatch(downloadPageView, /\binitialHistory\b/);

  // Conditional mounting gated by isArchiveExpanded
  assert.match(
    downloadPageView,
    /\{isArchiveExpanded && \(\s*<div id=\{archiveBodyId\} className=\{styles\.archiveBody\}>/,
  );

  // Header preserves aria-expanded, aria-controls, changelog link, and GitHub releases link
  assert.match(downloadPageView, /onClick=\{toggleArchive\}/);
  assert.match(downloadPageView, /aria-expanded=\{isArchiveExpanded\}/);
  assert.match(downloadPageView, /aria-controls=\{archiveBodyId\}/);

  // Accessible loading state inside expanded archive body
  assert.match(
    downloadPageView,
    /data-previous-versions-status="loading"[\s\S]*?role="status"[\s\S]*?aria-live="polite"/,
  );
  assert.match(downloadPageView, /\{text\.previousVersionsLoading\}/);

  // Event-driven fetch with AbortController cleanup and session cache reuse
  const toggleMatch = downloadPageView.match(/function toggleArchive\(\) \{[\s\S]*?\n  \}/);
  assert.ok(toggleMatch, "toggleArchive handler must exist in DownloadPageView");
  const toggleBody = toggleMatch[0];
  assert.match(toggleBody, /fetch\(['"]\/api\/downloads\/history['"]/);
  assert.match(
    toggleBody,
    /archiveHistory\.status === ['"]ready['"] \|\| archiveHistory\.status === ['"]loading['"]/,
  );
  assert.match(toggleBody, /new AbortController\(\)/);
  assert.match(downloadPageView, /archiveControllerRef\.current\?\.abort\(\)/);

  // Ensure /api/downloads/history is only referenced inside toggleArchive (never in effects or timers)
  const historyFetchOccurrences = downloadPageView.match(/\/api\/downloads\/history/g) ?? [];
  assert.equal(
    historyFetchOccurrences.length,
    1,
    "/api/downloads/history must only be fetched from toggleArchive",
  );
});
