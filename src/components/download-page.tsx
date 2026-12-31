'use client';
import { useCallback, useEffect, useId, useRef, useState, useTransition, type ChangeEvent, type MouseEvent, type ReactNode, type RefObject } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, m } from 'motion/react';
import { useLocale } from '@/components/locale-provider';
import { BorderBeam } from '@/components/motion/border-beam';
import { useMotionFeaturesReady } from '@/components/motion/features-ready';
import { ChannelTransition } from '@/components/motion/reveal';
import { SlidingNumber } from '@/components/motion/sliding-number';
import {
  DURATION_BASE_SEC,
  DURATION_FAST_SEC,
  REVEAL_OFFSET_PX,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
  VIOLET_EASE,
  computeStaggerDelay,
} from '@/components/motion/tokens';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { toHtmlLang, type Language } from '@/lib/i18n';
import { API_ORIGIN, formatArtifactSize, type ReleaseChannel, type SourceId, type DownloadAsset, type UpdateDocument } from '@/lib/releases/client.mjs';
import { filterPreviousReleases, GITHUB_RELEASES_PAGE_URL, type ReleaseHistoryResult } from '@/lib/releases/history.mjs';
import { chooseDownloadRoute, isDownloadRouteInFlight, mirrorCandidates, readCachedDownloadRoute } from '@/lib/releases/automatic-source.mjs';
import {
  canVerifySha256InBrowser,
  fetchAndVerifyAsset,
  resolveVerifiedDownloadUrl,
  saveVerifiedBytes,
  verifyBlobSha256,
} from '@/lib/releases/verified-download.mjs';
import type { DownloadCopy } from './download-copy';
import { unavailableMessage } from './download-copy-utils';
import styles from './download-page.module.css';
import { DownloadCount } from './download-counts';
import { useDownloadCounts } from './use-download-counts';
import { defaultCompatibilityUrl, selectReleaseCompatibility, type ReleaseNotesMeta } from '@/lib/releases/release-details.mjs';
import { applyTiltVariables, primeTiltRect, resetTiltVariables } from '@/lib/tilt-3d';

const DOWNLOAD_CARD_MAX_TILT_DEG = 3;
const VERIFY_PROGRESS_THROTTLE_MS = 100;
const COPY_RESET_DELAY_MS = 2500;
const DOWNLOAD_STARTED_EVENT = 'turboism:download-started';

type ArchiveHistoryState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; history: ReleaseHistoryResult }
  | { status: 'unavailable' };

