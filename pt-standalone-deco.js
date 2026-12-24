/* Standalone pages: existing official 14-shape decoration, CSP-compatible CSSOM. No network. */
(()=>{'use strict';
if(!document.documentElement.hasAttribute('data-pt-standalone'))return;
const SVGS={star:'<svg viewBox="0 0 48 48"><path d="M24 5l5.1 12.2L42 18.4l-9.8 8.5 3 12.7L24 32.8l-11.2 6.8 3-12.7L6 18.4l12.9-1.2z" fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/></svg>',spark:'<svg viewBox="0 0 48 48"><path d="M24 3c1.6 11 6 19.4 21 21-15 1.6-19.4 10-21 21-1.6-11-6-19.4-21-21C18 22.4 22.4 14 24 3z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>',ring:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width="8"/></svg>',dot:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="currentColor"/></svg>',squig:'<svg viewBox="0 0 96 32"><path d="M6 16c9-14 18 14 27 0s18 14 27 0 18 14 27 0" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>',plus:'<svg viewBox="0 0 48 48"><path d="M24 8v32M8 24h32" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round"/></svg>',sq:'<svg viewBox="0 0 48 48"><rect x="5" y="5" width="38" height="38" rx="15" fill="currentColor"/></svg>',tri:'<svg viewBox="0 0 48 48"><path d="M24 9L41 37H7z" fill="currentColor" stroke="currentColor" stroke-width="9" stroke-linejoin="round"/></svg>'};const PAGE_DECO=[["star","k2",6,.12,44,.16,5],["ring","k3",90,.2,52,.1,-4],["squig","k4",80,.55,84,.22,0],["dot","k5",12,.42,26,.3,0],["spark","k1",93,.78,46,.14,8],["sq","k3",4,.72,34,.2,6],["plus","k4",22,.9,30,.26,-7],["tri","k2",70,.08,30,.12,5],["ring","k5",52,.95,38,.18,3],["star","k4",36,.3,26,.28,-6],["dot","k2",64,.62,20,.34,0],["squig","k5",3,.3,70,.12,0],["spark","k3",46,.12,30,.2,-5],["plus","k1",97,.45,26,.3,6]];
function mount(){
 if(document.getElementById('ptDeco')||!document.body)return;
 const layer=document.createElement('div');layer.id='ptDeco';layer.setAttribute('aria-hidden','true');
 for(const d of PAGE_DECO){const el=document.createElement('span');el.className='s '+d[1];el.style.setProperty('--sz',d[4]+'px');el.innerHTML=SVGS[d[0]];layer.appendChild(el);}
 document.body.insertBefore(layer,document.body.firstChild);
 const prm=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
 const els=Array.from(layer.children);let raf=0;
 function tick(){raf=0;const vh=window.innerHeight||800,vw=window.innerWidth||1000,y=prm.matches?0:(window.pageYOffset||0),H=vh+160;
  els.forEach((el,i)=>{const d=PAGE_DECO[i],t=(((d[3]*vh-y*d[5])%H)+H)%H-80;el.style.transform='translate3d('+(d[2]/100*vw).toFixed(1)+'px,'+t.toFixed(1)+'px,0) rotate('+(y/100*d[6]).toFixed(1)+'deg)';});
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(tick);}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);
 if(prm.addEventListener)prm.addEventListener('change',schedule);schedule();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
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
