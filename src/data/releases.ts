const UPDATES_ORIGIN = "https://updates.turboism.dev";
const STABLE_CHANNEL_URL = `${UPDATES_ORIGIN}/turboism/channels/stable/latest.json`;
const DOWNLOAD_COUNTS_URL = `${UPDATES_ORIGIN}/api/v1/download-counts`;
const RELEASE_REVALIDATE_SECONDS = 60;
const FETCH_TIMEOUT_MS = 5_000;
const MAX_JSON_BYTES = 128 * 1024;
const RELEASE_ARTIFACT_COUNT = 8;
const SOURCE_REPOSITORY = "turboism/Turboism";
const SOURCE_WORKFLOW = ".github/workflows/release.yml";

const EXACT_CHANNEL_FIELDS = [
  "schemaVersion",
  "channel",
  "version",
  "releaseManifest",
  "releaseManifestSha256",
  "updatedAt",
] as const;
const EXACT_RELEASE_FIELDS = [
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
] as const;
const EXACT_PROVENANCE_FIELDS = ["repository", "workflow", "runId", "runAttempt"] as const;
const EXACT_ARTIFACT_FIELDS = ["name", "key", "url", "mediaType", "size", "sha256"] as const;
const EXACT_COUNTS_FIELDS = ["schemaVersion", "asOf", "counts"] as const;
const EXACT_COUNT_FIELDS = ["key", "count"] as const;

const VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const TAG_PATTERN = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const SOURCE_REVISION_PATTERN = /^[a-f0-9]{40}$/;
const ARTIFACT_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

export interface StableChannelManifest {
  schemaVersion: 2;
  channel: "stable";
  version: string;
  releaseManifest: string;
  releaseManifestSha256: string;
  updatedAt: string;
}

export interface ReleaseProvenance {
  repository: string;
  workflow: string;
  runId: string;
  runAttempt: number;
}

export interface ReleaseArtifact {
  name: string;
  key: string;
  url: string;
  mediaType: string;
  size: number;
  sha256: string;
}

export interface ReleaseManifest {
  schemaVersion: 2;
  product: "turboism";
  version: string;
  tag: string;
  sourceRevision: string;
  publishedAt: string;
  githubReleaseUrl: string;
  changelogUrl: string;
  provenance: ReleaseProvenance;
  assets: ReleaseArtifact[];
}

export interface DownloadCount {
  key: string;
  count: number;
}

export interface DownloadCounts {
  schemaVersion: 1;
  asOf: string;
  counts: DownloadCount[];
}

export interface ReleaseData {
  release: ReleaseManifest;
  counts: Readonly<Record<string, number>>;
  countsAsOf: string | null;
}

export type ReleaseDataResult = { available: true; data: ReleaseData } | { available: false };

interface FetchJsonOptions {
  revalidate: number;
  tag: string;
}

export async function loadStableRelease(): Promise<ReleaseDataResult> {
  try {
    const channelValue = await fetchJson(STABLE_CHANNEL_URL, {
      revalidate: RELEASE_REVALIDATE_SECONDS,
      tag: "turboism-stable-channel",
    });
    const channel = parseStableChannelManifest(channelValue);
    const releaseUrl = releaseManifestUrl(channel);
    const releaseResponse = await fetchJsonDocument(releaseUrl.href, {
      revalidate: RELEASE_REVALIDATE_SECONDS,
      tag: `turboism-release-${channel.version}`,
    });
    const releaseDigest = await sha256Hex(releaseResponse.bytes);
    if (releaseDigest !== channel.releaseManifestSha256) {
      throw new Error("The immutable release manifest does not match the stable pointer SHA-256.");
    }
    const release = parseReleaseManifest(releaseResponse.value, releaseUrl.href);

    if (release.version !== channel.version) {
      throw new Error("The stable channel and immutable release versions differ.");
    }

    const countsResult = await loadDownloadCounts(release.assets);
    return {
      available: true,
      data: {
        release,
        counts: countsResult.counts,
        countsAsOf: countsResult.asOf,
      },
    };
  } catch (error) {
    console.error("Turboism release metadata is unavailable.", error);
    return { available: false };
  }
}

