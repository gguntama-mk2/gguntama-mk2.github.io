'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');
const calendar=require('../pt_period7.js');
const root=process.cwd(),normal='wavu/periods/',archive='backfill-history/global-2026-12-06-bf28/';
const read=async p=>JSON.parse(await fs.readFile(path.join(root,p),'utf8'));
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.woff':'font/woff','.avif':'image/avif'};
const server=http.createServer(async(req,res)=>{
 try{const u=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
 if(!file.startsWith(root+path.sep)||!['GET','HEAD'].includes(req.method))return res.writeHead(403).end();
 const data=await fs.readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(req.method==='HEAD'?undefined:data);
 }catch(e){res.writeHead(404).end()}
});
async function main(){
 const n=await read(normal+'index.json'),a=await read(archive+'index.json'),entries={...a.entries,...n.entries},latest=Object.keys(entries).sort().at(-1);
 assert.equal(latest,'2026-12-12');
 const daydocs=new Map();
 for(const [day,gen] of Object.entries(entries))daydocs.set(day,await read((Object.hasOwn(n.entries,day)?normal:archive)+'generations/'+gen+'/day.json'));
 const expected=(kind,options={},excluded=[])=>{const p=calendar.plan(kind,{latest,...options}),ds=[...daydocs.keys()].filter(d=>d>=p.start&&d<=p.effectiveEnd&&!excluded.includes(d));return {matches:ds.reduce((n,d)=>n+daydocs.get(d).match_count,0),days:ds.length,elapsed:p.elapsedDays}};
 const year=expected('last365');assert.equal(year.matches,101525719);assert.equal(year.days,162);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});let passes=0;const failures=[];
 try{for(const [file,width] of [['analytics.html',1440],['m-analytics.html',390]]){
 const context=await browser.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
 let failure='none',blocked=0;
 const failGen=entries['2026-12-07'];
 await context.route('**/*',route=>{const req=route.request(),u=new URL(req.url());
 if(u.origin!==origin||!['GET','HEAD'].includes(req.method())){blocked++;return route.abort()}
 if(failure==='one'&&u.pathname.includes('/generations/'+failGen+'/day.json'))return route.fulfill({status:404,body:'fixture missing'});
 if(failure==='all'&&/\/generations\/[a-f0-9]{64}\/day\.json$/.test(u.pathname))return route.fulfill({status:404,body:'fixture missing'});
 return route.continue()});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const test=async(name,fn)=>{try{await fn();passes++;console.log('PASS '+file+' '+name)}catch(e){failures.push(file+' '+name+' '+String(e));console.log('FAIL '+file+' '+name+' '+String(e));}};
 const idle=()=>page.waitForFunction(()=>document.querySelector('#period-tabs')?.getAttribute('aria-busy')==='false',null,{timeout:90000});
 const rank=page.locator('#conditions [data-global-rank]'),version=page.locator('#filter-patch');
 const choose=async(id,value)=>{
   const field=page.locator('#'+id),label=await field.locator('option').evaluateAll((opts,v)=>opts.find(o=>o.value===v)?.textContent,value);assert(label,'option missing '+id+' '+value);
   if(await field.isVisible()){await field.selectOption(value);return}
   await page.locator('#'+id+' + .pt-date-dropdown').click();
   const dialog=page.locator('dialog.pt-date-dialog[open]');
   await dialog.locator('.pt-date-search').fill(label);
   await dialog.getByRole('button',{name:label,exact:true}).click();
 };
 const waitTotal=async(r)=>{await idle();await page.waitForFunction(({matches,days,elapsed})=>{const s=document.querySelector('#bf53-total-matches')?.textContent?.replace(/[,，]/g,'')||'';return s.includes('全バージョン合計 '+matches+'試合')&&s.includes(days+'/'+elapsed+'日収録')},r,{timeout:90000})};
 const tab=async(kind)=>{await page.locator('#period-tabs [data-period="'+kind+'"]').click();await idle()};
 const checkPartial=async()=>{await version.selectOption('game_version 30302');await rank.selectOption('破壊神陸');
 assert((await page.locator('#global-rank-status').textContent()).includes('6/21日'));
 assert((await page.locator('#tile-sides').textContent()).replace(/,/g,'').includes('138467'));
 assert.equal((await page.locator('#tile-characters').textContent()).trim(),'43');
 assert((await page.locator('#tile-players').textContent()).replace(/,/g,'').includes('14222'));
 assert((await page.locator('#usage-title').textContent()).includes('6/21日'));
 assert(!(await page.locator('#rank-title').textContent()).includes('6/21日'));
 };
 try{
 await page.goto(origin+'/'+file,{waitUntil:'domcontentloaded',timeout:30000});await idle();
 await test('day actual saved date selection',async()=>{await tab('day');await choose('period-date',latest);await waitTotal(expected('day',{day:latest}))});
 for(const [kind,opts] of [['week',{month:'2026-12',week:2}],['month',{month:'2026-12'}],['year',{year:2026}],['last7',{}],['last30',{}],['last365',{}]]){
 await test(kind+' actual period control',async()=>{await tab(kind);if(kind==='week'||kind==='month'){if(await page.locator('#period7-month').inputValue()!=='2026-12'){await choose('period7-month','2026-12');await idle()}}if(kind==='week'&&await page.locator('#period7-week').inputValue()!=='2'){await choose('period7-week','2');await idle()}if(kind==='year'&&await page.locator('#period7-year').inputValue()!=='2026'){await choose('period7-year','2026');await idle()}await waitTotal(expected(kind,opts))});
 }
 await test('annual detail and population separate',checkPartial);
 const groups=['入門生～天龍','拳帝～武神','鉄拳王～鉄拳神極','破壊神～破壊神弐','破壊神参','破壊神肆','破壊神伍','破壊神陸','破壊神漆','破壊神∞'];
 for(const group of groups)await test('rank '+group,async()=>{await rank.selectOption(group);assert((await page.locator('#global-rank-status').textContent()).includes('6/21日'));assert.equal(await rank.inputValue(),group);assert((await page.locator('#usage-title').textContent()).includes('6/21日'));if(group==='破壊神∞')assert((await page.locator('#tile-sides').textContent()).includes('未提供'))});
 await test('versions and all ranks restore',async()=>{for(const p of ['game_version 30101','game_version 30201','game_version 30202','game_version 30301']){await version.selectOption(p);assert(!(await page.locator('#global-rank-status').textContent()).includes('6/21日'))}await checkPartial();await rank.selectOption('');assert.equal((await page.locator('#global-rank-status').textContent()).trim(),'');await waitTotal(year);await rank.selectOption('破壊神陸')});
 for(const theme of ['gold','navy','heat','steel','jade','dojo'])await test('theme '+theme+' actual menu selection',async()=>{await page.locator('#a-menu').click();await page.locator('#a-menu-theme').selectOption(theme);await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme);await page.keyboard.press('Escape');const note=page.locator('#global-rank-status');assert(await note.isVisible());assert((await note.textContent()).includes('6/21日'));const geom=await note.evaluate(e=>({w:e.getBoundingClientRect().width,scroll:e.scrollWidth,client:e.clientWidth,viewport:innerWidth}));assert(geom.w>0&&geom.w<=geom.viewport+2&&geom.scroll<=geom.client+2,JSON.stringify(geom))});
 await test('range actual picker',async()=>{await tab('range');await choose('period-range-from','2026-12-06');await choose('period-range-to','2026-12-12');await page.locator('#period-range-apply').click();await waitTotal(expected('range',{from:'2026-12-06',to:'2026-12-12'}))});
 await test('single daily read failure UI',async()=>{failure='one';await tab('last7');await waitTotal(expected('last7',{},['2026-12-07']));const note=await page.locator('#period-message').textContent();assert(note.includes('2026-12-07')&&note.includes('失敗 1日'));});
 await test('all daily read failure retains previous UI',async()=>{const previous=await page.locator('#bf53-total-matches').textContent();failure='all';await tab('last30');assert.equal(await page.locator('#bf53-total-matches').textContent(),previous);assert((await page.locator('#period-message').textContent()).includes('現在の集計を維持'));failure='none'});
 await test('no page exceptions',async()=>assert.deepEqual(errors,[]));
 }finally{console.log('EXTERNAL_REQUESTS_BLOCKED '+file+' '+blocked+'; external requests permitted=0');await context.close()}
 }}finally{await browser.close();await new Promise(r=>server.close(r))}
 console.log(JSON.stringify({passes,failures,total:passes+failures.length}));if(failures.length)process.exitCode=1;
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1});
