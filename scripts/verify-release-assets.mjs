import { createHash } from "node:crypto";
import { Readable } from "node:stream";

const TIMEOUT_MS = 60_000;
const RANGE_BYTES = 65_536;
const MAX_ASSET_BYTES = 2 * 1024 * 1024 * 1024;
const MAX_MANIFEST_BYTES = 128 * 1024;

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  const manifestPath = process.argv[2];
  if (manifestPath === undefined) {
    throw new Error("Usage: node scripts/verify-release-assets.mjs <release-manifest.json>");
  }
  verifyReleaseAssets(manifestPath).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

export async function verifyReleaseAssets(manifestPath, fetchImpl = fetch, channel = "stable") {
  const manifestUrl = requireHttpsUrl(manifestPath, "release manifest URL");
  const manifest = await fetchJson(manifestUrl, MAX_MANIFEST_BYTES, fetchImpl);
  const assets = parseAssets(manifest, manifestUrl, channel);
  for (const asset of assets) {
    await verifyAsset(asset, fetchImpl);
  }
  console.log(`Verified ${assets.length} immutable release assets.`);
}

async function verifyAsset(asset, fetchImpl) {
  await verifyRange(asset, fetchImpl);

  const response = await fetchWithTimeout(asset.url, {
    headers: { Accept: asset.mediaType },
    redirect: "error",
  }, fetchImpl);
  if (!response.ok) {
    throw new Error(`${asset.name} returned HTTP ${response.status}.`);
  }
  requireCanonicalResponseUrl(response, asset.url, asset.name);
  const declaredLength = parseContentLength(response, asset.name);
  if (declaredLength !== asset.size) {
    throw new Error(`${asset.name} content-length does not match the manifest.`);
  }
  if (response.body === null) {
    throw new Error(`${asset.name} has no response body.`);
  }

  const digest = createHash("sha256");
  let received = 0;
  for await (const chunk of Readable.fromWeb(response.body)) {
    received += chunk.byteLength;
    if (received > asset.size || received > MAX_ASSET_BYTES) {
      throw new Error(`${asset.name} exceeds its declared size.`);
    }
    digest.update(chunk);
  }
  if (received !== asset.size) {
    throw new Error(`${asset.name} downloaded size does not match the manifest.`);
  }
  if (digest.digest("hex") !== asset.sha256) {
    throw new Error(`${asset.name} SHA-256 does not match the manifest.`);
  }
  console.log(`Verified ${asset.name} (${received} bytes).`);
}

async function verifyRange(asset, fetchImpl) {
  const rangeEnd = Math.min(asset.size, RANGE_BYTES) - 1;
  const response = await fetchWithTimeout(asset.url, {
    headers: {
      Accept: asset.mediaType,
      Range: `bytes=0-${rangeEnd}`,
    },
    redirect: "error",
  }, fetchImpl);
  if (response.status !== 206) {
    throw new Error(`${asset.name} does not support byte-range verification.`);
  }
  requireCanonicalResponseUrl(response, asset.url, asset.name);
  if ((response.headers.get("accept-ranges") ?? "").toLowerCase() !== "bytes") {
    throw new Error(`${asset.name} did not advertise byte ranges.`);
  }
  const expectedLength = rangeEnd + 1;
  const declaredLength = parseContentLength(response, asset.name);
  if (declaredLength !== expectedLength) {
    throw new Error(`${asset.name} range length is invalid.`);
  }
  const contentRange = response.headers.get("content-range");
  if (contentRange !== `bytes 0-${rangeEnd}/${asset.size}`) {
    throw new Error(`${asset.name} content-range does not match the manifest size.`);
  }
  const body = new Uint8Array(await response.arrayBuffer());
  if (body.byteLength !== expectedLength) {
    throw new Error(`${asset.name} returned an incomplete range.`);
  }
}

