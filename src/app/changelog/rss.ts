import { changelogCopy } from "@/components/changelog-copy";
import type { ChangelogFilter } from "@/components/changelog-constants";
import { toHtmlLang, type Language } from "@/lib/i18n";
import type { HistoricalRelease, ReleaseHistoryResult } from "@/lib/releases/history.mjs";
import { selectReleaseCompatibility, selectReleaseNotes } from "@/lib/releases/release-details.mjs";
import { CHANGELOG_RSS_PATH, SITE_NAME, SITE_URL } from "@/lib/seo";
import { parseChangelogLocale, parseChannelFilter } from "./batch";

export const RSS_CONTENT_TYPE = "application/rss+xml; charset=utf-8";
export const RSS_CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=600";
export const DEFAULT_RSS_MAX_ITEMS = 30;
export const MAX_RSS_SNAPSHOT_CACHE_ENTRIES = 24;

const XML_ESCAPE_RE = /[&<>"'\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFE\uFFFF]/g;

const XML_ENTITY_MAP: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

/**
 * Strips illegal XML 1.0 control characters and escapes reserved XML entities in a single pass.
 */
export function escapeXml(value: string): string {
  return value.replace(XML_ESCAPE_RE, (char) => XML_ENTITY_MAP[char] ?? "");
}

function normalizeRssMaxItems(limit: unknown): number {
  if (limit === undefined || limit === null) {
    return DEFAULT_RSS_MAX_ITEMS;
  }
  const numeric = typeof limit === "number" ? limit : Number(limit);
  if (!Number.isFinite(numeric)) {
    return DEFAULT_RSS_MAX_ITEMS;
  }
  const truncated = Math.trunc(numeric);
  return truncated < 1 ? 1 : truncated;
}

function formatRssDate(isoDate?: string | null): string {
  const timestamp = isoDate ? Date.parse(isoDate) : Number.NaN;
  const date = Number.isFinite(timestamp) ? new Date(timestamp) : new Date();
  return date.toUTCString();
}

function buildFeedSelfUrl(channel: string, lang: Language): string {
  const params = new URLSearchParams();
  if (channel !== "all") {
    params.set("channel", channel);
  }
  if (lang !== "en") {
    params.set("lang", lang);
  }
  const query = params.toString();
  return query ? `${SITE_URL}${CHANGELOG_RSS_PATH}?${query}` : `${SITE_URL}${CHANGELOG_RSS_PATH}`;
}

function buildItemDescription(entry: HistoricalRelease, lang: Language): string {
  const copy = changelogCopy[lang];
  const compatibility = selectReleaseCompatibility(entry, lang).summary;
  const notes = selectReleaseNotes(entry, lang).text.trim();
  const parts: string[] = [];
  if (compatibility) {
    parts.push(compatibility);
  }
  if (notes) {
    parts.push(notes);
  } else {
    parts.push(copy.notesEmpty);
  }
  return parts.join("\n\n");
}

function computeRssEtag(xml: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < xml.length; i += 1) {
    const code = xml.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + ((i & 0xff) << 8);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  h1 ^= h1 >>> 16;
  h2 ^= h2 >>> 16;
  const hex1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const hex2 = (h2 >>> 0).toString(16).padStart(8, "0");
  return `"${hex1}${hex2}-${xml.length.toString(16)}"`;
}

function stripWeakPrefix(etag: string): string {
  return etag.startsWith("W/") ? etag.slice(2) : etag;
}

/**
 * Evaluates an HTTP If-None-Match header against an ETag using RFC 9110 weak comparison.
 */
export function matchesIfNoneMatch(ifNoneMatchHeader: string | null, etag: string): boolean {
  if (!ifNoneMatchHeader) {
    return false;
  }
  const trimmed = ifNoneMatchHeader.trim();
  if (!trimmed) {
    return false;
  }
  if (trimmed === "*") {
    return true;
  }
  const normalizedTarget = stripWeakPrefix(etag.trim());
  for (const rawCandidate of trimmed.split(",")) {
    const candidate = rawCandidate.trim();
    if (!candidate) {
      continue;
    }
    if (candidate === "*" || stripWeakPrefix(candidate) === normalizedTarget) {
      return true;
    }
  }
  return false;
}

export interface BuildChangelogRssOptions {
  channel?: unknown;
  lang?: unknown;
  limit?: number;
}

export interface CachedChangelogRssPayload {
  readonly xml: string;
  readonly etag: string;
}

// Plain-data-only bounded LRU cache (safe across Cloudflare Workers isolate requests).
const rssSnapshotCache = new Map<string, CachedChangelogRssPayload>();

function buildRssSnapshotKey(
  fetchedAt: string,
  channel: ChangelogFilter,
  lang: Language,
  maxItems: number,
  releases: readonly HistoricalRelease[],
): string {
  const first = releases[0];
  const last = releases[releases.length - 1];
  const firstSig = first
    ? `${first.tag}\u0001${first.name}\u0001${first.buildNumber ?? ""}\u0001${first.publishedAt}`
    : "";
  const lastSig = last
    ? `${last.tag}\u0001${last.name}\u0001${last.buildNumber ?? ""}\u0001${last.publishedAt}`
    : "";
  return `${fetchedAt}\0${channel}\0${lang}\0${maxItems}\0${releases.length}\0${firstSig}\0${lastSig}`;
}

function serializeChangelogRssXml(
  history: ReleaseHistoryResult,
  channel: ChangelogFilter,
  lang: Language,
  maxItems: number,
): string {
  const copy = changelogCopy[lang];

  const matchedReleases =
    history.status === "ready" && Array.isArray(history.releases)
      ? channel === "all"
        ? history.releases
        : history.releases.filter((item) => item.channel === channel)
      : [];
  const releases = matchedReleases.slice(0, maxItems);

  const feedTitle = channel === "all" ? copy.title : `${copy.title} (${copy[channel]})`;
  const feedLink =
    channel === "all" ? `${SITE_URL}/changelog` : `${SITE_URL}/changelog?channel=${channel}`;
  const selfUrl = buildFeedSelfUrl(channel, lang);
  const lastBuildDate = formatRssDate(releases[0]?.publishedAt ?? history.fetchedAt);

  const itemsXml = releases
    .map((entry) => {
      const itemTitle = `${SITE_NAME} v${entry.version}`;
      const itemParams = new URLSearchParams({
        channel: entry.channel,
        q: entry.tag,
      });
      const itemLink = `${SITE_URL}/changelog?${itemParams.toString()}#${encodeURIComponent(entry.tag)}`;
      const guid = `turboism-release-${entry.tag}`;
      const pubDate = formatRssDate(entry.publishedAt);
      const description = buildItemDescription(entry, lang);

      return [
        "    <item>",
        `      <title>${escapeXml(itemTitle)}</title>`,
        `      <link>${escapeXml(itemLink)}</link>`,
        `      <guid isPermaLink="false">${escapeXml(guid)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <category>${escapeXml(entry.channel)}</category>`,
        `      <description>${escapeXml(description)}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const channelLines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(feedTitle)}</title>`,
    `    <link>${escapeXml(feedLink)}</link>`,
    `    <description>${escapeXml(copy.intro)}</description>`,
    `    <language>${escapeXml(toHtmlLang(lang))}</language>`,
    `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(selfUrl)}" rel="self" type="application/rss+xml" />`,
  ];

  if (itemsXml) {
    channelLines.push(itemsXml);
  }

  channelLines.push("  </channel>", "</rss>");
  return `${channelLines.join("\n")}\n`;
}

/**
 * Returns a cached RSS 2.0 XML document and deterministic ETag for a ready release-history snapshot.
 */
export function getChangelogRssPayload(
  history: ReleaseHistoryResult,
  options: BuildChangelogRssOptions = {},
): CachedChangelogRssPayload {
  const channel = parseChannelFilter(options.channel);
  const lang = parseChangelogLocale(options.lang, "en");
  const maxItems = normalizeRssMaxItems(options.limit);

  const isReady = history.status === "ready" && Array.isArray(history.releases);
  const fetchedAt =
    isReady && typeof history.fetchedAt === "string" ? history.fetchedAt.trim() : "";
  const snapshotKey =
    isReady && fetchedAt
      ? buildRssSnapshotKey(fetchedAt, channel, lang, maxItems, history.releases)
      : null;

  if (snapshotKey !== null) {
    const cached = rssSnapshotCache.get(snapshotKey);
    if (cached) {
      // Refresh LRU recency
      rssSnapshotCache.delete(snapshotKey);
      rssSnapshotCache.set(snapshotKey, cached);
      return cached;
    }
  }

  const xml = serializeChangelogRssXml(history, channel, lang, maxItems);
  const payload: CachedChangelogRssPayload = {
    xml,
    etag: computeRssEtag(xml),
  };

  if (snapshotKey !== null) {
    if (rssSnapshotCache.has(snapshotKey)) {
      rssSnapshotCache.delete(snapshotKey);
    } else if (rssSnapshotCache.size >= MAX_RSS_SNAPSHOT_CACHE_ENTRIES) {
      const oldestKey = rssSnapshotCache.keys().next().value;
      if (oldestKey !== undefined) {
        rssSnapshotCache.delete(oldestKey);
      }
    }
    rssSnapshotCache.set(snapshotKey, payload);
  }

  return payload;
}

/**
 * Serializes a ready ReleaseHistoryResult into a standards-compliant RSS 2.0 XML document.
 */
export function buildChangelogRssXml(
  history: ReleaseHistoryResult,
  options: BuildChangelogRssOptions = {},
): string {
  return getChangelogRssPayload(history, options).xml;
}

/**
 * Builds an HTTP Response for `/changelog/rss.xml` with ETag, Cache-Control, and 304 support.
 */
export function createChangelogRssResponse(
  request: Request,
  history: ReleaseHistoryResult,
): Response {
  if (history.status !== "ready") {
    return new Response("Release history is temporarily unavailable.", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  const { searchParams } = new URL(request.url);
  const { xml, etag } = getChangelogRssPayload(history, {
    channel: searchParams.get("channel"),
    lang: searchParams.get("lang"),
  });

  if (matchesIfNoneMatch(request.headers.get("if-none-match"), etag)) {
    return new Response(null, {
      status: 304,
      headers: {
        "Cache-Control": RSS_CACHE_CONTROL,
        ETag: etag,
      },
    });
  }

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": RSS_CONTENT_TYPE,
      "Cache-Control": RSS_CACHE_CONTROL,
      ETag: etag,
    },
  });
}
