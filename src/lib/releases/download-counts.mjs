import { API_ORIGIN } from "./client.mjs";
import { decodeStrictUtf8Json, readLimitedBytes, resolveGithubToken } from "./http-helpers.mjs";

const GITHUB_RELEASES_URL = "https://api.github.com/repos/turboism/Turboism/releases";
const RELEASE_PAGE_SIZE = 100;
export const MAX_RELEASE_PAGES = 100;
const RELEASE_PAGE_CONCURRENCY = 4;
const RELEASE_TIMEOUT_MS = 15000;
const STATISTICS_TIMEOUT_MS = 10000;
const STATISTICS_CONCURRENCY = 8;
export const DEFAULT_ACTIVE_VERSION_WINDOW = 10;
export const DEFAULT_ACTIVE_VERSION_TTL_MS = 900 * 1000;
export const DEFAULT_HISTORICAL_VERSION_TTL_MS = 86_400 * 1000;
const DEFAULT_STATISTICS_MAX_RETRIES = 2;
const DEFAULT_STATISTICS_RETRY_DELAY_MS = 100;
const DEFAULT_CACHE_MODE = "no-store";
const HTTP_NOT_MODIFIED = 304;
const HTTP_NOT_FOUND = 404;
const HTTP_SERVER_ERROR_MIN = 500;
const HTTP_SERVER_ERROR_MAX = 599;
const EMPTY_COUNT = 0;
const FIRST_PAGE = 1;
const JSON_ACCEPT = { Accept: "application/json" };
const NEXT_PAGE_LINK = /rel="next"/i;
const LAST_PAGE_LINK = /<([^>]+)>\s*;\s*rel="last"/i;
const LEGACY_DEDUP_WINDOW_SECONDS = 1800;
const DAILY_DEDUP_WINDOW_SECONDS = 86400;
const SUPPORTED_DEDUP_WINDOWS = new Set([LEGACY_DEDUP_WINDOW_SECONDS, DAILY_DEDUP_WINDOW_SECONDS]);
const LEGACY_ASSET_COUNT = 4;
const STANDARD_ASSET_COUNT = 2;
const RELEASE_TAG_PREFIX = "v";
const INCOMPLETE_RELEASE_ERROR = "Release enumeration was incomplete";

class TransientStatisticsError extends Error {
  constructor(message) {
    super(message);
    this.name = "TransientStatisticsError";
  }
}

class FatalStatisticsError extends Error {
  constructor(message) {
    super(message);
    this.name = "FatalStatisticsError";
  }
}

function downloadAssetNames(version, legacy = false) {
  const installer = `TurboismInstaller-${version}.exe`;
  return legacy
    ? [
        installer,
        `TurboismInstaller-${version}.jar`,
        `turboism-${version}-full.zip`,
        `turboism-${version}-lite.zip`,
      ]
    : [installer, `turboism-${version}.zip`];
}

const validVersion = (version) =>
  typeof version === "string" &&
  version.length <= 96 &&
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.test(version);
const count = (value) => value === null || (Number.isSafeInteger(value) && value >= 0);
const date = (value) => typeof value === "string" && Number.isFinite(Date.parse(value));
function require(ok) {
  if (!ok) throw new Error("Invalid download statistics");
}

