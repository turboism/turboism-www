import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.SITE_ORIGIN||'http://127.0.0.1:3000',directory='artifacts/downloads';
await mkdir(directory,{recursive:true});
for(let i=0;i<75;i++){try{const response=await fetch(origin+'/download',{signal:AbortSignal.timeout(15000)});if(response.ok)break;}catch{}if(i===74)throw new Error('Download page did not start');await new Promise(resolve=>setTimeout(resolve,1000));}
const report=[];
for(const channel of ['stable','beta']) {
  const url=origin+`/api/v1/releases/${channel}.json`;
  const response=await fetch(url,{signal:AbortSignal.timeout(25000)}),text=await response.text();
  assert.match(response.headers.get('content-type'),/application\/json/);
  const data=JSON.parse(text);assert.equal(data.schemaVersion,1);assert.equal(data.channel,channel);
  assert.ok(['ready','not_published','unavailable'].includes(data.status));
  if(data.status==='unavailable'){assert.equal(response.status,503);assert.equal(data.release,null);assert.equal(response.headers.get('etag'),null);assert.match(response.headers.get('cache-control'),/no-store/);}
  else{assert.equal(response.status,200);assert.ok(response.headers.get('etag'));}
  const head=await fetch(url,{method:'HEAD'});assert.ok([200,503].includes(head.status));assert.equal(await head.text(),'');
  const options=await fetch(url,{method:'OPTIONS'});assert.equal(options.status,204);assert.equal(options.headers.get('access-control-allow-origin'),'*');
  const post=await fetch(url,{method:'POST'});assert.equal(post.status,405);
  report.push({test:'live-upstream-api',channel,status:response.status,body:data});
}
assert.equal((await fetch(origin+'/api/v1/releases/nightly.json')).status,404);
assert.equal((await fetch(origin+'/api/v1/releases/stable')).status,404);
assert.equal((await fetch(origin+'/download/update-api.md')).status,200);
// Fixtures are intercepted only in the QA browser; the application never serves sample versions.
function ready(channel) {
  const version=channel==='beta'?'1.2.3-beta.10':'1.2.2';
  const root=`https://updates.turboism.dev/turboism/releases/${version}/`;
  const names=[`TurboismInstaller-${version}.exe`,`TurboismInstaller-${version}.jar`,`turboism-${version}-full.zip`,`turboism-${version}-lite.zip`];
  const artifact=name=>({name,key:`turboism/releases/${version}/${name}`,url:root+name,size:1234567,sha256:'b'.repeat(64),mediaType:'application/octet-stream'});
  const provenance={repository:'turboism/Turboism',workflow:'.github/workflows/release.yml',runId:'123',runAttempt:1};
  const manifest={schemaVersion:2,product:'turboism',version,tag:'v'+version,sourceRevision:'a'.repeat(40),publishedAt:'2026-09-01T00:00:00.000Z',githubReleaseUrl:`https://github.com/turboism/Turboism/releases/tag/v${version}`,changelogUrl:`https://github.com/turboism/Turboism/blob/v${version}/CHANGELOG.md`,provenance,assets:names.flatMap(name=>[artifact(name),artifact(name+'.sha256')])};
  return {schemaVersion:1,channel,status:'ready',updatedAt:'2026-09-01T00:01:00.000Z',release:{...manifest,manifest:{url:root+'release.json',sha256:createHash('sha256').update(JSON.stringify(manifest)).digest('hex')},notes:'### Preview data\nThis is a browser-test fixture, not a published release.',assets:names.map(name=>({...artifact(name),checksum:artifact(name+'.sha256')}))}};
}
const browser=await chromium.launch({headless:true});
try {
 for(const width of [1440,375]) {
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(String(error)));
  await page.goto(origin+'/download',{waitUntil:'domcontentloaded'});
  const header=page.locator('header.tb-header');await header.waitFor();
  for(const locale of ['en','zh','ja']) {
    if(width<1200)await header.locator('summary').click();
    await header.locator(width<1200?'.tb-menu-panel .tb-locale':'.tb-header-row > .tb-language .tb-locale').locator(`button[lang="${locale==='zh'?'zh-CN':locale}"]`).click();
    if(width<1200)await header.locator('summary').click();
    await page.waitForFunction(locale=>document.documentElement.lang===(locale==='zh'?'zh-CN':locale),locale);
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.locator('main h1').count(),1);
    assert.equal(await page.locator('[data-channel=stable]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.equal(await header.locator('a[href*="chat.turboism.dev"]').count(),0);
    assert.equal(await header.locator('nav').first().locator('[aria-current=page]').getAttribute('href'),'https://turboism.dev/download');
    const colors=await page.locator('main').evaluate(node=>({background:getComputedStyle(document.body).backgroundColor,font:getComputedStyle(node.querySelector('h1')).fontFamily}));assert.match(colors.font,/Tinos|Noto/i);
    await page.screenshot({path:`${directory}/actual-${locale}-${width}.png`,fullPage:true});
    report.push({test:'actual-page',locale,width,passed:true});
  }
  let mode='ready';
  await page.route('**/api/v1/releases/*.json',async route=>{
    const channel=route.request().url().endsWith('beta.json')?'beta':'stable';
    if(mode==='race'&&channel==='beta')await new Promise(resolve=>setTimeout(resolve,550));
    const body=mode==='empty'?{schemaVersion:1,channel,status:'not_published',updatedAt:'2026-09-01T00:00:00.000Z',release:null}:ready(channel);
    try{await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body)});}catch{/* Aborted older channel request. */}
  });
  await page.locator('[data-channel=beta]').click();await page.locator('article').first().waitFor();
  assert.equal(await page.locator('article').count(),4);
  assert.equal(await page.locator('article a[aria-label]').first().getAttribute('href'),ready('beta').release.assets[0].url);
  await page.locator('select').selectOption('github');assert.match(await page.locator('article a[aria-label]').first().getAttribute('href'),/^https:\/\/github.com\/turboism\/Turboism\/releases\/download\/v1\.2\.3-beta\.10\//);
  await page.locator('article details').first().locator('summary').click();assert.ok((await page.locator('article').first().textContent()).includes('b'.repeat(64)));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:`${directory}/fixture-ready-${width}.png`,fullPage:true});
  mode='empty';await page.locator('[data-channel=beta]').click();await page.locator('[data-release-status=not_published]').waitFor();assert.equal(await page.locator('article').count(),0);
  mode='race';await page.locator('[data-channel=beta]').click();await page.locator('[data-channel=stable]').click();await page.locator('article').first().waitFor();await page.waitForTimeout(700);assert.equal(await page.locator('[data-channel=stable]').getAttribute('aria-pressed'),'true');assert.ok(!(await page.locator('main').textContent()).includes('1.2.3-beta.10'));
  assert.deepEqual(errors,[]);report.push({test:'browser-only-fixtures',width,ready:true,sourceSwitch:true,empty:true,requestRace:true});await context.close();
 }
 const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();await page.goto(origin+'/download?channel=beta',{waitUntil:'domcontentloaded'});assert.equal(await page.locator('main h1').count(),1);assert.equal(await page.locator('header.tb-header').count(),1);await context.close();
} finally{await browser.close();await writeFile(directory+'/report.json',JSON.stringify(report,null,2));}
console.log('Download API, six live layouts, two ready/empty/race fixture flows and no-JS content verified.');
