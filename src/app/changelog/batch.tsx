import type { ReactNode } from "react";
import { isLanguage, type Language } from "@/lib/i18n";
import {
  compactReleaseHistoryForLocale,
  stripReleaseHistoryNotes,
  type HistoricalRelease,
  type ReleaseHistoryResult,
  type ReleaseHistoryStatus,
} from "@/lib/releases/history.mjs";
import { selectReleaseCompatibility, selectReleaseNotes } from "@/lib/releases/release-details.mjs";
import { CHANGELOG_PAGE_SIZE } from "@/components/changelog-copy";
import {
  CHANGELOG_QUERY_MAX_LENGTH,
  normalizeChangelogQuery,
} from "@/components/changelog-constants";
import type { ChangelogFilter, PreRenderedReleaseNotes } from "@/components/changelog-page";
import { ReleaseNotes } from "@/components/release-notes";

export { CHANGELOG_QUERY_MAX_LENGTH, normalizeChangelogQuery };

export interface ChangelogBatchRequest {
  channel?: unknown;
  query?: unknown;
  offset?: unknown;
  limit?: unknown;
  locale?: unknown;
}

export interface SlicedChangelogHistory {
  status: ReleaseHistoryStatus;
  fetchedAt: string;
  slicedHistory: ReleaseHistoryResult;
  totalCount: number;
  hasMore: boolean;
}

export interface ChangelogBatchResult {
  status: ReleaseHistoryStatus;
  fetchedAt: string;
  entries: HistoricalRelease[];
  renderedNotesByTag: Record<string, PreRenderedReleaseNotes>;
  totalCount: number;
  hasMore: boolean;
}

export type ReleaseNotesRenderer = (props: {
  text: string;
  language: string;
  className?: string;
}) => ReactNode;

export function parseChannelFilter(value?: unknown): ChangelogFilter {
  if (value === "stable" || value === "beta" || value === "nightly") {
    return value;
  }
  return "all";
}

export function parseChangelogLocale(value?: unknown, fallback: Language = "en"): Language {
  if (typeof value === "string" && isLanguage(value)) {
    return value;
  }
  return fallback;
}

export function clampChangelogOffset(value?: unknown): number {
  if (typeof value !== "number" && typeof value !== "string") {
    return 0;
  }
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return 0;
  }
  return Math.max(0, Math.trunc(numeric));
}

export function clampChangelogLimit(value?: unknown): number {
  if (value === undefined || value === null) {
    return CHANGELOG_PAGE_SIZE;
  }
  if (typeof value !== "number" && typeof value !== "string") {
    return CHANGELOG_PAGE_SIZE;
  }
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return CHANGELOG_PAGE_SIZE;
  }
  const truncated = Math.trunc(numeric);
  if (truncated < 1) {
    return 1;
  }
  return Math.min(CHANGELOG_PAGE_SIZE, truncated);
}

interface IndexedChangelogEntry {
  readonly metadataLower: string;
  readonly notesLower: string;
}

const MAX_SNAPSHOT_SEARCH_INDEX_ENTRIES = 8;

const referenceSearchIndexCache = new WeakMap<
  readonly HistoricalRelease[],
  Map<Language, readonly IndexedChangelogEntry[]>
>();

const snapshotSearchIndexCache = new Map<string, readonly IndexedChangelogEntry[]>();

function buildIndexedChangelogEntry(
  entry: HistoricalRelease,
  locale: Language,
): IndexedChangelogEntry {
  const localizedCompatibility = selectReleaseCompatibility(entry, locale).summary ?? "";
  const englishCompatibility =
    locale === "en" ? "" : (selectReleaseCompatibility(entry, "en").summary ?? "");

  const metadataParts: string[] = [];
  if (entry.version) metadataParts.push(entry.version);
  if (entry.tag) metadataParts.push(entry.tag);
  if (entry.name) metadataParts.push(entry.name);
  if (entry.buildNumber !== null) metadataParts.push(String(entry.buildNumber));
  if (localizedCompatibility) metadataParts.push(localizedCompatibility);
  if (englishCompatibility && englishCompatibility !== localizedCompatibility) {
    metadataParts.push(englishCompatibility);
  }
  const metadataLower = metadataParts.join("\n").toLowerCase();

  const localizedNotes = selectReleaseNotes(entry, locale).text;
  const englishNotes = locale === "en" ? "" : selectReleaseNotes(entry, "en").text;
  let notesLower = "";
  if (localizedNotes && englishNotes && englishNotes !== localizedNotes) {
    notesLower = `${localizedNotes}\n${englishNotes}`.toLowerCase();
  } else if (localizedNotes) {
    notesLower = localizedNotes.toLowerCase();
  } else if (englishNotes) {
    notesLower = englishNotes.toLowerCase();
  }

  return { metadataLower, notesLower };
}

function buildSnapshotSearchIndexKey(
  fetchedAt: string,
  locale: Language,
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
  return `${fetchedAt}\0${locale}\0${releases.length}\0${firstSig}\0${lastSig}`;
}

