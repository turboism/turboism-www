'use client';
import { useEffect, useRef, useState } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { persistLanguage, type Language } from '@/lib/i18n';
import { API_ORIGIN, formatArtifactSize, loadUpdateDocument, type ReleaseChannel, type SourceId, type DownloadAsset, type UpdateDocument } from '@/lib/releases/client.mjs';
import { downloadCopy, type DownloadCopy } from './download-copy';
import styles from './download-page.module.css';
import { DownloadCount } from './download-counts';
import { useDownloadCounts } from './use-download-counts';
import { FileDownloadCountLabel } from './file-download-count';
import { countForAsset, DEFAULT_COMPATIBILITY_URL, selectReleaseCompatibility, selectReleaseNotes } from '@/lib/releases/release-details.mjs';
import type { FileDownloadCount } from '@/lib/releases/download-counts.mjs';

export function DownloadPageView({ initial, initialLocale }: { initial: UpdateDocument; initialLocale: Language }) {
  const [lang, setLang] = useState(initialLocale), [channel, setChannel] = useState<ReleaseChannel>(initial.channel);
  const [data, setData] = useState<UpdateDocument>(initial), [busy, setBusy] = useState(false);
  const [source, setSource] = useState<SourceId>('official');
  const [selectedVariant, setSelectedVariant] = useState<'all' | 'full' | 'thin'>('all');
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
    const parsed = await loadUpdateDocument(next,fetch,controller.signal);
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
  const selectedSource:SourceId=mirrored?source:'github';
  const guide=`/docs/${lang}/use/overview`;

  const isNew = Boolean(release?.assets.some(a =>
    a.kind === 'windows-installer-full' ||
    a.kind === 'windows-installer-thin' ||
    a.kind === 'thin'
  ));

  const fullInstaller = release?.assets.find(a =>
    a.kind === 'windows-installer-full' || (!isNew && a.kind === 'windows-installer')
  );
  const fullZip = release?.assets.find(a => a.kind === 'full');

  const thinInstaller = release?.assets.find(a =>
    a.kind === 'windows-installer-thin' || (!isNew && a.kind === 'windows-installer')
  );
  const thinZip = release?.assets.find(a =>
    a.kind === 'thin' || (!isNew && a.kind === 'lite')
  );

  const legacyJava = !isNew ? release?.assets.find(a => a.kind === 'java-installer') : null;

  return <div className={styles.site}><SiteHeader lang={lang} setLang={changeLanguage}/><main className={styles.main}>
    <section className={styles.hero}><p className={styles.eyebrow}>{text.eyebrow}</p><h1>{text.title}</h1>{text.intro && <p className={styles.intro}>{text.intro}</p>}</section>
    <div className={styles.controls}>
      <div className={styles.channels} role="group" aria-label={text.channel}>{(['stable','beta','nightly'] as const).map(value=><button key={value} type="button" data-channel={value} aria-pressed={channel===value} onClick={()=>void choose(value)}><span>{text[value]}</span><small>{text[value==='stable'?'stableHint':value==='beta'?'betaHint':'nightlyHint']}</small></button>)}</div>
      {release && <label className={styles.source}>{text.source}<select value={selectedSource} onChange={e=>setSource(e.target.value==='github'?'github':'official')}>{mirrored && <option value="official">{text.official}</option>}<option value="github">{text.github}</option></select></label>}
    </div>
    {channel!=='stable' && <p className={styles.warning}>{channel==='nightly'?text.nightlyWarning:text.betaWarning}</p>}
    <div aria-busy={busy} aria-live="polite" className={styles.results}>
      {busy ? <div className={styles.state}><span className={styles.loader} aria-hidden="true"/><h2>{text.loading}</h2></div> : release ? <>
        <div className={styles.releaseMeta}><strong>{text.version} {release.version}</strong>{release.buildNumber!==null && <span>Build {release.buildNumber}</span>}<span>{text.published} {new Intl.DateTimeFormat(lang==='zh'?'zh-CN':lang,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(release.publishedAt))} UTC</span><a href={`https://github.com/turboism/Turboism/commit/${release.sourceRevision}`} target="_blank" rel="noopener noreferrer">{text.revision} <code>{release.sourceRevision.slice(0,8)}</code> ↗</a><DownloadCount key={release.version} version={release.version} lang={lang} data={counts}/></div>
        <p className={styles.compatibility} data-release-compatibility={compatibility.hasDetails?'ready':'fallback'}><span data-compatibility-summary>{compatibility.summary ?? text.compatibility}</span><a data-compatibility-link href={compatibility.matrixUrl}>{text.compatibilityDetails} →</a></p>
        <p className={styles.sourceHint}>{mirrored?text.sourceHint:lang==='zh'?'当前提供 GitHub 下载源，官方镜像尚未就绪':lang==='ja'?'現在は GitHub 配布元を利用できます。公式ミラーは準備中です。':lang==='ko'?'현재 GitHub에서 다운로드할 수 있습니다. 공식 미러는 아직 준비 중입니다.':'GitHub download source is available; the official mirror is not ready yet'}</p>

        <div className={styles.variantFilter} role="group" aria-label={text.variantSelect}>
          {(['all', 'full', 'thin'] as const).map(variant => (
            <button
              key={variant}
              type="button"
              data-variant-toggle={variant}
              aria-pressed={selectedVariant === variant}
              onClick={() => setSelectedVariant(variant)}
            >
              {variant === 'all' ? text.allVariants : variant === 'full' ? text.fullVariant : text.thinVariant}
            </button>
          ))}
        </div>

        <div className={styles.variantsContainer}>
          {(selectedVariant === 'all' || selectedVariant === 'full') && (
            <section className={styles.variantColumn} data-variant="full">
              <div className={styles.variantHeader}>
                <div className={styles.variantTitleRow}>
                  <h2>{text.fullVariant}</h2>
                  <span className={styles.variantTag}>Full</span>
                </div>
                <p className={styles.variantDesc}>{text.fullDesc}</p>
              </div>
              <div className={styles.variantCards}>
                {fullInstaller && (
                  <AssetCard
                    key={`full-${fullInstaller.key}`}
                    asset={fullInstaller}
                    source={selectedSource}
                    text={text}
                    lang={lang}
                    counts={countForAsset(counts, fullInstaller)}
                    variant="full"
                    overrideTitle={!isNew ? text.legacyInstaller : text.windows}
                    overrideHint={!isNew ? text.legacyInstallerHint : text.windowsHint}
                    isRecommended={true}
                  />
                )}
                {fullZip && (
                  <AssetCard
                    key={`full-${fullZip.key}`}
                    asset={fullZip}
                    source={selectedSource}
                    text={text}
                    lang={lang}
                    counts={countForAsset(counts, fullZip)}
                    variant="full"
                    overrideTitle={text.full}
                    overrideHint={text.fullHint}
                  />
                )}
              </div>
            </section>
          )}

          {(selectedVariant === 'all' || selectedVariant === 'thin') && (
            <section className={styles.variantColumn} data-variant="thin">
              <div className={styles.variantHeader}>
                <div className={styles.variantTitleRow}>
                  <h2>{text.thinVariant}</h2>
                  <span className={styles.variantTag}>Thin</span>
                </div>
                <p className={styles.variantDesc}>{text.thinDesc}</p>
              </div>
              <div className={styles.variantCards}>
                {thinInstaller && (
                  <AssetCard
                    key={`thin-${thinInstaller.key}`}
                    asset={thinInstaller}
                    source={selectedSource}
                    text={text}
                    lang={lang}
                    counts={countForAsset(counts, thinInstaller)}
                    variant="thin"
                    overrideTitle={!isNew ? text.legacyInstaller : text.windows}
                    overrideHint={!isNew ? text.legacyInstallerHint : text.windowsHint}
                    isRecommended={false}
                  />
                )}
                {thinZip && (
                  <AssetCard
                    key={`thin-${thinZip.key}`}
                    asset={thinZip}
                    source={selectedSource}
                    text={text}
                    lang={lang}
                    counts={countForAsset(counts, thinZip)}
                    variant="thin"
                    overrideTitle={text.thin}
                    overrideHint={text.thinHint}
                  />
                )}
              </div>
            </section>
          )}
        </div>

        {legacyJava && (
          <LegacyJavaExtra
            asset={legacyJava}
            source={selectedSource}
            text={text}
            lang={lang}
            counts={countForAsset(counts, legacyJava)}
          />
        )}

        <p className={styles.developerNote}>
          <span>{text.developerFiles}</span>
          <span aria-hidden="true"> · </span>
          <a href={`https://github.com/turboism/Turboism/releases/tag/${release.tag}`} target="_blank" rel="noopener noreferrer">
            {text.developerFilesHint} ↗
          </a>
        </p>

        <p className={styles.safety}>{text.safety}</p>
        <section className={styles.notes} data-release-notes><h2>{text.notes}</h2>{notes?.fallback && <p data-notes-fallback>{lang==='zh'?'此版本暂无中文说明，显示英文原文':lang==='ko'?'이 버전의 한국어 변경 사항이 아직 없어 영어 원문을 표시합니다.':'このバージョンの日本語訳は未提供のため、英語の原文を表示しています'}</p>}{notes?.text?<pre lang={notes.language} data-notes-language={notes.language}>{notes.text}</pre>:<p>{text.notesFallback}</p>}{release.notesCompareUrl && <a data-notes-compare href={release.notesCompareUrl} target="_blank" rel="noopener noreferrer">{lang==='zh'?'完整变更':lang==='ja'?'すべての変更':lang==='ko'?'전체 변경 사항':'Full changes'} ↗</a>}<a href={release.changelogUrl} target="_blank" rel="noopener noreferrer">{release.tag} ↗</a></section>
      </> : <section className={styles.state} data-release-status={data.status}>
        <p className={styles.stateLabel}>{text[channel]}</p><h2>{data.status==='not_published'?text.empty:text.unavailable}</h2>
        <p>{data.status==='not_published'?text.emptyText:text.unavailableText}</p>
        <div className={styles.stateActions}><button type="button" onClick={()=>void choose(channel,false)}>{text.retry} ↻</button><a href="https://github.com/turboism/Turboism/releases" target="_blank" rel="noopener noreferrer">{text.githubPage} ↗</a></div>
      </section>}
    </div>
    <section className={styles.guide}><div><h2>{text.install}</h2><p>{compatibility.summary ?? text.compatibility}</p><div className={styles.guideLinks}><a href={guide}>{text.guide} →</a><a href={compatibility.matrixUrl ?? DEFAULT_COMPATIBILITY_URL}>{text.compatibilityDetails} →</a></div></div><ol><li>{text.step1}</li><li>{text.step2}</li><li>{text.step3}</li></ol></section>
    <details className={styles.api}><summary>{text.api}<span aria-hidden="true">+</span></summary><p>{text.apiText}</p><div className={styles.apiLinks}><a href={`${API_ORIGIN}/v1/releases/stable.json`}><code>api.turboism.dev/v1/releases/stable.json</code> ↗</a><a href={`${API_ORIGIN}/v1/releases/beta.json`}><code>api.turboism.dev/v1/releases/beta.json</code> ↗</a><a href={`${API_ORIGIN}/v1/releases/nightly.json`}><code>api.turboism.dev/v1/releases/nightly.json</code> ↗</a></div><a href="/download/update-api.md">{text.apiGuide} →</a></details>
  </main><SiteFooter/></div>;
}

