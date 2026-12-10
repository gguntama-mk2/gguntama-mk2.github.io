/* Poll PC: same theme storage and native PC MENU/clock; navigation only. */
(()=>{
'use strict';
const root=document.documentElement,key='tekken-checksheet-theme';
const themes=new Set(['gold','navy','heat','steel','jade','dojo']);
function apply(v){v=themes.has(v)?v:'gold';root.dataset.theme=v;const s=document.getElementById('theme');if(s)s.value=v;}
function restore(){let v=root.dataset.theme;try{v=localStorage.getItem(key)||'gold';}catch(_){}apply(v);}
restore();
const allowed=new Set(['login','home','sheet','combo','punish','vs','players','tournaments','update','glossary','stage','gallery','download','guide','privacy','price']);
document.addEventListener('DOMContentLoaded',()=>{
restore();
document.getElementById('theme').addEventListener('change',e=>{const v=e.target.value;if(!themes.has(v))return;apply(v);try{localStorage.setItem(key,v);}catch(_){}});
const navigate=e=>{const b=e.target.closest('button[data-go]');if(!b)return;const g=b.dataset.go;const target=g==='stats'?'match-stats.html?from=pc':g==='analytics'?'analytics.html':allowed.has(g)?'pc.html#'+g:null;if(target){window.MN?.close();location.assign(target);}};
document.querySelectorAll('.pagenav,.mn-links').forEach(n=>n.addEventListener('click',navigate));
const top=document.getElementById('toTopBar');const update=()=>{top.hidden=window.scrollY<300||Boolean(window.MN?.isOpen());};top.addEventListener('click',()=>window.scrollTo({top:0,behavior:'auto'}));window.addEventListener('scroll',update,{passive:true});window.addEventListener('pageshow',update);update();
},{once:true});
window.addEventListener('pageshow',restore);window.addEventListener('storage',e=>{if(e.key===key||e.key===null)restore();});
})();
