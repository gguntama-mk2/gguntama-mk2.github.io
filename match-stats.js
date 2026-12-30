'use strict';
// キャラ表（ID・名前・目元画像）は match-stats-eyes.js（window.PTChars）が唯一の元。表示順は英語名のA–Z（IDは変えない）。
const api='https://api.project-t-god.com';
const $=id=>document.getElementById(id);
const C=window.PTChars;
const page=new URLSearchParams(location.search).get('from')==='sp'?'sp':'pc';
$('back').href=page+'.html#vs';
document.addEventListener('click',e=>{const b=e.target.closest('.pagenav [data-go], .mn-links [data-go]');if(b&&b.dataset.go!=='stats')location.href=page+'.html#'+b.dataset.go});
for(const provider of ['google','discord']){
 const url=new URL('/auth/'+provider+'/start',api);url.searchParams.set('mode','login');url.searchParams.set('return_to',location.origin+location.pathname+'?from='+page);$(provider).href=url.href;
}
const mCharLabels=/(?:^|\/)m-stats\.html$/.test(location.pathname)&&page==='sp'&&new URLSearchParams(location.search).get('ptmobile')==='1';
// Weakness links are native anchors, outside the M navigation button adapter.
function statsSiteHref(section){return (mCharLabels?'m.html?ptmobile=1':page+'.html')+'#'+section;}
const charOptions=[['all','すべて'],...C.ids().map(i=>[String(i),mCharLabels?C.jp(i):C.name(i)])];
const specs=[['期間',[['all','全期間'],['1','直近1日'],['7','直近7日'],['30','直近30日']]],['モード',[['all','すべて'],['ranked','ランク'],['quick','クイック'],['group_match','グループ'],['unknown','不明']]],['自キャラ',charOptions],['相手キャラ',charOptions],['集計軸',[['opponent','相手キャラ'],['self','自キャラ'],['pair','組み合わせ']]],['直近件数',[['10','10件'],['20','20件'],['30','30件']]]];
const controls=specs.map(([name,opts])=>{const l=document.createElement('label'),s=document.createElement('select');l.className='field';l.textContent=name;for(const [v,t] of opts){const o=document.createElement('option');o.value=v;o.textContent=t;s.append(o)}l.append(s);$('filters').append(l);s.addEventListener('change',render);return s});controls[5].value='20';
// AUTO_FIX02: M版の既存selectは絞り込みと保存の唯一の正本として維持する。
function mountMCharPicker(controls,C){
 const loc=new URL(location.href);
 if(!/(?:^|\/)m-stats\.html$/.test(loc.pathname)||loc.searchParams.get('from')!=='sp'||loc.searchParams.get('ptmobile')!=='1')return ()=>{};
 const entries=[[controls[2],'自キャラ'],[controls[3],'相手キャラ']];
 if(entries.some(([s])=>!s||!s.parentElement||s.parentElement.tagName!=='LABEL'))return ()=>{};
 const dialog=document.createElement('dialog');
 if(typeof dialog.showModal!=='function'||typeof dialog.close!=='function')return ()=>{};
 dialog.id='ptMCharPicker';dialog.className='panel';dialog.setAttribute('aria-labelledby','ptMCharTitle');
 const style=document.createElement('style');style.id='ptMCharPickerStyle';style.textContent=`
/* AF_RELEASE17: scoped adaptation of jsp/25.js VS .charopt/.chartxt/.chargrid. */
#ptMCharPicker{box-sizing:border-box;width:min(420px,calc(100% - 24px));height:min(640px,calc(100vh - 32px));height:min(640px,calc(100dvh - 32px));max-width:calc(100% - 24px);max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);padding:10px;margin:auto;overflow:hidden;color:var(--text);background:var(--panel);border:2px solid var(--pop-edge,var(--line));border-radius:22px;box-shadow:0 8px 0 var(--pop-shadow,rgba(0,0,0,.5)),0 28px 60px rgba(0,0,0,.5)}
#ptMCharPicker[open]{display:grid;grid-template-rows:auto minmax(0,1fr);gap:8px}
#ptMCharPicker:not([open]){display:none}
#ptMCharPicker::backdrop{background:rgba(0,0,0,.65)}
#ptMCharPicker .ptmchar-head{display:flex;align-items:center;gap:8px;min-width:0;padding:0 2px 6px;border-bottom:1px solid var(--line)}
#ptMCharPicker .ptmchar-head strong{flex:1;min-width:0;font-size:1rem}
#ptMCharPicker .ptmchar-close{box-sizing:border-box;display:grid;place-items:center;flex:0 0 44px;width:44px;height:44px;min-width:44px;min-height:44px;padding:0;border:1px solid var(--line);border-radius:50%;background:var(--panel2,var(--panel));color:var(--text);font:inherit;font-size:20px;line-height:1;cursor:pointer}
#ptMCharPicker .ptmchar-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:48px;align-content:start;gap:6px;min-width:0;min-height:0;padding:3px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-color:var(--pt-premium-vs-scrollbar,auto)}
#ptMCharPicker .ptmchar-option,.ptmchar-launch{position:relative;isolation:isolate;box-sizing:border-box;display:flex;align-items:center;justify-content:flex-end;width:100%;min-width:0;max-width:100%;height:48px;min-height:48px;max-height:48px;padding:0 8px;border:1px solid var(--line);border-radius:999px;background:#12131b;color:#fff;overflow:hidden;cursor:pointer;text-align:right;white-space:nowrap;-webkit-touch-callout:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#ptMCharPicker .ptmchar-option::before,.ptmchar-launch::before{content:"";position:absolute;inset:0;z-index:0;background:var(--eye,none) center/cover no-repeat;pointer-events:none}
#ptMCharPicker .ptmchar-option::after,.ptmchar-launch::after{content:"";position:absolute;inset:0;z-index:1;border-radius:inherit;background:linear-gradient(90deg,rgba(10,11,16,.18) 0%,rgba(10,11,16,.38) 42%,rgba(10,11,16,.88) 76%,rgba(10,11,16,.97) 100%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.025),inset 0 -12px 18px rgba(0,0,0,.30);pointer-events:none}
#ptMCharPicker .ptmchar-option .ptmchar-name,.ptmchar-launch .ptmchar-name{position:relative;z-index:2;display:block;min-width:0;max-width:100%;white-space:nowrap;color:#fff;font-family:"Dela Gothic One","Dela Gothic One Kanji",var(--font-ui,sans-serif);font-weight:800;font-synthesis:none;font-size:clamp(11px,3.1vw,13px);line-height:1.2;letter-spacing:0;-webkit-text-stroke:.35px rgba(0,0,0,.88);paint-order:stroke fill;text-shadow:0 2px 0 rgba(0,0,0,.95),0 0 5px #000,0 1px 7px #000;overflow:hidden;text-overflow:ellipsis}
#ptMCharPicker .ptmchar-option[data-ptmchar-all],.ptmchar-launch[data-ptmchar-all]{justify-content:center;background:var(--panel2,var(--panel));color:var(--text)}
#ptMCharPicker .ptmchar-option[data-ptmchar-all]::after,.ptmchar-launch[data-ptmchar-all]::after{display:none}
#ptMCharPicker .ptmchar-option[data-ptmchar-all] .ptmchar-name,.ptmchar-launch[data-ptmchar-all] .ptmchar-name{color:var(--text);text-shadow:none;-webkit-text-stroke:0}
#ptMCharPicker .ptmchar-option[aria-pressed="true"]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent),0 0 0 2px var(--accent-soft)}
#ptMCharPicker .ptmchar-option:focus-visible,#ptMCharPicker .ptmchar-close:focus-visible,.ptmchar-launch:focus-visible{outline:2px solid var(--accent);outline-offset:-3px}
.ptmchar-native[hidden],.ptmchar-launch[hidden]{display:none!important}
@media(hover:hover) and (pointer:fine){#ptMCharPicker .ptmchar-option:hover,.ptmchar-launch:hover,#ptMCharPicker .ptmchar-close:hover{border-color:var(--accent)}}
@media(max-width:299px){#ptMCharPicker .ptmchar-grid{grid-template-columns:1fr}}
`;
 document.head.append(style);
 const head=document.createElement('div');head.className='ptmchar-head';
 const close=document.createElement('button');close.type='button';close.className='ptmchar-close';close.textContent='✕';close.setAttribute('aria-label','閉じる');
 const title=document.createElement('strong');title.id='ptMCharTitle';head.append(close,title);
 const grid=document.createElement('div');grid.className='ptmchar-grid';dialog.append(head,grid);document.body.append(dialog);
 let current=null;const mounted=[];
 function paintChar(button,value){
  // Existing PTChars numeric ID and .pe<ID> eye variables are authoritative.
  // Apply the VS background-image chip pattern without cloning the VS module.
  if(button.dataset.ptmcharEye){button.classList.remove(button.dataset.ptmcharEye);delete button.dataset.ptmcharEye;}
  const span=document.createElement('span');span.className='ptmchar-name';
  const id=Number(value),known=value!=='all'&&Number.isSafeInteger(id)&&C.has(id);
  button.toggleAttribute('data-ptmchar-all',value==='all');
  if(known){const cls='pe'+id;button.classList.add(cls);button.dataset.ptmcharEye=cls;}
  span.textContent=value==='all'?'すべて':known?C.jp(id):'不明';
  button.title=span.textContent;button.replaceChildren(span);
 }
 function sync(){
  for(const item of mounted){
   paintChar(item.button,item.select.value);
   item.button.setAttribute('aria-label',item.name+'：'+(item.select.value==='all'?'すべて':C.jp(Number(item.select.value))));
  }
 }
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{
  if(dialog.open||!current)return;
  const item=current;current=null;item.button.setAttribute('aria-expanded','false');
  if(!item.button.hidden&&item.button.isConnected)item.button.focus({preventScroll:true});
 });
 function open(item){
  if(dialog.open)return;
  if(current)current.button.setAttribute('aria-expanded','false');
  current=item;title.textContent=item.name;grid.replaceChildren();
  let selected=null;
  for(const option of item.select.options){
   if(option.disabled)continue;
   const b=document.createElement('button');b.type='button';b.className='ptmchar-option';paintChar(b,option.value);
   const checked=option.value===item.select.value;b.setAttribute('aria-pressed',String(checked));if(checked)selected=b;
   b.addEventListener('click',()=>{
    const changed=item.select.value!==option.value;item.select.value=option.value;sync();dialog.close();
    if(changed)item.select.dispatchEvent(new Event('change',{bubbles:true}));
   });grid.append(b);
  }
  try{dialog.showModal();item.button.setAttribute('aria-expanded','true');grid.scrollTop=0;(selected||close).focus({preventScroll:true});if(selected)selected.scrollIntoView({block:'nearest',inline:'nearest'});}
  catch(_){current=null;item.button.hidden=true;item.select.hidden=false;item.select.focus({preventScroll:true});}
 }
 for(const [select,name] of entries){
  const old=select.parentElement,wrap=document.createElement('div'),caption=document.createElement('span'),button=document.createElement('button');
  wrap.className=old.className;caption.textContent=name;
  button.type='button';button.className='ptmchar-launch';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);button.setAttribute('aria-expanded','false');
  select.setAttribute('aria-label',name);select.classList.add('ptmchar-native');
  const item={select,name,button};button.addEventListener('click',()=>open(item));select.addEventListener('change',sync);
  wrap.append(caption,select,button);old.replaceWith(wrap);mounted.push(item);select.hidden=true;
 }
 sync();return sync;
}
const syncMCharPicker=(()=>{
 try{return mountMCharPicker(controls,C);}
 catch(_){
  for(const i of [2,3]){const s=controls[i];if(s&&s.classList.contains('ptmchar-native')){s.hidden=false;s.classList.remove('ptmchar-native');}}
  document.querySelectorAll('.ptmchar-launch').forEach(b=>b.remove());
  document.getElementById('ptMCharPicker')?.remove();document.getElementById('ptMCharPickerStyle')?.remove();return ()=>{};
 }
})();

