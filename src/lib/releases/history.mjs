import { validateCompatibility } from "./client.mjs";
import { optionalReleaseNotes, selectReleaseNotes } from "./release-details.mjs";

export const GITHUB_REPO_URL = "https://github.com/turboism/Turboism";
export const GITHUB_RELEASES_API_URL = "https://api.github.com/repos/turboism/Turboism/releases";
export const GITHUB_RELEASES_PAGE_URL = `${GITHUB_REPO_URL}/releases`;

const GITHUB_API_VERSION = "2022-11-28";
const REQUEST_TIMEOUT_MS = 10000;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
const DEFAULT_DOWNLOAD_HISTORY_LIMIT = 11;
const SEMVER_TAG_RE =
  /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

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

/**
 * Classifies a non-draft GitHub release tag into stable, beta, or nightly.
 * Returns null for drafts or non-semver tags.
 */
export function classifyReleaseChannel(raw) {
  if (!raw || typeof raw !== "object" || raw.draft === true) return null;
  const tag = typeof raw.tag_name === "string" ? raw.tag_name.trim() : "";
  const match = SEMVER_TAG_RE.exec(tag);
  if (!match) return null;
  const prereleasePart = match[4] ?? "";
  if (prereleasePart && prereleasePart.split(".").some((part) => /^0\d+$/.test(part))) {
    return null;
  }
  if (prereleasePart) {
    return prereleasePart.split(".").includes("nightly") ? "nightly" : "beta";
  }
  return raw.prerelease === true ? "beta" : "stable";
}

function parseEmbeddedMetadata(body) {
  const rawBody = typeof body === "string" ? body : "";
  let notes = rawBody
    .replace(/<!-- turboism-(?:build|notes|compatibility)-v1 [\s\S]*? -->/g, "")
    .trim();
  let rawNotesByLanguage = undefined;
  let buildNumber = null;
  let sourceRevision = null;
  let compatibility = null;

  const notesMatch = /<!-- turboism-notes-v1 ([\s\S]*?) -->/.exec(rawBody);
  if (notesMatch) {
    try {
      const parsed = JSON.parse(notesMatch[1]);
      if (parsed?.locales && typeof parsed.locales === "object" && !Array.isArray(parsed.locales)) {
        rawNotesByLanguage = parsed.locales;
        if (typeof parsed.locales.en === "string" && parsed.locales.en.trim().length > 0) {
          notes = parsed.locales.en;
        }
      }
      if (
        typeof parsed?.sourceRevision === "string" &&
        /^[a-f0-9]{40}$/.test(parsed.sourceRevision)
      ) {
        sourceRevision = parsed.sourceRevision;
      }
    } catch {}
  }

  const compatMatch = /<!-- turboism-compatibility-v1 ([\s\S]*?) -->/.exec(rawBody);
  if (compatMatch) {
    try {
      compatibility = validateCompatibility(JSON.parse(compatMatch[1]));
    } catch {}
  }

  const buildMatch = /<!-- turboism-build-v1 ([\s\S]*?) -->/.exec(rawBody);
  if (buildMatch) {
    try {
      const parsed = JSON.parse(buildMatch[1]);
      if (Number.isSafeInteger(parsed?.buildNumber) && parsed.buildNumber > 0) {
        buildNumber = parsed.buildNumber;
      }
      if (
        typeof parsed?.sourceRevision === "string" &&
        /^[a-f0-9]{40}$/.test(parsed.sourceRevision)
      ) {
        sourceRevision = parsed.sourceRevision;
      }
    } catch {}
  }

  const optional = optionalReleaseNotes({
    notesByLanguage: rawNotesByLanguage,
    sourceRevision: sourceRevision ?? "",
  });

  return {
    notes: optional.notesByLanguage?.en ? "" : notes.slice(0, 24000),
    ...(optional.notesByLanguage ? { notesByLanguage: optional.notesByLanguage } : {}),
    buildNumber,
    sourceRevision,
    compatibility,
  };
}

