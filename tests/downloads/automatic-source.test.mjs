import assert from "node:assert/strict";
import test from "node:test";
import {
  PROBE_OFFSET,
  PROBE_BYTES,
  ROUTE_CACHE_TTL_MS,
  ROUTE_CACHE_STORAGE_KEY,
  mirrorCandidates,
  probeMirror,
  selectMeasuredRoute,
  chooseDownloadRoute,
  readCachedDownloadRoute,
  isDownloadRouteInFlight,
  clearDownloadRouteCache,
} from "../../src/lib/releases/automatic-source.mjs";

const sha = "a".repeat(64),
  name = "TurboismInstaller-1.2.3.exe";
const size = 87_280_726;
const key = `files/${sha}/${name}`;
const asset = {
  name,
  sha256: sha,
  key,
  size,
  sources: [
    { id: "official", url: "https://api.turboism.dev/" + key },
    { id: "github", url: "https://github.com/turboism/Turboism/releases/download/v1.2.3/" + name },
  ],
};
const bytes = new Uint8Array(PROBE_BYTES);
const range = `bytes=${PROBE_OFFSET}-${PROBE_OFFSET + PROBE_BYTES - 1}`;
const mockResponse = (body = bytes, opts = {}) =>
  new Response(body, {
    status: opts.status ?? 206,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Content-Range": opts.range ?? `bytes 1-${PROBE_BYTES}/${size}`,
      "Content-Length": String(body.byteLength),
    },
  });

test("only verified immutable official source is probed, never arbitrary origins", () => {
  const urls = mirrorCandidates(asset, "stable");
  assert.equal(urls.official, "https://api.turboism.dev/" + key);
  assert.equal(urls.edge, "https://dl.turboism.dev/stable/" + key);
  assert.equal(mirrorCandidates({ ...asset, size: 1024 }, "stable"), null);
  assert.equal(mirrorCandidates({ ...asset, sha256: "f".repeat(64) }, "stable"), null);
  assert.equal(
    mirrorCandidates(
      { ...asset, sources: [{ id: "official", url: "https://evil.invalid/" + key }] },
      "stable",
    ),
    null,
  );
  assert.equal(mirrorCandidates(asset, "unknown"), null);
});

test("both probes consume exactly a nonzero offset, and no counted redirect is ever probed", async () => {
  const seen = [];
  const fetcher = async (url, opts) => {
    seen.push({
      url,
      method: opts.method,
      headers: opts.headers,
      redirect: opts.redirect,
      credentials: opts.credentials,
    });
    return mockResponse();
  };
  const picked = await chooseDownloadRoute(asset, "stable", fetcher);
  assert.equal(picked, "official", "near-ties must preserve legacy");
  assert.equal(seen.length, 2);
  for (const request of seen) {
    assert.equal(request.method, "GET");
    assert.equal(request.headers.Range, range);
    assert.equal(request.redirect, "error");
    assert.equal(request.credentials, "omit");
    assert.ok(!request.url.includes("/v1/downloads/start/"));
  }
});

test("probe checks real response bytes and strict range identity", async () => {
  const ok = await probeMirror("https://api.turboism.dev/" + key, size, async () => mockResponse());
  assert.equal(ok.ok, true);
  assert.equal(ok.bytes, PROBE_BYTES);
  const trunc = await probeMirror("https://api.turboism.dev/" + key, size, async () =>
    mockResponse(new Uint8Array(1024)),
  );
  assert.deepEqual(trunc, { ok: false, reason: "truncated" });
  const bad = await probeMirror("https://api.turboism.dev/" + key, size, async () =>
    mockResponse(bytes, { range: "bytes 0-262143/" + size }),
  );
  assert.deepEqual(bad, { ok: false, reason: "invalid-range" });
  const aborter = new AbortController();
  aborter.abort();
  assert.deepEqual(
    await probeMirror(
      "https://api.turboism.dev/" + key,
      size,
      async () => mockResponse(),
      aborter.signal,
    ),
    { ok: false, reason: "aborted" },
  );
});