const versionLabel=document.createElement('label'),versionInput=document.createElement('input');versionLabel.className='field';versionLabel.textContent='ゲーム版番号（任意）';versionInput.type='text';versionInput.inputMode='numeric';versionInput.maxLength=12;versionLabel.append(versionInput);$('filters').append(versionLabel);versionInput.addEventListener('change',render);
{const f=document.createElement('div');f.className='field btnfield';f.innerHTML='<button id="refresh" type="button" class="btn primary">再取得</button>';$('filters').append(f)}
let generation=0,active=null;
function setAnalysisControls(own,trend,matrix){
 for(const id of ['ownOpenAll','ownCloseAll'])$(id).disabled=!own;
 $('trendOwn').disabled=!trend;
 for(const el of $('mxCtl').querySelectorAll('select,button'))el.disabled=!matrix;
}
function clear(){lastS=null;ext=null;visibleOwn=[];for(const id of ['total','recent','groupsHead','groups','ownHead','own','weak','trend','matrix','trendOwn'])$(id).replaceChildren();$('recentStats').textContent='';$('ownNote').textContent='';$('login').hidden=true;setAnalysisControls(false,false,false);}
function validMetrics(m){return m&&['wins','losses','draws','unknown','total','denominator'].every(k=>Number.isSafeInteger(m[k])&&m[k]>=0)&&m.total===m.wins+m.losses+m.draws+m.unknown&&m.denominator===m.wins+m.losses&&(m.denominator===0?m.win_rate===null:typeof m.win_rate==='number'&&Math.abs(m.win_rate-m.wins/m.denominator)<1e-10);}
function validate(j){const s=j?.data;if(!['VISIBLE_HISTORY_ONLY','NO_VISIBLE_MATCHES_IN_FILTER'].includes(j?.status)||j.coverage!=='existing_vs_visible_history_not_complete_game_history'||!Number.isSafeInteger(j.visible_history_count)||!validMetrics(s?.total)||s.total.total>j.visible_history_count||!validMetrics(s.recent_metrics)||!Array.isArray(s.groups)||!Array.isArray(s.recent)||s.recent.length!==s.recent_metrics.total||s.recent.length>30||!s.groups.every(g=>validMetrics(g)&&Array.isArray(g.key)&&g.key.length>=1&&g.key.length<=2&&g.key.every(v=>v===null||Number.isSafeInteger(v)))||!s.recent.every(r=>['W','L','D','?'].includes(r.result)&&typeof r.at==='string'&&Number.isFinite(Date.parse(r.at)))||!['wins','losses','draws','unknown','total'].every(k=>s.groups.reduce((n,g)=>n+g[k],0)===s.total[k])||!['W','L','D','?'].every((v,i)=>s.recent.filter(r=>r.result===v).length===s.recent_metrics[['wins','losses','draws','unknown'][i]])||!j.wavu||typeof j.wavu.registered!=='boolean'||typeof j.wavu.enabled!=='boolean'||typeof j.wavu.service_enabled!=='boolean'||!Number.isSafeInteger(j.wavu.matched_visible_rows)||j.wavu.matched_visible_rows<0||j.wavu.matched_visible_rows>j.visible_history_count)throw Error('INVALID_RESPONSE');return s;}
const rate=m=>m.win_rate===null?'—':(m.win_rate*100).toFixed(1)+'%';
// ===== 並び替え（HistStats04）：取得済みデータだけで並べ替える。通信はしない =====
// 規則：欠損値・勝率が確定していないものは、昇順・降順のどちらでも末尾。同じ値は英語名のA–Z。
const miss=v=>v===null||v===undefined||(typeof v==='number'&&!Number.isFinite(v));
const cstr=(a,b)=>a<b?-1:a>b?1:0;
const byName=(a,b)=>{const x=miss(a),y=miss(b);return x!==y?(x?1:-1):x?0:cstr(a,b)};
function sortRows(rows,get,st,tie){const dir=st.d==='desc'?-1:1;return rows.slice().sort((x,y)=>{const a=get(x,st.k),b=get(y,st.k),ma=miss(a),mb=miss(b);if(ma!==mb)return ma?1:-1;if(!ma){const c=typeof a==='string'?cstr(a,b):a-b;if(c)return c*dir}return tie(x,y)})}
const nextSort=(st,k)=>st.k===k?{k,d:st.d==='asc'?'desc':'asc'}:{k,d:k==='name'?'asc':'desc'};
const SORT={groups:{k:'name',d:'asc'},own:{k:'name',d:'asc'},weak:{k:'name',d:'asc'},mini:{k:'rank',d:'desc'},mxRow:{k:'name',d:'asc'},mxCol:{k:'name',d:'asc'}};
const oppSort=new Map();
const arw=(st,k)=>st.k===k?(st.d==='asc'?'▲':'▼'):'';
const th=(tbl,k,label,st,cls,tip)=>{const on=st.k===k;return '<th scope="col" class="'+(cls||'')+'" aria-sort="'+(on?(st.d==='asc'?'ascending':'descending'):'none')+'"'+(tip?' title="'+esc(tip)+'"':'')+'><button type="button" class="sortbtn" data-sort="'+tbl+'" data-k="'+k+'">'+label+'<span class="arw" aria-hidden="true">'+arw(st,k)+'</span></button></th>'};
const nameVal=id=>id===null||id===undefined?null:C.name(id);
const keyName=key=>key[0]===null?null:key.map(v=>v===null?'￿':C.name(v)).join('\u0001');
let lastS=null;
// M版だけの3文字表記。元は鉄拳7・タッグ2のゲーム内略号（BRY・KAZ・DVJ・AKI・KNM など）。名前から読み取れない略号と、8で増えたキャラは英語名の先頭3文字にする
const CHAR3={'ALISA':'ALI','ANNA':'ANN','ARMOR KING':'AKI','ASUKA':'ASU','AZUCENA':'AZU','BOB':'BOB','BRYAN':'BRY','CLAUDIO':'CLA','CLIVE':'CLI','DEVIL JIN':'DVJ','DRAGUNOV':'DRA','EDDY':'EDD','FAHKUMRAM':'FAH','FENG':'FEN','HEIHACHI':'HEI','HWOARANG':'HWO','JACK-8':'JAC','JIN':'JIN','JUN':'JUN','KAZUYA':'KAZ','KING':'KIN','KUMA':'KUM','KUNIMITSU':'KNM','LARS':'LAR','LAW':'LAW','LEE':'LEE','LEO':'LEO','LEROY':'LER','LIDIA':'LID','LILI':'LIL','MIARY ZO':'MIA','NINA':'NIN','PANDA':'PAN','PAUL':'PAU','RAVEN':'RAV','REINA':'REI','ROGER JR.':'ROG','SHAHEEN':'SHA','STEVE':'STE','VICTOR':'VIC','XIAOYU':'XIA','YOSHIMITSU':'YOS','YUJIRO HANMA':'YUJ','ZAFINA':'ZAF'};
const short3=id=>{const n=C.name(id);return CHAR3[n]||n.replace(/[^A-Z0-9]/gi,'').slice(0,3).toUpperCase()};
const lab=id=>C.label(id,'en');
const labT=id=>!mCharLabels?lab(id):!C.has(id)?'<span class="cname">不明</span>':'<span class="cname s3" title="'+esc(C.jp(id)+'（'+C.name(id)+'）')+'"><span class="eyeimg pe'+id+'" aria-hidden="true"></span><span aria-label="'+esc(C.jp(id))+'">'+short3(id)+'</span></span>';
function paint(s){lastS=s;for(const [k,v] of [['試合',s.total.total],['勝率',rate(s.total)],['勝率分母',s.total.denominator],['勝',s.total.wins],['敗',s.total.losses],['分',s.total.draws],['未確定',s.total.unknown]]){const e=document.createElement('div'),b=document.createElement('strong');e.className='metric';e.textContent=k;b.className='v';b.textContent=v;e.append(b);$('total').append(e)}for(const r of s.recent){const e=document.createElement('span');e.className='marker '+(r.result==='?'?'unknown':r.result);e.textContent=r.result;e.title=r.at;$('recent').append(e)}if(!s.recent.length){const e=document.createElement('p');e.className='empty';e.textContent='この条件に合う直近の試合はありません。';$('recent').append(e)}$('recentStats').textContent=`${s.recent_metrics.total}件 / 勝率 ${rate(s.recent_metrics)}`;paintGroups()}
function paintGroups(){const s=lastS;if(!s)return;const st=SORT.groups;
 const get=(g,k)=>k==='name'?keyName(g.key):k==='rate'?g.win_rate:g[k];
 const rows=sortRows(s.groups,get,st,(x,y)=>byName(keyName(x.key),keyName(y.key)));
 const tb=$('groups');tb.replaceChildren();
 if(!rows.length){$('groupsHead').replaceChildren();const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=8;td.className='empty';td.textContent='この条件に合う試合はありません。';tr.append(td);tb.append(tr);return}
 $('groupsHead').innerHTML='<tr>'+th('groups','name','キャラ',st,'nm')+[['total','試合'],['wins','勝'],['losses','敗'],['draws','分'],['unknown','未確定'],['denominator','分母'],['rate','勝率']].map(([k,l])=>th('groups',k,l,st)).join('')+'</tr>';
 for(const g of rows){const tr=document.createElement('tr');[mCharLabels&&g.key.length>1?'<span class="pair3">'+g.key.map(k=>k===null?'<span class="cname">不明</span>':labT(k)).join('')+'</span>':g.key.map(k=>k===null?'<span class="cname">不明</span>':labT(k)).join(' × '),g.total,g.wins,g.losses,g.draws,g.unknown,g.denominator,rate(g)].forEach((v,i)=>{const td=document.createElement('td');if(i===0){td.className='nm';td.innerHTML=v}else td.textContent=v;tr.append(td)});tb.append(tr)}}
