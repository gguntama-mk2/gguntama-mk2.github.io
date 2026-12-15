/* PROJECT T Community Poll: official Analytics navigation/clock only; no API. */
(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const mobile=document.documentElement.dataset.ptVariant==='m';
  const setText=(id,value)=>{$(id).textContent=String(value);};
  const menu=$('a-menu-dialog'),menuTrigger=$('a-menu');
  function closeMenu(){if(menu.open)menu.close();}
  function openMenu(){if(menu.open||document.querySelector('dialog[open]'))return;menu.showModal();menuTrigger.setAttribute('aria-expanded','true');menuTrigger.setAttribute('aria-label','メニューを閉じる');(menu.querySelector('[aria-current="page"]')||$('a-menu-close')).focus({preventScroll:true});}
  menuTrigger.addEventListener('click',()=>{if(menu.open)closeMenu();else openMenu();});
  $('a-menu-close').addEventListener('click',closeMenu);
  const menuTheme=$('a-menu-theme'),menuThemes=new Set(['gold','navy','heat','steel','jade','dojo']),menuThemeKey='tekken-checksheet-theme';
  function restoreMenuTheme(){let v='gold';try{v=localStorage.getItem(menuThemeKey)||v;}catch(_){}if(!menuThemes.has(v))v='gold';menu.dataset.menuTheme=v;menuTheme.value=v;}
  restoreMenuTheme();window.addEventListener('pageshow',restoreMenuTheme);
  menuTheme.addEventListener('change',()=>{const v=menuTheme.value;if(!menuThemes.has(v))return;menu.dataset.menuTheme=v;try{localStorage.setItem(menuThemeKey,v);}catch(_){}});
  const currentLive=location.pathname.split('/').pop()==='live-m.html';
  if(currentLive){
    const nav=$('a-nav');
    nav?.addEventListener('click',e=>{
      if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      const link=e.target.closest('a[href="live-m.html"][aria-current="page"]');
      if(link&&nav.contains(link))e.preventDefault();
    });
  }
  menu.addEventListener('click',e=>{const b=e.target.closest('button[data-menu-href]');if(b){const target=b.dataset.menuHref;closeMenu();if(!(currentLive&&target==='live-m.html'))location.assign(target);return;}if(e.target===menu)closeMenu();});
  menu.addEventListener('close',()=>{menuTrigger.setAttribute('aria-expanded','false');menuTrigger.setAttribute('aria-label','メニューを開く');menuTrigger.focus({preventScroll:true});});
  window.addEventListener('popstate',closeMenu);window.addEventListener('pagehide',closeMenu);
  $('a-up').addEventListener('click',()=>window.scrollTo({top:0,behavior:'auto'}));
  const clockFmt=new Intl.DateTimeFormat('ja-JP',{year:'numeric',month:'numeric',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  function clockParts(now){const g=Object.fromEntries(clockFmt.formatToParts(now).map(p=>[p.type,p.value]));const offset=-now.getTimezoneOffset(),abs=Math.abs(offset);const zone=clockFmt.resolvedOptions().timeZone==='Asia/Tokyo'?'JST':'UTC'+(offset<0?'-':'+')+Math.floor(abs/60)+(abs%60?':'+String(abs%60).padStart(2,'0'):'');return {date:mobile?`${g.month}/${g.day}（${g.weekday}）`:`${g.year}年${g.month}月${g.day}日 ${g.weekday}曜日`,time:`${g.hour}:${g.minute}:${g.second}`,zone};}
  function clock(){const c=clockParts(new Date()),[h,m,s]=c.time.split(':');setText('a-clock-date',c.date);setText('a-clock-h',h);setText('a-clock-m',m);setText('a-clock-s',(mobile?':':'')+s);if(!mobile)setText('a-clock-zone',c.zone);$('tclk').title='端末時計（外部時刻同期なし）';}
  let clockTimer;
  function clockLoop(){clearTimeout(clockTimer);if(document.hidden)return;clock();clockTimer=setTimeout(clockLoop,1000-Date.now()%1000+8);}
  clockLoop();document.addEventListener('visibilitychange',clockLoop);window.addEventListener('pageshow',clockLoop);window.addEventListener('pagehide',()=>clearTimeout(clockTimer));
})();
