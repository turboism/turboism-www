import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.QQ_ORIGIN || 'http://127.0.0.1:3000';
const paths = (process.env.QQ_ROUTES || '/').split(',');
const site = process.env.QQ_SITE || 'www';
const output = 'artifacts/qq';
await mkdir(output, { recursive: true });
for (let i=0; i<60; i++) { try { const r=await fetch(origin+paths[0], {signal:AbortSignal.timeout(15000)}); await r.body?.cancel(); if (r.ok) break; } catch {} if (i===59) throw new Error('Site not ready'); await new Promise(r=>setTimeout(r,1000)); }
const browser = await chromium.launch({ headless: true });
const report = { site, origin, nativeQQTested:false, checks:[] };
try {
  for (const route of paths) for (const width of [1440,375,320]) {
    const context = await browser.newContext({ viewport:{width,height:950}, reducedMotion:'reduce', ...(width<700 ? {userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'} : {}) });
    await context.addInitScript(() => {
      window.__qqRequests=[]; window.__qqClipboard=''; window.__qqDenyCopy=false;
      document.addEventListener('click', e => { const a=e.target.closest?.('[data-qq-launch]'); if (a) { window.__qqRequests.push(a.href); e.preventDefault(); } }, true);
      Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{if(window.__qqDenyCopy)throw new Error('Denied');window.__qqClipboard=text;}}});
    });
    const page=await context.newPage(), errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(origin+route,{waitUntil:'domcontentloaded',timeout:60000});
    const header=page.locator('header.tb-header'), trigger=header.locator('[data-qq-trigger]'), panel=header.locator('.tb-qq-panel');
    await trigger.waitFor();assert.equal(await trigger.count(),1);
    assert.equal(await header.locator('.tb-socials').evaluate(n=>{const d=[...n.children].find(x=>x.getAttribute('title')==='Discord');return Boolean(d?.nextElementSibling?.querySelector('[data-qq-trigger]'));}),true,'QQ must immediately follow Discord');
    for (const locale of ['zh','en','ja','ko']) {
      const language=locale==='zh'?'zh-CN':locale;
      const desktop=header.locator('.tb-header-row > .tb-language .tb-locale');
      if (await desktop.isVisible()) await desktop.locator(`button[lang="${language}"]`).click();
      else { await header.locator('.tb-menu > summary').click(); await header.locator(`.tb-menu-panel button[lang="${language}"]`).click(); await header.locator('.tb-menu > summary').click(); }
      const expected={zh:'加入 Turboism QQ 群',en:'Join the Turboism QQ group',ja:'Turboism の QQ グループに参加',ko:'Turboism QQ 그룹 참여'}[locale];
      await page.waitForFunction(label=>document.querySelector('[data-qq-trigger]')?.getAttribute('aria-label')===label,expected);
      await page.evaluate(()=>{window.__qqRequests=[];});
      await trigger.click();await panel.waitFor({state:'visible'});
      assert.equal(await panel.locator('[data-qq-number]').textContent(),'726739398');assert.equal(await trigger.getAttribute('aria-expanded'),'true');
      assert.equal(await trigger.getAttribute('href'),null,'QQ icon must not have a native launch URL');
      assert.deepEqual(await page.evaluate(()=>window.__qqRequests),[],'Opening the panel must not request QQ');
      const launch=panel.locator('[data-qq-launch]'), href=await launch.getAttribute('href');assert.match(href,width<700?/^mqqapi:\/\//:/^tencent:\/\//);
      await launch.click();const requests=await page.evaluate(()=>window.__qqRequests);assert.equal(requests.length,1);assert.match(requests[0],width<700?/^mqqapi:\/\//:/^tencent:\/\//);
      assert.equal(await panel.locator('[data-qq-status]').textContent(),'','Manual launch must not add the removed status message');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      const bounds=await panel.boundingBox();assert.ok(bounds.x>=0 && bounds.x+bounds.width<=width);
      await panel.locator('[data-qq-copy]').click();assert.equal(await page.evaluate(()=>window.__qqClipboard),'726739398');
      await page.waitForFunction(()=>document.querySelector('[data-qq-status]')?.textContent.length>0);
      await page.screenshot({path:`${output}/${site}-${route.replace(/[^a-z0-9]/gi,'_')}-${locale}-${width}.png`,fullPage:false});
      await page.keyboard.press('Escape');assert.equal(await panel.isHidden(),true);assert.equal(await trigger.evaluate(n=>n===document.activeElement),true);
      await trigger.click();await panel.locator('[data-qq-close]').click();assert.equal(await panel.isHidden(),true);
      report.checks.push({route,width,locale,order:true,group:true,copy:true,escape:true,close:true,layout:true,manualLaunchOnly:true,requestedScheme:width<700?'mqqapi':'tencent'});
    }
    await trigger.click();await page.evaluate(()=>{window.__qqDenyCopy=true;});await panel.locator('[data-qq-copy]').click();
    await page.waitForFunction(()=>window.getSelection()?.toString()==='726739398');
    await page.mouse.click(4,700);assert.equal(await panel.isHidden(),true);assert.deepEqual(errors,[]);await context.close();
  }
} finally { await browser.close();await writeFile(output+'/report.json',JSON.stringify(report,null,2)); }
console.log(JSON.stringify({site,checks:report.checks.length,nativeQQTested:false}));
