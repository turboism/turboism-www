'use client';
import { useEffect, useRef, useState } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { persistLanguage, type Language } from '@/lib/i18n';
import { API_ORIGIN, formatArtifactSize, type ReleaseChannel, type SourceId, type DownloadAsset, type UpdateDocument } from '@/lib/releases/client.mjs';
import { loadUpdateDocumentResilient } from '@/lib/releases/resilient.mjs';
import { chooseDownloadRoute, mirrorCandidates } from '@/lib/releases/automatic-source.mjs';
import { downloadCopy, unavailableMessage, type DownloadCopy } from './download-copy';
import styles from './download-page.module.css';
import { ReleaseNotes } from './release-notes';
import { DownloadCount } from './download-counts';
import { useDownloadCounts } from './use-download-counts';
import { FileDownloadCountLabel } from './file-download-count';
import { countForAsset, DEFAULT_COMPATIBILITY_URL, selectReleaseCompatibility, selectReleaseNotes } from '@/lib/releases/release-details.mjs';
import type { FileDownloadCount } from '@/lib/releases/download-counts.mjs';

export function DownloadPageView({ initial, initialLocale }: { initial: UpdateDocument; initialLocale: Language }) {
  const [lang, setLang] = useState(initialLocale), [channel, setChannel] = useState<ReleaseChannel>(initial.channel);
  const [data, setData] = useState<UpdateDocument>(initial), [busy, setBusy] = useState(false);
  const [routeResult, setRouteResult] = useState<{key:string;route:'official'|'edge';status:'ready'|'skipped'}|null>(null);
  const pending = useRef<AbortController|null>(null), sequence = useRef(0);
  const text = downloadCopy[lang];

  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => { document.documentElement.lang=lang==='zh'?'zh-CN':lang; }, [lang]);
  function changeLanguage(next:Language) { setLang(next); persistLanguage(next); }
  async function choose(next:ReleaseChannel, updateHistory=true) {
    pending.current?.abort(); const controller = new AbortController(); pending.current = controller;
    const request = ++sequence.current;
    setChannel(next); setBusy(true);
    if(updateHistory) window.history.pushState(null,'',next==='stable'?'/download':`/download?channel=${next}`);
    const parsed = await loadUpdateDocumentResilient(next,fetch,controller.signal);
    if(!controller.signal.aborted && request===sequence.current) { setData(parsed); setBusy(false); }
  }
  useEffect(()=>{
    const back=()=>{window.location.reload();}; // Restore server-verified state on browser history navigation.
    window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back);
  },[]);
  const release=!busy && data.channel===channel && data.status==='ready'?data.release:null;
  const counts=useDownloadCounts(release?.version??null);
  const notes=release?selectReleaseNotes(release,lang):null;
  const compatibility=selectReleaseCompatibility(release,lang);
  const mirrored=Boolean(release?.assets.every(a=>a.sources.some(s=>s.id==='official')));
  const selectedSource:SourceId=mirrored?'official':'github';
  // Probe the installer once and share the result across both cards.
  // Store the release key with its result to prevent stale selections on channel changes.
  const sampleAsset=release?.assets[0] ?? null;
  const probeKey=sampleAsset?`${channel}:${sampleAsset.key}`:'';
  const autoRoute=routeResult?.key===probeKey?routeResult.route:'official';
  const autoStatus=routeResult?.key===probeKey?routeResult.status:'checking';
  useEffect(() => {
    if(!sampleAsset)return;
    const controller=new AbortController();
    const timer=setTimeout(()=>{
      const connection=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
      if(!mirrorCandidates(sampleAsset,channel) || navigator.onLine===false ||
         connection?.saveData || ['slow-2g','2g'].includes(connection?.effectiveType??'')){
        if(!controller.signal.aborted)setRouteResult({key:probeKey,route:'official',status:'skipped'});
        return;
      }
      void chooseDownloadRoute(sampleAsset,channel,fetch,controller.signal).then(route=>{
        if(!controller.signal.aborted)setRouteResult({key:probeKey,route,status:'ready'});
      }).catch(()=>{
        if(!controller.signal.aborted)setRouteResult({key:probeKey,route:'official',status:'skipped'});
      });
    },350);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[sampleAsset,channel,probeKey]);
  const guide=`/docs/${lang}/use/overview`;

  return <div className={styles.site}><SiteHeader lang={lang} setLang={changeLanguage}/><main className={styles.main}>
    <section className={styles.hero}><p className={styles.eyebrow}>{text.eyebrow}</p><h1>{text.title}</h1>{text.intro && <p className={styles.intro}>{text.intro}</p>}</section>
    <div className={styles.controls}>
      <div className={styles.channels} role="group" aria-label={text.channel}>
        {(['stable','beta','nightly'] as const).map(value => (
          <button key={value} type="button" data-channel={value} aria-pressed={channel === value} onClick={() => void choose(value)}>
            <span>{text[value]}</span>
            <small>{text[value === 'stable' ? 'stableHint' : value === 'beta' ? 'betaHint' : 'nightlyHint']}</small>
          </button>
        ))}
      </div>
      {release && (
        <div className={styles.metaRow}>
          <div className={styles.releaseMeta}>
            <strong>{text.version} {release.version}</strong>
            {release.buildNumber !== null && <span>Build {release.buildNumber}</span>}
            <span>{text.published} {new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : lang, {dateStyle: 'medium', timeZone: 'UTC'}).format(new Date(release.publishedAt))} UTC</span>
            <a href={`https://github.com/turboism/Turboism/commit/${release.sourceRevision}`} target="_blank" rel="noopener noreferrer">
              {text.revision} <code>{release.sourceRevision.slice(0, 8)}</code> ↗
            </a>
            <DownloadCount key={release.version} version={release.version} lang={lang} data={counts} />
          </div>
          <p className={styles.compatibility} data-release-compatibility={compatibility.hasDetails ? 'ready' : 'fallback'}>
            <span data-compatibility-summary>{compatibility.summary ?? text.compatibility}</span>
            <a data-compatibility-link href={compatibility.matrixUrl}>{text.compatibilityDetails} →</a>
          </p>
        </div>
      )}
    </div>
    {channel !== 'stable' && <p className={styles.warning}>{channel === 'nightly' ? text.nightlyWarning : text.betaWarning}</p>}
    <div aria-busy={busy} aria-live="polite" className={styles.results}>
      {busy ? <div className={styles.state}><span className={styles.loader} aria-hidden="true"/><h2>{text.loading}</h2></div> : release ? <>
        <div className={styles.variantsContainer}>
          {release.assets.map(asset => <AssetCard
            key={asset.key} asset={asset} channel={release.channel} source={selectedSource} autoRoute={autoRoute} autoStatus={autoStatus} text={text} lang={lang}
            counts={countForAsset(counts, asset)} isRecommended={asset.kind === 'windows-installer'}
          />)}
        </div>

        <p className={styles.developerNote}>
          <span>{text.developerFiles}</span>
          <span aria-hidden="true"> · </span>
          <a href={`https://github.com/turboism/Turboism/releases/tag/${release.tag}`} target="_blank" rel="noopener noreferrer">
            {text.developerFilesHint} ↗
          </a>
        </p>

        <p className={styles.safety}>{text.safety}</p>
        <section className={styles.notes} data-release-notes><h2>{text.notes}</h2>{notes?.fallback && <p data-notes-fallback>{lang==='zh'?'此版本暂无中文说明，显示英文原文':lang==='ko'?'이 버전의 한국어 변경 사항이 아직 없어 영어 원문을 표시합니다.':'このバージョンの日本語訳は未提供のため、英語の原文を表示しています'}</p>}{notes?.text?<ReleaseNotes text={notes.text} language={notes.language} className={styles.markdown}/>:<p>{text.notesFallback}</p>}{release.notesCompareUrl && <a data-notes-compare href={release.notesCompareUrl} target="_blank" rel="noopener noreferrer">{lang==='zh'?'完整变更':lang==='ja'?'すべての変更':lang==='ko'?'전체 변경 사항':'Full changes'} ↗</a>}<a href={release.changelogUrl} target="_blank" rel="noopener noreferrer">{release.tag} ↗</a></section>
      </> : <section className={styles.state} data-release-status={data.status} data-release-error={data.status==='unavailable'?data.error.code:undefined}>
        <p className={styles.stateLabel}>{text[channel]}</p><h2>{data.status==='not_published'?text.empty:text.unavailable}</h2>
        <p>{data.status==='not_published'?text.emptyText:unavailableMessage(text,data.status==='unavailable'?data.error.code:'')}</p>
        <div className={styles.stateActions}><button type="button" onClick={()=>void choose(channel,false)}>{text.retry} ↻</button><a href="https://github.com/turboism/Turboism/releases" target="_blank" rel="noopener noreferrer">{text.githubPage} ↗</a></div>
      </section>}
    </div>
    <section className={styles.guide}><div><h2>{text.install}</h2><p>{compatibility.summary ?? text.compatibility}</p><div className={styles.guideLinks}><a href={guide}>{text.guide} →</a><a href={compatibility.matrixUrl ?? DEFAULT_COMPATIBILITY_URL}>{text.compatibilityDetails} →</a></div></div><ol><li>{text.step1}</li><li>{text.step2}</li><li>{text.step3}</li></ol></section>
    <details className={styles.api}><summary>{text.api}<span aria-hidden="true">+</span></summary><p>{text.apiText}</p><div className={styles.apiLinks}><a href={`${API_ORIGIN}/v1/releases/stable.json`}><code>api.turboism.dev/v1/releases/stable.json</code> ↗</a><a href={`${API_ORIGIN}/v1/releases/beta.json`}><code>api.turboism.dev/v1/releases/beta.json</code> ↗</a><a href={`${API_ORIGIN}/v1/releases/nightly.json`}><code>api.turboism.dev/v1/releases/nightly.json</code> ↗</a></div><a href="/download/update-api.md">{text.apiGuide} →</a></details>
  </main><SiteFooter/></div>;
}

