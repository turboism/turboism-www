import type { Release, ReleaseCompatibility, Artifact } from "./client.mjs";
import type { DownloadCounts, FileDownloadCount } from "./download-counts.mjs";
export const DEFAULT_COMPATIBILITY_URL: string;
export function defaultCompatibilityUrl(language?: string): string;
export function optionalReleaseNotes(
  release: Record<string, unknown>,
): Pick<Release, "notesByLanguage" | "notesCompareUrl">;
export function selectReleaseNotes(
  release: Pick<Release, "notes" | "notesByLanguage">,
  language: "en" | "zh" | "ja" | "ko",
): { text: string; language: string; fallback: boolean };
export function selectReleaseNotesForLoadedLocale(
  release: Pick<Release, "notes" | "notesByLanguage">,
  language: "en" | "zh" | "ja" | "ko",
  loadedLanguage?: "en" | "zh" | "ja" | "ko",
): { text: string; language: string; fallback: boolean };
export function countForAsset(
  counts: DownloadCounts | null,
  asset: Pick<Artifact, "key" | "name" | "sha256">,
): FileDownloadCount | null;
export function formatCompatibilityLine(
  compatibility: ReleaseCompatibility | null | undefined,
  language?: "en" | "zh" | "ja" | "ko",
): string | null;
export function selectReleaseCompatibility(
  release: Pick<Release, "compatibility"> | null | undefined,
  language?: "en" | "zh" | "ja" | "ko",
): { summary: string | null; matrixUrl: string; hasDetails: boolean };
