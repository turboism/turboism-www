"use client";
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from '@/components/locale-provider';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { toHtmlLang, type Language } from '@/lib/i18n';
import styles from './features-page.module.css';

const EMBED_TIMEOUT_MS = 8000;
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), iframe:not([tabindex="-1"]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type PlayerState = 'loading' | 'ready' | 'failed';

const videos: [string, Record<Language, string>][] = [
  ['BV1U2ni6uE3j', {en:'Shortcuts and command palette', zh:'快捷键和命令面板', ja:'ショートカットとコマンドパレット', ko:'단축키와 명령 팔레트'}],
  ['BV13AnB67Ejw', {en:'External PSD editing', zh:'外部 PSD 编辑', ja:'外部 PSD 編集', ko:'외부 PSD 편집'}],
  ['BV1rPnN6qEzy', {en:'Selection brush', zh:'选区笔刷', ja:'選択ブラシ', ko:'선택 브러시'}],
  ['BV12YnN6mEqB', {en:'Real-time mirroring for warp deformers', zh:'弯曲变形器实时镜像操作', ja:'ワープデフォーマのリアルタイムミラー操作', ko:'워프 디포머 실시간 미러 조작'}],
  ['BV1tYnz61Eyo', {en:'One-click bounding box mirror for warp deformers', zh:'弯曲变形器包围框一键镜像', ja:'ワープデフォーマのバウンディングボックスをワンクリックでミラー', ko:'워프 디포머 바운딩 박스 원클릭 미러'}],
  ['BV1wcnN66EfM', {en:'Frame animation import', zh:'帧动画导入', ja:'フレームアニメーションのインポート', ko:'프레임 애니메이션 가져오기'}],
  ['BV1AFnN63EX3', {en:'3D model import', zh:'3D 模型导入', ja:'3D モデルのインポート', ko:'3D 모델 가져오기'}],
  ['BV11Xni6NEHn', {en:'Custom UI themes', zh:'自定义 UI 主题', ja:'カスタム UI テーマ', ko:'사용자 UI 테마'}],
  ['BV1A4WB6kE3Z', {en:'Native Tab enhancements', zh:'原生 Tab 增强', ja:'ネイティブ Tab 強化', ko:'네이티브 Tab 강화'}],
  ['BV1c8WB66Ehi', {en:'Batch parameter transfer', zh:'参数批量转移', ja:'パラメータの一括移行', ko:'파라미터 일괄 이동'}],
  ['BV1r8WB6zE36', {en:'Parameter lock and sync', zh:'参数锁定与同步', ja:'パラメータのロックと同期', ko:'파라미터 잠금 및 동기화'}],
  ['BV1A9sL6UErQ', {en:'ArtMesh mirror axis operations', zh:'图形网格镜像轴操作', ja:'アートメッシュのミラー軸操作', ko:'아트메쉬 미러 축 조작'}],
  ['BV1CFyWziED4', {en:'Recent file preview thumbnails', zh:'最近预览缩略图', ja:'最近使ったファイルのプレビューサムネイル', ko:'최근 파일 미리보기 썸네일'}],
  ['BV1pFyWziEZu', {en:'Texture atlas model image lock', zh:'纹理集模型图像锁定', ja:'テクスチャアトラスのモデル画像ロック', ko:'텍스처 아틀라스 모델 이미지 잠금'}],
  ['BV1i7y2zpEDJ', {en:'Row and column deformation for warp deformers', zh:'曲面变形器行列变形', ja:'ワープデフォーマの行・列変形', ko:'워프 디포머 행·열 변형'}],
  ['BV1tk1szSE6e', {en:'Performance optimizations', zh:'性能优化', ja:'パフォーマンス最適化', ko:'성능 최적화'}],
];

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
  },
};

function VideoCard({
  id,
  title,
  play,
  onPlay,
}: {
  id: string;
  title: string;
  play: string;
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
          <span className={styles.play} aria-hidden="true">▶</span>
        </button>
      </div>
      <figcaption>{title}</figcaption>
    </figure>
  );
}

export function FeaturesPage() {
  const { lang, setLang } = useLocale();
  const text = copy[lang];
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [playerState, setPlayerState] = useState<PlayerState>('loading');
  const [reloadKey, setReloadKey] = useState(0);

  const triggerRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const activeEntry = activeVideoId
    ? videos.find(([id]) => id === activeVideoId) ?? null
    : null;
  const activeVideo = activeEntry
    ? { id: activeEntry[0], title: activeEntry[1][lang] }
    : null;

  const openVideo = useCallback((id: string, trigger: HTMLButtonElement) => {
    triggerRef.current = trigger;
    setActiveVideoId(id);
    setPlayerState('loading');
    setReloadKey(0);
  }, []);

  const closeVideo = useCallback(() => {
    const trigger = triggerRef.current;
    triggerRef.current = null;
    setActiveVideoId(null);
    window.requestAnimationFrame(() => {
      if (trigger?.isConnected) {
        trigger.focus();
      }
    });
  }, []);

  const retryVideo = useCallback(() => {
    setPlayerState('loading');
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!activeVideoId) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTarget = closeButtonRef.current ?? dialogRef.current;
    focusTarget?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeVideo();
        return;
      }

      if (e.key !== 'Tab') return;
      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((el) => !el.hasAttribute('disabled') && el.getClientRects().length > 0);

      if (focusables.length === 0) {
        e.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (!active || active === first || !dialog.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !dialog.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [activeVideoId, closeVideo]);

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
      <main className={styles.main} lang={toHtmlLang(lang)}>
        <section className={styles.hero} aria-labelledby="features-title">
          <p className={styles.eyebrow}>{text.eyebrow}</p>
          <h1 id="features-title">{text.title}</h1>
          <p className={styles.lead}>{text.lead}</p>
        </section>
        <div className={styles.grid}>
          {videos.map(([id, t]) => (
            <VideoCard
              key={id}
              id={id}
              title={t[lang]}
              play={text.play}
              onPlay={(trigger) => openVideo(id, trigger)}
            />
          ))}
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
        {activeVideo && (
          <div
            className={styles.modalBackdrop}
            onClick={closeVideo}
          >
            <div
              ref={dialogRef}
              className={styles.modalContent}
              role="dialog"
              aria-modal="true"
              aria-labelledby="features-modal-title"
              tabIndex={-1}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.modalHeader}>
                <h2 id="features-modal-title" className={styles.modalTitle}>
                  {activeVideo.title}
                </h2>
                <button
                  ref={closeButtonRef}
                  type="button"
                  className={styles.modalClose}
                  onClick={closeVideo}
                  aria-label={text.close}
                >
                  ✕
                </button>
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
            </div>
          </div>
        )}
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