// ===== HistStats03（苦手・推移・相性）＋ HistStats02（キャラ別詳細）。同じ応答 data.analysis / data.detail を共用。追加の通信なし =====
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=v=>v===null||v===undefined?'—':(v*100).toFixed(1)+'%';
const num=v=>Number.isFinite(v)?Math.round(v).toLocaleString('ja-JP'):'—';
const f2=v=>Number.isFinite(v)?v.toFixed(2):'—';
let ext=null,trendOwn=null,visibleOwn=[];const openOwn=new Set(),allOwn=new Set(),rankOpen=new Set();
const si=v=>Number.isSafeInteger(v)&&v>=0;
const rateOk=(r,n,d)=>d===0?r===null:typeof r==='number'&&Math.abs(r-n/d)<1e-9;
const cntOk=m=>m&&['wins','losses','draws','unknown','total','decided'].every(k=>si(m[k]))&&m.total===m.wins+m.losses+m.draws+m.unknown&&m.decided===m.wins+m.losses&&rateOk(m.rate,m.wins,m.decided);
const statOk=s=>s&&si(s.n)&&(s.n===0?s.avg===null&&s.max===null&&s.min===null:Number.isFinite(s.avg)&&Number.isSafeInteger(s.max)&&Number.isSafeInteger(s.min)&&s.min<=s.avg&&s.avg<=s.max);
const optNum=v=>v===null||Number.isFinite(v);
function validateExt(d){const a=d?.analysis,t=d?.detail;try{
 if(!a||!t||a.version!==1||t.version!==1||!Array.isArray(a.matrix)||!Array.isArray(a.weakness)||!Array.isArray(a.trends)||!Array.isArray(t.pairs)||!si(a.omitted_character_matches))return null;
 const mat=new Map();
 for(const m of a.matrix){if(!C.has(m.own)||!C.has(m.opponent)||!cntOk(m)||mat.has(m.own+'|'+m.opponent))return null;mat.set(m.own+'|'+m.opponent,m)}
 if(a.matrix.reduce((n,m)=>n+m.total,0)+a.omitted_character_matches!==d.total.total)return null;
 for(const w of a.weakness)if(!C.has(w.own)||!C.has(w.opponent)||!mat.has(w.own+'|'+w.opponent)||!cntOk(w)||!Number.isFinite(w.baseline)||!Number.isFinite(w.adjusted_rate)||!Number.isFinite(w.score))return null;
 for(const t1 of a.trends){if(!C.has(t1.own)||!si(t1.matches)||!Array.isArray(t1.points))return null;
  for(const p of t1.points)if(typeof p.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(p.day)||!Number.isFinite(Date.parse(p.day))||!(p.rank===null||Number.isSafeInteger(p.rank))||!(p.power===null||Number.isSafeInteger(p.power))||!optNum(p.rate)||(p.rate!==null&&(p.rate<0||p.rate>1)))return null}
 const det=new Map();
 for(const p of t.pairs){if(!C.has(p.own)||!C.has(p.opponent))return null;const m=mat.get(p.own+'|'+p.opponent);if(!m||det.has(p.own+'|'+p.opponent)||!statOk(p.power_self)||!statOk(p.power_opponent)||!p.rounds||!si(p.rounds.n)||!optNum(p.rounds.self_avg)||!optNum(p.rounds.opponent_avg)||!optNum(p.rounds.rate)||p.rounds.n>m.total||p.power_self.n>m.total||p.power_opponent.n>m.total||!Array.isArray(p.ranks)||!si(p.rank_missing)||!p.ranks.every(r=>Number.isSafeInteger(r.rank)&&typeof r.rank_name==='string'&&['wins','losses','draws','unknown'].every(k=>si(r[k]))&&optNum(r.rate))||p.ranks.reduce((n,r)=>n+r.wins+r.losses+r.draws+r.unknown,0)+p.rank_missing!==m.total)return null;det.set(p.own+'|'+p.opponent,p)}
 return {mat,det,a}}catch(e){return null}}
