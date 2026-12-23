import { API_ORIGIN } from "./client.mjs";

const GITHUB_RELEASES_URL = "https://api.github.com/repos/turboism/Turboism/releases";
const RELEASE_PAGE_SIZE = 100;
const MAX_RELEASE_PAGES = 10;
const RELEASE_TIMEOUT_MS = 15000;
const STATISTICS_CONCURRENCY = 8;
const DEFAULT_CACHE_MODE = "no-store";
const HTTP_NOT_FOUND = 404;
const EMPTY_COUNT = 0;
const FIRST_PAGE = 1;
const JSON_ACCEPT = { Accept: "application/json" };
const NEXT_PAGE_LINK = /rel="next"/;
const LEGACY_DEDUP_WINDOW_SECONDS = 1800;
const DAILY_DEDUP_WINDOW_SECONDS = 86400;
const SUPPORTED_DEDUP_WINDOWS = new Set([LEGACY_DEDUP_WINDOW_SECONDS, DAILY_DEDUP_WINDOW_SECONDS]);
const LEGACY_ASSET_COUNT = 4;
const STANDARD_ASSET_COUNT = 2;
const RELEASE_TAG_PREFIX = "v";
const INCOMPLETE_RELEASE_ERROR = "Release enumeration was incomplete";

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

async function readDownloadCounts(version, fetcher, signal, options = {}) {
  if (!validVersion(version) || signal?.aborted) return null;
  const cache = options?.cache ?? DEFAULT_CACHE_MODE;
  try {
    const timeout = AbortSignal.timeout(10000);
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
    const reader = response.body.getReader();
    let size = 0;
    const chunks = [];
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 16384) {
          await reader.cancel();
          return null;
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    if (signal?.aborted) return null;
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    return validateDownloadCounts(
      JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)),
      version,
    );
  } catch {
    return null;
  }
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

function resolveGithubToken(options) {
  const raw =
    options && "githubToken" in options
      ? options.githubToken
      : typeof window === "undefined" && typeof process !== "undefined"
        ? process.env?.GITHUB_TOKEN
        : undefined;
  if (typeof raw !== "string") return "";
  return raw.trim();
}

export async function loadCumulativeDownloadCount(fetcher = fetch, signal, options = {}) {
  if (signal?.aborted) return null;
  const requestedConcurrency = options?.concurrency;
  const concurrency =
    Number.isSafeInteger(requestedConcurrency) && requestedConcurrency > 0
      ? requestedConcurrency
      : STATISTICS_CONCURRENCY;
  const cache = options?.cache ?? DEFAULT_CACHE_MODE;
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
        const statistics = await readDownloadCounts(version, fetcher, workerSignal, { cache });
        if (failed || workerSignal.aborted) return;
        let versionTotal;
        // Untracked releases predate the official mirror and retain their GitHub counts.
        if (statistics === undefined) {
          versionTotal = githubCount;
        } else if (statistics?.total == null) {
          failed = true;
          poolController.abort();
          return;
        } else {
          const baseline = statistics.github.internalBaseline;
          // Historical API snapshots retain official totals but stop refreshing GitHub counts.
          versionTotal =
            baseline === undefined
              ? statistics.total
              : statistics.official.count + Math.max(EMPTY_COUNT, githubCount - baseline);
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

/** Complete enumeration prevents channel rotation from removing historical downloads. */
async function loadPublishedDownloadCounts(fetcher, signal, options = {}) {
  const versions = new Map();
  const githubToken = resolveGithubToken(options);
  const headers = githubToken
    ? { ...JSON_ACCEPT, Authorization: `Bearer ${githubToken}` }
    : JSON_ACCEPT;
  for (let page = FIRST_PAGE; page <= MAX_RELEASE_PAGES; page++) {
    const timeout = AbortSignal.timeout(RELEASE_TIMEOUT_MS);
    const response = await fetcher(
      `${GITHUB_RELEASES_URL}?per_page=${RELEASE_PAGE_SIZE}&page=${page}`,
      {
        headers,
        redirect: "error",
        cache: "no-store",
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      },
    );
    require(response.ok && response.headers.get("content-type")?.includes("application/json"));
    const releases = await response.json();
    require(Array.isArray(releases) && !signal?.aborted);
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
    if (!NEXT_PAGE_LINK.test(response.headers.get("link") ?? "")) return versions;
  }
  throw new Error(INCOMPLETE_RELEASE_ERROR);
}
