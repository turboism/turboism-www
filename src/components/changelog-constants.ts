import type { Language } from "@/lib/i18n";
import type { ReleaseChannel } from "@/lib/releases/client.mjs";

export type ChangelogFilter = "all" | ReleaseChannel;

export const CHANGELOG_PAGE_SIZE = 15;
export const CHANGELOG_QUERY_MAX_LENGTH = 120;

export function parseChannelFilter(value?: unknown): ChangelogFilter {
  if (value === "stable" || value === "beta" || value === "nightly") {
    return value;
  }
  return "all";
}

export function normalizeChangelogQuery(value?: unknown): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim().replace(/\s+/g, " ").slice(0, CHANGELOG_QUERY_MAX_LENGTH).trim();
}

export function buildRssUrl(channel: ChangelogFilter, lang: Language): string {
  const params = new URLSearchParams();
  if (channel !== "all") {
    params.set("channel", channel);
  }
  if (lang !== "en") {
    params.set("lang", lang);
  }
  const query = params.toString();
  return query ? `/changelog/rss.xml?${query}` : "/changelog/rss.xml";
}
