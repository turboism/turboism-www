"use client";
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { featureDemos } from '@/data/feature-demos';
import { toHtmlLang, type Language } from '@/lib/i18n';
import styles from './features-page.module.css';

interface FeaturesCopy {
  eyebrow: string;
  title: string;
  lead: string;
  play: string;
  channel: string;
  download: string;
  transcript: string;
  mediaAlternativeNote: string;
  mediaAlternativeAudioNote: string;
}

const copy: Record<Language, FeaturesCopy> = {
  en: {
    eyebrow: 'FEATURES',
    title: 'See it in action',
    lead: 'Short demos, each under half a minute. They load only when you press play.',
    play: 'Play',
    channel: 'More on Bilibili',
    download: 'Get Turboism',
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
    transcript: '트랜스크립트',
    mediaAlternativeNote: '이 영상은 아래 트랜스크립트에 설명된 단계를 시각적으로 보여 주는 데모입니다.',
    mediaAlternativeAudioNote: '이 영상은 아래 트랜스크립트의 미디어 대체 버전이며 Bilibili에서도 자막을 제공합니다.',
  },
};

const closeCopy: Record<Language, string> = {
  en: 'Close',
  zh: '关闭',
  ja: '閉じる',
  ko: '닫기',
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
  onPlay: () => void;
}) {
  return (
    <figure className={styles.card}>
      <div className={styles.frame}>
        <button type="button" onClick={onPlay} aria-label={`${play}: ${title}`}>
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
            onClick={onPlay}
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
  const activeDemo = activeVideoId
    ? featureDemos.find((demo) => demo.id === activeVideoId) ?? null
    : null;
  const activeLocale = activeDemo ? activeDemo.locales[lang] : null;
  const mediaNote = activeDemo?.hasAudio
    ? text.mediaAlternativeAudioNote
    : text.mediaAlternativeNote;

  useEffect(() => {
    if (!activeVideoId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveVideoId(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeVideoId]);

  return (
    <div className={styles.site}>
      <SiteHeader lang={lang} setLang={setLang} />
      <main className={styles.main} lang={toHtmlLang(lang)}>
        <section className={styles.header} aria-labelledby="features-title">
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
                onPlay={() => setActiveVideoId(demo.id)}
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
        {activeDemo && activeLocale && (
          <div
            className={styles.modalBackdrop}
            onClick={() => setActiveVideoId(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="feature-modal-title"
          >
            <div
              className={styles.modalContent}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.modalHeader}>
                <h2 id="feature-modal-title" className={styles.modalTitle}>
                  {activeLocale.title}
                </h2>
                <button
                  type="button"
                  className={styles.modalClose}
                  onClick={() => setActiveVideoId(null)}
                  aria-label={closeCopy[lang]}
                >
                  ✕
                </button>
              </div>
              <div className={styles.modalBody}>
                <div className={styles.modalPlayer}>
                  <iframe
                    src={`https://player.bilibili.com/player.html?bvid=${activeDemo.id}&page=1&autoplay=1&high_quality=1&danmaku=0`}
                    title={activeLocale.title}
                    allow="autoplay; fullscreen"
                    allowFullScreen
                    referrerPolicy="no-referrer-when-downgrade"
                  />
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
            </div>
          </div>
        )}
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
