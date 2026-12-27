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
  launchDownloadBrowser,
  loadAssetSizes,
  loadPlaywright as reexportedLoadPlaywright,
  resolveChromiumExecutablePath as reexportedResolveChromiumExecutablePath,
  resolvePlaywrightModule as reexportedResolvePlaywrightModule,
  waitForDownloadPageReady,
} from "../../scripts/download-playwright-helper.mjs";
import {
  launchHeadlessChromium,
  loadPlaywright,
  resolveChromiumExecutablePath,
  resolvePlaywrightModule,
  waitForUrlReady,
} from "../../scripts/playwright-bootstrap.mjs";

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

test("resolvePlaywrightModule prioritizes PLAYWRIGHT_MODULE and excludes retired chat path", () => {
  const bootstrapSource = readFileSync(
    new URL("../../scripts/playwright-bootstrap.mjs", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(bootstrapSource, /\/opt\/dev\/projects\/turboism\.dev\/chat/);

  const checkedCandidates = [];
  const resolvedEnv = resolvePlaywrightModule(
    { PLAYWRIGHT_MODULE: "/custom/ci/node_modules/playwright" },
    {
      resolveImpl: (specifier) => specifier,
      existsSyncImpl: (candidate) => {
        checkedCandidates.push(candidate);
        return true;
      },
    },
  );
  assert.equal(resolvedEnv, "/custom/ci/node_modules/playwright");
  assert.deepEqual(checkedCandidates, []);

  const fallbackCandidates = [];
  const fallback = resolvePlaywrightModule(
    {},
    {
      resolveImpl: () => {
        throw new Error("not found");
      },
      existsSyncImpl: (candidate) => {
        fallbackCandidates.push(candidate);
        return candidate === "/tmp/download-qa/node_modules/playwright";
      },
    },
  );
  assert.equal(fallback, "/tmp/download-qa/node_modules/playwright");
  assert.deepEqual(fallbackCandidates, ["/tmp/download-qa/node_modules/playwright"]);

  const unresolved = resolvePlaywrightModule(
    {},
    {
      resolveImpl: () => {
        throw new Error("not found");
      },
      existsSyncImpl: () => false,
    },
  );
  assert.equal(unresolved, "playwright");
});

test("resolveChromiumExecutablePath prioritizes env var and falls back to system or undefined", () => {
  assert.equal(
    resolveChromiumExecutablePath(
      { PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH: "/custom/bin/chromium" },
      { existsSyncImpl: () => true },
    ),
    "/custom/bin/chromium",
  );

  assert.equal(
    resolveChromiumExecutablePath(
      {},
      { existsSyncImpl: (candidate) => candidate === "/usr/bin/google-chrome" },
    ),
    "/usr/bin/google-chrome",
  );

  assert.equal(resolveChromiumExecutablePath({}, { existsSyncImpl: () => false }), undefined);
});

test("waitForUrlReady supports retries, custom timeout errors, and early shouldAbort", async () => {
  let attempts = 0;
  await waitForUrlReady("http://127.0.0.1:3000/health", {
    maxAttempts: 4,
    intervalMs: 1,
    fetchImpl: async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("connection refused");
      return new Response("ok", { status: attempts < 3 ? 503 : 200 });
    },
  });
  assert.equal(attempts, 3);

  await assert.rejects(
    () =>
      waitForUrlReady("http://127.0.0.1:3000/health", {
        maxAttempts: 2,
        intervalMs: 1,
        errorMessage: "Preview did not start",
        fetchImpl: async () => new Response("down", { status: 503 }),
      }),
    /Preview did not start/,
  );

  let abortedAttempts = 0;
  let serverLog = "";
  await assert.rejects(
    () =>
      waitForUrlReady("http://127.0.0.1:3000/", {
        maxAttempts: 10,
        intervalMs: 50,
        errorMessage: () => `Test server failed: ${serverLog}`,
        shouldAbort: () => abortedAttempts >= 1,
        fetchImpl: async () => {
          abortedAttempts += 1;
          serverLog = "EADDRINUSE";
          return new Response("down", { status: 503 });
        },
      }),
    /Test server failed: EADDRINUSE/,
  );
  assert.equal(abortedAttempts, 1);
});

test("download-playwright-helper re-exports shared bootstrap helpers", () => {
  assert.equal(reexportedResolvePlaywrightModule, resolvePlaywrightModule);
  assert.equal(reexportedLoadPlaywright, loadPlaywright);
  assert.equal(reexportedResolveChromiumExecutablePath, resolveChromiumExecutablePath);
  assert.equal(typeof launchDownloadBrowser, "function");
  assert.equal(typeof launchHeadlessChromium, "function");
});