function findCanonicalAsset(assets, root, expectedName) {
  const asset = assets.find(
    (item) => item && typeof item === "object" && item.name === expectedName,
  );
  if (!asset) return null;
  const canonicalUrl = root + expectedName;
  if (
    typeof asset.browser_download_url === "string" &&
    asset.browser_download_url !== canonicalUrl
  ) {
    return null;
  }
  const size =
    Number.isSafeInteger(asset.size) && asset.size > 0 && asset.size <= 2 ** 31 ? asset.size : null;
  if (size === null) return null;

  const checksumName = expectedName + ".sha256";
  const checksumCanonicalUrl = root + checksumName;
  const checksumAsset = assets.find(
    (item) => item && typeof item === "object" && item.name === checksumName,
  );
  const checksumUrl =
    checksumAsset &&
    (typeof checksumAsset.browser_download_url !== "string" ||
      checksumAsset.browser_download_url === checksumCanonicalUrl)
      ? checksumCanonicalUrl
      : null;

  return {
    name: expectedName,
    url: canonicalUrl,
    size,
    checksumUrl,
  };
}

/**
 * Parses a single GitHub release API object into a validated historical release entry.
 * Never invents download URLs when canonical assets are absent or non-canonical.
 */
export function parseGitHubReleaseHistoryItem(raw) {
  const channel = classifyReleaseChannel(raw);
  if (!channel) return null;

  const tag = raw.tag_name.trim();
  const version = tag.slice(1);
  const publishedAt =
    typeof raw.published_at === "string" && Number.isFinite(Date.parse(raw.published_at))
      ? raw.published_at
      : typeof raw.created_at === "string" && Number.isFinite(Date.parse(raw.created_at))
        ? raw.created_at
        : null;
  if (!publishedAt) return null;

  const assets = Array.isArray(raw.assets) ? raw.assets : [];
  const root = `${GITHUB_REPO_URL}/releases/download/${tag}/`;
  const installer = findCanonicalAsset(assets, root, `TurboismInstaller-${version}.exe`);
  const portable = findCanonicalAsset(assets, root, `turboism-${version}.zip`);
  const metadata = parseEmbeddedMetadata(raw.body);

  return {
    version,
    tag,
    channel,
    name: typeof raw.name === "string" && raw.name.trim().length > 0 ? raw.name.trim() : tag,
    publishedAt,
    buildNumber: metadata.buildNumber,
    sourceRevision: metadata.sourceRevision,
    githubReleaseUrl: `${GITHUB_REPO_URL}/releases/tag/${tag}`,
    notes: metadata.notes,
    ...(metadata.notesByLanguage ? { notesByLanguage: metadata.notesByLanguage } : {}),
    compatibility: metadata.compatibility,
    installer,
    portable,
  };
}

/**
 * Parses, deduplicates, and sorts a GitHub Releases API array newest-first.
 */
export function parseGitHubReleasesHistory(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const parsed = [];
  for (const raw of list) {
    const item = parseGitHubReleaseHistoryItem(raw);
    if (!item || seen.has(item.tag)) continue;
    seen.add(item.tag);
    parsed.push(item);
  }
  parsed.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  return parsed;
}

/**
 * Filters historical releases to a single channel and excludes the current latest version.
 */
export function filterPreviousReleases(releases, channel, currentVersion = null) {
  if (!Array.isArray(releases)) return [];
  return releases.filter((item) => item.channel === channel && item.version !== currentVersion);
}

/**
 * Strips inactive locales from a release history result for server-to-client serialization
 * while preserving the resolved locale's notes or English fallback text and fallback flag.
 */
export function compactReleaseHistoryForLocale(history, language = "en") {
  if (!history || history.status !== "ready" || !Array.isArray(history.releases)) {
    return history;
  }
  const releases = history.releases.map((entry) => {
    const selected = selectReleaseNotes(entry, language);
    const compacted = {
      version: entry.version,
      tag: entry.tag,
      channel: entry.channel,
      name: entry.name,
      publishedAt: entry.publishedAt,
      buildNumber: entry.buildNumber,
      sourceRevision: entry.sourceRevision,
      githubReleaseUrl: entry.githubReleaseUrl,
      notes: "",
      compatibility: entry.compatibility,
      installer: entry.installer,
      portable: entry.portable,
    };
    if (language !== "en" && !selected.fallback && selected.text) {
      compacted.notesByLanguage = { [language]: selected.text };
    } else {
      compacted.notes = selected.text;
    }
    return compacted;
  });
  return { ...history, releases };
}

