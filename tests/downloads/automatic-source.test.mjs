import assert from 'node:assert/strict';
import test from 'node:test';
import {PROBE_OFFSET, PROBE_BYTES, mirrorCandidates, probeMirror, selectMeasuredRoute, chooseDownloadRoute} from '../../src/lib/releases/automatic-source.mjs';

const sha='a'.repeat(64),name='TurboismInstaller-1.2.3.exe';
const size=87_280_726;
const key=`files/${sha}/${name}`;
const asset={name,sha256:sha,key,size,sources:[{id:'official',url:'https://api.turboism.dev/'+key},{id:'github',url:'https://github.com/turboism/Turboism/releases/download/v1.2.3/'+name}]};
const bytes=new Uint8Array(PROBE_BYTES);
const range=`bytes=${PROBE_OFFSET}-${PROBE_OFFSET+PROBE_BYTES-1}`;
const mockResponse=(body=bytes,opts={})=>new Response(body,{status:opts.status??206,headers:{
  'Access-Control-Allow-Origin':'*',
  'Content-Range':opts.range??`bytes 1-${PROBE_BYTES}/${size}`,
  'Content-Length':String(body.byteLength),
}});

test('only verified immutable official source is probed, never arbitrary origins',()=>{
 const urls=mirrorCandidates(asset,'stable');
 assert.equal(urls.official,'https://api.turboism.dev/'+key);
 assert.equal(urls.edge,'https://dl.turboism.dev/stable/'+key);
 assert.equal(mirrorCandidates({...asset,size:1024},'stable'),null);
 assert.equal(mirrorCandidates({...asset,sha256:'f'.repeat(64)},'stable'),null);
 assert.equal(mirrorCandidates({...asset,sources:[{id:'official',url:'https://evil.invalid/'+key}]},'stable'),null);
 assert.equal(mirrorCandidates(asset,'unknown'),null);
});

test('both probes consume exactly a nonzero offset, and no counted redirect is ever probed',async()=>{
 const seen=[];
 const fetcher=async(url,opts)=>{
  seen.push({url,method:opts.method,headers:opts.headers,redirect:opts.redirect,credentials:opts.credentials});
  return mockResponse();
 };
 const picked=await chooseDownloadRoute(asset,'stable',fetcher);
 assert.equal(picked,'official','near-ties must preserve legacy');
 assert.equal(seen.length,2);
 for(const request of seen){
  assert.equal(request.method,'GET');
  assert.equal(request.headers.Range,range);
  assert.equal(request.redirect,'error');
  assert.equal(request.credentials,'omit');
  assert.ok(!request.url.includes('/v1/downloads/start/'));
 }
});

test('probe checks real response bytes and strict range identity',async()=>{
 const ok=await probeMirror('https://api.turboism.dev/'+key,size,async()=>mockResponse());
 assert.equal(ok.ok,true);
 assert.equal(ok.bytes,PROBE_BYTES);
 const trunc=await probeMirror('https://api.turboism.dev/'+key,size,async()=>mockResponse(new Uint8Array(1024)));
 assert.deepEqual(trunc,{ok:false,reason:'truncated'});
 const bad=await probeMirror('https://api.turboism.dev/'+key,size,async()=>mockResponse(bytes,{range:'bytes 0-262143/'+size}));
 assert.deepEqual(bad,{ok:false,reason:'invalid-range'});
 const aborter=new AbortController();aborter.abort();
 assert.deepEqual(await probeMirror('https://api.turboism.dev/'+key,size,async()=>mockResponse(),aborter.signal),{ok:false,reason:'aborted'});
});

test('conservative route selection protects unreliable Cloudflare connections',()=>{
 const ok=ms=>({ok:true,ms});
 assert.equal(selectMeasuredRoute(ok(1800),ok(400)),'edge');
 assert.equal(selectMeasuredRoute(ok(1000),ok(800)),'official');
 assert.equal(selectMeasuredRoute(ok(800),ok(3000)),'official');
 assert.equal(selectMeasuredRoute(ok(1000),{ok:false}),'official');
 assert.equal(selectMeasuredRoute({ok:false},ok(1500)),'edge');
 assert.equal(selectMeasuredRoute({ok:false},{ok:false}),'official');
 assert.equal(selectMeasuredRoute(ok(1800),{ok:true,ms:NaN}),'official');
});
