import { unstable_cache } from "next/cache";
import { loadReleaseHistory, type ReleaseHistoryResult } from "./history.mjs";

export const SHARED_RELEASE_HISTORY_CACHE_KEY = ["turboism-release-history-v1"];
export const SHARED_RELEASE_HISTORY_REVALIDATE_SECONDS = 300;
export const SHARED_RELEASE_HISTORY_FAILURE_TTL_MS = 30_000;

export class ReleaseHistoryUnavailableError extends Error {
  readonly result: ReleaseHistoryResult;

  constructor(result: ReleaseHistoryResult) {
    super("GitHub release history unavailable");
    this.name = "ReleaseHistoryUnavailableError";
    this.result = result;
  }
}

/**
 * Throws when `loadReleaseHistory` returns `status: "unavailable"` so `unstable_cache`
 * (and Cloudflare R2 incremental cache) does not persist transient failures for the full TTL.
 */
export async function fetchReadyReleaseHistory(
  loader: () => Promise<ReleaseHistoryResult> = () => loadReleaseHistory(),
): Promise<ReleaseHistoryResult> {
  const history = await loader();
  if (history.status !== "ready") {
    throw new ReleaseHistoryUnavailableError(history);
  }
  return history;
}

/**
 * Wraps a cached release-history loader with a short-TTL failure cooldown (plain data only,
 * safe across Cloudflare Workers isolate requests) to prevent upstream stampedes during outages
 * without locking `status: "unavailable"` into the long-lived `unstable_cache`.
 */
export function createSharedReleaseHistoryLoader({
  loadCached,
  now = Date.now,
  failureTtlMs = SHARED_RELEASE_HISTORY_FAILURE_TTL_MS,
}: {
  loadCached: () => Promise<ReleaseHistoryResult>;
  now?: () => number;
  failureTtlMs?: number;
}): () => Promise<ReleaseHistoryResult> {
  let recentFailure: { result: ReleaseHistoryResult; expiresAt: number } | null = null;

  return async function loadSharedReleaseHistory(): Promise<ReleaseHistoryResult> {
    const currentTime = now();
    if (recentFailure && currentTime < recentFailure.expiresAt) {
      return recentFailure.result;
    }

    try {
      const history = await loadCached();
      if (history && history.status === "ready") {
        recentFailure = null;
        return history;
      }
      const fallback: ReleaseHistoryResult =
        history && history.status === "unavailable"
          ? history
          : { status: "unavailable", releases: [], fetchedAt: new Date(now()).toISOString() };
      recentFailure = { result: fallback, expiresAt: now() + failureTtlMs };
      return fallback;
    } catch (error) {
      const fallback: ReleaseHistoryResult =
        error instanceof ReleaseHistoryUnavailableError
          ? error.result
          : { status: "unavailable", releases: [], fetchedAt: new Date(now()).toISOString() };
      recentFailure = { result: fallback, expiresAt: now() + failureTtlMs };
      return fallback;
    }
  };
}

const getCachedReadyReleaseHistory = unstable_cache(
  async () => fetchReadyReleaseHistory(),
  SHARED_RELEASE_HISTORY_CACHE_KEY,
  { revalidate: SHARED_RELEASE_HISTORY_REVALIDATE_SECONDS },
);

/**
 * Shared server-side release history entry point used by both `/download` and `/changelog`.
 * Shares a single `unstable_cache` key so both routes coalesce onto one upstream GitHub request
 * per cache window and apply their own lightweight in-memory projections.
 */
export const getSharedReleaseHistory = createSharedReleaseHistoryLoader({
  loadCached: getCachedReadyReleaseHistory,
});