/** Statistics are optional: never feed a failure back into release validation. */
export function validateDownloadCounts(value, version) {
  require(validVersion(version));
  const d = value;
  require(
    d &&
      d.schemaVersion === 1 &&
      d.version === version &&
      d.tag === "v" + version &&
      d.unit === "download_requests",
  );
  require(["ready", "partial"].includes(d.status));
  require(d.official && d.github && count(d.official.count) && count(d.github.count));
  require(d.official.since === null || date(d.official.since));
  require(d.github.asOf === null || date(d.github.asOf));
  require(d.official.count === null || date(d.official.since));
  require(d.github.count === null || date(d.github.asOf));
  const internalBaseline = d.github.internalBaseline;
  require(internalBaseline === undefined || (internalBaseline !== null && count(internalBaseline)));
  require(SUPPORTED_DEDUP_WINDOWS.has(d.official.dedupWindowSeconds) && date(d.asOf));
  const complete = d.official.count !== null && d.github.count !== null;
  const total = complete ? d.official.count + d.github.count : null;
  require(count(total) && d.total === total && (d.status === "ready") === complete);
  let assets;
  if (d.assets !== undefined) {
    require(
      Array.isArray(d.assets) &&
        [STANDARD_ASSET_COUNT, LEGACY_ASSET_COUNT].includes(d.assets.length),
    );
    const names = downloadAssetNames(version, d.assets.length === LEGACY_ASSET_COUNT);
    const seen = new Set();
    assets = d.assets.map((a) => {
      require(a && names.includes(a.name) && !seen.has(a.name));
      seen.add(a.name);
      require(
        typeof a.sha256 === "string" &&
          /^[a-f0-9]{64}$/.test(a.sha256) &&
          a.key === `files/${a.sha256}/${a.name}`,
      );
      require(count(a.official) && count(a.github) && count(a.total));
      const expected = a.official === null || a.github === null ? null : a.official + a.github;
      require(count(expected) && a.total === expected);
      return {
        key: a.key,
        name: a.name,
        sha256: a.sha256,
        official: a.official,
        github: a.github,
        total: a.total,
      };
    });
    for (const source of ["official", "github"]) {
      const values = assets.map((a) => a[source]);
      const sum = values.some((n) => n === null) ? null : values.reduce((a, b) => a + b, 0);
      require(count(sum) && sum === d[source].count);
    }
  }
  return {
    schemaVersion: 1,
    status: d.status,
    version,
    tag: d.tag,
    unit: d.unit,
    total,
    ...(assets ? { assets } : {}),
    official: {
      count: d.official.count,
      since: d.official.since,
      dedupWindowSeconds: d.official.dedupWindowSeconds,
    },
    github: {
      count: d.github.count,
      asOf: d.github.asOf,
      ...(internalBaseline === undefined ? {} : { internalBaseline }),
    },
    asOf: d.asOf,
  };
}

const isNonNegativeSafeInt = (value) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

function isValidCachedVersionSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== "object") return false;
  if (snapshot.kind === "untracked") return true;
  if (snapshot.kind === "official") {
    return (
      isNonNegativeSafeInt(snapshot.officialCount) &&
      isNonNegativeSafeInt(snapshot.total) &&
      (snapshot.internalBaseline === undefined || isNonNegativeSafeInt(snapshot.internalBaseline))
    );
  }
  return false;
}

export function createTieredVersionCache({
  now = Date.now,
  activeTtlMs = DEFAULT_ACTIVE_VERSION_TTL_MS,
  historicalTtlMs = DEFAULT_HISTORICAL_VERSION_TTL_MS,
} = {}) {
  const entries = new Map();
  const staleSnapshots = new Map();

  return {
    async getOrLoad(version, tier, loader) {
      const ttlMs = tier === "historical" ? historicalTtlMs : activeTtlMs;
      const currentTime = now();
      const existing = entries.get(version);
      if (existing && existing.tier === tier && currentTime < existing.expiresAt) {
        return existing.snapshot;
      }
      const snapshot = await loader();
      if (!isValidCachedVersionSnapshot(snapshot)) {
        throw new FatalStatisticsError("Invalid download statistics snapshot");
      }
      entries.set(version, {
        tier,
        snapshot,
        expiresAt: now() + ttlMs,
      });
      staleSnapshots.set(version, snapshot);
      return snapshot;
    },
    getStale(version) {
      return staleSnapshots.get(version) ?? null;
    },
    setStale(version, snapshot) {
      if (isValidCachedVersionSnapshot(snapshot)) {
        staleSnapshots.set(version, snapshot);
      }
    },
  };
}

