(function(){if(window.TCLK)return;/* AF_RELEASE20: device clock, no external synchronization (same policy as Analytics). */const TZ=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||undefined;}catch(e){return undefined;}})();const WD=["日","月","火","水","木","金","土"],WDE=["SUN","MON","TUE","WED","THU","FRI","SAT"];const now=()=>Date.now();async function sync(){paintState();paint();}let fmt=null,fmtEn=null;function formatters(){if(fmt||fmt===false)return;const mk=(loc,o)=>{try{return new Intl.DateTimeFormat(loc,Object.assign({timeZone:TZ},o));}catch(e){try{return new Intl.DateTimeFormat(loc,o);}catch(e2){return false;}}};fmt=mk("ja-JP",{year:"numeric",month:"numeric",day:"numeric",weekday:"short",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});fmtEn=mk("en-US",{weekday:"short"});}
const p2=n=>(n<10?"0":"")+n;function parts(t){t=t==null?now():t;formatters();const d=new Date(t);let o;if(fmt){const g={};fmt.formatToParts(d).forEach(x=>{g[x.type]=x.value;});const wdi=Math.max(0,WD.indexOf(String(g.weekday||"").charAt(0)));o={y: +g.year,mo: +g.month,d: +g.day,h:(+g.hour)%24,mi: +g.minute,s: +g.second,wdi};}else{o={y:d.getFullYear(),mo:d.getMonth()+1,d:d.getDate(),h:d.getHours(),mi:d.getMinutes(),s:d.getSeconds(),wdi:d.getDay()};}
o.wd=WD[o.wdi];o.wdEn=WDE[o.wdi];o.hh=p2(o.h);o.mm=p2(o.mi);o.ss=p2(o.s);return o;}
function zoneLabel(t){if(TZ==="Asia/Tokyo")return"JST";const m= -new Date(t==null?now():t).getTimezoneOffset(),a=Math.abs(m);return"UTC"+(m<0?"-":"+")+Math.floor(a/60)+(a%60?":"+p2(a%60):"");}
const CSS=`
.titleright { position: fixed; z-index: 39; top: calc(env(safe-area-inset-top, 0px) + 5px); right: calc(env(safe-area-inset-right, 0px) + var(--mn-tab, 56px) + 10px); display: block; width: auto; margin: 0 !important; pointer-events: none; }
.titleright .tclk { pointer-events: auto; }
.tclk { display: flex; flex-direction: column; align-items: flex-end; gap: 1px; line-height: 1.15; color: var(--text); font-variant-numeric: tabular-nums; font-feature-settings: "tnum"; user-select: none; -webkit-user-select: none; }
.tclk .tc-sep { animation: tclkBlink 1s steps(1, end) infinite; }
@keyframes tclkBlink { 50% { opacity: .28; } }
@media (prefers-reduced-motion: reduce) { .tclk .tc-sep { animation: none; } }
.tclk.pc { position: relative; padding: 3px 9px 3px 10px; border: 1px solid var(--line); border-left: 2px solid var(--accent); border-radius: 3px; background: color-mix(in srgb, var(--panel) 78%, transparent); }
.tclk.pc .tc-date { font-size: .625rem; color: var(--sub); letter-spacing: .03em; white-space: nowrap; }
.tclk.pc .tc-time { display: flex; align-items: baseline; gap: 0; font-family: var(--font-ui); font-size: 1.0625rem; font-weight: 700; letter-spacing: .02em; white-space: nowrap; }
.tclk.pc .tc-sep { color: var(--accent); padding: 0 1px; }
.tclk.pc .tc-s { margin-left: 4px; font-size: .75rem; color: var(--sub); }
.tclk.pc .tc-zone { margin-left: 4px; font-size: .5625rem; color: var(--sub); letter-spacing: .05em; }
.tclk .tc-dot { display: inline-block; width: 5px; height: 5px; margin-left: 5px; border-radius: 50%; background: var(--sub); opacity: .6; align-self: center; }
.tclk[data-sync="1"] .tc-dot { background: var(--ok); opacity: 1; box-shadow: 0 0 0 2px color-mix(in srgb, var(--ok) 22%, transparent); }
.tclk.sp { flex: none; align-items: flex-end; gap: 0; margin: 0 2px 0 auto; padding: 0 2px; }
.tclk.sp .tc-date { font-size: .625rem; line-height: 1.2; color: var(--sub); letter-spacing: .02em; white-space: nowrap; }
.tclk.sp .tc-time { display: flex; align-items: baseline; font-family: var(--font-ui); font-size: .9375rem; font-weight: 700; line-height: 1.15; letter-spacing: .02em; white-space: nowrap; }
.tclk.sp .tc-sep { color: var(--accent); }
.tclk.sp .tc-s { margin-left: 2px; font-size: .625rem; font-weight: 600; color: var(--sub); }
.tclk.sp .tc-dot { display: none; }
@media (max-width: 760px) {
  .titleright { top: calc(env(safe-area-inset-top, 0px) + 4px); right: calc(env(safe-area-inset-right, 0px) + var(--mn-tab, 52px) + 7px); }
  .tclk.pc { padding: 3px 8px 3px 9px; }
  .tclk.pc .tc-date { font-size: .5625rem; }
  .tclk.pc .tc-time { font-size: 1rem; }
  .tclk.pc .tc-s { margin-left: 3px; font-size: .6875rem; }
  .tclk.pc .tc-zone { margin-left: 3px; font-size: .5rem; }
  .tclk.pc .tc-dot { width: 5px; height: 5px; margin-left: 4px; }
}
@media (max-width: 520px) {
  .titleright { right: calc(env(safe-area-inset-right, 0px) + var(--mn-tab, 52px) + 5px); }
  .tclk.pc { padding: 3px 7px 3px 8px; }
  .tclk.pc .tc-date { display: none; }
  .tclk.pc .tc-time { font-size: .9375rem; }
  .tclk.pc .tc-s { font-size: .625rem; margin-left: 3px; }
  .tclk.pc .tc-zone, .tclk.pc .tc-dot { display: none; }
}
@media (max-width: 340px) { .tclk.pc .tc-s, .tclk.sp .tc-s { display: none; } }
`;let el=null,sp=false,refs=null;function mount(){if(el)return;const st=document.createElement("style");st.id="tclkCss";st.textContent=CSS;document.head.appendChild(st);const tbs=[...document.querySelectorAll(".titlebar")];const topRow=document.querySelector("header.top .top-row");const tb=tbs.length===1&&!topRow?tbs[0]:tbs.find(e=>e.getClientRects().length)||(topRow?null:tbs[0]||null);const row=tb?null:topRow;if(!tb&& !row)return;sp= !tb;el=document.createElement("div");el.id="tclk";el.className="tclk "+(sp?"sp":"pc");el.setAttribute("role","timer");el.setAttribute("aria-label","現在の日時");el.innerHTML='<span class="tc-date"></span>'+'<span class="tc-time"><span class="tc-hm"><span class="tc-h"></span><span class="tc-sep">:</span><span class="tc-m"></span></span>'+(sp?"":'<span class="tc-sep" style="padding:0 1px">:</span>')+'<span class="tc-s"></span>'+(sp?"":'<span class="tc-zone"></span><span class="tc-dot" aria-hidden="true"></span>')+'</span>';if(tb){const th=tb.querySelector(".themebox");const w=document.createElement("div");w.className="titleright";tb.insertBefore(w,th||null);w.appendChild(el);if(th)w.appendChild(th);}else{const menu=row.querySelector("#menuBtn");row.insertBefore(el,menu||null);}
refs={date:el.querySelector(".tc-date"),h:el.querySelector(".tc-h"),m:el.querySelector(".tc-m"),s:el.querySelector(".tc-s"),zone:el.querySelector(".tc-zone")};paintState();}
function paintState(){if(!el)return;el.dataset.sync="0";el.title="端末時計（外部時刻同期なし）";el.setAttribute("aria-label","現在の日時（端末時計・外部時刻同期なし）");}let last="";function paint(){const o=parts();if(el&&refs){const key=o.y+"/"+o.mo+"/"+o.d;if(key!==last){last=key;refs.date.textContent=sp?o.mo+"/"+o.d+"（"+o.wd+"）":o.y+"年"+o.mo+"月"+o.d+"日 "+o.wd+"曜日";if(refs.zone)refs.zone.textContent=zoneLabel();}
refs.h.textContent=o.hh;refs.m.textContent=o.mm;refs.s.textContent=(sp?":":"")+o.ss;}
try{document.dispatchEvent(new CustomEvent("tclk",{detail:o}));}catch(e){}}
let timer=null;function stop(){if(timer!==null){clearTimeout(timer);timer=null;}}
function loop(){stop();if(document.hidden)return;paint();timer=setTimeout(loop,1000-(now()%1000)+8);}
window.TCLK={now,parts,sync,zone:zoneLabel,state:()=>({ok:false,off:0,at:0,tz:TZ||""})};
const start=()=>{mount();loop();};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();document.addEventListener("visibilitychange",loop);window.addEventListener("pagehide",stop);window.addEventListener("pageshow",loop);})();
