import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import type { ReleaseHistoryResult } from "../src/lib/releases/history.mjs";
import {
  createSharedReleaseHistoryLoader,
  fetchReadyReleaseHistory,
  ReleaseHistoryUnavailableError,
  SHARED_RELEASE_HISTORY_CACHE_KEY,
  SHARED_RELEASE_HISTORY_FAILURE_TTL_MS,
  SHARED_RELEASE_HISTORY_REVALIDATE_SECONDS,
} from "../src/lib/releases/cached-history";

const readyHistory: ReleaseHistoryResult = {
  status: "ready",
  releases: [],
  fetchedAt: "2026-10-01T12:00:00.000Z",
};

const unavailableHistory: ReleaseHistoryResult = {
  status: "unavailable",
  releases: [],
  fetchedAt: "2026-10-01T12:00:00.000Z",
};

test("fetchReadyReleaseHistory throws on unavailable so unstable_cache does not persist outages", async () => {
  const ready = await fetchReadyReleaseHistory(async () => readyHistory);
  assert.deepEqual(ready, readyHistory);

  await assert.rejects(
    () => fetchReadyReleaseHistory(async () => unavailableHistory),
    (error: unknown) =>
      error instanceof ReleaseHistoryUnavailableError &&
      error.result.status === "unavailable" &&
      error.result.fetchedAt === unavailableHistory.fetchedAt,
  );
});

test("createSharedReleaseHistoryLoader short-caches failures to prevent stampedes and recovers after TTL", async () => {
  let clock = 1_000;
  let calls = 0;
  let shouldFail = true;

  const load = createSharedReleaseHistoryLoader({
    now: () => clock,
    failureTtlMs: 30_000,
    loadCached: async () => {
      calls += 1;
      if (shouldFail) {
        throw new ReleaseHistoryUnavailableError({
          status: "unavailable",
          releases: [],
          fetchedAt: new Date(clock).toISOString(),
        });
      }
      return readyHistory;
    },
  });

  // First failure triggers upstream once and caches unavailable for 30s
  const first = await load();
  assert.equal(first.status, "unavailable");
  assert.equal(calls, 1);

  // Subsequent requests within cooldown window return cached unavailable without calling upstream
  clock += 10_000;
  const second = await load();
  assert.equal(second.status, "unavailable");
  assert.equal(calls, 1);

  // After failure TTL expires and upstream recovers, returns ready immediately
  clock += 25_000;
  shouldFail = false;
  const recovered = await load();
  assert.equal(recovered.status, "ready");
  assert.equal(calls, 2);

  // Subsequent call hits cached loader normally (no stale failure cooldown)
  const steady = await load();
  assert.equal(steady.status, "ready");
  assert.equal(calls, 3);
});

test("/download and /changelog share a single release history cache entry without duplicate cache keys", () => {
  assert.deepEqual(SHARED_RELEASE_HISTORY_CACHE_KEY, ["turboism-release-history-v1"]);
  assert.ok(
    SHARED_RELEASE_HISTORY_REVALIDATE_SECONDS >= 180 &&
      SHARED_RELEASE_HISTORY_REVALIDATE_SECONDS <= 300,
  );
  assert.ok(
    SHARED_RELEASE_HISTORY_FAILURE_TTL_MS > 0 &&
      SHARED_RELEASE_HISTORY_FAILURE_TTL_MS < SHARED_RELEASE_HISTORY_REVALIDATE_SECONDS * 1000,
  );

  const downloadPage = readFileSync(
    new URL("../src/app/download/page.tsx", import.meta.url),
    "utf8",
  );
  const changelogPage = readFileSync(
    new URL("../src/app/changelog/page.tsx", import.meta.url),
    "utf8",
  );

  // Both routes import and call the shared cache entry point
  assert.match(downloadPage, /from ['"]@\/lib\/releases\/cached-history['"]/);
  assert.match(downloadPage, /getSharedReleaseHistory\(\)/);
  assert.match(downloadPage, /projectDownloadReleaseHistory\(/);

  assert.match(changelogPage, /from ['"]@\/lib\/releases\/cached-history['"]/);
  assert.match(changelogPage, /getSharedReleaseHistory\(\)/);

  // Neither route defines legacy duplicate release-history cache keys or calls loadReleaseHistory directly
  assert.doesNotMatch(downloadPage, /turboism-download-history-v2/);
  assert.doesNotMatch(downloadPage, /\bloadReleaseHistory\b/);
  assert.doesNotMatch(changelogPage, /turboism-changelog-history-v1/);
  assert.doesNotMatch(changelogPage, /\bloadReleaseHistory\b/);
  assert.doesNotMatch(changelogPage, /unstable_cache/);
});
