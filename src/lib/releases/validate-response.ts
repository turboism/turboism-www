import { parseChannelManifest, parseReleaseManifest, type ReleaseChannel } from '../../data/releases';
import { createUpdateDocument, type UpdateDocument } from './response';
/** Reconstruct canonical URLs instead of trusting arbitrary links in a client response. */
export function validateUpdateDocument(value: unknown, channel: ReleaseChannel): UpdateDocument {
  if(!value || typeof value!=='object')throw new Error('Invalid update document');
  const doc=value as Record<string,unknown>;
  if(doc.schemaVersion!==1 || doc.channel!==channel)throw new Error('Wrong schema or channel');
  if(doc.status==='unavailable') {
    const error=doc.error as {code?:unknown}|null;
    const code=error && typeof error.code==='string' && /^[A-Z0-9_]{1,64}$/.test(error.code)?error.code:'METADATA_UNAVAILABLE';
    return createUpdateDocument({status:'unavailable',channel,code});
  }
  if(doc.status==='not_published') {
    const p=parseChannelManifest({schemaVersion:2,channel,status:'not_published',updatedAt:doc.updatedAt},channel);
    return createUpdateDocument({status:'not_published',channel,updatedAt:p.updatedAt});
  }
  if(doc.status!=='ready' || !doc.release || typeof doc.release!=='object')throw new Error('Invalid release');
  const r=doc.release as Record<string,unknown>;
  const manifest=r.manifest as {url?:unknown;sha256?:unknown}|null;
  const pointer=parseChannelManifest({schemaVersion:2,channel,version:r.version,releaseManifest:manifest?.url,releaseManifestSha256:manifest?.sha256,updatedAt:doc.updatedAt},channel);
  if('status' in pointer || !Array.isArray(r.assets))throw new Error('Invalid assets');
  const fields=['name','key','url','mediaType','size','sha256'];
  const assets=r.assets.flatMap((item:Record<string,unknown>)=>[Object.fromEntries(fields.map(key=>[key,item[key]])),item.checksum]);
  const release=parseReleaseManifest({schemaVersion:2,product:'turboism',version:r.version,tag:r.tag,sourceRevision:r.sourceRevision,publishedAt:r.publishedAt,githubReleaseUrl:r.githubReleaseUrl,changelogUrl:r.changelogUrl,provenance:r.provenance,assets},pointer.releaseManifest,channel);
  return createUpdateDocument({status:'ready',channel,pointer,data:{release,counts:{},countsAsOf:null,notes:typeof r.notes==='string' && r.notes.length<=24000?r.notes:null}});
}
