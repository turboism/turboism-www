import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat,readFile } from 'node:fs/promises';
import { resolve,join } from 'node:path';
import { parseReleaseManifest,parseChannelManifest,type ReleaseChannel,type ChannelManifest } from '../../src/data/releases';
import type { MirrorPlan,MirrorObject } from './mirror';
const digest=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
export interface PrepareOptions {channel:ReleaseChannel;manifestPath:string;dist:string;expectedManifestSha256:string;expectedSourceRevision:string;expectedRunId:string;expectedRunAttempt:number;updatedAt:string}
export async function prepareMirror(o:PrepareOptions):Promise<MirrorPlan> {
  const manifestPath=resolve(o.manifestPath),stat=await lstat(manifestPath);
  if(!stat.isFile() || stat.isSymbolicLink() || stat.size>128*1024)throw new Error('Invalid reviewed manifest file');
  const bytes=await readFile(manifestPath),sha256=digest(bytes);
  if(sha256!==o.expectedManifestSha256)throw new Error('Reviewed manifest digest mismatch');
  const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  const release=parseReleaseManifest(value,`https://updates.turboism.dev/turboism/releases/${value.version}/release.json`,o.channel);
  if(release.sourceRevision!==o.expectedSourceRevision || release.provenance.runId!==o.expectedRunId || release.provenance.runAttempt!==o.expectedRunAttempt)throw new Error('Reviewed candidate identity mismatch');
  const objects:MirrorObject[]=[];
  for(const asset of release.assets) {
    const file=join(resolve(o.dist),asset.name),s=await lstat(file);
    if(!s.isFile() || s.isSymbolicLink() || s.size!==asset.size || s.size>2*1024*1024*1024)throw new Error(`Asset file mismatch: ${asset.name}`);
    const hash=createHash('sha256');for await(const chunk of createReadStream(file))hash.update(chunk);
    if(hash.digest('hex')!==asset.sha256)throw new Error(`Asset SHA-256 mismatch: ${asset.name}`);
    objects.push({...asset,file});
  }
  for(const asset of release.assets.filter(a=>!a.name.endsWith('.sha256'))) {
    const sidecar=release.assets.find(a=>a.name===asset.name+'.sha256')!;
    if(sidecar.size>4096)throw new Error('Invalid checksum sidecar size');
    const text=(await readFile(join(resolve(o.dist),sidecar.name),'utf8')).trim();
    if(text!==`${asset.sha256}  ${asset.name}` && text!==`${asset.sha256} *${asset.name}`)throw new Error(`Checksum sidecar mismatch: ${asset.name}`);
  }
  objects.push({key:`turboism/releases/${release.version}/release.json`,file:manifestPath,sha256,size:bytes.length,mediaType:'application/json'});
  const pointer=parseChannelManifest({schemaVersion:2,channel:o.channel,version:release.version,releaseManifest:`https://updates.turboism.dev/turboism/releases/${release.version}/release.json`,releaseManifestSha256:sha256,updatedAt:o.updatedAt},o.channel) as ChannelManifest;
  return {channel:o.channel,release,pointer,objects};
}
