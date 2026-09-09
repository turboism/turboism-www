import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyReleaseAssets } from '../../scripts/verify-release-assets.mjs';
import { fixture } from './fixtures';
import { createHash } from 'node:crypto';
test('public file verifier retains stable default and verifies beta Range responses only with opt-in',async()=>{
 const f=fixture('1.2.3-beta.1','beta'),bytes=Buffer.from('payload');for(const a of f.release.assets){a.size=bytes.length;a.sha256=createHash('sha256').update(bytes).digest('hex');}
 const fetcher=async(input:string|URL|Request,init?:RequestInit)=>{
  const url=String(input),range=new Headers(init?.headers).get('range');
  const response=url.endsWith('release.json')?new Response(JSON.stringify(f.release),{headers:{'content-type':'application/json'}}):new Response(bytes,{status:range?206:200,headers:{'content-length':String(bytes.length),'accept-ranges':'bytes',...(range?{'content-range':`bytes 0-${bytes.length-1}/${bytes.length}`}:{})}});
  Object.defineProperty(response,'url',{value:url});return response;
 };
 await assert.rejects(()=>verifyReleaseAssets(f.pointer.releaseManifest,fetcher),/version/i);
 await verifyReleaseAssets(f.pointer.releaseManifest,fetcher,'beta');
});
