import test from 'node:test';import assert from 'node:assert/strict';
import { validateUpdateDocument, loadUpdateDocument, API_ORIGIN } from '../../src/lib/releases/client.mjs';
import { readFileSync } from 'node:fs';

function legacyDoc(){
  const version='1.2.3',tag='v'+version,root=`https://github.com/turboism/Turboism/releases/download/${tag}/`,names=[`TurboismInstaller-${version}.exe`,`TurboismInstaller-${version}.jar`,`turboism-${version}-full.zip`,`turboism-${version}-lite.zip`];
  const asset=(name)=>({name,key:`files/${'a'.repeat(64)}/${name}`,url:root+name,size:1234,sha256:'a'.repeat(64),mediaType:'application/octet-stream'});
  return{schemaVersion:1,channel:'stable',status:'ready',updatedAt:new Date().toISOString(),release:{version,tag,channel:'stable',buildNumber:null,sourceRevision:'b'.repeat(40),publishedAt:'2026-09-01T00:00:00Z',githubReleaseUrl:`https://github.com/turboism/Turboism/releases/tag/${tag}`,changelogUrl:`https://github.com/turboism/Turboism/releases/tag/${tag}`,notes:'Notes',assets:names.map((name,i)=>({...asset(name),kind:['windows-installer','java-installer','full','lite'][i],sources:[{id:'github',url:root+name}],checksum:asset(name+'.sha256')}))}};
}

function newDoc(channel='beta'){
  const version='0.67.0-beta.3',tag='v'+version,root=`https://github.com/turboism/Turboism/releases/download/${tag}/`,names=[`TurboismInstaller-${version}-full.exe`,`TurboismInstaller-${version}-thin.exe`,`turboism-${version}-full.zip`,`turboism-${version}-thin.zip`];
  const kinds=['windows-installer-full','windows-installer-thin','full','thin'];
  const variants=['full','thin','full','thin'];
  const asset=(name)=>({name,key:`files/${'a'.repeat(64)}/${name}`,url:root+name,size:5678,sha256:'a'.repeat(64),mediaType:name.endsWith('.zip')?'application/zip':'application/octet-stream'});
  return{schemaVersion:1,channel,status:'ready',updatedAt:new Date().toISOString(),release:{version,tag,channel,buildNumber:10428,sourceRevision:'c'.repeat(40),publishedAt:'2026-09-15T00:00:00Z',githubReleaseUrl:`https://github.com/turboism/Turboism/releases/tag/${tag}`,changelogUrl:`https://github.com/turboism/Turboism/releases/tag/${tag}`,notes:'Notes for 0.67.0-beta.3',assets:names.map((name,i)=>({...asset(name),kind:kinds[i],variant:variants[i],sources:[{id:'github',url:root+name}],checksum:asset(name+'.sha256')}))}};
}

test('new API serves historical releases without inventing build numbers or mirrors',()=>{
  const r=validateUpdateDocument(legacyDoc(),'stable');
  assert.equal(r.release.buildNumber,null);
  assert.deepEqual(r.release.assets[0].sources.map(x=>x.id),['github']);
  assert.equal(API_ORIGIN,'https://api.turboism.dev');
  assert.deepEqual(r.release.assets.map(a=>a.kind),['windows-installer','java-installer','full','lite']);
  assert.deepEqual(r.release.assets.map(a=>a.variant),[null,null,'full','thin']);
  assert.deepEqual(r.release.assets.map(a=>a.platform),['windows',null,null,null]);
});

test('new release shape validates kinds, variants, and platforms strictly',()=>{
  const r=validateUpdateDocument(newDoc(),'beta');
  assert.equal(r.release.version,'0.67.0-beta.3');
  assert.equal(r.release.buildNumber,10428);
  assert.deepEqual(r.release.assets.map(a=>a.kind),['windows-installer-full','windows-installer-thin','full','thin']);
  assert.deepEqual(r.release.assets.map(a=>a.variant),['full','thin','full','thin']);
  assert.deepEqual(r.release.assets.map(a=>a.platform),['windows','windows',null,null]);
});