export function parseStableChannelManifest(value: unknown): StableChannelManifest {
  const record = strictRecord(value, "stable channel", EXACT_CHANNEL_FIELDS);
  requireExact(record.schemaVersion, 2, "stable channel.schemaVersion");
  requireExact(record.channel, "stable", "stable channel.channel");

  const version = requireString(record.version, "stable channel.version", VERSION_PATTERN);
  const releaseManifest = requireString(record.releaseManifest, "stable channel.releaseManifest");
  const releaseManifestSha256 = requireString(
    record.releaseManifestSha256,
    "stable channel.releaseManifestSha256",
    SHA256_PATTERN,
  );
  requireTimestamp(record.updatedAt, "stable channel.updatedAt");

  return {
    schemaVersion: 2,
    channel: "stable",
    version,
    releaseManifest,
    releaseManifestSha256,
    updatedAt: record.updatedAt as string,
  };
}

export function parseReleaseManifest(value: unknown, manifestUrl: string): ReleaseManifest {
  const record = strictRecord(value, "release manifest", EXACT_RELEASE_FIELDS);
  requireExact(record.schemaVersion, 2, "release manifest.schemaVersion");
  requireExact(record.product, "turboism", "release manifest.product");

  const version = requireString(record.version, "release manifest.version", VERSION_PATTERN);
  const tag = requireString(record.tag, "release manifest.tag", TAG_PATTERN);
  if (tag !== `v${version}`) {
    throw new Error("The release tag does not match the release version.");
  }

  const sourceRevision = requireString(
    record.sourceRevision,
    "release manifest.sourceRevision",
    SOURCE_REVISION_PATTERN,
  );
  const publishedAt = requireTimestamp(record.publishedAt, "release manifest.publishedAt");
  const githubReleaseUrl = requireHttpsUrl(
    record.githubReleaseUrl,
    "release manifest.githubReleaseUrl",
    "github.com",
  );
  if (githubReleaseUrl !== `https://github.com/${SOURCE_REPOSITORY}/releases/tag/${tag}`) {
    throw new Error("The GitHub release URL is not canonical.");
  }
  const changelogUrl = requireHttpsUrl(record.changelogUrl, "release manifest.changelogUrl");
  const provenance = parseReleaseProvenance(record.provenance);

  if (!Array.isArray(record.assets) || record.assets.length !== RELEASE_ARTIFACT_COUNT) {
    throw new Error(`A release manifest must contain exactly ${RELEASE_ARTIFACT_COUNT} artifacts.`);
  }

  const expectedPrefix = `turboism/releases/${version}/`;
  const names = new Set<string>();
  const keys = new Set<string>();
  const urls = new Set<string>();
  const assets = record.assets.map((artifact, index) => {
    const parsed = parseReleaseArtifact(artifact, index, expectedPrefix);
    if (names.has(parsed.name) || keys.has(parsed.key) || urls.has(parsed.url)) {
      throw new Error("Release artifact names, keys, and URLs must be unique.");
    }
    names.add(parsed.name);
    keys.add(parsed.key);
    urls.add(parsed.url);
    return parsed;
  });

  validateCanonicalArtifactSet(assets, version);

  const expectedManifestPath = `${expectedPrefix}release.json`;
  const parsedManifestUrl = requireUpdatesUrl(manifestUrl, "release manifest URL");
  if (
    parsedManifestUrl.pathname !== `/${expectedManifestPath}` ||
    parsedManifestUrl.search !== ""
  ) {
    throw new Error("The release manifest is not at its canonical immutable URL.");
  }

  return {
    schemaVersion: 2,
    product: "turboism",
    version,
    tag,
    sourceRevision,
    publishedAt,
    githubReleaseUrl,
    changelogUrl,
    provenance,
    assets,
  };
}

