import type { ReactNode } from "react";
import { isLanguage, type Language } from "@/lib/i18n";
import {
  compactReleaseHistoryForLocale,
  stripReleaseHistoryNotes,
  type HistoricalRelease,
  type ReleaseHistoryResult,
  type ReleaseHistoryStatus,
} from "@/lib/releases/history.mjs";
import { selectReleaseNotes } from "@/lib/releases/release-details.mjs";
import { CHANGELOG_PAGE_SIZE } from "@/components/changelog-copy";
import type { ChangelogFilter, PreRenderedReleaseNotes } from "@/components/changelog-page";
import { ReleaseNotes } from "@/components/release-notes";

export interface ChangelogBatchRequest {
  channel?: unknown;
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

export function sliceChangelogHistory(
  history: ReleaseHistoryResult,
  options: Pick<ChangelogBatchRequest, "channel" | "offset" | "limit"> = {},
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
  const offset = clampChangelogOffset(options.offset);
  const limit = clampChangelogLimit(options.limit);

  const filtered =
    channel === "all"
      ? history.releases
      : history.releases.filter((item) => item.channel === channel);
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
