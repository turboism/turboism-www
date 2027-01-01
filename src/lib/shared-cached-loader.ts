export interface SharedLoadResult {
  readonly status: "ready" | "unavailable";
}

export class SharedResourceUnavailableError<T extends SharedLoadResult> extends Error {
  readonly result: T;

  constructor(message: string, result: T, name = "SharedResourceUnavailableError") {
    super(message);
    this.name = name;
    this.result = result;
  }
}

/**
 * Throws when a loader returns a non-ready result so callers such as `unstable_cache`
 * do not persist transient outages for the full revalidation window.
 */
export async function fetchReadyResource<T extends SharedLoadResult>(
  loader: () => Promise<T>,
  createUnavailableError: (result: T) => SharedResourceUnavailableError<T>,
): Promise<T> {
  const result = await loader();
  if (result.status !== "ready") {
    throw createUnavailableError(result);
  }
  return result;
}

export interface SharedCachedLoaderOptions<T extends SharedLoadResult> {
  loadCached: () => Promise<T>;
  now?: () => number;
  failureTtlMs: number;
  isUnavailableError?: (error: unknown) => error is SharedResourceUnavailableError<T>;
  createFallback: (timestampMs: number) => T;
}

/**
 * Wraps a cached resource loader with a short-TTL failure cooldown (plain data only,
 * safe across Cloudflare Workers isolate requests) to prevent upstream stampedes during
 * outages without locking unavailable states into a long-lived cache.
 */
export function createSharedCachedLoader<T extends SharedLoadResult>({
  loadCached,
  now = Date.now,
  failureTtlMs,
  isUnavailableError = (error): error is SharedResourceUnavailableError<T> =>
    error instanceof SharedResourceUnavailableError,
  createFallback,
}: SharedCachedLoaderOptions<T>): () => Promise<T> {
  let recentFailure: { result: T; expiresAt: number } | null = null;

  return async function loadSharedResource(): Promise<T> {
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
      const failedAt = now();
      const fallback: T =
        result && result.status === "unavailable" ? result : createFallback(failedAt);
      recentFailure = { result: fallback, expiresAt: failedAt + failureTtlMs };
      return fallback;
    } catch (error) {
      const failedAt = now();
      const fallback: T = isUnavailableError(error) ? error.result : createFallback(failedAt);
      recentFailure = { result: fallback, expiresAt: failedAt + failureTtlMs };
      return fallback;
    }
  };
}
