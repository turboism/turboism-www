import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import {
  bytesToHex,
  canVerifySha256InBrowser,
  computeSha256Hex,
  fetchAndVerifyAsset,
  isSha256Hex,
  resolveVerifiedDownloadUrl,
  verifyBlobSha256,
} from "../../src/lib/releases/verified-download.mjs";

const HELLO_BYTES = new TextEncoder().encode("hello turboism");
const HELLO_SHA256 = createHash("sha256").update(HELLO_BYTES).digest("hex");
const EMPTY_SHA256 = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

test("computeSha256Hex matches known SHA-256 test vectors", async () => {
  assert.equal(canVerifySha256InBrowser(), true);
  assert.equal(await computeSha256Hex(new Uint8Array(0)), EMPTY_SHA256);
  assert.equal(await computeSha256Hex(HELLO_BYTES), HELLO_SHA256);
  assert.equal(isSha256Hex(HELLO_SHA256), true);
  assert.equal(isSha256Hex("not-a-hash"), false);
  assert.equal(bytesToHex(new Uint8Array([0, 15, 255])), "000fff");
});

test("fetchAndVerifyAsset streams bytes, reports progress, and releases bytes on exact SHA-256 match", async () => {
  const part1 = HELLO_BYTES.slice(0, 6);
  const part2 = HELLO_BYTES.slice(6);
  const progressEvents = [];
  let verifyingCalled = false;

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(part1);
      controller.enqueue(part2);
      controller.close();
    },
  });

  const result = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256.toUpperCase(),
    expectedSize: HELLO_BYTES.byteLength,
    fetcher: async () =>
      new Response(stream, {
        status: 200,
        headers: { "Content-Length": String(HELLO_BYTES.byteLength) },
      }),
    onProgress: (p) => progressEvents.push(p),
    onVerifying: () => {
      verifyingCalled = true;
    },
  });

  assert.equal(result.status, "verified");
  assert.equal(result.actualSha256, HELLO_SHA256);
  assert.equal(result.expectedSha256, HELLO_SHA256);
  assert.equal(result.byteLength, HELLO_BYTES.byteLength);
  assert.deepEqual(Array.from(result.bytes), Array.from(HELLO_BYTES));
  assert.equal(verifyingCalled, true);
  assert.deepEqual(progressEvents, [
    { receivedBytes: 6, totalBytes: HELLO_BYTES.byteLength },
    { receivedBytes: HELLO_BYTES.byteLength, totalBytes: HELLO_BYTES.byteLength },
  ]);
});

test("fetchAndVerifyAsset blocks saving bytes when downloaded digest mismatches expected SHA-256", async () => {
  const tampered = new TextEncoder().encode("tampered payload");
  const expectedTamperedHash = await computeSha256Hex(tampered);

  const result = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    expectedSize: tampered.byteLength,
    fetcher: async () => new Response(tampered, { status: 200 }),
  });

  assert.equal(result.status, "mismatch");
  assert.equal(result.expectedSha256, HELLO_SHA256);
  assert.equal(result.actualSha256, expectedTamperedHash);
  assert.equal(result.byteLength, tampered.byteLength);
  assert.equal("bytes" in result, false, "Mismatched bytes must never be returned for saving");
});

test("fetchAndVerifyAsset supports arrayBuffer fallback when response.body is absent", async () => {
  const result = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    fetcher: async () => ({
      ok: true,
      status: 200,
      headers: new Headers(),
      body: null,
      arrayBuffer: async () => HELLO_BYTES.buffer.slice(0),
    }),
  });

  assert.equal(result.status, "verified");
  assert.equal(result.actualSha256, HELLO_SHA256);
});

test("fetchAndVerifyAsset reports http_error, network_error, aborted, and unsupported states cleanly", async () => {
  const httpErr = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    fetcher: async () => new Response("unavailable", { status: 503 }),
  });
  assert.deepEqual(httpErr, { status: "http_error", httpStatus: 503 });

  const netErr = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    fetcher: async () => {
      throw new TypeError("Failed to fetch");
    },
  });
  assert.equal(netErr.status, "network_error");

  const controller = new AbortController();
  controller.abort();
  const aborted = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    signal: controller.signal,
    fetcher: async (_url, init) => {
      if (init.signal.aborted) {
        const err = new Error("Aborted");
        err.name = "AbortError";
        throw err;
      }
      return new Response(HELLO_BYTES, { status: 200 });
    },
  });
  assert.deepEqual(aborted, { status: "aborted" });

  const unsupported = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    cryptoImpl: /** @type {any} */ ({}),
  });
  assert.deepEqual(unsupported, { status: "unsupported" });
});

