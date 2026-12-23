/**
 * Browser-only, conservative mirror chooser.
 * No HEAD/GET touching the counted /v1/downloads/start route during probes.
 * A nonzero Range request is explicitly ineligible for release-API counting.
 * A fresh page starts with the original official URL: probes never delay a click.
 */
export const PROBE_OFFSET = 1;
export const PROBE_BYTES = 262144; // 256 KiB per path, ~512 KiB total
export const PROBE_TIMEOUT_MS = 4500;
export const OFFICIAL_ORIGIN = "https://api.turboism.dev";
export const EDGE_ORIGIN = "https://dl.turboism.dev";
export const ROUTE_CACHE_TTL_MS = 30 * 60 * 1000;
export const ROUTE_CACHE_STORAGE_KEY = "turboism:download-route:v1";
const ROUTE_CACHE_VERSION = 1;
const CHANNELS = new Set(["stable", "beta", "nightly"]);
const VALID_ROUTES = new Set(["official", "edge"]);

const memoryCache = new Map();
const inFlightProbes = new Map();

function normalizeEffectiveType(value) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function readCurrentEffectiveType() {
  try {
    return normalizeEffectiveType(globalThis.navigator?.connection?.effectiveType);
  } catch {
    return null;
  }
}

function getDefaultStorage() {
  try {
    return typeof window !== "undefined" ? (window.localStorage ?? null) : null;
  } catch {
    return null;
  }
}

export function getOriginPairKey(urls) {
  if (!urls) return `${OFFICIAL_ORIGIN}|${EDGE_ORIGIN}`;
  return `${new URL(urls.official).origin}|${new URL(urls.edge).origin}`;
}

function isFreshEntry(entry, pairKey, effectiveType, nowMs, ttlMs) {
  if (!entry || typeof entry !== "object") return false;
  if (entry.pair !== pairKey) return false;
  if (!VALID_ROUTES.has(entry.route)) return false;
  if (typeof entry.timestamp !== "number" || !Number.isFinite(entry.timestamp)) return false;
  if (entry.effectiveType !== null && typeof entry.effectiveType !== "string") return false;
  const age = nowMs - entry.timestamp;
  if (!Number.isFinite(age) || age < 0 || age >= ttlMs) return false;
  return normalizeEffectiveType(entry.effectiveType) === effectiveType;
}

function removeStoredRoute(storage) {
  if (!storage) return;
  try {
    storage.removeItem?.(ROUTE_CACHE_STORAGE_KEY);
  } catch {
    /* Ignore storage errors when storage is blocked or unavailable. */
  }
}

function readStoredRoute(storage, pairKey, effectiveType, nowMs, ttlMs) {
  if (!storage) return null;
  let raw;
  try {
    raw = storage.getItem(ROUTE_CACHE_STORAGE_KEY);
  } catch {
    return null;
  }
  if (raw == null) return null;
  try {
    const parsed = JSON.parse(raw);
    if (
      parsed?.v === ROUTE_CACHE_VERSION &&
      isFreshEntry(parsed, pairKey, effectiveType, nowMs, ttlMs)
    ) {
      return {
        pair: pairKey,
        route: parsed.route,
        timestamp: parsed.timestamp,
        effectiveType: normalizeEffectiveType(parsed.effectiveType),
      };
    }
  } catch {
    /* Fall through and clear malformed payload. */
  }
  removeStoredRoute(storage);
  return null;
}

function writeCachedRoute(
  pairKey,
  route,
  {
    now = Date.now,
    effectiveType = readCurrentEffectiveType(),
    storage = getDefaultStorage(),
  } = {},
) {
  if (!VALID_ROUTES.has(route)) return;
  const normalizedType = normalizeEffectiveType(effectiveType);
  const timestamp = now();
  const entry = {
    pair: pairKey,
    route,
    timestamp,
    effectiveType: normalizedType,
  };
  memoryCache.set(pairKey, entry);
  if (!storage) return;
  try {
    storage.setItem(ROUTE_CACHE_STORAGE_KEY, JSON.stringify({ v: ROUTE_CACHE_VERSION, ...entry }));
  } catch {
    /* The in-memory cache remains sufficient when storage is unavailable. */
  }
}

export function readCachedDownloadRoute(asset, channel, options = {}) {
  const urls = mirrorCandidates(asset, channel);
  if (!urls) return null;
  const pairKey = getOriginPairKey(urls);
  const now = options.now ?? Date.now;
  const ttlMs = options.ttlMs ?? ROUTE_CACHE_TTL_MS;
  const effectiveType =
    options.effectiveType !== undefined
      ? normalizeEffectiveType(options.effectiveType)
      : readCurrentEffectiveType();
  const storage = options.storage !== undefined ? options.storage : getDefaultStorage();
  const nowMs = now();

  const memEntry = memoryCache.get(pairKey);
  if (memEntry) {
    if (isFreshEntry(memEntry, pairKey, effectiveType, nowMs, ttlMs)) {
      return memEntry.route;
    }
    memoryCache.delete(pairKey);
  }

  const storedEntry = readStoredRoute(storage, pairKey, effectiveType, nowMs, ttlMs);
  if (storedEntry) {
    memoryCache.set(pairKey, storedEntry);
    return storedEntry.route;
  }
  return null;
}

