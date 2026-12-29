import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  compactReleaseHistoryForLocale,
  GITHUB_REPO_URL,
  parseGitHubReleasesHistory,
} from "../src/lib/releases/history.mjs";
import {
  selectReleaseNotes,
  selectReleaseNotesForLoadedLocale,
} from "../src/lib/releases/release-details.mjs";
import { CHANGELOG_PAGE_SIZE, changelogCopy } from "../src/components/changelog-copy";
import {
  clampChangelogLimit,
  clampChangelogOffset,
  parseChannelFilter,
  renderChangelogBatch,
  sliceChangelogHistory,
} from "../src/app/changelog/batch";

function build100ReleaseFixture() {
  const rev = "c".repeat(40);
  const channels = ["stable", "beta", "nightly"] as const;
  const rawReleases = [];

  for (let i = 0; i < 100; i += 1) {
    const channel = channels[i % channels.length];
    const major = 0;
    const minor = 70 + Math.floor(i / 10);
    const patch = i % 10;
    const suffix =
      channel === "stable"
        ? ""
        : channel === "beta"
          ? `-beta.${(i % 5) + 1}`
          : `-nightly.202610${String((i % 28) + 1).padStart(2, "0")}`;
    const tag = `v${major}.${minor}.${patch}${suffix}`;
    const version = tag.slice(1);
    const root = `${GITHUB_REPO_URL}/releases/download/${tag}/`;
    const repeatBlock =
      `- Improved Cubism Editor timeline performance and memory usage for release ${version}.\n`.repeat(
        12,
      );
    const locales = {
      en: `### Release ${version}\n\n${repeatBlock}`,
      zh: `### 版本 ${version}\n\n${"- 优化了 Cubism Editor 时间轴性能与内存占用。\n".repeat(12)}`,
      ja: `### リリース ${version}\n\n${"- Cubism Editor タイムラインのパフォーマンスとメモリ使用量を改善しました。\n".repeat(12)}`,
      ko: `### 릴리스 ${version}\n\n${"- Cubism Editor 타임라인 성능과 메모리 사용량을 개선했습니다.\n".repeat(12)}`,
    };
    const body = [
      locales.en,
      `<!-- turboism-notes-v1 ${JSON.stringify({ sourceRevision: rev, locales })} -->`,
      `<!-- turboism-build-v1 ${JSON.stringify({ buildNumber: 10000 + i, sourceRevision: rev })} -->`,
    ].join("\n");

    rawReleases.push({
      tag_name: tag,
      name: `Turboism ${version}`,
      draft: false,
      prerelease: channel !== "stable",
      published_at: new Date(Date.UTC(2026, 9, 1, 0, 0, 0) - i * 3600_000).toISOString(),
      body,
      assets: [
        {
          name: `TurboismInstaller-${version}.exe`,
          size: 24_500_000,
          browser_download_url: `${root}TurboismInstaller-${version}.exe`,
        },
        {
          name: `TurboismInstaller-${version}.exe.sha256`,
          size: 98,
          browser_download_url: `${root}TurboismInstaller-${version}.exe.sha256`,
        },
      ],
    });
  }

  return rawReleases;
}

test("100-release fixture benchmark: deduplication and locale compaction cut Flight payload by >60%", () => {
  const rawFixture = build100ReleaseFixture();
  const parsed = parseGitHubReleasesHistory(rawFixture);
  assert.equal(parsed.length, 100);

  // Simulate pre-fix baseline where `notes` duplicated `notesByLanguage.en` and all 4 locales were serialized
  const baselineHistory = {
    status: "ready" as const,
    releases: parsed.map((item) => ({
      ...item,
      notes: item.notesByLanguage?.en ?? item.notes,
    })),
    fetchedAt: "2026-10-01T12:00:00Z",
  };
  const deduplicatedHistory = {
    status: "ready" as const,
    releases: parsed,
    fetchedAt: "2026-10-01T12:00:00Z",
  };

  const baselineBytes = Buffer.byteLength(JSON.stringify(baselineHistory), "utf8");
  const deduplicatedBytes = Buffer.byteLength(JSON.stringify(deduplicatedHistory), "utf8");

  assert.ok(
    deduplicatedBytes < baselineBytes,
    `Deduplicating notes should reduce bytes (${deduplicatedBytes} < ${baselineBytes})`,
  );

  for (const locale of ["en", "zh", "ja", "ko"] as const) {
    const compacted = compactReleaseHistoryForLocale(deduplicatedHistory, locale);
    const compactedBytes = Buffer.byteLength(JSON.stringify(compacted), "utf8");
    const reductionPct = ((baselineBytes - compactedBytes) / baselineBytes) * 100;

    assert.ok(
      reductionPct > 60,
      `Expected >60% Flight payload reduction for ${locale}, got ${reductionPct.toFixed(1)}% (${baselineBytes} -> ${compactedBytes} bytes)`,
    );

    // Every release must still resolve its exact localized notes with fallback=false
    for (let i = 0; i < compacted.releases.length; i += 1) {
      const selected = selectReleaseNotes(compacted.releases[i], locale);
      const original = selectReleaseNotes(deduplicatedHistory.releases[i], locale);
      assert.deepEqual(selected, original);
    }
  }

  // Initial page slice renders CHANGELOG_PAGE_SIZE (15) instead of 100 releases
  assert.equal(CHANGELOG_PAGE_SIZE, 15);
  assert.equal(parsed.slice(0, CHANGELOG_PAGE_SIZE).length, 15);
});

