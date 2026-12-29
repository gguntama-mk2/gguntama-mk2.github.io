/* Actual checked-out public data and actual PC/M HTML. Local GET/HEAD only. */
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const {webcrypto}=require('node:crypto');
if(!globalThis.crypto)Object.defineProperty(globalThis,'crypto',{value:webcrypto});
const engine=require('../pt_period7_engine.js');
const {chromium}=require('playwright');
const root=process.cwd();
const normal='wavu/periods/',archive='backfill-history/global-2026-12-06-bf28/';
const read=async p=>JSON.parse(await fs.readFile(path.join(root,p),'utf8'));
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.woff':'font/woff','.avif':'image/avif'};
const server=http.createServer(async(req,res)=>{
 try{const u=new URL(req.url,'http://localhost');const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
 if(!file.startsWith(root+path.sep)||!['GET','HEAD'].includes(req.method))return res.writeHead(403).end();
 const data=await fs.readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(req.method==='HEAD'?undefined:data);
 }catch(e){res.writeHead(404).end()}
});
async function main(){
 const n=await read(normal+'index.json'),a=await read(archive+'index.json'),idx={schema:n.schema,entries:{...a.entries,...n.entries},latest:Object.keys({...a.entries,...n.entries}).sort().at(-1)};
 const roots={default:normal};for(const day of Object.keys(a.entries))if(!Object.hasOwn(n.entries,day))roots[day]=archive;
 const fetcher=async p=>{try{const b=await fs.readFile(path.resolve(root,p));return{ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}}catch(e){return{ok:false}}};
 const hi=await read('wavu/history32/index.json'),year=await read('wavu/history32/generations/'+hi.entries[hi.latest]+'/year.json');
 const latest=idx.latest;assert.equal(hi.latest,latest);
 const day='2026-10-26',month=day.slice(0,7),week=4;
 assert(Object.hasOwn(idx.entries,day),'new historical date missing');
 const cases=[['day',{day}],['week',{month,week}],['month',{month}],['year',{year:+latest.slice(0,4)}],['last7',{}],['last30',{}],['last365',{}],['range',{from:'2026-09-12',to:'2026-09-14'}]];
 const results={};for(const [kind,opts] of cases){const r=await engine.run(kind,opts,{index:idx,roots,fetcher});assert(r.ready);results[kind]=r;console.log('PASS REAL_ENGINE '+kind+' '+r.availableDays+' '+r.matchCount)}
 assert.equal(results.day.matchCount,583338);assert.equal(results.range.matchCount,2105667);assert.equal(results.range.availableDays,3);assert.equal(results.last365.availableDays,year.available_days);assert.equal(results.last365.matchCount,year.match_count);
 assert.equal(results.last365.scopes.length,year.scopes.length);
 for(const s of year.scopes){const t=results.last365.scopes.find(x=>x.patch===s.patch);assert.deepEqual(t.days,s.days);
 for(const [k,m] of Object.entries(s.metrics)){const z=t.metrics[k];assert.equal(z.sample_count,m.sample_count);assert.equal(z.rows.length,m.rows.length);const map=new Map(z.rows.map(r=>[JSON.stringify(r.id),r]));for(const row of m.rows){const v=map.get(JSON.stringify(row[0]));assert.equal(v.days_with_published_row,row[1]);assert.equal(v.count,row[2]);if(row.length===4)assert.equal(v.wins,row[3]);}}}
 console.log('PASS REAL_ANNUAL_ALL_METRICS '+year.available_days+' '+year.match_count);
 const resumed=await engine.run('range',{from:'2024-12-02',to:'2025-02-20'},{index:idx,roots,fetcher});
 assert(resumed.ready);assert.equal(resumed.availableDays,77);assert.equal(resumed.matchCount,53580943);
 console.log('PASS RESUME09 RANGE '+resumed.availableDays+' '+resumed.matchCount);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 try{for(const [file,width] of [['analytics.html',1440],['m-analytics.html',390]]){
 const context=await browser.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
 await context.route('**/*',route=>{const req=route.request();return new URL(req.url()).origin===origin&&['GET','HEAD'].includes(req.method())?route.continue():route.abort()});
 const page=await context.newPage();try{
 await page.goto(origin+'/'+file,{waitUntil:'domcontentloaded',timeout:30000});
 const waitIdle=()=>page.waitForFunction(()=>document.querySelector('#period-tabs')?.getAttribute('aria-busy')==='false',null,{timeout:90000});
 await waitIdle();
 assert.equal(await page.locator('#period-latest,#period-refresh').count(),0);
 assert.equal(await page.locator('#period-commands').isVisible(),false);
 assert.equal(await page.locator('#period-status').isVisible(),false);
 const initialStrip=await page.locator('#period-status').evaluate(e=>e.getBoundingClientRect().height);assert.equal(initialStrip,0);
 console.log('PASS COMPACT_DAILY_UI '+file);
 const dates=await page.locator('#period-date option').evaluateAll(a=>a.map(x=>x.value).filter(Boolean).sort());assert.deepEqual(dates,Object.keys(idx.entries).sort());
 console.log('PASS '+file+' saved dates '+dates.length);
 const waitResult=async(kind)=>{const r=results[kind];await page.waitForFunction(({matches,available,days})=>{
 const status=document.getElementById('period-message')?.textContent||'',total=document.getElementById('bf53-total-matches')?.textContent||'';
 return document.querySelector('#period-tabs')?.getAttribute('aria-busy')==='false'&&status.includes('収録 '+available+'/'+days+'日')&&['全バージョン合計 ','選んだ期間の全バージョンを合算 / '].some(prefix=>total.replace(/[,，]/g,'').includes(prefix+matches+'試合'));
 },{matches:r.matchCount,available:r.availableDays,days:r.elapsedDays},{timeout:90000});console.log('PASS '+file+' '+kind+' '+r.availableDays+' '+r.matchCount)};
 const choose=async(id,value)=>{
 const field=page.locator('#'+id);
 const label=await field.locator('option').evaluateAll((opts,v)=>opts.find(o=>o.value===v)?.textContent,value);
 assert(label,'option missing '+id+' '+value);
 await page.locator('#'+id+' + .pt-date-dropdown').click();
 const dialog=page.locator('dialog.pt-date-dialog[open]');
 await dialog.locator('.pt-date-search').fill(label);
 await dialog.getByRole('button',{name:label,exact:true}).click();
 };
 await choose('period-date',day);await waitResult('day');
 for(const kind of ['week','month','year','last7','last30','last365']){
  await page.locator('#period-tabs [data-period="'+kind+'"]').click();await waitIdle();
  if(kind==='week'){await choose('period7-month',month);await waitIdle();await choose('period7-week',String(week));}
  if(kind==='month'){await choose('period7-month',month);}
  if(kind==='year'){await choose('period7-year',latest.slice(0,4));}
  await waitResult(kind);
 }
 await page.locator('#period-tabs [data-period="range"]').click();
 await waitIdle();
 assert(await page.locator('#period-range-apply').isVisible());assert(await page.locator('#period-commands').isVisible());console.log('PASS RANGE_APPLY_RETAINED '+file);
 for(const theme of ['gold','navy','heat','steel','jade','dojo']){
  await page.locator('#a-menu-theme').evaluate((s,t)=>{s.value=t;s.dispatchEvent(new Event('change',{bubbles:true}))},theme);
  await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme);
  await page.locator('#period-range-from').locator('..').locator('.pt-date-trigger').click();
  const dialog=page.locator('dialog.pt-date-dialog[open]');
  await dialog.locator('select[aria-label="年"]').selectOption('2026');
  // Cover four-, five- and six-week months, without new archive requests.
  const measure=()=>dialog.evaluate(e=>{const grid=e.querySelector('.pt-date-grid'),r=e.getBoundingClientRect(),g=grid.getBoundingClientRect(),slots=[...grid.children].slice(7),heights=slots.map(x=>x.getBoundingClientRect().height);return {w:r.width,h:r.height,gw:g.width,gh:g.height,slots:slots.length,heights,days:grid.querySelectorAll('.pt-date-cell').length,blank:grid.querySelectorAll('.pt-date-blank[aria-hidden="true"]').length}});
  let fixed;
  for(let mo=1;mo<=12;mo++){
   await dialog.locator('select[aria-label="月"]').selectOption(String(mo));
   const v=await measure(),expected=new Date(Date.UTC(2026,mo,0)).getUTCDate();
   assert.equal(v.slots,42);assert.equal(v.days,expected);assert.equal(v.blank,42-expected);assert(v.heights.every(h=>Math.abs(h-v.heights[0])<0.1));
   const size=[v.w,v.h,v.gw,v.gh];if(fixed)assert(size.every((n,i)=>Math.abs(n-fixed[i])<0.1),JSON.stringify({theme,mo,fixed,size}));else fixed=size;
  }
  console.log('PASS FIXED_MONTH_SIZE '+file+' '+theme+' 12/12');
  await dialog.locator('select[aria-label="月"]').selectOption('9');
  assert(await dialog.getByRole('button',{name:'2026-09-12 収録済み',exact:true}).isEnabled());
  const geometry=await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,w:innerWidth,h:innerHeight,scroll:e.scrollWidth,client:e.clientWidth}});
  assert(geometry.left>=-1&&geometry.right<=geometry.w+1&&geometry.top>=-1&&geometry.bottom<=geometry.h+1&&geometry.scroll<=geometry.client+1,JSON.stringify(geometry));
  const glyph=await page.locator('#period-range-from').locator('..').locator('.pt-date-glyph').evaluate(e=>getComputedStyle(e).backgroundImage);
  assert(glyph.includes('pt-calendar-icon.webp'));const iconLoaded=await page.locator('#period-range-from').locator('..').locator('.pt-date-glyph').evaluate(async e=>{const url=getComputedStyle(e).backgroundImage.slice(5,-2);const img=new Image();img.src=url;await img.decode();return img.naturalWidth===64&&img.naturalHeight===64});assert(iconLoaded,'dedicated calendar icon must decode');
  await dialog.getByRole('button',{name:'2026-09-12 収録済み',exact:true}).click();
  assert.equal(await page.locator('#period-range-from').inputValue(),'2026-09-12');
  await choose('period-range-to','2026-09-14');
  assert((await page.locator('#period-range-hint').textContent()).includes('収録 3/3日'));
  await page.locator('#period-range-apply').click();await waitResult('range');
  console.log('PASS REAL_PAGE_DATE_THEME '+file+' '+theme);
 }
 await choose('period-range-from','2026-09-14');await choose('period-range-to','2026-09-12');
 assert(await page.locator('#period-range-apply').isDisabled());
 console.log('PASS REAL_PAGE_RANGE_REVERSED '+file);
 }finally{await context.close()}
 }}finally{await browser.close();await new Promise(r=>server.close(r))}
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1});
