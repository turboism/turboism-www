import { parseChannelManifest, type ReleaseManifest, type ChannelManifest, type ReleaseChannel } from '../../src/data/releases';
import { compareVersions } from '../../src/lib/releases/version';
export interface MirrorObject { key:string; size:number; sha256:string; mediaType:string; file:string }
export interface MirrorStore {
  inspect(key:string):Promise<{size:number;sha256:string;etag:string;json?:unknown}|null>;
  putImmutable(object:MirrorObject):Promise<void>;
  compareAndSwap(key:string,text:string,expectedEtag:string|null):Promise<void>;
}
export interface MirrorPlan {channel:ReleaseChannel;release:ReleaseManifest;pointer:ChannelManifest;objects:MirrorObject[]}
/** A store must enforce create-only object writes and compare-and-swap pointer writes. */
export async function publishMirror(plan:MirrorPlan,store:MirrorStore,verifyPublic:()=>Promise<void>) {
  const key=`turboism/channels/${plan.channel}/latest.json`;
  const current=await store.inspect(key);
  let identical=false;
  if(current) {
    const pointer=parseChannelManifest(current.json,plan.channel);
    if(!('status' in pointer)) {
      const order=compareVersions(pointer.version,plan.release.version);
      if(order>0)throw new Error('Refusing to downgrade a published channel');
      if(order===0 && pointer.releaseManifestSha256!==plan.pointer.releaseManifestSha256)throw new Error('Same version cannot identify different release bytes');
      identical=order===0;
    }
  }
  for(const object of plan.objects) {
    const existing=await store.inspect(object.key);
    if(existing) {if(existing.sha256!==object.sha256 || existing.size!==object.size)throw new Error(`Immutable conflict: ${object.key}`);}
    else {
      await store.putImmutable(object);
      const saved=await store.inspect(object.key);
      if(!saved || saved.sha256!==object.sha256 || saved.size!==object.size)throw new Error(`Uploaded object verification failed: ${object.key}`);
    }
  }
  // Includes unauthenticated manifest digest, full file hashes and Range checks.
  await verifyPublic();
  if(!identical)await store.compareAndSwap(key,JSON.stringify(plan.pointer)+'\n',current?.etag??null);
  return {channel:plan.channel,version:plan.release.version,promoted:!identical};
}
