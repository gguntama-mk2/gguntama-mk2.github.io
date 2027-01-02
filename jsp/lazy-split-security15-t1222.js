(function(){"use strict";const JS="jsp",SH=1,f=n=>JS+"/"+String(n-SH).padStart(2,"0")+".js";const COMM=[f(31)+"?egress=51","pt-player-results-model42.js?v=1","js/community-core-results42.js?v=tournament-ui-integrate01&nocountry=01&nodraft=01&playershare=20261212&linkretry=20261212&ptui=ui03-20261209-r1&model=42&scrollkeep=01","pt-calendar-model40.js?v=2-datevalidation","pt-calendar-runtime40.js?v=startgg-calendar-fix02&ptui=ui03-20261209-r1&model=40&scrollkeep=01"],INFO="js/info-",INF=n=>INFO+n+"-a03.js",IC=INF("common"),UPD=[JS+"/upd.js?patch=30306"],VER=[JS+"/ver.js?patch=30306"];const CB_RUNTIME="pt-combo-runtime-security15.js?starter=07&ptui=ui03-20261209-r1&split=39&skin=mobile&v=2&racap=01&hdcap=02&dmglen=01&comboicons=01&starterfocus=01&compactcards=03&rect=06&mvname=02&cbfix=01&pubview=01&mvfocus=01&patch=30306&grouporderpub=01&holdcmd=01&justcmd=01",PN_RUNTIME="pt-punish-runtime39.js?v=net-crouch01-20261221&ptui=ui03-20261209-r1&split=39&skin=mobile&compactcards=05&rectopp=03&mvfocus=01",CB_ASSETS=["pt-combo-data39.js?v=1",CB_RUNTIME],PN_ASSETS=[JS+"/punish-style39.js?v=compact06",PN_RUNTIME];const MAP={sheet:["move-media-security14.js?v=1&egress=52"],login:["pt-login-runtime-security13.js?v=1&tekkenblock=1&tekkenocr=2&ytscope=1"],home:["js/home-t1222.js?v=light-optimize01&ptnav=home04&homeorder=01"],combo:VER.concat(CB_ASSETS),punish:VER.concat(CB_ASSETS,PN_ASSETS),vs:[f(26)+"?v=historycoverage-20261212&mplayer=01"],update:UPD,players:COMM,tournaments:COMM,glossary:[f(17)+"?compactcards=02"],stage:[f(19)+"?compactcards=02"],gallery:[f(23)],download:[IC,INF("download")],guide:[IC,INF("guide")],privacy:[INF("privacy")],price:[IC,INF("price")]};const MOD={login:"LG",home:"HO",combo:"CB",punish:"PN",vs:"VS",glossary:"GL",stage:"SG",gallery:"GA",download:"DL",guide:"GD",privacy:"PR",price:"PC"};const PREVIEW= /[?&]ptpreview=1(&|$)/.test(location.search);const UI03_CHANGED=new Set([f(16),f(17),f(18),f(19),f(23),f(25),f(33),IC,INF("guide"),JS+"/upd.js","js/community-core-light01.js?scrollkeep=01"]);function ui03Src(src){return UI03_CHANGED.has(src.split("?")[0])?src+(src.includes("?")?"&":"?")+"ptui=ui03-20261209-r1":src;}const loaded={},settled=new Set();function load(src){return loaded[src]||(loaded[src]=new Promise((ok,ng)=>{const s=document.createElement("script");s.src=ui03Src(src);s.onload=()=>{s.onload=s.onerror=null;settled.add(src);ok();};s.onerror=()=>{s.onload=s.onerror=null;if(s.parentNode)s.parentNode.removeChild(s);delete loaded[src];ng(new Error("load "+src));};document.body.appendChild(s);}));}
const communityCss=Array.from(document.querySelectorAll("link[data-pt-community-css]")),styleLoads=new Map();
function loadStyle(link){
 if(styleLoads.has(link))return styleLoads.get(link);
 const job=new Promise((resolve,reject)=>{
  link.onload=()=>{link.onload=link.onerror=null;resolve();};
  link.onerror=()=>{link.onload=link.onerror=null;link.removeAttribute("href");reject(new Error("load "+link.dataset.ptCommunityCss));};
  link.href=link.dataset.ptCommunityCss;
 }).catch(e=>{styleLoads.delete(link);throw e;});
 styleLoads.set(link,job);return job;
}
async function preparePage(r){
 if(!communityCss.length||(r!=="players"&&r!=="tournaments"))return;
 // Keep the original cascade position and do not execute the community modules before styles arrive.
 await Promise.all(communityCss.map(loadStyle));
 await load("pt-date-controls01.js?v=4");
}
let seq=0,notice=null,noticePage=null;
function clearNotice(){if(notice)notice.remove();notice=null;noticePage=null;}
function showFailure(r){
 const view=document.getElementById("view"+r.charAt(0).toUpperCase()+r.slice(1));if(!view)return;
 if(!notice){notice=document.createElement("div");notice.dataset.ptLazyNotice="1";const p=document.createElement("p");p.setAttribute("role","status");const b=document.createElement("button");b.type="button";b.textContent="再読み込み";b.addEventListener("click",()=>{if(noticePage!==r||window.pageNow()!==r||b.disabled)return;b.disabled=true;p.textContent="再読み込み中…";go();});notice.append(p,b);view.prepend(notice);noticePage=r;}
 notice.firstElementChild.textContent="一部機能を読み込めませんでした。再読み込みしてください。";notice.lastElementChild.disabled=false;
}
async function go(){const r=window.pageNow?window.pageNow():"home",my= ++seq;let fresh=noticePage===r;if(noticePage!==r)clearNotice();let list=MAP[r]||[];if(PREVIEW&&!list.includes(CB_RUNTIME))list=list.concat(CB_ASSETS);try{if(communityCss.length&&(r==="players"||r==="tournaments")){await preparePage(r);if(!PREVIEW&&(my!==seq||window.pageNow()!==r))return;}for(const f of list){if(!settled.has(f))fresh=true;await load(f);if(!PREVIEW&&(my!==seq||window.pageNow()!==r))return;}}catch(e){if(!PREVIEW&&my===seq&&window.pageNow()===r)showFailure(r);return;}
if(my!==seq||window.pageNow()!==r)return;clearNotice();if(!fresh)return;const m=MOD[r];if(m&&window[m]&&typeof window[m].show==="function")window[m].show();}
window.PT_LAZY_PRELOAD=async function(r){await preparePage(r);for(const f of (MAP[r]||[])){await load(f);}};new MutationObserver(go).observe(document.documentElement,{attributes:true,attributeFilter:["data-page"]});go();})();
