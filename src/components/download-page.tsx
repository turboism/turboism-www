'use client';
import { useEffect, useRef, useState } from 'react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { persistLanguage, type Language } from '@/lib/i18n';
import type { ReleaseChannel } from '@/lib/releases/version';
import { formatArtifactSize } from '@/data/releases';
import type { DownloadAsset, UpdateDocument } from '@/lib/releases/response';
import { downloadCopy, type DownloadCopy } from './download-copy';
import styles from './download-page.module.css';
export function DownloadPageView({ initial, initialLocale }: { initial: UpdateDocument; initialLocale: Language }) {
  const [lang, setLang] = useState(initialLocale), [channel, setChannel] = useState<ReleaseChannel>(initial.channel);
  const [data, setData] = useState<UpdateDocument>(initial), [busy, setBusy] = useState(false);
  const [source, setSource] = useState<'updates'|'github'>('updates');
  const pending = useRef<AbortController|null>(null), sequence = useRef(0);
  const text = downloadCopy[lang];
  useEffect(() => () => pending.current?.abort(), []);
  function changeLanguage(next:Language) { setLang(next); persistLanguage(next); }
  async function choose(next:ReleaseChannel, updateHistory=true) {
    pending.current?.abort(); const controller = new AbortController(); pending.current = controller;
    const request = ++sequence.current;
    setChannel(next); setBusy(true);
    if(updateHistory) window.history.pushState(null,'',next==='stable'?'/download':'/download?channel=beta');
    try {
      const response = await fetch(`/api/v1/releases/${next}.json`,{signal:controller.signal,cache:'no-store',headers:{Accept:'application/json'}});
      if(!response.headers.get('content-type')?.includes('application/json')) throw new Error('Not JSON');
      const value:unknown=await response.json();
      const { validateUpdateDocument } = await import('@/lib/releases/validate-response');
      const parsed = validateUpdateDocument(value,next);
      if(request===sequence.current) setData(parsed);
    } catch {
      if(!controller.signal.aborted && request===sequence.current) setData({schemaVersion:1,channel:next,metadataUrl:`https://updates.turboism.dev/turboism/channels/${next}/latest.json`,status:'unavailable',release:null,error:{code:'NETWORK_ERROR',retryAfterSeconds:60}});
    } finally { if(request===sequence.current) setBusy(false); }
  }
  useEffect(()=>{
    const back=()=>{window.location.reload();}; // Restore server-verified state on browser history navigation.
    window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back);
  },[]);
  const release=!busy && data.channel===channel && data.status==='ready'?data.release:null;
  const guide=`/docs/${lang}/use/overview`;
  return <div className={styles.site}><SiteHeader lang={lang} setLang={changeLanguage}/><main className={styles.main}>
    <section className={styles.hero}><p className={styles.eyebrow}>{text.eyebrow}</p><h1>{text.title}</h1><p className={styles.intro}>{text.intro}</p></section>
    <div className={styles.controls}>
      <div className={styles.channels} role="group" aria-label={text.channel}>{(['stable','beta'] as const).map(value=><button key={value} type="button" data-channel={value} aria-pressed={channel===value} onClick={()=>void choose(value)}><span>{text[value]}</span><small>{text[value==='stable'?'stableHint':'betaHint']}</small></button>)}</div>
      {release && <label className={styles.source}>{text.source}<select value={source} onChange={e=>setSource(e.target.value==='github'?'github':'updates')}><option value="updates">{text.official}</option><option value="github">{text.github}</option></select></label>}
    </div>
    {channel==='beta' && <p className={styles.warning}>{text.betaWarning}</p>}
    <div aria-busy={busy} aria-live="polite" className={styles.results}>
      {busy ? <div className={styles.state}><span className={styles.loader} aria-hidden="true"/><h2>{text.loading}</h2></div> : release ? <>
        <div className={styles.releaseMeta}><strong>{text.version} {release.version}</strong><span>{text.published} {new Intl.DateTimeFormat(lang==='zh'?'zh-CN':lang,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(release.publishedAt))} UTC</span><a href={`https://github.com/turboism/Turboism/commit/${release.sourceRevision}`} target="_blank" rel="noopener noreferrer">{text.revision} <code>{release.sourceRevision.slice(0,8)}</code> ↗</a></div>
        <p className={styles.sourceHint}>{text.sourceHint}</p>
        <div className={styles.grid}>{[...release.assets].sort((a,b)=>['windows-installer','full','java-installer','lite'].indexOf(a.kind)-['windows-installer','full','java-installer','lite'].indexOf(b.kind)).map(asset=><AssetCard key={asset.key} asset={asset} source={source} text={text}/>)}</div>
        <p className={styles.safety}>{text.safety}</p>
        <section className={styles.notes}><h2>{text.notes}</h2>{release.notes?<pre>{release.notes}</pre>:<p>{text.notesFallback}</p>}<a href={release.changelogUrl} target="_blank" rel="noopener noreferrer">{release.tag} ↗</a></section>
      </> : <section className={styles.state} data-release-status={data.status}>
        <p className={styles.stateLabel}>{text[channel]}</p><h2>{data.status==='not_published'?text.empty:text.unavailable}</h2>
        <p>{data.status==='not_published'?text.emptyText:data.status==='unavailable' && data.error.code==='UPSTREAM_HTTP_403'?text.blocked:text.unavailableText}</p>
        <div className={styles.stateActions}><button type="button" onClick={()=>void choose(channel,false)}>{text.retry} ↻</button><a href="https://github.com/turboism/Turboism/releases" target="_blank" rel="noopener noreferrer">{text.githubPage} ↗</a></div>
      </section>}
    </div>
    <section className={styles.guide}><div><h2>{text.install}</h2><p>{text.compatibility}</p><a href={guide}>{text.guide} →</a></div><ol><li>{text.step1}</li><li>{text.step2}</li><li>{text.step3}</li></ol></section>
    <details className={styles.api}><summary>{text.api}<span aria-hidden="true">+</span></summary><p>{text.apiText}</p><div className={styles.apiLinks}><a href="/api/v1/releases/stable.json"><code>/api/v1/releases/stable.json</code> ↗</a><a href="/api/v1/releases/beta.json"><code>/api/v1/releases/beta.json</code> ↗</a></div><a href="/download/update-api.md">{text.apiGuide} →</a></details>
  </main><SiteFooter/></div>;
}
function AssetCard({asset,source,text}:{asset:DownloadAsset;source:'updates'|'github';text:DownloadCopy}) {
  const [copied,setCopied]=useState<'no'|'yes'|'failed'>('no');
  const label=({'windows-installer':'windows','java-installer':'java',full:'full',lite:'lite'} as const)[asset.kind];
  const href=asset.sources.find(item=>item.id===source)?.url;
  async function copy(){try{await navigator.clipboard.writeText(asset.sha256);setCopied('yes');}catch{setCopied('failed');}}
  const checksum=source==='github'?asset.sources.find(s=>s.id==='github')!.url+'.sha256':asset.checksum.url;
  return <article className={`${styles.card} ${asset.kind==='windows-installer'?styles.featured:''}`}>
    <div className={styles.cardTop}><span className={styles.fileType}>{asset.kind==='windows-installer'?'EXE':asset.kind==='java-installer'?'JAR':'ZIP'}</span>{asset.kind==='windows-installer' && <span className={styles.recommended}>{text.recommended}</span>}<span className={styles.size}>{formatArtifactSize(asset.size)}</span></div>
    <h2>{text[label]}</h2><p>{text[`${label}Hint`]}</p><a className={styles.download} href={href} aria-label={`${text.download} ${asset.name}`}>{text.download}<span aria-hidden="true">↓</span></a>
    <details className={styles.integrity}><summary>{text.integrity}</summary><code className={styles.filename}>{asset.name}</code><code className={styles.hash}>{asset.sha256}</code><div><button type="button" onClick={()=>void copy()}>{copied==='yes'?text.copied:copied==='failed'?text.copyFailed:text.copy}</button><a href={checksum}>{text.checksum} ↗</a></div></details>
  </article>;
}
