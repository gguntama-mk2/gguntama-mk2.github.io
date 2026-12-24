const PTStatisticsModel37=(()=>{
'use strict';
const keys=['rank','usage','win','matchup'];
function onlyString(s){return typeof s==='string'&&s.trim().length>0&&s.length<=160;}
function isoDate(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(s)&&!Number.isNaN(Date.parse(s))&&/(Z|[+-]\d\d:\d\d)$/.test(s);}
function countMetric(row,key){const n=key==='rank'||key==='usage'?row.count:row.denominator;return Number.isInteger(n)&&n>=0?n:null;}
function validRow(row,key){
 if(!row||typeof row!=='object'||Array.isArray(row))return false;
 if(key==='matchup'){if(!Array.isArray(row.id)||row.id.length!==2||!row.id.every(onlyString))return false;}
 else if(!onlyString(row.id))return false;
 const r=key==='rank'||key==='usage'?row.share:row.win_rate;
 if(typeof r!=='number'||!Number.isFinite(r)||r<0||r>1)return false;
 const n=countMetric(row,key);
 if(n===null)return false;
 if((key==='win'||key==='matchup')&&n<1)return false;
 if(key==='rank'||key==='usage'){if(n===0&&r!==0)return false;}
 return true;
}
function sanitizeScope(a){
 if(!a||typeof a!=='object'||Array.isArray(a))throw Error('scope の形式が異なります');
 for(const name of ['region','rank_scope','patch'])if(!onlyString(a[name]))throw Error('対象条件が不足しています: '+name);
 const scope={region:a.region,rank_scope:a.rank_scope,patch:a.patch};
 if(a.period_start!==undefined||a.period_end!==undefined){
   if(!isoDate(a.period_start)||!isoDate(a.period_end)||Date.parse(a.period_start)>=Date.parse(a.period_end))throw Error('集計期間が不正です');
   scope.period_start=a.period_start;scope.period_end=a.period_end;
 }
 return scope;
}
// The collector writes PRIVATE_REVIEW only after successful bounded manual aggregation.
// Import into browser memory only; no direct API, persistence, or publication.
const allowedWavuRequests = n => Number.isInteger(n) && ((n >= 1 && n <= 6) || n === 124);
const wavu24Period = (start, end) => Date.parse(end) - Date.parse(start) === 86400000 &&
  new Date(Date.parse(end)).toISOString().slice(11, 19) === '13:20:00';
function normalizeWavuPrivateReview(doc){
 if(!doc||doc.schema!=='project-t-wavu-aggregate/1')return doc;
 if(doc.publication!=='PRIVATE_REVIEW'||doc.source!=='Wavu Wank (PROJECT T独自集計)'||
    doc.source_url!=='https://wank.wavu.wiki/api')throw Error('非公開確認用の集計ファイルではありません');
 const min=doc.minimum_count;
 if(!Number.isInteger(min)||min<30||min>10000)throw Error('30件未満の統計は表示できません');
 if(!Number.isInteger(doc.match_count)||doc.match_count<1||
    !allowedWavuRequests(doc.requests))throw Error('集計元の件数が不正です');
 const forbidden=new Set(['polaris_id','p1_polaris_id','p2_polaris_id','tekken_id','user_id',
                          'p1_name','p2_name','battle_id','battle_key','replays','battles']);
 function checkPrivate(value,depth=0){
  if(depth>24)throw Error('データ階層が深すぎます');
  if(Array.isArray(value)){for(const item of value)checkPrivate(item,depth+1);}
  else if(value&&typeof value==='object'){
   for(const [key,item] of Object.entries(value)){
    if(forbidden.has(key))throw Error('個人識別情報を含むファイルは読み込めません');
    checkPrivate(item,depth+1);
   }
  }
 }
 checkPrivate(doc);
 if(!Array.isArray(doc.scopes)||doc.scopes.length<1||doc.scopes.length>8)
  throw Error('集計対象の範囲が不正です');
 let totalSides=0;
 const fullDay=doc.requests===124, periods=new Set();
 const scopes=doc.scopes.map(entry=>{
  if(!entry||!entry.scope||!entry.metrics)throw Error('集計構造が不正です');
  if(!isoDate(entry.scope.period_start)||!isoDate(entry.scope.period_end)||
     Date.parse(entry.scope.period_start)>=Date.parse(entry.scope.period_end)||
     Date.parse(entry.scope.period_end)>Date.parse(doc.observed))throw Error('集計期間が不正です');
  if(fullDay && !wavu24Period(entry.scope.period_start,entry.scope.period_end))throw Error('24時間の集計期間が不正です');
  periods.add(Date.parse(entry.scope.period_end));
  const metrics={};
  const names=['rank','usage','win','matchup'];
  if(Object.keys(entry.metrics).sort().join(',')!==names.slice().sort().join(','))
   throw Error('4統計の内容が不足しています');
  const sides=entry.metrics.usage.sample_count;
  if(!Number.isInteger(sides)||sides<2||sides%2!==0||
     entry.metrics.win.sample_count!==sides||entry.metrics.matchup.sample_count!==sides||
     !Number.isInteger(entry.metrics.rank.sample_count)||
     entry.metrics.rank.sample_count<0||entry.metrics.rank.sample_count>sides)
   throw Error('集計母数が一致しません');
  totalSides+=sides;
  for(const name of names){
   const metric=entry.metrics[name];
   if(!metric||!Array.isArray(metric.rows)||metric.rows.length>(fullDay && name==='matchup'?4096:1000)||
      !['AVAILABLE_AGGREGATE','INSUFFICIENT_SAMPLE','NOT_PROVIDED'].includes(metric.status)||
      !Number.isInteger(metric.sample_count)||metric.sample_count<0||
      typeof metric.definition!=='string'||!metric.definition.trim()||
      metric.definition.length>1000)throw Error(name+' の集計内容が不正です');
   if((metric.status==='AVAILABLE_AGGREGATE')!==Boolean(metric.rows.length))
    throw Error(name+' の集計状態が不正です');
   for(const row of metric.rows){
    if(!validRow(row,name)||countMetric(row,name)<min||
       countMetric(row,name)>metric.sample_count)
     throw Error(name+' の母数・割合が不正です');
    if(name==='rank'||name==='usage'){
     if(Math.abs(row.share-row.count/metric.sample_count)>1e-8)
      throw Error(name+' の割合が母数と一致しません');
    }
   }
   metrics[name]={
    status:metric.status==='AVAILABLE_AGGREGATE'?'AVAILABLE_LOCAL':metric.status,
    rows:metric.rows,sample_count:metric.sample_count,
    definition:metric.definition
   };
  }
  return {scope:entry.scope,metrics};
 });
 if((fullDay && periods.size!==1) || totalSides!==doc.match_count*2)throw Error('試合件数と対戦参加数が一致しません');
 return {source:doc.source,observed:doc.observed,expires:doc.expires,
         publication:'PRIVATE',isWavu24:fullDay,isWavuReview:true,match_count:doc.match_count,scopes};
}

// A static same-origin aggregate is a separate format from a PRIVATE_REVIEW import.
// Reuse the previously accepted sample-count and de-identification checks.
function normalizeWavuPublished(doc){
 if(!doc||doc.schema!=='project-t-wavu-public/1'||
    doc.publication!=='PUBLIC_AGGREGATE'||
    doc.source!=='Wavu Wank (PROJECT T独自集計)'||
    doc.source_url!=='https://wank.wavu.wiki/api'||
    !onlyString(doc.scope_note)||!isoDate(doc.expires))
  throw Error('公開集計の形式が異なります');
 const temp=Object.assign({},doc,{schema:'project-t-wavu-aggregate/1',publication:'PRIVATE_REVIEW'});
 const checked=normalizeWavuPrivateReview(temp);
 return Object.assign({},checked,{isWavuPublic:true,scope_note:doc.scope_note});
}

function validate(input){
 const doc=input?.schema==='project-t-wavu-public/1'?normalizeWavuPublished(input):normalizeWavuPrivateReview(input);
 if(!doc||typeof doc!=='object'||Array.isArray(doc))throw Error('JSONの形式が異なります');
 if(!onlyString(doc.source)||!isoDate(doc.observed))throw Error('出典または更新日時が不足しています');
 if(doc.source==='synthetic'||doc.source==='EWGF.gg'||doc.source==='ewgf.gg')throw Error('合成データと無許諾の提供元表示は利用できません');
 if(doc.publication!=='PRIVATE')throw Error('publication は PRIVATE にしてください');
 if(doc.expires!=null&&(!isoDate(doc.expires)||Date.parse(doc.expires)<=Date.parse(doc.observed)))throw Error('期限の形式が異なります');
 const scopes=Array.isArray(doc.scopes)?doc.scopes:[doc];
 if(scopes.length<1||scopes.length>250)throw Error('対象条件数が範囲外です');
 const out=[],seen=new Set();
 for(const entry of scopes){
   const scope=sanitizeScope(entry.scope),signature=JSON.stringify(scope);
   if(seen.has(signature))throw Error('対象条件が重複しています');seen.add(signature);
   if(!entry.metrics||typeof entry.metrics!=='object')throw Error('統計指標がありません');
   const metrics={};
   for(const key of keys){
     const m=entry.metrics[key];if(!m||!['AVAILABLE_LOCAL','NOT_PROVIDED','INSUFFICIENT_SAMPLE','EXPIRED'].includes(m.status)||!Array.isArray(m.rows))throw Error(key+' の形式が不正です');
     if(m.rows.length>(doc.isWavu24 && key==='matchup'?4096:1000))throw Error(key+' の項目が多すぎます');
     if(m.status!=='AVAILABLE_LOCAL'&&m.rows.length>0)throw Error(key+' の未提供指標に数値があります');
     if(m.rows.some(row=>!validRow(row,key)))throw Error(key+' の数値・識別子が不正です');
     metrics[key]={status:m.status,rows:m.rows.map(row=>({id:row.id,share:row.share,win_rate:row.win_rate,count:row.count,denominator:row.denominator})),sample_count:Number.isInteger(m.sample_count)?m.sample_count:null,definition:typeof m.definition==='string'?m.definition:null};
   }
   out.push({scope,metrics});
 }
 return {source:doc.source,observed:doc.observed,expires:doc.expires||null,isWavuReview:doc.isWavuReview===true,isWavuPublic:doc.isWavuPublic===true,scopeNote:doc.scope_note||'',matchCount:Number.isInteger(doc.match_count)?doc.match_count:null,scopes:out};
}
return Object.freeze({validate,countMetric});
})();
