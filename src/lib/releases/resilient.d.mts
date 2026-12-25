import type { ReleaseChannel, UpdateDocument } from "./client.mjs";
export type UpdateLoader = (
  channel: ReleaseChannel,
  fetcher?: typeof fetch,
  signal?: AbortSignal,
) => Promise<UpdateDocument>;
export function fetchGitHubReleasesFallback(
  channel: ReleaseChannel,
  fetcher?: typeof fetch,
  signal?: AbortSignal,
  options?: { githubToken?: string },
): Promise<UpdateDocument | null>;
export function createResilientLoader(options?: {
  load?: UpdateLoader;
  now?: () => number;
  maxStaleMs?: number;
  fetchFallback?: typeof fetchGitHubReleasesFallback | null;
}): UpdateLoader;
export const loadUpdateDocumentResilient: UpdateLoader;
