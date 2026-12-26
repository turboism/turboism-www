import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  DEFAULT_PROBE_ASSET_SIZE,
  PROBE_BYTES,
  PROBE_OFFSET,
  ROUTE_CACHE_STORAGE_KEY,
  buildMirrorProbeRange,
  installMirrorProbeMocks,
  loadAssetSizes,
  waitForDownloadPageReady,
} from "../../scripts/download-playwright-helper.mjs";

test("buildMirrorProbeRange uses real asset sizes and falls back safely", () => {
  const key = `files/${"a".repeat(64)}/TurboismInstaller-0.75.0.exe`;
  const sizes = new Map([[key, 42_000_000]]);

  const matched = buildMirrorProbeRange(`https://api.turboism.dev/${key}`, sizes);
  assert.equal(matched.assetKey, key);
  assert.equal(matched.totalSize, 42_000_000);
  assert.equal(matched.contentRange, `bytes 1-${PROBE_OFFSET + PROBE_BYTES - 1}/42000000`);
  assert.equal(matched.expectedBytes, PROBE_BYTES);

  const smallKey = `files/${"b".repeat(64)}/small.zip`;
  const smallSizes = new Map([[smallKey, 4096]]);
  const clamped = buildMirrorProbeRange(`https://dl.turboism.dev/${smallKey}`, smallSizes);
  assert.equal(clamped.contentRange, "bytes 1-4095/4096");
  assert.equal(clamped.expectedBytes, 4095);

  const fallback = buildMirrorProbeRange("https://api.turboism.dev/files/unknown/a.exe", sizes);
  assert.equal(fallback.totalSize, DEFAULT_PROBE_ASSET_SIZE);
  assert.equal(
    fallback.contentRange,
    `bytes 1-${PROBE_OFFSET + PROBE_BYTES - 1}/${DEFAULT_PROBE_ASSET_SIZE}`,
  );
});

test("loadAssetSizes collects valid asset byte sizes across channels", async () => {
  const sizes = await loadAssetSizes({
    channels: ["stable", "beta"],
    fetchImpl: async (url) => {
      if (url.endsWith("/stable.json")) {
        return new Response(
          JSON.stringify({
            release: {
              assets: [
                { key: "files/abc/installer.exe", size: 25_000_000 },
                { key: "files/abc/tiny.bin", size: 1 },
              ],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("unavailable", { status: 503 });
    },
  });

  assert.equal(sizes.get("files/abc/installer.exe"), 25_000_000);
  assert.equal(sizes.has("files/abc/tiny.bin"), false);
});

test("waitForDownloadPageReady retries until /download responds OK", async () => {
  let attempts = 0;
  await waitForDownloadPageReady("http://127.0.0.1:3000", {
    maxAttempts: 3,
    intervalMs: 1,
    fetchImpl: async () => {
      attempts += 1;
      return new Response("ok", { status: attempts < 2 ? 503 : 200 });
    },
  });
  assert.equal(attempts, 2);

  await assert.rejects(
    () =>
      waitForDownloadPageReady("http://127.0.0.1:3000", {
        maxAttempts: 2,
        intervalMs: 1,
        errorMessage: "Timed out",
        fetchImpl: async () => new Response("down", { status: 503 }),
      }),
    /Timed out/,
  );
});

test("installMirrorProbeMocks responds with real-asset Content-Range for winning mirror", async () => {
  const routes = new Map();
  const initScripts = [];
  const fakePage = {
    addInitScript: async (fn, arg) => {
      initScripts.push({ fn, arg });
    },
    route: async (pattern, handler) => {
      routes.set(pattern, handler);
    },
  };

  const key = `files/${"c".repeat(64)}/TurboismInstaller-0.75.0.exe`;
  const assetSizes = new Map([[key, 9_876_543]]);
  await installMirrorProbeMocks(fakePage, { winner: "edge", assetSizes });

  assert.equal(initScripts.length, 1);
  assert.equal(initScripts[0].arg, ROUTE_CACHE_STORAGE_KEY);

  let officialResponse = null;
  await routes.get("https://api.turboism.dev/files/**")({
    request: () => ({ method: () => "GET", url: () => `https://api.turboism.dev/${key}` }),
    fulfill: async (resp) => {
      officialResponse = resp;
    },
  });
  assert.equal(officialResponse.status, 503);

  let edgeResponse = null;
  await routes.get("https://dl.turboism.dev/**")({
    request: () => ({ method: () => "GET", url: () => `https://dl.turboism.dev/${key}` }),
    fulfill: async (resp) => {
      edgeResponse = resp;
    },
  });
  assert.equal(edgeResponse.status, 206);
  assert.equal(edgeResponse.headers["Content-Range"], "bytes 1-262144/9876543");
  assert.equal(edgeResponse.body.byteLength, 262144);
});

test("DownloadPageView preserves empty (not_published) and error (unavailable) rendering branches", () => {
  const source = readFileSync(
    new URL("../../src/components/download-page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(source, /data-release-status=\{data\.status\}/);
  assert.match(source, /data\.status\s*===\s*['"]not_published['"]\s*\?\s*text\.empty/);
  assert.match(source, /data\.status\s*===\s*['"]not_published['"]\s*\?\s*text\.emptyText/);
  assert.match(source, /data-release-error=\{data\.status\s*===\s*['"]unavailable['"]/);
});
