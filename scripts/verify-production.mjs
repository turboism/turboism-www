import { loadUpdateDocument } from "../src/lib/releases/client.mjs";
const CANONICAL_ORIGIN = "https://turboism.dev";
const CANONICAL_HOME_NAV_TARGETS = [
  { label: "/docs", hrefs: ["/docs/en", "/docs"] },
  { label: "/sdk/index.html", hrefs: ["/sdk/index.html"] },
  { label: "/plugins", hrefs: ["/plugins"] },
];
const SITE_ORIGIN = requireOrigin("SITE_ORIGIN");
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
  for (const target of CANONICAL_HOME_NAV_TARGETS) {
    const found = target.hrefs.some(
      (href) =>
        home.text.includes(`href="${href}"`) ||
        home.text.includes(`href="${CANONICAL_ORIGIN}${href}"`),
    );
    if (!found) {
      throw new Error(`Missing canonical home navigation link ${target.label}`);
    }
  }

  const mountedSites = [
    { path: "/docs", marker: "Turboism Docs" },
    { path: "/sdk", marker: "dev.turboism.sdk" },
    { path: "/plugins", marker: "Turboism Plugin Directory" },
  ];
  for (const site of mountedSites) {
    const mounted = await fetchText(`${SITE_ORIGIN}${site.path}`);
    if (!mounted.response.url.startsWith(`${SITE_ORIGIN}${site.path}`)) {
      throw new Error(`${site.path} escaped the canonical apex path.`);
    }
    requireIncludes(mounted.text, site.marker, `${site.path} mounted site`);
  }

  const thanks = await fetchText(`${SITE_ORIGIN}/thanks`);
  if (thanks.response.url !== `${SITE_ORIGIN}/thanks`) {
    throw new Error("/thanks did not stay on the canonical apex path.");
  }
  requireIncludes(thanks.text, "Turboism Thanks", "thanks proxy target");

  const download = await fetchText(`${SITE_ORIGIN}/download`);
  rejectIncludes(download.text, "0.1.0-preview", "retired preview release");

  const data = await loadUpdateDocument("stable");
  if (data.status !== "ready") throw new Error("Stable release API is not ready");
  const release = data.release;
  for (const asset of release.assets) {
    requireIncludes(download.text, asset.name, `release asset ${asset.name}`);
    requireIncludes(download.text, asset.sha256, `release asset SHA-256 ${asset.name}`);
  }
  rejectIncludes(download.text, "data-variant-toggle", "retired package selector");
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
