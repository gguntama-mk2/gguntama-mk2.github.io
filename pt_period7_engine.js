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
// RankBlocks01: 日・約10日・月のまとまりから、選んだ期間ちょうどの段位別集計を組み立てる。
const RB_NAME=/^(?:day\/\d{4}-\d{2}-\d{2}|part\/\d{4}-\d{2}-[123]|month\/\d{4}-\d{2})$/;
function rankIndex(v){check(v?.schema==='project-t-rank-blocks/1'&&Array.isArray(v.ranks)&&v.ranks.length>0&&v.ranks.length<=60&&Array.isArray(v.days)&&v.days.every(iso)&&v.files&&typeof v.files==='object','BAD_RANK_INDEX');for(const [k,f] of Object.entries(v.files))check(RB_NAME.test(k)&&Array.isArray(f)&&f.length>=4&&iso(f[0])&&iso(f[1])&&f[0]<=f[1]&&asInt(f[2])&&/^[a-f0-9]{64}$/.test(f[3]),'BAD_RANK_INDEX:'+k);return v}
function rankPlan(index,start,end){const level=n=>n.startsWith('month/')?0:n.startsWith('part/')?1:2,done=new Set(),names=[],inside=index.days.filter(d=>d>=start&&d<=end);
 for(const [name,f] of Object.entries(index.files).filter(([,f])=>f[0]>=start&&f[0]<=end).sort((a,b)=>level(a[0])-level(b[0]))){const covered=index.days.filter(d=>d>=f[0]&&d<=f[1]);if(!covered.length||covered.some(d=>d<start||d>end||done.has(d)))continue;covered.forEach(d=>done.add(d));names.push(name)}
 check(done.size===inside.length,'RANK_PLAN');return {names,days:inside}}
function rankAccumulator(){return {days:[],sides:0,ranks:[],short:[],rows:new Map(),pairs:new Map()}}
function rankAdd(map,key,w,l){const v=map.get(key);if(v){v[0]+=w;v[1]+=l}else map.set(key,[w,l])}
function rankAbsorb(acc,s,size){check(Array.isArray(s.days)&&s.days.length>0&&s.days.every(d=>iso(d)&&!acc.days.includes(d))&&asInt(s.sides)&&Array.isArray(s.chars)&&s.ranks?.length===size&&s.short?.length===size&&s.ranks.every(asInt)&&s.short.every(asInt)&&Array.isArray(s.rows)&&s.rows.length%4===0&&Array.isArray(s.pairs),'BAD_RANK_SCOPE');
 acc.days.push(...s.days);acc.sides+=s.sides;for(let i=0;i<size;i++){acc.ranks[i]=(acc.ranks[i]||0)+s.ranks[i];acc.short[i]=(acc.short[i]||0)+s.short[i]}
 const C=s.chars,n=C.length,seen=Array(size).fill(0);
 for(let i=0;i<s.rows.length;i+=4){const [r,c,w,l]=s.rows.slice(i,i+4);check(asInt(r)&&r<size&&asInt(c)&&c<n&&asInt(w)&&asInt(l)&&w+l>=30,'BAD_RANK_ROW');seen[r]+=w+l;rankAdd(acc.rows,r+'|'+C[c],w,l)}
 check(seen.every((x,i)=>x<=s.ranks[i]),'BAD_RANK_SUM');
 s.pairs.forEach((m,g)=>{check(Array.isArray(m)&&m.length%3===0,'BAD_RANK_PAIR');let k=0;for(let i=0;i<m.length;i+=3){k+=m[i];check(asInt(k)&&k<n*n&&asInt(m[i+1])&&asInt(m[i+2]),'BAD_RANK_PAIR');rankAdd(acc.pairs,g+'|'+C[Math.floor(k/n)]+'|'+C[k%n],m[i+1],m[i+2])}});return acc}
