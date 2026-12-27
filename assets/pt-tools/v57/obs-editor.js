(()=>{'use strict';const root=document.documentElement,main=document.getElementById('pt-tools');let last=0,raf=0;
 function theme(){try{const t=parent.document.documentElement.dataset.theme;if(['gold','navy','heat','steel','jade','dojo'].includes(t))root.dataset.theme=t}catch{}}
 function measure(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;theme();const r=main.getBoundingClientRect(),h=Math.ceil(Math.max(r.bottom,r.top+main.scrollHeight)+12);if(h>=100&&h<=50000&&h!==last){last=h;parent.postMessage({pt57Obs:'height',height:h},location.origin)}})}
 theme();try{new MutationObserver(theme).observe(parent.document.documentElement,{attributes:true,attributeFilter:['data-theme']})}catch{}
 new ResizeObserver(measure).observe(main);addEventListener('resize',measure);addEventListener('load',measure);measure();
})();