/* PROJECT T LIVE: independent navigation; no collection, storage or API calls. */
(()=>{'use strict';
window.addEventListener('click',e=>{
 const el=e.target instanceof Element?e.target.closest('button[data-pt-live-link]'):null;
 if(!el||!el.closest('nav.pagenav,nav.mn-links')||el.disabled||el.getAttribute('aria-disabled')==='true')return;
 const target=el.getAttribute('data-pt-live-link');
 if(target!=='live.html'&&target!=='live-m.html')return;
 e.preventDefault();e.stopImmediatePropagation();
 window.MN?.close();window.location.assign(target);
},true);
})();
