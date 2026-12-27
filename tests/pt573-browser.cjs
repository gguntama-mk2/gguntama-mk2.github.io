'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]||'_site'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{try{const f=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error();res.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)}catch{res.writeHead(404);res.end('not found')}});
const focused=process.env.PT573_FOCUSED==='1',obsOnly=process.env.PT573_OBS==='1';
const ids=['2','6','7','9','10','11','12','21','22','41'],themes=['gold','navy','heat','steel','jade','dojo'],pngIds=['7','9','10','11','12','21','22'];
const settle=async page=>{await page.waitForTimeout(100);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))};
async function bottom(page,frame,mobile,label){
 if(mobile){
  // Reach the actual bottom of the outer scrolling document after resize messages settle.
  await page.waitForFunction(()=>{const f=document.querySelector('#pt57Frame'),d=f.contentDocument;return d?.querySelector('main')&&f.clientHeight+4>=d.querySelector('main').getBoundingClientRect().bottom});
  for(let i=0;i<3;i++){await page.evaluate(()=>scrollTo({top:1e7,left:0,behavior:'instant'}));await settle(page)}
  const v=await page.evaluate(()=>{const f=document.getElementById('pt57Frame'),s=document.scrollingElement;return {bottom:f.getBoundingClientRect().bottom,visible:innerHeight-parseFloat(getComputedStyle(document.body,'::after').height),y:s.scrollTop,max:s.scrollHeight-s.clientHeight,overflow:s.scrollWidth-s.clientWidth}});
  assert(v.bottom<=v.visible+2,label+' clipped '+JSON.stringify(v));assert(Math.abs(v.y-v.max)<=2,label+' not at bottom '+JSON.stringify(v));assert(v.overflow<=2,label+' horizontal overflow '+JSON.stringify(v));
 }else{
  const v=await frame.locator('main>article').evaluate(e=>{e.scrollTop=e.scrollHeight;return {y:e.scrollTop,max:e.scrollHeight-e.clientHeight,h:e.clientHeight}});
  assert(Math.abs(v.y-v.max)<=2,label+' PC scroll '+JSON.stringify(v))
 }
}
async function images(page,frame,label){
 // Check actual requested/visible image elements; lazy, offscreen images are not treated as loaded.
 const bad=await frame.locator('img').evaluateAll(es=>es.filter(e=>{const r=e.getBoundingClientRect();return e.currentSrc&&e.complete&&e.naturalWidth===0&&r.width>0&&r.height>0}).map(e=>e.currentSrc.slice(0,150)));
 assert.deepEqual(bad,[],label+' broken image');
}
async function png(page,frame,id,label){
 if(id==='7')await frame.getByRole('button',{name:'架空サンプルを入力',exact:true}).click();
 if(id==='11'){
  await frame.getByLabel('大会名',{exact:true}).fill('PT57.3 test');
  await frame.locator('input[placeholder="選手名"]').first().fill('PLAYER T');
  const s=frame.locator('.pt38-toprows select').first(),val=await s.locator('option').nth(1).getAttribute('value');await s.selectOption(val);
 }
 if(id==='12'){
  for(const name of ['左キャラ','右キャラ']){const s=frame.locator('#tool label').filter({hasText:new RegExp('^'+name)}).locator('select');assert.equal(await s.count(),1,label+' select '+name);const val=await s.locator('option').nth(1).getAttribute('value');await s.selectOption(val)}
  const style=frame.locator('#tool label').filter({hasText:/^キャラ画像/}).locator('select');assert.equal(await style.count(),1,label+' portrait type');await style.selectOption('chest');
 }
 const buttons=frame.getByRole('button',{name:/^PNG保存(?: |$)/});
 if(!await buttons.filter({visible:true}).count()){
  const summary=frame.locator('summary').filter({hasText:'画像プレビュー・PNG保存'});if(await summary.count())await summary.first().click()
 }
 const b=buttons.filter({visible:true}).first();await b.waitFor({timeout:20000});
 await page.waitForTimeout(600);
 for(let i=0;i<3;i++){
  const dl=page.waitForEvent('download',{timeout:12000}).catch(()=>null);
  await b.click({timeout:25000});const file=await dl;
  if(!file)continue;
  const bytes=fs.readFileSync(await file.path());assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a',label+' PNG signature');
  const w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);assert(w>=640&&h>=300,label+' PNG dimensions '+w+'x'+h);if(id==='11')assert.deepEqual([w,h],[3840,2160]);if(['10','21','22'].includes(id))assert.deepEqual([w,h],[1920,1080]);if(id==='12')assert.deepEqual([w,h],[1280,720]);console.log('PNG PASS '+label+' '+w+'x'+h+' '+bytes.length+' B');await file.delete();return;
 }
 throw Error(label+' no PNG download')
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});let passes=0,pngs=0,lists=0;const failures=[];
 try{for(const mobile of [false,true]){
  const device=mobile?'M':'PC',context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1858,height:914},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,acceptDownloads:true});
  const external=[];await context.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin===origin||['data:','blob:','about:'].includes(u.protocol))return route.continue();external.push(u.hostname);return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({registered:false})})});
  const page=await context.newPage(),errors=[],csp=[],assetFailures=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&/Content Security Policy|violates the following/.test(m.text()))csp.push(m.text())});page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(webp|png|woff2|jpg)(\?|$)/.test(r.url()))assetFailures.push(r.url())});
  await page.goto(origin+'/'+(mobile?'m-tools.html':'tools.html'),{waitUntil:'domcontentloaded'});const frame=page.frameLocator('#pt57Frame');
  await frame.locator('.pt-catalog-row').first().waitFor({timeout:30000});assert.equal(await frame.locator('.pt-catalog-row').count(),10);
  const nav=page.locator(mobile?'header.a-shell nav.a-nav':'.titlebar > nav.pagenav'),menu=page.locator(mobile?'#a-menu':'#mnTab');
  for(const theme of (focused&&!mobile?['gold']:themes)){
   await menu.click();await page.locator(mobile?'#a-menu-dialog[open]':'#mn[aria-hidden="false"]').waitFor();
   await page.locator(mobile?'#a-menu-theme':'#theme').selectOption(theme);
   await page.locator(mobile?'#a-menu-close':'[data-mn-close].mn-close').click();
   await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme);
   await frame.locator('html[data-theme="'+theme+'"]').waitFor({state:'attached'});
   assert(await nav.isVisible());if(mobile)await bottom(page,frame,true,device+'/'+theme+'/list');await images(page,frame,device+'/'+theme+'/list');lists++;
   const testIds=obsOnly?['2']:focused?(mobile?(theme==='gold'?['2','12']:['2']):['12']):ids;
   for(let j=0;j<testIds.length;j++){
    const id=testIds[j],label=device+'/'+theme+'/'+id;
    try{
    if(j===0)await frame.locator('.pt-catalog-row[data-id="'+id+'"]').click();
    else await frame.locator('#nav [data-id="'+id+'"]').evaluate(e=>e.click());
    await frame.locator('body.workspace-mode').waitFor();await frame.locator('#nav [data-id="'+id+'"][aria-current="true"]').waitFor({state:'attached'});
    await page.waitForFunction(()=>document.documentElement.classList.contains('pt57-tool-open'));
    await settle(page);assert(!(await nav.isVisible()),label+' nav visible');
    assert.notEqual(await page.locator('.pt57-title').textContent(),'便利ツール');
    if(!mobile)assert(await frame.locator('aside.tool-menu').isVisible(),label+' sidebar missing');
    const pos=await page.evaluate(()=>({outer:scrollY,article:document.querySelector('#pt57Frame').contentDocument.querySelector('main>article').scrollTop}));
    assert(pos.outer<=2&&pos.article<=2,label+' scroll reset '+JSON.stringify(pos));
    if(id==='2'){
     const real=frame.frameLocator('iframe.pt57-real-obs');await real.locator('#ptToolsObs .ptt-grid').waitFor({timeout:20000});
     if(obsOnly){for(const name of ['シーズン','全期間']){const b=real.getByRole('button',{name,exact:true});if(await b.getAttribute('aria-pressed')!=='true')await b.click()}}
     const box=real.locator('.ptt-pv');await box.scrollIntoViewIfNeeded();await real.locator('.ptt-note').filter({hasText:'推奨サイズ：幅'}).waitFor({timeout:12000});
     const v=await box.evaluate(e=>({view:e.clientWidth,inner:e.querySelector('iframe').getBoundingClientRect().width,scroll:e.scrollWidth}));
     assert(v.inner<=v.view+1&&v.scroll<=v.view+1,label+' preview overflows '+JSON.stringify(v));
     assert((await real.locator('#ptToolsObs').innerText()).includes('URLをコピー'));console.log('PREVIEW '+label+' '+JSON.stringify(v))
    }
    if(id==='11'){const widths=await frame.locator('.pt57-date input:not([type=date])').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().width));assert(widths.length===3&&Math.max(...widths)-Math.min(...widths)<4,label+' date alignment')}
    if(mobile&&['21','22'].includes(id))assert(await frame.locator('.g48-row').first().isVisible(),label+' horizontal chart missing');
    if(theme==='gold'&&pngIds.includes(id)){try{await png(page,frame,id,label);pngs++}catch(e){failures.push('PNG '+label+': '+e.message);console.error(failures.at(-1))}}
    await bottom(page,frame,mobile,label);
    if(obsOnly){
     const real=frame.frameLocator('iframe.pt57-real-obs');const measurements=[];
     for(let n=0;n<3;n++){
      await page.waitForTimeout(250);
      measurements.push(await real.locator('html').evaluate(e=>{const d=e.ownerDocument,m=d.querySelector('#pt-tools'),r=m.getBoundingClientRect();return {client:e.clientHeight,scroll:e.scrollHeight,main:r.bottom,width:m.clientWidth,overflow:getComputedStyle(e).overflowY}}));
     }
     assert(measurements.every(v=>v.overflow==='hidden'&&v.scroll<=v.client+2&&v.main<=v.client+2),label+' nested editor overflow '+JSON.stringify(measurements));
     assert(Math.max(...measurements.map(v=>v.width))-Math.min(...measurements.map(v=>v.width))<=1&&Math.max(...measurements.map(v=>v.client))-Math.min(...measurements.map(v=>v.client))<=2,label+' editor height/width unstable '+JSON.stringify(measurements));
     if(mobile){
      await bottom(page,frame,true,label);
      const v=await page.evaluate(()=>{const outer=document.querySelector('#pt57Frame'),nested=outer.contentDocument.querySelector('iframe.pt57-real-obs'),d=nested.contentDocument,b=[...d.querySelectorAll('button')].filter(e=>e.textContent==='URLをコピー').at(-1),a=outer.getBoundingClientRect(),c=nested.getBoundingClientRect();return {bottom:a.top+c.top+b.getBoundingClientRect().bottom,visible:innerHeight-parseFloat(getComputedStyle(document.body,'::after').height),editorBottom:a.top+c.top+d.getElementById('pt-tools').getBoundingClientRect().bottom,outerY:scrollY}});
      assert(v.bottom<=v.visible+2&&v.editorBottom<=v.visible+2,label+' preview bottom clipped '+JSON.stringify(v));console.log('M LAST BUTTON '+label+' '+JSON.stringify(v))
     }
     console.log('STABLE EDITOR '+label+' '+JSON.stringify(measurements))
    }
    await images(page,frame,label);passes++;console.log('TOOL PASS '+label);
    }catch(e){failures.push('TOOL '+label+': '+e.message);console.error(failures.at(-1))}
   }
   await frame.locator('#priority-controls .pt-back').evaluate(e=>e.click());await frame.locator('.pt-catalog-row').first().waitFor();await page.waitForFunction(()=>!document.documentElement.classList.contains('pt57-tool-open'));await settle(page);
   assert(await nav.isVisible());assert((await page.evaluate(()=>scrollY))<=2,device+'/'+theme+' catalog scroll reset');
  }
  assert.equal(errors.length,0,errors.join('\n'));assert.equal(csp.length,0,csp.join('\n'));assert.equal(assetFailures.length,0,assetFailures.join('\n'));console.log(JSON.stringify({device,externalBlocked:external.length,errors:errors.length,csp:csp.length,assetFailures:assetFailures.length}));await context.close();
 }
 console.log('PT573_TOOL_PASS='+passes+'/'+(obsOnly?12:focused?8:120)+' PNG='+pngs+'/'+(obsOnly?0:focused?2:14)+' CATALOG='+lists+'/'+(obsOnly?12:focused?7:12));assert.equal(failures.length,0,failures.join('\n'));
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
