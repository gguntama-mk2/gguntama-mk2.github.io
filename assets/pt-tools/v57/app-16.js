/* PROJECT T: mouse-operated select menu. Native select remains the value source;
   touch, programmatic updates and keyboard-only operation keep native behavior. */
(()=>{'use strict';
 if(window.PTWheelSelect39)return;
 const doc=document, win=window, selector='select:not([multiple])';
 const eligible=s=>s?.matches?.(selector)&&!s.matches(':disabled')&&s.size<=1&&!s.hasAttribute('data-native-select')&&s.options.length>0;
 const shown=o=>!o.hidden&&o.style.display!=='none'&&!(o.parentElement?.tagName==='OPTGROUP'&&(o.parentElement.hidden||o.parentElement.style.display==='none'));
 const enabled=o=>shown(o)&&!o.disabled&&!(o.parentElement?.tagName==='OPTGROUP'&&o.parentElement.disabled);
 const indexes=s=>Array.from(s.options).map((o,i)=>enabled(o)?i:-1).filter(i=>i>=0);
 const step=(s,dir,n=1)=>{const a=indexes(s);if(!a.length)return -1;let i=a.indexOf(s.selectedIndex);if(i<0){i=dir>0?a.findIndex(v=>v>s.selectedIndex):a.findLastIndex(v=>v<s.selectedIndex);return i<0?-1:a[i]}return a[Math.max(0,Math.min(a.length-1,i+dir*n))]};
 let active=null,lastPointer=null,serial=0;
 function close(){if(!active)return;const {s,menu,attrs,observer,life}=active;active=null;observer?.disconnect();life?.disconnect();menu.remove();for(const [name,value] of attrs)value===null?s.removeAttribute(name):s.setAttribute(name,value)}
 function bounds(){
   const v=win.PT28Visible;const top=v&&Number.isFinite(v.top)?Math.max(0,v.top):0;
   const bottom=v&&Number.isFinite(v.bottom)?Math.min(win.innerHeight,v.bottom):win.innerHeight;
   return {top,bottom};
 }
 function position(){if(!active)return false;const {s,menu}=active;if(!s.isConnected||!eligible(s)){close();return false}
   const r=s.getBoundingClientRect(),v=bounds(),margin=5;
   const down=v.bottom-r.bottom-margin,up=r.top-v.top-margin;
   if(r.width<1||r.height<1||r.bottom<=v.top||r.top>=v.bottom||Math.max(down,up)<30){close();return false}
   const below=down>=Math.min(190,up)||down>=up;
   const height=Math.min(360,Math.max(24,below?down:up));
   const width=Math.min(Math.max(r.width,140),Math.max(1,win.innerWidth-2*margin));
   const left=Math.max(margin,Math.min(r.left,win.innerWidth-width-margin));
   Object.assign(menu.style,{left:left+'px',width:width+'px',maxHeight:height+'px',top:'0px',visibility:'hidden'});
   menu.style.top=(below?r.bottom+2:Math.max(v.top+margin,r.top-menu.getBoundingClientRect().height-2))+'px';
   menu.style.visibility='visible';return true;
 }
 function mark(){if(!active)return;const {s,menu,rows}=active;let chosen=null;
   for(const [i,row] of rows){const selected=i===s.selectedIndex;row.setAttribute('aria-selected',String(selected));row.style.background=selected?'var(--accent,#eac060)':'transparent';row.style.color=selected?'var(--on,#111)':'inherit';if(selected)chosen=row}
   if(chosen){s.setAttribute('aria-activedescendant',chosen.id);const r=chosen.getBoundingClientRect(),m=menu.getBoundingClientRect();if(r.top<m.top)menu.scrollTop-=m.top-r.top;else if(r.bottom>m.bottom)menu.scrollTop+=r.bottom-m.bottom}
   else s.removeAttribute('aria-activedescendant');
 }
 function commit(i){if(!active)return false;const {s}=active;const o=s.options[i];if(!eligible(s)||!o||!enabled(o))return false;
   if(i!==s.selectedIndex){
     s.selectedIndex=i;
     s.dispatchEvent(new Event('input',{bubbles:true}));
     // The old select is the application value source even if an input listener replaced it.
     s.dispatchEvent(new Event('change',{bubbles:true}));
   }
   if(active?.s===s){if(!s.isConnected||!eligible(s))close();else{mark();position()}}
   return true;
 }
 function fill(){if(!active)return;const {s,menu,rows}=active;rows.clear();menu.replaceChildren();
   let group=null;Array.from(s.options).forEach((o,i)=>{
     if(!shown(o))return;const g=o.parentElement?.tagName==='OPTGROUP'?o.parentElement:null;
     if(g!==group&&g){const heading=doc.createElement('div');heading.textContent=g.label;heading.setAttribute('role','presentation');heading.style.cssText='padding:5px 9px;opacity:.65;font-weight:bold;font-size:.86em';menu.append(heading)}group=g;
     const row=doc.createElement('div');row.id=menu.id+'-o'+i;row.setAttribute('role','option');row.setAttribute('aria-disabled',String(!enabled(o)));row.textContent=o.label;row.title=o.label;row.style.cssText='padding:6px 9px;min-height:28px;box-sizing:border-box;white-space:normal;overflow-wrap:anywhere;cursor:'+ (enabled(o)?'pointer':'default;opacity:.45');
     row.addEventListener('pointerdown',e=>e.preventDefault());row.addEventListener('click',e=>{e.preventDefault();if(commit(i))close()});menu.append(row);rows.set(i,row)
   });if(position())mark()
 }
 function open(s){if(!eligible(s)||!indexes(s).length)return false;
   if(active?.s===s){close();return true}close();s.focus({preventScroll:true});
   const menu=doc.createElement('div');menu.id='pt-wheel39-'+(++serial);menu.setAttribute('role','listbox');menu.setAttribute('aria-label',s.getAttribute('aria-label')||s.labels?.[0]?.textContent?.trim()||'選択肢');menu.dataset.ptWheelSelect='open';
   const css=getComputedStyle(s);menu.style.cssText='position:fixed;z-index:2147483647;box-sizing:border-box;overflow:auto;overscroll-behavior:contain;visibility:hidden;margin:0;border:1px solid var(--line,#6b6b70);border-radius:2px;box-shadow:0 4px 14px #0006;line-height:1.35;';
   Object.assign(menu.style,{fontFamily:css.fontFamily,fontSize:css.fontSize,fontWeight:css.fontWeight,color:css.color,background:css.backgroundColor==='rgba(0, 0, 0, 0)'||css.backgroundColor==='transparent'?'var(--panel,#19191d)':css.backgroundColor});
   const attrs=['aria-expanded','aria-controls','aria-activedescendant'].map(k=>[k,s.getAttribute(k)]);
   active={s,menu,attrs,rows:new Map(),acc:0,last:0,observer:null,life:null};s.setAttribute('aria-expanded','true');s.setAttribute('aria-controls',menu.id);doc.body.append(menu);fill();
   if(!active)return false;
   if(typeof MutationObserver==='function'){
     active.observer=new MutationObserver(()=>{if(active?.s===s){if(eligible(s))fill();else close()}});active.observer.observe(s,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','hidden','label','value']});
     active.life=new MutationObserver(()=>{if(active?.s===s&&!s.isConnected)close()});active.life.observe(doc.body,{subtree:true,childList:true});
   }
   return true
 }
 doc.addEventListener('pointerdown',e=>{
   lastPointer=null;
   const s=e.target.closest?.(selector);
   if(e.pointerType==='mouse'&&e.button===0&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&eligible(s)){
     // Suppress the platform-native mouse popup, which captures wheel events outside the DOM.
     const ok=open(s);if(ok){e.preventDefault();lastPointer=s;return}
   }
   if(active&&!active.menu.contains(e.target))close();
 },true);
 doc.addEventListener('click',e=>{if(lastPointer&&e.target===lastPointer&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();lastPointer=null}},true);
 doc.addEventListener('pointercancel',()=>{lastPointer=null;close()},true);
 doc.addEventListener('wheel',e=>{
   const a=active;if(!a||!eligible(a.s)||e.ctrlKey||e.metaKey||e.shiftKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.cancelable)return;
   if(e.target!==a.s&&!a.menu.contains(e.target))return;
   e.preventDefault();e.stopPropagation();
   const now=Date.now(),d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?160:1);
   if(now-a.last>220||Math.sign(d)!==Math.sign(a.acc))a.acc=0;a.last=now;a.acc+=d;
   if(Math.abs(a.acc)<32)return;const dir=Math.sign(a.acc);a.acc=0;const i=step(a.s,dir);if(i>=0)commit(i);
 },{capture:true,passive:false});
 doc.addEventListener('keydown',e=>{
   const a=active;if(!a||e.target!==a.s)return;
   if(e.key==='Tab'){close();return}
   if(e.key==='Escape'||e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();close();return}
   const k=e.key;let i=-1;
   if(k==='ArrowUp'||k==='ArrowDown'||k==='PageUp'||k==='PageDown')i=step(a.s,k.endsWith('Up')?-1:1,k.startsWith('Page')?5:1);
   else if(k==='Home'||k==='End'){const ix=indexes(a.s);i=k==='Home'?ix[0]:ix.at(-1)}
   else if(k.length===1&&!e.ctrlKey&&!e.altKey&&!e.metaKey){const q=k.toLocaleLowerCase(),ix=indexes(a.s);const later=ix.filter(x=>x>a.s.selectedIndex),earlier=ix.filter(x=>x<=a.s.selectedIndex);i=[...later,...earlier].find(x=>a.s.options[x].label.toLocaleLowerCase().startsWith(q))??-1}
   else{close();return}
   e.preventDefault();e.stopPropagation();if(i>=0)commit(i);
 },true);
 doc.addEventListener('focusin',e=>{if(active&&e.target!==active.s&&!active.menu.contains(e.target))close()},true);
 doc.addEventListener('scroll',e=>{if(active&&e.target!==active.menu&&!active.menu.contains(e.target))position()},true);
 win.addEventListener('resize',()=>{if(active)position()});
 win.addEventListener('blur',close);
 win.addEventListener('message',e=>{if(e.source===parent&&(e.origin===window.origin||window.origin==='file://'&&e.origin==='null')&&e.data?.ptTest27==='tierViewport'&&active)requestAnimationFrame(position)});
 win.PTWheelSelect39=Object.freeze({indexes,step,close});
})();
