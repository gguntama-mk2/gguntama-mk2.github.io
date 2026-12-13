
(()=>{
'use strict';
const nativeM=location.pathname.endsWith('/m-stats.html');
const mobile=nativeM||new URLSearchParams(location.search).get('from')==='sp';
const home=nativeM?'m.html?ptmobile=1':mobile?'sp.html':'pc.html';
const targets={analytics:mobile?'m-analytics.html':'analytics.html',live:mobile?'live-m.html':'live.html'};
const sections=new Set(['login','home','sheet','combo','punish','vs','players','tournaments','update','glossary','stage','gallery','download','guide','privacy','price']);
window.addEventListener('click',e=>{
 const b=e.target instanceof Element?e.target.closest('.pagenav button[data-go],.mn-links button[data-go]'):null;
 if(!b)return;
 const key=b.dataset.go;
 const target=Object.prototype.hasOwnProperty.call(targets,key)?targets[key]:sections.has(key)?home+'#'+key:null;
 if(!target&&key!=='stats')return;
 const blocked=e.defaultPrevented||e.button!==0||b.disabled||b.getAttribute('aria-disabled')==='true';
 e.preventDefault();e.stopImmediatePropagation();
 if(blocked)return;
 window.MN?.close();
 if(target)location.assign(target);
},true);
})();