function parseAssets(value, manifestUrl, channel) {
  requireExactFields(value, [
    "schemaVersion",
    "product",
    "version",
    "tag",
    "sourceRevision",
    "publishedAt",
    "githubReleaseUrl",
    "changelogUrl",
    "provenance",
    "assets",
  ], "release manifest");
  if (value.schemaVersion !== 2 || value.product !== "turboism") {
    throw new Error("Release manifest schema or product is invalid.");
  }
  requireVersion(value.version, channel);
  if (value.tag !== `v${value.version}`) {
    throw new Error("Release manifest tag does not match its version.");
  }
  const expectedManifest = `https://updates.turboism.dev/turboism/releases/${value.version}/release.json`;
  if (manifestUrl !== expectedManifest) {
    throw new Error("Release manifest URL is not canonical.");
  }
  if (!Array.isArray(value.assets) || value.assets.length !== 8) {
    throw new Error("Release manifest must contain exactly eight artifacts.");
  }

  const expectedNames = new Set([
    `TurboismInstaller-${value.version}.exe`,
    `TurboismInstaller-${value.version}.exe.sha256`,
    `TurboismInstaller-${value.version}.jar`,
    `TurboismInstaller-${value.version}.jar.sha256`,
    `turboism-${value.version}-full.zip`,
    `turboism-${value.version}-full.zip.sha256`,
    `turboism-${value.version}-lite.zip`,
    `turboism-${value.version}-lite.zip.sha256`,
  ]);
  const names = new Set();
  return value.assets.map((asset) => {
    requireExactFields(asset, ["name", "key", "url", "mediaType", "size", "sha256"], "release asset");
    if (typeof asset.name !== "string" || !expectedNames.has(asset.name) || names.has(asset.name)) {
      throw new Error("Release manifest has a noncanonical or duplicate artifact name.");
    }
    names.add(asset.name);
    const expectedKey = `turboism/releases/${value.version}/${asset.name}`;
    const expectedUrl = `https://updates.turboism.dev/${expectedKey}`;
    if (asset.key !== expectedKey || asset.url !== expectedUrl) {
      throw new Error(`${asset.name} key or URL is not canonical.`);
    }
    if (typeof asset.mediaType !== "string" || asset.mediaType.length === 0) {
      throw new Error(`${asset.name} media type is invalid.`);
    }
    if (!Number.isSafeInteger(asset.size) || asset.size < 1 || asset.size > MAX_ASSET_BYTES) {
      throw new Error(`${asset.name} size is invalid.`);
    }
    if (typeof asset.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(asset.sha256)) {
      throw new Error(`${asset.name} SHA-256 is invalid.`);
    }
    return asset;
  });
}

async function fetchJson(url, maximumBytes, fetchImpl) {
  const response = await fetchWithTimeout(url, {
    headers: { Accept: "application/json" },
    redirect: "error",
  }, fetchImpl);
  if (!response.ok) {
    throw new Error(`${url} returned HTTP ${response.status}.`);
  }
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.startsWith("application/json")) {
    throw new Error(`${url} did not return JSON.`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength > maximumBytes) {
    throw new Error(`${url} exceeds the response size limit.`);
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

async function fetchWithTimeout(url, init, fetchImpl) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function parseContentLength(response, label) {
  const raw = response.headers.get("content-length");
  if (raw === null) {
    throw new Error(`${label} is missing content-length.`);
  }
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new Error(`${label} has an invalid content-length.`);
  }
  return parsed;
}

function requireCanonicalResponseUrl(response, expectedUrl, label) {
  if (response.redirected || response.url !== expectedUrl) {
    throw new Error(`${label} redirected away from its canonical URL.`);
  }
}

function requireHttpsUrl(value, label) {
  const url = new URL(value);
  if (
    url.protocol !== "https:"
    || url.origin !== "https://updates.turboism.dev"
    || url.username !== ""
    || url.password !== ""
    || url.search !== ""
    || url.hash !== ""
  ) {
    throw new Error(`${label} is invalid.`);
  }
  return url.href;
}

function requireVersion(value, channel) {
  const match = typeof value === "string" && value.length <= 96
    ? /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/.exec(value) : null;
  if (!match || !["stable", "beta"].includes(channel) || (channel === "stable") !== !match[4]
      || (match[4] ?? "").split(".").some(part => /^0\d+$/.test(part))) {
    throw new Error("Release version is invalid for the selected channel.");
  }
}

function requireExactFields(value, fields, label) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`${label} must be an object.`);
  }
  const actual = Object.keys(value).sort();
  const expected = [...fields].sort();
  if (actual.length !== expected.length || actual.some((field, index) => field !== expected[index])) {
    throw new Error(`${label} has missing or unknown fields.`);
  }
}