const bar=m=>{const t=m.total||1;return '<span class="bar" role="img" aria-label="勝'+m.wins+' 敗'+m.losses+' 分'+m.draws+' 未確定'+m.unknown+'" title="勝'+m.wins+' 敗'+m.losses+' 分'+m.draws+' 未確定'+m.unknown+'">'+[['bw',m.wins],['bl',m.losses],['bd',m.draws],['bu',m.unknown]].map(([c,n])=>n?'<i class="'+c+'" style="width:'+(n/t*100)+'%"></i>':'').join('')+'</span>'};
const pw=(s,m)=>s.n?'平均 <b>'+num(s.avg)+'</b> ／ 最高 '+num(s.max)+' ／ 最低 '+num(s.min)+'（有効 '+s.n+'件／対戦 '+m.total+'件）':'<span class="miss">記録なし（有効 0件／対戦 '+m.total+'件）</span>';
// 展開した相手別戦績の並び替え項目（表示している値だけ）
const OPP_KEYS=[['name','キャラ名'],['total','対戦数'],['wins','勝利数'],['losses','敗北数'],['draws','引き分け数'],['unknown','未確定数'],['rate','勝率'],['pself','鉄拳力（自分の平均）'],['popp','鉄拳力（相手の平均）'],['rself','平均取得ラウンド数（自分）'],['rrate','ラウンド取得率']];
const oppGet=(o,k)=>{const m=o.m,d=o.d;switch(k){case 'name':return C.name(o.id);case 'rate':return m?m.rate:null;case 'pself':return d&&d.power_self.n?d.power_self.avg:null;case 'popp':return d&&d.power_opponent.n?d.power_opponent.avg:null;case 'rself':return d&&d.rounds.n?d.rounds.self_avg:null;case 'rrate':return d&&d.rounds.n?d.rounds.rate:null;default:return m?m[k]:null}};
const miniHtml=d=>{const st=SORT.mini;if(!d.ranks.length)return '<p class="miss">段位の記録がありません</p>';
 const rows=sortRows(d.ranks,(x,k)=>k==='rank'?x.rank:k==='rate'?x.rate:x[k],st,(x,y)=>y.rank-x.rank);
 return '<table class="tbl mini"><thead><tr>'+th('mini','rank','相手の段位',st,'nm')+[['wins','勝'],['losses','敗'],['draws','分'],['unknown','未確定'],['rate','勝率']].map(([k,l])=>th('mini',k,l,st)).join('')+'</tr></thead><tbody>'+rows.map(x=>'<tr><td class="nm">'+esc(x.rank_name)+'</td><td>'+x.wins+'</td><td>'+x.losses+'</td><td>'+x.draws+'</td><td>'+x.unknown+'</td><td>'+pct(x.rate)+'</td></tr>').join('')+'</tbody></table>'};
function oppCard(own,opp,ex){const m=ex.mat.get(own+'|'+opp);if(!m)return '<div class="opp none"><div class="opph">'+lab(opp)+'<span>未対戦</span></div></div>';
 const d=ex.det.get(own+'|'+opp),rk=own+','+opp;
 if(!d)return '<div class="opp"><div class="opph">'+lab(opp)+'<span>対戦 <b>'+m.total+'</b></span><span>勝 <b>'+m.wins+'</b> ／ 敗 <b>'+m.losses+'</b> ／ 分 <b>'+m.draws+'</b>'+(m.unknown?' ／ 未確定 '+m.unknown:'')+'</span><span>勝率 <b>'+pct(m.rate)+'</b></span>'+bar(m)+'</div><p class="miss">詳細内訳は未提供です（鉄拳力・ラウンド・段位）。</p><div class="act"><button type="button" class="btn" data-pair="'+rk+'">この組み合わせで対戦履歴を絞り込む</button></div></div>';
 const r=d.rounds;
 const rounds=r.n?'自分 <b>'+f2(r.self_avg)+'</b> ／ 相手 <b>'+f2(r.opponent_avg)+'</b>、ラウンド取得率 <b>'+pct(r.rate)+'</b>（有効 '+r.n+'件／対戦 '+m.total+'件）':'<span class="miss">記録なし（有効 0件／対戦 '+m.total+'件）</span>';
 return '<div class="opp"><div class="opph">'+lab(opp)+'<span>対戦 <b>'+m.total+'</b></span><span>勝 <b>'+m.wins+'</b> ／ 敗 <b>'+m.losses+'</b> ／ 分 <b>'+m.draws+'</b>'+(m.unknown?' ／ 未確定 '+m.unknown:'')+'</span><span>勝率 <b>'+pct(m.rate)+'</b></span>'+bar(m)+'</div>'
 +'<div class="oppn"><div>鉄拳力（自分）：'+pw(d.power_self,m)+'</div><div>鉄拳力（相手）：'+pw(d.power_opponent,m)+'</div><div>取得ラウンド：'+rounds+'</div></div>'
 +'<details data-rk="'+rk+'"'+(rankOpen.has(rk)?' open':'')+'><summary>段位別の対戦成績（相手の段位 '+d.ranks.length+'種）</summary><div class="table minibox" data-pair="'+rk+'">'+miniHtml(d)+'</div>'+(d.rank_missing?'<p class="miss">段位が不明の試合 '+d.rank_missing+'件は、この表に含めていません。</p>':'')+'</details>'
 +'<div class="act"><button type="button" class="btn" data-pair="'+own+','+opp+'">この組み合わせで対戦履歴を絞り込む</button></div></div>'}
