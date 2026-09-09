import assert from 'node:assert/strict';
import test from 'node:test';
import * as releases from '../../src/data/releases';

import { fixture } from './fixtures';
const origin='https://updates.turboism.dev';

test('beta pointers and prerelease manifests are allowed only when beta is explicitly selected',()=>{
 const f=fixture('1.2.3-beta.10','beta');
 assert.equal(typeof releases.parseChannelManifest,'function');
 assert.equal(releases.parseChannelManifest(f.pointer,'beta').channel,'beta');
 assert.equal(releases.parseReleaseManifest(f.release,f.pointer.releaseManifest,'beta').version,'1.2.3-beta.10');
 assert.throws(()=>releases.parseStableChannelManifest(f.pointer));
 assert.throws(()=>releases.parseReleaseManifest(f.release,f.pointer.releaseManifest));
 assert.throws(()=>releases.parseChannelManifest(fixture().pointer,'beta'));
});
test('stable keeps its original eight-asset and strict provenance checks',()=>{
 const f=fixture();assert.equal(releases.parseReleaseManifest(f.release,f.pointer.releaseManifest).assets.length,8);
 assert.throws(()=>releases.parseReleaseManifest({...f.release,assets:f.release.assets.slice(1)},f.pointer.releaseManifest));
 assert.throws(()=>releases.parseChannelManifest({...f.pointer,unexpected:true},'stable'));
 assert.throws(()=>releases.parseReleaseManifest({...f.release,provenance:{...f.release.provenance,repository:'other/repo'}},f.pointer.releaseManifest));
});
test('explicit unpublished marker is supported without fabricating a version',()=>{
 const p={schemaVersion:2,channel:'beta',status:'not_published',updatedAt:'2026-09-01T00:00:00.000Z'};
 assert.deepEqual(releases.parseChannelManifest(p,'beta'),p);
 assert.throws(()=>releases.parseChannelManifest({...p,version:'1.0.0'},'beta'));
});
test('all prerelease identifiers follow SemVer and stable rejects prereleases',()=>{
 for(const version of ['1.2.3-beta.01','1.2.3-','01.2.3-beta.1','1.2.3-beta..2']){const f=fixture(version,'beta');assert.throws(()=>releases.parseChannelManifest(f.pointer,'beta'));}
 const f=fixture('1.2.3-beta.1');assert.throws(()=>releases.parseStableChannelManifest(f.pointer));
});
test('runtime loader reports 403, missing data and tampering as unavailable, not unpublished',async t=>{
 const f=fixture();
 for(const mode of ['403','404','bad-hash','html']){
  t.mock.method(globalThis,'fetch',async (input:RequestInfo|URL)=>{
   if(mode==='403'||mode==='404')return new Response('blocked',{status:Number(mode)});
   if(String(input).includes('/channels/'))return new Response(JSON.stringify(f.pointer),{headers:{'content-type':'application/json'}});
   return new Response(mode==='html'?'<html>challenge</html>':f.json+' ',{headers:{'content-type':mode==='html'?'text/html':'application/json'}});
  });
  const r=await releases.loadReleaseChannel('stable');assert.equal(r.status,'unavailable');t.mock.restoreAll();
 }
});
test('valid metadata is served, count failure does not remove releases, and requested channel URL is used',async t=>{
 const f=fixture('1.2.3-beta.2','beta');const seen:string[]=[];
 t.mock.method(globalThis,'fetch',async (input:RequestInfo|URL)=>{const url=String(input);seen.push(url);if(url.includes('/channels/'))return new Response(JSON.stringify(f.pointer),{headers:{'content-type':'application/json'}});if(url.endsWith('/release.json'))return new Response(f.json,{headers:{'content-type':'application/json'}});return new Response('not available',{status:503});});
 const r=await releases.loadReleaseChannel('beta');assert.equal(r.status,'ready');if(r.status==='ready'){assert.equal(r.data.release.version,'1.2.3-beta.2');assert.deepEqual(r.data.counts,{});}
 assert.equal(seen[0],origin+'/turboism/channels/beta/latest.json');
});
