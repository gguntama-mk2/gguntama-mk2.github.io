/* M24: preserve opt-in also for native anchor default/modified activation. No authentication/storage changes. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports){module.exports=a;return;}a.boot(root);})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const STATS='m-stats.html?from=sp&ptmobile=1';
const ROUTES=new Set(['home','sheet','combo','punish','update','stage','players','tournaments','glossary','gallery','login','vs','privacy','price','download','guide']);
function destination(mode,kind,key){
 if(mode==='sp'&&((kind==='native'&&key==='stats')||(kind==='home'&&key==='vs-stats')||(kind==='vs-link'&&key==='match-stats.html?from=sp')))return STATS;
 if(mode==='stats'&&((kind==='native'&&ROUTES.has(key))||(kind==='back'&&key==='vs')))return 'm.html?ptmobile=1#'+key;
 return null;
}
function syncAnchors(d,mode){const marker=mode==='sp'?'data-pt-m16':'data-pt-m17-stats';if(d.documentElement.getAttribute(marker)!=='1')return false;
 const a=d.querySelector(mode==='sp'?'#viewVs a.vsgo-btn':'a#back');if(!a)return false;
 const from=mode==='sp'?'match-stats.html?from=sp':'sp.html#vs';const to=mode==='sp'?STATS:'m.html?ptmobile=1#vs';
 if(a.getAttribute('href')!==from)return false;a.setAttribute('href',to);return true;}
function boot(w){const d=w.document;if(!d)return false;const p=new URLSearchParams(w.location.search);if(p.get('ptmobile')!=='1')return false;
 const mode=/(?:^|\/)m\.html$/.test(w.location.pathname)?'sp':/(?:^|\/)m-stats\.html$/.test(w.location.pathname)&&p.get('from')==='sp'?'stats':null;if(!mode)return false;
 const refresh=()=>syncAnchors(d,mode),marker=mode==='sp'?'data-pt-m16':'data-pt-m17-stats';
 new w.MutationObserver(refresh).observe(d.documentElement,{attributes:true,attributeFilter:[marker]});
 const a=d.querySelector(mode==='sp'?'#viewVs a.vsgo-btn':'a#back');if(a)new w.MutationObserver(refresh).observe(a,{attributes:true,attributeFilter:['href']});
 d.addEventListener('DOMContentLoaded',refresh,{once:true});refresh();
 w.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 const active=mode==='sp'?'data-pt-m16':'data-pt-m17-stats';if(d.documentElement.getAttribute(active)!=='1')return;
 const path=e.composedPath();const b=path.find(n=>n?.matches?.('button[data-go],a[href]'));if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;
 let kind='',key='';if(b.matches('button[data-go]')){key=b.dataset.go;if(b.closest('.pagenav,.mn-links'))kind='native';else if(b.getRootNode()?.host?.id==='hoHost')kind='home';}
 else if(mode==='sp'&&b.matches('#viewVs a.vsgo-btn')){kind='vs-link';key=b.getAttribute('href');}
 else if(mode==='stats'&&b.id==='back'&&b.getAttribute('href')==='sp.html#vs'){kind='back';key='vs';}
 const url=destination(mode,kind,key);if(!url)return;e.preventDefault();e.stopImmediatePropagation();w.location.assign(url);
 },true);return true;
}
return {destination,syncAnchors,boot};});