function paintOwn(ex){const agg=new Map();for(const m of ex.a.matrix){const g=agg.get(m.own)||{wins:0,losses:0,draws:0,unknown:0,total:0,decided:0};for(const k of ['wins','losses','draws','unknown','total','decided'])g[k]+=m[k];agg.set(m.own,g)}
 const st=SORT.own;const list=[...agg].map(([id,g])=>({id,...g,rate:g.decided?g.wins/g.decided:null}));
 const rows=sortRows(list,(g,k)=>k==='name'?nameVal(g.id):g[k],st,(x,y)=>byName(nameVal(x.id),nameVal(y.id)));
 $('ownHead').innerHTML='<tr>'+th('own','name','使用キャラ',st,'nm')+[['total','試合'],['wins','勝'],['losses','敗'],['draws','分'],['rate','勝率']].map(([k,l])=>th('own',k,l,st)).join('')+'<th scope="col">勝敗比率</th></tr>';
 visibleOwn=rows.map(g=>g.id);
 const tb=$('own');tb.replaceChildren();
 for(const g of rows){const open=openOwn.has(g.id);const tr=document.createElement('tr');tr.className='ownrow'+(open?' open':'');
  tr.innerHTML='<td class="nm"><button type="button" class="ownbtn" data-own="'+g.id+'" aria-expanded="'+open+'"><span class="arr">'+(open?'▼':'▶')+'</span>'+labT(g.id)+'</button></td><td>'+g.total+'</td><td>'+g.wins+'</td><td>'+g.losses+'</td><td>'+g.draws+'</td><td>'+pct(g.rate)+'</td><td>'+bar(g)+'</td>';tb.append(tr);
  if(open){const os=oppSort.get(g.id)||{k:'name',d:'asc'};
   const opps=sortRows(C.ids().map(id=>({id,m:ex.mat.get(g.id+'|'+id)||null,d:ex.det.get(g.id+'|'+id)||null})),oppGet,os,(x,y)=>byName(C.name(x.id),C.name(y.id)));
   const all=allOwn.has(g.id);const shown=all?opps:opps.filter(o=>o.m).slice(0,5);
   const ctl='<div class="oppctl"><label>並び替え<select class="ins-sort" data-oppsort="'+g.id+'" aria-label="対戦相手別戦績の並び替え項目">'+OPP_KEYS.map(([k,l])=>'<option value="'+k+'"'+(os.k===k?' selected':'')+'>'+l+'</option>').join('')+'</select></label><button type="button" class="btn" data-oppdir="'+g.id+'" aria-label="昇順と降順を切り替える（いまは'+(os.d==='asc'?'昇順':'降順')+'）">'+(os.d==='asc'?'▲ 昇順':'▼ 降順')+'</button></div>';
   const x=document.createElement('tr');x.className='xrow';const td=document.createElement('td');td.colSpan=7;
   td.innerHTML='<div class="xbox">'+ctl+shown.map(o=>oppCard(g.id,o.id,ex)).join('')+(opps.length>shown.length?'<button type="button" class="more btn" data-more="'+g.id+'">もっと見る（残り '+(opps.length-shown.length)+'キャラ、未対戦を含む）</button>':all&&opps.length>5?'<button type="button" class="more btn" data-more="'+g.id+'">先頭5キャラだけ表示</button>':'')+'</div>';x.append(td);tb.append(x)}}
 const o=ex.a.omitted_character_matches;$('ownNote').textContent=rows.length?(o?'キャラを特定できない試合 '+o+'件は、この表と下の分析に含めていません。':''):'この条件に合う試合はありません。'}
function paintWeak(ex){const box=$('weak');box.replaceChildren();const by=new Map();for(const w of ex.a.weakness){if(!by.has(w.own))by.set(w.own,[]);by.get(w.own).push(w)}
 if(!by.size){box.innerHTML='<p class="empty">この条件に当てはまる苦手キャラクターはありません（決着5戦以上、かつ他の相手との決着10戦以上が必要）。</p>';return}
 const st=SORT.weak;const get=(w,k)=>k==='name'?nameVal(w.opponent):k==='rate'?w.rate:k==='decided'||k==='wins'||k==='losses'||k==='baseline'||k==='score'?w[k]:null;
 for(const [id,list0] of [...by].sort((x,y)=>byName(nameVal(x[0]),nameVal(y[0])))){const g=document.createElement('div');g.className='wgrp';
  const list=sortRows(list0,get,st,(x,y)=>byName(nameVal(x.opponent),nameVal(y.opponent)));
  g.innerHTML='<h3>使用キャラ：'+lab(id)+'</h3><div class="table"><table class="tbl"><thead><tr>'+th('weak','name','相手キャラ',st,'nm')+[['decided','決着'],['wins','勝'],['losses','敗'],['rate','勝率'],['baseline','他の相手との勝率'],['score','苦手度']].map(([k,l])=>th('weak',k,l,st,'',k==='score'?'苦手度＝（他の相手との勝率－補正後の勝率）×決着数。大きいほど苦手です。':'')).join('')+(mCharLabels?'':'<th scope="col">移動</th>')+'</tr></thead><tbody>'
   +list.map(w=>{const sid=C.siteId(w.opponent);return '<tr'+(mCharLabels?' class="weakrow"':'')+'><td class="nm">'+labT(w.opponent)+'</td><td>'+w.decided+'</td><td>'+w.wins+'</td><td>'+w.losses+'</td><td title="補正後の勝率 '+pct(w.adjusted_rate)+'">'+pct(w.rate)+'</td><td>'+pct(w.baseline)+'</td><td>'+f2(w.score)+'</td>'+(mCharLabels?'</tr><tr class="weakgo"><td colspan="7">':'<td>')+'<div class="act">'
    +(sid?'<a class="btn" href="'+statsSiteHref('sheet')+'" data-nav="sheet" data-site="'+esc(sid)+'">技表</a><a class="btn" href="'+statsSiteHref('punish')+'" data-nav="punish" data-site="'+esc(sid)+'">確定反撃表</a>':'')+'<a class="btn" href="'+statsSiteHref('vs')+'" data-nav="loss" data-own="'+esc(w.own)+'" data-opp="'+esc(w.opponent)+'">負け試合</a></div></td></tr>'}).join('')+'</tbody></table></div>';box.append(g)}}
function chart(title,pts,key,o){const W=640,H=190,L=62,R=14,T=12,B=26;const days=pts.map(p=>Date.parse(p.day+'T00:00:00Z'));const d0=Math.min(...days),d1=Math.max(...days);
 const X=t=>d1===d0?(L+W-R)/2:L+(t-d0)/(d1-d0)*(W-L-R);const valid=pts.filter(p=>p[key]!==null);
 const wrap=document.createElement('div');wrap.className='chart';const head='<h3>'+title+'</h3>';
 if(!valid.length){wrap.innerHTML=head+'<p class="miss">この条件では記録がありません（有効 0日／全 '+pts.length+'日）。</p>';return wrap}
 let lo=o.lo,hi=o.hi,ticks=o.ticks;if(lo===undefined){const vs=valid.map(p=>p[key]);lo=Math.min(...vs);hi=Math.max(...vs);if(o.rank){lo-=.5;hi+=.5}else{const pad=(hi-lo)*.08||Math.max(1,hi*.02);lo-=pad;hi+=pad}}
 const Y=v=>T+(1-(v-lo)/(hi-lo))*(H-T-B);
 if(!ticks){if(o.rank){const seen=[...new Set(valid.map(p=>p.rank))].sort((a,b)=>a-b);const step=Math.ceil(seen.length/6);ticks=seen.filter((_,i)=>i%step===0).map(v=>[v,valid.find(p=>p.rank===v).rank_name])}else ticks=[0,1,2,3].map(i=>{const v=lo+(hi-lo)*i/3;return [v,num(v)]})}
 let s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(title)+'">';
 for(const [v,t] of ticks)s+='<line class="gd" x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'"/><text x="'+(L-6)+'" y="'+(Y(v)+4)+'" text-anchor="end">'+esc(t)+'</text>';
 s+='<text x="'+L+'" y="'+(H-6)+'">'+pts[0].day+'</text><text x="'+(W-R)+'" y="'+(H-6)+'" text-anchor="end">'+pts[pts.length-1].day+'</text>';
 let seg=[];const flush=()=>{if(seg.length>1)s+='<polyline class="ln" stroke="'+o.color+'" points="'+seg.map(q=>q.join(',')).join(' ')+'"/>';seg=[]};
 for(const p of pts){if(p[key]===null){flush();continue}seg.push([X(Date.parse(p.day+'T00:00:00Z')).toFixed(1),Y(p[key]).toFixed(1)])}flush();
 for(const p of valid){s+='<circle cx="'+X(Date.parse(p.day+'T00:00:00Z')).toFixed(1)+'" cy="'+Y(p[key]).toFixed(1)+'" r="3" fill="'+o.color+'"><title>'+p.day+'：'+esc(o.fmt(p))+'</title></circle>'}
 wrap.innerHTML=head+s+'</svg><small>有効 '+valid.length+'日／全 '+pts.length+'日（記録の無い日は結びません）</small>';return wrap}
