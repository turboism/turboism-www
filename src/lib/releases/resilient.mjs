import {loadUpdateDocument} from './client.mjs';
const DAY_MS=24*60*60*1000;
/** Transport-level failures that say nothing about the content; anything else (e.g. INVALID_RESPONSE) must fail closed. */
const FALLBACK_CODES=new Set(['TIMEOUT','NETWORK','HTTP_ERROR','BLOCKED','SYNC_UNAVAILABLE']);
/**
 * Wraps a loader so a transient failure serves the last verified `ready` document (stale-while-error).
 * Only documents that already passed validation are remembered, and they expire after `maxStaleMs`.
 * A response that fails validation clears the remembered document: invalid data is never papered over.
 */
export function createResilientLoader({load=loadUpdateDocument,now=Date.now,maxStaleMs=DAY_MS}={}){
 const lastGood=new Map();
 return async function loadResilient(channel,fetcher,signal){
  const document=await load(channel,fetcher,signal);
  if(document.status==='ready'){lastGood.set(channel,{document,at:now()});return document;}
  if(document.status!=='unavailable'){lastGood.delete(channel);return document;}
  const previous=lastGood.get(channel);
  if(!FALLBACK_CODES.has(document.error.code)){if(document.error.code!=='ABORTED')lastGood.delete(channel);return document;}
  if(!previous)return document;
  if(now()-previous.at>maxStaleMs){lastGood.delete(channel);return document;}
  console.warn(`[releases] ${channel} serving last verified release ${previous.document.release.version} after ${document.error.code}`);
  return previous.document;
 };
}
export const loadUpdateDocumentResilient=createResilientLoader();
