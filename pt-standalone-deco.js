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
