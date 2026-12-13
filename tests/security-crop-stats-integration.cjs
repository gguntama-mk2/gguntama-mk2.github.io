/* Exact candidate pages; synthetic identities and image upload only; no external requests. */
const assert=require('node:assert/strict'), http=require('node:http'), fs=require('node:fs/promises'), path=require('node:path');
const {chromium}=require('playwright'), {sheetFixture}=require('./admin-test-fixtures.cjs');
const root=process.cwd(), chars=[{id:'alisa',name:'Alisa test',en:'Alisa',moves:[{k:0,name:'test',a:{command:'LP'}}]},{id:'bryan',name:'Bryan test',en:'Bryan',moves:[{k:0,name:'test',a:{command:'LP'}}]}], sheet=sheetFixture(chars);
const preview='<!doctype html><meta charset="utf-8"><script>var CHARACTERS='+JSON.stringify(sheet.meta)+';var COLS=[{id:"command",label:"Command"}],INFO_TAGS=[],COMBOS={};function moveInfo(){return {tags:[]}};</script><script src="/pt-admin-preview-data02.js"></script>';
const types={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'application/javascript;charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.jpg':'image/jpeg'};
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost'),p=decodeURIComponent(u.pathname);if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return}if(sheet.staticData(p,res))return;if(p==='/pc.html'&&u.searchParams.get('ptpreview')==='1'){res.writeHead(200,{'Content-Type':types['.html']}).end(preview);return}const f=path.resolve(root,'.'+p);if(!f.startsWith(root+path.sep)||p.split('/').some(v=>v.startsWith('.'))){res.writeHead(403).end();return}res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'}).end(await fs.readFile(f));}catch{if(!res.headersSent)res.writeHead(404);res.end();}});
async function contextFor(browser,origin,width,admin){
 const ctx=await browser.newContext({viewport:{width,height:850},serviceWorkers:'block'});let uploads=[];
 await ctx.route('**/*',async route=>{const req=route.request(),u=new URL(req.url()),p=u.pathname;
 const reply=(status,data)=>route.fulfill({status,contentType:'application/json',headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Credentials':'true'},body:JSON.stringify(data)});
 if(p.startsWith('/api/v1/')){
 if(admin&&u.origin===origin&&req.method()==='POST'&&p==='/api/v1/admin/px-overrides/set'){uploads.push({body:req.postDataBuffer(),headers:req.headers()});return reply(200,{ok:true});}
 if(req.method()!=='GET')return route.abort();
 if(!admin)return reply(401,{detail:'Synthetic signed-out'});
 if(p==='/api/v1/me')return reply(200,{is_admin:true,display_name:'Synthetic admin',project_t_id:'11111111-2222-4333-8444-555555555555',csrf_token:'synthetic-csrf'});
 if(p==='/api/v1/admin/px-overrides')return reply(200,{items:[]});
 const d=sheet.apiData(p);if(d!==undefined)return reply(200,d);
 return reply(404,{detail:'Unrelated fixture endpoint'});
 }
 return u.origin===origin&&['GET','HEAD'].includes(req.method())?route.continue():route.abort();
 });return {ctx,uploads};
}
async function adminTest(browser,origin,width){
 const {ctx,uploads}=await contextFor(browser,origin,width,true);const page=await ctx.newPage();
 try{
 await page.goto(origin+'/admin.html',{waitUntil:'domcontentloaded'});await page.locator('#tabs:not([hidden])').waitFor({timeout:60000});await page.locator('button[data-tab="px"]').click();
 const picker=page.locator('#secPx section.pt-px-sec').filter({hasText:'目元画像（対戦履歴）'}).locator('input[type=file]');await picker.waitFor({state:'attached',timeout:60000});
 const img=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=960;c.height=240;let g=c.getContext('2d');g.fillStyle='#ce2a33';g.fillRect(0,0,480,240);g.fillStyle='#127bb5';g.fillRect(480,0,480,240);return c.toDataURL('image/png').split(',')[1];}),'base64');
 const open=async()=>{await picker.setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:img});await page.locator('.pt-px-crop-dialog').waitFor({state:'visible',timeout:10000});};
 await open();assert(await page.locator('link[href*="pt-admin-px-crop-security.css"]').evaluate(e=>!!e.sheet));const geometry=await page.locator('.pt-px-crop-overlay').evaluate(e=>({pos:getComputedStyle(e).position,display:getComputedStyle(e).display,box:getComputedStyle(e.querySelector('.pt-px-crop-dialog')).display,canvas:getComputedStyle(e.querySelector('canvas')).touchAction}));assert.deepEqual(geometry,{pos:'fixed',display:'grid',box:'grid',canvas:'none'});console.log('PASS admin '+width+' real page CSS and dialog');
 await page.keyboard.press('Escape');await page.locator('.pt-px-crop-overlay').waitFor({state:'detached'});assert.equal(uploads.length,0);console.log('PASS admin '+width+' cancel produces no upload');
 await open();await page.getByRole('button',{name:'この範囲で決定',exact:true}).click();await page.locator('.pt-px-crop-overlay').waitFor({state:'detached'});await page.waitForFunction(()=>document.querySelector('#secPx [role=status]')?.dataset.state==='ok');assert.equal(uploads.length,1);const u=uploads[0];assert.equal(u.headers['x-csrf-token'],'synthetic-csrf');assert(u.body.includes(Buffer.from('name="image"; filename="eye.rgba"')));assert(u.body.includes(Buffer.from('application/vnd.projectt.eye-rgba')));const boundary=u.headers['content-type'].split('boundary=')[1];assert(boundary);const start=u.body.indexOf(Buffer.from('\r\n\r\n'),u.body.indexOf(Buffer.from('filename="eye.rgba"')))+4;const end=u.body.indexOf(Buffer.from('\r\n--'+boundary),start);assert.equal(end-start,480*120*4);console.log('PASS admin '+width+' real picker confirm and synthetic RGBA upload');
 }finally{await ctx.close()}
}
async function statsTest(browser,origin,width,reducedMotion,navOnly=false){
 const {ctx}=await contextFor(browser,origin,width,false);const page=await ctx.newPage();await page.emulateMedia({reducedMotion});
 try{await page.goto(origin+'/m-stats.html?from=sp&ptmobile=1',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.documentElement.dataset.ptM30Stats==='1'&&!document.documentElement.hasAttribute('data-pt-m30-pending'),null,{timeout:30000});if(!navOnly){assert(await page.locator('link[href*="pt-mobile-stats-deco-security.css"]').evaluate(e=>!!e.sheet));const d=await page.locator('#ptDeco').evaluate(e=>({count:document.querySelectorAll('#ptDeco').length,shapes:e.children.length,position:getComputedStyle(e).position,display:getComputedStyle(e).display,willChange:getComputedStyle(e.querySelector('.s')).willChange}));assert.equal(d.count,1);assert.equal(d.shapes,14);assert.equal(d.position,'fixed');assert.equal(d.display,'block');assert.equal(d.willChange,reducedMotion==='reduce'?'auto':'transform');console.log('PASS stats '+width+' '+reducedMotion+' real page readiness, stylesheet and 14 shapes');}
 const nav=page.locator('body > nav.pagenav.hdr-sp');assert.equal(await nav.count(),1);assert(await nav.locator('button[data-go=stats][aria-current=page]').isVisible());assert(await nav.locator('button[data-go=sheet]').isVisible());assert.equal(await nav.locator('button[data-go=stats] .ptM32-label').count(),1);assert.equal(await page.locator('#ptM17StatsNav').count(),0);assert.equal(await page.locator('#secTotal').count(),1);assert.equal(await page.locator('#secRecent').count(),1);console.log('PASS stats '+width+' '+reducedMotion+' existing navigation and statistics sections');
 }finally{await ctx.close()}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;let browser;try{browser=await chromium.launch({headless:true});await statsTest(browser,origin,390,'no-preference',true);await statsTest(browser,origin,390,'reduce');console.log('INTEGRATED_ACCEPTANCE=PASS');}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