export function parseDownloadCounts(
  value: unknown,
  expectedKeys: readonly string[],
): DownloadCounts {
  const record = strictRecord(value, "download counts", EXACT_COUNTS_FIELDS);
  requireExact(record.schemaVersion, 1, "download counts.schemaVersion");
  const asOf = requireTimestamp(record.asOf, "download counts.asOf");
  if (!Array.isArray(record.counts) || record.counts.length !== expectedKeys.length) {
    throw new Error("Download counts must contain one row for every requested artifact.");
  }

  const expected = new Set(expectedKeys);
  const seen = new Set<string>();
  const counts = record.counts.map((value, index) => {
    const item = strictRecord(value, `download counts[${index}]`, EXACT_COUNT_FIELDS);
    const key = requireString(item.key, `download counts[${index}].key`);
    if (!expected.has(key) || seen.has(key)) {
      throw new Error("Download counts contain an unknown or duplicate artifact key.");
    }
    seen.add(key);
    if (!Number.isSafeInteger(item.count) || (item.count as number) < 0) {
      throw new Error(`download counts[${index}].count must be a non-negative safe integer.`);
    }
    return { key, count: item.count as number };
  });

  return { schemaVersion: 1, asOf, counts };
}

export function formatArtifactSize(bytes: number): string {
  if (bytes < 1_000) {
    return `${bytes} B`;
  }

  const units = ["kB", "MB", "GB"] as const;
  let value = bytes / 1_000;
  let unit: (typeof units)[number] = units[0];
  for (let index = 1; index < units.length && value >= 1_000; index += 1) {
    value /= 1_000;
    unit = units[index];
  }

  return `${new Intl.NumberFormat("en", {
    maximumFractionDigits: value >= 100 ? 0 : 1,
  }).format(value)} ${unit}`;
}

export function artifactGuidance(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith(".exe")) {
    return "Recommended Windows installer. No separate Java setup is needed.";
  }
  if (lower.endsWith(".jar") && !lower.endsWith(".jar.sha256")) {
    return "Java 17 installer for Windows, macOS, or Linux packaging workflows.";
  }
  if (lower.endsWith("-full.zip")) {
    return "Portable archive with the framework and the reviewed first-party plugin bundle.";
  }
  if (lower.endsWith("-thin.zip") || lower.endsWith("-lite.zip")) {
    return "Portable framework archive without the bundled first-party plugins.";
  }
  if (lower.endsWith("-thin.exe")) {
    return "Thin Windows installer. Framework only; install plugins from the Plugin Market.";
  }
  if (lower.endsWith("-full.exe")) {
    return "Full Windows installer with the framework and all first-party plugins.";
  }
  if (lower.endsWith(".sha256")) {
    return "Checksum sidecar for verifying the matching installer or archive.";
  }
  return "Verified Turboism release artifact.";
}

export function artifactKind(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith(".sha256")) {
    return "Checksum";
  }
  if (lower.endsWith(".exe")) {
    return "Windows";
  }
  if (lower.endsWith(".jar")) {
    return "Java 17+";
  }
  if (lower.endsWith("-full.zip")) {
    return "Full archive";
  }
  if (lower.endsWith("-thin.zip") || lower.endsWith("-lite.zip")) {
    return "Thin archive";
  }
  return "Artifact";
}

function parseReleaseProvenance(value: unknown): ReleaseProvenance {
  const record = strictRecord(value, "release provenance", EXACT_PROVENANCE_FIELDS);
  if (!Number.isSafeInteger(record.runAttempt) || (record.runAttempt as number) < 1) {
    throw new Error("release provenance.runAttempt must be a positive safe integer.");
  }

  const repository = requireString(record.repository, "release provenance.repository");
  const workflow = requireString(record.workflow, "release provenance.workflow");
  const runId = requireString(record.runId, "release provenance.runId", /^[1-9][0-9]{0,19}$/);
  if (repository !== SOURCE_REPOSITORY || workflow !== SOURCE_WORKFLOW) {
    throw new Error("Release provenance does not match the canonical release workflow.");
  }

  return {
    repository,
    workflow,
    runId,
    runAttempt: record.runAttempt as number,
  };
}

