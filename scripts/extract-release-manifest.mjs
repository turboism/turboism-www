const TIMEOUT_MS = 20_000;
const MAX_JSON_BYTES = 128 * 1024;
const UPDATES_ORIGIN = "https://updates.turboism.dev";
const pointerUrl = `${UPDATES_ORIGIN}/turboism/channels/stable/latest.json`;

const response = await fetchWithTimeout(pointerUrl);
if (response.status === 404) {
  console.log("No stable release manifest is published; asset verification is not required yet.");
  process.exit(0);
}
if (!response.ok) {
  throw new Error(`Stable pointer request failed with HTTP ${response.status}.`);
}
const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
if (!contentType.startsWith("application/json")) {
  throw new Error("Stable pointer did not return JSON.");
}
const bytes = new Uint8Array(await response.arrayBuffer());
if (bytes.byteLength > MAX_JSON_BYTES) {
  throw new Error("Stable pointer exceeds the response size limit.");
}
const pointer = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
requireExactFields(pointer, [
  "schemaVersion",
  "channel",
  "version",
  "releaseManifest",
  "releaseManifestSha256",
  "updatedAt",
]);
if (pointer.schemaVersion !== 2 || pointer.channel !== "stable") {
  throw new Error("Stable pointer schema or channel is invalid.");
}
if (
  typeof pointer.version !== "string" ||
  !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(pointer.version)
) {
  throw new Error("Stable pointer version is invalid.");
}
const expected = `${UPDATES_ORIGIN}/turboism/releases/${pointer.version}/release.json`;
if (pointer.releaseManifest !== expected) {
  throw new Error("Stable pointer release manifest URL is not canonical.");
}
console.log(pointer.releaseManifest);

async function fetchWithTimeout(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, {
      headers: { Accept: "application/json" },
      redirect: "error",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

function requireExactFields(value, fields) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Stable pointer must be an object.");
  }
  const actual = Object.keys(value).sort();
  const expected = [...fields].sort();
  if (
    actual.length !== expected.length ||
    actual.some((field, index) => field !== expected[index])
  ) {
    throw new Error("Stable pointer has missing or unknown fields.");
  }
}
