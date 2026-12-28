"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { formatArtifactSize, type ReleaseChannel } from "@/lib/releases/client.mjs";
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
import { CHANGELOG_PAGE_SIZE } from "./changelog-constants";
import type { ChangelogCopy } from "./changelog-copy";
import styles from "./changelog-page.module.css";

export type ChangelogFilter = "all" | ReleaseChannel;
export interface PreRenderedReleaseNotes extends ReleaseNotesMeta {
  content: ReactNode;
}
export { CHANGELOG_PAGE_SIZE };

const FILTERS: readonly ChangelogFilter[] = ["all", "stable", "beta", "nightly"];

interface CachedChannelState {
  status: ReleaseHistoryStatus;
  entries: HistoricalRelease[];
  renderedNotesByTag: Record<string, PreRenderedReleaseNotes>;
  totalCount: number;
  hasMore: boolean;
}

interface LoadErrorState {
  kind: "channel" | "more";
  channel: ChangelogFilter;
  locale: Language;
}

function makeCacheKey(locale: Language, channel: ChangelogFilter): string {
  return `${locale}:${channel}`;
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
  initialHistoryLocale,
  initialTotalCount,
}: {
  locale: Language;
  copy: ChangelogCopy;
  initialHistory: ReleaseHistoryResult;
  renderedNotesByTag?: Record<string, PreRenderedReleaseNotes>;
  initialChannel?: ChangelogFilter;
  initialHistoryLocale?: Language;
  initialTotalCount?: number;
}) {
  const { setLang } = useLocale();
  const lang = locale;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const featuresReady = useMotionFeaturesReady();
  const serverLocale = initialHistoryLocale ?? lang;
  const initialCacheKey = makeCacheKey(serverLocale, initialChannel);
  const initialChannelState = useMemo(
    () => buildInitialChannelState(initialHistory, renderedNotesByTag, initialTotalCount),
    [initialHistory, renderedNotesByTag, initialTotalCount],
  );

  const [filter, setFilter] = useState<ChangelogFilter>(initialChannel);
  const [visibleCount, setVisibleCount] = useState<number>(CHANGELOG_PAGE_SIZE);
  const [switchDirection, setSwitchDirection] = useState<"forward" | "backward" | null>(null);
  const [channelCache, setChannelCache] = useState<Record<string, CachedChannelState>>(() => ({
    [initialCacheKey]: initialChannelState,
  }));
  const [syncedServer, setSyncedServer] = useState({
    key: initialCacheKey,
    history: initialHistory,
  });
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<LoadErrorState | null>(null);

  if (syncedServer.key !== initialCacheKey || syncedServer.history !== initialHistory) {
    setSyncedServer({ key: initialCacheKey, history: initialHistory });
    setChannelCache({ [initialCacheKey]: initialChannelState });
    setVisibleCount(CHANGELOG_PAGE_SIZE);
    setIsLoadingMore(false);
    setLoadError(null);
  }

  const pendingFocusIndexRef = useRef<number | null>(null);
  const entryHeadingRefs = useRef<Map<number, HTMLHeadingElement>>(new Map());
  const loadMoreButtonRef = useRef<HTMLButtonElement>(null);
  const requestIdRef = useRef(0);

  const text = copy;
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(toHtmlLang(lang), {
        dateStyle: "medium",
        timeZone: "UTC",
      }),
    [lang],
  );

  const activeCacheKey = makeCacheKey(serverLocale, filter);
  const currentChannelState =
    channelCache[activeCacheKey] ??
    (activeCacheKey === initialCacheKey ? initialChannelState : null);
  const isLoadingChannel = !currentChannelState && loadError?.kind !== "channel";

  useEffect(() => {
    if (currentChannelState || loadError?.kind === "channel") {
      return;
    }
    let cancelled = false;
    const requestId = ++requestIdRef.current;
    void loadChangelogBatch({
      channel: filter,
      offset: 0,
      limit: CHANGELOG_PAGE_SIZE,
      locale: serverLocale,
    })
      .then((result) => {
        if (cancelled || requestId !== requestIdRef.current) return;
        if (result.status !== "ready") {
          setLoadError({ kind: "channel", channel: filter, locale: serverLocale });
          return;
        }
        const key = makeCacheKey(serverLocale, filter);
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
        setLoadError({ kind: "channel", channel: filter, locale: serverLocale });
      });
    return () => {
      cancelled = true;
    };
  }, [currentChannelState, filter, loadError?.kind, serverLocale]);

  const fetchNextBatch = useCallback(
    async (channel: ChangelogFilter, locale: Language, offset: number, nextTarget: number) => {
      const requestId = ++requestIdRef.current;
      setIsLoadingMore(true);
      setLoadError(null);
      try {
        const result = await loadChangelogBatch({
          channel,
          offset,
          limit: CHANGELOG_PAGE_SIZE,
          locale,
        });
        if (requestId !== requestIdRef.current) return;
        if (result.status !== "ready") {
          pendingFocusIndexRef.current = null;
          setLoadError({ kind: "more", channel, locale });
          loadMoreButtonRef.current?.focus();
          return;
        }
        const key = makeCacheKey(locale, channel);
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
        setLoadError({ kind: "more", channel, locale });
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
    () => (currentChannelState ? currentChannelState.entries.slice(0, visibleCount) : []),
    [currentChannelState, visibleCount],
  );

  const currentRenderedNotesByTag = currentChannelState?.renderedNotesByTag ?? renderedNotesByTag;
  const remainingCount = currentChannelState
    ? Math.max(0, currentChannelState.totalCount - visibleReleases.length)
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
    const currentIndex = FILTERS.indexOf(filter);
    const nextIndex = FILTERS.indexOf(next);
    pendingFocusIndexRef.current = null;
    requestIdRef.current += 1;
    setSwitchDirection(
      nextIndex === currentIndex ? null : nextIndex > currentIndex ? "forward" : "backward",
    );
    setFilter(next);
    setVisibleCount(CHANGELOG_PAGE_SIZE);
    setIsLoadingMore(false);
    setLoadError(null);
    if (typeof window !== "undefined") {
      const target = next === "all" ? "/changelog" : `/changelog?channel=${next}`;
      window.history.replaceState(null, "", target);
    }
  }

  function loadMore() {
    if (isLoadingMore || isLoadingChannel || !currentChannelState || remainingCount <= 0) return;
    pendingFocusIndexRef.current = visibleReleases.length;
    const nextTarget = visibleReleases.length + CHANGELOG_PAGE_SIZE;
    if (currentChannelState.entries.length >= nextTarget || !currentChannelState.hasMore) {
      setVisibleCount(nextTarget);
      return;
    }
    void fetchNextBatch(filter, serverLocale, currentChannelState.entries.length, nextTarget);
  }

  const effectiveStatus: ReleaseHistoryStatus =
    currentChannelState?.status ?? initialHistory.status;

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
          key={featuresReady ? "hero" : "hero-pending"}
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
          <div className={styles.filters} role="group" aria-label={text.filterLabel}>
            {FILTERS.map((value) => (
              <button
                key={value}
                type="button"
                data-changelog-channel={value}
                aria-pressed={filter === value}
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
            <Link href="/download">{text.downloadPage} →</Link>
            <a href={GITHUB_RELEASES_PAGE_URL} target="_blank" rel="noopener noreferrer">
              {text.githubReleases} ↗
            </a>
          </div>
        </div>

        <ChannelTransition
          transitionKey={`${effectiveStatus}-${filter}`}
          direction={switchDirection}
        >
          {isLoadingChannel && !currentChannelState ? (
            <section
              className={styles.state}
              data-changelog-status="loading"
              aria-live="polite"
              aria-busy="true"
            >
              <p>{text.loadingChannel}</p>
            </section>
          ) : !currentChannelState && loadError?.kind === "channel" ? (
            <section className={styles.state} data-changelog-status="error" role="alert">
              <h2>{text.unavailable}</h2>
              <p>{text.loadError}</p>
              <div className={styles.stateActions}>
                <button type="button" onClick={() => setLoadError(null)}>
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
            <section className={styles.state} data-changelog-status="empty">
              <h2>{text.empty}</h2>
              <p>{text.emptyText}</p>
              <div className={styles.stateActions}>
                {filter !== "all" && (
                  <button type="button" onClick={() => selectFilter("all")}>
                    {text.all}
                  </button>
                )}
                <a href={GITHUB_RELEASES_PAGE_URL} target="_blank" rel="noopener noreferrer">
                  {text.githubReleases} ↗
                </a>
              </div>
            </section>
          ) : (
            <div className={styles.timeline} data-changelog-status="ready">
              {visibleReleases.map((entry, index) => {
                const preRenderedNotes = currentRenderedNotesByTag[entry.tag] ?? null;
                const compatibility = selectReleaseCompatibility(entry, lang);

                return (
                  <Reveal key={entry.tag} index={index} immediate={index >= CHANGELOG_PAGE_SIZE}>
                    <article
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
