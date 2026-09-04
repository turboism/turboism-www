const SITE_ORIGIN = requireOrigin("SITE_ORIGIN");
const UPDATES_ORIGIN = requireOrigin("UPDATES_ORIGIN");
const TIMEOUT_MS = 20_000;
const RETRY_ATTEMPTS = 18;
const RETRY_DELAY_MS = 5_000;
const MAX_TEXT_BYTES = 2 * 1024 * 1024;

await verifyWithRetry();

async function verifyWithRetry() {
  let lastError;
  for (let attempt = 1; attempt <= RETRY_ATTEMPTS; attempt += 1) {
    try {
      await verifyPublicSite();
      console.log(`Verified ${SITE_ORIGIN} navigation, mounted sites, and downloads.`);
      return;
    } catch (error) {
      lastError = error;
      if (attempt < RETRY_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
  }
  throw lastError;
}

async function verifyPublicSite() {
  const home = await fetchText(`${SITE_ORIGIN}/`);
  requireIncludes(home.text, "Turboism", "home page");
  requireIncludes(home.text, "/download", "home page download link");
  rejectIncludes(home.text, "Full site coming soon", "retired placeholder");
  for (const href of ["/docs", "/docs/sdk/index.html", "/plugins", "/learn"]) {
    requireIncludes(home.text, `href="${href}"`, `home navigation link ${href}`);
  }

  const mountedSites = [
    { path: "/docs", marker: "Turboism Docs" },
    { path: "/docs/sdk/index.html", marker: "dev.turboism.sdk" },
    { path: "/plugins", marker: "Turboism Plugin Directory" },
    { path: "/learn", marker: "Turboism Learning" },
  ];
  for (const site of mountedSites) {
    const mounted = await fetchText(`${SITE_ORIGIN}${site.path}`);
    if (!mounted.response.url.startsWith(`${SITE_ORIGIN}${site.path}`)) {
      throw new Error(`${site.path} escaped the canonical apex path.`);
    }
    requireIncludes(mounted.text, site.marker, `${site.path} mounted site`);
  }

  const thanks = await fetchText(`${SITE_ORIGIN}/thanks`);
  if (thanks.response.url !== "https://thanks.turboism.dev/thanks") {
    throw new Error("/thanks did not redirect to its canonical subdomain.");
  }
  requireIncludes(thanks.text, "Turboism Thanks", "thanks redirect target");

  const download = await fetchText(`${SITE_ORIGIN}/download`);
  rejectIncludes(download.text, "0.1.0-preview", "retired preview release");

  const pointerResponse = await fetchBoundedResponse(
    `${UPDATES_ORIGIN}/turboism/channels/stable/latest.json`,
    "application/json",
  );
  if (pointerResponse.status === 404) {
    requireIncludes(
      download.text,
      "Downloads temporarily unavailable",
      "fail-closed download page",
    );
    console.log("Stable release pointer is not published; verified fail-closed download state.");
    return;
  }
  if (!pointerResponse.ok) {
    throw new Error(`Stable pointer request failed with HTTP ${pointerResponse.status}.`);
  }

  const pointerText = await readText(pointerResponse);
  const pointer = parseStablePointer(pointerText);
  const releaseResponse = await fetchBoundedResponse(
    pointer.releaseManifest,
    "application/json",
  );
  if (!releaseResponse.ok) {
    throw new Error(`Release manifest request failed with HTTP ${releaseResponse.status}.`);
  }
  const manifestBytes = await readBytes(releaseResponse);
  const manifestDigest = await sha256Hex(manifestBytes);
  if (manifestDigest !== pointer.releaseManifestSha256) {
    throw new Error("Release manifest SHA-256 does not match the stable pointer.");
  }
  const release = parseReleaseManifest(new TextDecoder().decode(manifestBytes), pointer.version);

  requireIncludes(download.text, "Stable release", "verified release page");
  requireIncludes(download.text, `Turboism ${release.version}`, "release version");
  requireIncludes(download.text, release.sourceRevision.slice(0, 12), "source revision");
  for (const asset of release.assets) {
    requireIncludes(download.text, asset.name, `release asset ${asset.name}`);
    requireIncludes(download.text, asset.url, `release asset URL ${asset.name}`);
    requireIncludes(download.text, asset.sha256, `release asset SHA-256 ${asset.name}`);
  }
  console.log(`RELEASE_MANIFEST_URL=${pointer.releaseManifest}`);
}

function parseStablePointer(text) {
  const value = JSON.parse(text);
  const fields = [
    "schemaVersion",
    "channel",
    "version",
    "releaseManifest",
    "releaseManifestSha256",
    "updatedAt",
  ];
  requireExactFields(value, fields, "stable pointer");
  if (value.schemaVersion !== 2 || value.channel !== "stable") {
    throw new Error("Stable pointer schema or channel is invalid.");
  }
  requireStableVersion(value.version, "stable pointer version");
  const expectedManifest = `${UPDATES_ORIGIN}/turboism/releases/${value.version}/release.json`;
  if (value.releaseManifest !== expectedManifest) {
    throw new Error("Stable pointer release manifest URL is not canonical.");
  }
  requireSha256(value.releaseManifestSha256, "stable pointer release manifest digest");
  requireTimestamp(value.updatedAt, "stable pointer timestamp");
  return value;
}

function parseReleaseManifest(text, expectedVersion) {
  const value = JSON.parse(text);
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
  requireStableVersion(value.version, "release version");
  if (value.version !== expectedVersion || value.tag !== `v${value.version}`) {
    throw new Error("Release manifest version does not match the stable pointer.");
  }
  if (!/^[a-f0-9]{40}$/.test(value.sourceRevision)) {
    throw new Error("Release source revision is invalid.");
  }
  requireTimestamp(value.publishedAt, "release publication timestamp");
  const expectedGitHubUrl = `https://github.com/turboism/Turboism/releases/tag/${value.tag}`;
  if (value.githubReleaseUrl !== expectedGitHubUrl) {
    throw new Error("Release manifest GitHub URL is not canonical.");
  }
  requireHttpsUrl(value.changelogUrl, "release changelog URL");
  requireExactFields(
    value.provenance,
    ["repository", "workflow", "runId", "runAttempt"],
    "release provenance",
  );
  if (
    value.provenance.repository !== "turboism/Turboism"
    || value.provenance.workflow !== ".github/workflows/release.yml"
    || typeof value.provenance.runId !== "string"
    || !/^[1-9][0-9]{0,19}$/.test(value.provenance.runId)
    || !Number.isSafeInteger(value.provenance.runAttempt)
    || value.provenance.runAttempt < 1
  ) {
    throw new Error("Release provenance is invalid.");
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
  const seenNames = new Set();
  for (const asset of value.assets) {
    requireExactFields(asset, ["name", "key", "url", "mediaType", "size", "sha256"], "release asset");
    if (!expectedNames.has(asset.name) || seenNames.has(asset.name)) {
      throw new Error(`Release asset ${asset.name} is not in the canonical set.`);
    }
    seenNames.add(asset.name);
    const expectedKey = `turboism/releases/${value.version}/${asset.name}`;
    if (asset.key !== expectedKey || asset.url !== `${UPDATES_ORIGIN}/${expectedKey}`) {
      throw new Error(`Release asset ${asset.name} is not canonical.`);
    }
    if (typeof asset.mediaType !== "string" || asset.mediaType.length === 0) {
      throw new Error(`Release asset ${asset.name} has no media type.`);
    }
    if (!Number.isSafeInteger(asset.size) || asset.size < 1) {
      throw new Error(`Release asset ${asset.name} has an invalid size.`);
    }
    requireSha256(asset.sha256, `release asset ${asset.name}`);
  }
  return value;
}

async function fetchText(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetchResponse(url, controller.signal);
    if (!response.ok) {
      throw new Error(`${url} returned HTTP ${response.status}.`);
    }
    return { response, text: await readText(response) };
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchBoundedResponse(url, expectedContentType) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetchResponse(url, controller.signal);
    if (response.ok && expectedContentType !== undefined) {
      const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
      if (!contentType.startsWith(expectedContentType)) {
        throw new Error(`${url} returned an unexpected content type.`);
      }
    }
    const bytes = await readBytes(response);
    return new Response(bytes, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchResponse(url, signal) {
  return fetch(url, {
    headers: { "Cache-Control": "no-cache", "User-Agent": "turboism-www-production-verifier" },
    redirect: "follow",
    signal,
  });
}

async function readText(response) {
  return new TextDecoder("utf-8", { fatal: true }).decode(await readBytes(response));
}

async function readBytes(response) {
  const length = Number(response.headers.get("content-length"));
  if (Number.isFinite(length) && length > MAX_TEXT_BYTES) {
    throw new Error("Verification response exceeds the size limit.");
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength > MAX_TEXT_BYTES) {
    throw new Error("Verification response exceeds the size limit.");
  }
  return bytes;
}

async function sha256Hex(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join("");
}

function requireOrigin(name) {
  const raw = process.env[name];
  if (raw === undefined) {
    throw new Error(`${name} is required.`);
  }
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.pathname !== "/" || url.search || url.hash) {
    throw new Error(`${name} must be an HTTPS origin.`);
  }
  return url.origin;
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

function requireStableVersion(value, label) {
  if (typeof value !== "string" || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value)) {
    throw new Error(`${label} is invalid.`);
  }
}

function requireHttpsUrl(value, label) {
  if (typeof value !== "string") {
    throw new Error(`${label} is invalid.`);
  }
  const url = new URL(value);
  if (
    url.protocol !== "https:"
    || url.username !== ""
    || url.password !== ""
    || url.hash !== ""
  ) {
    throw new Error(`${label} is invalid.`);
  }
}

function requireSha256(value, label) {
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value)) {
    throw new Error(`${label} SHA-256 is invalid.`);
  }
}

function requireTimestamp(value, label) {
  if (typeof value !== "string") {
    throw new Error(`${label} is invalid.`);
  }
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString() !== value) {
    throw new Error(`${label} is invalid.`);
  }
}

function requireIncludes(text, expected, label) {
  if (!text.includes(expected)) {
    throw new Error(`${label} does not include ${JSON.stringify(expected)}.`);
  }
}

function rejectIncludes(text, unexpected, label) {
  if (text.includes(unexpected)) {
    throw new Error(`${label} still includes ${JSON.stringify(unexpected)}.`);
  }
}
