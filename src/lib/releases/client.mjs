import { optionalReleaseNotes } from "./release-details.mjs";
/** Read-only client for the independent release API; legacy Updates is never queried. */
export const API_ORIGIN = "https://api.turboism.dev";
const REPO = "https://github.com/turboism/Turboism";
function require(ok) {
  if (!ok) throw new Error("Invalid release API document");
}
function object(value) {
  require(value && typeof value === "object" && !Array.isArray(value));
  return value;
}
function date(value) {
  require(typeof value === "string" && Number.isFinite(Date.parse(value)));
  return value;
}
export function validateCompatibility(value) {
  try {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    if (value.schemaVersion !== undefined && value.schemaVersion !== 1) return null;
    const ce = value.cubismEditor;
    if (!ce || typeof ce !== "object" || Array.isArray(ce)) return null;
    const ver = /^5\.\d+\.\d{2}$/;
    const cmp = (a, b) => {
      const pa = a.split(".").map(Number),
        pb = b.split(".").map(Number);
      return pa[0] - pb[0] || pa[1] - pb[1] || pa[2] - pb[2];
    };
    if (!Array.isArray(ce.versions) || ce.versions.length < 1 || ce.versions.length > 128)
      return null;
    if (
      !ce.versions.every(
        (v, i) =>
          typeof v === "string" && ver.test(v) && (i === 0 || cmp(ce.versions[i - 1], v) < 0),
      )
    )
      return null;
    if (!Array.isArray(ce.ranges) || ce.ranges.length < 1 || ce.ranges.length > ce.versions.length)
      return null;
    const vset = new Set(ce.versions),
      ranges = [];
    for (const item of ce.ranges) {
      if (!item || typeof item !== "object" || Array.isArray(item)) return null;
      if (
        typeof item.from !== "string" ||
        typeof item.to !== "string" ||
        !vset.has(item.from) ||
        !vset.has(item.to) ||
        cmp(item.from, item.to) > 0
      )
        return null;
      ranges.push({ from: item.from, to: item.to });
    }
    if (
      !Array.isArray(value.platforms) ||
      value.platforms.length < 1 ||
      value.platforms.length > 16
    )
      return null;
    if (
      !value.platforms.every(
        (p) => typeof p === "string" && p.length <= 32 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p),
      ) ||
      new Set(value.platforms).size !== value.platforms.length
    )
      return null;
    if (typeof value.matrixUrl !== "string" || value.matrixUrl.length > 512) return null;
    const url = new URL(value.matrixUrl);
    if (
      url.origin !== "https://turboism.dev" ||
      url.username !== "" ||
      url.password !== "" ||
      url.search !== "" ||
      url.hash !== ""
    )
      return null;
    return {
      cubismEditor: { versions: [...ce.versions], ranges },
      platforms: [...value.platforms],
      matrixUrl: url.href,
    };
  } catch {
    return null;
  }
}
/** Codes: SYNC_UNAVAILABLE (API says so), BLOCKED (browser challenge), TIMEOUT, NETWORK, HTTP_ERROR, INVALID_RESPONSE, ABORTED. */
export function unavailable(channel, code = "SYNC_UNAVAILABLE") {
  return {
    schemaVersion: 1,
    channel,
    metadataUrl: `${API_ORIGIN}/v1/releases/${channel}.json`,
    status: "unavailable",
    release: null,
    error: { code, retryAfterSeconds: 60 },
  };
}
export function validateUpdateDocument(value, channel) {
  require(["stable", "beta", "nightly"].includes(channel));
  const d = object(value);
  require(d.schemaVersion === 1 && d.channel === channel);
  if (d.status === "unavailable") return unavailable(channel);
  const common = {
    schemaVersion: 1,
    channel,
    metadataUrl: `${API_ORIGIN}/v1/releases/${channel}.json`,
    updatedAt: date(d.updatedAt),
  };
  if (d.status === "not_published") {
    require(d.release === null);
    return { ...common, status: "not_published", release: null };
  }
  require(d.status === "ready");
  const r = object(d.release);
  const match =
    typeof r.version === "string" &&
    r.version.length <= 96 &&
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/.exec(
      r.version,
    );
  require(match && !(match[4] ?? "").split(".").some((x) => /^0\d+$/.test(x)));
  const declared = !match[4]
    ? "stable"
    : match[4].split(".").includes("nightly")
      ? "nightly"
      : "beta";
  require(declared === channel);
  require(
    r.channel === channel && r.tag === "v" + r.version && /^[a-f0-9]{40}$/.test(r.sourceRevision),
  );
  require(r.buildNumber === null || (Number.isSafeInteger(r.buildNumber) && r.buildNumber > 0));
  require(
    r.githubReleaseUrl === `${REPO}/releases/tag/${r.tag}` && r.changelogUrl === r.githubReleaseUrl,
  );
  const names = [`TurboismInstaller-${r.version}.exe`, `turboism-${r.version}.zip`];
  const kinds = ["windows-installer", "full"];
  const variants = [null, null];
  const platforms = ["windows", null];
  const root = `${REPO}/releases/download/${r.tag}/`;
  function artifact(value, name) {
    const a = object(value);
    require(
      a.name === name &&
        Number.isSafeInteger(a.size) &&
        a.size > 0 &&
        a.size <= 2 ** 31 &&
        /^[a-f0-9]{64}$/.test(a.sha256),
    );
    const key = `files/${a.sha256}/${name}`;
    require(a.key === key && (a.url === root + name || a.url === `${API_ORIGIN}/${key}`));
    return {
      name,
      key,
      url: a.url,
      sha256: a.sha256,
      size: a.size,
      mediaType: name.endsWith(".zip") ? "application/zip" : "application/octet-stream",
    };
  }
  require(Array.isArray(r.assets) && r.assets.length === 2);
  const assets = names.map((name, i) => {
    const a = r.assets.find((x) => x?.name === name),
      base = artifact(a, name);
    require(a.kind === kinds[i]);
    require(a.variant === undefined || a.variant === null);
    require(a.platform === undefined || a.platform === platforms[i]);
    require(a.architecture === undefined || a.architecture === null);
    require(Array.isArray(a.sources) && a.sources.length >= 1 && a.sources.length <= 2);
    const ids = new Set();
    const sources = a.sources.map((source) => {
      require(source && ["official", "github"].includes(source.id) && !ids.has(source.id));
      ids.add(source.id);
      const url = source.id === "github" ? root + name : `${API_ORIGIN}/${base.key}`;
      require(source.url === url);
      return { id: source.id, url };
    });
    require(ids.has("github"));
    return {
      ...base,
      kind: a.kind,
      variant: variants[i],
      platform: platforms[i],
      architecture: null,
      sources,
      checksum: artifact(a.checksum, name + ".sha256"),
    };
  });
  require(typeof r.notes === "string" && r.notes.length <= 24000);
  return {
    ...common,
    status: "ready",
    release: {
      version: r.version,
      tag: r.tag,
      channel,
      buildNumber: r.buildNumber,
      sourceRevision: r.sourceRevision,
      publishedAt: date(r.publishedAt),
      githubReleaseUrl: r.githubReleaseUrl,
      changelogUrl: r.changelogUrl,
      notes: r.notes,
      ...optionalReleaseNotes(r),
      compatibility: validateCompatibility(r.compatibility),
      assets,
    },
  };
}
const ATTEMPT_TIMEOUT_MS = 10000,
  RETRY_DELAY_MS = 300,
  MAX_ATTEMPTS = 2,
  MAX_DOCUMENT_BYTES = 128 * 1024;