export function DownloadPageView({
  locale,
  copy,
  initial,
  releaseNotes = null,
  releaseNotesMeta = null,
  initialCumulative,
  showDownloadCounts = false,
}: {
  locale: Language;
  copy: DownloadCopy;
  initial: UpdateDocument;
  releaseNotes?: ReactNode;
  releaseNotesMeta?: ReleaseNotesMeta | null;
  initialCumulative?: number | null;
  showDownloadCounts?: boolean;
}) {
  const { setLang } = useLocale();
  const lang = locale;
  const router = useRouter();
  const featuresReady = useMotionFeaturesReady();
  const [isPending, startTransition] = useTransition();
  const [pendingChannel, setPendingChannel] = useState<ReleaseChannel | null>(null);
  const channel: ReleaseChannel = isPending && pendingChannel ? pendingChannel : initial.channel;
  const busy = isPending;
  const [switchDirection, setSwitchDirection] = useState<'forward' | 'backward' | null>(null);
  const [cumulative, setCumulative] = useState<number | null>(initialCumulative ?? null);
  const [maxCollapsedHeight, setMaxCollapsedHeight] = useState<number | null>(null);
  const [expandedReleaseKey, setExpandedReleaseKey] = useState<string | null>(null);
  const [archiveExpandedChannel, setArchiveExpandedChannel] = useState<ReleaseChannel | null>(null);
  const [archiveHistory, setArchiveHistory] = useState<ArchiveHistoryState>({ status: 'idle' });
  const archiveControllerRef = useRef<AbortController | null>(null);
  const [isTooLong, setIsTooLong] = useState(false);
  const downloadColRef = useRef<HTMLDivElement>(null);
  const notesRef = useRef<HTMLElement>(null);
  const notesContentRef = useRef<HTMLDivElement>(null);
  const [routeResult, setRouteResult] = useState<{key:string;route:'official'|'edge';status:'ready'|'skipped'}|null>(null);
  const text = copy;

  useEffect(() => {
    if (!showDownloadCounts) return;
    const controller = new AbortController();
    void fetch('/api/downloads/cumulative', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok || controller.signal.aborted) return null;
        const body = (await response.json()) as { total?: unknown };
        return typeof body?.total === 'number' && Number.isSafeInteger(body.total) && body.total >= 0
          ? body.total
          : null;
      })
      .then((total) => {
        if (!controller.signal.aborted && total != null) setCumulative(total);
      })
      .catch(() => {});
    return () => {
      controller.abort();
    };
  }, [showDownloadCounts]);

  useEffect(() => {
    return () => {
      archiveControllerRef.current?.abort();
      archiveControllerRef.current = null;
    };
  }, []);

  function choose(next: ReleaseChannel) {
    setSwitchDirection(next === channel ? null : next === 'beta' ? 'forward' : 'backward');
    setExpandedReleaseKey(null);
    setArchiveExpandedChannel(null);
    setPendingChannel(next);
    const nextUrl = next === 'stable' ? '/download' : `/download?channel=${next}`;
    startTransition(() => {
      if (next === initial.channel) {
        router.refresh();
      } else {
        router.push(nextUrl, { scroll: false });
      }
    });
  }
  function retry() {
    setSwitchDirection(null);
    setPendingChannel(initial.channel);
    startTransition(() => {
      router.refresh();
    });
  }
  const data = initial;
  const release = !busy && data.channel === channel && data.status === 'ready' ? data.release : null;
  const currentReleaseKey = release ? `${release.channel}-${release.version}-${lang}` : null;
  const isExpanded = Boolean(currentReleaseKey && expandedReleaseKey === currentReleaseKey);
  const isArchiveExpanded = archiveExpandedChannel === channel;
  // Hidden statistics must not trigger requests; the hook returns null without a version.
  const counts=useDownloadCounts(showDownloadCounts?release?.version??null:null);
  const compatibility = selectReleaseCompatibility(release, lang, channel);
  const mirrored=Boolean(release?.assets.every(a=>a.sources.some(s=>s.id==='official')));
  const selectedSource:SourceId=mirrored?'official':'github';
  // Probe the installer once and share the result across both cards.
  // Store the release key with its result to prevent stale selections on channel changes.
  const sampleAsset=release?.assets[0] ?? null;
  const probeKey=sampleAsset?`${channel}:${sampleAsset.key}`:'';
  const autoRoute=routeResult?.key===probeKey?routeResult.route:'official';
  const autoStatus=routeResult?.key===probeKey?routeResult.status:'checking';
  const installerAsset = release?.assets.find(a => a.kind === 'windows-installer') ?? release?.assets[0] ?? null;
  const portableAsset = release?.assets.find(a => a.kind === 'full' || a.name.endsWith('.zip')) ?? null;
  const showPortable = Boolean(portableAsset && installerAsset && portableAsset.key !== installerAsset.key);

  const updateNotesHeight = useCallback(() => {
    if (!downloadColRef.current || !notesRef.current || !notesContentRef.current) return;
    const leftH = downloadColRef.current.offsetHeight;
    const contentH = notesContentRef.current.scrollHeight;
    const headerEl = notesRef.current.querySelector(`.${styles.notesHeader}`);
    const headerH = headerEl ? (headerEl as HTMLElement).offsetHeight : 48;
    const naturalNotesH = headerH + contentH + 48;
    if (leftH > 100 && naturalNotesH > leftH + 24) {
      setMaxCollapsedHeight(leftH);
      setIsTooLong(true);
    } else {
      setMaxCollapsedHeight(null);
      setIsTooLong(false);
    }
  }, []);

  useEffect(() => {
    updateNotesHeight();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => updateNotesHeight()) : null;
    if (downloadColRef.current && ro) ro.observe(downloadColRef.current);
    if (notesContentRef.current && ro) ro.observe(notesContentRef.current);
    window.addEventListener('resize', updateNotesHeight);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateNotesHeight);
    };
  }, [updateNotesHeight, release?.version, lang, releaseNotesMeta?.language, busy]);

  useEffect(() => {
    if(!sampleAsset)return;
    const controller=new AbortController();
    const connection=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
    const effectiveType=connection?.effectiveType;
    const shouldSkip=!mirrorCandidates(sampleAsset,channel) || navigator.onLine===false ||
      Boolean(connection?.saveData) || ['slow-2g','2g'].includes(effectiveType??'');
    if(shouldSkip){
      queueMicrotask(()=>{
        if(!controller.signal.aborted)setRouteResult({key:probeKey,route:'official',status:'skipped'});
      });
      return ()=>{controller.abort();};
    }
    const cachedRoute=readCachedDownloadRoute(sampleAsset,channel,{effectiveType});
    if(cachedRoute){
      queueMicrotask(()=>{
        if(!controller.signal.aborted)setRouteResult({key:probeKey,route:cachedRoute,status:'ready'});
      });
      return ()=>{controller.abort();};
    }
    const runProbe=()=>{
      const latestConnection=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
      const latestEffectiveType=latestConnection?.effectiveType;
      if(!mirrorCandidates(sampleAsset,channel) || navigator.onLine===false ||
         latestConnection?.saveData || ['slow-2g','2g'].includes(latestEffectiveType??'')){
        if(!controller.signal.aborted)setRouteResult({key:probeKey,route:'official',status:'skipped'});
        return;
      }
      void chooseDownloadRoute(sampleAsset,channel,fetch,controller.signal,{effectiveType:latestEffectiveType}).then(route=>{
        if(!controller.signal.aborted)setRouteResult({key:probeKey,route,status:'ready'});
      }).catch(()=>{
        if(!controller.signal.aborted)setRouteResult({key:probeKey,route:'official',status:'skipped'});
      });
    };
    if(isDownloadRouteInFlight(sampleAsset,channel,{effectiveType})){
      runProbe();
      return ()=>{controller.abort();};
    }
    const timer=setTimeout(runProbe,350);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[sampleAsset,channel,probeKey]);
  const guide = channel === 'beta' ? `/docs/${lang}/beta/use/overview` : `/docs/${lang}/use/overview`;
  const troubleshooting = channel === 'beta' ? `/docs/${lang}/beta/troubleshooting` : `/docs/${lang}/troubleshooting`;
  const archiveHeadingId = useId();
  const archiveBodyId = useId();
  const notesBodyId = useId();
  const previousReleases =
    isArchiveExpanded && archiveHistory.status === 'ready'
      ? filterPreviousReleases(archiveHistory.history.releases, channel, release?.version ?? null).slice(0, 10)
      : [];
  const dateFormatter = new Intl.DateTimeFormat(toHtmlLang(lang), { dateStyle: 'medium', timeZone: 'UTC' });

  function toggleArchive() {
    if (isArchiveExpanded) {
      setArchiveExpandedChannel(null);
      return;
    }
    setArchiveExpandedChannel(channel);
    if (archiveHistory.status === 'ready' || archiveHistory.status === 'loading') {
      return;
    }
    archiveControllerRef.current?.abort();
    const controller = new AbortController();
    archiveControllerRef.current = controller;
    setArchiveHistory({ status: 'loading' });
    void fetch('/api/downloads/history', {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok || controller.signal.aborted) {
          return null;
        }
        const body = (await response.json()) as Partial<ReleaseHistoryResult> | null;
        if (
          body &&
          body.status === 'ready' &&
          Array.isArray(body.releases) &&
          typeof body.fetchedAt === 'string'
        ) {
          return body as ReleaseHistoryResult;
        }
        return null;
      })
      .then((loaded) => {
        if (archiveControllerRef.current !== controller || controller.signal.aborted) {
          return;
        }
        archiveControllerRef.current = null;
        if (loaded) {
          setArchiveHistory({ status: 'ready', history: loaded });
        } else {
          setArchiveHistory({ status: 'unavailable' });
        }
      })
      .catch(() => {
        if (archiveControllerRef.current !== controller || controller.signal.aborted) {
          return;
        }
        archiveControllerRef.current = null;
        setArchiveHistory({ status: 'unavailable' });
      });
  }

  return <div className={styles.site}><SiteHeader lang={lang} setLang={setLang}/><main id="main-content" tabIndex={-1} className={styles.main}>
    <section className={styles.hero}><p className={styles.eyebrow}>{text.eyebrow}</p><h1>{renderHeroTitle(text.title, showDownloadCounts?cumulative:null)}</h1>{text.intro && <p className={styles.intro}>{text.intro}</p>}</section>
    <div className={styles.controls}>
      <div className={styles.channels} data-active-channel={channel} role="group" aria-label={text.channel}>
        {(['stable','beta'] as const).map(value => (
          <button key={value} type="button" data-channel={value} aria-pressed={channel === value} onClick={() => choose(value)}>
            {channel === value && (
              <m.span
                layoutId="download-channel-pill"
                className={styles.channelIndicator}
                transition={SPRING_SNAPPY}
                aria-hidden="true"
              />
            )}
            <span className={styles.channelLabel}>{text[value]}</span>
            <small className={styles.channelHint}>{text[value === 'stable' ? 'stableHint' : 'betaHint']}</small>
          </button>
        ))}
      </div>
      {release && (
        <ChannelTransition
          transitionKey={`${release.channel}-${release.version}`}
          direction={switchDirection}
          className={styles.metaRowWrap}
        >
          <div className={styles.metaRow} data-switch-dir={switchDirection ?? undefined}>
            <div className={styles.releaseMeta}>
              <strong>{text.version} {release.version}</strong>
              {release.buildNumber !== null && (
                <span>
                  {text.build} {release.buildNumber}
                </span>
              )}
              <span>{new Intl.DateTimeFormat(toHtmlLang(lang), {dateStyle: 'medium', timeZone: 'UTC'}).format(new Date(release.publishedAt))} UTC</span>
              <a href={`https://github.com/turboism/Turboism/commit/${release.sourceRevision}`} target="_blank" rel="noopener noreferrer">
                {text.revision} <code>{release.sourceRevision.slice(0, 8)}</code> ↗
              </a>
              {showDownloadCounts && <DownloadCount key={release.version} version={release.version} lang={lang} data={counts} />}
            </div>
            <p className={styles.compatibility} data-release-compatibility={compatibility.hasDetails ? 'ready' : 'fallback'}>
              <span data-compatibility-summary>{compatibility.summary ?? text.compatibility}</span>
              <a data-compatibility-link href={compatibility.matrixUrl}>{text.compatibilityDetails} →</a>
            </p>
          </div>
        </ChannelTransition>
      )}
    </div>
    <AnimatePresence initial={false}>
      {channel !== 'stable' && (
        <m.p
          key="beta-warning"
          className={styles.warning}
          initial={featuresReady ? { opacity: 0, y: -REVEAL_OFFSET_PX * 0.5 } : false}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -REVEAL_OFFSET_PX * 0.4 }}
          transition={{ duration: DURATION_FAST_SEC, ease: VIOLET_EASE }}
        >
          {text.betaWarning}
        </m.p>
      )}
    </AnimatePresence>
    <div aria-busy={busy} className={styles.results}>
      {busy ? <div className={styles.state}><span className={styles.loader} aria-hidden="true"/><h2>{text.loading}</h2></div> : release ? (
        <ChannelTransition
          transitionKey={`${release.channel}-${release.version}`}
          direction={switchDirection}
        >
          <div className={styles.contentGrid} data-switch-dir={switchDirection ?? undefined}>
          <div ref={downloadColRef} className={styles.downloadCol}>
            <div className={styles.variantsContainer}>
              {installerAsset && (
                <AssetCard
                  key={installerAsset.key}
                  asset={installerAsset}
                  channel={release.channel}
                  source={selectedSource}
                  autoRoute={autoRoute}
                  autoStatus={autoStatus}
                  text={text}
                  isRecommended={true}
                />
              )}
            </div>

            {showPortable && portableAsset && (
              <PortableDownloadSection
                key={portableAsset.key}
                asset={portableAsset}
                channel={release.channel}
                source={selectedSource}
                autoRoute={autoRoute}
                autoStatus={autoStatus}
                text={text}
              />
            )}

            <div className={styles.safetyNote} data-safety-note>
              <p>{text.safety}</p>
              <a href={troubleshooting} data-safety-link>
                {text.safetyHelp} →
              </a>
            </div>
          </div>

          <div className={styles.notesCol}>
            <section
              ref={notesRef}
              className={styles.notes}
              data-release-notes
              data-notes-collapsed={isTooLong && !isExpanded ? 'true' : 'false'}
              style={{
                maxHeight: isTooLong && !isExpanded && maxCollapsedHeight ? `${maxCollapsedHeight}px` : undefined,
              }}
            >
              <div className={styles.notesHeader}>
                <h2>{text.notes}</h2>
                {release.notesCompareUrl && (
                  <div className={styles.notesLinks}>
                    <a data-notes-compare href={release.notesCompareUrl} target="_blank" rel="noopener noreferrer">
                      {text.fullChanges} ↗
                    </a>
                  </div>
                )}
              </div>
              <div id={notesBodyId} ref={notesContentRef} className={styles.notesBody}>
                {releaseNotesMeta?.fallback && lang !== 'en' && (
                  <p data-notes-fallback>{text.notesFallbackNotice}</p>
                )}
                {releaseNotesMeta?.hasNotes && releaseNotes ? (
                  releaseNotes
                ) : (
                  <p>{text.notesFallback}</p>
                )}
              </div>

              {isTooLong && (
                <div className={isExpanded ? styles.notesCollapseRow : styles.notesFade}>
                  <button
                    type="button"
                    className={styles.notesToggleButton}
                    onClick={() => {
                      if (isExpanded) {
                        setExpandedReleaseKey(null);
                        const prefersReducedMotion =
                          typeof window !== 'undefined' &&
                          typeof window.matchMedia === 'function' &&
                          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                        notesRef.current?.scrollIntoView({
                          behavior: prefersReducedMotion ? 'auto' : 'smooth',
                          block: 'nearest',
                        });
                      } else {
                        setExpandedReleaseKey(currentReleaseKey);
                      }
                    }}
                    aria-expanded={isExpanded}
                    aria-controls={notesBodyId}
                  >
                    <span>{isExpanded ? text.collapseNotes : text.expandNotes}</span>
                    <span aria-hidden="true" className={styles.toggleArrow}>
                      {isExpanded ? '↑' : '↓'}
                    </span>
                  </button>
                </div>
              )}
            </section>
          </div>
        </div>
        </ChannelTransition>
      ) : <section key={`${channel}-${data.status}`} className={styles.state} data-switch-dir={switchDirection ?? undefined} data-release-status={data.status} data-release-error={data.status==='unavailable'?data.error.code:undefined}>
        {data.status !== 'unavailable' && <p className={styles.stateLabel}>{text[channel]}</p>}
        <h2>{data.status==='not_published'?text.empty:text.unavailable}</h2>
        <p>{data.status==='not_published'?text.emptyText:unavailableMessage(text,data.status==='unavailable'?data.error.code:'')}</p>
        <div className={styles.stateActions}><button type="button" onClick={retry}>{text.retry} ↻</button><a href="https://github.com/turboism/Turboism/releases" target="_blank" rel="noopener noreferrer">{text.githubPage} ↗</a></div>
      </section>}
    </div>
    <section className={styles.archive} data-previous-versions data-archive-expanded={isArchiveExpanded} aria-labelledby={archiveHeadingId}>
      <div className={styles.archiveHeader}>
        <div>
          <h2 id={archiveHeadingId}>
            <button
              type="button"
              className={styles.archiveToggle}
              onClick={toggleArchive}
              aria-expanded={isArchiveExpanded}
              aria-controls={archiveBodyId}
            >
              <span>{text.previousVersions}</span>
              <span aria-hidden="true" className={styles.toggleArrow}>{isArchiveExpanded ? '↑' : '↓'}</span>
            </button>
          </h2>
          <p className={styles.archiveHint}>{text.previousVersionsHint}</p>
        </div>
        <div className={styles.archiveHeaderLinks}>
          <Link href={channel === 'stable' ? '/changelog?channel=stable' : `/changelog?channel=${channel}`}>
            {text.viewChangelog} →
          </Link>
          <a href={GITHUB_RELEASES_PAGE_URL} target="_blank" rel="noopener noreferrer">
            {text.githubPage} ↗
          </a>
        </div>
      </div>
      {isArchiveExpanded && (
        <div id={archiveBodyId} className={styles.archiveBody}>
          {archiveHistory.status === 'loading' || archiveHistory.status === 'idle' ? (
            <div
              className={styles.archiveLoading}
              data-previous-versions-status="loading"
              role="status"
              aria-live="polite"
            >
              <span className={styles.loader} aria-hidden="true" />
              <span>{text.previousVersionsLoading}</span>
            </div>
          ) : archiveHistory.status === 'unavailable' ? (
            <div className={styles.archiveFallback} data-previous-versions-status="unavailable">
              <p>{text.previousVersionsUnavailable}</p>
              <a href={GITHUB_RELEASES_PAGE_URL} target="_blank" rel="noopener noreferrer">
                {text.githubPage} ↗
              </a>
            </div>
          ) : previousReleases.length === 0 ? (
            <div className={styles.archiveFallback} data-previous-versions-status="empty">
              <p>{text.previousVersionsEmpty}</p>
              <a href={GITHUB_RELEASES_PAGE_URL} target="_blank" rel="noopener noreferrer">
                {text.githubPage} ↗
              </a>
            </div>
          ) : (
            <ul className={styles.archiveList} data-previous-versions-status="ready">
              {previousReleases.map((item, index) => (
                  <m.li
                    key={item.tag}
                    className={styles.archiveItem}
                    data-archive-version={item.version}
                    initial={featuresReady ? { opacity: 0, y: REVEAL_OFFSET_PX * 0.6 } : false}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{
                      duration: DURATION_BASE_SEC,
                      delay: computeStaggerDelay(index),
                      ease: VIOLET_EASE,
                    }}
                  >
                    <div className={styles.archiveMeta}>
                      <span className={styles.archiveVersion}>v{item.version}</span>
                      <time dateTime={item.publishedAt}>{dateFormatter.format(new Date(item.publishedAt))} UTC</time>
                    </div>
                    <div className={styles.archiveLinks}>
                      {item.installer && (
                        <a className={styles.archivePrimaryLink} href={item.installer.url} target="_blank" rel="noopener noreferrer">
                          <span>{text.windows}</span>
                          <span className={styles.archiveSize}>{formatArtifactSize(item.installer.size)}</span>
                          <span className="sr-only">{` (v${item.version})`}</span>
                        </a>
                      )}
                      {item.installer?.checksumUrl && (
                        <a className={styles.archiveLink} href={item.installer.checksumUrl} target="_blank" rel="noopener noreferrer">
                          {text.installerChecksum}
                          <span className="sr-only">{` (v${item.version})`}</span>
                        </a>
                      )}
                      {item.portable && (
                        <a className={styles.archiveLink} href={item.portable.url} target="_blank" rel="noopener noreferrer">
                          <span>{text.portable}</span>
                          <span className={styles.archiveSize}>{formatArtifactSize(item.portable.size)}</span>
                          <span className="sr-only">{` (v${item.version})`}</span>
                        </a>
                      )}
                      {item.portable?.checksumUrl && (
                        <a className={styles.archiveLink} href={item.portable.checksumUrl} target="_blank" rel="noopener noreferrer">
                          {text.portableChecksum}
                          <span className="sr-only">{` (v${item.version})`}</span>
                        </a>
                      )}
                      <a className={styles.archiveLink} href={item.githubReleaseUrl} target="_blank" rel="noopener noreferrer">
                        {text.githubRelease} ↗
                        <span className="sr-only">{` (v${item.version})`}</span>
                      </a>
                    </div>
                  </m.li>
                ))}
            </ul>
          )}
        </div>
      )}
    </section>
    <section className={styles.guide}><h2>{text.install}</h2><p>{compatibility.summary ?? text.compatibility}</p><div className={styles.guideLinks}><a href={guide}>{text.guide} →</a><a href={compatibility.matrixUrl ?? defaultCompatibilityUrl(lang, channel)}>{text.compatibilityDetails} →</a></div></section>
  </main><SiteFooter lang={lang}/></div>;
}