/**
 * Strips raw Markdown release notes and notesByLanguage from a release history result
 * after the server has already pre-rendered the localized ReleaseNotes RSC slots.
 */
export function stripReleaseHistoryNotes(history) {
  if (!history || history.status !== "ready" || !Array.isArray(history.releases)) {
    return history;
  }
  return {
    ...history,
    releases: history.releases.map(({ notesByLanguage: unusedNotesByLanguage, ...entry }) => {
      void unusedNotesByLanguage;
      return {
        ...entry,
        notes: "",
      };
    }),
  };
}

/**
 * Projects a shared release history result down to the compact payload needed by /download:
 * at most `limitPerChannel` entries each for `stable` and `beta`, with notes and compatibility stripped.
 */
export function projectDownloadReleaseHistory(
  history,
  limitPerChannel = DEFAULT_DOWNLOAD_HISTORY_LIMIT,
) {
  if (!history || history.status !== "ready" || !Array.isArray(history.releases)) {
    return history;
  }
  const limit = Math.max(0, Math.trunc(limitPerChannel));
  const perChannel = { stable: 0, beta: 0 };
  const compact = [];
  for (const item of history.releases) {
    if (item.channel !== "stable" && item.channel !== "beta") continue;
    if (perChannel[item.channel] >= limit) continue;
    perChannel[item.channel] += 1;
    compact.push({
      version: item.version,
      tag: item.tag,
      channel: item.channel,
      name: item.name,
      publishedAt: item.publishedAt,
      buildNumber: item.buildNumber,
      sourceRevision: item.sourceRevision,
      githubReleaseUrl: item.githubReleaseUrl,
      notes: "",
      compatibility: null,
      installer: item.installer,
      portable: item.portable,
    });
  }
  return { ...history, releases: compact };
}

async function readLimitedJson(response, maxBytes) {
  if (!response.body) {
    throw new Error("Empty response body");
  }
  const reader = response.body.getReader();
  let size = 0;
  const chunks = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error("Oversized GitHub releases response");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

/**
 * Loads published release history from GitHub Releases with timeout and size limits.
 * Never throws: returns status 'unavailable' with an empty list on any error.
 */
export async function loadReleaseHistory(options = {}) {
  const {
    fetcher = fetch,
    signal,
    perPage = 100,
    timeoutMs = REQUEST_TIMEOUT_MS,
    maxBytes = MAX_RESPONSE_BYTES,
  } = options;
  const fetchedAt = new Date().toISOString();
  try {
    const clampedPerPage = Math.max(1, Math.min(100, Math.trunc(perPage)));
    const timeout = AbortSignal.timeout(timeoutMs);
    const combinedSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const githubToken = resolveGithubToken(options);
    const headers = {
      Accept: "application/vnd.github+json",
      "User-Agent": "Turboism-Release-History",
      "X-GitHub-Api-Version": GITHUB_API_VERSION,
      ...(githubToken ? { Authorization: `Bearer ${githubToken}` } : {}),
    };
    const response = await fetcher(`${GITHUB_RELEASES_API_URL}?per_page=${clampedPerPage}`, {
      headers,
      cache: "no-store",
      signal: combinedSignal,
    });
    if (!response.ok) {
      console.warn(`[releases] GitHub release history HTTP ${response.status}`);
      return { status: "unavailable", releases: [], fetchedAt };
    }
    const payload = await readLimitedJson(response, maxBytes);
    if (!Array.isArray(payload)) {
      console.warn("[releases] GitHub release history returned non-array payload");
      return { status: "unavailable", releases: [], fetchedAt };
    }
    return {
      status: "ready",
      releases: parseGitHubReleasesHistory(payload),
      fetchedAt,
    };
  } catch (error) {
    console.warn(`[releases] GitHub release history failed: ${error?.message ?? error}`);
    return { status: "unavailable", releases: [], fetchedAt };
  }
}
