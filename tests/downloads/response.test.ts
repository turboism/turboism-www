import assert from 'node:assert/strict';
import test from 'node:test';
import { createUpdateDocument, respondToUpdate } from '../../src/lib/releases/response';
import { compareVersions } from '../../src/lib/releases/version';
import { parseChannelManifest, parseReleaseManifest, type ChannelDataResult } from '../../src/data/releases';
import { fixture } from './fixtures';
function ready():ChannelDataResult {const f=fixture();const p=parseChannelManifest(f.pointer,'stable');if('status' in p)throw new Error();return{status:'ready',channel:'stable',pointer:p,data:{release:parseReleaseManifest(f.release,p.releaseManifest),counts:{},countsAsOf:null}};}
test('SemVer numeric identifiers compare numerically, stable follows beta, and long versions do not overflow',()=>{
 assert.equal(compareVersions('1.2.3-beta.10','1.2.3-beta.2'),1);
 assert.equal(compareVersions('1.2.3','1.2.3-rc.99'),1);
 assert.equal(compareVersions('1.2.3-beta.1','1.2.4'),-1);
 assert.equal(compareVersions('9007199254740993.0.0','9007199254740992.0.0'),1);
 assert.equal(compareVersions('1.2.3-beta.2','1.2.3-beta.2'),0);
 assert.throws(()=>compareVersions('1.2.3-beta.01','1.2.3'));
});
test('client representation exposes exact file hashes, fixed official mirrors and no invented compatibility',()=>{
 const doc=createUpdateDocument(ready());assert.equal(doc.status,'ready');
 if(doc.status==='ready'){assert.equal(doc.release.assets.length,4);assert.equal(doc.release.assets[0].sha256,'b'.repeat(64));assert.deepEqual(doc.release.assets[0].sources.map(x=>x.id),['updates','github']);assert.equal(doc.release.assets[0].architecture,null);assert.equal(doc.release.version,'1.2.3');}
});
test('GET, HEAD and conditional requests share a deterministic representation',async()=>{
 const first=await respondToUpdate(new Request('https://turboism.dev/api/v1/releases/stable.json'),ready());
 assert.equal(first.status,200);assert.equal(first.headers.get('access-control-allow-origin'),'*');const etag=first.headers.get('etag');assert.ok(etag);
 const second=await respondToUpdate(new Request('https://turboism.dev/api/v1/releases/stable.json',{headers:{'if-none-match':`W/${etag}`}}),ready());assert.equal(second.status,304);assert.equal(await second.text(),'');
 const head=await respondToUpdate(new Request('https://turboism.dev/api/v1/releases/stable.json',{method:'HEAD'}),ready());assert.equal(head.status,200);assert.equal(await head.text(),'');assert.equal(head.headers.get('etag'),etag);
});
test('an upstream challenge never becomes not_published, current version, stale 304 or cached success',async()=>{
 const failed:ChannelDataResult={status:'unavailable',channel:'stable',code:'UPSTREAM_HTTP_403'};
 const r=await respondToUpdate(new Request('https://turboism.dev/api/v1/releases/stable.json',{headers:{'if-none-match':'*'}}),failed);
 assert.equal(r.status,503);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('retry-after'),'60');assert.equal(r.headers.get('etag'),null);
 const doc=await r.json();assert.equal(doc.status,'unavailable');assert.equal(doc.release,null);
});
test('explicit empty beta channel is a successful response with no fabricated version',async()=>{
 const r=await respondToUpdate(new Request('https://turboism.dev/api/v1/releases/beta.json'),{status:'not_published',channel:'beta',updatedAt:'2026-09-01T00:00:00.000Z'});assert.equal(r.status,200);const doc=await r.json();assert.equal(doc.release,null);assert.equal(doc.status,'not_published');
});
