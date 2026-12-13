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