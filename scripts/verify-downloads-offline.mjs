/** Isolated UI QA. This does NOT assert that the public release API is available. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const origin=process.env.SITE_ORIGIN||'http://127.0.0.1:3000',api='https://api.turboism.dev',dir='artifacts/downloads-offline';
await mkdir(dir,{recursive:true});const report={scope:'Offline UI and browser-only fixtures; not a public API readiness check',checks:[]};
for(let i=0;i<60;i++){try{const r=await fetch(origin+'/download',{signal:AbortSignal.timeout(25000)});if(r.ok)break;}catch{}if(i===59)throw new Error('Page did not start');await new Promise(r=>setTimeout(r,1000));}
function fixture(channel){
 const version=channel==='beta'?'1.2.3-beta.10':'1.2.2',tag='v'+version,root=`https://github.com/turboism/Turboism/releases/download/${tag}/`,names=[`TurboismInstaller-${version}.exe`,`TurboismInstaller-${version}.jar`,`turboism-${version}-full.zip`,`turboism-${version}-lite.zip`];
 const a=name=>({name,key:`files/${'b'.repeat(64)}/${name}`,url:root+name,size:1234567,sha256:'b'.repeat(64),mediaType:'application/octet-stream'});
 const compatibility=channel==='beta'?{cubismEditor:{versions:['5.0.00','5.0.01','5.0.02','5.0.03','5.0.04','5.0.05','5.0.06','5.1.00','5.1.01','5.1.02','5.1.03','5.2.00','5.2.01','5.2.02','5.2.03','5.3.00','5.3.01','5.3.02','5.3.03','5.3.04'],ranges:[{from:'5.0.00',to:'5.3.04'}]},platforms:['windows-x64'],matrixUrl:'https://turboism.dev/docs/use/compatibility'}:null;
 return{schemaVersion:1,channel,status:'ready',updatedAt:'2026-09-09T00:00:00Z',release:{version,tag,channel,buildNumber:10427,sourceRevision:'a'.repeat(40),publishedAt:'2026-09-09T00:00:00Z',githubReleaseUrl:`https://github.com/turboism/Turboism/releases/tag/${tag}`,changelogUrl:`https://github.com/turboism/Turboism/releases/tag/${tag}`,notes:'Browser-only fixture. Not a published release.',notesByLanguage:{en:'English release notes',zh:'中文更新说明',ja:'日本語の更新内容',ko:'한국어 변경 사항: 업데이트 알림을 추가했습니다.'},compatibility,assets:names.map((name,i)=>({...a(name),kind:['windows-installer','java-installer','full','lite'][i],sources:[{id:'official',url:api+'/'+a(name).key},{id:'github',url:root+name}],checksum:{...a(name+'.sha256'),url:api+'/'+a(name+'.sha256').key}}))}};
}
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined});
try{
 for(const width of [1440,375]){
  const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));await page.goto(origin+'/download',{waitUntil:'domcontentloaded'});
  const header=page.locator('header.tb-header');await header.waitFor();assert.equal(await page.locator('main h1').count(),1);
  report.checks.push({test:'server-rendered-page',width,actualState:await page.locator('[data-release-status]').count()?await page.locator('[data-release-status]').getAttribute('data-release-status'):'ready'});
  let mode='ready';await page.route(api+'/v1/releases/*.json',async route=>{
   const channel=route.request().url().endsWith('beta.json')?'beta':'stable';if(mode==='race'&&channel==='beta')await new Promise(r=>setTimeout(r,500));
   const body=mode==='empty'?{schemaVersion:1,channel,status:'not_published',updatedAt:'2026-09-09T00:00:00Z',release:null}:mode==='error'?{schemaVersion:1,channel,status:'unavailable',release:null,error:{code:'SYNC_UNAVAILABLE'}}:fixture(channel);
   if(mode==='legacy-notes'){delete body.release.notesByLanguage.ko;body.release.compatibility=null;}
   try{await route.fulfill({status:mode==='error'?503:200,headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'},body:JSON.stringify(body)});}catch{}
  });
  await page.locator('[data-channel=beta]').click();await page.locator('article').first().waitFor();
  for(const locale of ['en','zh','ja','ko']){
   if(width<1200)await header.locator('summary').click();
   await header.locator(width<1200?'.tb-menu-panel .tb-locale':'.tb-header-row > .tb-language .tb-locale').locator(`button[lang="${locale==='zh'?'zh-CN':locale}"]`).click();
   if(width<1200)await header.locator('summary').click();
   await page.waitForFunction(l=>document.documentElement.lang===(l==='zh'?'zh-CN':l),locale);await page.evaluate(()=>document.fonts.ready);
   assert.equal(await page.locator('article').count(),4);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   assert.equal(await page.locator('[data-notes-language]').getAttribute('data-notes-language'),locale);
   assert.equal(await page.locator('[data-notes-language]').textContent(),fixture('beta').release.notesByLanguage[locale]);
   assert.equal(await page.locator('[data-notes-fallback]').count(),0);
   const expectedCompat={en:'Supports Cubism Editor 5.0.00–5.3.04 · Windows x64',zh:'支持 Cubism Editor 5.0.00–5.3.04 · Windows x64',ja:'Cubism Editor 5.0.00–5.3.04 対応 · Windows x64',ko:'Cubism Editor 5.0.00–5.3.04 지원 · Windows x64'}[locale];
   assert.equal(await page.locator('[data-release-compatibility]').getAttribute('data-release-compatibility'),'ready');
   assert.equal(await page.locator('[data-compatibility-summary]').textContent(),expectedCompat);
   assert.equal(await page.locator('[data-compatibility-link]').getAttribute('href'),'https://turboism.dev/docs/use/compatibility');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight),'Download notes must remain scrollable');
   assert.match(await page.locator('main h1').evaluate(n=>getComputedStyle(n).fontFamily),/Tinos|Noto/i);
   assert.equal(await header.locator('a[href*="chat.turboism.dev"]').count(),0);
   assert.equal(await header.locator('nav').first().locator('[aria-current=page]').getAttribute('href'),'https://turboism.dev/download');
   assert.ok((await page.locator('main').textContent()).includes('Build 10427'));
   await page.screenshot({path:`${dir}/fixture-${locale}-${width}.png`,fullPage:true});report.checks.push({test:'fixture-layout',width,locale,passed:true});
  }
  await page.locator('select').selectOption('github');assert.match(await page.locator('article a[aria-label]').first().getAttribute('href'),/^https:\/\/github.com\//);
  await page.locator('select').selectOption('official');assert.match(await page.locator('article a[aria-label]').first().getAttribute('href'),/^https:\/\/api\.turboism\.dev\/files\//);
  await page.locator('article details').first().locator('summary').click();assert.ok((await page.locator('article').first().textContent()).includes('b'.repeat(64)));
  mode='legacy-notes';await page.locator('[data-channel=beta]').click();await page.locator('[data-notes-fallback]').waitFor();
  assert.equal(await page.locator('[data-notes-language]').getAttribute('data-notes-language'),'en');
  assert.equal(await page.locator('[data-notes-language]').textContent(),'English release notes');
  assert.match(await page.locator('[data-notes-fallback]').textContent(),/한국어/);
  assert.equal(await page.locator('[data-release-compatibility]').getAttribute('data-release-compatibility'),'fallback');
  assert.equal(await page.locator('[data-compatibility-link]').getAttribute('href'),'https://turboism.dev/docs/use/compatibility');
  assert.equal(await page.locator('a[href="/docs/ko/use/overview"]').count(),1,'Korean UI must link to an existing documentation locale');
  assert.equal(await context.cookies().then(rows=>rows.find(row=>row.name==='turboism-language')?.value),'ko');
  report.checks.push({test:'korean-notes-and-explicit-legacy-fallback',width,passed:true});
  mode='empty';await page.locator('[data-channel=beta]').click();await page.locator('[data-release-status=not_published]').waitFor();assert.equal(await page.locator('article').count(),0);
  mode='error';await page.locator('[data-channel=beta]').click();await page.locator('[data-release-status=unavailable]').waitFor();assert.equal(await page.locator('article').count(),0);
  mode='race';await page.locator('[data-channel=beta]').click();await page.locator('[data-channel=stable]').click();await page.locator('article').first().waitFor();await page.waitForTimeout(700);assert.ok(!(await page.locator('main').textContent()).includes('1.2.3-beta.10'));
  assert.deepEqual(errors,[]);report.checks.push({test:'fixture-states-and-races',width,passed:true});await context.close();
 }
}finally{await browser.close();await writeFile(dir+'/report.json',JSON.stringify(report,null,2));}
console.log('Offline UI checks passed; public API readiness is checked separately and remains mandatory for production cutover.');
