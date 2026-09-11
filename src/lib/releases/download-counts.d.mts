export interface DownloadCounts {
  schemaVersion: 1;
  status: 'ready' | 'partial';
  version: string;
  tag: string;
  unit: 'download_requests';
  total: number | null;
  official: { count: number | null; since: string | null; dedupWindowSeconds: 1800 };
  github: { count: number | null; asOf: string | null };
  asOf: string;
}
export function validateDownloadCounts(value: unknown, version: string): DownloadCounts;
export function loadDownloadCounts(version: string, fetcher?: typeof fetch, signal?: AbortSignal): Promise<DownloadCounts | null>;
