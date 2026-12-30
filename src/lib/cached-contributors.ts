import { unstable_cache } from "next/cache";
import { parseContributors, type Contributor } from "./contributors";

export const UPSTREAM_CONTRIBUTORS_URL = "https://thanks.turboism.dev/thanks/contributors.json";
export const SHARED_CONTRIBUTORS_CACHE_KEY = ["turboism-contributors-v1"];
export const SHARED_CONTRIBUTORS_REVALIDATE_SECONDS = 300;
export const SHARED_CONTRIBUTORS_FAILURE_TTL_MS = 30_000;
export const CONTRIBUTORS_FETCH_TIMEOUT_MS = 2_500;

export interface ContributorsLoadResult {
  readonly status: "ready" | "unavailable";
  readonly contributors: readonly Contributor[];
}

export class ContributorsUnavailableError extends Error {
  readonly result: ContributorsLoadResult;

  constructor(result: ContributorsLoadResult) {
    super("Supporter list unavailable");
    this.name = "ContributorsUnavailableError";
    this.result = result;
  }
}

/**
 * Fetches and sanitizes the supporter roster from the upstream thanks endpoint
 * with a strict abort timeout so slow or failing upstream responses never stall SSR.
 */
export async function loadContributorsFromUpstream({
  url = UPSTREAM_CONTRIBUTORS_URL,
  fetchImpl = fetch,
  timeoutMs = CONTRIBUTORS_FETCH_TIMEOUT_MS,
}: {
  url?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
} = {}): Promise<ContributorsLoadResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      return { status: "unavailable", contributors: [] };
    }
    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) {
      return { status: "unavailable", contributors: [] };
    }
    const parsed = parseContributors(payload);
    return { status: "ready", contributors: parsed };
  } catch {
    return { status: "unavailable", contributors: [] };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Throws when `loadContributorsFromUpstream` returns `status: "unavailable"` so `unstable_cache`
 * does not persist transient outages for the full revalidation window.
 */
export async function fetchReadyContributors(
  loader: () => Promise<ContributorsLoadResult> = () => loadContributorsFromUpstream(),
): Promise<ContributorsLoadResult> {
  const result = await loader();
  if (result.status !== "ready") {
    throw new ContributorsUnavailableError(result);
  }
  return result;
}

/**
 * Wraps the cached contributors loader with a short-TTL failure cooldown to prevent
 * upstream stampedes during outages without locking unavailable states into `unstable_cache`.
 */
export function createSharedContributorsLoader({
  loadCached,
  now = Date.now,
  failureTtlMs = SHARED_CONTRIBUTORS_FAILURE_TTL_MS,
}: {
  loadCached: () => Promise<ContributorsLoadResult>;
  now?: () => number;
  failureTtlMs?: number;
}): () => Promise<ContributorsLoadResult> {
  let recentFailure: { result: ContributorsLoadResult; expiresAt: number } | null = null;

  return async function loadSharedContributors(): Promise<ContributorsLoadResult> {
    const currentTime = now();
    if (recentFailure && currentTime < recentFailure.expiresAt) {
      return recentFailure.result;
    }

    try {
      const result = await loadCached();
      if (result && result.status === "ready") {
        recentFailure = null;
        return result;
      }
      const fallback: ContributorsLoadResult =
        result && result.status === "unavailable"
          ? result
          : { status: "unavailable", contributors: [] };
      recentFailure = { result: fallback, expiresAt: now() + failureTtlMs };
      return fallback;
    } catch (error) {
      const fallback: ContributorsLoadResult =
        error instanceof ContributorsUnavailableError
          ? error.result
          : { status: "unavailable", contributors: [] };
      recentFailure = { result: fallback, expiresAt: now() + failureTtlMs };
      return fallback;
    }
  };
}

const getCachedReadyContributors = unstable_cache(
  async () => fetchReadyContributors(),
  SHARED_CONTRIBUTORS_CACHE_KEY,
  { revalidate: SHARED_CONTRIBUTORS_REVALIDATE_SECONDS },
);

/**
 * Shared server-side supporter roster loader used by `/sponsor` SSR.
 */
export const getSharedContributors = createSharedContributorsLoader({
  loadCached: getCachedReadyContributors,
});