test("ChangelogPage scopes serialization to resolveRequestLocale and LocaleProvider refreshes on change", () => {
  const changelogRoute = readFileSync(
    new URL("../src/app/changelog/page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(changelogRoute, /resolveRequestLocale\(\)/);
  assert.match(changelogRoute, /compactReleaseHistoryForLocale\(/);
  assert.match(changelogRoute, /initialHistoryLocale=\{locale\}/);

  const localeProvider = readFileSync(
    new URL("../src/components/locale-provider.tsx", import.meta.url),
    "utf8",
  );
  assert.match(localeProvider, /useRouter/);
  assert.match(localeProvider, /useTransition/);
  assert.match(localeProvider, /startTransition\(\(\) => \{\s*router\.refresh\(\);\s*\}\)/);

  const changelogView = readFileSync(
    new URL("../src/components/changelog-page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(changelogView, /useMemo/);
  assert.match(changelogView, /renderedNotesByTag/);
  assert.doesNotMatch(changelogView, /from\s+["']@\/components\/release-notes["']/);
  assert.match(changelogView, /data-changelog-load-more/);
  assert.match(changelogView, /setVisibleCount\(CHANGELOG_PAGE_SIZE\)/);

  for (const locale of ["en", "ko", "zh", "ja"] as const) {
    assert.ok(
      changelogCopy[locale].loadMore.trim().length > 0,
      `loadMore copy must exist for ${locale}`,
    );
  }
});

test("switching locale on compacted changelog history holds loaded notes instead of flashing empty text", () => {
  const rawFixture = build100ReleaseFixture().slice(0, 2);
  const parsed = parseGitHubReleasesHistory(rawFixture);
  const history = {
    status: "ready" as const,
    releases: parsed,
    fetchedAt: "2026-10-01T12:00:00Z",
  };

  // Simulate SSR in zh (compacted payload has notes: "" and notesByLanguage: { zh: "..." })
  const zhHistory = compactReleaseHistoryForLocale(history, "zh");
  const entry = zhHistory.releases[0];
  assert.equal(entry.notes, "");

  // Switching to ja or en before router.refresh() resolves must keep showing the loaded zh notes
  for (const nextLocale of ["ja", "en", "ko"] as const) {
    const held = selectReleaseNotesForLoadedLocale(entry, nextLocale, "zh");
    assert.equal(held.language, "zh");
    assert.equal(held.fallback, false);
    assert.match(held.text, /优化了 Cubism Editor/);

    // Even without loadedLanguage hint, available compacted locale notes are preserved
    const heldWithoutHint = selectReleaseNotesForLoadedLocale(entry, nextLocale);
    assert.equal(heldWithoutHint.language, "zh");
    assert.match(heldWithoutHint.text, /优化了 Cubism Editor/);
  }

  // Once router.refresh() delivers the ja-compacted payload, ja notes render directly
  const jaHistory = compactReleaseHistoryForLocale(history, "ja");
  const refreshed = selectReleaseNotesForLoadedLocale(jaHistory.releases[0], "ja", "ja");
  assert.equal(refreshed.language, "ja");
  assert.equal(refreshed.fallback, false);
  assert.match(refreshed.text, /パフォーマンスとメモリ使用量/);

  // Genuinely note-less entries still return empty text so text.notesEmpty can display
  const emptyEntry = { notes: "" };
  assert.deepEqual(selectReleaseNotesForLoadedLocale(emptyEntry, "ja", "zh"), {
    text: "",
    language: "en",
    fallback: true,
  });
});

test("100-release benchmark: server pre-renders and serializes at most 15 entries per batch", () => {
  const rawFixture = build100ReleaseFixture();
  const parsed = parseGitHubReleasesHistory(rawFixture);
  const history = {
    status: "ready" as const,
    releases: parsed,
    fetchedAt: "2026-10-01T12:00:00Z",
  };

  // Initial 'all' batch must invoke ReleaseNotes at most CHANGELOG_PAGE_SIZE (15) times
  let allRenderCalls = 0;
  const firstAllBatch = renderChangelogBatch(history, {
    channel: "all",
    offset: 0,
    limit: CHANGELOG_PAGE_SIZE,
    locale: "zh",
    renderReleaseNotes: ({ text, language }) => {
      allRenderCalls += 1;
      return `${language}:${text.slice(0, 24)}`;
    },
  });

  assert.equal(firstAllBatch.status, "ready");
  assert.equal(firstAllBatch.entries.length, CHANGELOG_PAGE_SIZE);
  assert.equal(Object.keys(firstAllBatch.renderedNotesByTag).length, CHANGELOG_PAGE_SIZE);
  assert.equal(allRenderCalls, CHANGELOG_PAGE_SIZE);
  assert.equal(firstAllBatch.totalCount, 100);
  assert.equal(firstAllBatch.hasMore, true);

  for (const entry of firstAllBatch.entries) {
    assert.equal(entry.notes, "");
    assert.equal("notesByLanguage" in entry, false);
    const noteSlot = firstAllBatch.renderedNotesByTag[entry.tag];
    assert.ok(noteSlot);
    assert.equal(noteSlot.language, "zh");
    assert.equal(noteSlot.fallback, false);
    assert.equal(noteSlot.hasNotes, true);
    assert.ok(noteSlot.content);
  }

  // Initial channel-filtered ('beta') batch only renders 15 matching beta entries
  const expectedBetaCount = parsed.filter((item) => item.channel === "beta").length;
  let betaRenderCalls = 0;
  const firstBetaBatch = renderChangelogBatch(history, {
    channel: "beta",
    offset: 0,
    limit: CHANGELOG_PAGE_SIZE,
    locale: "ja",
    renderReleaseNotes: ({ text, language }) => {
      betaRenderCalls += 1;
      return `${language}:${text.slice(0, 24)}`;
    },
  });

  assert.equal(firstBetaBatch.status, "ready");
  assert.equal(firstBetaBatch.entries.length, CHANGELOG_PAGE_SIZE);
  assert.equal(betaRenderCalls, CHANGELOG_PAGE_SIZE);
  assert.equal(firstBetaBatch.totalCount, expectedBetaCount);
  assert.equal(firstBetaBatch.hasMore, expectedBetaCount > CHANGELOG_PAGE_SIZE);
  assert.ok(firstBetaBatch.entries.every((entry) => entry.channel === "beta"));

  // Sequential pagination across all 100 releases covers every entry without duplicates
  const collectedTags: string[] = [];
  let offset = 0;
  let hasMore = true;
  let batchCount = 0;
  while (hasMore) {
    const batch = renderChangelogBatch(history, {
      channel: "all",
      offset,
      limit: CHANGELOG_PAGE_SIZE,
      locale: "en",
      renderReleaseNotes: ({ text }) => text.slice(0, 16),
    });
    assert.ok(batch.entries.length <= CHANGELOG_PAGE_SIZE);
    collectedTags.push(...batch.entries.map((entry) => entry.tag));
    offset += batch.entries.length;
    hasMore = batch.hasMore;
    batchCount += 1;
  }
  assert.equal(batchCount, Math.ceil(100 / CHANGELOG_PAGE_SIZE));
  assert.equal(collectedTags.length, 100);
  assert.equal(new Set(collectedTags).size, 100);
  assert.deepEqual(
    collectedTags,
    parsed.map((entry) => entry.tag),
  );
});

test("changelog batch helpers validate channel, offset, limit, and unavailable history", () => {
  assert.equal(parseChannelFilter("stable"), "stable");
  assert.equal(parseChannelFilter("beta"), "beta");
  assert.equal(parseChannelFilter("nightly"), "nightly");
  assert.equal(parseChannelFilter("all"), "all");
  assert.equal(parseChannelFilter("invalid"), "all");
  assert.equal(parseChannelFilter(undefined), "all");

  assert.equal(clampChangelogOffset(-10), 0);
  assert.equal(clampChangelogOffset(Number.NaN), 0);
  assert.equal(clampChangelogOffset(15.9), 15);
  assert.equal(clampChangelogOffset("30"), 30);

  assert.equal(clampChangelogLimit(undefined), CHANGELOG_PAGE_SIZE);
  assert.equal(clampChangelogLimit(999), CHANGELOG_PAGE_SIZE);
  assert.equal(clampChangelogLimit(0), 1);
  assert.equal(clampChangelogLimit(-5), 1);
  assert.equal(clampChangelogLimit(Number.POSITIVE_INFINITY), CHANGELOG_PAGE_SIZE);
  assert.equal(clampChangelogLimit(7), 7);

  const unavailable = { status: "unavailable" as const, releases: [], fetchedAt: "" };
  let renders = 0;
  const unavailableBatch = renderChangelogBatch(unavailable, {
    channel: "all",
    offset: 0,
    limit: CHANGELOG_PAGE_SIZE,
    locale: "en",
    renderReleaseNotes: () => {
      renders += 1;
      return "should-not-render";
    },
  });
  assert.equal(unavailableBatch.status, "unavailable");
  assert.equal(unavailableBatch.entries.length, 0);
  assert.equal(unavailableBatch.totalCount, 0);
  assert.equal(unavailableBatch.hasMore, false);
  assert.equal(renders, 0);

  const parsed = parseGitHubReleasesHistory(build100ReleaseFixture());
  const ready = { status: "ready" as const, releases: parsed, fetchedAt: "2026-10-01T12:00:00Z" };
  const clamped = sliceChangelogHistory(ready, { channel: "unknown", offset: 200, limit: 999 });
  assert.equal(clamped.slicedHistory.releases.length, 0);
  assert.equal(clamped.totalCount, 100);
  assert.equal(clamped.hasMore, false);
});

test("changelog route slices initial batch before rendering and Server Action reuses shared cache", () => {
  const changelogRoute = readFileSync(
    new URL("../src/app/changelog/page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(changelogRoute, /sliceChangelogHistory\(/);
  assert.match(changelogRoute, /limit:\s*CHANGELOG_PAGE_SIZE/);
  assert.match(changelogRoute, /initialTotalCount=\{initialBatch\.totalCount\}/);

  const actionsSource = readFileSync(
    new URL("../src/app/changelog/actions.ts", import.meta.url),
    "utf8",
  );
  assert.match(actionsSource, /^["']use server["'];/m);
  assert.match(actionsSource, /from ["']@\/lib\/releases\/cached-history["']/);
  assert.match(actionsSource, /getSharedReleaseHistory\(\)/);
  assert.doesNotMatch(actionsSource, /\bloadReleaseHistory\b/);
  assert.match(actionsSource, /renderChangelogBatch\(/);
});

test("100-release search index caches by (fetchedAt, locale) across repeated and deserialized requests with bounded LRU eviction", () => {
  const parsed = parseGitHubReleasesHistory(build100ReleaseFixture());

  function instrumentReleases(source: typeof parsed) {
    let notesReads = 0;
    const releases = source.map((entry) => {
      const clone = { ...entry };
      const locales = entry.notesByLanguage;
      Object.defineProperty(clone, "notesByLanguage", {
        enumerable: true,
        configurable: true,
        get() {
          notesReads += 1;
          return locales;
        },
      });
      return clone;
    });
    return {
      releases,
      getNotesReads: () => notesReads,
    };
  }

  // Empty query must not trigger index construction at all
  const noQueryFixture = instrumentReleases(parsed);
  const noQueryResult = sliceChangelogHistory(
    {
      status: "ready",
      releases: noQueryFixture.releases,
      fetchedAt: "2026-10-01T13:00:00Z",
    },
    { query: "", locale: "zh" },
  );
  assert.equal(noQueryResult.totalCount, 100);
  assert.equal(noQueryFixture.getNotesReads(), 0);

  // First query builds the (fetchedAt, zh) index once
  const firstRequest = instrumentReleases(parsed);
  const snapshotHistory = {
    status: "ready" as const,
    releases: firstRequest.releases,
    fetchedAt: "2026-10-01T13:05:00Z",
  };
  const miss1 = sliceChangelogHistory(snapshotHistory, {
    query: "不存在的关键词",
    locale: "zh",
  });
  assert.equal(miss1.totalCount, 0);
  const initialReads = firstRequest.getNotesReads();
  assert.ok(initialReads >= 100, `Expected initial index build to read notes, got ${initialReads}`);

  // Repeated searches on the same reference hit WeakMap with zero additional note reads
  const targetRelease = parsed.find((r) => r.version.startsWith("0.75.3"));
  assert.ok(targetRelease);
  const versionHit = sliceChangelogHistory(snapshotHistory, {
    query: "0.75.3",
    locale: "zh",
  });
  assert.equal(versionHit.totalCount, 1);
  assert.equal(versionHit.slicedHistory.releases[0]?.version, targetRelease.version);
  assert.equal(firstRequest.getNotesReads(), initialReads);

  const zhBodyHit = sliceChangelogHistory(snapshotHistory, {
    query: "时间轴性能 10042",
    locale: "zh",
  });
  assert.equal(zhBodyHit.totalCount, 1);
  assert.equal(zhBodyHit.slicedHistory.releases[0]?.buildNumber, 10042);
  assert.equal(firstRequest.getNotesReads(), initialReads);

  // Cross-request deserialized copy with the same fetchedAt & signature hits bounded snapshot Map
  const deserializedRequest = instrumentReleases(parsed);
  const deserializedHit = sliceChangelogHistory(
    {
      status: "ready",
      releases: deserializedRequest.releases,
      fetchedAt: "2026-10-01T13:05:00Z",
    },
    { query: "0.75.3", locale: "zh" },
  );
  assert.equal(deserializedHit.totalCount, 1);
  assert.equal(deserializedRequest.getNotesReads(), 0);
  // Returned release must come from the current request's array, not the previous snapshot
  assert.equal(
    deserializedHit.slicedHistory.releases[0],
    deserializedRequest.releases.find((r) => r.version === targetRelease.version),
  );

  // Empty fetchedAt skips module-level Map cache for new array references
  const emptyFetchedAt1 = instrumentReleases(parsed);
  sliceChangelogHistory(
    { status: "ready", releases: emptyFetchedAt1.releases, fetchedAt: "" },
    { query: "0.75.3", locale: "zh" },
  );
  assert.ok(emptyFetchedAt1.getNotesReads() >= 100);

  const emptyFetchedAt2 = instrumentReleases(parsed);
  sliceChangelogHistory(
    { status: "ready", releases: emptyFetchedAt2.releases, fetchedAt: "" },
    { query: "0.75.3", locale: "zh" },
  );
  assert.ok(emptyFetchedAt2.getNotesReads() >= 100);

  // Bounded LRU eviction (max 8 entries): populate 8 newer (fetchedAt, locale) keys so the oldest is evicted
  for (let i = 1; i <= 8; i += 1) {
    const req = instrumentReleases(parsed);
    sliceChangelogHistory(
      {
        status: "ready",
        releases: req.releases,
        fetchedAt: `2026-10-01T14:0${i}:00Z`,
      },
      { query: "0.75.3", locale: "en" },
    );
    assert.ok(req.getNotesReads() >= 100);
  }

  // The most recent entry (i=8) must still be cached on a fresh deserialized copy
  const recentCheck = instrumentReleases(parsed);
  sliceChangelogHistory(
    {
      status: "ready",
      releases: recentCheck.releases,
      fetchedAt: "2026-10-01T14:08:00Z",
    },
    { query: "0.75.3", locale: "en" },
  );
  assert.equal(recentCheck.getNotesReads(), 0);

  // The oldest entry (13:05:00Z / zh) must have been evicted, so a fresh deserialized copy rebuilds it
  const evictedCheck = instrumentReleases(parsed);
  sliceChangelogHistory(
    {
      status: "ready",
      releases: evictedCheck.releases,
      fetchedAt: "2026-10-01T13:05:00Z",
    },
    { query: "0.75.3", locale: "zh" },
  );
  assert.ok(
    evictedCheck.getNotesReads() >= 100,
    `Expected evicted snapshot to rebuild index, got ${evictedCheck.getNotesReads()} reads`,
  );
});