function paintTrend(ex){const sel=$('trendOwn'),box=$('trend');box.replaceChildren();const list=[...ex.a.trends].sort((x,y)=>byName(nameVal(x.own),nameVal(y.own)));
 sel.replaceChildren();for(const t of list){const o=document.createElement('option');o.value=t.own;o.textContent=C.name(t.own)+'（'+t.matches+'戦）';sel.append(o)}
 if(!list.length){box.innerHTML='<p class="empty">この条件に合う試合がありません。</p>';return}
 if(!list.some(t=>t.own===trendOwn))trendOwn=[...list].sort((x,y)=>y.matches-x.matches||byName(nameVal(x.own),nameVal(y.own)))[0].own;sel.value=String(trendOwn);
 const pts=list.find(t=>t.own===trendOwn).points;
 box.append(chart('勝率（直近30戦・勝ち÷（勝ち＋負け））',pts,'rate',{lo:0,hi:1,ticks:[[0,'0%'],[.5,'50%'],[1,'100%']],color:'#60a5fa',fmt:p=>(p.rate*100).toFixed(1)+'%（'+p.sample+'戦中）'}),chart('段位',pts,'rank',{rank:true,color:'#fbbf24',fmt:p=>p.rank_name||''}),chart('鉄拳力',pts,'power',{color:'#34d399',fmt:p=>num(p.power)}))}
const lerp=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));const RED=[185,28,53],MID=[209,213,219],BLUE=[23,101,181];
const MX_KEYS=[['name','キャラ名'],['total','対戦数'],['rate','勝率']];
const sum=(ms)=>{const g={wins:0,losses:0,total:0,decided:0};for(const m of ms)if(m){g.wins+=m.wins;g.losses+=m.losses;g.total+=m.total;g.decided+=m.decided}return g};
const mxGet=(a,k)=>k==='name'?nameVal(a.id):k==='total'?a.g.total:(a.g.decided?a.g.wins/a.g.decided:null);
function mxCtl(){for(const ax of ['Row','Col']){const st=SORT['mx'+ax],s=document.querySelector('[data-mxsort="'+ax+'"]'),b=document.querySelector('[data-mxdir="'+ax+'"]');if(!s||!b)continue;s.value=st.k;b.textContent=st.d==='asc'?'▲ 昇順':'▼ 降順';b.setAttribute('aria-label',((ax==='Row')!==mCharLabels?'縦軸':'横軸')+'の昇順と降順を切り替える（いまは'+(st.d==='asc'?'昇順':'降順')+'）')}}
// M版の相性表：横＝使用キャラ、縦＝相手キャラ。幅に入る列数で区切り、残りは下に続ける（横には動かさない）
const mxFit=()=>Math.max(4,Math.floor((($('matrix').clientWidth||320)-48)/26));
let mxFitNow=0;
function matrixM(ex,rows,ids){const max=mxFitNow=mxFit(),n=Math.ceil(rows.length/max),per=Math.ceil(rows.length/n),w=($('matrix').clientWidth-48)/per;let h='';
 for(let at=0;at<rows.length;at+=per){const part=rows.slice(at,at+per);
  h+='<table class="mxm'+(w<37?' tight':'')+'"><thead><tr><th class="oh" scope="col">相手＼使用</th>'+part.map(o=>'<th scope="col" title="'+esc(C.jp(o))+'"><span class="eyeimg pe'+o+'" aria-hidden="true"></span><span aria-label="使用 '+esc(C.jp(o))+'">'+short3(o)+'</span></th>').join('')+(part.length<per?'<th aria-hidden="true"></th>'.repeat(per-part.length):'')+'</tr></thead><tbody>';
  for(const p of ids){h+='<tr><th class="oh" scope="row" title="'+esc(C.jp(p))+'"><span class="eyeimg pe'+p+'" aria-hidden="true"></span><b aria-label="相手 '+esc(C.jp(p))+'">'+short3(p)+'</b></th>';
   for(const o of part){const m=ex.mat.get(o+'|'+p);
    if(!m||!m.decided){h+='<td><span class="mc no" title="'+(m?'勝敗が確定した試合なし（分'+m.draws+'・未確定'+m.unknown+'）':'未対戦')+'">—</span></td>';continue}
    const t=m.rate,c=t<.5?lerp(RED,MID,t/.5):lerp(MID,BLUE,(t-.5)/.5),dark=(c[0]*299+c[1]*587+c[2]*114)/1000>150,ref=m.decided<5,tip=esc(C.jp(o)+' × '+C.jp(p))+'：勝率'+Math.round(t*100)+'% '+m.wins+'勝'+m.losses+'敗（勝敗確定'+m.decided+'戦）'+(ref?'・参考値（5戦未満）':'');
    h+='<td><button type="button" class="mc'+(ref?' ref':'')+'" data-cell="'+o+','+p+'" style="background:rgb('+c+');color:'+(dark?'#111827':'#fff')+'" title="'+tip+'" aria-label="'+tip+'">'+Math.round(t*100)+'<span class="u">%</span><small>'+m.decided+'<span class="u">戦</span></small></button></td>'}
   h+='</tr>'}
  h+='</tbody></table>'}
 return h}
if(mCharLabels){
 const g=document.querySelectorAll('#mxCtl .axg');['横（使用キャラ）','縦（相手キャラ）'].forEach((t,i)=>{const s=document.createElement('span');s.className='axn';s.textContent=t;g[i].firstChild.replaceWith(s)});
 const l=document.querySelector('#secMatrix .legend>span:last-child');if(l)l.textContent='数字は上が勝率（％）、下が試合数。「—」は未対戦（または勝敗が確定した試合なし）。点線・斜体は参考値（5戦未満）。マスを押すと、その組み合わせで絞り込みます。';
 const top=()=>{const b=document.querySelector('header.top');if(b)document.documentElement.style.setProperty('--mh',Math.floor(b.getBoundingClientRect().height)+'px')};top();
 let rt=0;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{top();if(ext&&mxFit()!==mxFitNow)paintMatrix(ext)},150)});
}
function paintMatrix(ex){const box=$('matrix');box.replaceChildren();const ownIds=[...new Set(ex.a.matrix.map(m=>m.own))];
 if(!ownIds.length){box.innerHTML='<p class="empty">この条件に合う試合がありません。</p>';return}
 const tie=(x,y)=>byName(nameVal(x.id),nameVal(y.id));
 // 縦軸・横軸の並び替えは独立。対戦数・勝率は、いまの絞り込み範囲の合計（行＝その使用キャラの全相手、列＝その相手キャラの全使用キャラ）
 const rows=sortRows(ownIds.map(id=>({id,g:sum(C.ids().map(p=>ex.mat.get(id+'|'+p)))})),mxGet,SORT.mxRow,tie).map(x=>x.id);
 const ids=sortRows(C.ids().map(id=>({id,g:sum(ownIds.map(o=>ex.mat.get(o+'|'+id)))})),mxGet,SORT.mxCol,tie).map(x=>x.id);
 if(mCharLabels){box.innerHTML=matrixM(ex,rows,ids);mxCtl();return}
 let h='<table class="mx"><thead><tr><th class="rh">使用キャラ ＼ 相手キャラ</th>'+ids.map(i=>'<th title="'+esc(C.name(i))+'"><div class="mx-head"><span class="eyeimg pe'+i+'"></span><div class="cv">'+esc(C.name(i))+'</div></div></th>').join('')+'</tr></thead><tbody>';
 for(const o of rows){h+='<tr><th class="rh">'+lab(o)+'</th>';for(const p of ids){const m=ex.mat.get(o+'|'+p);
  if(!m){h+='<td><span class="mc no" title="未対戦">—</span></td>';continue}
  if(!m.decided){h+='<td><span class="mc no" title="勝敗が確定した試合なし（分'+m.draws+'・未確定'+m.unknown+'）">—</span></td>';continue}
  const t=m.rate,c=t<.5?lerp(RED,MID,t/.5):lerp(MID,BLUE,(t-.5)/.5),dark=(c[0]*299+c[1]*587+c[2]*114)/1000>150,ref=m.decided<5;
  h+='<td><button type="button" class="mc'+(ref?' ref':'')+'" data-cell="'+o+','+p+'" style="background:rgb('+c+');color:'+(dark?'#111827':'#fff')+'" title="'+esc(C.name(o)+' × '+C.name(p))+'：'+m.wins+'勝'+m.losses+'敗（勝敗確定'+m.decided+'戦）'+(ref?'・参考値（5戦未満）':'')+'">'+Math.round(t*100)+'%<small>'+m.decided+'戦'+(ref?'・参考':'')+'</small></button></td>'}h+='</tr>'}
 box.innerHTML=h+'</tbody></table>';mxCtl()}
