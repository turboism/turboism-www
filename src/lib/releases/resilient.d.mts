import type { ReleaseChannel, UpdateDocument } from "./client.mjs";
export type UpdateLoader = (
  channel: ReleaseChannel,
  fetcher?: typeof fetch,
  signal?: AbortSignal,
) => Promise<UpdateDocument>;
export function createResilientLoader(options?: {
  load?: UpdateLoader;
  now?: () => number;
  maxStaleMs?: number;
}): UpdateLoader;
export const loadUpdateDocumentResilient: UpdateLoader;
