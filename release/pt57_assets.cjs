'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const sum=b=>crypto.createHash('sha256').update(b).digest('hex');
const must=(b,m)=>{if(!b)throw Error('PT57 release refused: '+m)};
const plain=o=>o&&typeof o==='object'&&!Array.isArray(o);
function expand(root,out){
 const dir=path.join(root,'release/pt57'),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
 must(m.schema===1&&Array.isArray(m.files)&&Array.isArray(m.packs)&&Number.isSafeInteger(m.total)&&m.total<=600000000,'manifest');
 const fds=[],bounds=[];let total=0;
 try{
  for(const [i,p] of m.packs.entries()){
   must(p.name==='pack-'+String(i).padStart(3,'0')+'.bin'&&Number.isSafeInteger(p.bytes)&&p.bytes>0&&p.bytes<=8000001,'pack name/size');
   const file=path.join(dir,p.name);must(fs.lstatSync(file).isFile()&&!fs.lstatSync(file).isSymbolicLink(),'pack type');const raw=fs.readFileSync(file);must(raw.length===p.bytes&&sum(raw)===p.sha256,'pack checksum '+p.name);fds.push(fs.openSync(file,'r'));bounds.push({start:total,end:total+p.bytes});total+=p.bytes;
  }
  must(total===m.total,'pack total');let cursor=0,idx=0;const seen=new Set();let full=0,thumb=0,bg=0;
  for(const meta of m.files){
   must(plain(meta)&&typeof meta.path==='string'&&/^(?:media\/[0-9a-f]{20}\.(?:webp|png|woff2|svg|jpg)|portraits\/full\/[a-z0-9-]+-[0-9a-f]{20}\.webp|backgrounds\/(?:catalog\.json|(?:full|thumb)\/[0-9a-f]{64}\.webp))$/.test(meta.path)&&!seen.has(meta.path),'file path '+meta.path);
   seen.add(meta.path);full+=meta.path.startsWith('portraits/full/');thumb+=meta.path.startsWith('backgrounds/thumb/');bg+=meta.path.startsWith('backgrounds/full/');
   must(meta.offset===cursor&&Number.isSafeInteger(meta.bytes)&&meta.bytes>0&&meta.bytes<=30000000&&cursor+meta.bytes<=total,'file offset');
   const bytes=Buffer.allocUnsafe(meta.bytes);let n=0;
   while(n<bytes.length){
    while(idx<bounds.length&&cursor===bounds[idx].end)idx++;
    must(idx<bounds.length,'unexpected end');const q=bounds[idx],len=Math.min(bytes.length-n,q.end-cursor);
    const read=fs.readSync(fds[idx],bytes,n,len,cursor-q.start);must(read===len,'short read');
    cursor+=len;n+=len;
   }
   must(sum(bytes)===meta.sha256,'file checksum '+meta.path);const to=path.join(out,'assets/pt-tools/v57',meta.path);must(!fs.existsSync(to),'duplicate output '+meta.path);fs.mkdirSync(path.dirname(to),{recursive:true});fs.writeFileSync(to,bytes);
  }
  must(cursor===total&&full===43&&thumb===500&&bg===500&&seen.has('backgrounds/catalog.json'),'asset coverage');
  return {files:seen.size,bytes:total,portraits:full,backgrounds:bg};
 } finally{fds.forEach(fd=>fs.closeSync(fd))}
}
function statistics(root,out){
 const base=path.join(root,'wavu/history32'),manifest=JSON.parse(fs.readFileSync(path.join(base,'backfill/manifest.json'),'utf8'));
 must(manifest.schema==='project-t-backfill-manifest/1'&&Array.isArray(manifest.batches),'statistics manifest');
 const source=new Map(),date=/^\d{4}-\d{2}-\d{2}$/;
 // Only the already published approved backfill manifest and daily compact files, with no external requests.
 for(const batch of manifest.batches)for(const x of batch.days){
  must(date.test(x.day)&&/^[a-f0-9]{64}$/.test(x.compact_sha256),'invalid day receipt');
  const f=path.join(base,'backfill/days',x.day+'.json');const old=source.get(x.day);
  must(!old||old.hash===x.compact_sha256,'conflicting backfill day '+x.day);
  source.set(x.day,{file:f,hash:x.compact_sha256});
 }
 for(const name of fs.readdirSync(path.join(base,'days'))){
  if(!/^\d{4}-\d{2}-\d{2}\.json$/.test(name))continue;
  const day=name.slice(0,-5),file=path.join(base,'days',name);const hash=sum(fs.readFileSync(file));const old=source.get(day);
  must(!old||old.hash===hash,'conflicting daily and backfill '+day);source.set(day,{file,hash});
 }
 // The existing historical seed archive contains 32 verified daily records.
 const seed=path.join(base,'source-days.zip');
 const seedNames=cp.execFileSync('unzip',['-Z1',seed],{encoding:'utf8',maxBuffer:65536}).trim().split(/\r?\n/);
 must(seedNames.length===32,'seed count');let seedMatches=0;
 for(const name of seedNames){must(/^source-days\/\d{4}-\d{2}-\d{2}\.json$/.test(name),'seed path');const day=name.slice(12,-5),raw=cp.execFileSync('unzip',['-p',seed,name],{maxBuffer:2000000});const hash=sum(raw);seedMatches+=JSON.parse(raw).match_count;const old=source.get(day);must(!old||old.hash===hash,'conflicting seed '+day);source.set(day,{raw,hash})}
 must(seedMatches===17994055,'seed baseline');
 // Current public day index is checked against its immutable manifests; never call Wavu.
 const live=path.join(root,'wavu/periods'),liveIndex=JSON.parse(fs.readFileSync(path.join(live,'index.json'),'utf8'));
 must(liveIndex.schema==='project-t-period-index/1','live index');
 for(const [day,gen] of Object.entries(liveIndex.entries)){
  if(day<='2026-12-07')continue;
  must(date.test(day)&&/^[a-f0-9]{64}$/.test(gen),'live index entry');const dir=path.join(live,'generations',gen);const raw=fs.readFileSync(path.join(dir,'manifest.json'));must(sum(raw)===gen,'live manifest hash');const meta=JSON.parse(raw);must(meta.as_of===day,'live manifest date');const file=path.join(dir,'day.json'),body=fs.readFileSync(file),pin=meta.files['day.json'];must(pin.bytes===body.length&&pin.sha256===sum(body),'live day hash');
  // Compact historical copies can contain equivalent serialized data. Compare when both exist.
  const old=source.get(day);if(old){const other=old.raw||fs.readFileSync(old.file);must(JSON.stringify(JSON.parse(other))===JSON.stringify(JSON.parse(body)),'historic/live conflict '+day)}else source.set(day,{file,hash:pin.sha256})
 }
 const latest=[...source.keys()].sort().at(-1);must(latest,'no published days');
 const latestMs=Date.parse(latest+'T00:00:00Z');must(Number.isFinite(latestMs),'invalid latest');
 const normalized=new Map(),count=n=>Number.isSafeInteger(n)&&n>=0;
 for(const [day,{file,hash,raw}] of source){
  if(Date.parse(day+'T00:00:00Z')<latestMs-364*86400000)continue;
  const b=raw||fs.readFileSync(file);must(sum(b)===hash,'statistics receipt mismatch '+day);const d=JSON.parse(b);
  must(d.schema==='project-t-period-compact/1'&&d.period==='day'&&d.available_days===1&&d.first_day_jst===day&&d.last_day_jst===day&&d.day_boundary_jst==='22:20'&&count(d.match_count)&&Array.isArray(d.scopes),'daily shape '+day);
  normalized.set(day,d);
 }
 const period=(n)=>{
  let matches=0,missing=[],patches=new Map(),first='';
  for(let k=n-1;k>=0;k--){
   const day=new Date(latestMs-86400000*k).toISOString().slice(0,10);if(!first)first=day;
   const d=normalized.get(day);if(!d){missing.push(day);continue}matches+=d.match_count;
   for(const s of d.scopes){
    must(typeof s.patch==='string'&&s.days.length===1&&s.days[0]===day,'scope date');
    if(!patches.has(s.patch))patches.set(s.patch,{patch:s.patch,days:[],usage:new Map(),win:new Map(),rank:new Map(),rankSample:0,rankUnlisted:0});const p=patches.get(s.patch);must(!p.days.includes(day),'duplicate patch date');p.days.push(day);
    for(const key of ['usage','win','rank']){
     const metric=s.metrics?.[key];must(metric&&Array.isArray(metric.rows)&&count(metric.sample_count),'metric '+key);
     let sumN=0;const seen=new Set();
     for(const row of metric.rows){const [id,days,num,wins]=row;must(typeof id==='string'&&id.length<=100&&days===1&&count(num)&&!seen.has(id)&&(key!=='win'||(count(wins)&&wins<=num)),'row '+key);seen.add(id);sumN+=num;const v=p[key].get(id)||[0,0,0];v[0]++;v[1]+=num;if(key==='win')v[2]+=wins;p[key].set(id,v)}
     if(key==='rank'){must(sumN<=metric.sample_count,'rank denominator');p.rankSample+=metric.sample_count;p.rankUnlisted+=metric.sample_count-sumN}
    }
   }
  }
  const scopes=[...patches.values()].sort((a,b)=>a.patch.localeCompare(b.patch)).map(p=>({patch:p.patch,days:p.days,usage:[...p.usage].map(([id,a])=>[id,a[0],a[1]]),win:[...p.win].map(([id,a])=>[id,...a]),rank:[...p.rank].map(([id,a])=>[id,a[0],a[1]]),rankSample:p.rankSample,rankUnlisted:p.rankUnlisted}));
  must(scopes.length>0,'no period data');return {first,last:latest,available:n-missing.length,requested:n,missing,matches,boundary:'22:20',scopes};
 };
 const periods={day:period(1),week:period(7),month:period(30),year:period(365)};
 const data={source:'PROJECT T 公開済み日別集計',asOf:latest,periods};const target=path.join(out,'assets/pt-tools/v57/stats-current.js');fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,'window.PT_W4_SNAPSHOT='+JSON.stringify(data).replace(/</g,'\\u003c')+';\n');
 return {latest,periods:Object.fromEntries(Object.entries(periods).map(([k,p])=>[k,{available:p.available,requested:p.requested,matches:p.matches}]))};
}
module.exports={expand,statistics};
