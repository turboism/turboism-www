import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp,writeFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { fixture } from './fixtures';
import { prepareMirror } from '../../scripts/releases/prepare';
const sha=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
test('reviewed manifest identity and every local byte and sidecar are verified before publication',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'mirror-'));
 try {
  const f=fixture('1.2.3-beta.1','beta');
  for(const a of f.release.assets){const bytes=a.name.endsWith('.sha256')?Buffer.from(`${sha('payload')}  ${a.name.slice(0,-7)}\n`):Buffer.from('payload');a.sha256=sha(bytes);a.size=bytes.length;await writeFile(join(dir,a.name),bytes);}
  const text=JSON.stringify(f.release);await writeFile(join(dir,'release.json'),text);
  const options={channel:'beta' as const,manifestPath:join(dir,'release.json'),dist:dir,expectedManifestSha256:sha(text),expectedSourceRevision:f.release.sourceRevision,expectedRunId:'123',expectedRunAttempt:1,updatedAt:'2026-09-09T00:00:00.000Z'};
  const plan=await prepareMirror(options);assert.equal(plan.objects.length,9);assert.equal(plan.pointer.channel,'beta');
  await assert.rejects(()=>prepareMirror({...options,expectedManifestSha256:'0'.repeat(64)}),/digest/);
  await assert.rejects(()=>prepareMirror({...options,expectedSourceRevision:'0'.repeat(40)}),/identity/);
  await writeFile(join(dir,f.release.assets[0].name),'changed');await assert.rejects(()=>prepareMirror(options),/mismatch/);
 } finally{await rm(dir,{recursive:true,force:true});}
});