function renderHeroTitle(title: string, count: number | null) {
  const parts = title.split('Turboism');
  if (parts.length < 2) {
    return <>{title}</>;
  }
  return (
    <>
      {parts[0]}
      <span className={styles.heroBrand}>
        <span>Turbo</span>
        <span className={styles.heroIsm}>
          ism
          {count != null && (
            <span className={styles.heroBackdropCount} aria-hidden="true">
              <SlidingNumber value={count} />
            </span>
          )}
        </span>
      </span>
      {parts.slice(1).join('Turboism')}
    </>
  );
}

type DownloadVerifyState =
  | { status: 'idle' }
  | { status: 'downloading'; receivedBytes: number; totalBytes: number }
  | { status: 'verifying' }
  | { status: 'verified'; actualSha256: string }
  | { status: 'mismatch'; expectedSha256: string; actualSha256: string }
  | { status: 'error'; reason: 'http_error' | 'network_error'; httpStatus?: number };

type DownloadVerifyLiveNotice =
  | { kind: 'idle'; seq: number }
  | { kind: 'downloading'; seq: number }
  | { kind: 'verifying'; seq: number }
  | { kind: 'verified'; seq: number }
  | { kind: 'canceled'; seq: number }
  | { kind: 'mismatch'; seq: number }
  | { kind: 'error'; seq: number; httpStatus?: number };

