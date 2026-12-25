import type { ReleaseChannel, ReleaseCompatibility } from "./client.mjs";

export const GITHUB_REPO_URL: string;
export const GITHUB_RELEASES_API_URL: string;
export const GITHUB_RELEASES_PAGE_URL: string;

export interface HistoricalReleaseAsset {
  name: string;
  url: string;
  size: number;
  checksumUrl: string | null;
}

export interface HistoricalRelease {
  version: string;
  tag: string;
  channel: ReleaseChannel;
  name: string;
  publishedAt: string;
  buildNumber: number | null;
  sourceRevision: string | null;
  githubReleaseUrl: string;
  notes: string;
  notesByLanguage?: Partial<Record<"en" | "zh" | "ja" | "ko", string>>;
  compatibility: ReleaseCompatibility | null;
  installer: HistoricalReleaseAsset | null;
  portable: HistoricalReleaseAsset | null;
}

export type ReleaseHistoryStatus = "ready" | "unavailable";

export interface ReleaseHistoryResult {
  status: ReleaseHistoryStatus;
  releases: HistoricalRelease[];
  fetchedAt: string;
}

export function classifyReleaseChannel(raw: unknown): ReleaseChannel | null;
export function parseGitHubReleaseHistoryItem(raw: unknown): HistoricalRelease | null;
export function parseGitHubReleasesHistory(list: unknown): HistoricalRelease[];
export function filterPreviousReleases(
  releases: readonly HistoricalRelease[],
  channel: ReleaseChannel,
  currentVersion?: string | null,
): HistoricalRelease[];
export function compactReleaseHistoryForLocale(
  history: ReleaseHistoryResult,
  language?: "en" | "zh" | "ja" | "ko",
): ReleaseHistoryResult;
export function stripReleaseHistoryNotes(history: ReleaseHistoryResult): ReleaseHistoryResult;
export function projectDownloadReleaseHistory(
  history: ReleaseHistoryResult,
  limitPerChannel?: number,
): ReleaseHistoryResult;
export function loadReleaseHistory(options?: {
  fetcher?: typeof fetch;
  signal?: AbortSignal;
  perPage?: number;
  timeoutMs?: number;
  maxBytes?: number;
  githubToken?: string;
}): Promise<ReleaseHistoryResult>;