function AssetCard({
  asset,
  source,
  text,
  lang,
  counts,
  variant,
  overrideTitle,
  overrideHint,
  isRecommended,
}: {
  asset: DownloadAsset;
  source: SourceId;
  text: DownloadCopy;
  lang: Language;
  counts: FileDownloadCount | null;
  variant: 'full' | 'thin';
  overrideTitle?: string;
  overrideHint?: string;
  isRecommended?: boolean;
}) {
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');
  const fileType = asset.name.endsWith('.exe') ? 'EXE' : asset.name.endsWith('.jar') ? 'JAR' : 'ZIP';
  const href = asset.sources.find(item => item.id === source)?.url ?? asset.sources[0].url;
  async function copy() {
    try {
      await navigator.clipboard.writeText(asset.sha256);
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
  }
  const checksum = source === 'github' ? asset.sources.find(s => s.id === 'github')!.url + '.sha256' : asset.checksum.url;
  const title = overrideTitle ?? (asset.kind.startsWith('windows-installer') ? text.windows : asset.kind === 'full' ? text.full : text.thin);
  const hint = overrideHint ?? (asset.kind.startsWith('windows-installer') ? text.windowsHint : asset.kind === 'full' ? text.fullHint : text.thinHint);
  const showRecommended = Boolean(isRecommended);

  return (
    <article
      data-asset-key={asset.key}
      data-variant={variant}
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
      <a className={styles.download} href={href} aria-label={`${text.download} ${asset.name}`}>
        {text.download}<span aria-hidden="true">↓</span>
      </a>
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

function LegacyJavaExtra({
  asset,
  source,
  text,
  lang,
  counts,
}: {
  asset: DownloadAsset;
  source: SourceId;
  text: DownloadCopy;
  lang: Language;
  counts: FileDownloadCount | null;
}) {
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');
  const href = asset.sources.find(item => item.id === source)?.url ?? asset.sources[0].url;
  async function copy() {
    try {
      await navigator.clipboard.writeText(asset.sha256);
      setCopied('yes');
    } catch {
      setCopied('failed');
    }
  }
  const checksum = source === 'github' ? asset.sources.find(s => s.id === 'github')!.url + '.sha256' : asset.checksum.url;
  return (
    <aside className={styles.legacyExtra} data-legacy-java data-asset-key={asset.key}>
      <div className={styles.legacyExtraTop}>
        <span className={styles.fileType}>JAR</span>
        <strong className={styles.legacyExtraTitle}>{text.java}</strong>
        <span className={styles.fileMeta}>
          <span className={styles.size}>{formatArtifactSize(asset.size)}</span>
          <span aria-hidden="true">·</span>
          <FileDownloadCountLabel data={counts} lang={lang} />
        </span>
      </div>
      <p className={styles.legacyExtraHint}>{text.javaHint}</p>
      <div className={styles.legacyExtraBottom}>
        <a className={styles.legacyDownload} href={href} aria-label={`${text.download} ${asset.name}`}>
          {text.download} <code>{asset.name}</code><span aria-hidden="true">↓</span>
        </a>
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
      </div>
    </aside>
  );
}
