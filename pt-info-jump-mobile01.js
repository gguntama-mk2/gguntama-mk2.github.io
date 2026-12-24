/* PROJECT T: route informational-page jump links using the existing entry-page device rule. */
(()=>{
'use strict';
const p=new URLSearchParams(location.search);
const phone=p.get('ptmobile')==='1'||/iPhone|iPod|Android.+Mobile/.test(navigator.userAgent||'')||
 (window.matchMedia&&matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<=600);
if(!phone)return;
const routes={'match-stats.html?from=pc':'m-stats.html?from=sp&ptmobile=1','analytics.html':'m-analytics.html','live.html':'live-m.html'};
for(const a of document.querySelectorAll('.ptj-nav > a[href]')){
 const href=a.getAttribute('href');
 if(/^pc\.html#[a-z]+$/.test(href))a.setAttribute('href','m.html?ptmobile=1'+href.slice(7));
 else if(Object.prototype.hasOwnProperty.call(routes,href))a.setAttribute('href',routes[href]);
}
})();

/* PROJECT T Community Polls: public navigation only. No API, authentication or voting changes. */
(function installPollNav(w){
  'use strict';
  const d=w.document, page=w.location.pathname.split('/').pop();
  const pages=new Set(['pc.html','sp.html','m.html','match-stats.html','m-stats.html','analytics.html','m-analytics.html','statistics.html','m-statistics.html','analytics-history-bf28.html','m-analytics-history-bf28.html','live.html','live-m.html','community-polls.html','m-community-polls.html','about.html','terms.html','privacy.html','tools.html','m-tools.html']);
  if(!pages.has(page)||w.__PT_POLL_NAV01)return;
  w.__PT_POLL_NAV01=true;
  const selector='nav.pagenav,nav.mn-links,nav.a-nav,nav.ptj-nav';
  function target(live){
    const href=live.getAttribute('href')||live.getAttribute('data-pt-live-link')||live.getAttribute('data-menu-href');
    const mobile=href==='live-m.html'||page==='sp.html'||page==='m.html'||page.startsWith('m-')||page==='live-m.html'||(page==='match-stats.html'&&/(?:^\?|&)from=sp(?:&|$)/.test(w.location.search));
    return mobile?'m-community-polls.html':'community-polls.html';
  }
  function mount(){
    for(const nav of d.querySelectorAll(selector)){
      if(nav.querySelector('[data-pt-poll-nav]'))continue;
      const live=nav.querySelector(':scope > button[data-go="live"],:scope > a[href="live.html"],:scope > a[href="live-m.html"]');
      if(!live)continue;
      const to=target(live), link=live.cloneNode(true);
      link.removeAttribute('id');link.removeAttribute('aria-current');link.removeAttribute('data-pt-live-link');
      link.setAttribute('data-pt-poll-nav',to);link.setAttribute('aria-label','みんなの統計');
      if(link.tagName==='A')link.setAttribute('href',to);
      else{
        link.setAttribute('type','button');link.setAttribute('data-go','community-polls');
        if(link.hasAttribute('data-menu-href'))link.setAttribute('data-menu-href',to);
      }
      const label=link.querySelector('.a-nav-label,.ptM32-label,b');
      if(label)label.textContent='みんなの統計';else link.textContent='みんなの統計';
      const en=link.querySelector('.en');if(en)en.textContent='Community Polls';
      const icon=link.querySelector('svg path');if(icon)icon.setAttribute('d','M4 20V12h4v8 M10 20V4h4v16 M16 20V8h4v12');
      if(page===to)link.setAttribute('aria-current','page');
      live.insertAdjacentElement('afterend',link);
    }
  }
  w.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button!==0)return;
    const b=e.target?.closest?.('button[data-pt-poll-nav]');
    if(!b||!b.closest(selector)||b.disabled||b.getAttribute('aria-disabled')==='true')return;
    const to=b.getAttribute('data-pt-poll-nav');
    if(to!=='community-polls.html'&&to!=='m-community-polls.html')return;
    e.preventDefault();e.stopImmediatePropagation();
    w.MN?.close();const dialog=b.closest('dialog[open]');if(dialog)dialog.close();
    if(page!==to)w.location.assign(to);
  },true);
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
  w.addEventListener('pageshow',mount);
})(window);

/* PROJECT T 便利ツール：ジャンプリンク（LIVE と みんなの統計 の間）。通信・認証なし。 */
(function installToolsNav(w){
  'use strict';
  const d=w.document, page=w.location.pathname.split('/').pop();
  const pages=new Set(['pc.html','sp.html','m.html','match-stats.html','m-stats.html','analytics.html','m-analytics.html','statistics.html','m-statistics.html','analytics-history-bf28.html','m-analytics-history-bf28.html','live.html','live-m.html','community-polls.html','m-community-polls.html','about.html','terms.html','privacy.html','tools.html','m-tools.html']);
  if(!pages.has(page)||w.__PT_TOOLS_NAV01)return;
  w.__PT_TOOLS_NAV01=true;
  const selector='nav.pagenav,nav.mn-links,nav.a-nav,nav.ptj-nav';
  const ICON='M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z';
  function target(live){
    const href=live.getAttribute('href')||live.getAttribute('data-pt-live-link')||live.getAttribute('data-menu-href');
    const mobile=href==='live-m.html'||page==='sp.html'||page==='m.html'||page.startsWith('m-')||page==='live-m.html'||(page==='match-stats.html'&&/(?:^\?|&)from=sp(?:&|$)/.test(w.location.search));
    return mobile?'m-tools.html':'tools.html';
  }
  function mount(){
    for(const nav of d.querySelectorAll(selector)){
      const live=nav.querySelector(':scope > button[data-go="live"],:scope > a[href="live.html"],:scope > a[href="live-m.html"]');
      if(!live)continue;
      let link=nav.querySelector(':scope > [data-pt-tools-nav]');
      if(!link){
        const to=target(live);link=live.cloneNode(true);
        link.removeAttribute('id');link.removeAttribute('aria-current');link.removeAttribute('data-pt-live-link');link.removeAttribute('data-pt-poll-nav');
        link.setAttribute('data-pt-tools-nav',to);link.setAttribute('aria-label','便利ツール');
        if(link.tagName==='A')link.setAttribute('href',to);
        else{link.setAttribute('type','button');link.setAttribute('data-go','tools');if(link.hasAttribute('data-menu-href'))link.setAttribute('data-menu-href',to);}
        const label=link.querySelector('.a-nav-label,.ptM32-label,b');
        if(label)label.textContent='便利ツール';else link.textContent='便利ツール';
        const en=link.querySelector('.en');if(en)en.textContent='Tools';
        const icon=link.querySelector('svg path');if(icon)icon.setAttribute('d',ICON);
        if(page===to)link.setAttribute('aria-current','page');
      }
      if(live.nextElementSibling!==link)live.insertAdjacentElement('afterend',link); // いつも LIVE のすぐ後ろ（みんなの統計の前）
    }
  }
  w.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button!==0)return;
    const b=e.target?.closest?.('button[data-pt-tools-nav]');
    if(!b||!b.closest(selector)||b.disabled||b.getAttribute('aria-disabled')==='true')return;
    const to=b.getAttribute('data-pt-tools-nav');
    if(to!=='tools.html'&&to!=='m-tools.html')return;
    e.preventDefault();e.stopImmediatePropagation();
    w.MN?.close();const dialog=b.closest('dialog[open]');if(dialog)dialog.close();
    if(page!==to)w.location.assign(to);
  },true);
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
  w.addEventListener('pageshow',mount);
})(window);
