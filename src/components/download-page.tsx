'use client';
import { useCallback, useEffect, useId, useRef, useState, useTransition, type ReactNode } from 'react';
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
import type { DownloadCopy } from './download-copy';
import { unavailableMessage } from './download-copy-utils';
import styles from './download-page.module.css';
import { DownloadCount } from './download-counts';
import { useDownloadCounts } from './use-download-counts';
import { defaultCompatibilityUrl, selectReleaseCompatibility, type ReleaseNotesMeta } from '@/lib/releases/release-details.mjs';
import { applyTiltVariables, resetTiltVariables } from '@/lib/tilt-3d';

const DOWNLOAD_CARD_MAX_TILT_DEG = 3;

const EMPTY_HISTORY: ReleaseHistoryResult = { status: 'unavailable', releases: [], fetchedAt: '' };

export function DownloadPageView({
  locale,
  copy,
  initial,
  releaseNotes = null,
  releaseNotesMeta = null,
  initialHistory = EMPTY_HISTORY,
  initialCumulative,
  showDownloadCounts = false,
}: {
  locale: Language;
  copy: DownloadCopy;
  initial: UpdateDocument;
  releaseNotes?: ReactNode;
  releaseNotesMeta?: ReleaseNotesMeta | null;
  initialHistory?: ReleaseHistoryResult;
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
  const compatibility = selectReleaseCompatibility(release, lang);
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
  const previousReleases = filterPreviousReleases(initialHistory.releases, channel, release?.version ?? null).slice(0, 10);
  const dateFormatter = new Intl.DateTimeFormat(toHtmlLang(lang), { dateStyle: 'medium', timeZone: 'UTC' });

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
    <div aria-busy={busy} aria-live="polite" className={styles.results}>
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
              onClick={() => setArchiveExpandedChannel(expanded => (expanded === channel ? null : channel))}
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
      <div id={archiveBodyId} className={styles.archiveBody} hidden={!isArchiveExpanded}>
        {initialHistory.status === 'unavailable' ? (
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
                  key={featuresReady ? item.tag : `pending-${item.tag}`}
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
                      </a>
                    )}
                    {item.installer?.checksumUrl && (
                      <a className={styles.archiveLink} href={item.installer.checksumUrl} target="_blank" rel="noopener noreferrer">
                        {text.installerChecksum}
                      </a>
                    )}
                    {item.portable && (
                      <a className={styles.archiveLink} href={item.portable.url} target="_blank" rel="noopener noreferrer">
                        <span>{text.portable}</span>
                        <span className={styles.archiveSize}>{formatArtifactSize(item.portable.size)}</span>
                      </a>
                    )}
                    {item.portable?.checksumUrl && (
                      <a className={styles.archiveLink} href={item.portable.checksumUrl} target="_blank" rel="noopener noreferrer">
                        {text.portableChecksum}
                      </a>
                    )}
                    <a className={styles.archiveLink} href={item.githubReleaseUrl} target="_blank" rel="noopener noreferrer">
                      {text.githubRelease} ↗
                    </a>
                  </div>
                </m.li>
              ))}
          </ul>
        )}
      </div>
    </section>
    <section className={styles.guide}><h2>{text.install}</h2><p>{compatibility.summary ?? text.compatibility}</p><div className={styles.guideLinks}><a href={guide}>{text.guide} →</a><a href={compatibility.matrixUrl ?? defaultCompatibilityUrl(lang)}>{text.compatibilityDetails} →</a></div></section>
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
  const descriptionId = useId();

  return (
    <div
      className={styles.portableContainer}
      data-portable-section
      data-asset-key={asset.key}
      data-asset-sha256={asset.sha256}
    >
      <a
        className={styles.portableStub}
        href={primaryHref}
        aria-describedby={descriptionId}
        data-auto-source={useEdge ? 'edge' : 'official'}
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
  const title = overrideTitle ?? (asset.kind.startsWith('windows-installer') ? text.windows : text.portable);
  const hint = overrideHint ?? (asset.kind.startsWith('windows-installer') ? text.windowsHint : text.portableHint);
  const showRecommended = Boolean(isRecommended);

  return (
    <article
      data-asset-key={asset.key}
      data-asset-sha256={asset.sha256}
      className={`${styles.card} ${showRecommended ? styles.featured : ''}`}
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
      <a className={styles.download} href={primaryHref} aria-label={`${text.download} ${asset.name}`} data-auto-source={useEdge?'edge':'official'}>
        {showRecommended && <BorderBeam variant="primary" />}
        {text.download}
      </a>
      <AssetIntegrity asset={asset} source={source} text={text} />
    </article>
  );
}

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
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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
        return;
      }
      await navigator.clipboard.writeText(asset.sha256);
      setCopyState('copied');
      resetTimerRef.current = setTimeout(() => {
        setCopyState('idle');
        resetTimerRef.current = null;
      }, 2500);
    } catch {
      setCopyState('failed');
    }
  }

  return (
    <details className={styles.integrity} data-asset-integrity={asset.key}>
      <summary className={styles.integritySummary}>
        <span>{text.integrity}</span>
      </summary>
      <div className={styles.integrityBody}>
        <div className={styles.integrityToolbar}>
          <span className={styles.integrityLabel}>SHA-256</span>
          <button
            type="button"
            className={styles.copyButton}
            data-copy-sha256
            data-copy-state={copyState}
            onClick={handleCopy}
          >
            {copyState === 'copied' ? text.copied : text.copy}
          </button>
        </div>
        {copyState === 'failed' && (
          <p className={styles.copyFeedback} data-copy-feedback role="status" aria-live="polite">
            {text.copyFailed}
          </p>
        )}
        <code className={styles.hashCode} data-sha256-value>
          {asset.sha256}
        </code>
        <div className={styles.integrityLinks}>
          <a
            className={styles.integrityLink}
            href={asset.checksum.url}
            data-checksum-link
            target="_blank"
            rel="noopener noreferrer"
          >
            {text.checksum} ↗
          </a>
          {source === 'official' && githubSource && (
            <a
              className={styles.integrityLink}
              href={githubSource.url}
              data-github-fallback-link
              target="_blank"
              rel="noopener noreferrer"
            >
              {text.githubFallback} ↗
            </a>
          )}
        </div>
      </div>
    </details>
  );
}