test("verifyBlobSha256 checks local file bytes against expected SHA-256", async () => {
  const goodFile = new Blob([HELLO_BYTES], { type: "application/octet-stream" });
  const good = await verifyBlobSha256(goodFile, HELLO_SHA256);
  assert.deepEqual(good, {
    status: "match",
    expectedSha256: HELLO_SHA256,
    actualSha256: HELLO_SHA256,
    bytes: HELLO_BYTES.byteLength,
  });

  const badBytes = new TextEncoder().encode("corrupted local file");
  const badFile = new Blob([badBytes], { type: "application/octet-stream" });
  const bad = await verifyBlobSha256(badFile, HELLO_SHA256);
  assert.equal(bad.status, "mismatch");
  assert.equal(bad.expectedSha256, HELLO_SHA256);
  assert.equal(bad.actualSha256, await computeSha256Hex(badBytes));
  assert.equal(bad.bytes, badBytes.byteLength);
});

test("resolveVerifiedDownloadUrl switches edge downloads from 302 start route to CORS-enabled edge origin", () => {
  const officialUrl = "https://api.turboism.dev/files/abc/TurboismInstaller-0.70.16.exe";
  const edgeStartUrl =
    "https://api.turboism.dev/v1/downloads/start/stable/files/abc/TurboismInstaller-0.70.16.exe";
  const edgeDirectUrl = "https://dl.turboism.dev/stable/files/abc/TurboismInstaller-0.70.16.exe";

  assert.equal(resolveVerifiedDownloadUrl(edgeStartUrl, true, edgeDirectUrl), edgeDirectUrl);
  assert.equal(resolveVerifiedDownloadUrl(officialUrl, false, edgeDirectUrl), officialUrl);
  assert.equal(resolveVerifiedDownloadUrl(edgeStartUrl, true, null), edgeStartUrl);
});

test("fetchAndVerifyAsset cancels oversized streams before unbounded allocation", async () => {
  let cancelled = false;
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(8));
      controller.enqueue(new Uint8Array(8));
    },
    cancel() {
      cancelled = true;
    },
  });

  const result = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    maxBytes: 10,
    fetcher: async () => new Response(stream, { status: 200 }),
  });

  assert.equal(result.status, "network_error");
  assert.equal(cancelled, true);

  const headerRejected = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    maxBytes: 10,
    fetcher: async () =>
      new Response(new Uint8Array(12), {
        status: 200,
        headers: { "Content-Length": "12" },
      }),
  });
  assert.equal(headerRejected.status, "network_error");
});

test("fetchAndVerifyAsset preallocates exact buffer when length is known via expectedSize without Content-Length", async () => {
  const part1 = HELLO_BYTES.slice(0, 5);
  const part2 = HELLO_BYTES.slice(5, 10);
  const part3 = HELLO_BYTES.slice(10);
  const progressEvents = [];

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(part1);
      controller.enqueue(part2);
      controller.enqueue(part3);
      controller.close();
    },
  });

  const result = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    expectedSize: HELLO_BYTES.byteLength,
    fetcher: async () => new Response(stream, { status: 200 }),
    onProgress: (p) => progressEvents.push(p),
  });

  assert.equal(result.status, "verified");
  assert.equal(result.byteLength, HELLO_BYTES.byteLength);
  assert.equal(result.bytes.byteOffset, 0);
  assert.equal(result.bytes.byteLength, HELLO_BYTES.byteLength);
  assert.equal(result.bytes.buffer.byteLength, HELLO_BYTES.byteLength);
  assert.deepEqual(Array.from(result.bytes), Array.from(HELLO_BYTES));
  assert.deepEqual(progressEvents, [
    { receivedBytes: 5, totalBytes: HELLO_BYTES.byteLength },
    { receivedBytes: 10, totalBytes: HELLO_BYTES.byteLength },
    { receivedBytes: HELLO_BYTES.byteLength, totalBytes: HELLO_BYTES.byteLength },
  ]);
});