function validateCanonicalArtifactSet(assets: readonly ReleaseArtifact[], version: string): void {
  const expectedNames = [
    `TurboismInstaller-${version}.exe`,
    `TurboismInstaller-${version}.exe.sha256`,
    `TurboismInstaller-${version}.jar`,
    `TurboismInstaller-${version}.jar.sha256`,
    `turboism-${version}-full.zip`,
    `turboism-${version}-full.zip.sha256`,
    `turboism-${version}-lite.zip`,
    `turboism-${version}-lite.zip.sha256`,
  ];
  const actualNames = new Set(assets.map((asset) => asset.name));
  if (expectedNames.some((name) => !actualNames.has(name))) {
    throw new Error("The release manifest does not contain the canonical artifact set.");
  }
}

function parseReleaseArtifact(
  value: unknown,
  index: number,
  expectedPrefix: string,
): ReleaseArtifact {
  const label = `release artifact[${index}]`;
  const record = strictRecord(value, label, EXACT_ARTIFACT_FIELDS);
  const name = requireString(record.name, `${label}.name`, ARTIFACT_NAME_PATTERN);
  const key = requireString(record.key, `${label}.key`);
  if (key !== `${expectedPrefix}${name}` || name === "release.json") {
    throw new Error(`${label}.key is not the canonical immutable asset key.`);
  }

  const url = requireUpdatesUrl(record.url, `${label}.url`);
  if (url.pathname !== `/${key}` || url.search !== "") {
    throw new Error(`${label}.url does not match its object key.`);
  }

  const mediaType = requireString(record.mediaType, `${label}.mediaType`);
  if (!/^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+(?:; ?charset=[A-Za-z0-9._-]+)?$/i.test(mediaType)) {
    throw new Error(`${label}.mediaType is invalid.`);
  }
  if (!Number.isSafeInteger(record.size) || (record.size as number) <= 0) {
    throw new Error(`${label}.size must be a positive safe integer.`);
  }

  return {
    name,
    key,
    url: url.href,
    mediaType,
    size: record.size as number,
    sha256: requireString(record.sha256, `${label}.sha256`, SHA256_PATTERN),
  };
}

function releaseManifestUrl(channel: StableChannelManifest): URL {
  const url = requireUpdatesUrl(channel.releaseManifest, "stable channel.releaseManifest");
  const expectedPath = `/turboism/releases/${channel.version}/release.json`;
  if (url.pathname !== expectedPath || url.search !== "") {
    throw new Error(
      "The stable channel does not reference the canonical immutable release manifest.",
    );
  }
  return url;
}

async function loadDownloadCounts(
  artifacts: readonly ReleaseArtifact[],
): Promise<{ counts: Readonly<Record<string, number>>; asOf: string | null }> {
  try {
    const url = new URL(DOWNLOAD_COUNTS_URL);
    for (const artifact of artifacts) {
      url.searchParams.append("key", artifact.key);
    }
    const value = await fetchJson(url.href, {
      revalidate: RELEASE_REVALIDATE_SECONDS,
      tag: "turboism-download-counts",
    });
    const parsed = parseDownloadCounts(
      value,
      artifacts.map((artifact) => artifact.key),
    );
    return {
      counts: Object.fromEntries(parsed.counts.map(({ key, count }) => [key, count])),
      asOf: parsed.asOf,
    };
  } catch (error) {
    console.error("Turboism download counts are unavailable.", error);
    return { counts: {}, asOf: null };
  }
}

async function fetchJson(url: string, options: FetchJsonOptions): Promise<unknown> {
  return (await fetchJsonDocument(url, options)).value;
}

