"use client";
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { BorderBeam } from '@/components/motion/border-beam';
import { Reveal } from '@/components/motion/reveal';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { docsPath } from '@/data/home-copy';
import { toHtmlLang, type Language } from '@/lib/i18n';
import type { FeaturePillarId, FeaturesCopy, FeatureVideo } from './features-copy';
import styles from './features-page.module.css';

const EMBED_TIMEOUT_MS = 8000;
const HIGH_PRIORITY_CARD_COUNT = 3;
const ABOVE_THE_FOLD_CARD_COUNT = 6;

type PlayerState = 'loading' | 'ready' | 'failed';

function VideoCard({
  video,
  lang,
  play,
  readDocs,
  loading = 'lazy',
  fetchPriority,
  isTargeted = false,
  onPlay,
}: {
  video: FeatureVideo;
  lang: Language;
  play: string;
  readDocs: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'auto';
  isTargeted?: boolean;
  onPlay: (trigger: HTMLButtonElement) => void;
}) {
  const { id, slug, title, summary, highlights, docHref } = video;
  const resolvedDocHref = docHref ? docsPath(lang, docHref) : null;

  return (
    <article
      id={`feature-${slug}`}
      data-targeted={isTargeted ? 'true' : undefined}
      className={styles.card}
    >
      <div className={styles.frame}>
        <button
          type="button"
          onClick={(e) => onPlay(e.currentTarget)}
          aria-label={`${play}: ${title}`}
        >
          <img
            src={`/features/${id}.webp`}
            alt=""
            width={800}
            height={450}
            loading={loading}
            fetchPriority={fetchPriority}
            decoding="async"
          />
          <span className={styles.play} aria-hidden="true">▶</span>
        </button>
      </div>
      <div className={styles.cardBody}>
        <h3 className={styles.cardTitle}>{title}</h3>
        <p className={styles.cardSummary}>{summary}</p>
        {highlights.length > 0 && (
          <ul className={styles.highlights}>
            {highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
        {resolvedDocHref && (
          <div className={styles.cardFooter}>
            <a className={styles.docLink} href={resolvedDocHref}>
              {readDocs}
              <span className="sr-only">{` (${title})`}</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>
        )}
      </div>
    </article>
  );
}

export function FeaturesPage({
  lang,
  copy,
  videos,
}: {
  lang: Language;
  copy: FeaturesCopy;
  videos: FeatureVideo[];
}) {
  const { setLang } = useLocale();
  const text = copy;
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [playerState, setPlayerState] = useState<PlayerState>('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const [targetedAnchor, setTargetedAnchor] = useState<string | null>(null);

  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const syncHash = () => {
      const hash = window.location.hash.slice(1);
      setTargetedAnchor(hash || null);
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const pillarSections = useMemo(() => {
    const grouped = new Map<FeaturePillarId, FeatureVideo[]>();
    for (const pillar of text.pillars) {
      grouped.set(pillar.id, []);
    }
    for (const video of videos) {
      const bucket = grouped.get(video.pillar);
      if (bucket) {
        bucket.push(video);
      }
    }
    let nextIndex = 0;
    return text.pillars.map((pillar) => {
      const items = (grouped.get(pillar.id) ?? []).map((video) => ({
        video,
        index: nextIndex++,
      }));
      return { pillar, items };
    });
  }, [text.pillars, videos]);

  const activeVideo = activeVideoId
    ? videos.find((video) => video.id === activeVideoId) ?? null
    : null;

  const openVideo = useCallback((id: string, trigger: HTMLButtonElement) => {
    lastTriggerRef.current = trigger;
    setActiveVideoId(id);
    setPlayerState('loading');
    setReloadKey(0);
  }, []);

  const retryVideo = useCallback(() => {
    setPlayerState('loading');
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!activeVideoId) return;
    const timer = window.setTimeout(() => {
      setPlayerState((current) => (current === 'loading' ? 'failed' : current));
    }, EMBED_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [activeVideoId, reloadKey]);

  const directVideoUrl = activeVideo
    ? `https://www.bilibili.com/video/${activeVideo.id}`
    : '';
  const activeDocUrl = activeVideo?.docHref
    ? docsPath(lang, activeVideo.docHref)
    : null;

  return (
    <div className={styles.site}>
      <SiteHeader lang={lang} setLang={setLang} />
      <main id="main-content" tabIndex={-1} className={styles.main} lang={toHtmlLang(lang)}>
        <header className={styles.hero}>
          <h1 className={styles.title}>{text.title}</h1>
          <p className={styles.lead}>{text.lead}</p>
          <nav className={styles.pillarNav} aria-label={text.pillarNavLabel}>
            {pillarSections.map(({ pillar, items }) => (
              <a
                key={pillar.id}
                className={styles.pillarLink}
                href={`#pillar-${pillar.id}`}
              >
                <span>{pillar.title}</span>
                <span className={styles.pillarCount} aria-hidden="true">
                  {items.length}
                </span>
              </a>
            ))}
          </nav>
        </header>

        <div className={styles.pillars}>
          {pillarSections.map(({ pillar, items }) => (
            <section
              key={pillar.id}
              id={`pillar-${pillar.id}`}
              aria-labelledby={`pillar-heading-${pillar.id}`}
              className={styles.pillarSection}
            >
              <div className={styles.pillarHeader}>
                <h2 id={`pillar-heading-${pillar.id}`} className={styles.pillarTitle}>
                  {pillar.title}
                </h2>
                <p className={styles.pillarDesc}>{pillar.description}</p>
              </div>
              <div className={styles.grid}>
                {items.map(({ video, index }) => {
                  const isAboveTheFold = index < ABOVE_THE_FOLD_CARD_COUNT;
                  const isHighPriority = index < HIGH_PRIORITY_CARD_COUNT;

                  return (
                    <Reveal
                      key={video.id}
                      index={isAboveTheFold ? 0 : index - ABOVE_THE_FOLD_CARD_COUNT}
                      immediate={isAboveTheFold}
                    >
                      <VideoCard
                        video={video}
                        lang={lang}
                        play={text.play}
                        readDocs={text.readDocs}
                        loading={isAboveTheFold ? 'eager' : 'lazy'}
                        fetchPriority={isHighPriority ? 'high' : undefined}
                        isTargeted={targetedAnchor === `feature-${video.slug}`}
                        onPlay={(trigger) => openVideo(video.id, trigger)}
                      />
                    </Reveal>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <div className={styles.actions}>
          <Link className={styles.primary} href="/download">
            <BorderBeam variant="primary" />
            {text.download}
            <span aria-hidden="true">↓</span>
          </Link>
          <a
            href="https://space.bilibili.com/4204300/lists/9225838?type=season"
            target="_blank"
            rel="noopener noreferrer"
          >
            {text.channel}
            <span aria-hidden="true">↗</span>
          </a>
        </div>
        <Dialog
          open={activeVideo !== null}
          onOpenChange={(open) => {
            if (!open) setActiveVideoId(null);
          }}
        >
          <DialogContent
            overlayClassName={styles.modalBackdrop}
            viewportClassName={styles.modalViewport}
            className={styles.modalContent}
            initialFocus={closeButtonRef}
            finalFocus={lastTriggerRef}
          >
            {activeVideo && (
              <>
                <div className={styles.modalHeader}>
                  <div className={styles.modalHeadingGroup}>
                    <DialogTitle className={styles.modalTitle}>
                      {activeVideo.title}
                    </DialogTitle>
                    <p className={styles.modalSummary}>{activeVideo.summary}</p>
                  </div>
                  <DialogClose
                    ref={closeButtonRef}
                    className={styles.modalClose}
                    aria-label={text.close}
                  >
                    ✕
                  </DialogClose>
                </div>
                <div
                  className={
                    playerState === 'failed'
                      ? `${styles.modalPlayer} ${styles.modalPlayerFallback}`
                      : styles.modalPlayer
                  }
                >
                  {playerState !== 'failed' && (
                    <iframe
                      key={`${activeVideo.id}-${reloadKey}`}
                      className={
                        playerState === 'ready'
                          ? styles.modalIframeReady
                          : styles.modalIframeLoading
                      }
                      src={`https://player.bilibili.com/player.html?bvid=${activeVideo.id}&page=1&autoplay=1&high_quality=1&danmaku=0`}
                      title={activeVideo.title}
                      allow="autoplay; fullscreen"
                      allowFullScreen
                      referrerPolicy="no-referrer-when-downgrade"
                      tabIndex={playerState === 'ready' ? 0 : -1}
                      onLoad={() => setPlayerState('ready')}
                      onError={() => setPlayerState('failed')}
                    />
                  )}
                  {playerState === 'loading' && (
                    <div className={styles.playerPlaceholder} role="status" aria-live="polite">
                      <div className={styles.skeletonFrame} aria-hidden="true">
                        <span className={styles.skeletonBar} />
                        <span className={styles.skeletonBarShort} />
                      </div>
                      <p className={styles.playerStatus}>{text.loading}</p>
                    </div>
                  )}
                  {playerState === 'failed' && (
                    <div className={styles.playerFallback} role="alert">
                      <p className={styles.fallbackTitle}>{text.failedTitle}</p>
                      <p className={styles.fallbackBody}>{text.failedBody}</p>
                      {activeVideo.highlights.length > 0 && (
                        <div className={styles.fallbackSummaryCard}>
                          <ul className={styles.fallbackHighlights}>
                            {activeVideo.highlights.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <div className={styles.fallbackActions}>
                        <button
                          type="button"
                          className={styles.retryButton}
                          onClick={retryVideo}
                        >
                          {text.retry}
                        </button>
                        {activeDocUrl && (
                          <a className={styles.externalLink} href={activeDocUrl}>
                            {text.readDocs}
                            <span aria-hidden="true">→</span>
                          </a>
                        )}
                        <a
                          className={styles.externalLink}
                          href={directVideoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {text.openBilibili}
                          <span aria-hidden="true">↗</span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
                {playerState !== 'failed' && (
                  <div className={styles.modalFooter}>
                    {activeDocUrl && (
                      <a className={styles.modalFooterLink} href={activeDocUrl}>
                        {text.readDocs}
                        <span aria-hidden="true">→</span>
                      </a>
                    )}
                    <a
                      className={styles.modalFooterLink}
                      href={directVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {text.openBilibili}
                      <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                )}
              </>
            )}
          </DialogContent>
        </Dialog>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