test("fetchAndVerifyAsset falls back to chunk accumulation when Content-Length and expectedSize are absent", async () => {
  const part1 = HELLO_BYTES.slice(0, 4);
  const part2 = HELLO_BYTES.slice(4);
  const progressEvents = [];

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(part1);
      controller.enqueue(part2);
      controller.close();
    },
  });

  const result = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    fetcher: async () => new Response(stream, { status: 200 }),
    onProgress: (p) => progressEvents.push(p),
  });

  assert.equal(result.status, "verified");
  assert.equal(result.byteLength, HELLO_BYTES.byteLength);
  assert.deepEqual(Array.from(result.bytes), Array.from(HELLO_BYTES));
  assert.deepEqual(progressEvents, [
    { receivedBytes: 4, totalBytes: 0 },
    { receivedBytes: HELLO_BYTES.byteLength, totalBytes: 0 },
  ]);
});

test("fetchAndVerifyAsset returns exact subarray when stream ends shorter than preallocated length", async () => {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(HELLO_BYTES.slice(0, 5));
      controller.enqueue(HELLO_BYTES.slice(5));
      controller.close();
    },
  });

  const result = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    expectedSize: HELLO_BYTES.byteLength + 16,
    fetcher: async () =>
      new Response(stream, {
        status: 200,
        headers: { "Content-Length": String(HELLO_BYTES.byteLength + 16) },
      }),
  });

  assert.equal(result.status, "verified");
  assert.equal(result.actualSha256, HELLO_SHA256);
  assert.equal(result.byteLength, HELLO_BYTES.byteLength);
  assert.equal(result.bytes.byteLength, HELLO_BYTES.byteLength);
  assert.deepEqual(Array.from(result.bytes), Array.from(HELLO_BYTES));

  const emptyStream = new ReadableStream({
    start(controller) {
      controller.close();
    },
  });

  const emptyResult = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/empty.bin",
    expectedSha256: EMPTY_SHA256,
    expectedSize: 32,
    fetcher: async () => new Response(emptyStream, { status: 200 }),
  });

  assert.equal(emptyResult.status, "verified");
  assert.equal(emptyResult.byteLength, 0);
  assert.equal(emptyResult.bytes.byteLength, 0);
});

test("fetchAndVerifyAsset dynamically falls back when stream exceeds preallocated length within maxBytes", async () => {
  const streamAfterPrefix = new ReadableStream({
    start(controller) {
      controller.enqueue(HELLO_BYTES.slice(0, 5));
      controller.enqueue(HELLO_BYTES.slice(5, 11));
      controller.enqueue(HELLO_BYTES.slice(11));
      controller.close();
    },
  });

  const afterPrefixResult = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    expectedSize: 8,
    maxBytes: 64,
    fetcher: async () =>
      new Response(streamAfterPrefix, {
        status: 200,
        headers: { "Content-Length": "8" },
      }),
  });

  assert.equal(afterPrefixResult.status, "verified");
  assert.equal(afterPrefixResult.actualSha256, HELLO_SHA256);
  assert.equal(afterPrefixResult.byteLength, HELLO_BYTES.byteLength);
  assert.deepEqual(Array.from(afterPrefixResult.bytes), Array.from(HELLO_BYTES));

  const streamFirstChunkOverflow = new ReadableStream({
    start(controller) {
      controller.enqueue(HELLO_BYTES);
      controller.close();
    },
  });

  const firstChunkResult = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    expectedSize: 4,
    maxBytes: 64,
    fetcher: async () => new Response(streamFirstChunkOverflow, { status: 200 }),
  });

  assert.equal(firstChunkResult.status, "verified");
  assert.equal(firstChunkResult.byteLength, HELLO_BYTES.byteLength);
  assert.deepEqual(Array.from(firstChunkResult.bytes), Array.from(HELLO_BYTES));
});

