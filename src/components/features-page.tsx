"use client";
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { featureDemos } from '@/data/feature-demos';
import { toHtmlLang, type Language } from '@/lib/i18n';
import styles from './features-page.module.css';

const EMBED_TIMEOUT_MS = 8000;

type PlayerState = 'loading' | 'ready' | 'failed';

type FeaturesCopy = {
  eyebrow: string;
  title: string;
  lead: string;
  play: string;
  channel: string;
  download: string;
  close: string;
  loading: string;
  failedTitle: string;
  failedBody: string;
  retry: string;
  openBilibili: string;
  transcript: string;
  mediaAlternativeNote: string;
  mediaAlternativeAudioNote: string;
};

const copy: Record<Language, FeaturesCopy> = {
  en: {
    eyebrow: 'FEATURES',
    title: 'See it in action',
    lead: 'Short demos, each under half a minute. They load only when you press play.',
    play: 'Play',
    channel: 'More on Bilibili',
    download: 'Get Turboism',
    close: 'Close',
    loading: 'Loading video player…',
    failedTitle: 'Video player did not load',
    failedBody: 'The Bilibili embed may be slow or blocked on your network. You can retry or watch directly on Bilibili.',
    retry: 'Retry',
    openBilibili: 'Watch on Bilibili',
    transcript: 'Transcript',
    mediaAlternativeNote: 'This video is a visual demo of the steps described in the transcript below.',
    mediaAlternativeAudioNote: 'This video is a media alternative to the transcript below. Closed captions are also provided on Bilibili.',
  },
  zh: {
    eyebrow: '功能演示',
    title: '看看它能做什么',
    lead: '每个演示都不到半分钟，点击播放后才会加载视频。',
    play: '播放',
    channel: '更多视频见哔哩哔哩',
    download: '下载 Turboism',
    close: '关闭',
    loading: '正在加载视频播放器…',
    failedTitle: '视频播放器未能加载',
    failedBody: '哔哩哔哩嵌入式播放器可能加载较慢或被当前网络拦截。你可以重试，或直接前往哔哩哔哩观看。',
    retry: '重试',
    openBilibili: '在哔哩哔哩观看',
    transcript: '文字记录',
    mediaAlternativeNote: '本视频为下方文字记录中步骤的可视化演示。',
    mediaAlternativeAudioNote: '本视频为下方文字记录的媒体替代版本，哔哩哔哩播放页同时提供字幕。',
  },
  ja: {
    eyebrow: '機能紹介',
    title: '動作を見る',
    lead: 'どれも 30 秒以内の短いデモです。再生を押すまで動画は読み込まれません。',
    play: '再生',
    channel: 'Bilibili でもっと見る',
    download: 'Turboism を入手',
    close: '閉じる',
    loading: '動画プレーヤーを読み込んでいます…',
    failedTitle: '動画プレーヤーを読み込めませんでした',
    failedBody: 'Bilibili の埋め込みプレーヤーが低速、またはネットワークでブロックされている可能性があります。再試行するか、Bilibili で直接視聴できます。',
    retry: '再試行',
    openBilibili: 'Bilibili で視聴',
    transcript: '文字起こし',
    mediaAlternativeNote: 'この動画は、以下の文字起こしに記載された手順の視覚的なデモです。',
    mediaAlternativeAudioNote: 'この動画は以下の文字起こしの代替メディアです。Bilibili 側でもクローズドキャプションを提供しています。',
  },
  ko: {
    eyebrow: '기능 소개',
    title: '직접 확인해 보세요',
    lead: '모두 30초 이내의 짧은 데모입니다. 재생을 누를 때까지 영상은 로드되지 않습니다.',
    play: '재생',
    channel: 'Bilibili에서 더 보기',
    download: 'Turboism 다운로드',
    close: '닫기',
    loading: '동영상 플레이어를 불러오는 중…',
    failedTitle: '동영상 플레이어를 불러오지 못했습니다',
    failedBody: 'Bilibili 임베드 플레이어가 느리거나 네트워크에서 차단되었을 수 있습니다. 다시 시도하거나 Bilibili에서 직접 시청할 수 있습니다.',
    retry: '다시 시도',
    openBilibili: 'Bilibili에서 보기',
    transcript: '트랜스크립트',
    mediaAlternativeNote: '이 영상은 아래 트랜스크립트에 설명된 단계를 시각적으로 보여 주는 데모입니다.',
    mediaAlternativeAudioNote: '이 영상은 아래 트랜스크립트의 미디어 대체 버전이며 Bilibili에서도 자막을 제공합니다.',
  },
};