function AssetCard({
  asset,
  channel,
  source,
  autoRoute,
  autoStatus,
  text,
  lang,
  counts,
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
  lang: Language;
  counts: FileDownloadCount | null;
  overrideTitle?: string;
  overrideHint?: string;
  isRecommended?: boolean;
}) {
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');
  const fileType = asset.name.endsWith('.exe') ? 'EXE' : asset.name.endsWith('.jar') ? 'JAR' : 'ZIP';
  const href = asset.sources.find(item => item.id === source)?.url ?? asset.sources[0].url;
  // No background probe uses /v1/downloads/start; the selected real download
  // still enters the counted, verified API start and follows its 302 redirect.
  const edgeHref = source === 'official' && asset.key === `files/${asset.sha256}/${asset.name}`
    ? `${API_ORIGIN}/v1/downloads/start/${channel}/${asset.key}`
    : null;
  const useEdge = autoStatus === 'ready' && autoRoute === 'edge' && Boolean(edgeHref);
  const primaryHref = useEdge ? edgeHref! : href;
  const githubMirror = source === 'official' ? asset.sources.find(item => item.id === 'github')?.url : undefined;
  async function copy() {
    try {
      await navigator.clipboard.writeText(asset.sha256);
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
  }
  const checksum = source === 'github' ? asset.sources.find(s => s.id === 'github')!.url + '.sha256' : asset.checksum.url;
  const title = overrideTitle ?? (asset.kind.startsWith('windows-installer') ? text.windows : text.portable);
  const hint = overrideHint ?? (asset.kind.startsWith('windows-installer') ? text.windowsHint : text.portableHint);
  const showRecommended = Boolean(isRecommended);

  return (
    <article
      data-asset-key={asset.key}
      className={`${styles.card} ${showRecommended ? styles.featured : ''}`}
    >
      <div className={styles.cardTop}>
        <span className={styles.fileType}>{fileType}</span>
        {showRecommended && <span className={styles.recommended}>{text.recommended}</span>}
        <span className={styles.fileMeta}>
          <span className={styles.size}>{formatArtifactSize(asset.size)}</span>
          <span aria-hidden="true">·</span>
          <FileDownloadCountLabel data={counts} lang={lang} />
        </span>
      </div>
      <h2>{title}</h2>
      <p>{hint}</p>
      <a className={styles.download} href={primaryHref} aria-label={`${text.download} ${asset.name}`} data-auto-source={useEdge?'edge':'official'}>
        {text.download}<span aria-hidden="true">↓</span>
      </a>
      {edgeHref && (
        <p className={styles.routeHint} aria-live="polite">
          {autoStatus === 'checking' ? text.routeChecking : useEdge ? text.routeEdge : text.routeOfficial}
        </p>
      )}
      {edgeHref && (
        <a className={styles.mirrorLink} href={useEdge?href:edgeHref} aria-label={`${useEdge?text.officialFallback:text.edgeDownload}: ${asset.name}`}>
          {useEdge?text.officialFallback:text.edgeDownload} <span aria-hidden="true">↗</span>
        </a>
      )}
      {githubMirror && (
        <a className={styles.mirrorLink} href={githubMirror} aria-label={`${text.githubFallback}: ${asset.name}`} rel="noopener noreferrer">
          {text.githubFallback} <span aria-hidden="true">↗</span>
        </a>
      )}
      <details className={styles.integrity}>
        <summary>{text.integrity}</summary>
        <code className={styles.filename}>{asset.name}</code>
        <code className={styles.hash}>{asset.sha256}</code>
        <div>
          <button type="button" onClick={() => void copy()}>
            {copied === 'yes' ? text.copied : copied === 'failed' ? text.copyFailed : text.copy}
          </button>
          <a href={checksum}>{text.checksum} ↗</a>
        </div>
      </details>
    </article>
  );
}
