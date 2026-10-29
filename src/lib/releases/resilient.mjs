import {loadUpdateDocument} from './client.mjs';
const DAY_MS=24*60*60*1000;
/**
 * Wraps a loader so a transient failure serves the last verified `ready` document (stale-while-error).
 * Only documents that already passed validation are remembered, and they expire after `maxStaleMs`.
 */
export function createResilientLoader({load=loadUpdateDocument,now=Date.now,maxStaleMs=DAY_MS}={}){
 const lastGood=new Map();
 return async function loadResilient(channel,fetcher,signal){
  const document=await load(channel,fetcher,signal);
  if(document.status==='ready'){lastGood.set(channel,{document,at:now()});return document;}
  if(document.status!=='unavailable'){lastGood.delete(channel);return document;}
  const previous=lastGood.get(channel);
  if(!previous||document.error.code==='ABORTED')return document;
  if(now()-previous.at>maxStaleMs){lastGood.delete(channel);return document;}
  console.warn(`[releases] ${channel} serving last verified release ${previous.document.release.version} after ${document.error.code}`);
  return previous.document;
 };
}
export const loadUpdateDocumentResilient=createResilientLoader();