async function fetchJsonDocument(
  url: string,
  options: FetchJsonOptions,
): Promise<{ value: unknown; bytes: Uint8Array }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetchWithSignal(url, controller.signal, {
      headers: { Accept: "application/json" },
      next: { revalidate: options.revalidate, tags: [options.tag] },
      redirect: "error",
    });

    if (!response.ok) {
      throw new Error(`Metadata request failed with HTTP ${response.status}.`);
    }
    const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
    if (!contentType.startsWith("application/json")) {
      throw new Error("Metadata response is not JSON.");
    }

    const declaredLength = response.headers.get("content-length");
    if (declaredLength !== null) {
      const parsedLength = Number(declaredLength);
      if (
        !Number.isSafeInteger(parsedLength) ||
        parsedLength < 0 ||
        parsedLength > MAX_JSON_BYTES
      ) {
        throw new Error("Metadata response exceeds its size limit.");
      }
    }

    const bytes = await readBoundedBody(response, MAX_JSON_BYTES);
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch (error) {
      throw new Error("Metadata response is not valid UTF-8.", { cause: error });
    }

    try {
      return { value: JSON.parse(text) as unknown, bytes };
    } catch (error) {
      throw new Error("Metadata response is not valid JSON.", { cause: error });
    }
  } finally {
    clearTimeout(timeout);
  }
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const exact = new Uint8Array(bytes.byteLength);
  exact.set(bytes);
  const digest = await crypto.subtle.digest("SHA-256", exact.buffer);
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join(
    "",
  );
}

async function fetchWithSignal(
  input: string,
  signal: AbortSignal,
  init: RequestInit & { next?: { revalidate: number; tags: string[] } },
): Promise<Response> {
  return fetch(input, { ...init, signal });
}

async function readBoundedBody(response: Response, maximumBytes: number): Promise<Uint8Array> {
  if (response.body === null) {
    return new Uint8Array();
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  let completed = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        completed = true;
        break;
      }
      length += value.byteLength;
      if (length > maximumBytes) {
        throw new Error("Metadata response exceeds its size limit.");
      }
      chunks.push(value);
    }
  } finally {
    if (!completed) {
      try {
        await reader.cancel();
      } catch {
        // The body may already be aborted.
      }
    }
    reader.releaseLock();
  }

  const body = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

function strictRecord<const Fields extends readonly string[]>(
  value: unknown,
  label: string,
  fields: Fields,
): Record<Fields[number], unknown> {
  if (!isPlainRecord(value)) {
    throw new Error(`${label} must be a JSON object.`);
  }

  const keys = Object.keys(value);
  const allowed = new Set<string>(fields);
  if (keys.length !== fields.length || keys.some((key) => !allowed.has(key))) {
    throw new Error(`${label} has missing or unknown fields.`);
  }
  return value as Record<Fields[number], unknown>;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
  );
}

function requireString(value: unknown, label: string, pattern?: RegExp): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 2_048) {
    throw new Error(`${label} must be a non-empty bounded string.`);
  }
  if (pattern !== undefined && !pattern.test(value)) {
    throw new Error(`${label} has an invalid format.`);
  }
  return value;
}

function requireTimestamp(value: unknown, label: string): string {
  const timestamp = requireString(value, label);
  const parsed = new Date(timestamp);
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(timestamp) ||
    !Number.isFinite(parsed.getTime()) ||
    parsed.toISOString() !== timestamp
  ) {
    throw new Error(`${label} must be an exact UTC timestamp.`);
  }
  return timestamp;
}

function requireHttpsUrl(value: unknown, label: string, hostname?: string): string {
  const raw = requireString(value, label);
  let url: URL;
  try {
    url = new URL(raw);
  } catch (error) {
    throw new Error(`${label} must be an absolute URL.`, { cause: error });
  }
  if (url.protocol !== "https:" || url.username !== "" || url.password !== "" || url.hash !== "") {
    throw new Error(`${label} must be a safe HTTPS URL.`);
  }
  if (hostname !== undefined && url.hostname !== hostname) {
    throw new Error(`${label} must use ${hostname}.`);
  }
  return url.href;
}

function requireUpdatesUrl(value: unknown, label: string): URL {
  const href = requireHttpsUrl(value, label, "updates.turboism.dev");
  const url = new URL(href);
  if (url.origin !== UPDATES_ORIGIN || url.port !== "") {
    throw new Error(`${label} must use the canonical updates origin.`);
  }
  return url;
}

function requireExact(value: unknown, expected: unknown, label: string): void {
  if (value !== expected) {
    throw new Error(`${label} must be ${String(expected)}.`);
  }
}
