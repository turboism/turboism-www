import type { Release, ReleaseChannel, ReleaseCompatibility, UpdateDocument } from "./client.mjs";
export const DEFAULT_COMPATIBILITY_URL: string;
export function defaultCompatibilityUrl(language?: string, channel?: ReleaseChannel): string;
export function optionalReleaseNotes(
  release: Record<string, unknown>,
): Pick<Release, "notesByLanguage" | "notesCompareUrl">;
export interface ReleaseNotesMeta {
  language: string;
  fallback: boolean;
  hasNotes: boolean;
}
export interface SelectedReleaseNotes extends ReleaseNotesMeta {
  text: string;
}
export function selectReleaseNotes(
  release: Pick<Release, "notes" | "notesByLanguage">,
  language: "en" | "zh" | "ja" | "ko",
): { text: string; language: string; fallback: boolean };
export function compactUpdateDocumentForLocale(
  document: UpdateDocument,
  language?: "en" | "zh" | "ja" | "ko",
): { document: UpdateDocument; notes: SelectedReleaseNotes | null };
export function formatCompatibilityLine(
  compatibility: ReleaseCompatibility | null | undefined,
  language?: "en" | "zh" | "ja" | "ko",
): string | null;
export function selectReleaseCompatibility(
  release: (Pick<Release, "compatibility"> & Partial<Pick<Release, "channel">>) | null | undefined,
  language?: "en" | "zh" | "ja" | "ko",
  channel?: ReleaseChannel,
): { summary: string | null; matrixUrl: string; hasDetails: boolean };
