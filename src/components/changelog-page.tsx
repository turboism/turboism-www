"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { m } from "motion/react";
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
import { GITHUB_RELEASES_PAGE_URL, type ReleaseHistoryResult } from "@/lib/releases/history.mjs";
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

export function ChangelogPageView({
  locale,
  copy,
  initialHistory,
  renderedNotesByTag = {},
  initialChannel = "all",
  initialHistoryLocale,
}: {
  locale: Language;
  copy: ChangelogCopy;
  initialHistory: ReleaseHistoryResult;
  renderedNotesByTag?: Record<string, PreRenderedReleaseNotes>;
  initialChannel?: ChangelogFilter;
  initialHistoryLocale?: Language;
}) {
  void initialHistoryLocale;
  const { setLang } = useLocale();
  const lang = locale;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const featuresReady = useMotionFeaturesReady();
  const [filter, setFilter] = useState<ChangelogFilter>(initialChannel);
  const [visibleCount, setVisibleCount] = useState<number>(CHANGELOG_PAGE_SIZE);
  const [switchDirection, setSwitchDirection] = useState<"forward" | "backward" | null>(null);
  const pendingFocusIndexRef = useRef<number | null>(null);
  const entryHeadingRefs = useRef<Map<number, HTMLHeadingElement>>(new Map());
  const text = copy;
  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(toHtmlLang(lang), {
        dateStyle: "medium",
        timeZone: "UTC",
      }),
    [lang],
  );

  const filteredReleases = useMemo(
    () =>
      filter === "all"
        ? initialHistory.releases
        : initialHistory.releases.filter((item) => item.channel === filter),
    [initialHistory.releases, filter],
  );

  const visibleReleases = useMemo(
    () => filteredReleases.slice(0, visibleCount),
    [filteredReleases, visibleCount],
  );

  const remainingCount = Math.max(0, filteredReleases.length - visibleReleases.length);

  useEffect(() => {
    const targetIndex = pendingFocusIndexRef.current;
    if (targetIndex === null) return;
    const target = entryHeadingRefs.current.get(targetIndex);
    if (!target) return;
    pendingFocusIndexRef.current = null;
    target.focus();
  }, [visibleCount, visibleReleases.length]);

  function selectFilter(next: ChangelogFilter) {
    const currentIndex = FILTERS.indexOf(filter);
    const nextIndex = FILTERS.indexOf(next);
    pendingFocusIndexRef.current = null;
    setSwitchDirection(
      nextIndex === currentIndex ? null : nextIndex > currentIndex ? "forward" : "backward",
    );
    setFilter(next);
    setVisibleCount(CHANGELOG_PAGE_SIZE);
    if (typeof window !== "undefined") {
      const target = next === "all" ? "/changelog" : `/changelog?channel=${next}`;
      window.history.replaceState(null, "", target);
    }
  }

  function loadMore() {
    pendingFocusIndexRef.current = visibleReleases.length;
    setVisibleCount((count) => count + CHANGELOG_PAGE_SIZE);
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
          transitionKey={`${initialHistory.status}-${filter}`}
          direction={switchDirection}
        >
          {initialHistory.status === "unavailable" ? (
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
                const preRenderedNotes = renderedNotesByTag[entry.tag] ?? null;
                const compatibility = selectReleaseCompatibility(entry, lang);

                return (
                  <Reveal key={entry.tag} index={index}>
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
                            </a>
                          )}
                          <a
                            className={styles.secondaryLink}
                            href={entry.githubReleaseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {text.githubRelease} ↗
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
                  <button
                    type="button"
                    className={styles.loadMoreButton}
                    data-changelog-load-more
                    onClick={loadMore}
                  >
                    {text.loadMore} ({remainingCount})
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
