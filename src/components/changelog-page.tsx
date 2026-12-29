"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, Rss, Search, X } from "lucide-react";
import { m } from "motion/react";
import { loadChangelogBatch } from "@/app/changelog/actions";
import { useLocale } from "@/components/locale-provider";
import { useMotionFeaturesReady } from "@/components/motion/features-ready";
import { ChannelTransition, Reveal } from "@/components/motion/reveal";
import {
  DURATION_BASE_SEC,
  REVEAL_OFFSET_PX,
  SPRING_SNAPPY,
  VIOLET_EASE,
} from "@/components/motion/tokens";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { toHtmlLang, type Language } from "@/lib/i18n";
import { formatArtifactSize } from "@/lib/releases/client.mjs";
import {
  GITHUB_RELEASES_PAGE_URL,
  type HistoricalRelease,
  type ReleaseHistoryResult,
  type ReleaseHistoryStatus,
} from "@/lib/releases/history.mjs";
import {
  selectReleaseCompatibility,
  type ReleaseNotesMeta,
} from "@/lib/releases/release-details.mjs";
import {
  buildRssUrl,
  CHANGELOG_PAGE_SIZE,
  CHANGELOG_QUERY_MAX_LENGTH,
  normalizeChangelogQuery,
  parseChannelFilter,
  type ChangelogFilter,
} from "./changelog-constants";
import type { ChangelogCopy } from "./changelog-copy";
import styles from "./changelog-page.module.css";

export type { ChangelogFilter };
export interface PreRenderedReleaseNotes extends ReleaseNotesMeta {
  content: ReactNode;
}
export { buildRssUrl, CHANGELOG_PAGE_SIZE };

const FILTERS: readonly ChangelogFilter[] = ["all", "stable", "beta", "nightly"];
const SEARCH_DEBOUNCE_MS = 250;
const RSS_COPY_FEEDBACK_MS = 2000;

interface CachedChannelState {
  status: ReleaseHistoryStatus;
  entries: HistoricalRelease[];
  renderedNotesByTag: Record<string, PreRenderedReleaseNotes>;
  totalCount: number;
  hasMore: boolean;
}

interface DisplayedSnapshot {
  channel: ChangelogFilter;
  query: string;
  state: CachedChannelState;
}

interface LoadErrorState {
  kind: "channel" | "more";
  channel: ChangelogFilter;
  query: string;
  locale: Language;
}

function makeCacheKey(locale: Language, channel: ChangelogFilter, query: string): string {
  return `${locale}:${channel}:${normalizeChangelogQuery(query).toLowerCase()}`;
}

function buildChangelogUrl(channel: ChangelogFilter, query: string): string {
  const params = new URLSearchParams();
  if (channel !== "all") {
    params.set("channel", channel);
  }
  const normalized = normalizeChangelogQuery(query);
  if (normalized) {
    params.set("q", normalized);
  }
  const qs = params.toString();
  return qs ? `/changelog?${qs}` : "/changelog";
}

function buildInitialChannelState(
  history: ReleaseHistoryResult,
  notesByTag: Record<string, PreRenderedReleaseNotes>,
  totalCount?: number,
): CachedChannelState {
  const entries = history.status === "ready" ? history.releases : [];
  const resolvedTotalCount =
    history.status === "ready" ? Math.max(entries.length, totalCount ?? entries.length) : 0;
  return {
    status: history.status,
    entries,
    renderedNotesByTag: notesByTag,
    totalCount: resolvedTotalCount,
    hasMore: entries.length < resolvedTotalCount,
  };
}

