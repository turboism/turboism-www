"use client";
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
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
import { toHtmlLang, type Language } from '@/lib/i18n';
import type { FeaturesCopy, FeatureVideo } from './features-copy';
import styles from './features-page.module.css';

const EMBED_TIMEOUT_MS = 8000;
const HIGH_PRIORITY_CARD_COUNT = 3;
const ABOVE_THE_FOLD_CARD_COUNT = 6;

type PlayerState = 'loading' | 'ready' | 'failed';
function VideoCard({
  id,
  title,
  play,
  loading = 'lazy',
  fetchPriority,
  onPlay,
}: {
  id: string;
  title: string;
  play: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'auto';
  onPlay: (trigger: HTMLButtonElement) => void;
}) {
  return (
    <figure className={styles.card}>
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
      <figcaption>{title}</figcaption>
    </figure>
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

  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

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

  return (
    <div className={styles.site}>
      <SiteHeader lang={lang} setLang={setLang} />
      <main id="main-content" tabIndex={-1} className={styles.main} lang={toHtmlLang(lang)}>
        <h1 className="sr-only">{text.title}</h1>
        <div className={styles.grid}>
          {videos.map(({ id, title }, index) => {
            const isAboveTheFold = index < ABOVE_THE_FOLD_CARD_COUNT;
            const isHighPriority = index < HIGH_PRIORITY_CARD_COUNT;

            return (
              <Reveal
                key={id}
                index={isAboveTheFold ? 0 : index - ABOVE_THE_FOLD_CARD_COUNT}
                immediate={isAboveTheFold}
              >
                <VideoCard
                  id={id}
                  title={title}
                  play={text.play}
                  loading={isAboveTheFold ? 'eager' : 'lazy'}
                  fetchPriority={isHighPriority ? 'high' : undefined}
                  onPlay={(trigger) => openVideo(id, trigger)}
                />
              </Reveal>
            );
          })}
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
                  <DialogTitle className={styles.modalTitle}>
                    {activeVideo.title}
                  </DialogTitle>
                  <DialogClose
                    ref={closeButtonRef}
                    className={styles.modalClose}
                    aria-label={text.close}
                  >
                    ✕
                  </DialogClose>
                </div>
                <div className={styles.modalPlayer}>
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
                      <div className={styles.fallbackActions}>
                        <button
                          type="button"
                          className={styles.retryButton}
                          onClick={retryVideo}
                        >
                          {text.retry}
                        </button>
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
                <div className={styles.modalFooter}>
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
              </>
            )}
          </DialogContent>
        </Dialog>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
