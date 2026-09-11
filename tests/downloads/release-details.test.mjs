import test from 'node:test';
import assert from 'node:assert/strict';
import {validateDownloadCounts} from '../../src/lib/releases/download-counts.mjs';
const helpers=()=>import('../../src/lib/releases/release-details.mjs');
const source='a'.repeat(40),hash='b'.repeat(64);
function statistics(){
 const names=['TurboismInstaller-1.2.3.exe','TurboismInstaller-1.2.3.jar','turboism-1.2.3-full.zip','turboism-1.2.3-lite.zip'];
 return {schemaVersion:1,status:'ready',version:'1.2.3',tag:'v1.2.3',unit:'download_requests',total:10,
  official:{count:4,since:'2026-09-11T00:00:00Z',dedupWindowSeconds:1800},github:{count:6,asOf:'2026-09-11T00:01:00Z'},asOf:'2026-09-11T00:01:00Z',
  assets:names.map((name,i)=>({name,key:`files/${hash}/${name}`,sha256:hash,official:1,github:i,total:i+1}))};
}
test('notes follow the selected locale and missing translations are explicit',async()=>{
 const {optionalReleaseNotes,selectReleaseNotes}=await helpers();
 const release={notes:'Original',sourceRevision:source,...optionalReleaseNotes({notes:'Original',sourceRevision:source,notesByLanguage:{en:'Changes',zh:'新增',ja:'追加'}})};
 assert.deepEqual(selectReleaseNotes(release,'zh'),{text:'新增',language:'zh',fallback:false});
 assert.equal(selectReleaseNotes(release,'ja').text,'追加');
 assert.deepEqual(selectReleaseNotes({notes:'Original'},'zh'),{text:'Original',language:'en',fallback:true});
 assert.equal(optionalReleaseNotes({sourceRevision:source,notesByLanguage:{en:'ok',zh:42}}).notesByLanguage,undefined);
 assert.equal(optionalReleaseNotes({sourceRevision:source,notesCompareUrl:'https://evil.invalid'}).notesCompareUrl,undefined);
 assert.equal(optionalReleaseNotes({sourceRevision:source,notesCompareUrl:`https://github.com/turboism/Turboism/compare/${hash.slice(0,40)}...${source}`}).notesCompareUrl.endsWith(source),true);
});
test('four binary counts match full identities and reconcile with version totals',async()=>{
 const {countForAsset}=await helpers();const raw=statistics(),data=validateDownloadCounts(raw,'1.2.3');
 assert.equal(data.assets.length,4);assert.equal(data.assets.reduce((n,a)=>n+a.total,0),10);
 assert.equal(countForAsset(data,raw.assets[0]).total,1);
 assert.equal(countForAsset(data,{...raw.assets[0],sha256:'c'.repeat(64)}),null);
 for(const change of [r=>r.assets[0].total++,r=>r.assets[1]=r.assets[0],r=>r.assets[0].name='../bad.zip',r=>r.assets[0].official=2]){
  const r=statistics();change(r);assert.throws(()=>validateDownloadCounts(r,'1.2.3'));
 }
 const partial=statistics();partial.github.count=null;partial.total=null;partial.status='partial';partial.assets[1].github=null;partial.assets[1].total=null;
 const p=validateDownloadCounts(partial,'1.2.3');assert.equal(p.assets[0].total,1);assert.equal(p.assets[1].total,null);
});
test('old aggregate-only responses stay readable without invented file counts',async()=>{
 const {countForAsset}=await helpers();const r=statistics();delete r.assets;
 const d=validateDownloadCounts(r,'1.2.3');assert.equal(d.total,10);assert.equal(countForAsset(d,{}),null);
});