class ReleaseFetchError extends Error {
  constructor(code, detail, retryable = false) {
    super(detail);
    this.code = code;
    this.retryable = retryable;
  }
}
function failureFrom(error) {
  if (error instanceof ReleaseFetchError) return error;
  if (error?.name === "TimeoutError")
    return new ReleaseFetchError("TIMEOUT", "request timed out", true);
  if (error?.name === "AbortError")
    return new ReleaseFetchError("ABORTED", "request aborted by caller");
  return new ReleaseFetchError("NETWORK", String(error?.message ?? error), true);
}
async function fetchUpdateDocument(channel, fetcher, signal) {
  const timeout = AbortSignal.timeout(ATTEMPT_TIMEOUT_MS);
  let response;
  try {
    response = await fetcher(`${API_ORIGIN}/v1/releases/${channel}.json`, {
      headers: { Accept: "application/json" },
      redirect: "error",
      cache: "no-store",
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (error) {
    throw failureFrom(error);
  }
  const type = response.headers.get("content-type") ?? "";
  if (
    response.headers.has("cf-mitigated") ||
    ([403, 503].includes(response.status) && type.includes("text/html"))
  )
    throw new ReleaseFetchError("BLOCKED", `HTTP ${response.status} browser challenge`);
  if (!response.ok)
    throw new ReleaseFetchError(
      "HTTP_ERROR",
      `HTTP ${response.status}`,
      response.status >= 500 || response.status === 429,
    );
  if (!type.includes("application/json") || !response.body)
    throw new ReleaseFetchError("INVALID_RESPONSE", `unexpected content-type "${type}"`);
  let bytes;
  try {
    const reader = response.body.getReader();
    let size = 0;
    const chunks = [];
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > MAX_DOCUMENT_BYTES) {
          await reader.cancel();
          throw new ReleaseFetchError("INVALID_RESPONSE", "oversized update document");
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
  } catch (error) {
    throw failureFrom(error);
  }
  try {
    const document = validateUpdateDocument(
      JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)),
      channel,
    );
    if (document.status === "unavailable")
      console.warn(`[releases] ${channel} API reports status "unavailable"`);
    return document;
  } catch (error) {
    throw new ReleaseFetchError(
      "INVALID_RESPONSE",
      `${error?.message ?? error} @ ${error?.stack?.split("\n")[2]?.trim() ?? "unknown"}`,
    );
  }
}
/** Never throws: any failure becomes an `unavailable` document carrying a specific error code, and is logged. */
export async function loadUpdateDocument(channel, fetcher = fetch, signal) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetchUpdateDocument(channel, fetcher, signal);
    } catch (error) {
      const failure = failureFrom(error),
        retry = failure.retryable && attempt < MAX_ATTEMPTS && !signal?.aborted;
      console.warn(
        `[releases] ${channel} ${failure.code} (attempt ${attempt}/${MAX_ATTEMPTS})${retry ? ", retrying" : ""}: ${failure.message}`,
      );
      if (!retry) return unavailable(channel, failure.code);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
}
export function formatArtifactSize(bytes) {
  return bytes < 1000000 ? `${Math.round(bytes / 1000)} kB` : `${(bytes / 1000000).toFixed(1)} MB`;
}
