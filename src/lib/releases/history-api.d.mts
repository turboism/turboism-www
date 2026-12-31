import type { ReleaseHistoryResult } from "./history.mjs";

export const DOWNLOAD_HISTORY_READY_CACHE_CONTROL: string;
export const DOWNLOAD_HISTORY_UNAVAILABLE_CACHE_CONTROL: string;

export function handleDownloadHistoryRequest(options: {
  getReleaseHistory: () => Promise<ReleaseHistoryResult>;
  projectHistory?: (history: ReleaseHistoryResult) => ReleaseHistoryResult;
}): Promise<Response>;
