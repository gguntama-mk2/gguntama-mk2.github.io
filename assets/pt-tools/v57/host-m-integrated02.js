(()=>{'use strict';
const f=document.getElementById('pt57Frame');if(!f)return;
const html=document.documentElement,mobile=html.dataset.ptVariant==='m',nav=document.querySelector(mobile?'header.a-shell nav.a-nav':'.titlebar > nav.pagenav');
const heading=document.querySelector(mobile?'.a-top .a-brand':'.titleleft h1');
const hText=document.createElement('span');hText.className='pt57-title';hText.textContent='便利ツール';
if(mobile){for(const node of [...heading.childNodes])if(node.nodeType===3)node.remove();heading.append(hText)}else{heading.textContent='';heading.append(hText)}
const labels=Object.freeze({'2':'戦績ジェネレーター','6':'ボタン入力オーバーレイ','7':'自己紹介カード','9':'Tier表メーカー','10':'キャラクター相性表','11':'大会順位画像','12':'サムネイル・VS画像','21':'キャラ使用率・勝率','22':'段位分布・上位％カード','41':'コマンド表記変換'});
const themes=['gold','navy','heat','steel','jade','dojo'],origin=location.origin;
const embedded=html.dataset.ptMEmbedded==='tools'&&window.parent!==window;
function outerViewport(r,target){
 if(!embedded)return null;
 try{
  const outer=window.frameElement.getBoundingClientRect();
  const frameTop=outer.top+r.top;
  const header=parent.document.querySelector('header.top');
  const visibleTop=Math.max(0,header?.getBoundingClientRect().bottom||0,outer.top);
  const visibleBottom=Math.min(parent.innerHeight,outer.bottom);
  const clamp=n=>Math.max(0,Math.min(target,n));
  return {top:clamp(visibleTop-frameTop),bottom:clamp(Math.max(visibleTop,visibleBottom)-frameTop),frameTop,
   screenHeight:Math.max(1,parent.innerHeight-Math.max(0,header?.getBoundingClientRect().bottom||0))};
 }catch(_){return null;}
}
let current='',ready=false,height=950,dock=false,raf=0,resetTop=false;
const post=d=>f.contentWindow?.postMessage(d,origin);
function theme(){const t=html.dataset.theme||'gold';if(ready&&themes.includes(t))post({ptTest27:'theme',theme:t})}
function view(){if(nav){nav.hidden=!!current;if(current)nav.style.setProperty('display','none','important');else nav.style.removeProperty('display')}html.classList.toggle('pt57-tool-open',!!current);hText.textContent=labels[current]||'便利ツール';f.title=hText.textContent;document.title=hText.textContent+' | PROJECT T'}
function top(){window.scrollTo({top:0,left:0,behavior:'instant'});if(embedded){try{parent.scrollTo({top:0,left:0,behavior:'instant'})}catch(_){}}}
function viewport(){if(resetTop){resetTop=false;top()}const next=!!current&&!mobile&&f.clientWidth>=741;const r=f.getBoundingClientRect();if(dock!==next){dock=next;html.classList.toggle('pt57-docked',dock);if(dock)top()}const target=dock?Math.max(260,innerHeight-r.top-12):height;if(f.style.height!==target+'px')f.style.height=target+'px';if(ready)post({ptTest27:'tierViewport',...(outerViewport(r,target)||{top:Math.max(0,-r.top),bottom:Math.max(0,Math.min(target,innerHeight-r.top)),frameTop:r.top,screenHeight:Math.max(1,innerHeight-Math.max(0,r.top))}),docked:dock})}
function schedule(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;viewport()})}
function list(){if(mobile)document.getElementById('a-menu-dialog')?.close();else window.MN?.close();if(ready&&current)post({pt31:'tools'});else top()}
window.PT57HostList=list;
addEventListener('message',e=>{if(e.origin!==origin||e.source!==f.contentWindow||!e.data||typeof e.data!=='object')return;const d=e.data;
 if(d.pt31==='view'&&typeof d.id==='string'&&(d.id===''||Object.hasOwn(labels,d.id))&&d.count===10){const changed=current!==d.id;current=d.id;if(!current&&location.hash==='#secToolsObs')history.replaceState(null,'',location.pathname+location.search);view();if(changed){resetTop=true;top()}schedule()}
 else if(d.ptTest27==='ready'){ready=true;theme();post({ptTest27:'show'});schedule()}
 else if(d.ptTest27==='height'&&d.id===current&&Number.isFinite(d.height)&&d.height>=50&&d.height<=100000){height=Math.ceil(d.height);schedule()}
 else if(d.ptTest27==='tierScroll'&&current==='9'&&!dock&&Number.isFinite(d.delta)&&Math.abs(d.delta)<=30){if(embedded){try{parent.scrollBy(0,d.delta)}catch(_){scrollBy(0,d.delta)}}else scrollBy(0,d.delta);schedule()}
 else if(d.ptTest27==='restoreScroll33'&&!mobile&&!dock&&!resetTop&&current&&d.id===current&&Number.isFinite(d.scroll)){const id=current;requestAnimationFrame(()=>{if(current===id&&!resetTop)scrollTo({top:Math.max(0,Math.min(100000,d.scroll)),left:0,behavior:'instant'})})}
});

new MutationObserver(theme).observe(html,{attributes:true,attributeFilter:['data-theme']});addEventListener('resize',schedule);addEventListener('scroll',schedule,{passive:true});

if(embedded){
 try{
  const attachOuter=()=>{parent.addEventListener('scroll',schedule,{passive:true});parent.addEventListener('resize',schedule);};
  const detachOuter=()=>{parent.removeEventListener('scroll',schedule);parent.removeEventListener('resize',schedule);};
  attachOuter();
  addEventListener('pageshow',attachOuter);
  addEventListener('pagehide',detachOuter);
 }catch(_){}
}
view();schedule();
})();