function getChangelogSearchIndex(
  history: ReleaseHistoryResult,
  locale: Language,
): readonly IndexedChangelogEntry[] {
  const { releases } = history;
  let byLocale = referenceSearchIndexCache.get(releases);
  const referenceHit = byLocale?.get(locale);
  if (referenceHit) {
    return referenceHit;
  }

  const fetchedAt = typeof history.fetchedAt === "string" ? history.fetchedAt.trim() : "";
  const snapshotKey = fetchedAt ? buildSnapshotSearchIndexKey(fetchedAt, locale, releases) : null;
  if (snapshotKey !== null) {
    const snapshotHit = snapshotSearchIndexCache.get(snapshotKey);
    if (snapshotHit && snapshotHit.length === releases.length) {
      // Refresh LRU recency
      snapshotSearchIndexCache.delete(snapshotKey);
      snapshotSearchIndexCache.set(snapshotKey, snapshotHit);
      if (!byLocale) {
        byLocale = new Map<Language, readonly IndexedChangelogEntry[]>();
        referenceSearchIndexCache.set(releases, byLocale);
      }
      byLocale.set(locale, snapshotHit);
      return snapshotHit;
    }
  }

  const built = releases.map((entry) => buildIndexedChangelogEntry(entry, locale));
  if (!byLocale) {
    byLocale = new Map<Language, readonly IndexedChangelogEntry[]>();
    referenceSearchIndexCache.set(releases, byLocale);
  }
  byLocale.set(locale, built);

  if (snapshotKey !== null) {
    if (snapshotSearchIndexCache.has(snapshotKey)) {
      snapshotSearchIndexCache.delete(snapshotKey);
    } else if (snapshotSearchIndexCache.size >= MAX_SNAPSHOT_SEARCH_INDEX_ENTRIES) {
      const oldestKey = snapshotSearchIndexCache.keys().next().value;
      if (oldestKey !== undefined) {
        snapshotSearchIndexCache.delete(oldestKey);
      }
    }
    snapshotSearchIndexCache.set(snapshotKey, built);
  }

  return built;
}

function tokenizeChangelogQuery(query: string): string[] {
  const normalized = normalizeChangelogQuery(query);
  if (!normalized) {
    return [];
  }
  return normalized.toLowerCase().split(/\s+/).filter(Boolean);
}

function matchesChangelogQuery(indexed: IndexedChangelogEntry, tokens: readonly string[]): boolean {
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (!indexed.metadataLower.includes(token) && !indexed.notesLower.includes(token)) {
      return false;
    }
  }
  return true;
}

export function sliceChangelogHistory(
  history: ReleaseHistoryResult,
  options: Pick<ChangelogBatchRequest, "channel" | "query" | "offset" | "limit" | "locale"> = {},
): SlicedChangelogHistory {
  if (!history || history.status !== "ready" || !Array.isArray(history.releases)) {
    return {
      status: "unavailable",
      fetchedAt: history?.fetchedAt ?? "",
      slicedHistory: history,
      totalCount: 0,
      hasMore: false,
    };
  }

  const channel = parseChannelFilter(options.channel);
  const locale = parseChangelogLocale(options.locale);
  const tokens = tokenizeChangelogQuery(normalizeChangelogQuery(options.query));
  const offset = clampChangelogOffset(options.offset);
  const limit = clampChangelogLimit(options.limit);

  let filtered: HistoricalRelease[];
  if (tokens.length === 0 || history.releases.length === 0) {
    filtered =
      channel === "all"
        ? history.releases
        : history.releases.filter((item) => item.channel === channel);
  } else {
    const searchIndex = getChangelogSearchIndex(history, locale);
    filtered = [];
    for (let i = 0; i < history.releases.length; i += 1) {
      const item = history.releases[i];
      if (channel !== "all" && item.channel !== channel) {
        continue;
      }
      if (matchesChangelogQuery(searchIndex[i], tokens)) {
        filtered.push(item);
      }
    }
  }
  const totalCount = filtered.length;
  const pageReleases = filtered.slice(offset, offset + limit);
  const hasMore = offset + pageReleases.length < totalCount;

  return {
    status: "ready",
    fetchedAt: history.fetchedAt,
    slicedHistory: {
      ...history,
      releases: pageReleases,
    },
    totalCount,
    hasMore,
  };
}

function defaultRenderReleaseNotes({
  text,
  language,
  className,
}: {
  text: string;
  language: string;
  className?: string;
}): ReactNode {
  return <ReleaseNotes text={text} language={language} className={className} />;
}

export function renderChangelogBatch(
  history: ReleaseHistoryResult,
  options: ChangelogBatchRequest & {
    markdownClassName?: string;
    renderReleaseNotes?: ReleaseNotesRenderer;
  } = {},
): ChangelogBatchResult {
  const sliced = sliceChangelogHistory(history, options);
  if (sliced.status !== "ready") {
    return {
      status: "unavailable",
      fetchedAt: sliced.fetchedAt,
      entries: [],
      renderedNotesByTag: {},
      totalCount: 0,
      hasMore: false,
    };
  }

  const locale = parseChangelogLocale(options.locale);
  const renderNotes = options.renderReleaseNotes ?? defaultRenderReleaseNotes;
  const localizedSlice = compactReleaseHistoryForLocale(sliced.slicedHistory, locale);
  const renderedNotesByTag: Record<string, PreRenderedReleaseNotes> = {};

  for (const entry of localizedSlice.releases) {
    const selected = selectReleaseNotes(entry, locale);
    const hasNotes = Boolean(selected.text);
    renderedNotesByTag[entry.tag] = {
      content: hasNotes
        ? renderNotes({
            text: selected.text,
            language: selected.language,
            className: options.markdownClassName,
          })
        : null,
      language: selected.language,
      fallback: selected.fallback,
      hasNotes,
    };
  }

  const strippedSlice = stripReleaseHistoryNotes(localizedSlice);
  return {
    status: "ready",
    fetchedAt: sliced.fetchedAt,
    entries: strippedSlice.releases,
    renderedNotesByTag,
    totalCount: sliced.totalCount,
    hasMore: sliced.hasMore,
  };
}