export function isDownloadRouteInFlight(asset, channel, options = {}) {
  const urls = mirrorCandidates(asset, channel);
  if (!urls) return false;
  const pairKey = getOriginPairKey(urls);
  const effectiveType =
    options.effectiveType !== undefined
      ? normalizeEffectiveType(options.effectiveType)
      : readCurrentEffectiveType();
  return inFlightProbes.has(`${pairKey}|${effectiveType ?? ""}`);
}

export function clearDownloadRouteCache(options = {}) {
  memoryCache.clear();
  inFlightProbes.clear();
  if (options.clearStorage !== false) {
    const storage = options.storage !== undefined ? options.storage : getDefaultStorage();
    removeStoredRoute(storage);
  }
}

export function mirrorCandidates(asset, channel) {
  if (
    !CHANNELS.has(channel) ||
    !asset ||
    !/^[a-f0-9]{64}$/.test(asset.sha256) ||
    !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(asset.name) ||
    asset.key !== `files/${asset.sha256}/${asset.name}` ||
    !Number.isSafeInteger(asset.size) ||
    asset.size <= PROBE_BYTES + PROBE_OFFSET
  )
    return null;
  const official = `${OFFICIAL_ORIGIN}/${asset.key}`;
  if (!asset.sources?.some((s) => s.id === "official" && s.url === official)) return null;
  return { official, edge: `${EDGE_ORIGIN}/${channel}/${asset.key}` };
}

export function selectMeasuredRoute(official, edge) {
  // Probe failures, unknown timing, near ties or excessive CDN handshake:
  // keep the working legacy route rather than forcing Cloudflare on bad ISPs.
  if (!edge?.ok) return "official";
  if (!official?.ok) return "edge";
  if (!Number.isFinite(edge.ms) || !Number.isFinite(official.ms)) return "official";
  // Reserve ~400 ms for the noncacheable API start + 302 in the real download.
  // Require both a useful absolute and relative gain before changing defaults.
  return edge.ms + 400 < official.ms * 0.85 && official.ms - edge.ms > 500 ? "edge" : "official";
}

/**
 * GET only 256 KiB at offset 1; a bytes=0- request would be treated as a
 * download start by the Durable Object. Consume EVERY byte to avoid using a
 * header-only timing as a throughput measurement. No opaque/no-cors fallback.
 */
export async function probeMirror(url, size, fetcher = fetch, externalSignal) {
  const last = Math.min(PROBE_OFFSET + PROBE_BYTES - 1, size - 1);
  const expected = last - PROBE_OFFSET + 1;
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (externalSignal?.aborted) return { ok: false, reason: "aborted" };
  externalSignal?.addEventListener("abort", abort, { once: true });
  const timeout = setTimeout(abort, PROBE_TIMEOUT_MS);
  const start = performance.now();
  try {
    const response = await fetcher(url, {
      method: "GET",
      headers: { Range: `bytes=${PROBE_OFFSET}-${last}` },
      credentials: "omit",
      redirect: "error",
      signal: controller.signal,
    });
    if (
      response.status !== 206 ||
      response.headers.get("content-range") !== `bytes ${PROBE_OFFSET}-${last}/${size}` ||
      !response.body
    ) {
      await response.body?.cancel();
      return { ok: false, reason: "invalid-range" };
    }
    let received = 0;
    const reader = response.body.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > expected) {
          await reader.cancel();
          return { ok: false, reason: "oversized" };
        }
      }
    } finally {
      reader.releaseLock();
    }
    if (received !== expected) return { ok: false, reason: "truncated" };
    return { ok: true, ms: performance.now() - start, bytes: received };
  } catch {
    return { ok: false, reason: controller.signal.aborted ? "timeout-or-abort" : "network" };
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener("abort", abort);
  }
}

function awaitWithSignal(promise, signal) {
  if (!signal) return promise;
  if (signal.aborted) return Promise.resolve("official");
  return new Promise((resolve, reject) => {
    const onAbort = () => resolve("official");
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (route) => {
        signal.removeEventListener("abort", onAbort);
        resolve(signal.aborted ? "official" : route);
      },
      (error) => {
        signal.removeEventListener("abort", onAbort);
        reject(error);
      },
    );
  });
}

export async function chooseDownloadRoute(asset, channel, fetcher = fetch, signal, options = {}) {
  const urls = mirrorCandidates(asset, channel);
  if (!urls || signal?.aborted) return "official";

  const cached = readCachedDownloadRoute(asset, channel, options);
  if (cached) return cached;

  const pairKey = getOriginPairKey(urls);
  const now = options.now ?? Date.now;
  const effectiveType =
    options.effectiveType !== undefined
      ? normalizeEffectiveType(options.effectiveType)
      : readCurrentEffectiveType();
  const storage = options.storage !== undefined ? options.storage : getDefaultStorage();
  const inFlightKey = `${pairKey}|${effectiveType ?? ""}`;

  let probePromise = inFlightProbes.get(inFlightKey);
  if (!probePromise) {
    probePromise = (async () => {
      const [official, edge] = await Promise.all([
        probeMirror(urls.official, asset.size, fetcher),
        probeMirror(urls.edge, asset.size, fetcher),
      ]);
      const route = selectMeasuredRoute(official, edge);
      if (official.ok || edge.ok) {
        writeCachedRoute(pairKey, route, { now, effectiveType, storage });
      }
      return route;
    })().finally(() => {
      if (inFlightProbes.get(inFlightKey) === probePromise) {
        inFlightProbes.delete(inFlightKey);
      }
    });
    inFlightProbes.set(inFlightKey, probePromise);
  }

  return awaitWithSignal(probePromise, signal);
}
