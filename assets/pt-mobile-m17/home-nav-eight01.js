/* M shared top navigation: priority eight, local disclosure, existing routes. */
(() => {
  'use strict';
  if (!/(?:^|\/)m\.html$/.test(location.pathname)) return;
  const priority = ['sheet','combo','punish','vs','analytics','live','stats','players'];
  const rest = ['login','home','tools','community-polls','tournaments','update',
    'glossary','stage','gallery','privacy','price'];
  const rank = new Map([...priority,...rest].map((key,i)=>[key,i]));
  let expanded = false, toggle;
  function sync() {
    const nav = document.querySelector('body > nav.pagenav');
    if (!nav) return;
    const buttons = Array.from(nav.children);
    if (!buttons.every(b=>b.matches('button[data-go]'))) return;
    const keys = buttons.map(b=>b.dataset.go);
    if (!priority.every(k=>keys.includes(k)) || new Set(keys).size!==keys.length) return;
    const sorted = buttons.slice().sort((a,b)=>(rank.get(a.dataset.go)??rank.size)-(rank.get(b.dataset.go)??rank.size));
    if (buttons.some((b,i)=>b!==sorted[i])) {
      const active = document.activeElement;
      let cursor = nav.firstElementChild;
      for (const b of sorted) {
        if (b===cursor) cursor=cursor.nextElementSibling;
        else nav.insertBefore(b,cursor);
      }
      if (nav.contains(active) && document.activeElement!==active) active.focus({preventScroll:true});
    }
    if (!toggle) {
      toggle=document.createElement('button');
      toggle.type='button';
      toggle.id='ptMNavMore01';
      toggle.className='pt-m-nav-more01';
      if (!nav.id) nav.id='ptMNavEight01';
      toggle.setAttribute('aria-controls',nav.id);
      toggle.addEventListener('click',()=>{expanded=!expanded;sync();});
      nav.after(toggle);
    }
    const extra = sorted.filter(b=>!priority.includes(b.dataset.go));
    const active = document.activeElement;
    if (!expanded && extra.includes(active)) toggle.focus({preventScroll:true});
    nav.setAttribute('data-pt-nav-eight','1');
    for (const b of sorted) {
      b.toggleAttribute('data-pt-nav-folded',!expanded&&!priority.includes(b.dataset.go));
    }
    toggle.setAttribute('aria-expanded',String(expanded));
    toggle.textContent=expanded?'その他の機能を閉じる':'その他の機能を表示（'+extra.length+'）';
  }
  // The original nav02 registers its insertion callbacks first; re-sort after both lifecycle events.
  sync();
  if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',sync,{once:true});
  window.addEventListener('pageshow',sync);
})();