test('new release shape rejects missing or malformed variant fields',()=>{
  for(const mutate of [
    d=>delete d.release.assets[0].variant,
    d=>d.release.assets[0].variant=null,
    d=>d.release.assets[0].variant='thin',
    d=>d.release.assets[1].variant='full',
    d=>d.release.assets[2].variant='wrong',
    d=>d.release.assets[3].variant=123,
    d=>d.release.assets[0].kind='windows-installer',
  ]){
    const d=newDoc();
    mutate(d);
    assert.throws(()=>validateUpdateDocument(d,'beta'));
  }
});

test('legacy release shape rejects malformed variant fields but accepts null/undefined',()=>{
  const withVariants=legacyDoc();
  withVariants.release.assets[0].variant=null;
  withVariants.release.assets[1].variant=null;
  withVariants.release.assets[2].variant='full';
  withVariants.release.assets[3].variant='thin';
  const r=validateUpdateDocument(withVariants,'stable');
  assert.deepEqual(r.release.assets.map(a=>a.variant),[null,null,'full','thin']);

  for(const mutate of [
    d=>d.release.assets[0].variant='full',
    d=>d.release.assets[1].variant='thin',
    d=>d.release.assets[2].variant='wrong',
    d=>d.release.assets[3].variant='full',
  ]){
    const d=legacyDoc();
    mutate(d);
    assert.throws(()=>validateUpdateDocument(d,'stable'));
  }
});

test('invalid digest, unsafe source and mismatched channels are rejected',()=>{
  for(const mutate of [r=>r.release.assets[0].sha256='wrong',r=>r.release.assets[0].sources[0].url='https://updates.turboism.dev/a',r=>r.release.channel='beta',r=>r.release.buildNumber=0,r=>r.release.assets.pop()]){
    const r=legacyDoc();
    mutate(r);
    assert.throws(()=>validateUpdateDocument(r,'stable'));
  }
});

test('load only calls new API and failures remain unavailable',async()=>{
  const calls=[];
  const value=await loadUpdateDocument('stable',async url=>{calls.push(url);return new Response(JSON.stringify(legacyDoc()),{headers:{'Content-Type':'application/json'}});});
  assert.equal(value.status,'ready');
  assert.deepEqual(calls,['https://api.turboism.dev/v1/releases/stable.json']);
  assert.equal((await loadUpdateDocument('beta',async()=>new Response('bad',{status:500}))).status,'unavailable');
});

test('website presentation and server route never import the legacy resolver',()=>{
  for(const f of ['src/app/download/page.tsx','src/components/download-page.tsx'])
    assert.doesNotMatch(readFileSync(f,'utf8'),/updates\.turboism\.dev|@\/data\/releases/);
});

test('compatibility field accepts valid turboism.dev metadata and safely rejects malformed values',()=>{
  const valid={cubismEditor:{versions:['5.2.03','5.3.02','5.3.03'],ranges:[{from:'5.2.03',to:'5.2.03'},{from:'5.3.02',to:'5.3.03'}]},platforms:['windows-x64'],matrixUrl:'https://turboism.dev/docs/use/compatibility'};
  const withCompat=legacyDoc();withCompat.release.compatibility=valid;
  assert.deepEqual(validateUpdateDocument(withCompat,'stable').release.compatibility,valid);
  assert.equal(validateUpdateDocument(legacyDoc(),'stable').release.compatibility,null);
  for(const bad of [{...valid,matrixUrl:'http://turboism.dev/docs/use/compatibility'},{...valid,matrixUrl:'https://github.com/turboism/Turboism'},{...valid,platforms:[]},{...valid,cubismEditor:{versions:['bad'],ranges:[{from:'bad',to:'bad'}]}}]){
    const doc=legacyDoc();doc.release.compatibility=bad;
    assert.equal(validateUpdateDocument(doc,'stable').release.compatibility,null);
  }
});
