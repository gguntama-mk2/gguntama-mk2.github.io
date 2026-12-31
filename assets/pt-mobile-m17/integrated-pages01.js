/* M-only common shell for VS stats, tools and community polls. Old standalone routes remain available. */
(()=>{
 'use strict';
 const root=document.documentElement;
 if(!location.pathname.endsWith('/m.html')||new URLSearchParams(location.search).get('ptmobile')!=='1')return;
 const routes=Object.freeze({
  stats:{title:'VS戦績',url:'m-stats.html?from=sp&ptmobile=1'},
  tools:{title:'便利ツール',url:'m-tools.html'},
  'community-polls':{title:'みんなの統計',url:'m-community-polls.html'},
  'analytics':{title:'アナリティクス',url:'m-analytics.html'},
  'live':{title:'LIVE',url:'live-m.html'},
  'world-statistics':{title:'世界統計',url:'m-statistics.html',nav:'analytics'},
  'analytics-history':{title:'アナリティクス（旧集計）',url:'m-analytics-history-bf28.html',nav:'analytics'}
 });
 const has=k=>Object.prototype.hasOwnProperty.call(routes,k);
 const hash=location.hash.slice(1).split('/')[0];
 if(has(hash))root.dataset.page=hash;
 function routeFor(el){
  const k=el.dataset?.go;
  if(k==='stats'||k==='vs-stats'||el.dataset?.m16Action==='stats')return 'stats';
  if(k==='tools'||el.getAttribute?.('data-pt-tools-nav')==='m-tools.html')return 'tools';
  if(k==='community-polls'||el.getAttribute?.('data-pt-poll-nav')==='m-community-polls.html')return 'community-polls';
  if(k==='analytics'||k==='live')return k;
  if(el.matches?.('a[href]')){
   const u=new URL(el.getAttribute('href'),location.href);
   if(u.origin!==location.origin)return null;
   if(u.pathname.endsWith('/m-stats.html')&&u.searchParams.get('from')==='sp')return 'stats';
   if(u.pathname.endsWith('/m-tools.html')&&!u.hash)return 'tools';
   if(u.pathname.endsWith('/m-community-polls.html')&&!u.hash)return 'community-polls';
   if(!u.search&&!u.hash){for(const [key,item] of Object.entries(routes)){if(['analytics','live','world-statistics','analytics-history'].includes(key)&&u.pathname===new URL(item.url,location.href).pathname)return key;}}
  }
  return null;
 }
 // Registered ahead of old standalone jump listeners; other navigation is delegated unchanged.
 window.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  for(const el of e.composedPath()){
   if(!el?.matches?.('button,a[href]'))continue;
   const key=routeFor(el);
   if(!key||el.disabled||el.getAttribute('aria-disabled')==='true'||typeof window.setPage!=='function')return;
   if(el.closest?.('#ptIntegratedFallback'))return;
   e.preventDefault();e.stopImmediatePropagation();
   window.MN?.close();
   // Re-selecting the current Tools page returns to its existing catalog, as the standalone host did.
   if(key==='tools'&&root.dataset.page==='tools'&&frame){
    try{
     const list=frame.contentWindow?.PT57HostList;
     if(typeof list==='function'){list.call(frame.contentWindow);return;}
    }catch(_){/* Same-page navigation remains available through the router. */}
   }
   window.setPage(key);return;
  }
 },true);
 let current='',frame=null,timer;
 function markCurrent(){
  const key=root.dataset.page;
  if(!has(key))return;
  // nav02 creates the independent links after the router may have processed a deep link.
  for(const b of document.querySelectorAll?.('.pagenav [data-go], .mn-links [data-go]')||[]){
   if(b.dataset.go===(routes[key].nav||key))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  }
 }
 function sync(){
  const key=root.dataset.page;
  markCurrent();
  if(key===current)return;
  const host=document.getElementById('ptIntegratedHost'),fallback=document.getElementById('ptIntegratedFallback');
  if(!host||!fallback)return;
  clearTimeout(timer);
  if(frame){frame.remove();frame=null;}
  current=has(key)?key:'';
  host.hidden=!current;fallback.hidden=true;
  if(!current)return;
  const cfg=routes[current], u=new URL(cfg.url,location.href);
  u.searchParams.set('ptembed','1');
  frame=document.createElement('iframe');
  frame.className='pt-integrated-frame';frame.title=cfg.title;frame.src=u.href;
  // Existing same-origin feature documents; not mounted until requested.
  host.insertBefore(frame,fallback);
  const link=fallback.querySelector('a');link.href=cfg.url;link.textContent=cfg.title+'を別ページで開く';
  const pending=frame;
  timer=setTimeout(()=>{if(frame===pending)fallback.hidden=false;},8000);
 }
 window.addEventListener('message',e=>{
  if(!frame||e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.ptIntegrated!==1||e.data.page!==current)return;
  const h=e.data.height;
  if(!Number.isFinite(h)||h<0||h>100000)return;
  frame.style.height=Math.max(240,Math.ceil(h))+'px';
  clearTimeout(timer);const fallback=document.getElementById('ptIntegratedFallback');if(fallback)fallback.hidden=true;
 });
 window.addEventListener('DOMContentLoaded',()=>{
  sync();new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-page']});
  const navs=document.querySelectorAll?.('body > nav.pagenav, .mn-links');
  if(navs?.length){
   const observer=new MutationObserver(markCurrent);
   for(const nav of navs)observer.observe(nav,{childList:true});
  }
 },{once:true});
})();
