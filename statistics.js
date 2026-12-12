(()=>{
'use strict';
// PROJECT T statistics page: public same-origin JSON only; PC and dedicated M route share validation.
const labels={
 rank:{name:'段位分布',desc:'各段位に分布するプレイヤーの人数と割合',head:'段位ごとの割合',col:'段位',rate:'割合'},
 usage:{name:'キャラ使用率',desc:'全使用キャラクターの割合',head:'使用キャラクター別の割合',col:'キャラ',rate:'使用率'},
 win:{name:'キャラ勝率',desc:'勝敗が確定している対戦に対する勝率',head:'キャラクターごとの勝率',col:'キャラ',rate:'勝率'},
 matchup:{name:'キャラ相性',desc:'キャラクター組み合わせ別の勝率',head:'対戦組み合わせ別の勝率',col:'組み合わせ',rate:'勝率'}
};
const keys=Object.keys(labels);
const $=id=>document.getElementById(id);
let active='rank', datasets=[], dataset=null, results=[];
let expiryTimer=null;

const attr=(el,k,v)=>el.setAttribute(k,v);
const text=(id,value)=>{$(id).textContent=value;};
function emptyStatus(message,code='STATUS / NOT_PROVIDED'){
 $('empty-state').hidden=false;$('table-wrap').hidden=true;$('data-rows').replaceChildren();
 $('empty-state').querySelector('strong').textContent=message;
 $('empty-state').querySelector('p').textContent=code==='STATUS / NOT_PROVIDED'?'新しい集計データが公開されると、ここに表示されます。':'該当する数値は表示しません。';
 $('empty-state').querySelector('.empty-code').textContent=code;
}
function onlyString(s){return typeof s==='string'&&s.trim().length>0&&s.length<=160;}
function isoDate(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(s)&&!Number.isNaN(Date.parse(s))&&/(Z|[+-]\d\d:\d\d)$/.test(s);}
function countMetric(row,key){const n=key==='rank'||key==='usage'?row.count:row.denominator;return Number.isInteger(n)&&n>=0?n:null;}
function formatNum(n){return Number(n).toLocaleString('ja-JP');}
function formatDate(s){return s?new Date(s).toLocaleString('ja-JP',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tokyo'})+' JST':'—';}
function percentage(n){return typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1?(n*100).toFixed(1)+'%':'—';}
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
// Wavu06 writes PRIVATE_REVIEW only after successful bounded manual aggregation.
// Import into browser memory only; no direct API, persistence, or publication.
const allowedWavuRequests = n => Number.isInteger(n) && ((n >= 1 && n <= 6) || n === 124);
const wavu24Period = (start, end) => Date.parse(end) - Date.parse(start) === 86400000 &&
  new Date(Date.parse(end)).toISOString().slice(11, 19) === '13:20:00';
function normalizeWavuPrivateReview(doc){
 if(!doc||doc.schema!=='project-t-wavu-aggregate/1')return doc;
 if(doc.publication!=='PRIVATE_REVIEW'||doc.source!=='Wavu Wank (PROJECT T独自集計)'||
    doc.source_url!=='https://wank.wavu.wiki/api')throw Error('Wavuの非公開確認用JSONではありません');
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
// Reuse the previously accepted Wavu sample-count and de-identification checks.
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
function populateFilters(){
 for(const [name,id,part] of [['region','filter-region','region'],['rank','filter-rank','rank_scope'],['patch','filter-patch','patch']]){
  const sel=$(id);sel.replaceChildren();const names=[...new Set(datasets.map(s=>s.scope[part]))];
  for(const value of names){const o=document.createElement('option');o.value=value;o.textContent=value;sel.append(o)}sel.disabled=!dataset||names.length<2;
 }
 $('scope-toolbar').hidden=![...document.querySelectorAll('.filters select')].some(sel=>!sel.disabled);
}
function selectDataset(event){if(!dataset)return;
 const fields={'filter-region':'region','filter-rank':'rank_scope','filter-patch':'patch'};
 const selected=Object.fromEntries(Object.entries(fields).map(([id,key])=>[key,$(id).value]));
 const key=fields[event?.target?.id];
 // Honor the changed control first; preserve as many of the other choices as possible.
 const score=s=>Object.keys(selected).filter(k=>s.scope[k]===selected[k]).length;
 const compatible=key?datasets.filter(s=>s.scope[key]===selected[key]):datasets;
 const match=compatible.reduce((best,s)=>!best||score(s)>score(best)?s:best,null);
 if(match)dataset=match;
 for(const [id,k] of Object.entries(fields))$(id).value=dataset.scope[k];
 render();}
function setData(doc){
 const parsed=validate(doc);
 datasets=parsed.scopes;dataset=datasets[0];
 window.__privateMeta={source:parsed.source,observed:parsed.observed,expires:parsed.expires,isWavuReview:parsed.isWavuReview,isWavuPublic:parsed.isWavuPublic,matchCount:parsed.matchCount};
 if(expiryTimer!==null){clearTimeout(expiryTimer);expiryTimer=null;}
 if(parsed.expires){
  const ms=Date.parse(parsed.expires)-Date.now();
  if(ms>0)expiryTimer=setTimeout(()=>{expiryTimer=null;render();updateExpiryNotice();},Math.min(ms+100,2147483647));
 }
 populateFilters();$('search').disabled=false;
 text('source-name',parsed.source);text('observed-at',formatDate(parsed.observed));text('patch-name',dataset.scope.patch);
 text('dataset-status','集計データ表示中');$('dataset-status').dataset.state='ready';
 $('notice').hidden=true;
 updateExpiryNotice();
 render();
}
function updateExpiryNotice(){
 if(!window.__privateMeta?.expires||Date.now()<Date.parse(window.__privateMeta.expires))return;
 $('notice').hidden=false;
 $('notice').querySelector('strong').textContent='集計データの更新待ちです';
 $('notice').querySelector('p').textContent='データの有効期限が切れたため、数値を非表示にしています。';
 text('dataset-status','データ更新待ち');$('dataset-status').dataset.state='expired';
}


function rankBadge(name){
 const badge=document.createElement('span');badge.className='rank-badge';
 const file=window.PT_STAT_RANK_IMAGES?.[name];
 if(typeof file==='string'&&/^a\/[a-f0-9]{12}\.webp$/.test(file)){
  const icon=document.createElement('img');icon.className='rank-image';
  icon.src=file;icon.alt='';icon.loading='lazy';icon.decoding='async';
  icon.setAttribute('aria-hidden','true');
  icon.addEventListener('error',()=>icon.remove(),{once:true});
  badge.append(icon);
 }
 const label=document.createElement('span');label.className='rank-name';label.textContent=name;
 badge.append(label);return badge;
}

function characterBadge(name){
 const badge=document.createElement('span');badge.className='char-badge';
 const file=window.PT_STAT_EYES?.[name];
 if(typeof file==='string'&&/^a\/[a-f0-9]{12}\.webp$/.test(file)){
  const eye=document.createElement('img');eye.className='char-eye';eye.src=file;
  eye.alt='';eye.setAttribute('aria-hidden','true');eye.loading='lazy';eye.decoding='async';
  eye.addEventListener('error',()=>eye.classList.add('is-failed'),{once:true});badge.append(eye);
 }
 const label=document.createElement('span');label.className='char-name';label.textContent=name;
 badge.append(label);return badge;
}
function render(){
 const m=dataset?.metrics?.[active];const def=labels[active];
 for(const b of document.querySelectorAll('[data-metric]'))attr(b,'aria-pressed',String(b.dataset.metric===active));
 text('active-title',def.name);text('active-desc',m?.definition||def.desc);text('row-heading',def.head);text('table-col-name',def.col);text('table-col-rate',def.rate);
 text('tile-primary-label',active==='win'||active==='matchup'?'表示項目内の最高勝率':'表示項目内の最大割合');
 text('tile-sample-label',active==='rank'?'観測されたプレイヤー数':active==='usage'?'キャラ使用回数（両側）':'勝敗が確定した対戦参加側');
 text('patch-name',dataset?.scope.patch||'—');
 text('period-name',dataset?.scope.period_start&&dataset?.scope.period_end? '集計期間: '+formatDate(dataset.scope.period_start)+' 〜 '+formatDate(dataset.scope.period_end):'集計期間: 未提供');
 const expired=window.__privateMeta?.expires&&Date.now()>=Date.parse(window.__privateMeta.expires);
 if(expired)updateExpiryNotice(); // a suspended tab can resume after expiry before its timeout callback runs
 const status=expired?'EXPIRED':m?.status||'NOT_PROVIDED';
 text('metric-state',status==='AVAILABLE_LOCAL'?'集計済み':status==='EXPIRED'?'更新待ち':status==='INSUFFICIENT_SAMPLE'?'母数不足':'未提供');
 const selectedSides=dataset?.metrics?.usage?.sample_count;
 text('tile-matches',status==='AVAILABLE_LOCAL'&&Number.isSafeInteger(selectedSides)&&selectedSides>=2&&selectedSides%2===0?formatNum(selectedSides/2):'—');
 results=status==='AVAILABLE_LOCAL'?m.rows.filter(x=>{
 const key=Array.isArray(x.id)?x.id.join(' / '):x.id;return key.toLocaleLowerCase().includes($('search').value.trim().toLocaleLowerCase());
 }).sort((a,b)=>((b.share??b.win_rate)-(a.share??a.win_rate))):[];
 const r0=results[0];const rate=r0?(r0.share??r0.win_rate):null;
 text('tile-primary',rate==null?'—':percentage(rate));text('tile-rows',status==='AVAILABLE_LOCAL'?formatNum(results.length):'—');
 const sample=Number.isInteger(m?.sample_count)?m.sample_count:null;
 text('tile-sample',status==='AVAILABLE_LOCAL'&&results.length&&sample!==null?formatNum(sample):'—');
 if(!results.length){emptyStatus(status==='EXPIRED'?'統計データの期限が切れています':status==='INSUFFICIENT_SAMPLE'?'必要な母数が不足しています':status==='AVAILABLE_LOCAL'?'該当する項目がありません':'統計データがありません',status==='EXPIRED'?'STATUS / EXPIRED':status==='INSUFFICIENT_SAMPLE'?'STATUS / INSUFFICIENT_SAMPLE':status==='AVAILABLE_LOCAL'?'STATUS / NO_MATCH':'STATUS / NOT_PROVIDED');return;}
 $('empty-state').hidden=true;$('table-wrap').hidden=false;
 const body=$('data-rows');body.replaceChildren();const fragment=document.createDocumentFragment();
 for(const r of results){
  const tr=document.createElement('tr');const share=r.share??r.win_rate;
  const nameCell=document.createElement('td');nameCell.className='data-label';
  if(Array.isArray(r.id)){
   const pair=document.createElement('div');pair.className='char-pair';
   pair.append(characterBadge(r.id[0]));
   const vs=document.createElement('span');vs.className='char-vs';vs.textContent='VS';pair.append(vs);
   pair.append(characterBadge(r.id[1]));nameCell.append(pair);
  }else if(active==='usage'||active==='win'){nameCell.append(characterBadge(r.id));}
  else if(active==='rank'){nameCell.append(rankBadge(r.id));}
  else{nameCell.textContent=r.id;}
  tr.append(nameCell);
  const graph=document.createElement('td'),bar=document.createElement('div'),fill=document.createElement('span');
  bar.className='bar';fill.style.width=(share*100).toFixed(1)+'%';bar.append(fill);graph.append(bar);tr.append(graph);
  const value=document.createElement('td');value.className='rate-value';value.textContent=percentage(share);tr.append(value);
  const n=document.createElement('td');n.textContent=formatNum(countMetric(r,active));
  n.setAttribute('aria-label',active==='rank'?'プレイヤー数':active==='usage'?'使用回数':'勝敗確定済み対戦参加数');tr.append(n);
  fragment.append(tr);
 }
 body.append(fragment);
}
for(const b of document.querySelectorAll('[data-metric]'))b.addEventListener('click',()=>{active=b.dataset.metric;render()});
for(const id of ['filter-region','filter-rank','filter-patch'])$(id).addEventListener('change',selectDataset);
$('search').addEventListener('input',render);
// Read one prebuilt, de-identified static JSON from this site (never Wavu API).
// Missing, invalid, or expired snapshots show no fabricated numbers.
async function loadPublishedSnapshot(){
 try{
  const r=await fetch('./wavu/stats-snapshot.json',{credentials:'omit',redirect:'error',cache:'no-store',mode:'same-origin'});
  if(!r.ok)throw Error('集計ファイルがありません');
  const length=Number(r.headers.get('content-length')||0);
  if(length>2*1024*1024)throw Error('集計ファイルが大きすぎます');
  const raw=await r.text();
  if(raw.length>2*1024*1024)throw Error('集計ファイルが大きすぎます');
  const parsed=JSON.parse(raw);
  if(parsed?.schema!=='project-t-wavu-public/1')throw Error('公開用集計ファイルではありません');
  setData(parsed);
 }catch(err){
  $('notice').hidden=false;
  $('notice').querySelector('strong').textContent='現在表示できる集計データがありません';
  $('notice').querySelector('p').textContent='集計ファイルを確認できませんでした。次回のデータ更新後に表示されます。';
  text('dataset-status','データなし');$('dataset-status').dataset.state='error';
  // Never write raw network exception details into the page.
 }
}
render();
loadPublishedSnapshot();
})();