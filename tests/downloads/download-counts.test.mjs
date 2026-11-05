import test from 'node:test';
import assert from 'node:assert/strict';

const moduleUrl = new URL('../../src/lib/releases/download-counts.mjs', import.meta.url);
async function implementation() {
  const exists = await import('node:fs').then(fs => fs.existsSync(moduleUrl));
  assert.equal(exists, true, 'The download statistics client must exist');
  return import(moduleUrl.href);
}
const sample = (version = '1.2.3') => ({
  schemaVersion: 1, status: 'ready', version, tag: 'v' + version, unit: 'download_requests',
  total: 1234, official: { count: 200, since: '2026-09-11T00:00:00.000Z', dedupWindowSeconds: 1800 },
  github: { count: 1034, asOf: '2026-09-11T00:01:00.000Z' }, asOf: '2026-09-11T00:01:00.000Z',
});
test('statistics bind to the exact version and validate totals, dates and source counts', async () => {
  const { validateDownloadCounts } = await implementation();
  assert.deepEqual(validateDownloadCounts(sample(), '1.2.3'), sample());
  for (const mutate of [s=>s.version='2.0.0',s=>s.tag='v2.0.0',s=>s.total++,s=>s.github.count=-1,s=>s.official.count='200',s=>s.official.since='bad',s=>s.total=Number.MAX_SAFE_INTEGER+1]) {
    const s = sample(); mutate(s); assert.throws(() => validateDownloadCounts(s, '1.2.3'));
  }
});
test('real zero is not missing; partial or failed totals remain unknown', async () => {
  const { validateDownloadCounts } = await implementation();
  const zero = sample();zero.total=0;zero.official.count=0;zero.github.count=0;
  assert.equal(validateDownloadCounts(zero,'1.2.3').total,0);
  const partial = sample();partial.total=null;partial.github.count=null;partial.github.asOf=null;partial.status='partial';
  assert.equal(validateDownloadCounts(partial,'1.2.3').official.count,200);
  assert.equal(validateDownloadCounts(partial,'1.2.3').total,null);
  assert.throws(()=>validateDownloadCounts({...partial,total:200},'1.2.3'));
});
test('loader uses the independent API; malformed and error replies cannot break release downloads', async () => {
  const { loadDownloadCounts } = await implementation();const calls=[];
  const data=await loadDownloadCounts('1.2.3',async url=>{calls.push(url);return Response.json(sample());});
  assert.equal(data.total,1234);assert.deepEqual(calls,['https://api.turboism.dev/v1/downloads/1.2.3.json']);
  for(const reply of [()=>new Response('Blocked',{status:503}),()=>Response.json({...sample(),version:'0.0.1'}),()=>new Response('<html>',{headers:{'Content-Type':'text/html'}})]) {
    assert.equal(await loadDownloadCounts('1.2.3',async()=>reply()),null);
  }
  let fetched=false;assert.equal(await loadDownloadCounts('../health',async()=>{fetched=true;return Response.json(sample());}),null);assert.equal(fetched,false);
});
test('late responses after cancellation are ignored', async () => {
  const { loadDownloadCounts } = await implementation();const controller=new AbortController();
  const value=loadDownloadCounts('1.2.3',async()=>{controller.abort();return Response.json(sample());},controller.signal);
  assert.equal(await value,null);
});

test('loadChannelDownloadCount fetches release for the channel and resolves its total count', async () => {
  const { loadChannelDownloadCount } = await implementation();
  const fetcher = async (url) => {
    if (url === 'https://api.turboism.dev/v1/releases/beta.json') {
      return Response.json({ status: 'ready', release: { version: '1.3.0-beta.1' } });
    }
    if (url === 'https://api.turboism.dev/v1/downloads/1.3.0-beta.1.json') {
      return Response.json(sample('1.3.0-beta.1'));
    }
    return new Response('Not Found', { status: 404 });
  };
  const count = await loadChannelDownloadCount('beta', fetcher);
  assert.equal(count, 1234);
});