type PendingVerifyFocusTarget = 'trigger' | 'cancel' | null;

function useVerifiedDownload(asset: DownloadAsset, primaryHref: string, source: SourceId) {
  const [verifyState, setVerifyState] = useState<DownloadVerifyState>({ status: 'idle' });
  const [liveNotice, setLiveNotice] = useState<DownloadVerifyLiveNotice>({ kind: 'idle', seq: 0 });
  const controllerRef = useRef<AbortController | null>(null);
  const lastProgressUpdateRef = useRef<number>(0);
  const primaryTriggerRef = useRef<HTMLAnchorElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const pendingFocusTargetRef = useRef<PendingVerifyFocusTarget>(null);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      controllerRef.current = null;
      setVerifyState({ status: 'idle' });
    };
  }, [asset.key, asset.sha256]);

  useEffect(() => {
    return () => {
      pendingFocusTargetRef.current = null;
    };
  }, [asset.key, asset.sha256]);

  useEffect(() => {
    const target = pendingFocusTargetRef.current;
    if (!target) return;
    pendingFocusTargetRef.current = null;
    if (
      target === 'cancel' &&
      (verifyState.status === 'downloading' || verifyState.status === 'verifying') &&
      cancelButtonRef.current
    ) {
      cancelButtonRef.current.focus();
      return;
    }
    primaryTriggerRef.current?.focus();
  }, [verifyState.status]);

  const startVerifiedDownload = useCallback(() => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    lastProgressUpdateRef.current = 0;
    setVerifyState({ status: 'downloading', receivedBytes: 0, totalBytes: asset.size });
    setLiveNotice((prev) => ({ kind: 'downloading', seq: prev.seq + 1 }));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(DOWNLOAD_STARTED_EVENT));
    }

    void fetchAndVerifyAsset({
      url: primaryHref,
      expectedSha256: asset.sha256,
      expectedSize: asset.size,
      signal: controller.signal,
      onProgress: ({ receivedBytes, totalBytes }) => {
        if (controllerRef.current !== controller || controller.signal.aborted) return;
        const now = Date.now();
        if (
          now - lastProgressUpdateRef.current >= VERIFY_PROGRESS_THROTTLE_MS ||
          (totalBytes > 0 && receivedBytes >= totalBytes)
        ) {
          lastProgressUpdateRef.current = now;
          setVerifyState({ status: 'downloading', receivedBytes, totalBytes });
        }
      },
      onVerifying: () => {
        if (controllerRef.current !== controller || controller.signal.aborted) return;
        setVerifyState({ status: 'verifying' });
        setLiveNotice((prev) => ({ kind: 'verifying', seq: prev.seq + 1 }));
      },
    }).then((result) => {
      if (controllerRef.current !== controller) {
        return;
      }
      controllerRef.current = null;
      if (controller.signal.aborted || result.status === 'aborted') {
        setVerifyState({ status: 'idle' });
        return;
      }
      if (
        typeof document !== 'undefined' &&
        cancelButtonRef.current &&
        document.activeElement === cancelButtonRef.current
      ) {
        pendingFocusTargetRef.current = 'trigger';
      }
      if (result.status === 'verified') {
        saveVerifiedBytes(result.bytes, asset.name);
        setVerifyState({ status: 'verified', actualSha256: result.actualSha256 });
        setLiveNotice((prev) => ({ kind: 'verified', seq: prev.seq + 1 }));
        return;
      }
      if (result.status === 'mismatch') {
        setVerifyState({
          status: 'mismatch',
          expectedSha256: result.expectedSha256,
          actualSha256: result.actualSha256,
        });
        setLiveNotice((prev) => ({ kind: 'mismatch', seq: prev.seq + 1 }));
        return;
      }
      if (result.status === 'http_error') {
        setVerifyState({ status: 'error', reason: 'http_error', httpStatus: result.httpStatus });
        setLiveNotice((prev) => ({ kind: 'error', seq: prev.seq + 1, httpStatus: result.httpStatus }));
        return;
      }
      setVerifyState({ status: 'error', reason: 'network_error' });
      setLiveNotice((prev) => ({ kind: 'error', seq: prev.seq + 1 }));
    });
  }, [asset.name, asset.sha256, asset.size, primaryHref]);

  const retryDownload = useCallback(() => {
    pendingFocusTargetRef.current = 'cancel';
    startVerifiedDownload();
  }, [startVerifiedDownload]);

  const cancelDownload = useCallback(() => {
    pendingFocusTargetRef.current = 'trigger';
    controllerRef.current?.abort();
    controllerRef.current = null;
    setVerifyState({ status: 'idle' });
    setLiveNotice((prev) => ({ kind: 'canceled', seq: prev.seq + 1 }));
  }, []);

  const handlePrimaryClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      if (source !== 'official' || !canVerifySha256InBrowser()) {
        return;
      }
      event.preventDefault();
      if (verifyState.status === 'downloading' || verifyState.status === 'verifying') {
        return;
      }
      startVerifiedDownload();
    },
    [source, startVerifiedDownload, verifyState.status],
  );

  return {
    verifyState,
    liveNotice,
    primaryTriggerRef,
    cancelButtonRef,
    handlePrimaryClick,
    retryDownload,
    cancelDownload,
  };
}

