'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]||'_site'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{try{const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end('not found')}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});let passes=0;
 try{for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1858,height:914},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  const external=[];await context.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin===origin)return route.continue();if(['data:','blob:','about:'].includes(u.protocol))return route.continue();external.push(u.hostname);return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({registered:false})})});
  const page=await context.newPage(),errors=[],csp=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&/Content Security Policy|violates the following/.test(m.text()))csp.push(m.text())});
  const file=mobile?'m-tools.html':'tools.html';await page.goto(origin+'/'+file,{waitUntil:'domcontentloaded'});const frame=page.frameLocator('#pt57Frame');
  await frame.locator('.pt-catalog-row').first().waitFor({timeout:30000});assert.equal(await frame.locator('.pt-catalog-row').count(),10);
  const nav=page.locator(mobile?'header.a-shell nav.a-nav':'.titlebar > nav.pagenav');assert(await nav.isVisible(),'catalog nav hidden');await page.locator('.pt57-title').waitFor();
  const menu=page.locator(mobile?'#a-menu':'#mnTab');await menu.click();await page.locator(mobile?'#a-menu-dialog[open]':'#mn[aria-hidden="false"]').waitFor({timeout:10000});await page.locator(mobile?'#a-menu-close':'[data-mn-close].mn-close').click();
  for(const id of ['2','6','7','9','10','11','12','21','22','41']){
   await frame.locator('.pt-catalog-row[data-id="'+id+'"]').click();await frame.locator('body.workspace-mode').waitFor();
   await page.waitForFunction(()=>document.documentElement.classList.contains('pt57-tool-open'));assert(!(await nav.isVisible()),'workspace nav visible '+id);assert.notEqual(await page.locator('.pt57-title').textContent(),'便利ツール');
   if(!mobile)assert(await frame.locator('aside.tool-menu').isVisible(),'sidebar absent '+id);
   if(id==='2'){const real=frame.frameLocator('iframe.pt57-real-obs');await real.locator('#ptToolsObs .ptt-grid').waitFor({timeout:20000});assert((await real.locator('#ptToolsObs button').count())>15);assert((await real.locator('#ptToolsObs').innerText()).includes('URLをコピー'))}
   if(id==='11'){assert(await frame.locator('.pt57-date').isVisible());const widths=await frame.locator('.pt57-date input:not([type=date])').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().width));assert(widths.length===3&&Math.max(...widths)-Math.min(...widths)<4,'date field misaligned')}
   if(mobile&&id==='21')assert(await frame.locator('.g48-row').first().isVisible(),'mobile chart horizontal layout missing');
   if(mobile&&id==='22')assert(await frame.locator('.g48-row').first().isVisible(),'mobile rank chart horizontal layout missing');
   await frame.locator('#priority-controls .pt-back').click();await frame.locator('.pt-catalog-row').first().waitFor();await page.waitForFunction(()=>!document.documentElement.classList.contains('pt57-tool-open'));assert(await nav.isVisible(),'catalog links not restored');passes++;
  }
  assert.equal(errors.length,0,errors.join('\n'));assert.equal(csp.length,0,csp.join('\n'));console.log(JSON.stringify({device:mobile?'M':'PC',passes:10,externalBlocked:external.length,errors:errors.length,csp:csp.length}));await context.close();
 }
 console.log('PT57_BROWSER_PASS='+passes+'/20');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
