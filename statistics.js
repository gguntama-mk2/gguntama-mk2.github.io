(()=>{
'use strict';
const ptNoW=s=>String(s==null?'':s).replace(/Wavu\s+Wank/gi,'公開の対戦記録').replace(/https?:\/\/wank\.wavu\.wiki\S*/gi,'').replace(/Wavu\s*/gi,'').trim();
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
const {validate,countMetric}=PTStatisticsModel37;
function formatNum(n){return Number(n).toLocaleString('ja-JP');}
function formatDate(s){return s?new Date(s).toLocaleString('ja-JP',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tokyo'})+' JST':'—';}
function percentage(n){return typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1?(n*100).toFixed(1)+'%':'—';}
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
 text('source-name',ptNoW(parsed.source));text('observed-at',formatDate(parsed.observed));text('patch-name',dataset.scope.patch);
 text('dataset-status','集計データ表示中');$('dataset-status').dataset.state='ready';
 $('notice').hidden=true;
 updateExpiryNotice();
 render();
}
function updateExpiryNotice(){
 if(!window.__privateMeta?.expires||Date.now()<Date.parse(window.__privateMeta.expires))return;
 $('notice').hidden=false;
 // 期限が切れても数字は隠さず、いつの集計かをはっきり出す（新しい集計が届けば、その数字に変わる）
 const at=formatDate(window.__privateMeta.observed);
 $('notice').querySelector('strong').textContent='新しい集計を待っています';
 $('notice').querySelector('p').textContent=at+' 時点の集計を表示しています。新しい集計が届くと、その数字に変わります。';
 text('dataset-status',at+' 時点の集計');$('dataset-status').dataset.state='expired';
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
 const status=m?.status||'NOT_PROVIDED';
 text('metric-state',status==='AVAILABLE_LOCAL'?(expired?'前回の集計':'集計済み'):status==='INSUFFICIENT_SAMPLE'?'母数不足':'未提供');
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
// Read one prebuilt, de-identified static JSON from this site (never an external match-data API).
// Missing or invalid snapshots show no fabricated numbers. An expired snapshot keeps its real numbers, labelled with its date.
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