function sleepWithSignal(ms, signal) {
  if (ms <= 0 || signal?.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

async function readDownloadCounts(version, fetcher, signal, options = {}) {
  if (!validVersion(version) || signal?.aborted) return null;
  const cache = options?.cache ?? DEFAULT_CACHE_MODE;
  try {
    const timeout = AbortSignal.timeout(STATISTICS_TIMEOUT_MS);
    const response = await fetcher(`${API_ORIGIN}/v1/downloads/${version}.json`, {
      headers: { Accept: "application/json" },
      redirect: "error",
      cache,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (response.status === HTTP_NOT_FOUND) return undefined;
    if (
      !response.ok ||
      !response.headers.get("content-type")?.includes("application/json") ||
      !response.body
    )
      return null;
    const bytes = await readLimitedBytes(response, 16384);
    if (signal?.aborted) return null;
    return validateDownloadCounts(decodeStrictUtf8Json(bytes), version);
  } catch {
    return null;
  }
}

async function fetchVersionStatisticsOnce(version, fetcher, signal, options = {}) {
  if (!validVersion(version)) return { status: "invalid" };
  if (signal?.aborted) return { status: "aborted" };
  const cache = options?.cache ?? DEFAULT_CACHE_MODE;
  try {
    const timeout = AbortSignal.timeout(STATISTICS_TIMEOUT_MS);
    const response = await fetcher(`${API_ORIGIN}/v1/downloads/${version}.json`, {
      headers: { Accept: "application/json" },
      redirect: "error",
      cache,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (signal?.aborted) return { status: "aborted" };
    if (response.status === HTTP_NOT_FOUND) {
      return { status: "untracked", snapshot: { kind: "untracked" } };
    }
    if (response.status >= HTTP_SERVER_ERROR_MIN && response.status <= HTTP_SERVER_ERROR_MAX) {
      return { status: "transient_error" };
    }
    if (
      !response.ok ||
      !response.headers.get("content-type")?.includes("application/json") ||
      !response.body
    ) {
      return { status: "invalid" };
    }
    const bytes = await readLimitedBytes(response, 16384);
    if (signal?.aborted) return { status: "aborted" };
    const statistics = validateDownloadCounts(decodeStrictUtf8Json(bytes), version);
    if (
      statistics.status !== "ready" ||
      statistics.total === null ||
      statistics.official.count === null
    ) {
      return { status: "invalid" };
    }
    return {
      status: "ready",
      snapshot: {
        kind: "official",
        officialCount: statistics.official.count,
        total: statistics.total,
        ...(statistics.github.internalBaseline === undefined
          ? {}
          : { internalBaseline: statistics.github.internalBaseline }),
      },
    };
  } catch (error) {
    if (signal?.aborted) return { status: "aborted" };
    if (
      error?.name === "LimitedBodyError" ||
      error instanceof SyntaxError ||
      error?.message === "Invalid download statistics"
    ) {
      return { status: "invalid" };
    }
    return { status: "transient_error" };
  }
}

async function fetchVersionStatisticsWithRetry(version, fetcher, signal, options = {}) {
  const maxRetries =
    Number.isSafeInteger(options?.maxRetries) && options.maxRetries >= 0
      ? options.maxRetries
      : DEFAULT_STATISTICS_MAX_RETRIES;
  const retryDelayMs =
    Number.isSafeInteger(options?.retryDelayMs) && options.retryDelayMs >= 0
      ? options.retryDelayMs
      : DEFAULT_STATISTICS_RETRY_DELAY_MS;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const outcome = await fetchVersionStatisticsOnce(version, fetcher, signal, options);
    if (outcome.status !== "transient_error" || attempt === maxRetries) {
      return outcome;
    }
    await sleepWithSignal(retryDelayMs * 2 ** attempt, signal);
    if (signal?.aborted) return { status: "aborted" };
  }
  return { status: "transient_error" };
}

export async function loadDownloadCounts(version, fetcher = fetch, signal, options) {
  return (await readDownloadCounts(version, fetcher, signal, options)) ?? null;
}

export async function loadChannelDownloadCount(channel, fetcher = fetch, signal) {
  if (signal?.aborted) return null;
  try {
    const timeout = AbortSignal.timeout(4000);
    const res = await fetcher(`${API_ORIGIN}/v1/releases/${channel}.json`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!res.ok) return null;
    const doc = await res.json();
    const version = doc?.release?.version;
    if (!version) return null;
    const stats = await loadDownloadCounts(version, fetcher, signal);
    return typeof stats?.total === "number" ? stats.total : null;
  } catch {
    return null;
  }
}

async function resolveVersionSnapshot(version, tier, fetcher, signal, options) {
  const versionCache = options?.versionCache;
  const loadLiveSnapshot = async () => {
    const outcome = await fetchVersionStatisticsWithRetry(version, fetcher, signal, options);
    if (outcome.status === "ready" || outcome.status === "untracked") {
      return outcome.snapshot;
    }
    if (outcome.status === "transient_error") {
      throw new TransientStatisticsError(`Transient statistics error for ${version}`);
    }
    throw new FatalStatisticsError(`Invalid or aborted statistics for ${version}`);
  };

  try {
    const snapshot = versionCache?.getOrLoad
      ? await versionCache.getOrLoad(version, tier, loadLiveSnapshot)
      : await loadLiveSnapshot();
    if (!isValidCachedVersionSnapshot(snapshot)) return null;
    await versionCache?.setStale?.(version, snapshot);
    return snapshot;
  } catch (error) {
    if (signal?.aborted) return null;
    if (error instanceof TransientStatisticsError) {
      const stale = await versionCache?.getStale?.(version);
      if (isValidCachedVersionSnapshot(stale)) {
        return stale;
      }
    }
    return null;
  }
}

export async function loadCumulativeDownloadCount(fetcher = fetch, signal, options = {}) {
  if (signal?.aborted) return null;
  const requestedConcurrency = options?.concurrency;
  const concurrency =
    Number.isSafeInteger(requestedConcurrency) && requestedConcurrency > 0
      ? requestedConcurrency
      : STATISTICS_CONCURRENCY;
  const requestedActiveWindow = options?.activeWindowSize;
  const activeWindowSize =
    Number.isSafeInteger(requestedActiveWindow) && requestedActiveWindow >= 0
      ? requestedActiveWindow
      : DEFAULT_ACTIVE_VERSION_WINDOW;
  const cache = options?.cache ?? DEFAULT_CACHE_MODE;
  const versionOptions = {
    cache,
    versionCache: options?.versionCache,
    maxRetries: options?.maxRetries,
    retryDelayMs: options?.retryDelayMs,
  };
  try {
    const versions = await loadPublishedDownloadCounts(fetcher, signal, options);
    const entries = [...versions.entries()];
    const workerCount = Math.min(concurrency, entries.length);
    let nextIndex = EMPTY_COUNT;
    let total = EMPTY_COUNT;
    let failed = false;
    const poolController = new AbortController();
    const workerSignal = signal
      ? AbortSignal.any([signal, poolController.signal])
      : poolController.signal;

    const runWorker = async () => {
      while (!failed && !workerSignal.aborted) {
        const index = nextIndex++;
        if (index >= entries.length) return;
        const [version, githubCount] = entries[index];
        const tier = index < activeWindowSize ? "active" : "historical";
        const snapshot = await resolveVersionSnapshot(
          version,
          tier,
          fetcher,
          workerSignal,
          versionOptions,
        );
        if (failed || workerSignal.aborted) return;
        if (!snapshot) {
          failed = true;
          poolController.abort();
          return;
        }
        let versionTotal;
        // Untracked releases predate the official mirror and retain their GitHub counts.
        if (snapshot.kind === "untracked") {
          versionTotal = githubCount;
        } else {
          const baseline = snapshot.internalBaseline;
          // Historical API snapshots retain official totals but stop refreshing GitHub counts.
          versionTotal =
            baseline === undefined
              ? snapshot.total
              : snapshot.officialCount + Math.max(EMPTY_COUNT, githubCount - baseline);
        }
        total += versionTotal;
        if (!count(total)) {
          failed = true;
          poolController.abort();
          return;
        }
      }
    };

    await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
    return failed || signal?.aborted ? null : total;
  } catch {
    return null;
  }
}

function parseLastPageFromLinkHeader(linkHeader) {
  if (typeof linkHeader !== "string" || !linkHeader) return null;
  for (const part of linkHeader.split(",")) {
    const match = LAST_PAGE_LINK.exec(part);
    if (!match) continue;
    try {
      const pageParam = new URL(match[1]).searchParams.get("page");
      const parsed = Number(pageParam);
      if (Number.isSafeInteger(parsed) && parsed >= FIRST_PAGE) {
        return parsed;
      }
    } catch {
      return null;
    }
  }
  return null;
}

async function fetchReleasePage(page, fetcher, signal, { baseHeaders, cache, releasePageCache }) {
  const cachedPage = releasePageCache?.get?.(page);
  const headers = cachedPage?.etag
    ? { ...baseHeaders, "If-None-Match": cachedPage.etag }
    : baseHeaders;
  const timeout = AbortSignal.timeout(RELEASE_TIMEOUT_MS);
  const response = await fetcher(
    `${GITHUB_RELEASES_URL}?per_page=${RELEASE_PAGE_SIZE}&page=${page}`,
    {
      headers,
      redirect: "error",
      cache,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    },
  );
  if (response.status === HTTP_NOT_MODIFIED && cachedPage && Array.isArray(cachedPage.releases)) {
    const etag = response.headers.get("etag") ?? cachedPage.etag;
    const linkHeader = response.headers.get("link") ?? cachedPage.linkHeader ?? "";
    if (etag !== cachedPage.etag || linkHeader !== cachedPage.linkHeader) {
      releasePageCache?.set?.(page, { etag, releases: cachedPage.releases, linkHeader });
    }
    return { releases: cachedPage.releases, linkHeader };
  }
  require(response.ok && response.headers.get("content-type")?.includes("application/json"));
  const releases = await response.json();
  require(Array.isArray(releases) && !signal?.aborted);
  const linkHeader = response.headers.get("link") ?? "";
  const etag = response.headers.get("etag");
  if (etag && releasePageCache?.set) {
    releasePageCache.set(page, { etag, releases, linkHeader });
  }
  return { releases, linkHeader };
}

function collectReleaseCounts(releases, versions) {
  for (const release of releases) {
    if (release?.draft) continue;
    const version = release?.tag_name?.slice(RELEASE_TAG_PREFIX.length);
    if (!release?.tag_name?.startsWith(RELEASE_TAG_PREFIX) || !validVersion(version)) continue;
    require(Array.isArray(release.assets));
    const names = new Set([...downloadAssetNames(version), ...downloadAssetNames(version, true)]);
    const assets = release.assets.filter((asset) => names.has(asset?.name));
    if (!assets.length) continue;
    require(new Set(assets.map((asset) => asset.name)).size === assets.length);
    let total = EMPTY_COUNT;
    for (const asset of assets) {
      require(asset.download_count !== null && count(asset.download_count));
      total += asset.download_count;
      require(count(total));
    }
    versions.set(version, total);
  }
}

/** Complete enumeration prevents channel rotation from removing historical downloads. */
async function loadPublishedDownloadCounts(fetcher, signal, options = {}) {
  const versions = new Map();
  const githubToken = resolveGithubToken(options);
  const baseHeaders = githubToken
    ? { ...JSON_ACCEPT, Authorization: `Bearer ${githubToken}` }
    : JSON_ACCEPT;
  const cache = options?.releasesCache ?? options?.cache ?? DEFAULT_CACHE_MODE;
  const requestedMaxPages = options?.maxReleasePages;
  const maxReleasePages =
    Number.isSafeInteger(requestedMaxPages) && requestedMaxPages >= FIRST_PAGE
      ? requestedMaxPages
      : MAX_RELEASE_PAGES;
  const pageOptions = {
    baseHeaders,
    cache,
    releasePageCache: options?.releasePageCache,
  };

  const firstPage = await fetchReleasePage(FIRST_PAGE, fetcher, signal, pageOptions);
  const collectedPages = [firstPage.releases];

  if (NEXT_PAGE_LINK.test(firstPage.linkHeader) && firstPage.releases.length > 0) {
    const lastPage = parseLastPageFromLinkHeader(firstPage.linkHeader);
    let nextPage = FIRST_PAGE + 1;

    if (lastPage !== null && lastPage > FIRST_PAGE) {
      if (lastPage > maxReleasePages) {
        throw new Error(INCOMPLETE_RELEASE_ERROR);
      }
      const remainingCount = lastPage - FIRST_PAGE;
      const pageResults = new Array(remainingCount);
      let cursor = 0;
      const workerCount = Math.min(RELEASE_PAGE_CONCURRENCY, remainingCount);
      await Promise.all(
        Array.from({ length: workerCount }, async () => {
          while (true) {
            const slot = cursor++;
            if (slot >= remainingCount) return;
            const pageNumber = FIRST_PAGE + 1 + slot;
            pageResults[slot] = await fetchReleasePage(pageNumber, fetcher, signal, pageOptions);
          }
        }),
      );
      for (const pageResult of pageResults) {
        collectedPages.push(pageResult.releases);
      }
      const tailPage = pageResults[pageResults.length - 1];
      if (!NEXT_PAGE_LINK.test(tailPage.linkHeader) || tailPage.releases.length === 0) {
        for (const releases of collectedPages) {
          collectReleaseCounts(releases, versions);
        }
        return versions;
      }
      nextPage = lastPage + 1;
    }

    for (let page = nextPage; page <= maxReleasePages; page++) {
      const pageResult = await fetchReleasePage(page, fetcher, signal, pageOptions);
      collectedPages.push(pageResult.releases);
      if (!NEXT_PAGE_LINK.test(pageResult.linkHeader) || pageResult.releases.length === 0) {
        for (const releases of collectedPages) {
          collectReleaseCounts(releases, versions);
        }
        return versions;
      }
    }
    throw new Error(INCOMPLETE_RELEASE_ERROR);
  }

  for (const releases of collectedPages) {
    collectReleaseCounts(releases, versions);
  }
  return versions;
}