function DownloadVerifyStatus({
  asset,
  directHref,
  state,
  liveNotice,
  text,
  cancelButtonRef,
  onRetry,
  onCancel,
}: {
  asset: DownloadAsset;
  directHref: string;
  state: DownloadVerifyState;
  liveNotice: DownloadVerifyLiveNotice;
  text: DownloadCopy;
  cancelButtonRef: RefObject<HTMLButtonElement | null>;
  onRetry: () => void;
  onCancel: () => void;
}) {
  const githubSource = asset.sources.find((item) => item.id === 'github') ?? null;
  const liveSuffix = liveNotice.seq % 2 === 1 ? '\u00A0' : '';
  const politeAnnouncement =
    liveNotice.kind === 'downloading'
      ? `${text.verifyingDownload} (${asset.name})${liveSuffix}`
      : liveNotice.kind === 'verifying'
        ? `${text.verifyingHash} (${asset.name})${liveSuffix}`
        : liveNotice.kind === 'verified'
          ? `${text.verifyPassed} (${asset.name})${liveSuffix}`
          : liveNotice.kind === 'canceled'
            ? `${text.verifyCanceled} (${asset.name})${liveSuffix}`
            : '';
  const alertAnnouncement =
    liveNotice.kind === 'mismatch'
      ? `${text.verifyMismatch} (${asset.name})${liveSuffix}`
      : liveNotice.kind === 'error'
        ? `${text.verifyError}${liveNotice.httpStatus ? ` (HTTP ${liveNotice.httpStatus})` : ''} (${asset.name})${liveSuffix}`
        : '';

  let banner: ReactNode = null;
  if (state.status === 'downloading') {
    const pct =
      state.totalBytes > 0
        ? Math.min(100, Math.round((state.receivedBytes / state.totalBytes) * 100))
        : null;
    banner = (
      <div className={styles.verifyBanner} data-download-verify-state="downloading">
        <span className={styles.verifyStatusText}>
          {text.verifyingDownload}
          {pct !== null ? ` ${pct}%` : ''}
        </span>
        <button
          ref={cancelButtonRef}
          type="button"
          className={styles.verifyActionButton}
          onClick={onCancel}
        >
          {text.verifyCancel}
          <span className="sr-only">{` (${asset.name})`}</span>
        </button>
      </div>
    );
  } else if (state.status === 'verifying') {
    banner = (
      <div className={styles.verifyBanner} data-download-verify-state="verifying">
        <span className={styles.verifyStatusText}>{text.verifyingHash}</span>
        <button
          ref={cancelButtonRef}
          type="button"
          className={styles.verifyActionButton}
          onClick={onCancel}
        >
          {text.verifyCancel}
          <span className="sr-only">{` (${asset.name})`}</span>
        </button>
      </div>
    );
  } else if (state.status === 'verified') {
    banner = (
      <div
        className={`${styles.verifyBanner} ${styles.verifyBannerVerified}`}
        data-download-verify-state="verified"
      >
        <span className={styles.verifyStatusText}>{text.verifyPassed}</span>
      </div>
    );
  } else if (state.status === 'mismatch') {
    banner = (
      <div
        className={`${styles.verifyBanner} ${styles.verifyBannerError}`}
        data-download-verify-state="mismatch"
      >
        <p className={styles.verifyErrorTitle}>{text.verifyMismatch}</p>
        <dl className={styles.verifyDigestList}>
          <div>
            <dt>{text.verifyExpected}</dt>
            <dd>
              <code data-verify-expected-sha256>{state.expectedSha256}</code>
            </dd>
          </div>
          <div>
            <dt>{text.verifyActual}</dt>
            <dd>
              <code data-verify-actual-sha256>{state.actualSha256}</code>
            </dd>
          </div>
        </dl>
        <div className={styles.verifyBannerActions}>
          <button type="button" className={styles.verifyActionButton} onClick={onRetry}>
            {text.retry} ↻<span className="sr-only">{` (${asset.name})`}</span>
          </button>
          {githubSource && (
            <a
              className={styles.verifyBypassLink}
              href={githubSource.url}
              data-digest-bypass-link
              target="_blank"
              rel="noopener noreferrer"
            >
              {text.githubBypass} ↗<span className="sr-only">{` (${asset.name})`}</span>
            </a>
          )}
        </div>
      </div>
    );
  } else if (state.status === 'error') {
    banner = (
      <div
        className={`${styles.verifyBanner} ${styles.verifyBannerError}`}
        data-download-verify-state="error"
      >
        <p className={styles.verifyErrorTitle}>
          {text.verifyError}
          {state.reason === 'http_error' && state.httpStatus ? ` (HTTP ${state.httpStatus})` : ''}
        </p>
        <div className={styles.verifyBannerActions}>
          <button type="button" className={styles.verifyActionButton} onClick={onRetry}>
            {text.retry} ↻<span className="sr-only">{` (${asset.name})`}</span>
          </button>
          {directHref && (
            <a
              className={styles.verifyBypassLink}
              href={directHref}
              download={asset.name}
              data-direct-fallback-link
            >
              {text.directDownloadFallback} ↓<span className="sr-only">{` (${asset.name})`}</span>
            </a>
          )}
          {githubSource && (
            <a
              className={styles.verifyBypassLink}
              href={githubSource.url}
              data-digest-bypass-link
              target="_blank"
              rel="noopener noreferrer"
            >
              {text.githubBypass} ↗<span className="sr-only">{` (${asset.name})`}</span>
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-download-verify-live
      >
        {politeAnnouncement}
      </div>
      <div
        className="sr-only"
        role="alert"
        aria-atomic="true"
        data-download-verify-alert
      >
        {alertAnnouncement}
      </div>
      {banner}
    </>
  );
}

function PortableDownloadSection({
  asset,
  channel,
  source,
  autoRoute,
  autoStatus,
  text,
}: {
  asset: DownloadAsset;
  channel: ReleaseChannel;
  source: SourceId;
  autoRoute: 'official' | 'edge';
  autoStatus: 'checking' | 'ready' | 'skipped';
  text: DownloadCopy;
}) {
  const href = asset.sources.find(item => item.id === source)?.url ?? asset.sources[0].url;
  const edgeHref = source === 'official' && asset.key === `files/${asset.sha256}/${asset.name}`
    ? `${API_ORIGIN}/v1/downloads/start/${channel}/${asset.key}`
    : null;
  const useEdge = autoStatus === 'ready' && autoRoute === 'edge' && Boolean(edgeHref);
  const primaryHref = useEdge ? edgeHref! : href;
  const edgeDirectHref = mirrorCandidates(asset, channel)?.edge ?? null;
  const verifyHref = resolveVerifiedDownloadUrl(primaryHref, useEdge, edgeDirectHref);
  const descriptionId = useId();
  const {
    verifyState,
    liveNotice,
    primaryTriggerRef,
    cancelButtonRef,
    handlePrimaryClick,
    retryDownload,
    cancelDownload,
  } = useVerifiedDownload(asset, verifyHref, source);
  const isDownloadBusy = verifyState.status === 'downloading' || verifyState.status === 'verifying';

  return (
    <div
      className={styles.portableContainer}
      data-portable-section
      data-asset-key={asset.key}
      data-asset-sha256={asset.sha256}
    >
      <a
        ref={primaryTriggerRef}
        className={styles.portableStub}
        href={primaryHref}
        aria-describedby={descriptionId}
        aria-disabled={isDownloadBusy || undefined}
        aria-busy={isDownloadBusy || undefined}
        data-download-busy={isDownloadBusy ? 'true' : 'false'}
        data-auto-source={useEdge ? 'edge' : 'official'}
        onClick={handlePrimaryClick}
      >
        <span className={styles.portableRow}>
          <span className={styles.portableLink}>{text.portable}</span>
          <span className={styles.portableMeta}>
            {formatArtifactSize(asset.size)}
          </span>
        </span>
        <span className={styles.portableHint}>{text.portableHint}</span>
        <span id={descriptionId} className="sr-only">
          {`${text.download} ${asset.name}`}
        </span>
      </a>
      <DownloadVerifyStatus
        asset={asset}
        directHref={primaryHref}
        state={verifyState}
        liveNotice={liveNotice}
        text={text}
        cancelButtonRef={cancelButtonRef}
        onRetry={retryDownload}
        onCancel={cancelDownload}
      />
      <AssetIntegrity asset={asset} source={source} text={text} />
    </div>
  );
}

function AssetCard({
  asset,
  channel,
  source,
  autoRoute,
  autoStatus,
  text,
  overrideTitle,
  overrideHint,
  isRecommended,
}: {
  asset: DownloadAsset;
  channel: ReleaseChannel;
  source: SourceId;
  autoRoute: 'official'|'edge';
  autoStatus: 'checking'|'ready'|'skipped';
  text: DownloadCopy;
  overrideTitle?: string;
  overrideHint?: string;
  isRecommended?: boolean;
}) {
  const fileType = asset.name.endsWith('.exe') ? 'EXE' : asset.name.endsWith('.jar') ? 'JAR' : 'ZIP';
  const href = asset.sources.find(item => item.id === source)?.url ?? asset.sources[0].url;
  // No background probe uses /v1/downloads/start; the selected real download
  // still enters the counted, verified API start and follows its 302 redirect.
  const edgeHref = source === 'official' && asset.key === `files/${asset.sha256}/${asset.name}`
    ? `${API_ORIGIN}/v1/downloads/start/${channel}/${asset.key}`
    : null;
  const useEdge = autoStatus === 'ready' && autoRoute === 'edge' && Boolean(edgeHref);
  const primaryHref = useEdge ? edgeHref! : href;
  const edgeDirectHref = mirrorCandidates(asset, channel)?.edge ?? null;
  const verifyHref = resolveVerifiedDownloadUrl(primaryHref, useEdge, edgeDirectHref);
  const title = overrideTitle ?? (asset.kind.startsWith('windows-installer') ? text.windows : text.portable);
  const hint = overrideHint ?? (asset.kind.startsWith('windows-installer') ? text.windowsHint : text.portableHint);
  const showRecommended = Boolean(isRecommended);
  const {
    verifyState,
    liveNotice,
    primaryTriggerRef,
    cancelButtonRef,
    handlePrimaryClick,
    retryDownload,
    cancelDownload,
  } = useVerifiedDownload(asset, verifyHref, source);
  const isDownloadBusy = verifyState.status === 'downloading' || verifyState.status === 'verifying';

  return (
    <article
      data-asset-key={asset.key}
      data-asset-sha256={asset.sha256}
      className={`${styles.card} ${showRecommended ? styles.featured : ''}`}
      onPointerEnter={(event) => primeTiltRect(event.currentTarget)}
      onPointerMove={(event) => applyTiltVariables(event.currentTarget, event, DOWNLOAD_CARD_MAX_TILT_DEG)}
      onPointerLeave={(event) => resetTiltVariables(event.currentTarget)}
    >
      <span className={styles.washiTape} aria-hidden="true" />
      <span className={styles.cardSheen} aria-hidden="true" />
      <div className={styles.cardTop}>
        <span className={styles.fileType}>{fileType}</span>
        {showRecommended && <span className={styles.recommended}>{text.recommended}</span>}
        <span className={styles.size}>{formatArtifactSize(asset.size)}</span>
      </div>
      <h2>{title}</h2>
      <p>{hint}</p>
      <a
        ref={primaryTriggerRef}
        className={styles.download}
        href={primaryHref}
        aria-label={`${text.download} ${asset.name}`}
        aria-disabled={isDownloadBusy || undefined}
        aria-busy={isDownloadBusy || undefined}
        data-download-busy={isDownloadBusy ? 'true' : 'false'}
        data-auto-source={useEdge?'edge':'official'}
        onClick={handlePrimaryClick}
      >
        {showRecommended && <BorderBeam variant="primary" />}
        {text.download}
      </a>
      <DownloadVerifyStatus
        asset={asset}
        directHref={primaryHref}
        state={verifyState}
        liveNotice={liveNotice}
        text={text}
        cancelButtonRef={cancelButtonRef}
        onRetry={retryDownload}
        onCancel={cancelDownload}
      />
      <AssetIntegrity asset={asset} source={source} text={text} />
    </article>
  );
}

type LocalFileVerifyState =
  | { status: 'idle' }
  | { status: 'checking'; fileName: string }
  | { status: 'match'; fileName: string; actualSha256: string }
  | { status: 'mismatch'; fileName: string; actualSha256: string }
  | { status: 'error'; fileName: string };

function AssetIntegrity({
  asset,
  source,
  text,
}: {
  asset: DownloadAsset;
  source: SourceId;
  text: DownloadCopy;
}) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [copySeq, setCopySeq] = useState(0);
  const [fileVerifyState, setFileVerifyState] = useState<LocalFileVerifyState>({ status: 'idle' });
  const [fileVerifySeq, setFileVerifySeq] = useState(0);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileCheckSeqRef = useRef(0);
  const fileInputId = useId();
  const githubSource = asset.sources.find((item) => item.id === 'github') ?? null;

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    if (resetTimerRef.current !== null) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    try {
      if (
        typeof navigator === 'undefined' ||
        !navigator.clipboard ||
        typeof navigator.clipboard.writeText !== 'function'
      ) {
        setCopyState('failed');
        setCopySeq((seq) => seq + 1);
        return;
      }
      await navigator.clipboard.writeText(asset.sha256);
      setCopyState('copied');
      setCopySeq((seq) => seq + 1);
      resetTimerRef.current = setTimeout(() => {
        setCopyState('idle');
        resetTimerRef.current = null;
      }, COPY_RESET_DELAY_MS);
    } catch {
      setCopyState('failed');
      setCopySeq((seq) => seq + 1);
    }
  }

  async function handleVerifyFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    const seq = ++fileCheckSeqRef.current;
    setFileVerifyState({ status: 'checking', fileName: file.name });
    setFileVerifySeq((prev) => prev + 1);
    try {
      const result = await verifyBlobSha256(file, asset.sha256);
      if (fileCheckSeqRef.current !== seq) return;
      setFileVerifyState({
        status: result.status,
        fileName: file.name,
        actualSha256: result.actualSha256,
      });
      setFileVerifySeq((prev) => prev + 1);
    } catch {
      if (fileCheckSeqRef.current !== seq) return;
      setFileVerifyState({ status: 'error', fileName: file.name });
      setFileVerifySeq((prev) => prev + 1);
    }
  }

  const copyLiveSuffix = copySeq % 2 === 1 ? '\u00A0' : '';
  const copyLiveMessage =
    copyState === 'copied'
      ? `${text.copied} (${asset.name})${copyLiveSuffix}`
      : copyState === 'failed'
        ? `${text.copyFailed} (${asset.name})${copyLiveSuffix}`
        : '';

  const fileVerifySuffix = fileVerifySeq % 2 === 1 ? '\u00A0' : '';
  const fileVerifyMessage =
    fileVerifyState.status === 'checking'
      ? `${text.verifyLocalChecking} (${fileVerifyState.fileName})`
      : fileVerifyState.status === 'match'
        ? `${text.verifyLocalMatch} (${fileVerifyState.fileName})`
        : fileVerifyState.status === 'mismatch'
          ? `${text.verifyLocalMismatch} (${fileVerifyState.fileName})`
          : fileVerifyState.status === 'error'
            ? `${text.verifyLocalError} (${fileVerifyState.fileName})`
            : '';
  const fileVerifyPoliteMessage =
    fileVerifyState.status === 'checking' || fileVerifyState.status === 'match'
      ? `${fileVerifyMessage}${fileVerifySuffix}`
      : '';
  const fileVerifyAlertMessage =
    fileVerifyState.status === 'mismatch' || fileVerifyState.status === 'error'
      ? `${fileVerifyMessage}${fileVerifySuffix}`
      : '';

  return (
    <details className={styles.integrity} data-asset-integrity={asset.key}>
      <summary className={styles.integritySummary}>
        <span>
          {text.integrity}
          <span className="sr-only">{` (${asset.name})`}</span>
        </span>
      </summary>
      <div className={styles.integrityBody}>
        <div className={styles.integrityToolbar}>
          <span className={styles.integrityLabel}>SHA-256</span>
          <div className={styles.integrityToolbarActions}>
            <label htmlFor={fileInputId} className={styles.verifyFileTrigger}>
              {text.verifyLocalFile}
              <span className="sr-only">{` (${asset.name})`}</span>
              <input
                id={fileInputId}
                type="file"
                className={styles.verifyFileInput}
                data-verify-file-input
                onChange={handleVerifyFile}
              />
            </label>
            <button
              type="button"
              className={styles.copyButton}
              data-copy-sha256
              data-copy-state={copyState}
              onClick={handleCopy}
            >
              {copyState === 'copied' ? text.copied : text.copy}
              <span className="sr-only">{` (${asset.name})`}</span>
            </button>
          </div>
        </div>
        <span
          className="sr-only"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-copy-live
        >
          {copyLiveMessage}
        </span>
        {copyState === 'failed' && (
          <p className={styles.copyFeedback} data-copy-feedback>
            {text.copyFailed}
          </p>
        )}
        <code className={styles.hashCode} data-sha256-value>
          {asset.sha256}
        </code>
        <div
          className="sr-only"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-file-verify-live
        >
          {fileVerifyPoliteMessage}
        </div>
        <div
          className="sr-only"
          role="alert"
          aria-atomic="true"
          data-file-verify-alert
        >
          {fileVerifyAlertMessage}
        </div>
        {fileVerifyState.status !== 'idle' && (
          <div
            className={`${styles.verifyFileResult} ${
              fileVerifyState.status === 'match'
                ? styles.verifyFileMatch
                : fileVerifyState.status === 'mismatch' || fileVerifyState.status === 'error'
                  ? styles.verifyFileMismatch
                  : ''
            }`}
            data-file-verify-state={fileVerifyState.status}
          >
            <p className={styles.verifyFileMessage}>{fileVerifyMessage}</p>
            {fileVerifyState.status === 'mismatch' && (
              <code className={styles.verifyFileHash} data-file-actual-sha256>
                {fileVerifyState.actualSha256}
              </code>
            )}
          </div>
        )}
        <div className={styles.integrityLinks}>
          <a
            className={styles.integrityLink}
            href={asset.checksum.url}
            data-checksum-link
            target="_blank"
            rel="noopener noreferrer"
          >
            {text.checksum} ↗<span className="sr-only">{` (${asset.name})`}</span>
          </a>
          {source === 'official' && githubSource && (
            <a
              className={styles.integrityLink}
              href={githubSource.url}
              data-github-fallback-link
              target="_blank"
              rel="noopener noreferrer"
            >
              {text.githubFallback} ↗<span className="sr-only">{` (${asset.name})`}</span>
            </a>
          )}
        </div>
      </div>
    </details>
  );
}
