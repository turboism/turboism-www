import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin=process.env.SITE_ORIGIN || 'http://127.0.0.1:3000';
await mkdir('artifacts/violet',{recursive:true});
for(let attempt=0;attempt<60;attempt++){try{if((await fetch(origin)).ok)break;}catch{}if(attempt===59)throw new Error('Preview did not start');await new Promise(resolve=>setTimeout(resolve,1000));}
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||undefined});
const report=[];
try{
 for(const width of [1440,1280,375,320]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(origin,{waitUntil:'networkidle'});
  for(const [locale,label,title] of [['en','EN','Create faster'],['zh','中文','加速创作'],['ja','日本語','創作を加速'],['ko','한국어','창작 가속']]){
   const mobile=width<1200;
   if(mobile)await page.locator('.tb-menu summary').click();
   const controls=page.locator(mobile?'.tb-menu-panel .tb-locale':'.tb-header-row > .tb-language .tb-locale');
   await controls.getByRole('button',{name:label,exact:true}).click();
   if(mobile)await page.locator('.tb-menu summary').click();
   await page.waitForFunction(expected=>document.querySelector('#violet-heading')?.textContent===expected,title);
   const geometry=await page.evaluate(()=>{
    const h=document.querySelector('#violet-heading').getBoundingClientRect();
    return{overflow:document.documentElement.scrollWidth>innerWidth,headingFits:h.left>=0&&h.right<=innerWidth,headingFitsWidth:h.width<=innerWidth};
   });
   assert.equal(geometry.overflow,false,JSON.stringify({width,locale,geometry}));assert.equal(geometry.headingFits,true);
   assert.equal(await page.locator('.vh-primary').getAttribute('href'),'/download');
   assert.deepEqual(await page.locator('.tb-socials').evaluate(n=>[...n.children].map(el=>el.querySelector('[data-qq-trigger]')?'QQ':el.getAttribute('title'))),['Discord','QQ','GitHub']);
   assert.equal(await page.locator('.tb-socials [data-qq-trigger]').count(),1);
   await page.screenshot({path:`artifacts/violet/${locale}-${width}.png`,fullPage:true});
   report.push({locale,width,...geometry});
  }
  assert.deepEqual(errors,[]);await page.close();
 }
}finally{await browser.close();await writeFile('artifacts/violet/report.json',JSON.stringify(report,null,2));}
console.log(`Passed ${report.length} responsive language/keyboard workflows in the production Next.js build.`);
