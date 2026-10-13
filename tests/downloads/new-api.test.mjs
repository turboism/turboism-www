import test from 'node:test';import assert from 'node:assert/strict';
import { validateUpdateDocument, loadUpdateDocument, API_ORIGIN } from '../../src/lib/releases/client.mjs';
import { readFileSync } from 'node:fs';
function ready(){const version='1.2.3',tag='v'+version,root=`https://github.com/turboism/Turboism/releases/download/${tag}/`,names=[`TurboismInstaller-${version}.exe`,`TurboismInstaller-${version}.jar`,`turboism-${version}-full.zip`,`turboism-${version}-lite.zip`];const asset=(name)=>({name,key:`files/${'a'.repeat(64)}/${name}`,url:root+name,size:1234,sha256:'a'.repeat(64),mediaType:'application/octet-stream'});return{schemaVersion:1,channel:'stable',status:'ready',updatedAt:new Date().toISOString(),release:{version,tag,channel:'stable',buildNumber:null,sourceRevision:'b'.repeat(40),publishedAt:'2026-09-01T00:00:00Z',githubReleaseUrl:`https://github.com/turboism/Turboism/releases/tag/${tag}`,changelogUrl:`https://github.com/turboism/Turboism/releases/tag/${tag}`,notes:'Notes',assets:names.map((name,i)=>({...asset(name),kind:['windows-installer','java-installer','full','lite'][i],sources:[{id:'github',url:root+name}],checksum:asset(name+'.sha256')}))}};}
test('new API serves historical releases without inventing build numbers or mirrors',()=>{const r=validateUpdateDocument(ready(),'stable');assert.equal(r.release.buildNumber,null);assert.deepEqual(r.release.assets[0].sources.map(x=>x.id),['github']);assert.equal(API_ORIGIN,'https://api.turboism.dev');});
test('invalid digest, unsafe source and mismatched channels are rejected',()=>{for(const mutate of [r=>r.release.assets[0].sha256='wrong',r=>r.release.assets[0].sources[0].url='https://updates.turboism.dev/a',r=>r.release.channel='beta',r=>r.release.buildNumber=0,r=>r.release.assets.pop()]){const r=ready();mutate(r);assert.throws(()=>validateUpdateDocument(r,'stable'));}});
test('load only calls new API and failures remain unavailable',async()=>{const calls=[];const value=await loadUpdateDocument('stable',async url=>{calls.push(url);return new Response(JSON.stringify(ready()),{headers:{'Content-Type':'application/json'}});});assert.equal(value.status,'ready');assert.deepEqual(calls,['https://api.turboism.dev/v1/releases/stable.json']);assert.equal((await loadUpdateDocument('beta',async()=>new Response('bad',{status:500}))).status,'unavailable');});
test('website presentation and server route never import the legacy resolver',()=>{for(const f of ['src/app/download/page.tsx','src/components/download-page.tsx'])assert.doesNotMatch(readFileSync(f,'utf8'),/updates\.turboism\.dev|@\/data\/releases/);});
test('compatibility field accepts valid turboism.dev metadata and safely rejects malformed values',()=>{
 const valid={cubismEditor:{versions:['5.2.03','5.3.02','5.3.03'],ranges:[{from:'5.2.03',to:'5.2.03'},{from:'5.3.02',to:'5.3.03'}]},platforms:['windows-x64'],matrixUrl:'https://turboism.dev/docs/use/compatibility'};
 const withCompat=ready();withCompat.release.compatibility=valid;
 assert.deepEqual(validateUpdateDocument(withCompat,'stable').release.compatibility,valid);
 assert.equal(validateUpdateDocument(ready(),'stable').release.compatibility,null);
 for(const bad of [{...valid,matrixUrl:'http://turboism.dev/docs/use/compatibility'},{...valid,matrixUrl:'https://github.com/turboism/Turboism'},{...valid,platforms:[]},{...valid,cubismEditor:{versions:['bad'],ranges:[{from:'bad',to:'bad'}]}}]){
  const doc=ready();doc.release.compatibility=bad;
  assert.equal(validateUpdateDocument(doc,'stable').release.compatibility,null);
 }
});
