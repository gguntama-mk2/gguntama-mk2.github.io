(()=>{
 'use strict';
 const themes=['gold','navy','heat','steel','jade','dojo'];
 const html=document.documentElement,main=document.querySelector('main');
 const list=document.querySelector('#nav'),menu=document.querySelector('.tool-menu');
 let last=-1,lastId=null,raf=0,lastActive=null,wasDesktop=false;
 const docked=()=>html.dataset.docked33==='on';
 function revealActive(){
  const current=list?.querySelector('[aria-current="true"]');
  if(!current||current.hidden||lastActive===current)return;
  lastActive=current;
  const desktop=docked(),port=desktop&&window.innerHeight<=254&&menu?menu:list;
  const r=port.getBoundingClientRect(),b=current.getBoundingClientRect();
  if(desktop){
   if(b.top<r.top)port.scrollTop+=Math.floor(b.top-r.top);
   else if(b.bottom>r.bottom)port.scrollTop+=Math.ceil(b.bottom-r.bottom);
  }else{
   if(b.left<r.left)port.scrollLeft+=Math.floor(b.left-r.left);
   else if(b.right>r.right)port.scrollLeft+=Math.ceil(b.right-r.right);
  }
 }
 function measure(){
  if(raf||parent===window||!main)return;
  raf=requestAnimationFrame(()=>{
   raf=0;
   if(!docked()){
    let bottom=main.getBoundingClientRect().bottom;
    if(html.dataset.ptVariant==='m'){
     for(const node of [main,document.querySelector('main>article'),document.querySelector('#tool')]){
      if(!node)continue;
      const r=node.getBoundingClientRect();
      bottom=Math.max(bottom,r.bottom);
      if(node.scrollHeight>node.clientHeight+1)bottom=Math.max(bottom,r.top+node.scrollHeight);
     }
    }
    const h=Math.ceil(bottom+(window.scrollY||0)+16);
    if(h>=50&&h<=100000&&(h!==last||lastId!==active)){last=h;lastId=active;parent.postMessage({ptTest27:'height',id:active,height:h},(window.origin==='null'||window.origin.startsWith('file:'))?'*':window.origin)}
   }
   if(document.body.classList.contains('workspace-mode'))revealActive();
  });
 }
 function dock(enabled){
  if(wasDesktop!==enabled){
   const article=document.querySelector('main>article');
   const prev=article?.scrollTop||0;
   wasDesktop=enabled;lastActive=null;last=-1;
   html.dataset.docked33=enabled?'on':'off';
   if(enabled&&article&&window.scrollY)article.scrollTop=window.scrollY;
   if(!enabled&&prev>0&&document.body.classList.contains('workspace-mode'))parent.postMessage({ptTest27:'restoreScroll33',id:active,scroll:prev},(window.origin==='null'||window.origin.startsWith('file:'))?'*':window.origin);
  }
  measure();
 }
 addEventListener('message',e=>{
  if(e.source!==parent||(e.origin!==window.origin&&!(window.origin==='file://'&&e.origin==='null'))||!e.data||typeof e.data!=='object')return;
  const d=e.data;
  if(d.pt31==='tools'){
   if(showCatalog()===false)parent.postMessage({pt31:'blocked'},(window.origin==='null'||window.origin.startsWith('file:'))?'*':window.origin);
   else {last=-1;lastActive=null;dock(false)}
   return;
  }
  if(d.ptTest27==='tierViewport'&&[d.top,d.bottom,d.frameTop].every(n=>Number.isFinite(n)&&Math.abs(n)<=200000)){
   window.PT28Visible={top:d.top,bottom:d.bottom,frameTop:d.frameTop};
   if(Number.isFinite(d.screenHeight)&&d.screenHeight>0&&d.screenHeight<=100000&&window.pt35height!==d.screenHeight){
    window.pt35height=d.screenHeight;
    html.style.setProperty('--pt35-screen',Math.round(d.screenHeight)+'px');
   }
   dock(d.docked===true&&document.body.classList.contains('workspace-mode'));
  }
  if(d.ptTest27==='theme'&&themes.includes(d.theme)){html.dataset.theme=d.theme;measure()}
  if(d.ptTest27==='hide'){try{showCatalog();dock(false)}catch{}}
  if(d.ptTest27==='show'){last=-1;measure()}
 });
 if(parent!==window&&main){
  if(typeof ResizeObserver==='function'){
   const resize=new ResizeObserver(measure);resize.observe(main);
   if(html.dataset.ptVariant==='m'){
    for(const node of [document.querySelector('main>article'),document.querySelector('#tool')])if(node)resize.observe(node);
   }
  }
  if(list&&typeof MutationObserver==='function'){
   new MutationObserver(measure).observe(list,{subtree:true,attributes:true,attributeFilter:['aria-current','hidden']});
  }
  addEventListener('resize',()=>{lastActive=null;measure()});
  addEventListener('load',measure);
  if(html.dataset.ptVariant==='m')document.fonts?.ready.then(measure);
  parent.postMessage({ptTest27:'ready'},(window.origin==='null'||window.origin.startsWith('file:'))?'*':window.origin);measure();
 }
})();
