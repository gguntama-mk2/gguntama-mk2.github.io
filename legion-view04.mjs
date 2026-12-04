// Future explicit mount only. Reuses the existing LEGION region-box tables; no changes to GLOBAL or CSS.
// Caller owns selection/visibility events and verified character-label mapping. No automatic binding.
const msg={HOLD:'集計準備中',UNMEASURED:'未計測',PARTIAL:'欠測あり・集計準備中',NO_OBSERVATION:'対象の観測なし',RETAINED_ERROR:'更新失敗・確認済み同条件の集計を表示',CACHED:'確認済み集計',OBSERVED:'確認済み集計'};
export function createView(root,{labels={},clock=Date.now}={}){
 if(!root||root.id!=='region-box')throw Error('LEGION_ROOT_HOLD');
 const q=id=>root.querySelector('#'+id);
 const usage=q('lg-card-usage')?.querySelector('tbody'), matchup=q('lg-card-matchup')?.querySelector('tbody');
 const us=q('lg-usage-status'),ms=q('lg-match-status'),status=q('region-status');
 if(!usage||!matchup||!us||!ms||!status)throw Error('LEGION_DOM_HOLD');
 const doc=root.ownerDocument;
 const search=q('lg-usage-search'),sort=q('lg-usage-sort'),all=q('lg-usage-all'),matchFilter=q('lg-match-filter');
 const controls=[search,sort,all,matchFilter].filter(Boolean);
 let displayed=null,page=0,expanded=false;
 function enable(enabled){
   for(const control of controls)control.disabled=!enabled;
 }
 function update(){
   if(!displayed)return;
   if(displayed.validUntil<=clock())return clear();
   renderObserved(displayed,page);
 }
 for(const control of [search,sort,matchFilter]){
   control?.addEventListener(control===search?'input':'change',update);
 }
 all?.addEventListener('click',()=>{expanded=!expanded;update();});
 function row(body,values,span){
   const tr=doc.createElement('tr');
   for(const value of values){
     const td=doc.createElement('td');
     if(typeof value==='string'||typeof value==='number')td.textContent=String(value);else td.append(value);
     if(span)td.colSpan=span;
     tr.append(td);
   }
   body.append(tr);
 }
 function clear(text='集計準備中'){
   displayed=null;
   expanded=false;
   enable(false);
   if(all){all.textContent='全キャラ表';all.setAttribute('aria-expanded','false');}
   usage.replaceChildren();
   matchup.replaceChildren();
   row(usage,[text],6);
   row(matchup,[text],4);
   us.textContent=ms.textContent=status.textContent=text;
 }
 function label(id){return root.legionUI?.characterLabel(id)??(typeof labels[id]==='string'?labels[id]:id);}
 function identity(id){
   const holder=doc.createElement('span');
   holder.className='character-identity';
   const src=doc.defaultView?.PT_STAT_EYES?.[id];
   if(typeof src==='string'&&/^a\/[a-f0-9]{12}\.webp$/.test(src)){
     const image=doc.createElement('img');
     image.className='eye-icon';
     image.alt='';
     image.loading='lazy';
     image.decoding='async';
     image.src=src;
     holder.append(image);
   }
   const name=doc.createElement('span');
   name.className='character-label';
   name.textContent=label(id);
   holder.append(name);
   return holder;
 }
 const count=c=>c.wins+c.losses;
 const rate=c=>c.wins/count(c);
 function pct(w,n){return (100*w/n).toFixed(2)+'%';}
 function renderObserved(result,matchPage){
   const p=result.data;
   const total=count(p.total);
   const charQuery=(search?.value||'').trim().toLowerCase();
   const ranked=[...p.characters].sort((a,b)=>count(b)-count(a)||a.id.localeCompare(b.id));
   let rank=0,last=null;
   const rows=ranked.map((c,i)=>{
     if(count(c)!==last){rank=i+1;last=count(c);}
     return {char:c,rank};
   }).filter(({char:c})=>!charQuery||label(c.id).toLowerCase().includes(charQuery)||c.id.toLowerCase().includes(charQuery));
   if(sort?.value==='win')rows.sort((a,b)=>rate(b.char)-rate(a.char)||a.rank-b.rank);
   usage.replaceChildren();
   matchup.replaceChildren();
   for(const {char:c,rank} of expanded?rows:rows.slice(0,15))row(usage,[rank,identity(c.id),pct(count(c),total),count(c),pct(c.wins,count(c)),count(c)]);
   if(!rows.length)row(usage,['条件に一致するキャラクターがありません'],6);
   if(all){
     all.hidden=rows.length<=15;
     all.textContent=expanded?'表示を縮める':'全キャラ表';
     all.setAttribute('aria-expanded',String(expanded));
   }
   const filter=matchFilter?.value;
   const matches=p.matchups.filter(m=>filter==='high'?rate(m)>.5:filter==='low'?rate(m)<.5:true);
   const start=Number.isSafeInteger(matchPage)&&matchPage>=0?Math.min(matchPage,Math.max(0,Math.ceil(matches.length/50)-1))*50:0;
   for(const m of matches.slice(start,start+50))row(matchup,[identity(m.own),identity(m.opponent),pct(m.wins,count(m)),count(m)]);
   if(!matches.length)row(matchup,['条件に一致する相性がありません'],4);
   const text=msg[result.status]||msg.HOLD;
   us.textContent=status.textContent=`${text} / ${p.selection.days}日 / ${p.selection.end} / 版 ${p.selection.patch} / 勝敗確定参加側 ${total}`;
   ms.textContent=matches.length?`${text} / ${start+1}–${Math.min(start+50,matches.length)} / ${matches.length}組`:text;
 }
 function render(result,{matchPage=0}={}){
   if(result.status==='CANCELLED')return;
   if(result.data && !(Number.isFinite(result.validUntil)&&result.validUntil>clock())){clear();return;}
   const p=result.data;
   if(!p||p.status!=='OBSERVED'){clear(p?msg[p.status]||msg.HOLD:msg[result.status]||msg.HOLD);return;}
   displayed=result;
   page=matchPage;
   enable(true);
   renderObserved(result,matchPage);
 }
 return Object.freeze({clear,render});
}

// Caller wires this only after formal UI and release acceptance. No listeners registered here.
export function createBinding(reader,view,{clock=Date.now}={}){
 let seq=0,timer=null;
 function stop(){seq++;clearTimeout(timer);try{reader.close();}finally{try{view.clear();}catch{}}}
 async function activate(selection,options={}){
   const n=++seq;clearTimeout(timer);
   try{view.clear('集計確認中');
     const result=await reader.select(selection,{visible:options.visible===true,refresh:options.refresh===true});
     if(n!==seq)return;
     if(result.data&&!(result.validUntil>clock())){stop();return 'HOLD';}
     view.render(result,{matchPage:options.matchPage});
     if(result.data)timer=setTimeout(stop,Math.max(0,result.validUntil-clock()));
     return result.status;
   }catch{if(n===seq){reader.close();try{view.clear();}catch{}}return 'HOLD';}
 }
 return Object.freeze({activate,deactivate:stop});
}
