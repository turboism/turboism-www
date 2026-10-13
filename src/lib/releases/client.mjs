import {optionalReleaseNotes} from './release-details.mjs';
/** Read-only client for the independent release API; legacy Updates is never queried. */
export const API_ORIGIN='https://api.turboism.dev';
const REPO='https://github.com/turboism/Turboism';
function require(ok){if(!ok)throw new Error('Invalid release API document');}
function object(value){require(value&&typeof value==='object'&&!Array.isArray(value));return value;}
function date(value){require(typeof value==='string'&&Number.isFinite(Date.parse(value)));return value;}
export function validateCompatibility(value){
 try{
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  if(value.schemaVersion!==undefined&&value.schemaVersion!==1)return null;
  const ce=value.cubismEditor;
  if(!ce||typeof ce!=='object'||Array.isArray(ce))return null;
  const ver=/^5\.\d+\.\d{2}$/;
  const cmp=(a,b)=>{const pa=a.split('.').map(Number),pb=b.split('.').map(Number);return pa[0]-pb[0]||pa[1]-pb[1]||pa[2]-pb[2];};
  if(!Array.isArray(ce.versions)||ce.versions.length<1||ce.versions.length>128)return null;
  if(!ce.versions.every((v,i)=>typeof v==='string'&&ver.test(v)&&(i===0||cmp(ce.versions[i-1],v)<0)))return null;
  if(!Array.isArray(ce.ranges)||ce.ranges.length<1||ce.ranges.length>ce.versions.length)return null;
  const vset=new Set(ce.versions),ranges=[];
  for(const item of ce.ranges){
   if(!item||typeof item!=='object'||Array.isArray(item))return null;
   if(typeof item.from!=='string'||typeof item.to!=='string'||!vset.has(item.from)||!vset.has(item.to)||cmp(item.from,item.to)>0)return null;
   ranges.push({from:item.from,to:item.to});
  }
  if(!Array.isArray(value.platforms)||value.platforms.length<1||value.platforms.length>16)return null;
  if(!value.platforms.every(p=>typeof p==='string'&&p.length<=32&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p))||new Set(value.platforms).size!==value.platforms.length)return null;
  if(typeof value.matrixUrl!=='string'||value.matrixUrl.length>512)return null;
  const url=new URL(value.matrixUrl);
  if(url.origin!=='https://turboism.dev'||url.username!==''||url.password!==''||url.search!==''||url.hash!=='')return null;
  return{cubismEditor:{versions:[...ce.versions],ranges},platforms:[...value.platforms],matrixUrl:url.href};
 }catch{return null;}
}
export function unavailable(channel){return{schemaVersion:1,channel,metadataUrl:`${API_ORIGIN}/v1/releases/${channel}.json`,status:'unavailable',release:null,error:{code:'SYNC_UNAVAILABLE',retryAfterSeconds:60}};}
export function validateUpdateDocument(value,channel){
 require(['stable','beta','nightly'].includes(channel));const d=object(value);require(d.schemaVersion===1&&d.channel===channel);
 if(d.status==='unavailable')return unavailable(channel);
 const common={schemaVersion:1,channel,metadataUrl:`${API_ORIGIN}/v1/releases/${channel}.json`,updatedAt:date(d.updatedAt)};
 if(d.status==='not_published'){require(d.release===null);return{...common,status:'not_published',release:null};}
 require(d.status==='ready');const r=object(d.release);
 const match=typeof r.version==='string'&&r.version.length<=96&&/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/.exec(r.version);
 require(match&&!(match[4]??'').split('.').some(x=>/^0\d+$/.test(x)));
 const declared=!match[4]?'stable':match[4].split('.').includes('nightly')?'nightly':'beta';
 require(declared===channel);
 require(r.channel===channel&&r.tag==='v'+r.version&&/^[a-f0-9]{40}$/.test(r.sourceRevision));
 require(r.buildNumber===null||(Number.isSafeInteger(r.buildNumber)&&r.buildNumber>0));
 require(r.githubReleaseUrl===`${REPO}/releases/tag/${r.tag}`&&r.changelogUrl===r.githubReleaseUrl);
 const isNew=Array.isArray(r.assets)&&r.assets.some(a=>a?.name===`TurboismInstaller-${r.version}-full.exe`||a?.name===`turboism-${r.version}-thin.zip`||a?.kind==='windows-installer-full'||a?.kind==='windows-installer-thin'||a?.kind==='thin');
 const names=isNew
  ?[`TurboismInstaller-${r.version}-full.exe`,`TurboismInstaller-${r.version}-thin.exe`,`turboism-${r.version}-full.zip`,`turboism-${r.version}-thin.zip`]
  :[`TurboismInstaller-${r.version}.exe`,`TurboismInstaller-${r.version}.jar`,`turboism-${r.version}-full.zip`,`turboism-${r.version}-lite.zip`];
 const kinds=isNew
  ?['windows-installer-full','windows-installer-thin','full','thin']
  :['windows-installer','java-installer','full','lite'];
 const variants=isNew
  ?['full','thin','full','thin']
  :[null,null,'full','thin'];
 const platforms=isNew
  ?['windows','windows',null,null]
  :['windows',null,null,null];
 const root=`${REPO}/releases/download/${r.tag}/`;
 function artifact(value,name){const a=object(value);require(a.name===name&&Number.isSafeInteger(a.size)&&a.size>0&&a.size<=2**31&&/^[a-f0-9]{64}$/.test(a.sha256));const key=`files/${a.sha256}/${name}`;require(a.key===key&&(a.url===root+name||a.url===`${API_ORIGIN}/${key}`));return{name,key,url:a.url,sha256:a.sha256,size:a.size,mediaType:name.endsWith('.zip')?'application/zip':'application/octet-stream'};}
 require(Array.isArray(r.assets)&&r.assets.length===4);
 const assets=names.map((name,i)=>{
  const a=r.assets.find(x=>x?.name===name),base=artifact(a,name);
  require(a.kind===kinds[i]);
  if(isNew){
   require(a.variant===variants[i]);
  }else{
   require(a.variant===undefined||a.variant===null||a.variant===variants[i]);
  }
  require(a.platform===undefined||a.platform===platforms[i]);
  require(a.architecture===undefined||a.architecture===null);
  require(Array.isArray(a.sources)&&a.sources.length>=1&&a.sources.length<=2);
  const ids=new Set();
  const sources=a.sources.map(source=>{
   require(source&&['official','github'].includes(source.id)&&!ids.has(source.id));
   ids.add(source.id);
   const url=source.id==='github'?root+name:`${API_ORIGIN}/${base.key}`;
   require(source.url===url);
   return{id:source.id,url};
  });
  require(ids.has('github'));
  return{...base,kind:a.kind,variant:variants[i],platform:platforms[i],architecture:null,sources,checksum:artifact(a.checksum,name+'.sha256')};
 });
 require(typeof r.notes==='string'&&r.notes.length<=24000);
 return{...common,status:'ready',release:{version:r.version,tag:r.tag,channel,buildNumber:r.buildNumber,sourceRevision:r.sourceRevision,publishedAt:date(r.publishedAt),githubReleaseUrl:r.githubReleaseUrl,changelogUrl:r.changelogUrl,notes:r.notes,...optionalReleaseNotes(r),compatibility:validateCompatibility(r.compatibility),assets}};
}
export async function loadUpdateDocument(channel,fetcher=fetch,signal){
 try{
  const response=await fetcher(`${API_ORIGIN}/v1/releases/${channel}.json`,{headers:{Accept:'application/json'},redirect:'error',cache:'no-store',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(20000)]):AbortSignal.timeout(20000)});
  if(!response.ok||!response.headers.get('content-type')?.includes('application/json')||!response.body)return unavailable(channel);
  const reader=response.body.getReader();let size=0;const chunks=[];
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>128*1024){await reader.cancel();throw new Error('Oversized update document');}chunks.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  return validateUpdateDocument(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),channel);
 }catch{return unavailable(channel);}
}
export function formatArtifactSize(bytes){return bytes<1000000?`${Math.round(bytes/1000)} kB`:`${(bytes/1000000).toFixed(1)} MB`;}
