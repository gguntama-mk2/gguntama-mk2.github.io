/* PROJECT T: prevent in-place result filters from clamping the document scroll position.
 * No scrollTo, no event cancellation, no fetch, no DOM-wide observation. */
(()=>{'use strict';
 const root=document.documentElement;
 if(root.dataset.ptScrollKeep==='1')return;
 root.dataset.ptScrollKeep='1';
 const controls='button, select, input, [role="tab"], [role="button"]';
 const content='main, [role="main"], [id^="view"]';
 const excluded='dialog, [role="dialog"], [role="menu"], [data-go], [data-menu-href], [data-jump], #a-up, #toTopBar, a[href]';
 let held=false,floor=0,previous='',priority='',lastUserScroll=0,scheduled=false;
 const scroller=()=>document.scrollingElement||root;
 function release(){
  if(!held)return;
  if(previous)root.style.setProperty('min-height',previous,priority);else root.style.removeProperty('min-height');
  held=false;floor=0;previous='';priority='';
 }
 function setFloor(value){
  value=Math.ceil(value);
  if(!held){previous=root.style.getPropertyValue('min-height');priority=root.style.getPropertyPriority('min-height');held=true;}
  if(floor===value)return;floor=value;
  root.style.setProperty('min-height',previous?'max('+previous+', '+floor+'px)':floor+'px',priority);
 }
 function keep(){
  const s=scroller(),y=s.scrollTop;
  if(y<=0){release();return;}
  setFloor(y+s.clientHeight);
 }
 function classify(e){
  const target=e.target instanceof Element?e.target:null;if(!target)return;
  const a=target.closest('a[href]');
  if(a){if(!a.target||a.target==='_self')release();return;}
  const b=target.closest(controls);if(!b)return;
  if(b.matches('[data-page]')||b.closest('[data-go], [data-menu-href], [data-jump], #a-up, #toTopBar')){release();return;}
  if(!b.closest(content)||b.closest(excluded))return;
  if(b.matches('input[type="file"], input[type="submit"], input[type="button"], input[type="reset"]')||b.matches('button[type="submit"]')&&!b.closest('#live-past-pages'))return;
  if(e.type==='input'&&!b.matches('input,select'))return;
  keep();
 }
 for(const name of ['click','change','input'])document.addEventListener(name,classify,true);
 const userScroll=()=>{lastUserScroll=performance.now()+1000;};
 window.addEventListener('wheel',userScroll,{passive:true});
 window.addEventListener('touchmove',userScroll,{passive:true});
 window.addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key)&&!e.target?.closest?.('input,textarea,select,[contenteditable="true"]'))userScroll();
 },true);
 window.addEventListener('scroll',()=>{
  if(!held||scheduled)return;
  scheduled=true;requestAnimationFrame(()=>{
   scheduled=false;if(!held)return;const s=scroller();
   if(s.scrollTop<=0){release();return;}
   // Reduce only as the user scrolls up; don't let a content shrink cause a second jump.
   if(performance.now()<=lastUserScroll&&s.scrollTop+s.clientHeight<floor-2)setFloor(s.scrollTop+s.clientHeight);
  });
 },{passive:true});
 let width=root.clientWidth;window.addEventListener('resize',()=>{if(root.clientWidth!==width){width=root.clientWidth;release();}},{passive:true});
 window.addEventListener('pagehide',release);
 window.addEventListener('popstate',release);
 let route=location.hash.split('/')[0];
 window.addEventListener('hashchange',()=>{const next=location.hash.split('/')[0];if(next!==route)release();route=next;});
 // Main SPA route changes can precede the URL update; observe this one attribute only.
 new MutationObserver(release).observe(root,{attributes:true,attributeFilter:['data-page']});
})();
