/** Run with: npx tsx scripts/releases/publish.ts --help. No mutation without --publish + exact confirmation. */
import { parseArgs } from 'node:util';
import { createHash } from 'node:crypto';
import { prepareMirror } from './prepare';
import { publishMirror } from './mirror';
import { verifyGithubEvidence } from './github-evidence';
import { isReleaseChannel } from '../../src/lib/releases/version';
import { verifyReleaseAssets } from '../verify-release-assets.mjs';
const {values}=parseArgs({options:{help:{type:'boolean'},publish:{type:'boolean'},channel:{type:'string'},manifest:{type:'string'},dist:{type:'string'},'manifest-sha256':{type:'string'},source:{type:'string'},run:{type:'string'},attempt:{type:'string'},'updated-at':{type:'string'},confirm:{type:'string'}}});
async function main(){
  if(values.help){console.log('Required: --channel stable|beta --manifest release.json --dist directory --manifest-sha256 HEX --source SHA --run ID --attempt N --updated-at UTC_TIMESTAMP\nDefault: validate local bytes only. To publish already released files, add --publish --confirm publish:CHANNEL:VERSION:MANIFEST_SHA256 and configure scoped R2 S3 credentials.');return;}
  const channel=values.channel;if(!isReleaseChannel(channel))throw new Error('Select --channel stable or beta');
  for(const name of ['manifest','dist','manifest-sha256','source','run','attempt','updated-at'] as const)if(!values[name])throw new Error(`Missing --${name}`);
  const plan=await prepareMirror({channel,manifestPath:values.manifest!,dist:values.dist!,expectedManifestSha256:values['manifest-sha256']!,expectedSourceRevision:values.source!,expectedRunId:values.run!,expectedRunAttempt:Number(values.attempt),updatedAt:values['updated-at']!});
  if(!values.publish){console.log(JSON.stringify({mode:'validate-only',channel,version:plan.release.version,pointer:plan.pointer,objects:plan.objects.map(({file,...object})=>({...object,localFile:file}))},null,2));return;}
  if(values.confirm!==`publish:${channel}:${plan.release.version}:${plan.pointer.releaseManifestSha256}`)throw new Error('Exact release publication confirmation is required');
  await verifyGithubEvidence(plan);
  const {r2Store}=await import('./r2-store');
  const result=await publishMirror(plan,r2Store(),async()=>{
    const response=await fetch(plan.pointer.releaseManifest,{redirect:'error',signal:AbortSignal.timeout(30000),headers:{'Cache-Control':'no-cache',Accept:'application/json'}});
    if(!response.ok || !response.headers.get('content-type')?.includes('application/json'))throw new Error(`Public immutable manifest is unavailable: HTTP ${response.status}`);
    const bytes=Buffer.from(await response.arrayBuffer());if(bytes.length>128*1024 || createHash('sha256').update(bytes).digest('hex')!==plan.pointer.releaseManifestSha256)throw new Error('Public immutable manifest digest mismatch');
    await verifyReleaseAssets(plan.pointer.releaseManifest,fetch,channel);
  });
  const response=await fetch(`https://updates.turboism.dev/turboism/channels/${channel}/latest.json`,{redirect:'error',signal:AbortSignal.timeout(30000),cache:'no-store'});
  if(!response.ok)throw new Error(`Pointer was written but public readback failed: HTTP ${response.status}; do not overwrite another publisher`);
  const pointer=await response.json();if(pointer.version!==plan.release.version || pointer.releaseManifestSha256!==plan.pointer.releaseManifestSha256)throw new Error('Pointer readback differs; check edge cache/concurrent publication without overwriting it');
  console.log(JSON.stringify({...result,publicReadback:true}));
}
main().catch(error=>{console.error(error instanceof Error?error.message:String(error));process.exitCode=1;});