test("fetchAndVerifyAsset skips over-preallocation when expectedSize exceeds maxBytes or is non-integer", async () => {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(HELLO_BYTES.slice(0, 7));
      controller.enqueue(HELLO_BYTES.slice(7));
      controller.close();
    },
  });

  // Huge expectedSize above maxBytes (even larger than JS TypedArray max if preallocated)
  // must not trigger preallocation; actual stream within maxBytes should still verify cleanly.
  const hugeExpectedResult = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    expectedSize: Number.MAX_SAFE_INTEGER,
    maxBytes: 64,
    fetcher: async () => new Response(stream, { status: 200 }),
  });

  assert.equal(hugeExpectedResult.status, "verified");
  assert.equal(hugeExpectedResult.byteLength, HELLO_BYTES.byteLength);
  assert.deepEqual(Array.from(hugeExpectedResult.bytes), Array.from(HELLO_BYTES));

  const nonIntStream = new ReadableStream({
    start(controller) {
      controller.enqueue(HELLO_BYTES);
      controller.close();
    },
  });

  const nonIntResult = await fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    expectedSize: 12.5,
    maxBytes: 64,
    fetcher: async () => new Response(nonIntStream, { status: 200 }),
  });

  assert.equal(nonIntResult.status, "verified");
  assert.equal(nonIntResult.byteLength, HELLO_BYTES.byteLength);
  assert.deepEqual(Array.from(nonIntResult.bytes), Array.from(HELLO_BYTES));
});

test("fetchAndVerifyAsset returns aborted without bytes when cancelled during SHA-256 verification", async () => {
  const controller = new AbortController();
  let verifyingStarted = false;
  let releaseDigest;
  const digestGate = new Promise((resolve) => {
    releaseDigest = resolve;
  });

  const slowCrypto = {
    subtle: {
      async digest(algorithm, data) {
        await digestGate;
        return globalThis.crypto.subtle.digest(algorithm, data);
      },
    },
  };

  const pending = fetchAndVerifyAsset({
    url: "https://api.turboism.dev/files/test/asset.exe",
    expectedSha256: HELLO_SHA256,
    expectedSize: HELLO_BYTES.byteLength,
    signal: controller.signal,
    cryptoImpl: /** @type {any} */ (slowCrypto),
    fetcher: async () =>
      new Response(HELLO_BYTES, {
        status: 200,
        headers: { "Content-Length": String(HELLO_BYTES.byteLength) },
      }),
    onVerifying: () => {
      verifyingStarted = true;
      controller.abort();
      releaseDigest();
    },
  });

  const result = await pending;
  assert.equal(verifyingStarted, true);
  assert.deepEqual(result, { status: "aborted" });
  assert.equal("bytes" in result, false, "Aborted verification must never return bytes to save");
});

