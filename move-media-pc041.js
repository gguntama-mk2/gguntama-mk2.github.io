(function(){"use strict";if(window.PTMoveMedia)return;if(/[?&]ptpreview=1(&|$)/.test(location.search))return;var ASSET_RE= /^\/api\/v1\/move-media\/asset\/([a-z0-9][a-z0-9-]{0,47})\/(\d{1,7})\/(thumb\.jpg|poster\.jpg|video\.mp4)\?v=(\d{1,13})$/;var CHAR_RE= /^[a-z0-9][a-z0-9-]{0,47}$/;var manifest=null,loading=null,loadedAt=0,retryAt=null,lastChar=window.__ptMvChar||"";function apiBase(){var b=typeof window.PROJECT_T_AUTH_API_BASE==="string"?window.PROJECT_T_AUTH_API_BASE.trim():"";if(!b){try{b=localStorage.getItem("project-t-auth-api-base")||"";}catch(e){b="";}}
if(!b&&(location.hostname==="localhost"||location.hostname==="127.0.0.1"))b="http://localhost:8000";b=b.replace(/\/$/,"");if(b==="https://api.project-t-god.com"|| /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(b))return b;return"";}
function nameKey(v){return String(v||"").normalize("NFKC").replace(/\s+/g,"").toLocaleLowerCase("ja");}
function assetUrl(base,path,char,k,kind){var m=typeof path==="string"?ASSET_RE.exec(path):null;if(!m||m[1]!==char||m[2]!==String(k)||m[3]!==kind)return null;return base+path;}
function mediaFor(char,k,moveName){var base=apiBase();if(!base|| !manifest|| !CHAR_RE.test(String(char)))return null;var row=manifest[char]&&manifest[char][String(k)];if(!row||typeof row.move_name!=="string"||nameKey(row.move_name)!==nameKey(moveName))return null;var thumb=assetUrl(base,row.thumbnail,char,k,"thumb.jpg"),large=assetUrl(base,row.lightbox,char,k,"poster.jpg"),video=assetUrl(base,row.video,char,k,"video.mp4");if(!thumb|| !video)return null;var fps=typeof row.fps==="number"&&isFinite(row.fps)&&row.fps>=1&&row.fps<=120?row.fps:30;return{thumb:thumb,large:large,video:video,fps:fps};}
function hasAny(char){return!!(manifest&&manifest[char]&&Object.keys(manifest[char]).length);}
function retryDue(){return retryAt!==null&&Date.now()>=retryAt;}
function load(){if(loading)return loading;if(retryAt!==null&&!retryDue())return Promise.resolve(manifest);if(retryAt===null&&manifest&&Date.now()-loadedAt<300000)return Promise.resolve(manifest);var base=apiBase();if(!base)return Promise.resolve(null);loading=Promise.resolve().then(function(){return fetch(base+"/api/v1/move-media",{credentials:"omit",headers:{Accept:"application/json"}});}).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json();}).then(function(j){if(!j||j.schema!==1||!j.characters||typeof j.characters!=="object"||Array.isArray(j.characters))throw new Error("Invalid media manifest");manifest=j.characters;loadedAt=Date.now();retryAt=null;return manifest;}).catch(function(){if(!manifest)manifest={};retryAt=Date.now()+300000;return manifest;}).then(function(m){loading=null;return m;});return loading;}
function ensureStyle(){if(document.getElementById("pt-mv-style"))return;var st=document.createElement("link");st.id="pt-mv-style";st.rel="stylesheet";st.href="pt-move-media-security14.css?v=1";document.head.appendChild(st);}
function el(tag,cls,text){var x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;}
function noImage(){var s=el("span","pt-no-image","NO IMAGE");s.setAttribute("aria-label","動画は未登録です");return s;}
function thumbButton(char,k,name,m){var b=el("button","pt-thumb");b.type="button";b.setAttribute("aria-label",name+" の動画を見る");var img=document.createElement("img");img.loading="lazy";img.src=m.thumb;img.alt="";img.width=160;img.height=90;img.decoding="async";img.draggable=false;img.addEventListener("contextmenu",function(e){e.preventDefault();});img.addEventListener("error",function(){var p=b.parentNode;if(p){var placeholder=noImage();if(typeof p.replaceChildren==="function")p.replaceChildren(placeholder);else{while(p.firstChild)p.removeChild(p.firstChild);p.appendChild(placeholder);}}},{once:true});b.append(img,el("span","pt-play","▶ 再生"));b.addEventListener("click",function(e){e.preventDefault();e.stopPropagation();openBox(name,m,b);});return b;}
var GUARD=".pt-thumb, .pt-lb, td.pt-mv, .pt-mvs";function guarded(e){var t=e.target;return!!(t&&t.closest&&t.closest(GUARD));}
["contextmenu","dragstart","copy","cut","selectstart"].forEach(function(ev){document.addEventListener(ev,function(e){if(guarded(e))e.preventDefault();},true);});document.addEventListener("keydown",function(e){if(box&&(e.ctrlKey||e.metaKey)&& /^[spcu]$/i.test(e.key))e.preventDefault();},true);var box=null,prevFocus=null;function closeBox(){if(!box)return;var v=box.querySelector("video");if(v){try{v.pause();v.removeAttribute("src");v.load();}catch(e){}}
box.remove();box=null;document.removeEventListener("keydown",onKey,true);if(prevFocus&&prevFocus.isConnected)prevFocus.focus();prevFocus=null;}
function onKey(e){if(!box)return;if(e.key==="Escape"){e.preventDefault();e.stopPropagation();closeBox();return;}
if(e.key==="Tab"){var f=Array.prototype.filter.call(box.querySelectorAll("button, video[controls]"),function(x){return!x.disabled;});if(!f.length)return;var i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus();}
else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus();}}}
function openBox(name,m,trigger){closeBox();ensureStyle();prevFocus=trigger;var shell=el("div","pt-lb"),panel=el("section","pt-lb-panel");panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");panel.setAttribute("aria-label",name);var bar=el("div","pt-lb-bar"),title=el("strong","",name),close=el("button","pt-lb-btn pt-close-x","閉じる");close.type="button";close.addEventListener("click",closeBox);bar.append(title,close);var video=document.createElement("video");video.src=m.video;if(m.large)video.poster=m.large;video.controls=true;video.playsInline=true;video.loop=true;video.preload="metadata";video.defaultMuted=false;video.muted=false;video.volume=0.5;video.setAttribute("aria-label",name);video.setAttribute("controlsList","nodownload noremoteplayback");video.disablePictureInPicture=true;video.disableRemotePlayback=true;video.draggable=false;var err=el("p","pt-lb-err");err.setAttribute("role","alert");err.hidden=true;video.addEventListener("error",function(){err.textContent="動画を読み込めませんでした。時間をおいて、もう一度お試しください。";err.hidden=false;});var step=1/m.fps,ctl=el("div","pt-lb-ctl");function btn(label,fn){var b=el("button","pt-lb-btn",label);b.type="button";if(label==="再生 / 一時停止")b.dataset.ptAction="playpause";b.addEventListener("click",fn);return b;}
ctl.append(btn("−1コマ",function(){video.pause();video.currentTime=Math.max(0,video.currentTime-step);}),btn("再生 / 一時停止",function(){if(video.paused){var p=video.play();if(p&&p.catch)p.catch(function(){});}else video.pause();}),btn("+1コマ",function(){video.pause();video.currentTime=Math.min(isFinite(video.duration)?video.duration:1e6,video.currentTime+step);}));panel.append(bar,video,err,ctl);shell.appendChild(panel);shell.addEventListener("click",function(e){if(e.target===shell)closeBox();});document.body.appendChild(shell);box=shell;document.addEventListener("keydown",onKey,true);close.focus();var p=video.play();if(p&&p.catch)p.catch(function(){});}
function clearPc(){document.querySelectorAll("th.pt-mv, td.pt-mv, col.c-mv").forEach(function(n){n.remove();});var t=document.querySelector("#body");t=t&&t.closest("table");if(t)t.classList.remove("pt-has-mv");}
// Light_Load01: defer media work while the sheet is hidden.
var mediaRoot=document.documentElement,mediaDeferred=false;
function deferMedia(){var p=mediaRoot.getAttribute("data-page");if(p&&p!=="sheet"){mediaDeferred=true;return true;}return false;}
var pendingMediaRefresh={pc:false,sp:false};
function queueMediaRefresh(view){
 if(pendingMediaRefresh[view])return;
 pendingMediaRefresh[view]=true;
 Promise.resolve().then(load).then(function(){
  pendingMediaRefresh[view]=false;
  if(!manifest)return;
  if(view==="pc")pcSheet(lastChar);else spRescan(lastChar);
 },function(){pendingMediaRefresh[view]=false;});
}
// On desktop, allocate the column once, even if its metadata is in flight.
// Calls from the sheet builder own a detached fragment. Later refreshes use
// the live table and only replace the contents of an existing movie cell.
function pcSheet(char,batch){
 lastChar=window.__ptMvChar=char;
 if(deferMedia())return;
 mediaDeferred=false;
 var body=document.getElementById("body"),head=document.getElementById("headRow");
 if(!body||!head)return;
 if(!apiBase()){clearPc();return;}
 ensureStyle();
 if(!manifest||retryDue())queueMediaRefresh("pc");
 var table=body.closest("table"),cg=table&&table.querySelector("colgroup");
 var changed=false;
 if(cg&&!cg.firstElementChild?.classList.contains("c-mv")){
  cg.insertBefore(el("col","c-mv"),cg.firstChild);changed=true;
 }
 if(!head.firstElementChild?.classList.contains("pt-mv")){
  var th=el("th","pt-mv","MOVIE");th.scope="col";head.insertBefore(th,head.firstChild);changed=true;
 }
 if(table)table.classList.add("pt-has-mv");
 var rows=(batch||body).children;
 for(var i=0;i<rows.length;i++){
  var tr=rows[i],key=tr.dataset.k;
  if(key==null)continue;
  var td=tr.firstElementChild;
  if(!td||!td.classList.contains("pt-mv")){
   td=el("td","pt-mv");tr.insertBefore(td,tr.firstChild);changed=true;
  }
  if(!manifest)continue;
  var nt=tr.querySelector(".nt"),name=nt?nt.textContent:"";
  var m=mediaFor(char,key,name);
  if(!m&&td.firstElementChild?.classList.contains("pt-no-image"))continue;
  var child=m?thumbButton(char,key,name,m):noImage();
  if(td.firstChild)td.textContent="";
  td.appendChild(child);
 }
 if(changed&&typeof window.scheduleFit==="function")window.scheduleFit();
}
function spCard(card,char){lastChar=window.__ptMvChar=char;if(deferMedia())return;if(!card||card.querySelector(".pt-mvs")|| !apiBase())return;if(!manifest){queueMediaRefresh("sp");return;}if(retryDue())queueMediaRefresh("sp");
var nt=card.querySelector(".nt, .ptM22-name"),name=nt?nt.textContent:"",m=mediaFor(char,card.dataset.i,name);if(!m)return;ensureStyle();var wrap=el("div","pt-mvs");wrap.appendChild(thumbButton(char,card.dataset.i,name,m));var head=card.querySelector(".head"),anchor=head;while(anchor&&anchor.parentNode!==card)anchor=anchor.parentNode;if(anchor)card.insertBefore(wrap,anchor.nextSibling);else card.appendChild(wrap);}
function spRescan(char){if(deferMedia())return;mediaDeferred=false;document.querySelectorAll("#list .card[data-i], #ptM22-pane .ptM22-card[data-i], #t02Sheet .move-card[data-i]").forEach(function(c){spCard(c,char);});}
new MutationObserver(function(){if(!mediaDeferred||deferMedia()||!lastChar)return;mediaDeferred=false;if(document.getElementById("headRow"))pcSheet(lastChar);else spRescan(lastChar);}).observe(mediaRoot,{attributes:true,attributeFilter:["data-page"]});
window.PTMoveMedia=Object.freeze({pcBatch:pcSheet,pcSheet:pcSheet,spCard:spCard,close:closeBox,_mediaFor:mediaFor});if(window.__ptMvChar){if(document.getElementById("headRow"))pcSheet(window.__ptMvChar);else spRescan(window.__ptMvChar);}})();
