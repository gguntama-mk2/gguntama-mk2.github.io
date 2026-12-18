/* PROJECT T period7 isolated engine. Reads published, SHA256-verified day.json only. */
'use strict';
(function(root,factory){const api=factory(root.PT_PERIOD7||(typeof require==='function'?require('./pt_period7.js'):null));if(typeof module==='object'&&module.exports)module.exports=api;else root.PT_PERIOD7_ENGINE=api;})(typeof globalThis==='object'?globalThis:this,function(calendar){
if(!calendar)throw Error('PT_PERIOD7_REQUIRED');
const F=['day','week','month','year','last7','last30','last365','range'];
const LIMIT=2*1024*1024;
function check(ok,msg){if(!ok)throw Error(msg)}
function iso(d){return /^\d{4}-\d{2}-\d{2}$/.test(d)}
async function load(path,base,fetcher=fetch){const res=await fetcher(base+path,{credentials:'omit',redirect:'error',cache:'default'});check(res.ok,'FETCH_FAILED:'+path);const bytes=new Uint8Array(await res.arrayBuffer());check(bytes.length<=LIMIT,'SIZE_LIMIT:'+path);return bytes}
async function digest(bytes){check(globalThis.crypto?.subtle,'SHA256_UNAVAILABLE');return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('')}
function decode(bytes){return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}
function safeIndex(index){check(index?.schema==='project-t-period-index/1'&&index.entries&&typeof index.entries==='object','BAD_INDEX');check(index.latest===Object.keys(index.entries).sort().at(-1),'BAD_LATEST');return index}
function asInt(n){return Number.isSafeInteger(n)&&n>=0}
function validDaily(doc,date){check(doc?.schema==='project-t-period-compact/1'&&doc.period==='day'&&doc.requested_days===1&&doc.first_day_jst===date&&doc.last_day_jst===date&&doc.available_days===1&&doc.coverage_complete===true&&doc.day_boundary_jst==='22:20'&&asInt(doc.match_count),'BAD_DAILY:'+date);check(Array.isArray(doc.scopes)&&doc.scopes.length>0,'NO_SCOPES:'+date);let sample=0;const patches=new Set();for(const s of doc.scopes){check(/^game_version [1-9]\d{0,5}$/.test(s.patch)&&!patches.has(s.patch)&&s.days?.length===1&&s.days[0]===date,'BAD_SCOPE:'+date);patches.add(s.patch);const m=s.metrics;check(m&&['rank','usage','win','matchup'].every(k=>Array.isArray(m[k]?.rows)&&asInt(m[k].sample_count)),'BAD_METRICS:'+date);check(m.usage.sample_count===m.win.sample_count&&m.win.sample_count===m.matchup.sample_count,'SAMPLE_MISMATCH:'+date);sample+=m.usage.sample_count;for(const [k,metric] of Object.entries(m)){const seen=new Set();for(const row of metric.rows){const pair=k==='matchup',wins=k==='win'||pair;check(Array.isArray(row)&&row.length===(wins?4:3)&&row[1]===1&&asInt(row[2])&&row[2]>=30&&(!wins||(asInt(row[3])&&row[3]<=row[2])),'BAD_ROW:'+date+':'+k);const key=JSON.stringify(row[0]);check(!seen.has(key),'DUP_ROW:'+date+':'+k);seen.add(key)}}}check(sample===doc.match_count*2,'TOTAL_MISMATCH:'+date);return doc}
async function readVerifiedDay(date,index,roots,fetcher){const generation=index.entries[date];check(/^[a-f0-9]{64}$/.test(generation||''),'NO_GENERATION:'+date);const root=roots[date]||roots.default;check(root,'NO_ROOT:'+date);const dir=`generations/${generation}/`;const mb=await load(dir+'manifest.json',root,fetcher);check(await digest(mb)===generation,'MANIFEST_HASH:'+date);const manifest=decode(mb);check(manifest.schema==='project-t-period-generation/1'&&manifest.as_of===date,'MANIFEST_DATE:'+date);const meta=manifest.files?.['day.json'];check(meta&&asInt(meta.bytes)&&/^[a-f0-9]{64}$/.test(meta.sha256),'MANIFEST_DAY:'+date);const db=await load(dir+'day.json',root,fetcher);check(db.length===meta.bytes&&await digest(db)===meta.sha256,'DAY_HASH:'+date);return validDaily(decode(db),date)}
function accumulator(plan){const expected=new Set();for(let d=plan.start;d<=plan.effectiveEnd;d=calendar.shift(d,1))expected.add(d);const byDate=new Set();let matches=0;const scopes=new Map();function add(date,doc){check(expected.has(date)&&!byDate.has(date),'DATE_OUT_OF_RANGE_OR_DUPLICATE');validDaily(doc,date);byDate.add(date);matches+=doc.match_count;for(const s of doc.scopes){let target=scopes.get(s.patch);if(!target){target={patch:s.patch,days:[],metrics:{}};for(const k of ['rank','usage','win','matchup'])target.metrics[k]={sample_count:0,rows:new Map()};scopes.set(s.patch,target)}target.days.push(date);for(const k of ['rank','usage','win','matchup']){const src=s.metrics[k],dst=target.metrics[k];dst.sample_count+=src.sample_count;for(const row of src.rows){const key=JSON.stringify(row[0]);let v=dst.rows.get(key);if(!v){v={id:row[0],days_with_published_row:0,denominator:0,wins:0};dst.rows.set(key,v)}v.days_with_published_row++;v.denominator+=row[2];if(row.length===4)v.wins+=row[3]}}}}
function finish(){const coverage=calendar.coverage(plan,byDate);const out=[];for(const s of scopes.values()){const metrics={};for(const k of ['rank','usage','win','matchup']){const m=s.metrics[k];metrics[k]={sample_count:m.sample_count,unit:k==='rank'?'daily_player_observations':'match_sides',rows:[...m.rows.values()].map(r=>({id:r.id,days_with_published_row:r.days_with_published_row,count:r.denominator,...(k==='win'||k==='matchup'?{wins:r.wins,losses:r.denominator-r.wins,win_rate:r.wins/r.denominator}:{share_lower_bound:r.denominator/m.sample_count})})),published_only:true}}out.push({patch:s.patch,days:s.days.sort(),metrics})}
return {kind:plan.kind,range:{start:plan.start,end:plan.end,effectiveEnd:plan.effectiveEnd},requestedDays:plan.requestedDays,elapsedDays:plan.elapsedDays,availableDays:coverage.availableDays,missingDays:coverage.missingDays,partial:plan.partial,matchCount:matches,scopes:out,warning:'掲載済み行のみの集計。非掲載・欠測は0ではない。人数は延べ日別観測でありユニーク人数ではない。',ready:coverage.availableDays>0}}return {add,finish}}
function aggregate(plan,docs){const acc=accumulator(plan);for(const [date,doc] of docs)acc.add(date,doc);return acc.finish()}
async function run(kind,options,{index,roots,fetcher=fetch,onProgress,onVerifiedDay,allowPartialRead=false,signal}={}){safeIndex(index);const plan=calendar.plan(kind,{...options,latest:index.latest});const dates=Object.keys(index.entries).filter(d=>d>=plan.start&&d<=plan.effectiveEnd).sort();
 if(kind==='range')check(Object.prototype.hasOwnProperty.call(index.entries,plan.start)&&Object.prototype.hasOwnProperty.call(index.entries,plan.end),'RANGE_ENDPOINT_NOT_ARCHIVED');
 const acc=accumulator(plan),failedDays=[];
 const notAborted=()=>check(!signal?.aborted,'PERIOD_ABORTED');
 for(let i=0;i<dates.length;i+=4){
  notAborted();
  const batch=await Promise.all(dates.slice(i,i+4).map(async date=>{
   try{return [date,await readVerifiedDay(date,index,roots,fetcher)]}
   catch(err){notAborted();if(!allowPartialRead)throw err;return [date,null]}
  }));
  notAborted();
  for(const [date,doc] of batch){
   if(!doc){failedDays.push(date);continue}
   acc.add(date,doc);
   if(typeof onVerifiedDay==='function')onVerifiedDay(date,doc);
  }
  if(typeof onProgress==='function')onProgress(Math.min(i+4,dates.length),dates.length);
 }
 notAborted();
 const result=acc.finish();
 return allowPartialRead?{...result,failedDays}:result;
}
return Object.freeze({run,aggregate,validDaily,safeIndex,readVerifiedDay,F});
});
