import type { ReleaseCompatibility } from "./client.mjs";

export type GitHubReleaseMetadataMode = "fallback" | "history";

export interface GitHubReleaseHistoryMetadata {
  notes: string;
  notesByLanguage?: Partial<Record<"en" | "zh" | "ja" | "ko", string>>;
  buildNumber: number | null;
  sourceRevision: string | null;
  compatibility: ReleaseCompatibility | null;
}

export interface GitHubReleaseFallbackMetadata {
  notes: string;
  notesByLanguage?: Record<string, unknown>;
  buildNumber: unknown;
  sourceRevision: unknown;
  compatibility: unknown;
}

export type GitHubReleaseMetadata = GitHubReleaseHistoryMetadata | GitHubReleaseFallbackMetadata;

export function parseGitHubReleaseMetadata(
  body: unknown,
  options: { mode: "fallback" },
): GitHubReleaseFallbackMetadata;
export function parseGitHubReleaseMetadata(
  body: unknown,
  options?: { mode?: "history" },
): GitHubReleaseHistoryMetadata;
export function parseGitHubReleaseMetadata(
  body: unknown,
  options?: { mode?: GitHubReleaseMetadataMode },
): GitHubReleaseMetadata;