test("conservative route selection protects unreliable Cloudflare connections", () => {
  const ok = (ms) => ({ ok: true, ms });
  assert.equal(selectMeasuredRoute(ok(1800), ok(400)), "edge");
  assert.equal(selectMeasuredRoute(ok(1000), ok(800)), "official");
  assert.equal(selectMeasuredRoute(ok(800), ok(3000)), "official");
  assert.equal(selectMeasuredRoute(ok(1000), { ok: false }), "official");
  assert.equal(selectMeasuredRoute({ ok: false }, ok(1500)), "edge");
  assert.equal(selectMeasuredRoute({ ok: false }, { ok: false }), "official");
  assert.equal(selectMeasuredRoute(ok(1800), { ok: true, ms: NaN }), "official");
});

function createMockStorage() {
  const map = new Map();
  return {
    map,
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
  };
}

function createBlockedStorage() {
  return {
    getItem() {
      throw new Error("storage blocked");
    },
    setItem() {
      throw new Error("storage blocked");
    },
    removeItem() {
      throw new Error("storage blocked");
    },
  };
}

const betaSha = "b".repeat(64);
const betaName = "TurboismInstaller-1.3.0-beta.1.exe";
const betaKey = `files/${betaSha}/${betaName}`;
const betaAsset = {
  name: betaName,
  sha256: betaSha,
  key: betaKey,
  size,
  sources: [
    { id: "official", url: "https://api.turboism.dev/" + betaKey },
    {
      id: "github",
      url: "https://github.com/turboism/Turboism/releases/download/v1.3.0-beta.1/" + betaName,
    },
  ],
};

test("caches origin-pair route across channel switches and page reloads within TTL", async () => {
  const storage = createMockStorage();
  clearDownloadRouteCache({ storage });
  let nowMs = 1_700_000_000_000;
  const now = () => nowMs;
  const seen = [];
  const edgeFasterFetcher = async (url) => {
    seen.push(url);
    if (url.startsWith("https://api.turboism.dev/")) {
      return new Response(new Uint8Array(1024), {
        status: 206,
        headers: { "Content-Range": `bytes 1-${PROBE_BYTES}/${size}` },
      });
    }
    return mockResponse();
  };

  const first = await chooseDownloadRoute(asset, "stable", edgeFasterFetcher, undefined, {
    now,
    storage,
    effectiveType: "4g",
  });
  assert.equal(first, "edge");
  assert.equal(seen.length, 2);

  // Switching stable -> beta -> stable reuses the cached origin-pair route with 0 extra requests.
  assert.equal(
    readCachedDownloadRoute(betaAsset, "beta", { now, storage, effectiveType: "4g" }),
    "edge",
  );
  assert.equal(
    await chooseDownloadRoute(betaAsset, "beta", edgeFasterFetcher, undefined, {
      now,
      storage,
      effectiveType: "4g",
    }),
    "edge",
  );
  assert.equal(
    await chooseDownloadRoute(asset, "stable", edgeFasterFetcher, undefined, {
      now,
      storage,
      effectiveType: "4g",
    }),
    "edge",
  );
  assert.equal(seen.length, 2);

  // Simulated reload: clear in-memory cache while preserving browser storage.
  clearDownloadRouteCache({ clearStorage: false, storage });
  nowMs += 5 * 60 * 1000;
  assert.equal(
    readCachedDownloadRoute(asset, "stable", { now, storage, effectiveType: "4g" }),
    "edge",
  );
  assert.equal(
    await chooseDownloadRoute(asset, "stable", edgeFasterFetcher, undefined, {
      now,
      storage,
      effectiveType: "4g",
    }),
    "edge",
  );
  assert.equal(seen.length, 2);

  // Non-eligible assets never receive a cached route.
  assert.equal(
    readCachedDownloadRoute({ ...asset, size: 1024 }, "stable", {
      now,
      storage,
      effectiveType: "4g",
    }),
    null,
  );
});

test("invalidates cached route after TTL expiry or effectiveType change", async () => {
  const storage = createMockStorage();
  clearDownloadRouteCache({ storage });
  let nowMs = 1_700_000_000_000;
  const now = () => nowMs;
  let calls = 0;
  const fetcher = async () => {
    calls += 1;
    return mockResponse();
  };

  await chooseDownloadRoute(asset, "stable", fetcher, undefined, {
    now,
    storage,
    effectiveType: "4g",
  });
  assert.equal(calls, 2);

  // Changing effectiveType invalidates cache immediately and triggers a fresh probe.
  assert.equal(
    readCachedDownloadRoute(asset, "stable", { now, storage, effectiveType: "3g" }),
    null,
  );
  await chooseDownloadRoute(asset, "stable", fetcher, undefined, {
    now,
    storage,
    effectiveType: "3g",
  });
  assert.equal(calls, 4);

  // Advancing past the 30-minute TTL invalidates cache and triggers a fresh probe.
  nowMs += ROUTE_CACHE_TTL_MS + 1;
  assert.equal(
    readCachedDownloadRoute(asset, "stable", { now, storage, effectiveType: "3g" }),
    null,
  );
  await chooseDownloadRoute(asset, "stable", fetcher, undefined, {
    now,
    storage,
    effectiveType: "3g",
  });
  assert.equal(calls, 6);
});

