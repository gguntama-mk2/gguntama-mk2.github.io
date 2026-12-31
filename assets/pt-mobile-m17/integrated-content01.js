/* Display feature content only when legitimately opened by the same-origin M common shell. */
(()=>{
 'use strict';
 const params=new URLSearchParams(location.search),path=location.pathname.split('/').pop();
 const resumeKey='pt.m.integrated.stats.return.v1',ttl=30*60*1000;
 // Existing OAuth return_to remains untouched. A per-tab, expiring UI marker restores the M shell afterward.
 if(window.parent===window){
  if(path==='m-stats.html'&&params.get('from')==='sp'&&!location.hash&&
    [...params.keys()].every(k=>k==='from'||k==='ptmobile')){
   try{
    const value=sessionStorage.getItem(resumeKey);
    if(value!==null){
     sessionStorage.removeItem(resumeKey);
     const when=Number(value),age=Date.now()-when;
     if(Number.isFinite(when)&&age>=0&&age<=ttl){
      location.replace(new URL('m.html?ptmobile=1#stats',location.href).href);return;
     }
    }
   }catch(_){/* Old standalone page remains usable when storage is unavailable. */}
  }
  return;
 }
 if(params.get('ptembed')!=='1')return;
 try{
  if(parent.location.origin!==location.origin||!parent.location.pathname.endsWith('/m.html')||new URLSearchParams(parent.location.search).get('ptmobile')!=='1')return;
 }catch(_){return;}
 const page=({ 'm-stats.html':'stats','m-tools.html':'tools','m-community-polls.html':'community-polls','m-analytics.html':'analytics','live-m.html':'live','m-statistics.html':'world-statistics','m-analytics-history-bf28.html':'analytics-history' })[path]||'';
 if(!page||(page==='stats'&&(params.get('from')!=='sp'||params.get('ptmobile')!=='1')))return;
 document.documentElement.setAttribute('data-pt-m-embedded',page);
 if(page==='stats'){
  // Preserve existing login URLs and request handlers; authentication must use the top-level browser.
  window.addEventListener('click',e=>{
   const auth=e.target?.closest?.('#login a[href]');
   if(auth&&!e.defaultPrevented&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey){
    try{
     const u=new URL(auth.href,location.href);
     if(u.origin==='https://api.project-t-god.com'&&/^\/auth\/(google|discord)\/start$/.test(u.pathname)){
      sessionStorage.setItem(resumeKey,String(Date.now()));
     }
    }catch(_){/* Existing authentication remains available. */}
   }
   const a=e.target?.closest?.('a#back');
   if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
   if(typeof parent.setPage!=='function')return;
   e.preventDefault();e.stopImmediatePropagation();parent.setPage('vs');
  },true);
 }
 // Keep actual feature-specific in-page anchors and external links unchanged.
 window.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  const a=e.target?.closest?.('a[href]');if(!a||a.hasAttribute('download')||!['','_self'].includes((a.target||'').toLowerCase()))return;
  const href=a.getAttribute('href');if(!href||href.startsWith('#'))return;
  let u;try{u=new URL(a.href,location.href)}catch(_){return}
  if(u.origin!==location.origin||typeof parent.setPage!=='function')return;
  const dir=new URL('.',location.href),mapping={'m-analytics.html':'analytics','live-m.html':'live','m-statistics.html':'world-statistics','m-analytics-history-bf28.html':'analytics-history','m-tools.html':'tools','m-community-polls.html':'community-polls'};
  let key='';
  if(u.pathname===new URL('m.html',dir).pathname&&u.searchParams.get('ptmobile')==='1'){
    const h=u.hash.slice(1)||'home';
    if(['login','home','sheet','combo','punish','vs','analytics','live','stats','tools','community-polls','players','tournaments','update','glossary','stage','gallery','privacy','price','world-statistics','analytics-history'].includes(h))key=h;
    else if(h.includes('/')){e.preventDefault();e.stopImmediatePropagation();parent.location.assign(u.href);return}
  }else if(!u.search&&!u.hash){for(const [file,k] of Object.entries(mapping))if(u.pathname===new URL(file,dir).pathname)key=k;}
  if(key){e.preventDefault();e.stopImmediatePropagation();parent.setPage(key)}
 },true);
 document.addEventListener('DOMContentLoaded',()=>{
  if(page==='stats')for(const a of document.querySelectorAll('#login a'))a.target='_top';
  const content=document.querySelector(({stats:'body > .wrap',tools:'#pt-tools','community-polls':'#pt-poll-public',analytics:'main.page',live:'#pt-live','world-statistics':'main.main-content','analytics-history':'main.page'})[page]);
  if(!content)return;
  let raf=0,last=0,probeWidth=0,probeCount=0,probeNatural=0;
  function measure(){
   raf=0;
   if(document.documentElement.dataset.ptM30Pending)return;
   let h=Math.ceil(content.getBoundingClientRect().bottom+scrollY+8);
   if(page==='stats'){
    // Width-responsive graphs can be shorter after a classic scrollbar appears.
    // The parent may then size the iframe to that narrow geometry, retaining a gutter
    // even when no vertical overflow remains. Give the full-width layout a bounded
    // chance to settle; keep ordinary scrolling available if it does not.
    const root=document.documentElement,bar=innerWidth-root.clientWidth;
    if(probeWidth!==innerWidth||Math.abs(h-probeNatural)>256){probeWidth=innerWidth;probeCount=0;probeNatural=h;}
    if(bar>0&&root.scrollHeight<=root.clientHeight&&h<=innerHeight+1&&
       (!last||innerHeight>=last)&&probeCount<2&&innerHeight<100000){
     h=Math.min(100000,Math.max(h,innerHeight+(probeCount===0?96:192)));probeCount++;
    }
   }
   if(h<0||h===last)return;last=h;
   parent.postMessage({ptIntegrated:1,page,height:Math.min(100000,h)},location.origin);
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(measure);}
  new ResizeObserver(schedule).observe(content);
  new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['data-pt-m30-pending']});
  window.addEventListener('resize',schedule);
  window.addEventListener('load',schedule,{once:true});
  schedule();
 },{once:true});
})();
