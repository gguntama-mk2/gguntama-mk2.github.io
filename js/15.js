(function(){"use strict";var TIMEOUT_MS=6000,MAX_CHARS=20000000,MAX_MOVES=800;var q=location.search||"";var PREVIEW= /[?&]ptpreview=1(&|$)/.test(q),NOFETCH=PREVIEW|| /[?&]ptbase=1(&|$)/.test(q);var st=window.PTOVR={status:"idle",applied:[],reason:""};var str=function(v,n){return typeof v==="string"&&v.length<=n?v:null;};function cleanMove(m){if(!m||typeof m!=="object"|| !Number.isInteger(m.k)||m.k<0)return null;var name=str(m.name,200);if(!name)return null;var o={k:m.k,name:name},v;if((v=str(m.y,400))!==null&&m.y!==undefined)o.y=v;if(m.a&&typeof m.a==="object"&& !Array.isArray(m.a)){var a={};Object.keys(m.a).forEach(function(c){var s=str(m.a[c],1000);if(s!==null&& /^[a-z][A-Za-z0-9_]{0,23}$/.test(c))a[c]=s;});o.a=a;}
if(Array.isArray(m.off))o.off=m.off.filter(function(c){return typeof c==="string"&& /^[a-z][A-Za-z0-9_]{0,23}$/.test(c);}).slice(0,40);if((v=str(m.t,200))!==null&&m.t!==undefined)o.t=v;if((v=str(m.tg,600))!==null&&m.tg!==undefined)o.tg=v;if((v=str(m.ss,120))!==null&&m.ss!==undefined)o.ss=v;return o;}
function cleanMoves(list){if(!Array.isArray(list)||list.length>MAX_MOVES)return null;var out=[],seen={};for(var i=0;i<list.length;i++){var m=cleanMove(list[i]);if(!m||seen[m.k])return null;seen[m.k]=1;out.push(m);}
return out;}
function setMoves(c,moves){c.moves=moves;c.ks=new Set();moves.forEach(function(raw,idx){c.ks.add(typeof moveId==="function"?moveId(raw,idx):raw.k);});}
function rerender(){try{if(typeof renderChars==="function")renderChars();if(typeof renderTable==="function")renderTable();else if(typeof buildMoves==="function"){buildMoves();renderTop();renderList();}}catch(e){console.error("[PTOVR] 描き直しに失敗しました",e);}}
function apply(payload){var chars=payload&&payload.characters;if(!chars||typeof chars!=="object"||typeof CHARACTERS==="undefined"){st.status="bad-shape";return;}
var applied=[],deferred=[];CHARACTERS.forEach(function(c){if(!Object.prototype.hasOwnProperty.call(chars,c.id))return;var o=chars[c.id],moves=o&&cleanMoves(o.moves);if(!moves){console.warn("[PTOVR] 形が正しくないので、"+c.id+" は元のデータのままにします");return;}
if(typeof PTMV!=="undefined"&&PTMV.isLazy&&PTMV.isLazy(c.id)){setMoves(c,moves);deferred.push(c.id);return;}
if(JSON.stringify(moves)===JSON.stringify(c.moves))return;setMoves(c,moves);applied.push(c.id);});st.deferred=deferred;st.applied=applied;st.status="ok";if(applied.length||deferred.length)rerender();}
function whenReady(fn){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",fn);else fn();}
if(PREVIEW){window.addEventListener("message",function(ev){if(ev.source!==window.parent||ev.origin!==location.origin)return;var d=ev.data;if(!d||d.type!=="pt-preview"||typeof d.char!=="string")return;var c=(window.CHARACTERS||CHARACTERS).find(function(x){return x.id===d.char;}),moves=cleanMoves(d.moves);if(!c|| !moves)return;setMoves(c,moves);if(typeof selectChar==="function")selectChar(c.id);else{current=c.id;if(typeof hidePop==="function")hidePop();}
rerender();st.status="preview";st.applied=[c.id];});return;}
if(NOFETCH){st.status="disabled";return;}
/*G3*/function counts(){var base=window.PROJECT_T_AUTH_API_BASE||"";var ctl=window.AbortController?new AbortController():null;var tm=setTimeout(function(){if(ctl)ctl.abort();},TIMEOUT_MS);try{fetch(base+"/api/v1/checksheet/counts",{credentials:"omit",signal:ctl?ctl.signal:undefined,headers:{Accept:"application/json"}}).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.text();}).then(function(t){clearTimeout(tm);if(t.length>200000)throw new Error("too large");var d=JSON.parse(t),ch=d&&d.characters;if(!ch||typeof ch!=="object")throw new Error("bad shape");whenReady(function(){if(started||typeof CHARACTERS==="undefined"||typeof PTMV==="undefined")return;var any=false;var u=d&&d.updated_at;if(typeof u==="string"&&/^\d{4}-\d{2}-\d{2}/.test(u)){var dd=new Date(u);if(!isNaN(dd.getTime())){var jj=new Date(dd.getTime()+32400000),yy=jj.getUTCFullYear();if(yy>=2024&&yy<=2100){var lab=yy+"年"+(jj.getUTCMonth()+1)+"月";document.querySelectorAll("p.ver").forEach(function(pv){var t0=pv.textContent,t1=t0.replace(/(技データ取得：)[^\s]+/,"$1"+lab);if(t1!==t0){pv.textContent=t1;any=true;}});}}}CHARACTERS.forEach(function(c){var n=Object.prototype.hasOwnProperty.call(ch,c.id)?ch[c.id]:null;if(Number.isInteger(n)&&n>=0&&n<=MAX_MOVES&&c.n!==n){var live=n;try{Object.defineProperty(c,"n",{configurable:true,enumerable:true,get:function(){return live;},set:function(v){}});}catch(e){c.n=n;}any=true;}});if(any&&window.HO&&typeof window.HO.show==="function")window.HO.show();});}).catch(function(){clearTimeout(tm);});}catch(e){clearTimeout(tm);}}/* Egress49: request the selected sheet character only. Keep the original
   complete snapshot on routes/actions which consume all characters. */
var started=false, fullReady=false, fullJob=null, fullTried=false, epoch=0;
var loaded=new Set(), appliedPart=new Set(), inflight=new Map(), failed=new Set();
var progressIndex=null,progressJob=null;
var de=document.documentElement, countsStarted=false, mo=null;
var nonMovePages=new Set(["home","login","players","tournaments","glossary","stage","vs","download","guide","privacy","price"]);
function validId(id){return typeof id==="string"&&/^[a-z0-9_-]{1,64}$/.test(id)&&typeof CHARACTERS!=="undefined"&&CHARACTERS.some(function(c){return c.id===id;});}
function sheetPage(){var p=de.getAttribute("data-page");return p===null||p==="sheet";}
function fetchRows(id,ctl,progress){
 var base=window.PROJECT_T_AUTH_API_BASE||"",tm;
 var query=progress?"?view=progress":id===null?"":"?char_id="+encodeURIComponent(id);
 var timeout=new Promise(function(_,reject){tm=setTimeout(function(){if(ctl)ctl.abort();reject(new Error("timeout"));},TIMEOUT_MS*(id===null?4:2));});
 var job=Promise.resolve().then(function(){return fetch(base+"/api/v1/checksheet/overrides"+query,{credentials:"omit",signal:ctl?ctl.signal:undefined,headers:{Accept:"application/json"}});}).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.text();}).then(function(t){if(t.length>(id===null?MAX_CHARS:1000000))throw new Error("too large");return JSON.parse(t);});
 return Promise.race([job,timeout]).finally(function(){clearTimeout(tm);});
}
function validateRows(payload,id){
 var ch=payload&&payload.characters;
 if(!payload||payload.schema!==1||!ch||typeof ch!=="object"||Array.isArray(ch))throw new Error("bad shape");
 var keys=Object.keys(ch);
 if(id!==null&&keys.some(function(k){return k!==id;}))throw new Error("unexpected character");
 keys.forEach(function(k){if(!ch[k]||!cleanMoves(ch[k].moves))throw new Error("bad moves");});
 return ch;
}
function readyApply(payload,expected,knownId){
 return new Promise(function(resolve,reject){whenReady(function(){try{
  if(expected!==epoch){resolve(false);return;}
  var ch=validateRows(payload,knownId);
  // A partial override removed since its read cannot safely be reverted by
  // guessing static data. Fail closed and ask for a fresh page before import.
  if(knownId===null&&Array.from(appliedPart).some(function(k){return !Object.prototype.hasOwnProperty.call(ch,k);}))throw new Error("公開版が更新されました。画面を再読み込みしてください。");
  if(knownId===null)fullReady=true;else{loaded.add(knownId);if(Object.prototype.hasOwnProperty.call(ch,knownId))appliedPart.add(knownId);}
  if(knownId!==null&&typeof current!=="undefined"&&knownId!==current){
   if(Object.prototype.hasOwnProperty.call(ch,knownId)){
    var target=CHARACTERS.find(function(c){return c.id===knownId;});
    var moves=cleanMoves(ch[knownId].moves);
    if(target&&(typeof PTMV!=="undefined"&&PTMV.isLazy&&PTMV.isLazy(knownId)||JSON.stringify(target.moves)!==JSON.stringify(moves)))setMoves(target,moves);
    if(typeof rvBadge==="function")rvBadge(knownId);
   }
   st.status="ok";
  }else apply(payload);
  resolve(true);
 }catch(e){if(knownId===null)fullReady=false;else loaded.delete(knownId);reject(e);}});});
}
/* 通信が遅い・途切れたときに、だまって元のデータのままにしない：2回までやり直し、だめなら画面で知らせる（pt-fresh01.js が missing を見る） */
var tries=Object.create(null),fullTries=0;
st.missing=function(){return !fullReady&&(st.status==="failed"||(typeof current!=="undefined"&&failed.has(current)));};
function recordFailure(e){st.status="failed";st.reason=String(e&&e.message||e);}
function requestFull(){
 if(fullReady)return Promise.resolve(true);
 if(fullJob)return fullJob;
 started=true;fullTried=true;st.status="loading";
 var gen=++epoch;inflight.forEach(function(x){if(x.ctl)x.ctl.abort();});inflight.clear();
 var ctl=window.AbortController?new AbortController():null;
 fullJob=fetchRows(null,ctl).then(function(d){return readyApply(d,gen,null);}).catch(function(e){recordFailure(e);throw e;}).finally(function(){fullJob=null;});
 return fullJob;
}
function requestProgress(){
 if(fullReady)return Promise.resolve(true);
 if(fullJob)return fullJob;
 if(progressIndex)return Promise.resolve(true);
 if(progressJob)return progressJob;
 var gen=epoch,ctl=window.AbortController?new AbortController():null;
 progressJob=fetchRows(null,ctl,true).then(function(d){
  if(gen!==epoch)return fullJob||Promise.resolve(fullReady);
  // Old server ignores the new query; reuse its full result rather than download twice.
  if(d&&d.view===undefined){
   var g=++epoch;inflight.forEach(function(x){if(x.ctl)x.ctl.abort();});inflight.clear();
   started=true;fullTried=true;
   return readyApply(d,g,null);
  }
  var ch=d&&d.characters, out=Object.create(null);
  if(!d||d.schema!==1||d.view!=="progress"||!ch||typeof ch!=="object"||Array.isArray(ch))throw new Error("bad progress shape");
  if(!Array.isArray(d.off)||!d.off.length||d.off.length>MAX_MOVES*100)throw new Error("bad progress catalog");
  var catalog=d.off.map(function(row){
   if(!Array.isArray(row))throw new Error("bad progress off");
   return row.filter(function(c){return typeof c==="string"&&/^[a-z][A-Za-z0-9_]{0,23}$/.test(c);}).slice(0,40);
  });
  Object.keys(ch).forEach(function(k){
   if(!/^[a-z0-9_-]{1,64}$/.test(k)||!Array.isArray(ch[k])||ch[k].length>MAX_MOVES)throw new Error("bad progress character");
   if(!validId(k))return; // A newer server may already publish an unknown character.
   var seen=new Set();
   out[k]=ch[k].map(function(m){
    if(!Array.isArray(m)||m.length!==2||!Number.isInteger(m[0])||m[0]<0||seen.has(m[0])||!Number.isInteger(m[1])||m[1]<0||m[1]>=catalog.length)throw new Error("bad progress id");
    seen.add(m[0]);
    return {k:m[0],off:catalog[m[1]]};
   });
  });
  if(Array.from(appliedPart).some(function(k){return !Object.prototype.hasOwnProperty.call(out,k);}))throw new Error("公開版が更新されました。画面を再読み込みしてください。");
  progressIndex=out;return true;
 }).finally(function(){progressJob=null;});
 return progressJob;
}
st.progressFor=function(id){return !fullReady&&!loaded.has(id)&&progressIndex&&Object.prototype.hasOwnProperty.call(progressIndex,id)?progressIndex[id]:null;};
function requestChar(id){
 if(!validId(id)||fullReady||fullJob||loaded.has(id)||failed.has(id)||inflight.has(id))return;
 started=true;st.status="loading";
 var gen=epoch,ctl=window.AbortController?new AbortController():null,slot={ctl:ctl};
 inflight.set(id,slot);
 fetchRows(id,ctl).then(function(d){return readyApply(d,gen,id);}).catch(function(e){if(gen!==epoch)return;tries[id]=(tries[id]||0)+1;if(tries[id]<=2){st.status="retry";setTimeout(route,tries[id]*4000);}else{failed.add(id);recordFailure(e);}}).finally(function(){if(inflight.get(id)===slot)inflight.delete(id);});
}
function route(){
 if(fullReady||fullJob)return;
 var p=de.getAttribute("data-page");
 if(nonMovePages.has(p)){
  if(!started)st.status="waiting";
  if(p==="home"&&!countsStarted&&!started){countsStarted=true;counts();}
  return;
 }
 if(!sheetPage()||typeof current==="undefined"||!validId(current)){
  if(!fullTried)requestFull().catch(function(){if(++fullTries<=2){st.status="retry";setTimeout(function(){if(!fullReady&&!fullJob){fullTried=false;route();}},fullTries*4000);}});
  return;
 }
 requestChar(current);
}
st.onChar=route;
function guardAction(id,kind){
 var el=document.getElementById(id);
 if(!el||typeof el.onclick!=="function")return;
 var original=el.onclick;
 el.onclick=function(ev){
  if(fullReady)return original.call(this,ev);
  var self=this,pg=de.getAttribute("data-page"),input=kind==="import"?document.getElementById("ioText"):null;
  var value=input?input.value:null;
  el.disabled=true;el.setAttribute("aria-busy","true");
  (kind==="selector"?requestProgress():requestFull()).then(function(ok){
   if(!ok||!el.isConnected||de.getAttribute("data-page")!==pg)return;
   if(kind==="import"){
    var dlg=document.getElementById("ioDlg"),panel=document.getElementById("ioSheet");
    if(!input||input.value!==value||(dlg&&!dlg.open&&!dlg.hasAttribute("open"))||(panel&&panel.getAttribute("aria-hidden")==="true"))return;
   }
   original.call(self,ev);
  }).catch(function(e){
   var msg="公開技表を確認できませんでした。再試行してください。"+(e&&e.message?"（"+e.message+"）":"");
   var status=document.getElementById("ioMsg");
   if(kind==="import"){if(status)status.textContent=msg;}
   else if(el.isConnected&&de.getAttribute("data-page")===pg){
    // Existing static/offline selector remains usable. Do not silently
    // present unconfirmed aggregate progress as the current published data.
    if(typeof window.alert==="function")window.alert(msg+" 元の技データで一覧を開きます。進捗は暫定表示です。");
    original.call(self,ev);
   }
  }).finally(function(){el.disabled=false;el.removeAttribute("aria-busy");});
 };
}
guardAction("ioImport","import");
guardAction("charBtn","selector");
if(!window.MutationObserver){requestFull().catch(function(){});}
else{mo=new MutationObserver(route);mo.observe(de,{attributes:true,attributeFilter:["data-page"]});route();}
})();