test("deduplicates concurrent in-flight probes across rapid channel switches even when the first caller aborts", async () => {
  const storage = createMockStorage();
  clearDownloadRouteCache({ storage });
  let calls = 0;
  let releaseOfficial;
  let releaseEdge;
  const officialGate = new Promise((resolve) => {
    releaseOfficial = resolve;
  });
  const edgeGate = new Promise((resolve) => {
    releaseEdge = resolve;
  });

  const fetcher = async (url) => {
    calls += 1;
    if (url.startsWith("https://api.turboism.dev/")) {
      await officialGate;
      return new Response(new Uint8Array(1024), {
        status: 206,
        headers: { "Content-Range": `bytes 1-${PROBE_BYTES}/${size}` },
      });
    }
    await edgeGate;
    return mockResponse();
  };

  const stableController = new AbortController();
  const stablePromise = chooseDownloadRoute(asset, "stable", fetcher, stableController.signal, {
    storage,
    effectiveType: "4g",
  });
  assert.equal(isDownloadRouteInFlight(betaAsset, "beta", { effectiveType: "4g" }), true);

  // Simulate switching channels mid-probe: stable effect aborts, beta attaches to the same in-flight probe.
  stableController.abort();
  const betaPromise = chooseDownloadRoute(betaAsset, "beta", fetcher, undefined, {
    storage,
    effectiveType: "4g",
  });

  releaseOfficial();
  releaseEdge();

  assert.equal(await stablePromise, "official");
  assert.equal(await betaPromise, "edge");
  assert.equal(calls, 2, "only one pair of Range probes should have been sent");
  assert.equal(isDownloadRouteInFlight(betaAsset, "beta", { effectiveType: "4g" }), false);
  assert.equal(readCachedDownloadRoute(asset, "stable", { storage, effectiveType: "4g" }), "edge");
});

test("handles blocked or corrupt storage gracefully without unhandled errors", async () => {
  // Blocked storage: no throws, in-memory cache still deduplicates within page lifecycle.
  const blocked = createBlockedStorage();
  clearDownloadRouteCache({ storage: blocked });
  let calls = 0;
  const fetcher = async () => {
    calls += 1;
    return mockResponse();
  };
  assert.equal(
    readCachedDownloadRoute(asset, "stable", { storage: blocked, effectiveType: "4g" }),
    null,
  );
  assert.equal(
    await chooseDownloadRoute(asset, "stable", fetcher, undefined, {
      storage: blocked,
      effectiveType: "4g",
    }),
    "official",
  );
  assert.equal(calls, 2);
  assert.equal(
    readCachedDownloadRoute(betaAsset, "beta", { storage: blocked, effectiveType: "4g" }),
    "official",
  );
  assert.equal(
    await chooseDownloadRoute(betaAsset, "beta", fetcher, undefined, {
      storage: blocked,
      effectiveType: "4g",
    }),
    "official",
  );
  assert.equal(calls, 2);

  // Corrupt storage payload is ignored and cleared cleanly.
  const storage = createMockStorage();
  clearDownloadRouteCache({ storage });
  storage.setItem(ROUTE_CACHE_STORAGE_KEY, "{not-valid-json");
  assert.equal(readCachedDownloadRoute(asset, "stable", { storage, effectiveType: "4g" }), null);
  assert.equal(storage.getItem(ROUTE_CACHE_STORAGE_KEY), null);

  storage.setItem(
    ROUTE_CACHE_STORAGE_KEY,
    JSON.stringify({
      v: 1,
      pair: "wrong",
      route: "edge",
      timestamp: Date.now(),
      effectiveType: "4g",
    }),
  );
  assert.equal(readCachedDownloadRoute(asset, "stable", { storage, effectiveType: "4g" }), null);
  assert.equal(storage.getItem(ROUTE_CACHE_STORAGE_KEY), null);
});
