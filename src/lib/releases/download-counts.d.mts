export interface FileDownloadCount {
  key: string;
  name: string;
  sha256: string;
  official: number | null;
  github: number | null;
  total: number | null;
}
export interface DownloadCounts {
  schemaVersion: 1;
  status: "ready" | "partial";
  version: string;
  tag: string;
  unit: "download_requests";
  total: number | null;
  assets?: FileDownloadCount[];
  official: { count: number | null; since: string | null; dedupWindowSeconds: number };
  github: { count: number | null; asOf: string | null; internalBaseline?: number };
  asOf: string;
}
export const MAX_RELEASE_PAGES: number;
export const DEFAULT_ACTIVE_VERSION_WINDOW: number;
export const DEFAULT_ACTIVE_VERSION_TTL_MS: number;
export const DEFAULT_HISTORICAL_VERSION_TTL_MS: number;
export type VersionCacheTier = "active" | "historical";
export interface VersionOfficialSnapshot {
  kind: "official";
  officialCount: number;
  total: number;
  internalBaseline?: number;
}
export interface VersionUntrackedSnapshot {
  kind: "untracked";
}
export type CachedVersionStatistics = VersionOfficialSnapshot | VersionUntrackedSnapshot;
export interface VersionStatisticsCache {
  getOrLoad?: (
    version: string,
    tier: VersionCacheTier,
    loader: () => Promise<CachedVersionStatistics>,
  ) => Promise<CachedVersionStatistics>;
  getStale?: (
    version: string,
  ) =>
    | CachedVersionStatistics
    | null
    | undefined
    | Promise<CachedVersionStatistics | null | undefined>;
  setStale?: (version: string, snapshot: CachedVersionStatistics) => void | Promise<void>;
}
export interface CachedReleasePage {
  etag: string;
  releases: unknown[];
  linkHeader: string;
}
export interface ReleasePageCache {
  get: (page: number) => CachedReleasePage | undefined;
  set: (page: number, entry: CachedReleasePage) => void;
}
export interface CumulativeDownloadCountOptions {
  githubToken?: string;
  cache?: RequestCache;
  releasesCache?: RequestCache;
  concurrency?: number;
  activeWindowSize?: number;
  maxReleasePages?: number;
  versionCache?: VersionStatisticsCache;
  releasePageCache?: ReleasePageCache;
  maxRetries?: number;
  retryDelayMs?: number;
}
export function createTieredVersionCache(options?: {
  now?: () => number;
  activeTtlMs?: number;
  historicalTtlMs?: number;
}): Required<VersionStatisticsCache>;
export function validateDownloadCounts(value: unknown, version: string): DownloadCounts;
export function loadDownloadCounts(
  version: string,
  fetcher?: typeof fetch,
  signal?: AbortSignal,
  options?: { cache?: RequestCache },
): Promise<DownloadCounts | null>;
export function loadChannelDownloadCount(
  channel: "stable" | "beta" | "nightly",
  fetcher?: typeof fetch,
  signal?: AbortSignal,
): Promise<number | null>;
export function loadCumulativeDownloadCount(
  fetcher?: typeof fetch,
  signal?: AbortSignal,
  options?: CumulativeDownloadCountOptions,
): Promise<number | null>;