test("download-page verified download lifecycle, direct fallback, busy states, and 4-locale copy stay intact", async () => {
  const pageSource = readFileSync(
    new URL("../../src/components/download-page.tsx", import.meta.url),
    "utf8",
  );
  const cssSource = readFileSync(
    new URL("../../src/components/download-page.module.css", import.meta.url),
    "utf8",
  );
  const copySource = readFileSync(
    new URL("../../src/components/download-copy.ts", import.meta.url),
    "utf8",
  );
  const { downloadCopy } = await import(
    `data:text/javascript;base64,${Buffer.from(stripTypeScriptTypes(copySource)).toString("base64")}`
  );

  // 1. Cleanup effect depends only on asset identity (not primaryHref) and resets state
  const hookStart = pageSource.indexOf("function useVerifiedDownload(");
  const hookEnd = pageSource.indexOf("function DownloadVerifyStatus(");
  assert.ok(hookStart > 0 && hookEnd > hookStart);
  const hookSource = pageSource.slice(hookStart, hookEnd);
  assert.match(
    hookSource,
    /useEffect\(\(\)\s*=>\s*\{\s*return\s*\(\)\s*=>\s*\{\s*controllerRef\.current\?\.abort\(\);\s*controllerRef\.current\s*=\s*null;\s*setVerifyState\(\{\s*status:\s*'idle'\s*\}\);\s*\};\s*\},\s*\[asset\.key,\s*asset\.sha256\]\);/,
  );
  assert.doesNotMatch(hookSource, /\[asset\.key,\s*asset\.sha256,\s*primaryHref\]/);
  // Stale controller guards prevent aborted requests from overwriting newer request state
  assert.match(
    hookSource,
    /if\s*\(controllerRef\.current\s*!==\s*controller\)\s*\{\s*return;\s*\}/,
  );
  // startVerifiedDownload still reads the latest primaryHref on retry or new download
  assert.match(
    hookSource,
    /\},\s*\[asset\.name,\s*asset\.sha256,\s*asset\.size,\s*primaryHref\]\);/,
  );

  // 2. Verifying banner exposes cancel action; error banner exposes direct fallback without polluting mismatch
  const statusStart = pageSource.indexOf("function DownloadVerifyStatus(");
  const statusEnd = pageSource.indexOf("function PortableDownloadSection(");
  assert.ok(statusStart > 0 && statusEnd > statusStart);
  const statusSource = pageSource.slice(statusStart, statusEnd);

  const verifyingBlock = statusSource.slice(
    statusSource.indexOf("if (state.status === 'verifying')"),
    statusSource.indexOf("if (state.status === 'verified')"),
  );
  assert.match(verifyingBlock, /onClick=\{onCancel\}/);
  assert.match(verifyingBlock, /\{text\.verifyCancel\}/);

  const mismatchBlock = statusSource.slice(
    statusSource.indexOf("if (state.status === 'mismatch')"),
    statusSource.indexOf('data-download-verify-state="error"'),
  );
  assert.doesNotMatch(mismatchBlock, /data-direct-fallback-link/);
  assert.match(mismatchBlock, /data-digest-bypass-link/);

  const errorBlock = statusSource.slice(statusSource.indexOf('data-download-verify-state="error"'));
  assert.match(errorBlock, /href=\{directHref\}/);
  assert.match(errorBlock, /download=\{asset\.name\}/);
  assert.match(errorBlock, /data-direct-fallback-link/);
  assert.doesNotMatch(errorBlock, /handlePrimaryClick/);

  // 3. PortableDownloadSection and AssetCard expose busy attributes and pass directHref
  const portableSource = pageSource.slice(
    pageSource.indexOf("function PortableDownloadSection("),
    pageSource.indexOf("function AssetCard("),
  );
  const assetCardSource = pageSource.slice(
    pageSource.indexOf("function AssetCard("),
    pageSource.indexOf("type LocalFileVerifyState"),
  );
  for (const section of [portableSource, assetCardSource]) {
    assert.match(
      section,
      /const isDownloadBusy = verifyState\.status === 'downloading' \|\| verifyState\.status === 'verifying';/,
    );
    assert.match(section, /aria-disabled=\{isDownloadBusy \|\| undefined\}/);
    assert.match(section, /aria-busy=\{isDownloadBusy \|\| undefined\}/);
    assert.match(section, /data-download-busy=\{isDownloadBusy \? 'true' : 'false'\}/);
    assert.match(section, /directHref=\{primaryHref\}/);
  }

  // 4. Busy-state CSS rules disable hover shift, use progress cursor, and desaturate
  assert.match(cssSource, /\.download\[aria-disabled="true"\]/);
  assert.match(cssSource, /\.portableStub\[aria-disabled="true"\]/);
  assert.match(
    cssSource,
    /\.download\[aria-disabled="true"\][\s\S]*?cursor:\s*progress;[\s\S]*?transform:\s*none;/,
  );
  assert.match(
    cssSource,
    /\.portableStub\[aria-disabled="true"\][\s\S]*?cursor:\s*progress;[\s\S]*?transform:\s*none;/,
  );

  // 5. All four locales share identical copy keys including directDownloadFallback
  const enKeys = Object.keys(downloadCopy.en).sort();
  for (const lang of ["en", "ko", "zh", "ja"]) {
    assert.deepEqual(Object.keys(downloadCopy[lang]).sort(), enKeys);
    assert.equal(typeof downloadCopy[lang].directDownloadFallback, "string");
    assert.ok(downloadCopy[lang].directDownloadFallback.length > 0);
  }
});
