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
export interface CumulativeDownloadCountOptions {
  githubToken?: string;
  cache?: RequestCache;
  concurrency?: number;
}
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