export function ChangelogPageView({
  locale,
  copy,
  initialHistory,
  renderedNotesByTag = {},
  initialChannel = "all",
  initialQuery = "",
  initialHistoryLocale,
  initialTotalCount,
}: {
  locale: Language;
  copy: ChangelogCopy;
  initialHistory: ReleaseHistoryResult;
  renderedNotesByTag?: Record<string, PreRenderedReleaseNotes>;
  initialChannel?: ChangelogFilter;
  initialQuery?: string;
  initialHistoryLocale?: Language;
  initialTotalCount?: number;
}) {
  const { setLang } = useLocale();
  const lang = locale;
  const router = useRouter();
  const searchInputId = useId();
  const [isPending, startTransition] = useTransition();
  const featuresReady = useMotionFeaturesReady();
  const serverLocale = initialHistoryLocale ?? lang;
  const normalizedInitialQuery = normalizeChangelogQuery(initialQuery);
  const initialCacheKey = makeCacheKey(serverLocale, initialChannel, normalizedInitialQuery);
  const initialChannelState = useMemo(
    () => buildInitialChannelState(initialHistory, renderedNotesByTag, initialTotalCount),
    [initialHistory, renderedNotesByTag, initialTotalCount],
  );

  const [filter, setFilter] = useState<ChangelogFilter>(initialChannel);
  const [searchInput, setSearchInput] = useState<string>(normalizedInitialQuery);
  const [activeQuery, setActiveQuery] = useState<string>(normalizedInitialQuery);
  const [visibleCount, setVisibleCount] = useState<number>(CHANGELOG_PAGE_SIZE);
  const [switchDirection, setSwitchDirection] = useState<"forward" | "backward" | null>(null);
  const [channelCache, setChannelCache] = useState<Record<string, CachedChannelState>>(() => ({
    [initialCacheKey]: initialChannelState,
  }));
  const [syncedServer, setSyncedServer] = useState({
    key: initialCacheKey,
    history: initialHistory,
    channel: initialChannel,
    query: normalizedInitialQuery,
  });
  const [lastReadySnapshot, setLastReadySnapshot] = useState<DisplayedSnapshot | null>(() =>
    initialChannelState.status === "ready"
      ? {
          channel: initialChannel,
          query: normalizedInitialQuery,
          state: initialChannelState,
        }
      : null,
  );
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<LoadErrorState | null>(null);
  const [liveAnnouncementSeq, setLiveAnnouncementSeq] = useState(0);
  const [copiedRssHref, setCopiedRssHref] = useState<string | null>(null);

  if (syncedServer.key !== initialCacheKey || syncedServer.history !== initialHistory) {
    const routeParamsChanged =
      syncedServer.channel !== initialChannel || syncedServer.query !== normalizedInitialQuery;
    setSyncedServer({
      key: initialCacheKey,
      history: initialHistory,
      channel: initialChannel,
      query: normalizedInitialQuery,
    });
    setChannelCache({ [initialCacheKey]: initialChannelState });
    setLoadError(null);
    setLiveAnnouncementSeq(0);
    if (routeParamsChanged) {
      setFilter(initialChannel);
      setSearchInput(normalizedInitialQuery);
      setActiveQuery(normalizedInitialQuery);
      setSwitchDirection(null);
      setVisibleCount(CHANGELOG_PAGE_SIZE);
      setIsLoadingMore(false);
    }
    if (initialChannelState.status === "ready" && routeParamsChanged) {
      setLastReadySnapshot({
        channel: initialChannel,
        query: normalizedInitialQuery,
        state: initialChannelState,
      });
    } else if (initialChannelState.status !== "ready") {
      setLastReadySnapshot(null);
    }
  }

  const pendingFocusIndexRef = useRef<number | null>(null);
  const entryHeadingRefs = useRef<Map<number, HTMLHeadingElement>>(new Map());
  const loadMoreButtonRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const requestIdRef = useRef(0);
  const prevServerRouteRef = useRef({
    channel: initialChannel,
    query: normalizedInitialQuery,
  });
  const copyResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (
      prevServerRouteRef.current.channel !== initialChannel ||
      prevServerRouteRef.current.query !== normalizedInitialQuery
    ) {
      prevServerRouteRef.current = {
        channel: initialChannel,
        query: normalizedInitialQuery,
      };
      requestIdRef.current += 1;
    }
  }, [initialChannel, normalizedInitialQuery]);

  const activeCacheKey = makeCacheKey(serverLocale, filter, activeQuery);
  const currentChannelState =
    channelCache[activeCacheKey] ??
    (activeCacheKey === initialCacheKey ? initialChannelState : null);
  const effectiveStatus: ReleaseHistoryStatus =
    currentChannelState?.status ?? initialHistory.status;
  const isUnavailable = effectiveStatus === "unavailable";
  const isLoadingChannel = !isUnavailable && !currentChannelState && loadError?.kind !== "channel";

  if (
    currentChannelState?.status === "ready" &&
    (lastReadySnapshot?.state !== currentChannelState ||
      lastReadySnapshot.channel !== filter ||
      lastReadySnapshot.query !== activeQuery)
  ) {
    setLastReadySnapshot({
      channel: filter,
      query: activeQuery,
      state: currentChannelState,
    });
  }

  const isShowingStaleResults = isLoadingChannel && lastReadySnapshot !== null;
  const displayedState =
    currentChannelState ?? (isShowingStaleResults ? lastReadySnapshot.state : null);
  const displayedChannel = currentChannelState ? filter : (lastReadySnapshot?.channel ?? filter);
  const displayedQuery = currentChannelState
    ? activeQuery
    : (lastReadySnapshot?.query ?? activeQuery);

  const text = copy;
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(toHtmlLang(lang), {
        dateStyle: "medium",
        timeZone: "UTC",
      }),
    [lang],
  );

  const syncUrl = useCallback((nextChannel: ChangelogFilter, nextQuery: string) => {
    if (typeof window === "undefined") {
      return;
    }
    const nextUrl = buildChangelogUrl(nextChannel, nextQuery);
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.pushState(null, "", nextUrl);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    function handlePopState() {
      const params = new URLSearchParams(window.location.search);
      const nextChannel = parseChannelFilter(params.get("channel"));
      const nextQuery = normalizeChangelogQuery(params.get("q"));
      pendingFocusIndexRef.current = null;
      requestIdRef.current += 1;
      setSwitchDirection(null);
      setFilter(nextChannel);
      setSearchInput(nextQuery);
      setActiveQuery(nextQuery);
      setVisibleCount(CHANGELOG_PAGE_SIZE);
      setIsLoadingMore(false);
      setLoadError(null);
    }
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  const commitQuery = useCallback(
    (nextRaw: string, nextChannel: ChangelogFilter = filter) => {
      if (isUnavailable) {
        return;
      }
      const normalized = normalizeChangelogQuery(nextRaw);
      pendingFocusIndexRef.current = null;
      requestIdRef.current += 1;
      setLiveAnnouncementSeq((seq) => seq + 1);
      setSwitchDirection(null);
      setActiveQuery(normalized);
      setVisibleCount(CHANGELOG_PAGE_SIZE);
      setIsLoadingMore(false);
      setLoadError(null);
      syncUrl(nextChannel, normalized);
    },
    [filter, isUnavailable, syncUrl],
  );

  useEffect(() => {
    if (isUnavailable) {
      return;
    }
    const normalized = normalizeChangelogQuery(searchInput);
    if (normalized === activeQuery) {
      return;
    }
    const timer = window.setTimeout(() => {
      commitQuery(normalized, filter);
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [activeQuery, commitQuery, filter, isUnavailable, searchInput]);

  useEffect(() => {
    if (isUnavailable || currentChannelState || loadError?.kind === "channel") {
      return;
    }
    let cancelled = false;
    const requestId = ++requestIdRef.current;
    void loadChangelogBatch({
      channel: filter,
      query: activeQuery,
      offset: 0,
      limit: CHANGELOG_PAGE_SIZE,
      locale: serverLocale,
    })
      .then((result) => {
        if (cancelled || requestId !== requestIdRef.current) return;
        if (result.status !== "ready") {
          setLoadError({
            kind: "channel",
            channel: filter,
            query: activeQuery,
            locale: serverLocale,
          });
          return;
        }
        const key = makeCacheKey(serverLocale, filter, activeQuery);
        setChannelCache((prev) => ({
          ...prev,
          [key]: {
            status: result.status,
            entries: result.entries,
            renderedNotesByTag: result.renderedNotesByTag,
            totalCount: result.totalCount,
            hasMore: result.hasMore,
          },
        }));
      })
      .catch(() => {
        if (cancelled || requestId !== requestIdRef.current) return;
        setLoadError({
          kind: "channel",
          channel: filter,
          query: activeQuery,
          locale: serverLocale,
        });
      });
    return () => {
      cancelled = true;
    };
  }, [activeQuery, currentChannelState, filter, isUnavailable, loadError?.kind, serverLocale]);

  const fetchNextBatch = useCallback(
    async (
      channel: ChangelogFilter,
      query: string,
      locale: Language,
      offset: number,
      nextTarget: number,
    ) => {
      const requestId = ++requestIdRef.current;
      setIsLoadingMore(true);
      setLoadError(null);
      try {
        const result = await loadChangelogBatch({
          channel,
          query,
          offset,
          limit: CHANGELOG_PAGE_SIZE,
          locale,
        });
        if (requestId !== requestIdRef.current) return;
        if (result.status !== "ready") {
          pendingFocusIndexRef.current = null;
          setLoadError({ kind: "more", channel, query, locale });
          loadMoreButtonRef.current?.focus();
          return;
        }
        const key = makeCacheKey(locale, channel, query);
        setChannelCache((prev) => {
          const existing = prev[key] ?? {
            status: "ready" as const,
            entries: [],
            renderedNotesByTag: {},
            totalCount: result.totalCount,
            hasMore: result.hasMore,
          };
          const seenTags = new Set(existing.entries.map((item) => item.tag));
          const appended = result.entries.filter((item) => !seenTags.has(item.tag));
          return {
            ...prev,
            [key]: {
              status: "ready",
              entries: [...existing.entries, ...appended],
              renderedNotesByTag: {
                ...existing.renderedNotesByTag,
                ...result.renderedNotesByTag,
              },
              totalCount: result.totalCount,
              hasMore: result.hasMore,
            },
          };
        });
        setVisibleCount(nextTarget);
      } catch {
        if (requestId !== requestIdRef.current) return;
        pendingFocusIndexRef.current = null;
        setLoadError({ kind: "more", channel, query, locale });
        loadMoreButtonRef.current?.focus();
      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoadingMore(false);
        }
      }
    },
    [],
  );

  const visibleReleases = useMemo(
    () => (displayedState ? displayedState.entries.slice(0, visibleCount) : []),
    [displayedState, visibleCount],
  );

  const currentRenderedNotesByTag = displayedState?.renderedNotesByTag ?? renderedNotesByTag;
  const remainingCount = displayedState
    ? Math.max(0, displayedState.totalCount - visibleReleases.length)
    : 0;

  useEffect(() => {
    const targetIndex = pendingFocusIndexRef.current;
    if (targetIndex === null) return;
    const target = entryHeadingRefs.current.get(targetIndex);
    if (!target) return;
    pendingFocusIndexRef.current = null;
    target.dataset.programmaticFocus = "true";
    target.focus();
  }, [visibleCount, visibleReleases.length]);

  function selectFilter(next: ChangelogFilter) {
    if (isUnavailable) return;
    const currentIndex = FILTERS.indexOf(filter);
    const nextIndex = FILTERS.indexOf(next);
    const normalizedQuery = normalizeChangelogQuery(searchInput);
    pendingFocusIndexRef.current = null;
    requestIdRef.current += 1;
    setLiveAnnouncementSeq((seq) => seq + 1);
    setSwitchDirection(
      nextIndex === currentIndex ? null : nextIndex > currentIndex ? "forward" : "backward",
    );
    setFilter(next);
    setActiveQuery(normalizedQuery);
    setVisibleCount(CHANGELOG_PAGE_SIZE);
    setIsLoadingMore(false);
    setLoadError(null);
    syncUrl(next, normalizedQuery);
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isUnavailable) {
      return;
    }
    commitQuery(searchInput, filter);
  }

  function clearSearch() {
    if (isUnavailable) {
      return;
    }
    setSearchInput("");
    commitQuery("", filter);
    searchInputRef.current?.focus();
  }

  function loadMore() {
    if (isLoadingMore || isLoadingChannel || !currentChannelState || remainingCount <= 0) return;
    pendingFocusIndexRef.current = visibleReleases.length;
    const nextTarget = visibleReleases.length + CHANGELOG_PAGE_SIZE;
    if (currentChannelState.entries.length >= nextTarget || !currentChannelState.hasMore) {
      setVisibleCount(nextTarget);
      return;
    }
    void fetchNextBatch(
      filter,
      activeQuery,
      serverLocale,
      currentChannelState.entries.length,
      nextTarget,
    );
  }

  const rssHref = buildRssUrl(filter, lang);
  const rssLabel =
    filter === "all" ? text.rssFeed : text.rssFeedChannel.replace("{channel}", text[filter]);
  const rssCopied = copiedRssHref === rssHref;
  const countLabel =
    displayedState?.status === "ready"
      ? (displayedQuery ? text.matchCount : text.totalCount).replace(
          "{count}",
          String(displayedState.totalCount),
        )
      : null;
  const panelState =
    isLoadingChannel && !displayedState
      ? "loading"
      : !currentChannelState && loadError?.kind === "channel"
        ? "error"
        : isUnavailable
          ? "unavailable"
          : "ready";
  const liveSuffix = liveAnnouncementSeq % 2 === 1 ? "\u00A0" : "";
  const hasLiveAnnouncement = liveAnnouncementSeq > 0;
  const readyAnnouncement =
    currentChannelState?.status === "ready" && countLabel
      ? currentChannelState.totalCount === 0
        ? `${activeQuery ? text.searchEmpty : text.empty} (${countLabel})`
        : countLabel
      : "";
  const politeAnnouncement = !hasLiveAnnouncement
    ? ""
    : isLoadingChannel && !currentChannelState
      ? `${text.loadingChannel}${liveSuffix}`
      : readyAnnouncement
        ? `${readyAnnouncement}${liveSuffix}`
        : "";
  const alertAnnouncement =
    hasLiveAnnouncement && !currentChannelState && loadError?.kind === "channel"
      ? `${text.loadError}${liveSuffix}`
      : "";

  async function handleCopyRssUrl() {
    if (typeof window === "undefined" || !navigator.clipboard?.writeText) {
      return;
    }
    try {
      const absoluteUrl = new URL(rssHref, window.location.origin).toString();
      await navigator.clipboard.writeText(absoluteUrl);
      setCopiedRssHref(rssHref);
      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current);
      }
      copyResetTimerRef.current = window.setTimeout(() => {
        setCopiedRssHref(null);
        copyResetTimerRef.current = null;
      }, RSS_COPY_FEEDBACK_MS);
    } catch {
      setCopiedRssHref(null);
    }
  }

  function retry() {
    setSwitchDirection(null);
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div className={styles.site}>
      <SiteHeader lang={lang} setLang={setLang} />
      <main id="main-content" tabIndex={-1} className={styles.main}>
        <m.section
          className={styles.hero}
          initial={featuresReady ? { y: REVEAL_OFFSET_PX * 0.7 } : false}
          animate={{ y: 0 }}
          transition={{ duration: DURATION_BASE_SEC, ease: VIOLET_EASE }}
        >
          <p className={styles.eyebrow}>{text.eyebrow}</p>
          <h1>{text.title}</h1>
          <p className={styles.intro}>{text.intro}</p>
        </m.section>

        <div className={styles.controls}>
          <div className={styles.controlsTopRow}>
            <div className={styles.filters} role="group" aria-label={text.filterLabel}>
              {FILTERS.map((value) => (
                <button
                  key={value}
                  type="button"
                  data-changelog-channel={value}
                  aria-pressed={filter === value}
                  disabled={isUnavailable}
                  onClick={() => selectFilter(value)}
                >
                  {filter === value && (
                    <m.span
                      layoutId="changelog-filter-pill"
                      className={styles.filterIndicator}
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                    />
                  )}
                  <span className={styles.filterLabel}>{text[value]}</span>
                </button>
              ))}
            </div>
            <div className={styles.headerLinks}>
              <div className={styles.rssActions}>
                <a
                  href={rssHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.rssLink}
                  aria-label={rssLabel}
                  data-changelog-rss-link
                >
                  <Rss size={14} aria-hidden="true" />
                  <span>{rssLabel}</span>
                </a>
                <button
                  type="button"
                  className={styles.rssCopyButton}
                  onClick={() => void handleCopyRssUrl()}
                  data-changelog-rss-copy
                  data-copied={rssCopied ? "true" : undefined}
                >
                  {rssCopied ? (
                    <Check size={13} aria-hidden="true" />
                  ) : (
                    <Copy size={13} aria-hidden="true" />
                  )}
                  <span>{rssCopied ? text.rssUrlCopied : text.copyRssUrl}</span>
                  {!rssCopied && filter !== "all" && (
                    <span className="sr-only">{` (${text[filter]})`}</span>
                  )}
                </button>
                <span className="sr-only" aria-live="polite" aria-atomic="true">
                  {rssCopied ? text.rssUrlCopiedAnnouncement : ""}
                </span>
              </div>
              <Link href="/download">{text.downloadPage} →</Link>
              <a href={GITHUB_RELEASES_PAGE_URL} target="_blank" rel="noopener noreferrer">
                {text.githubReleases} ↗
              </a>
            </div>
          </div>

          <div className={styles.searchRow}>
            <form
              className={styles.searchForm}
              role="search"
              onSubmit={handleSearchSubmit}
              noValidate
            >
              <label htmlFor={searchInputId} className="sr-only">
                {text.searchLabel}
              </label>
              <Search size={15} className={styles.searchIcon} aria-hidden="true" />
              <input
                ref={searchInputRef}
                id={searchInputId}
                type="search"
                name="q"
                className={styles.searchInput}
                value={searchInput}
                maxLength={CHANGELOG_QUERY_MAX_LENGTH}
                placeholder={text.searchPlaceholder}
                autoComplete="off"
                spellCheck={false}
                disabled={isUnavailable}
                data-changelog-search-input
                onChange={(event) => setSearchInput(event.target.value)}
              />
              {searchInput.length > 0 && (
                <button
                  type="button"
                  className={styles.clearButton}
                  aria-label={text.clearSearch}
                  disabled={isUnavailable}
                  data-changelog-search-clear
                  onClick={clearSearch}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </form>
            {(countLabel || isShowingStaleResults) && (
              <div className={styles.searchStatus}>
                {countLabel && (
                  <p className={styles.matchCount} data-changelog-match-count>
                    {countLabel}
                  </p>
                )}
                {isShowingStaleResults && (
                  <p className={styles.inlineLoading} data-changelog-inline-loading>
                    {text.loadingChannel}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <div
          className="sr-only"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-changelog-live-status
        >
          {politeAnnouncement}
        </div>
        <div className="sr-only" role="alert" aria-atomic="true" data-changelog-live-alert>
          {alertAnnouncement}
        </div>

        <ChannelTransition
          transitionKey={`${panelState}-${displayedChannel}`}
          direction={switchDirection}
        >
          {isLoadingChannel && !displayedState ? (
            <section className={styles.state} data-changelog-status="loading" aria-busy="true">
              <p>{text.loadingChannel}</p>
            </section>
          ) : !currentChannelState && loadError?.kind === "channel" ? (
            <section className={styles.state} data-changelog-status="error">
              <h2>{text.unavailable}</h2>
              <p>{text.channelLoadError}</p>
              <div className={styles.stateActions}>
                <button
                  type="button"
                  onClick={() => {
                    setLiveAnnouncementSeq((seq) => seq + 1);
                    setLoadError(null);
                  }}
                >
                  {text.retryLoad}
                </button>
                <a href={GITHUB_RELEASES_PAGE_URL} target="_blank" rel="noopener noreferrer">
                  {text.githubReleases} ↗
                </a>
              </div>
            </section>
          ) : effectiveStatus === "unavailable" ? (
            <section className={styles.state} data-changelog-status="unavailable">
              <h2>{text.unavailable}</h2>
              <p>{text.unavailableText}</p>
              <div className={styles.stateActions}>
                <button
                  type="button"
                  onClick={retry}
                  disabled={isPending}
                  aria-busy={isPending}
                  data-changelog-retry
                >
                  {isPending ? text.retrying : `${text.retry} ↻`}
                </button>
                <a href={GITHUB_RELEASES_PAGE_URL} target="_blank" rel="noopener noreferrer">
                  {text.githubReleases} ↗
                </a>
                <Link href="/download">{text.downloadPage} →</Link>
              </div>
            </section>
          ) : visibleReleases.length === 0 ? (
            <section
              className={
                isShowingStaleResults ? `${styles.state} ${styles.stateLoading}` : styles.state
              }
              data-changelog-status={displayedQuery ? "search-empty" : "empty"}
              aria-busy={isShowingStaleResults || undefined}
            >
              <h2>{displayedQuery ? text.searchEmpty : text.empty}</h2>
              <p>{displayedQuery ? text.searchEmptyText : text.emptyText}</p>
              <div className={styles.stateActions}>
                {displayedQuery && (
                  <button type="button" onClick={clearSearch} data-changelog-reset-search>
                    {text.clearSearch}
                  </button>
                )}
                {displayedChannel !== "all" && (
                  <button type="button" onClick={() => selectFilter("all")}>
                    {displayedQuery ? text.searchAllChannels : text.showAllChannels}
                  </button>
                )}
                <a href={GITHUB_RELEASES_PAGE_URL} target="_blank" rel="noopener noreferrer">
                  {text.githubReleases} ↗
                </a>
              </div>
            </section>
          ) : (
            <div
              className={
                isShowingStaleResults
                  ? `${styles.timeline} ${styles.timelineLoading}`
                  : styles.timeline
              }
              data-changelog-status="ready"
              aria-busy={isShowingStaleResults || undefined}
            >
              {visibleReleases.map((entry, index) => {
                const preRenderedNotes = currentRenderedNotesByTag[entry.tag] ?? null;
                const compatibility = selectReleaseCompatibility(entry, lang);

                return (
                  <Reveal key={entry.tag} index={index} immediate={index >= CHANGELOG_PAGE_SIZE}>
                    <article
                      id={entry.tag}
                      className={styles.entry}
                      data-changelog-version={entry.version}
                      data-changelog-entry-channel={entry.channel}
                    >
                      <header className={styles.entryHeader}>
                        <div className={styles.entryTitleRow}>
                          <h2
                            tabIndex={-1}
                            ref={(node) => {
                              if (node) {
                                entryHeadingRefs.current.set(index, node);
                              } else {
                                entryHeadingRefs.current.delete(index);
                              }
                            }}
                            onBlur={(event) => {
                              delete event.currentTarget.dataset.programmaticFocus;
                            }}
                          >
                            v{entry.version}
                          </h2>
                          <span className={styles.channelBadge} data-channel-badge={entry.channel}>
                            {text[entry.channel]}
                          </span>
                          <time dateTime={entry.publishedAt}>
                            {dateFormatter.format(new Date(entry.publishedAt))} UTC
                          </time>
                          {entry.buildNumber !== null && (
                            <span className={styles.buildMeta}>
                              {text.build} {entry.buildNumber}
                            </span>
                          )}
                        </div>
                        {compatibility.summary && (
                          <p className={styles.compatibility}>
                            <span>{compatibility.summary}</span>
                          </p>
                        )}
                        <div className={styles.entryLinks}>
                          {entry.installer && (
                            <a
                              className={styles.primaryDownload}
                              href={entry.installer.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <span>{text.windows}</span>
                              <span className={styles.size}>
                                {formatArtifactSize(entry.installer.size)}
                              </span>
                              <span className="sr-only">{` (v${entry.version})`}</span>
                            </a>
                          )}
                          {entry.installer?.checksumUrl && (
                            <a
                              className={styles.secondaryLink}
                              href={entry.installer.checksumUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {text.installerChecksum}
                              <span className="sr-only">{` (v${entry.version})`}</span>
                            </a>
                          )}
                          {entry.portable && (
                            <a
                              className={styles.secondaryLink}
                              href={entry.portable.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <span>{text.portable}</span>
                              <span className={styles.size}>
                                {formatArtifactSize(entry.portable.size)}
                              </span>
                              <span className="sr-only">{` (v${entry.version})`}</span>
                            </a>
                          )}
                          {entry.portable?.checksumUrl && (
                            <a
                              className={styles.secondaryLink}
                              href={entry.portable.checksumUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {text.portableChecksum}
                              <span className="sr-only">{` (v${entry.version})`}</span>
                            </a>
                          )}
                          <a
                            className={styles.secondaryLink}
                            href={entry.githubReleaseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {text.githubRelease} ↗
                            <span className="sr-only">{` (v${entry.version})`}</span>
                          </a>
                        </div>
                      </header>

                      <div className={styles.entryBody}>
                        {preRenderedNotes?.fallback &&
                          preRenderedNotes.hasNotes &&
                          lang !== "en" && (
                            <p className={styles.fallbackNotice} data-notes-fallback>
                              {text.notesFallbackNotice}
                            </p>
                          )}
                        {preRenderedNotes?.hasNotes && preRenderedNotes.content ? (
                          preRenderedNotes.content
                        ) : (
                          <p className={styles.emptyNotes}>{text.notesEmpty}</p>
                        )}
                      </div>
                    </article>
                  </Reveal>
                );
              })}
              {remainingCount > 0 && (
                <div className={styles.pagination}>
                  {loadError?.kind === "more" && (
                    <p className={styles.loadError} role="alert">
                      {text.loadError}
                    </p>
                  )}
                  <button
                    ref={loadMoreButtonRef}
                    type="button"
                    className={styles.loadMoreButton}
                    data-changelog-load-more
                    aria-disabled={isLoadingMore || undefined}
                    aria-busy={isLoadingMore || undefined}
                    onClick={loadMore}
                  >
                    {isLoadingMore
                      ? text.loadingMore
                      : loadError?.kind === "more"
                        ? `${text.retryLoad} (${remainingCount})`
                        : `${text.loadMore} (${remainingCount})`}
                  </button>
                </div>
              )}
            </div>
          )}
        </ChannelTransition>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
