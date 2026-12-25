import { loadUpdateDocument, validateUpdateDocument } from "./client.mjs";
const REPO = "https://github.com/turboism/Turboism";
const GITHUB_API_VERSION = "2022-11-28";
const DAY_MS = 24 * 60 * 60 * 1000;
/** Transport-level failures that say nothing about the content; anything else (e.g. INVALID_RESPONSE) must fail closed. */
const FALLBACK_CODES = new Set(["TIMEOUT", "NETWORK", "HTTP_ERROR", "BLOCKED", "SYNC_UNAVAILABLE"]);

function resolveGithubToken(options) {
  const raw =
    options && "githubToken" in options
      ? options.githubToken
      : typeof window === "undefined" && typeof process !== "undefined"
        ? process.env?.GITHUB_TOKEN
        : undefined;
  if (typeof raw !== "string") return "";
  return raw.trim();
}

export function parseGitHubReleaseFallback(raw, channel) {
  if (!raw || typeof raw !== "object") return null;
  const tag = String(raw.tag_name ?? "");
  if (!tag.startsWith("v")) return null;
  const version = tag.slice(1);
  const assets = raw.assets;
  if (!Array.isArray(assets)) return null;

  const installerName = "TurboismInstaller-" + version + ".exe";
  const zipName = "turboism-" + version + ".zip";

  const installerAsset = assets.find((a) => a?.name === installerName);
  const installerShaAsset = assets.find((a) => a?.name === installerName + ".sha256");
  const zipAsset = assets.find((a) => a?.name === zipName);
  const zipShaAsset = assets.find((a) => a?.name === zipName + ".sha256");

  if (!installerAsset || !installerShaAsset || !zipAsset || !zipShaAsset) return null;

  const extractSha = (asset) => {
    if (typeof asset.digest === "string" && asset.digest.startsWith("sha256:")) {
      return asset.digest.slice(7);
    }
    return null;
  };

  const installerSha = extractSha(installerAsset);
  const installerChecksumSha = extractSha(installerShaAsset);
  const zipSha = extractSha(zipAsset);
  const zipChecksumSha = extractSha(zipShaAsset);

  if (!installerSha || !zipSha) return null;

  const body = String(raw.body ?? "");
  let notes = body
    .replace(/<!-- turboism-(?:build|notes|compatibility)-v1 [\s\S]*? -->/g, "")
    .trim();
  let notesByLanguage = undefined;
  const notesMatch = /<!-- turboism-notes-v1 ([\s\S]*?) -->/.exec(body);
  if (notesMatch) {
    try {
      const m = JSON.parse(notesMatch[1]);
      if (m?.locales && typeof m.locales === "object") {
        notesByLanguage = m.locales;
        if (typeof m.locales.en === "string") notes = m.locales.en;
      }
    } catch {}
  }

  let compatibility = null;
  const compatMatch = /<!-- turboism-compatibility-v1 ([\s\S]*?) -->/.exec(body);
  if (compatMatch) {
    try {
      compatibility = JSON.parse(compatMatch[1]);
    } catch {}
  }

  let buildNumber = null;
  let sourceRevision = null;
  const buildMatch = /<!-- turboism-build-v1 ([\s\S]*?) -->/.exec(body);
  if (buildMatch) {
    try {
      const b = JSON.parse(buildMatch[1]);
      if (b?.buildNumber) buildNumber = b.buildNumber;
      if (b?.sourceRevision) sourceRevision = b.sourceRevision;
    } catch {}
  }
  if (!sourceRevision && notesMatch) {
    try {
      const m = JSON.parse(notesMatch[1]);
      if (m?.sourceRevision) sourceRevision = m.sourceRevision;
    } catch {}
  }

  const root = REPO + "/releases/download/" + tag + "/";

  const doc = {
    schemaVersion: 1,
    channel,
    status: "ready",
    updatedAt: raw.published_at || new Date().toISOString(),
    release: {
      version,
      tag,
      channel,
      buildNumber,
      sourceRevision: sourceRevision || "0".repeat(40),
      publishedAt: raw.published_at || new Date().toISOString(),
      githubReleaseUrl: REPO + "/releases/tag/" + tag,
      changelogUrl: REPO + "/releases/tag/" + tag,
      notes,
      ...(notesByLanguage ? { notesByLanguage } : {}),
      compatibility,
      assets: [
        {
          name: installerName,
          key: "files/" + installerSha + "/" + installerName,
          url: root + installerName,
          sha256: installerSha,
          size: installerAsset.size,
          mediaType: "application/octet-stream",
          kind: "windows-installer",
          variant: null,
          platform: "windows",
          architecture: null,
          sources: [{ id: "github", url: root + installerName }],
          checksum: {
            name: installerName + ".sha256",
            key:
              "files/" + (installerChecksumSha || "0".repeat(64)) + "/" + installerName + ".sha256",
            url: root + installerName + ".sha256",
            sha256: installerChecksumSha || "0".repeat(64),
            size: installerShaAsset.size,
            mediaType: "application/octet-stream",
          },
        },
        {
          name: zipName,
          key: "files/" + zipSha + "/" + zipName,
          url: root + zipName,
          sha256: zipSha,
          size: zipAsset.size,
          mediaType: "application/zip",
          kind: "full",
          variant: null,
          platform: null,
          architecture: null,
          sources: [{ id: "github", url: root + zipName }],
          checksum: {
            name: zipName + ".sha256",
            key: "files/" + (zipChecksumSha || "0".repeat(64)) + "/" + zipName + ".sha256",
            url: root + zipName + ".sha256",
            sha256: zipChecksumSha || "0".repeat(64),
            size: zipShaAsset.size,
            mediaType: "application/octet-stream",
          },
        },
      ],
    },
  };

  return validateUpdateDocument(doc, channel);
}

