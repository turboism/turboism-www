export type ReleaseChannel = "stable" | "beta" | "nightly";
export type SourceId = "official" | "github";
export interface Artifact {
  name: string;
  key: string;
  url: string;
  size: number;
  sha256: string;
  mediaType: string;
}
export type AssetKind = "windows-installer" | "full";
export type AssetVariant = null;
export interface DownloadAsset extends Artifact {
  kind: AssetKind;
  variant: AssetVariant;
  platform: "windows" | null;
  architecture: null;
  sources: Array<{ id: SourceId; url: string }>;
  checksum: Artifact;
}
export interface CompatibilityRange {
  from: string;
  to: string;
}
export interface ReleaseCompatibility {
  cubismEditor: { versions: string[]; ranges: CompatibilityRange[] };
  platforms: string[];
  matrixUrl: string;
}
export interface Release {
  version: string;
  tag: string;
  channel: ReleaseChannel;
  buildNumber: number | null;
  sourceRevision: string;
  publishedAt: string;
  githubReleaseUrl: string;
  changelogUrl: string;
  notes: string;
  notesByLanguage?: Partial<Record<"en" | "zh" | "ja" | "ko", string>>;
  notesCompareUrl?: string;
  compatibility: ReleaseCompatibility | null;
  assets: DownloadAsset[];
}
export type UnavailableCode =
  | "SYNC_UNAVAILABLE"
  | "BLOCKED"
  | "TIMEOUT"
  | "NETWORK"
  | "HTTP_ERROR"
  | "INVALID_RESPONSE"
  | "ABORTED";
interface Base {
  schemaVersion: 1;
  channel: ReleaseChannel;
  metadataUrl: string;
}
export type UpdateDocument =
  | (Base & { status: "ready"; updatedAt: string; release: Release })
  | (Base & { status: "not_published"; updatedAt: string; release: null })
  | (Base & {
      status: "unavailable";
      release: null;
      error: { code: UnavailableCode; retryAfterSeconds: number };
    });
export const API_ORIGIN: string;
export function unavailable(
  channel: ReleaseChannel,
  code?: UnavailableCode,
): Extract<UpdateDocument, { status: "unavailable" }>;
export function validateCompatibility(value: unknown): ReleaseCompatibility | null;
export function validateUpdateDocument(value: unknown, channel: ReleaseChannel): UpdateDocument;
export function loadUpdateDocument(
  channel: ReleaseChannel,
  fetcher?: typeof fetch,
  signal?: AbortSignal,
): Promise<UpdateDocument>;
export function formatArtifactSize(bytes: number): string;
