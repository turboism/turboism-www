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

test("downloadCopy defines accessible previousVersions status copy in all supported languages", () => {
  for (const lang of LANGUAGES) {
    for (const key of [
      "previousVersionsLoading",
      "previousVersionsReady",
      "previousVersionsEmpty",
      "previousVersionsUnavailable",
    ] as const) {
      const label = downloadCopy[lang][key];
      assert.equal(typeof label, "string", `${lang} ${key} must be a string`);
      assert.ok(label.trim().length > 0, `${lang} ${key} must be non-empty`);
    }
    assert.ok(
      downloadCopy[lang].previousVersionsReady.includes("{count}"),
      `${lang} previousVersionsReady must include the {count} placeholder`,
    );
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

  // Header preserves aria-expanded and conditionally binds aria-controls only while mounted
  assert.match(downloadPageView, /onClick=\{toggleArchive\}/);
  assert.match(downloadPageView, /aria-expanded=\{isArchiveExpanded\}/);
  assert.match(
    downloadPageView,
    /aria-controls=\{isArchiveExpanded \? archiveBodyId : undefined\}/,
  );
  assert.doesNotMatch(downloadPageView, /aria-controls=\{archiveBodyId\}/);

  // Persistent sr-only polite status and alert live regions mounted outside conditional archiveBody
  const archiveSectionMatch = downloadPageView.match(
    /<section className=\{styles\.archive\} data-previous-versions[\s\S]*?<\/section>/,
  );
  assert.ok(archiveSectionMatch, "Archive section must exist in DownloadPageView");
  const archiveSection = archiveSectionMatch[0];
  const [beforeArchiveBody, afterArchiveBody = ""] =
    archiveSection.split("{isArchiveExpanded && (");
  assert.ok(afterArchiveBody.length > 0, "Archive section must conditionally render archiveBody");

  assert.match(
    beforeArchiveBody,
    /<div\s+className="sr-only"\s+role="status"\s+aria-live="polite"\s+aria-atomic="true"\s+data-previous-versions-live\s*>\s*\{archivePoliteAnnouncement\}\s*<\/div>/,
  );
  assert.match(
    beforeArchiveBody,
    /<div\s+className="sr-only"\s+role="alert"\s+aria-atomic="true"\s+data-previous-versions-alert\s*>\s*\{archiveAlertAnnouncement\}\s*<\/div>/,
  );

  // Transient loading container must not duplicate role="status" or aria-live
  assert.match(
    afterArchiveBody,
    /<div className=\{styles\.archiveLoading\} data-previous-versions-status="loading">/,
  );
  assert.doesNotMatch(afterArchiveBody, /role="status"|role="alert"|aria-live=/);
  assert.match(downloadPageView, /\{text\.previousVersionsLoading\}/);

  // Announcements cover loading, ready, empty, and unavailable states and clear when collapsed
  assert.match(
    downloadPageView,
    /archivePoliteAnnouncement\s*=\s*!isArchiveExpanded[\s\S]*?text\.previousVersionsLoading[\s\S]*?text\.previousVersionsEmpty[\s\S]*?text\.previousVersionsReady\.replace\(['"]\{count\}['"],\s*String\(previousReleases\.length\)\)/,
  );
  assert.match(
    downloadPageView,
    /archiveAlertAnnouncement\s*=\s*isArchiveExpanded && archiveHistory\.status === ['"]unavailable['"][\s\S]*?text\.previousVersionsUnavailable/,
  );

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