// versions=true は、異なるバージョンどうしの合算。切り替わり日は同じ日が両方の版に入るため、日付は重ねて数えない。
function rankCombine(list,size,versions=false){const out=rankAccumulator();for(const a of list){check(versions||a.days.every(d=>!out.days.includes(d)),'RANK_DUP_DAY');out.days.push(...a.days.filter(d=>!out.days.includes(d)));out.sides+=a.sides;for(let i=0;i<size;i++){out.ranks[i]=(out.ranks[i]||0)+(a.ranks[i]||0);out.short[i]=(out.short[i]||0)+(a.short[i]||0)}for(const key of ['rows','pairs'])for(const [k,[w,l]] of a[key])rankAdd(out[key],k,w,l)}out.days.sort();return out}
async function rankLoad(start,end,{fetcher=fetch,root='./wavu/rank-blocks/',index=null,signal}={}){
 if(!index)index=rankIndex(decode(await load('index.json',root,(u,o)=>fetcher(u,{...o,cache:'no-cache'}))));
 const plan=rankPlan(index,start,end),patches=new Map();
 for(let i=0;i<plan.names.length;i+=6){check(!signal?.aborted,'PERIOD_ABORTED');
  for(const [name,d] of await Promise.all(plan.names.slice(i,i+6).map(async name=>{const f=index.files[name],b=await load(name+'.json',root,fetcher);check(b.length===f[2]&&await digest(b)===f[3],'RANK_HASH:'+name);return [name,decode(b)]}))){
   check(d?.schema==='project-t-rank-block/1'&&Array.isArray(d.scopes),'BAD_RANK_BLOCK:'+name);
   for(const s of d.scopes){check(/^game_version [1-9]\d{0,5}$/.test(s.patch)&&s.days.every(x=>x>=start&&x<=end),'BAD_RANK_BLOCK:'+name);if(!patches.has(s.patch))patches.set(s.patch,rankAccumulator());rankAbsorb(patches.get(s.patch),s,index.ranks.length)}}}
 check([...patches.values()].reduce((n,a)=>n+a.days.length,0)>=plan.days.length,'RANK_DAYS');return {index,days:plan.days,patches}}
// 公開済みの日次（段位の内訳つき）を、同じ形に直す。まとまりがまだ無い新しい日のため。
function rankFromDetail(day,sides,detail,index,groupOf){const size=index.ranks.length,pos=new Map(index.ranks.map((r,i)=>[r,i])),a=rankAccumulator();check(detail?.rank_status==='AVAILABLE','RANK_DETAIL');a.days.push(day);a.sides=sides;a.ranks=Array(size).fill(0);
 for(const [r,n] of detail.rank_totals){check(pos.has(r),'RANK_NAME');a.ranks[pos.get(r)]=n}a.short=a.ranks.map(n=>n?0:1);
 for(const [c,r,w,l] of detail.rank_rows)rankAdd(a.rows,pos.get(r)+'|'+c,w,l);for(const [c,r,o,w,l] of detail.matchup_rows)rankAdd(a.pairs,groupOf(r)+'|'+c+'|'+o,w,l);return a}
// 1つの段位帯の表示用集計。母数は、その段位帯の全参加回数。
function rankGroupView(acc,ranks,group,index,minimum=30){const pos=ranks.map(r=>index.ranks.indexOf(r));check(pos.every(i=>i>=0),'RANK_NAME');
 const denominator=pos.reduce((n,i)=>n+(acc.ranks[i]||0),0),chars=new Map();let covered=0;
 for(const [k,[w,l]] of acc.rows){const cut=k.indexOf('|');if(!pos.includes(Number(k.slice(0,cut))))continue;rankAdd(chars,k.slice(cut+1),w,l);covered+=w+l}
 const partial=denominator-covered>denominator*.005,usage=[],win=[],matchup=[],byChar=new Map(),sums=new Map();
 for(const [id,[w,l]] of chars){const n=w+l;if(n<minimum)continue;usage.push({id,count:n,share:n/denominator,partial});win.push({id,denominator:n,wins:w,losses:l,win_rate:w/n,partial})}
 const mine=[];for(const [k,[w,l]] of acc.pairs){const [g,a,b]=k.split('|');if(Number(g)!==group)continue;mine.push([a,b,w,l]);sums.set(a,(sums.get(a)||0)+w+l)}
 for(const [a,b,w,l] of mine){const c=chars.get(a),n=w+l;if(!c||n<minimum)continue;matchup.push({id:[a,b],denominator:n,wins:w,losses:l,win_rate:w/n,partial:sums.get(a)<(c[0]+c[1])*.995})}
 for(const i of pos)for(const [k,[w,l]] of acc.rows){const cut=k.indexOf('|');if(Number(k.slice(0,cut))!==i)continue;const id=k.slice(cut+1);if(!byChar.has(id))byChar.set(id,[]);byChar.get(id).push([index.ranks[i],w,l])}
 return {denominator,covered,partial,usage,win,matchup,byChar,shortDays:pos.length===1?acc.short[pos[0]]||0:0}}
return Object.freeze({run,aggregate,validDaily,safeIndex,readVerifiedDay,F,rankIndex,rankPlan,rankLoad,rankCombine,rankFromDetail,rankGroupView});
});