function VideoCard({
  id,
  title,
  summary,
  play,
  transcriptLabel,
  onPlay,
}: {
  id: string;
  title: string;
  summary: string;
  play: string;
  transcriptLabel: string;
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
            loading="lazy"
            decoding="async"
          />
          <span className={styles.play} aria-hidden="true">
            ▶
          </span>
        </button>
      </div>
      <figcaption className={styles.caption}>
        <div className={styles.captionHeader}>
          <span className={styles.cardTitle}>{title}</span>
          <button
            type="button"
            className={styles.cardTranscriptButton}
            onClick={(e) => onPlay(e.currentTarget)}
            aria-label={`${transcriptLabel}: ${title}`}
          >
            {transcriptLabel}
          </button>
        </div>
        <p className={styles.cardSummary}>{summary}</p>
      </figcaption>
    </figure>
  );
}

export function FeaturesPage() {
  const { lang, setLang } = useLocale();
  const text = copy[lang];
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [playerState, setPlayerState] = useState<PlayerState>('loading');
  const [reloadKey, setReloadKey] = useState(0);

  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const activeDemo = activeVideoId
    ? featureDemos.find((demo) => demo.id === activeVideoId) ?? null
    : null;
  const activeLocale = activeDemo ? activeDemo.locales[lang] : null;
  const mediaNote = activeDemo?.hasAudio
    ? text.mediaAlternativeAudioNote
    : text.mediaAlternativeNote;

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

  const directVideoUrl = activeDemo
    ? `https://www.bilibili.com/video/${activeDemo.id}`
    : '';

  return (
    <div className={styles.site}>
      <SiteHeader lang={lang} setLang={setLang} />
      <main className={styles.main} lang={toHtmlLang(lang)}>
        <section className={styles.hero} aria-labelledby="features-title">
          <p className={styles.eyebrow}>{text.eyebrow}</p>
          <h1 id="features-title">{text.title}</h1>
          <p className={styles.lead}>{text.lead}</p>
        </section>
        <div className={styles.grid}>
          {featureDemos.map((demo) => {
            const localized = demo.locales[lang];
            return (
              <VideoCard
                key={demo.id}
                id={demo.id}
                title={localized.title}
                summary={localized.summary}
                play={text.play}
                transcriptLabel={text.transcript}
                onPlay={(trigger) => openVideo(demo.id, trigger)}
              />
            );
          })}
        </div>
        <div className={styles.actions}>
          <Link className={styles.primary} href="/download">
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
          open={activeDemo !== null && activeLocale !== null}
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
            {activeDemo && activeLocale && (
              <>
                <div className={styles.modalHeader}>
                  <DialogTitle className={styles.modalTitle}>
                    {activeLocale.title}
                  </DialogTitle>
                  <DialogClose
                    ref={closeButtonRef}
                    className={styles.modalClose}
                    aria-label={text.close}
                  >
                    ✕
                  </DialogClose>
                </div>
                <div className={styles.modalBody}>
                  <div className={styles.modalPlayer}>
                    {playerState !== 'failed' && (
                      <iframe
                        key={`${activeDemo.id}-${reloadKey}`}
                        className={
                          playerState === 'ready'
                            ? styles.modalIframeReady
                            : styles.modalIframeLoading
                        }
                        src={`https://player.bilibili.com/player.html?bvid=${activeDemo.id}&page=1&autoplay=1&high_quality=1&danmaku=0`}
                        title={activeLocale.title}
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
                  <section
                    className={styles.transcriptSection}
                    aria-label={text.transcript}
                  >
                    <p className={styles.mediaNote}>{mediaNote}</p>
                    <Accordion
                      key={activeDemo.id}
                      defaultValue={['transcript']}
                      className={styles.transcriptAccordion}
                    >
                      <AccordionItem value="transcript">
                        <AccordionTrigger className={styles.transcriptTrigger}>
                          {text.transcript}
                        </AccordionTrigger>
                        <AccordionContent className={styles.transcriptContent}>
                          <ol className={styles.transcriptList}>
                            {activeLocale.transcript.map((step) => (
                              <li key={step} className={styles.transcriptStep}>
                                {step}
                              </li>
                            ))}
                          </ol>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                  </section>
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
