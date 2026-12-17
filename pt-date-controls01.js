/* PROJECT T shared themed date controls. Existing date values/change handlers remain authoritative. */
(function(root){
'use strict';
const d=root.document;
if(!d||typeof root.HTMLDialogElement==='undefined'||!root.HTMLDialogElement.prototype.showModal)return;
const pad=n=>String(n).padStart(2,'0'), iso=(y,m,n)=>String(y).padStart(4,'0')+'-'+pad(m)+'-'+pad(n);
const valid=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const days=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
const make=(tag,cls,text)=>{const e=d.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const button=(label,cls)=>{const b=make('button',cls,label);b.type='button';return b};
const choices=s=>Array.from(s.options||[]).filter(o=>!o.disabled&&o.value);
const dates=()=>choices(d.getElementById('period-date')||{}).map(o=>o.value).filter(valid).sort();
const selector='#period-date,#period7-month,#period7-year,#period7-week,select[data-ptc-month-jump],select[data-pt-date-picker]';
const mounted=new WeakMap();const live=new Set();
root.PT_DATE_CONTROLS=Object.freeze({sync(){for(const s of live){if(s.isConnected)mounted.get(s)?.sync();}}});
let openDialog=null;
function show(source,trigger,kind,apply,available,initial){
 if(source.disabled||source.hidden||!source.isConnected)return;
 if(openDialog){openDialog.close();openDialog.remove()}
 const dialog=make('dialog','pt-date-dialog');dialog.setAttribute('aria-label',kind==='list'?'日付を選択':'カレンダーから選択');
 const frame=make('div','pt-date-frame'),head=make('header','pt-date-header'),title=make('strong','',kind==='list'?'日付を選択':'カレンダー'),close=button('×','pt-date-button pt-date-close');close.setAttribute('aria-label','閉じる');head.append(title,close);
 const body=make('div','pt-date-body');frame.append(head,body);dialog.append(frame);d.body.append(dialog);openDialog=dialog;
 let committed=false;
 const finish=value=>{if(committed||source.disabled||source.hidden||!source.isConnected)return;committed=true;dialog.close();apply(value)};
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>{if(openDialog===dialog)openDialog=null;dialog.remove();if(trigger.isConnected&&!trigger.disabled)trigger.focus({preventScroll:true})},{once:true});
 if(kind==='list'){
  const q=make('input','pt-date-search');q.type='search';q.placeholder='年月日で検索';q.setAttribute('aria-label','日付検索');
  const list=make('div','pt-date-options');list.setAttribute('aria-label','選択可能な日付');const pager=make('div','pt-date-pager'),prev=button('前へ','pt-date-button'),next=button('次へ','pt-date-button'),pageLabel=make('span','pt-date-note');pager.append(prev,pageLabel,next);body.append(q,list,pager);
  const size=100;let page=Math.max(0,Math.floor(choices(source).findIndex(o=>o.value===source.value)/size));
  function draw(){list.replaceChildren();const term=q.value.trim(),filtered=choices(source).filter(o=>!term||o.value.includes(term)||o.textContent.includes(term));const pages=Math.max(1,Math.ceil(filtered.length/size));page=Math.max(0,Math.min(page,pages-1));for(const o of filtered.slice(page*size,(page+1)*size)){const b=button(o.textContent,'pt-date-option');b.setAttribute('aria-pressed',String(o.value===source.value));b.addEventListener('click',()=>finish(o.value));list.append(b)}if(!list.childElementCount)list.append(make('p','pt-date-note','該当する日付がありません'));pager.hidden=pages<=1;prev.disabled=page===0;next.disabled=page>=pages-1;pageLabel.textContent=(page+1)+' / '+pages+'頁';list.scrollTop=0;}
  q.addEventListener('input',()=>{page=0;draw()});prev.addEventListener('click',()=>{page--;draw()});next.addEventListener('click',()=>{page++;draw()});draw();
 }else{
  const all=available.slice().sort(),allowed=new Set(all),monthSet=new Set(all.map(v=>v.slice(0,7))),yearSet=new Set(all.map(v=>v.slice(0,4)));
  const isMonth=kind==='month',isYear=kind==='year',isWeek=kind==='week';
  const min=all[0],max=all[all.length-1];if(!min||!max){dialog.remove();openDialog=null;return}
  const start=/^\d{4}(?:-\d{2})?(?:-\d{2})?$/.test(initial||'')?initial:max;let y=Number(start.slice(0,4)),m=Number(start.slice(5,7))||1;
  const minY=Number(min.slice(0,4)),maxY=Number(max.slice(0,4));
  y=Math.max(minY,Math.min(maxY,y));
  const nav=make('div','pt-date-nav'),prev=button('‹','pt-date-button'),next=button('›','pt-date-button');
  prev.setAttribute('aria-label',isMonth||isYear?'前年':'前月');next.setAttribute('aria-label',isMonth||isYear?'翌年':'翌月');
  const ys=make('select','pt-date-select');ys.setAttribute('aria-label','年');
  for(let n=maxY;n>=minY;n--){const o=make('option','',n+'年');o.value=String(n);ys.append(o)}
  const ms=make('select','pt-date-select');ms.setAttribute('aria-label','月');
  for(let n=1;n<=12;n++){const o=make('option','',n+'月');o.value=String(n);ms.append(o)}
  if(!isYear){nav.append(prev,ys);if(!isMonth)nav.append(ms);nav.append(next)}else nav.hidden=true;
  const grid=make('div','pt-date-grid'),note=make('p','pt-date-note',isYear?'収録データがある年を選択':isMonth?'収録・掲載データがある月を選択':isWeek?'日付を選ぶと、その月内の週を集計':'明るい日付＝収録済み／暗い日付＝未収録');body.append(nav,grid,note);
  const change=n=>{if(isMonth||isYear)y+=n;else{const a=y*12+m-1+n;y=Math.floor(a/12);m=a%12+1}draw()};
  prev.addEventListener('click',()=>change(-1));next.addEventListener('click',()=>change(1));
  ys.addEventListener('change',()=>{y=Number(ys.value);draw()});ms.addEventListener('change',()=>{m=Number(ms.value);draw()});
  function draw(){
   ys.value=String(y);ms.value=String(m);prev.disabled=isMonth||isYear?y<=minY:y===minY&&m<=1;next.disabled=isMonth||isYear?y>=maxY:y===maxY&&m>=12;
   grid.replaceChildren();grid.classList.toggle('pt-date-grid-month',isMonth||isYear);
   if(isYear){for(let n=maxY;n>=minY;n--){const v=String(n),b=button(v+'年','pt-date-cell');b.disabled=!yearSet.has(v);b.setAttribute('aria-pressed',String(v===source.value));b.addEventListener('click',()=>finish(v));grid.append(b)}return}
   if(isMonth){for(let n=1;n<=12;n++){const v=String(y)+'-'+pad(n),b=button(n+'月','pt-date-cell');b.disabled=!monthSet.has(v);b.setAttribute('aria-pressed',String(v===source.value));b.addEventListener('click',()=>finish(v));grid.append(b)}return}
   for(const label of ['日','月','火','水','木','金','土'])grid.append(make('span','pt-date-weekday',label));
   const offset=new Date(Date.UTC(y,m-1,1)).getUTCDay(),total=days(y,m);
   const blank=()=>{const e=make('span','pt-date-blank');e.setAttribute('aria-hidden','true');return e};
   for(let i=0;i<offset;i++)grid.append(blank());
   for(let n=1;n<=total;n++){const v=iso(y,m,n),b=button(String(n),'pt-date-cell');b.disabled=!allowed.has(v);b.setAttribute('aria-label',v+(b.disabled?' 未収録':' 収録済み'));b.setAttribute('aria-pressed',String(v===source.value));b.addEventListener('click',()=>finish(v));grid.append(b)}
   // Always reserve six calendar weeks; empty slots are not selectable dates.
   for(let i=offset+total;i<42;i++)grid.append(blank());
  }
  draw();
 }
 dialog.showModal();
 const focus=dialog.querySelector('[aria-pressed="true"]:not(:disabled),.pt-date-search,.pt-date-cell:not(:disabled)');if(focus)focus.focus({preventScroll:true});
}
function mount(s){
 if(mounted.has(s))return;
 const isSelect=s.tagName==='SELECT', isDay=s.id==='period-date',isWeek=s.id==='period7-week',isMonth=s.id==='period7-month',isYear=s.id==='period7-year',tournament=s.hasAttribute('data-ptc-month-jump');
 const customList=isSelect&&(isDay||isWeek||isMonth||isYear||tournament||s.hasAttribute('data-pt-date-picker'));
 const wrap=make('span','pt-date-control');s.before(wrap);wrap.append(s);s.classList.add('pt-date-input');
 let drop=null;
 if(customList){s.classList.add('pt-date-source');s.tabIndex=-1;s.setAttribute('aria-hidden','true');drop=button('','pt-date-dropdown');drop.setAttribute('aria-haspopup','dialog');wrap.append(drop)}
 const icon=button('','pt-date-trigger');icon.setAttribute('aria-label','カレンダーを開く');icon.title='カレンダーを開く';icon.setAttribute('aria-haspopup','dialog');icon.append(make('span','pt-date-glyph'));wrap.append(icon);
 const set=v=>{if(isSelect&&!choices(s).some(o=>o.value===v))return;s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));sync()};
 function sync(){wrap.hidden=s.hidden;icon.disabled=s.disabled||s.hidden;if(drop){drop.disabled=s.disabled||s.hidden;drop.textContent=s.selectedOptions[0]?.textContent||s.getAttribute('aria-label')||'選択';drop.setAttribute('aria-label',(s.getAttribute('aria-label')||'年月日')+'：'+drop.textContent)}}
 if(drop)drop.addEventListener('click',()=>show(s,drop,'list',set,[],''));
 icon.addEventListener('click',()=>{
  const a=dates(), month=d.getElementById('period7-month'),week=d.getElementById('period7-week');
  if(tournament){const v=choices(s).map(o=>o.value).filter(x=>/^\d{4}-\d{2}$/.test(x));show(s,icon,'month',set,v,s.value);return}
  if(isYear){show(s,icon,'year',set,a,s.value);return}
  if(isMonth){show(s,icon,'month',set,a,s.value);return}
  if(isWeek){show(s,icon,'week',v=>{if(!month||!week)return;month.value=v.slice(0,7);month.dataset.userSelected='1';const n=String(Math.ceil(Number(v.slice(8))/7));for(const o of week.options)o.disabled=Number(o.value)>Math.ceil(days(Number(v.slice(0,4)),Number(v.slice(5,7)))/7);set(n)},a,month?.value||'');return}
  const v=isDay?a:isSelect?choices(s).map(o=>o.value).filter(valid):[];
  if(!v.length)return;show(s,icon,'day',set,v,s.value);
 });
 const observer=new MutationObserver(sync);observer.observe(s,{attributes:true,attributeFilter:['disabled','hidden','value','selected'],childList:true,subtree:true});
 s.addEventListener('change',()=>root.requestAnimationFrame(sync));mounted.set(s,{observer,wrap,sync});live.add(s);sync();
}
function scan(n){if(n.nodeType!==1)return;if(n.matches(selector))mount(n);for(const s of n.querySelectorAll(selector))mount(s)}
function boot(){scan(d.documentElement);new MutationObserver(records=>{for(const r of records){for(const n of r.addedNodes)scan(n);for(const n of r.removedNodes){if(n.nodeType!==1||n.isConnected)continue;for(const s of [n,...n.querySelectorAll(selector)]){const a=mounted.get(s);if(a&&!s.isConnected){a.observer.disconnect();mounted.delete(s);live.delete(s)}}}}}).observe(d.body,{childList:true,subtree:true})}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(window);
