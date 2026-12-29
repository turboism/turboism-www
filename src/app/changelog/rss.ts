import { changelogCopy } from "@/components/changelog-copy";
import { toHtmlLang, type Language } from "@/lib/i18n";
import type { HistoricalRelease, ReleaseHistoryResult } from "@/lib/releases/history.mjs";
import { selectReleaseCompatibility, selectReleaseNotes } from "@/lib/releases/release-details.mjs";
import { CHANGELOG_RSS_PATH, SITE_NAME, SITE_URL } from "@/lib/seo";
import { parseChangelogLocale, parseChannelFilter } from "./batch";

export const RSS_CONTENT_TYPE = "application/rss+xml; charset=utf-8";
export const RSS_CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=600";

const ILLEGAL_XML_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFE\uFFFF]/g;

/**
 * Strips illegal XML 1.0 control characters and escapes reserved XML entities.
 */
export function escapeXml(value: string): string {
  return value
    .replace(ILLEGAL_XML_CHARS_RE, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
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

export interface BuildChangelogRssOptions {
  channel?: unknown;
  lang?: unknown;
}

/**
 * Serializes a ready ReleaseHistoryResult into a standards-compliant RSS 2.0 XML document.
 */
export function buildChangelogRssXml(
  history: ReleaseHistoryResult,
  options: BuildChangelogRssOptions = {},
): string {
  const channel = parseChannelFilter(options.channel);
  const lang = parseChangelogLocale(options.lang, "en");
  const copy = changelogCopy[lang];

  const releases =
    history.status === "ready" && Array.isArray(history.releases)
      ? channel === "all"
        ? history.releases
        : history.releases.filter((item) => item.channel === channel)
      : [];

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