export async function fetchGitHubReleasesFallback(channel, fetcher = fetch, signal, options) {
  try {
    const timeout = AbortSignal.timeout(10000);
    const s = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const githubToken = resolveGithubToken(options);
    const headers = {
      Accept: "application/vnd.github+json",
      "User-Agent": "Turboism-Release-Fallback",
      "X-GitHub-Api-Version": GITHUB_API_VERSION,
      ...(githubToken ? { Authorization: `Bearer ${githubToken}` } : {}),
    };
    const res = await fetcher(
      "https://api.github.com/repos/turboism/Turboism/releases?per_page=30",
      {
        headers,
        cache: "no-store",
        signal: s,
      },
    );
    if (!res.ok) return null;
    const list = await res.json();
    if (!Array.isArray(list)) return null;

    const raw = list.find((r) => {
      if (!r || r.draft || !/^v\d/.test(r.tag_name ?? "")) return false;
      const tag = r.tag_name;
      if (channel === "stable") return !r.prerelease;
      if (channel === "nightly") return r.prerelease && tag.includes("nightly");
      if (channel === "beta") return r.prerelease && !tag.includes("nightly");
      return false;
    });
    if (!raw) return null;
    return parseGitHubReleaseFallback(raw, channel);
  } catch (e) {
    console.warn(`[releases] ${channel} GitHub fallback failed: ${e?.message ?? e}`);
    return null;
  }
}

/**
 * Wraps a loader so a transient failure serves the last verified `ready` document (stale-while-error).
 * Only documents that already passed validation are remembered, and they expire after `maxStaleMs`.
 * A response that fails validation clears the remembered document: invalid data is never papered over.
 */
export function createResilientLoader({
  load = loadUpdateDocument,
  now = Date.now,
  maxStaleMs = DAY_MS,
  fetchFallback = null,
} = {}) {
  const lastGood = new Map();
  return async function loadResilient(channel, fetcher, signal) {
    const document = await load(channel, fetcher, signal);
    if (document.status === "ready") {
      lastGood.set(channel, { document, at: now() });
      return document;
    }
    if (document.status !== "unavailable") {
      lastGood.delete(channel);
      return document;
    }
    const previous = lastGood.get(channel);
    if (!FALLBACK_CODES.has(document.error.code)) {
      if (document.error.code !== "ABORTED") lastGood.delete(channel);
      return document;
    }
    if (!previous) {
      if (document.error.code !== "ABORTED" && fetchFallback) {
        const fallback = await fetchFallback(channel, fetcher, signal);
        if (fallback && fallback.status === "ready") {
          lastGood.set(channel, { document: fallback, at: now() });
          console.warn(
            `[releases] ${channel} API ${document.error.code}; fell back to GitHub release ${fallback.release.version}`,
          );
          return fallback;
        }
      }
      return document;
    }
    if (now() - previous.at > maxStaleMs) {
      lastGood.delete(channel);
      if (document.error.code !== "ABORTED" && fetchFallback) {
        const fallback = await fetchFallback(channel, fetcher, signal);
        if (fallback && fallback.status === "ready") {
          lastGood.set(channel, { document: fallback, at: now() });
          console.warn(
            `[releases] ${channel} API ${document.error.code}; fell back to GitHub release ${fallback.release.version}`,
          );
          return fallback;
        }
      }
      return document;
    }
    console.warn(
      `[releases] ${channel} serving last verified release ${previous.document.release.version} after ${document.error.code}`,
    );
    return previous.document;
  };
}
export const loadUpdateDocumentResilient = createResilientLoader({
  fetchFallback: fetchGitHubReleasesFallback,
});
