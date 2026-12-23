import type { DownloadAsset, ReleaseChannel } from "./client.mjs";

export type AutoRoute = "official" | "edge";

export interface RouteCacheOptions {
  now?: () => number;
  ttlMs?: number;
  effectiveType?: string | null;
  storage?: (Pick<Storage, "getItem" | "setItem"> & Partial<Pick<Storage, "removeItem">>) | null;
}

export const PROBE_OFFSET: number;
export const PROBE_BYTES: number;
export const PROBE_TIMEOUT_MS: number;
export const OFFICIAL_ORIGIN: string;
export const EDGE_ORIGIN: string;
export const ROUTE_CACHE_TTL_MS: number;
export const ROUTE_CACHE_STORAGE_KEY: string;

export function getOriginPairKey(urls?: { official: string; edge: string } | null): string;
export function mirrorCandidates(
  asset: DownloadAsset | null | undefined,
  channel: ReleaseChannel | string,
): { official: string; edge: string } | null;
export function selectMeasuredRoute(
  official: { ok: boolean; ms?: number } | null | undefined,
  edge: { ok: boolean; ms?: number } | null | undefined,
): AutoRoute;
export function probeMirror(
  url: string,
  size: number,
  fetcher?: typeof fetch,
  externalSignal?: AbortSignal,
): Promise<{ ok: true; ms: number; bytes: number } | { ok: false; reason: string }>;
export function readCachedDownloadRoute(
  asset: DownloadAsset | null | undefined,
  channel: ReleaseChannel | string,
  options?: RouteCacheOptions,
): AutoRoute | null;
export function isDownloadRouteInFlight(
  asset: DownloadAsset | null | undefined,
  channel: ReleaseChannel | string,
  options?: Pick<RouteCacheOptions, "effectiveType">,
): boolean;
export function clearDownloadRouteCache(options?: {
  clearStorage?: boolean;
  storage?: RouteCacheOptions["storage"];
}): void;
export function chooseDownloadRoute(
  asset: DownloadAsset | null | undefined,
  channel: ReleaseChannel | string,
  fetcher?: typeof fetch,
  signal?: AbortSignal,
  options?: RouteCacheOptions,
): Promise<AutoRoute>;