function paintExt(d){ext=validateExt(d);for(const id of ['secOwn','secWeak','secTrend','secMatrix'])$(id).hidden=false;
 if(!ext){for(const id of ['ownHead','own','weak','trend','matrix','trendOwn'])$(id).replaceChildren();visibleOwn=[];setAnalysisControls(false,false,false);const message='詳細分析のデータを確認できないため、この部分は表示しません。';$('ownNote').textContent=message;for(const id of ['weak','trend','matrix']){const e=document.createElement('p');e.className='empty';e.textContent=message;$(id).append(e)}return}
 paintOwn(ext);paintWeak(ext);paintTrend(ext);paintMatrix(ext);setAnalysisControls(visibleOwn.length>0,$('trendOwn').options.length>0,ext.a.matrix.length>0)}
function applyPair(o,p){controls[2].value=String(o);controls[3].value=String(p);render()}
// 列見出しのクリック：取得済みのデータだけで並べ替える（通信なし）
document.addEventListener('click',e=>{const b=e.target.closest('.sortbtn[data-sort]');if(!b)return;const t=b.dataset.sort,k=b.dataset.k;
 if(t==='groups'){SORT.groups=nextSort(SORT.groups,k);paintGroups()}
 else if(t==='own'){SORT.own=nextSort(SORT.own,k);if(ext)paintOwn(ext)}
 else if(t==='weak'){SORT.weak=nextSort(SORT.weak,k);if(ext)paintWeak(ext)}
 else if(t==='mini'){SORT.mini=nextSort(SORT.mini,k);if(ext)for(const el of document.querySelectorAll('#own .minibox')){const d=ext.det.get(el.dataset.pair.replace(',','|'));if(d)el.innerHTML=miniHtml(d)}}});
$('own').addEventListener('toggle',e=>{const d=e.target;if(d.tagName==='DETAILS'&&d.dataset.rk){if(d.open)rankOpen.add(d.dataset.rk);else rankOpen.delete(d.dataset.rk)}},true);
$('own').addEventListener('click',e=>{const b=e.target.closest('[data-own]');if(b){const id=Number(b.dataset.own);if(openOwn.has(id))openOwn.delete(id);else openOwn.add(id);if(ext)paintOwn(ext);return}
 const m=e.target.closest('[data-more]');if(m){const id=Number(m.dataset.more);if(allOwn.has(id))allOwn.delete(id);else allOwn.add(id);if(ext)paintOwn(ext);return}
 const dir=e.target.closest('[data-oppdir]');if(dir){const id=Number(dir.dataset.oppdir),s=oppSort.get(id)||{k:'name',d:'asc'};oppSort.set(id,{k:s.k,d:s.d==='asc'?'desc':'asc'});if(ext)paintOwn(ext);return}
 const p=e.target.closest('[data-pair]');if(p&&p.tagName==='BUTTON'){const [o,q]=p.dataset.pair.split(',');applyPair(o,q)}});
$('own').addEventListener('change',e=>{const s=e.target.closest('[data-oppsort]');if(!s)return;const id=Number(s.dataset.oppsort),k=s.value;oppSort.set(id,{k,d:k==='name'?'asc':'desc'});if(ext)paintOwn(ext)});
$('matrix').addEventListener('click',e=>{const b=e.target.closest('[data-cell]');if(b){const [o,p]=b.dataset.cell.split(',');applyPair(o,p)}});
$('mxCtl').addEventListener('change',e=>{const s=e.target.closest('[data-mxsort]');if(!s)return;const ax='mx'+s.dataset.mxsort,k=s.value;SORT[ax]={k,d:k==='name'?'asc':'desc'};if(ext)paintMatrix(ext)});
$('mxCtl').addEventListener('click',e=>{const b=e.target.closest('[data-mxdir]');if(!b)return;const ax='mx'+b.dataset.mxdir;SORT[ax]={k:SORT[ax].k,d:SORT[ax].d==='asc'?'desc':'asc'};if(ext)paintMatrix(ext)});
$('trendOwn').addEventListener('change',e=>{trendOwn=Number(e.target.value);if(ext)paintTrend(ext)});
$('weak').addEventListener('click',e=>{const a=e.target.closest('[data-nav]');if(!a)return;try{if(a.dataset.nav==='loss')sessionStorage.setItem('project-t-vs-jump',JSON.stringify({own:C.vsName(Number(a.dataset.own)),opponent:C.vsName(Number(a.dataset.opp)),result:'loss'}));else localStorage.setItem('tekken-checksheet-last',a.dataset.site)}catch(_){}});
// ===== UI_Standard03：表示状態の保存と復元（PTUIState：このタブの中だけ・8時間まで。取得済みの戦績データそのものは保存しない）=====
const US=window.PTUIState,SCOPE=page+':stats';let noSave=false,pend=null,touched=false;
const SORT_KEYS={groups:['name','total','wins','losses','draws','unknown','denominator','rate'],own:['name','total','wins','losses','draws','rate'],weak:['name','decided','wins','losses','rate','baseline','score'],mini:['rank','wins','losses','draws','unknown','rate'],mxRow:['name','total','rate'],mxCol:['name','total','rate']};
const okSort=(v,keys)=>v&&typeof v==='object'&&keys.includes(v.k)&&(v.d==='asc'||v.d==='desc')?{k:v.k,d:v.d}:null;
const okId=v=>Number.isSafeInteger(v)&&C.has(v);
const okInt=v=>Number.isFinite(v)?Math.max(0,Math.min(1e6,Math.round(v))):0;
// 保存前・復元前の共通の検査：許可した項目と値だけを通す（キャラIDは PTChars.has で確認）
function cleanState(r){if(!r||typeof r!=='object')return null;const o={};
 if(Array.isArray(r.c)&&r.c.length===controls.length&&r.c.every((v,i)=>typeof v==='string'&&[...controls[i].options].some(op=>op.value===v)&&((i!==2&&i!==3)||v==='all'||okId(Number(v)))))o.c=r.c.slice();
 if(typeof r.v==='string'&&(r.v===''||/^[0-9]{1,12}$/.test(r.v)))o.v=r.v;
 if(r.s&&typeof r.s==='object'){const s={};for(const k of Object.keys(SORT_KEYS)){const x=okSort(r.s[k],SORT_KEYS[k]);if(x)s[k]=x}o.s=s}
 const ids=a=>Array.isArray(a)?[...new Set(a.filter(okId))].slice(0,64):[];
 if(Array.isArray(r.o))o.o=r.o.filter(e=>Array.isArray(e)&&okId(e[0])).map(e=>[e[0],okSort(e[1],OPP_KEYS.map(x=>x[0]))]).filter(e=>e[1]).slice(0,64);
 o.oo=ids(r.oo);o.ao=ids(r.ao);
 if(Array.isArray(r.ro))o.ro=r.ro.filter(x=>typeof x==='string'&&/^\d+,\d+$/.test(x)&&x.split(',').every(v=>okId(Number(v)))).slice(0,512);
 if(okId(r.t))o.t=r.t;
 o.y=okInt(r.y);o.mx=Array.isArray(r.mx)&&r.mx.length===2?[okInt(r.mx[0]),okInt(r.mx[1])]:[0,0];
 return o}
