"use strict";
function normalize(s){return String(s||"").normalize("NFKC").toLowerCase().replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s_\-・]/g,"");}
function matchCard(query,id,label){return normalize(label+" "+id).includes(normalize(query));}
(function initCompact(){
  if(document.documentElement.dataset.ptVariant!=="m"||document.documentElement.dataset.ptStandalone!=="analytics")return;
  const $=id=>document.getElementById(id),strip=$("char-strip"),tools=$("mc-tools");
  if(!strip||!tools)return;
  const key="pt-m-analytics-compact-v1";
  let stored={};try{stored=JSON.parse(localStorage.getItem(key)||"{}")||{};}catch(_){}
  const clean=v=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==="string"&&x.length<=100))].slice(0,44):[];
  let recent=clean(stored.recent).slice(0,8),favorites=clean(stored.favorites),filter="all",selected="",lastSelected="";
  const save=()=>{try{localStorage.setItem(key,JSON.stringify({recent,favorites,folded:$("mc-picker").hidden}));}catch(_){}};
  const cards=()=>Array.from(strip.querySelectorAll(":scope > button[data-character]"));
  const label=b=>b?.querySelector(".character-label")?.textContent?.trim()||b?.dataset.character||"";
  let fitRaf=0,lastStripWidth=-1;
  function fitNames(){
    for(const b of cards()){
      if(b.hidden)continue;
      const el=b.querySelector(".character-label");
      if(!el||!el.clientWidth)continue;
      el.style.setProperty("--mc-name-size","10px");
      let lo=3,hi=10;
      if(el.scrollWidth>el.clientWidth){
        for(let i=0;i<10;i++){const mid=(lo+hi)/2;el.style.setProperty("--mc-name-size",mid+"px");if(el.scrollWidth<=el.clientWidth)lo=mid;else hi=mid;}
        el.style.setProperty("--mc-name-size",Math.floor(lo*20)/20+"px");
      }
    }
  }
  function fitSoon(){cancelAnimationFrame(fitRaf);fitRaf=requestAnimationFrame(fitNames);}
  if(typeof ResizeObserver==="function"){new ResizeObserver(()=>{const w=strip.clientWidth;if(w!==lastStripWidth){lastStripWidth=w;fitSoon();}}).observe(strip);}
  window.addEventListener("resize",fitSoon);
  if(document.fonts?.ready)document.fonts.ready.then(fitSoon);
  function refresh(){
    const list=cards(),chosen=list.find(b=>b.getAttribute("aria-pressed")==="true");
    selected=chosen?.dataset.character||"";
    if(selected&&selected!==lastSelected){recent=[selected,...recent.filter(x=>x!==selected)].slice(0,8);save();}
    lastSelected=selected;
    $("mc-selected").textContent="選択中："+(chosen?label(chosen):"なし");
    const fav=$("mc-favorite"),on=favorites.includes(selected);fav.disabled=!selected;fav.setAttribute("aria-pressed",String(!!selected&&on));fav.textContent=on?"★ 登録済み":"☆ お気に入り";
    let count=0;const q=$("mc-search").value;
    for(const b of list){const id=b.dataset.character;const eligible=filter==="all"||(filter==="available"&&!b.querySelector(".rn-miss"))||(filter==="recent"&&recent.includes(id))||(filter==="favorites"&&favorites.includes(id));b.hidden=!(eligible&&matchCard(q,id,label(b)));if(!b.hidden)count++;}
    $("mc-count").textContent=count+" / "+list.length+" キャラクター";
    $("mc-empty").hidden=count!==0||list.length===0;fitSoon();
  }
  function fold(value){$("mc-picker").hidden=value;$("mc-fold").setAttribute("aria-expanded",String(!value));$("mc-fold").textContent=value?"一覧を開く":"閉じる";save();if(!value)fitSoon();}
  $("mc-fold").addEventListener("click",()=>fold(!$("mc-picker").hidden));
  $("mc-search").addEventListener("input",refresh);
  $("mc-clear").addEventListener("click",()=>{$("mc-search").value="";filter="all";for(const b of tools.querySelectorAll("[data-mc-filter]"))b.setAttribute("aria-pressed",String(b.dataset.mcFilter===filter));refresh();});
  for(const b of tools.querySelectorAll("[data-mc-filter]"))b.addEventListener("click",()=>{filter=b.dataset.mcFilter;for(const x of tools.querySelectorAll("[data-mc-filter]"))x.setAttribute("aria-pressed",String(x===b));refresh();});
  $("mc-favorite").addEventListener("click",()=>{if(!selected)return;favorites=favorites.includes(selected)?favorites.filter(x=>x!==selected):[selected,...favorites].slice(0,44);save();refresh();});
  // The original analytics handlers own character selection, details and all statistics.
  new MutationObserver(refresh).observe(strip,{childList:true,subtree:true,attributes:true,attributeFilter:["aria-pressed"]});
  tools.hidden=false;$("mc-fold").hidden=false;$("mc-selected-bar").hidden=false;fold(stored.folded===true);refresh();
  const context=document.querySelector("#period-card>.pt-period-context"),conditions=$("conditions");
  if(context&&conditions){
    const details=document.createElement("details");details.id="mc-conditions";const summary=document.createElement("summary");
    const sync=()=>{const patch=$("filter-patch")?.value||conditions.querySelector(".cond strong")?.textContent||"";summary.textContent="詳細条件・段位"+(patch?"｜"+patch:"");};
    details.append(summary);context.insertBefore(details,conditions);details.append(conditions);
    new MutationObserver(sync).observe(conditions,{childList:true,subtree:true,characterData:true});conditions.addEventListener("change",sync);sync();
  }
  const panel=$("global-panel"),period=$("period-card");
  if(panel&&period){
    const jumps=document.createElement("nav");jumps.id="mc-jumps";jumps.setAttribute("aria-label","統計内ジャンプ");
    for(const [id,title] of [["card-select","キャラ選択"],["card-usage","ランキング"],["card-rank","段位"],["card-matchup","相性"]]){
      const b=document.createElement("button");b.type="button";b.textContent=title;b.addEventListener("click",()=>$(id)?.scrollIntoView({block:"start",behavior:"auto"}));jumps.append(b);
    }
    period.after(jumps);
  }
})();