function snapshot(){const mx=$('matrix');return {c:controls.map(x=>x.value),v:versionInput.value.trim(),s:SORT,o:[...oppSort],oo:[...openOwn],ao:[...allOwn],ro:[...rankOpen],t:trendOwn,y:window.scrollY,mx:[mx?mx.scrollLeft:0,mx?mx.scrollTop:0]}}
function saveNow(){if(!US||noSave)return;try{US.save(SCOPE,snapshot(),cleanState)}catch(_){}}
// 絞り込み条件・並び替え・展開状態は最初の描画の前に戻す（通信は今までどおり1回だけ）。スクロールは描画が終わってから戻す
function restore(){if(!US)return;let st=null;try{st=US.load(SCOPE,cleanState)}catch(_){}if(!st)return;
 if(st.c)st.c.forEach((v,i)=>{controls[i].value=v});if(st.v!==undefined)versionInput.value=st.v;
 if(st.s)for(const k of Object.keys(st.s))SORT[k]=st.s[k];
 if(st.o)for(const [id,x] of st.o)oppSort.set(id,x);for(const id of st.oo||[])openOwn.add(id);for(const id of st.ao||[])allOwn.add(id);for(const x of st.ro||[])rankOpen.add(x);
 if(st.t!==undefined)trendOwn=st.t;
 if(st.y||st.mx[0]||st.mx[1])pend={y:st.y,mx:st.mx}}
function afterPaint(){const p=pend;pend=null;if(!p||touched)return;requestAnimationFrame(()=>{if(touched)return;const mx=$('matrix');if(mx){mx.scrollLeft=p.mx[0];mx.scrollTop=p.mx[1]}window.scrollTo(0,p.y)})}
for(const ev of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(ev,()=>{touched=true;pend=null},{passive:true,capture:true,once:true});
for(const provider of ['google','discord'])$(provider).addEventListener('click',()=>{if(US)US.clearAll();noSave=true});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveNow()});
// UI_Standard07：通知（PTUINotice）。読み込み中・結果・エラーを同じ枠(#status)に出す。古い通信結果は token で無視する
const stNote=(()=>{const paint=(ch,v)=>{const el=$('status');el.className='stat pt-ui-notice';el.dataset.kind=v.kind;el.textContent=v.message;el.setAttribute('aria-busy',v.kind==='loading'?'true':'false')};
 const X=window.PTUIExtra&&window.PTUIExtra.notice;return X?X.createNoticeState(paint,(f,ms)=>setTimeout(f,ms),t=>clearTimeout(t)):{begin(ch,m){paint(ch,{kind:'loading',message:m});return 0},set(ch,t,k,m){paint(ch,{kind:k,message:m});return true},clear(ch){paint(ch,{kind:'idle',message:''})}}})();
async function render(){syncMCharPicker();const g=++generation;if(active)active.abort();active=new AbortController();clear();const tk=stNote.begin('stats','取得中');const S=(k,m)=>stNote.set('stats',tk,k,m);if(location.origin!=='https://www.project-t-god.com'){ S('info','隔離候補：本番サイト以外では通信しません');return;}const version=versionInput.value.trim();if(version&&!/^[0-9]{1,12}$/.test(version)){ S('error','ゲーム版番号は半角数字で入力してください');return;}const [p,m,a,b,axis,n]=controls.map(x=>x.value);const q=new URLSearchParams({axis,recent:n});if(version)q.set('version',version);if(p!=='all')q.set('start',new Date(Date.now()-Number(p)*86400000).toISOString());for(const [k,x] of [['mode',m],['own',a],['opponent',b]])if(x!=='all')q.set(k,x);
 try{const r=await fetch(api+'/api/v1/me/match-stats?'+q.toString(),{method:'GET',credentials:'include',cache:'no-store',redirect:'error',signal:active.signal});if(g!==generation)return;if(r.status===401){noSave=true;if(US)US.clearAll();S('auth','ログインしてください');$('login').hidden=false;return}if(r.status===423){S('info','戦績機能は準備中です');return}if(!r.ok)throw Error('HTTP');const j=await r.json();const s=validate(j);if(g!==generation)return;const status=j.wavu;let message=s.total.total?'集計完了':'条件に合う表示対象の試合はありません';message+=` / VS表示対象 ${j.visible_history_count}件 / 公開対戦データ照合済 ${status.matched_visible_rows}件`;if(!status.registered)message+=' / TEKKEN ID未登録';else if(!status.enabled||!status.service_enabled)message+=' / 公開対戦データ連携停止中';if(status.last_sync_at&&Number.isFinite(Date.parse(status.last_sync_at)))message+=' / 最終同期 '+new Date(status.last_sync_at).toLocaleString('ja-JP');S(s.total.total?'info':'empty',message);paint(s);paintExt(j.data);try{afterPaint()}catch(_){}}catch(e){if(g!==generation)return;clear();S('error','戦績を取得できません。再取得してください。')}}
$('refresh').addEventListener('click',render);window.addEventListener('pagehide',()=>{saveNow();generation++;if(active)active.abort();clear();stNote.clear('stats');});window.addEventListener('pageshow',e=>{if(e.persisted)render()});restore();render();

// UI_Standard07：ページ先頭ボタン（pc.html / sp.html と同じ右下の丸ボタン）
(()=>{if(document.getElementById('toTopBar'))return;const b=document.createElement('button');b.type='button';b.id='toTopBar';b.className='totop-bar pt-ui-top';b.setAttribute('aria-label','ページの先頭へ');b.title='ページの先頭へ';
 b.innerHTML='<svg class="tt-ic" viewBox="0 0 16 16" aria-hidden="true" focusable="false" style="stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round"><path d="M3 2.5h10M8 14V5.5M4.1 9.3 8 5.5l3.9 3.8"/></svg><span class="tt-tx">ページの先頭へ</span>';
 b.addEventListener('click',()=>{const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;window.scrollTo({top:0,behavior:rm?'auto':'smooth'})});
 document.body.appendChild(b);
 const typing=e=>{const t=(e.composedPath&&e.composedPath()[0])||e.target;return !!(t&&t.matches&&t.matches('textarea, select, input:not([type=checkbox]):not([type=radio]):not([type=button])'))};
 document.addEventListener('focusin',e=>{if(typing(e))b.classList.add('kb')});document.addEventListener('focusout',()=>b.classList.remove('kb'));})();

// UI_Standard07：自キャラ別戦績の「すべて開く／すべて閉じる」（PTUIList.setExpanded）
(()=>{const L=window.PTUIExtra&&window.PTUIExtra.list;const bulk=open=>{if(!L||!ext)return;const next=L.setExpanded(openOwn,visibleOwn,open);openOwn.clear();next.forEach(x=>openOwn.add(x));paintOwn(ext)};
 const o=$('ownOpenAll'),c=$('ownCloseAll');if(o)o.addEventListener('click',()=>bulk(true));if(c)c.addEventListener('click',()=>bulk(false))})();
