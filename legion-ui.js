(()=>{'use strict';
const $=id=>document.getElementById('lg-'+id);
if(!$('scope'))return;
  const elt = (tag, cls, value) => {const n=document.createElement(tag); if(cls)n.className=cls; if(value!==undefined)n.textContent=String(value); return n;};
  const unavailableImages=new Set();
  function imgFor(name, type) {
    const holder=elt('span',type==='rank'?'rank-identity':'character-identity');
    const map=type==='rank' ? window.PT_STAT_RANK_IMAGES : window.PT_STAT_EYES;
    const file=map?.[name];
    if(typeof file==='string' && /^a\/[a-f0-9]{12}\.webp$/.test(file) && !unavailableImages.has(file)){
      const i=elt('img',type==='rank'?'rank-icon':'eye-icon');i.alt='';i.loading='lazy';i.decoding='async';i.width=type==='rank'?55:62;i.height=type==='rank'?24:26;i.setAttribute('aria-hidden','true');
      i.addEventListener('error',()=>{unavailableImages.add(file);i.remove();},{once:true});i.src=file;holder.append(i);
    }
    const label=elt('span',type==='rank'?'rank-label':'character-label',type==='rank'?name:charName(name));if(type!=='rank'&&charName(name).length>=7)label.classList.add('char-long');holder.append(label);
    return holder;
  }
const jp={ALISA:'アリサ',ANNA:'アンナ','ARMOR KING':'アーマーキング',ASUKA:'飛鳥',AZUCENA:'アズセナ',BOB:'ボブ',BRYAN:'ブライアン',CLAUDIO:'クラウディオ',CLIVE:'クライヴ','DEVIL JIN':'デビル仁',DRAGUNOV:'ドラグノフ',EDDY:'エディ',FAHKUMRAM:'ファーカムラム',FENG:'フェン',HEIHACHI:'平八',HWOARANG:'ファラン','JACK-8':'ジャック8',JIN:'仁',JUN:'準',KAZUYA:'一八',KING:'キング',KUMA:'クマ',KUNIMITSU:'州光',LARS:'ラース',LAW:'ロウ',LEE:'リー',LEO:'レオ',LEROY:'リロイ',LIDIA:'リディア',LILI:'リリ',MIARY_ZO:'ミアリズ','MIARY ZO':'ミアリズ',NINA:'ニーナ',PANDA:'パンダ',PAUL:'ポール',RAVEN:'レイヴン',REINA:'麗奈','ROGER JR.':'ロジャーJr',SHAHEEN:'シャヒーン',STEVE:'スティーブ',VICTOR:'ヴィクター',XIAOYU:'シャオユウ',YOSHIMITSU:'吉光','YUJIRO HANMA':'範馬勇次郎',ZAFINA:'ザフィーナ'};
const charName=id=>jp[id]||id;
const findName=(id,q)=>String(id).toLowerCase().includes(q.toLowerCase())||charName(id).includes(q)||(id==='YUJIRO HANMA'&&'範馬勇次郎'.includes(q))||(id==='ROGER JR.'&&('ロジャーJr.'.toLowerCase().includes(q.toLowerCase())||'ロジャージュニア'.includes(q)));
function identity(id){const n=imgFor(id,'char');n.title=charName(id);return n;}

let picked='',pickedRank='',charsBuilt=false,ranksBuilt=false;
function scope(){const country=$('scope').value==='country';$('country').closest('label').hidden=!country;$('country').disabled=!country;if(!country)$('country').value='';$('scope-label').textContent=country?($('country').value==='JP'?'日本（希望条件）':'国別（未指定）'):'地域別（未指定）';$('period-label').textContent=$('period').selectedOptions[0].textContent;}
function mark(){for(const b of $('char-strip').children)b.setAttribute('aria-pressed',String(b.dataset.lgChar===picked));$('char-label').textContent=(picked?charName(picked):'全キャラクター')+'（希望条件）';}
function filter(){const q=$('char-search').value.trim();let n=0;for(const b of $('char-strip').children){b.hidden=!findName(b.dataset.lgChar,q);if(!b.hidden)n++;}$('char-empty').hidden=n!==0;}
function buildChars(){if(charsBuilt)return;charsBuilt=true;const ids=Object.keys(window.PT_STAT_EYES||{}).sort((a,b)=>a.localeCompare(b,'en'));const f=document.createDocumentFragment();for(const id of ids){const b=elt('button','rn-chip');b.type='button';b.dataset.lgChar=id;b.append(identity(id));b.addEventListener('click',()=>{picked=picked===id?'':id;mark();});f.append(b);}$('char-strip').append(f);mark();filter();}
function toggleChars(){const open=$('char-box').hidden;$('char-box').hidden=!open;$('char-open').setAttribute('aria-expanded',String(open));$('char-open').textContent=open?'閉じる':'キャラクターを選択';$('char-search').disabled=!open;if(open)buildChars();}
function markRanks(){
  for(const b of $('ranks').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.rank===pickedRank));
  $('rank-label').textContent=(pickedRank||'全段位')+'（希望条件）';
}
function buildRanks(){
  if(ranksBuilt)return;
  ranksBuilt=true;
  const fragment=document.createDocumentFragment();
  for(const name of Object.keys(window.PT_STAT_RANK_IMAGES||{})){
    const li=elt('li','rn-rk');
    const button=elt('button','rn-chip');
    button.type='button';
    button.dataset.rank=name;
    button.append(imgFor(name,'rank'));
    li.append(button,elt('strong','rk-pct','—'),elt('small','rk-cnt','—'));
    fragment.append(li);
  }
  $('ranks').append(fragment);
  markRanks();
}
$('ranks').addEventListener('click',event=>{
  const button=event.target.closest('button[data-rank]');
  if(!button)return;
  pickedRank=pickedRank===button.dataset.rank?'':button.dataset.rank;
  markRanks();
});
for(const section of ['char','rank']){
  const close=$(`${section}-close`),open=$(`${section}-open`),box=$(`${section}-box`);
  close.addEventListener('click',()=>{open.click();open.focus();});
  box.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!box.hidden){event.preventDefault();close.click();}
  });
}
$('scope').addEventListener('change',scope);$('country').addEventListener('change',scope);$('period').addEventListener('change',scope);
$('japan').addEventListener('click',()=>{$('scope').value='country';$('country').value='JP';scope();$('card-japan').scrollIntoView({block:'start',behavior:'auto'});});
$('reset').addEventListener('click',()=>{$('scope').value='region';$('country').value='';$('period').value='24h';picked='';pickedRank='';$('char-search').value='';mark();markRanks();filter();scope();});
$('char-open').addEventListener('click',toggleChars);$('char-search').addEventListener('input',filter);$('char-all').addEventListener('click',()=>{picked='';mark();});
$('rank-open').addEventListener('click',()=>{const open=$('rank-box').hidden;$('rank-box').hidden=!open;$('rank-open').setAttribute('aria-expanded',String(open));$('rank-open').textContent=open?'閉じる':'段位一覧を表示';if(open)buildRanks();});
scope();mark();
const root=document.getElementById('region-box');
Object.defineProperty(root,'legionUI',{value:Object.freeze({
  getPreferences:()=>Object.freeze({
    axis:$('scope').value,region:$('region').value,country:$('country').value,
    period:$('period').value,character:picked,rank:pickedRank
  }),
  characterLabel:charName
})});
})();

/* LEGION stylesheet: same-origin external resource; preserve existing CSP. */
(()=>{'use strict';
  const root=document.getElementById('region-box'), tab=document.getElementById('legion-switch');
  if(!root || !tab || document.getElementById('lg-history-embedded') || document.getElementById('lg-dashboard-style')) return;
  const link=document.createElement('link');
  link.id='lg-dashboard-style';link.rel='stylesheet';link.href='legion-dashboard.css?v=redesign01';
  let settled=false;
  function finish(ok){if(settled)return;settled=true;clearTimeout(deadline);
    if(ok){startDashboard();}else{link.remove();startFallback();}
  }
  link.addEventListener('load',()=>finish(true),{once:true});
  link.addEventListener('error',()=>finish(false),{once:true});
  const deadline=setTimeout(()=>finish(false),8000);
  document.head.append(link);
  function startDashboard(){
/* LEGION historical dashboard: one pinned aggregate; no collection requests. */
(()=>{'use strict';
  const root=document.getElementById('region-box'), tab=document.getElementById('legion-switch');
  if(!root || !tab || document.getElementById('lg-history-embedded')) return;
  const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==null)n.textContent=text;if(parent)parent.append(n);return n;};
  const button=(text,parent,fn,cls)=>{const b=el('button',text,parent,cls||'lgd-button');b.type='button';b.addEventListener('click',fn);return b;};
  const regionNames=Object.freeze(['アジア','中東','オセアニア','南北アメリカ','欧州','アフリカ','地域6','地域7']);
  const regionLabel=code=>regionNames[code]||'地域'+code;
  const original=[...root.children];
  const box=el('section',null,null,'lgd-dashboard');box.id='lg-history-embedded';box.setAttribute('aria-label','LEGION 履歴統計');root.prepend(box);
  const top=el('div',null,box,'lgd-title'),titles=el('div',null,top,'lgd-titlegroup');
  el('h2','LEGION',titles);el('span','履歴統計',titles,'lgd-muted');
  const total=el('div','収録試合',top,'lgd-total');el('strong','—',total);
  const filters=el('div',null,box,'lgd-filters'),versionField=el('label',null,filters,'lgd-field');el('span','ゲームバージョン',versionField);
  const version=el('select',null,versionField,'lgd-select');version.setAttribute('aria-label','ゲームバージョン');version.disabled=true;
  const regionField=el('div',null,filters,'lgd-field');el('span','地域',regionField);
  const regions=el('div',null,regionField,'lgd-regions');regions.setAttribute('role','group');regions.setAttribute('aria-label','地域');
  const context=el('div',null,box,'lgd-context');context.setAttribute('aria-live','polite');context.hidden=true;
  const status=el('p','履歴統計を読み込みます。',box,'lgd-muted');status.setAttribute('role','status');
  const retry=button('再試行',box,()=>load());retry.hidden=true;
  const tabs=el('nav',null,box,'lgd-tabs');tabs.setAttribute('aria-label','統計の表示');tabs.hidden=true;
  const view=el('div',null,box);view.hidden=true;
  const footer=el('div',null,box,'lgd-footer');
  const definition=el('details',null,footer);el('summary','データについて',definition);
  el('p','2026/12/13〜22の履歴（17日欠損、27日対象外）。地域名は公開資料に基づく大分類で、メーカー公式対応表ではありません。国籍・居住地や現在の統計を示すものではありません。キャラ使用回数は対戦参加側の観測数で、試合数とは異なります。バーは使用率の最多値・勝率50%を基準とします。',definition);
  const link=el('a','独立履歴ページ',footer);link.href='legion-history.html';
  // Existing inactive or future-data controls are retained but collapsed, never removed.
  const legacy=el('details',null,root);legacy.id='lg-history-legacy';legacy.hidden=true;el('summary','その他の集計条件',legacy);original.forEach(node=>legacy.append(node));
  // Keep legacy cards outside the new dashboard's CSS scope, preserving all existing controls.
  const legacyToggle=button('その他の集計条件',definition,()=>{legacy.hidden=!legacy.hidden;legacy.open=!legacy.hidden;legacyToggle.setAttribute('aria-expanded',String(!legacy.hidden));});
  legacyToggle.setAttribute('aria-controls',legacy.id);legacyToggle.setAttribute('aria-expanded','false');
  legacy.addEventListener('toggle',()=>{if(!legacy.open){legacy.hidden=true;legacyToggle.setAttribute('aria-expanded','false');}});
  let state='idle',source=null,patch='',region=0,active='ranking',picked=null,query='',sort='usage',page=0,oppQuery='',oppSort='win',oppPage=0;
  const PAGE=window.matchMedia('(max-width:600px)').matches?6:8,formatter=new Intl.NumberFormat('ja-JP');
  const fmt=n=>formatter.format(n),ratio=(n,d)=>d>0?100*n/d:0,pct=n=>n.toFixed(2)+'%';
  const norm=s=>String(s).normalize('NFKC').trim().toLocaleLowerCase('ja-JP');
  const date=s=>s.slice(5).replace('-','/');
  function rawName(code){return source.character_names[String(code)]||String(code);}
  function name(code){const n=rawName(code);return root.legionUI?.characterLabel(n)||n;}
  function matches(code,q){const term=norm(q);return !term||norm(name(code)).includes(term)||norm(rawName(code)).includes(term);}
  function eye(code,parent){const n=rawName(code),map=window.PT_STAT_EYES||{},src=map[n]||map[n.replaceAll('_',' ')];const img=el('img',null,parent,'lgd-eye');img.alt='';img.width=62;img.height=26;img.loading='lazy';img.decoding='async';if(typeof src==='string'&&/^a\/[a-f0-9]{12}\.webp$/.test(src)){img.src=src;img.addEventListener('error',()=>{img.hidden=true;},{once:true});}else img.hidden=true;return img;}
  function identity(code,parent,clickable=false){let wrap=parent;if(clickable){wrap=button('',parent,()=>{picked=Number(code);oppQuery='';oppPage=0;setView('matchup');},'lgd-charbutton');wrap.setAttribute('aria-label',name(code)+'の相性を見る');}const id=el('span',null,wrap,'lgd-identity');eye(code,id);el('span',name(code),id,'lgd-name');return id;}
  function metric(parent,value,max,win=false){const m=el('div',null,parent,'lgd-metric'+(win?' lgd-win'+(value>50?' lgd-positive':value<50?' lgd-negative':''):''));
    el('span',pct(value),m,'lgd-number');const track=el('span',null,m,'lgd-track');track.setAttribute('aria-hidden','true');const bar=el('span',null,track,'lgd-bar');
    if(win){const delta=Math.min(50,Math.abs(value-50)*2.5);bar.style.left=(value>=50?50:50-delta)+'%';bar.style.width=delta+'%';}
    else {bar.style.left='0';bar.style.width=Math.min(100,max>0?value/max*100:0)+'%';}return m;}
  const current=()=>source.scopes.find(s=>String(s.patch)===patch&&Number(s.region_code)===region);
  const sides=s=>s.characters.reduce((n,c)=>n+c.sides,0);
  function contextDraw(){const s=current();context.replaceChildren();el('span',regionLabel(region),context,'lgd-current');el('span',date(s.days[0])+'〜'+date(s.days.at(-1)),context,'lgd-meta');
    const count=el('span','キャラ使用回数 ',context,'lgd-meta');el('strong',fmt(sides(s)),count);
    el('span',s.characters.length+'キャラ',context,'lgd-meta');
    const available=el('span',s.matchups?'相性データあり':'相性データなし',context,'lgd-meta');if(s.matchups)available.classList.add('lgd-positive');
  }
  function selectOption(select,value,label){const o=el('option',label,select);o.value=String(value);}
  function panel(title,parent){const card=el('section',null,parent,'lgd-card');const head=el('div',null,card,'lgd-card-title');el('h3',title,head);return {card,head};}
  function table(parent,headers){const t=el('table',null,parent,'lgd-table'),tr=el('tr',null,el('thead',null,t));headers.forEach(([label,cls])=>{const th=el('th',label,tr,cls);th.scope='col';});return el('tbody',null,t);}
  function empty(parent,text){el('p',text,parent,'lgd-empty');}
  function paging(parent,totalRows,index,set){const max=Math.max(1,Math.ceil(totalRows/PAGE));const row=el('div',null,parent,'lgd-pager');
    const prev=button('‹ 前',row,()=>set(index-1));prev.disabled=index===0;
    const label=el('span',totalRows?((index*PAGE+1)+'–'+Math.min(totalRows,(index+1)*PAGE)+' / '+totalRows+'件'):'0件',row,'lgd-muted');label.setAttribute('aria-live','polite');
    const next=button('次 ›',row,()=>set(index+1));next.disabled=index>=max-1;}
  function makeSearch(parent,value,placeholder,onInput){const input=el('input',null,parent,'lgd-search');input.type='search';input.placeholder=placeholder;input.setAttribute('aria-label',placeholder);input.value=value;input.addEventListener('input',()=>onInput(input.value));return input;}
  function sorted(rows,key){const out=[...rows];return out.sort((a,b)=>{const diff=key==='win'?ratio(b.wins,b.sides)-ratio(a.wins,a.sides):key==='name'?name(a.code??a.opponent).localeCompare(name(b.code??b.opponent),'ja'):key==='count'||key==='usage'?b.sides-a.sides:key==='loss'?ratio(a.wins,a.sides)-ratio(b.wins,b.sides):0;return diff||(a.code??a.opponent)-(b.code??b.opponent);});}
  function ranking(){const s=current(),sum=sides(s),max=Math.max(...s.characters.map(c=>ratio(c.sides,sum)));const layout=el('div',null,view,'lgd-layout');
    const main=panel('キャラクターランキング',layout);el('span','全'+s.characters.length+'キャラ',main.head,'lgd-muted');
    const tools=el('div',null,main.card,'lgd-tools');
    const search=makeSearch(tools,query,'キャラ名で検索',v=>{query=v;page=0;renderList();});
    const order=el('select',null,tools,'lgd-select');order.setAttribute('aria-label','ランキング並べ替え');
    [['usage','使用率順'],['win','勝率順'],['name','名前順']].forEach(([v,l])=>selectOption(order,v,l));order.value=sort;
    order.addEventListener('change',()=>{sort=order.value;page=0;renderList();});
    const list=el('div',null,main.card);
    function renderList(){list.replaceChildren();const all=sorted(s.characters,sort),filtered=all.filter(c=>matches(c.code,query));page=Math.min(page,Math.max(0,Math.ceil(filtered.length/PAGE)-1));
      if(!filtered.length){empty(list,'該当キャラがいません');return;}
      const rows=table(list,[['#','lgd-pos'],['キャラクター','lgd-character'],['使用率','lgd-value'],['勝率','lgd-value']]);
      filtered.slice(page*PAGE,(page+1)*PAGE).forEach(c=>{const tr=el('tr',null,rows);el('td',String(all.indexOf(c)+1),tr,'lgd-pos');identity(c.code,el('td',null,tr,'lgd-character'),true);metric(el('td',null,tr),ratio(c.sides,sum),max);metric(el('td',null,tr),ratio(c.wins,c.sides),100,true);});
      paging(list,filtered.length,page,v=>{page=v;renderList();});}
    renderList();const side=panel('勝率 TOP 5',layout);el('span','50%を基準',side.head,'lgd-muted');
    sorted(s.characters,'win').slice(0,5).forEach((c,i)=>{const r=el('div',null,side.card,'lgd-quickrow');el('span',String(i+1),r,'lgd-muted');identity(c.code,r,true);metric(r,ratio(c.wins,c.sides),100,true);});
    const best=sorted(s.characters,'usage')[0];const high=el('div',null,side.card,'lgd-highlight');const h1=el('div',null,high);el('span','最多使用',h1,'lgd-muted');el('strong',pct(ratio(best.sides,sum)),h1);el('span',name(best.code),h1);
    const h2=el('div',null,high);const win=sorted(s.characters,'win')[0];el('span','最高勝率',h2,'lgd-muted');el('strong',pct(ratio(win.wins,win.sides)),h2);el('span',name(win.code),h2);
  }
  function picker(parent,s,change){const row=el('div',null,parent,'lgd-picked'),field=el('label',null,row,'lgd-field');el('span','使用キャラ',field);const select=el('select',null,field,'lgd-select');
    const chars=sorted(s.characters,'name');if(!chars.some(c=>Number(c.code)===Number(picked)))picked=Number(chars[0].code);
    chars.forEach(c=>selectOption(select,c.code,name(c.code)));select.value=String(picked);identity(picked,row);
    select.addEventListener('change',()=>{picked=Number(select.value);oppPage=0;change();});return row;}
  function matchup(){const s=current(),card=panel('キャラクター相性',view);
    if(!s.matchups){empty(card.card,'この地域・バージョンには公開できる相性データがありません。');
      const links=el('div',null,card.card,'lgd-links');source.scopes.filter(x=>x.matchups).forEach(x=>button('利用可能：'+regionLabel(x.region_code)+' / '+date(x.days[0])+'〜'+date(x.days.at(-1)),links,()=>{patch=String(x.patch);region=Number(x.region_code);oppQuery='';scopeChanged();}));return;}
    picker(card.card,s,draw);
    const layout=el('div',null,card.card,'lgd-layout'),left=el('section',null,layout,'lgd-card'),right=panel('相性の傾向',layout);
    const tools=el('div',null,left,'lgd-tools');makeSearch(tools,oppQuery,'相手キャラを検索',v=>{oppQuery=v;oppPage=0;show();});
    const order=el('select',null,tools,'lgd-select');order.setAttribute('aria-label','相性表並べ替え');[['win','有利順'],['loss','不利順'],['count','対戦数順'],['name','名前順']].forEach(([v,l])=>selectOption(order,v,l));order.value=oppSort;order.addEventListener('change',()=>{oppSort=order.value;oppPage=0;show();});
    const own=s.matchups.filter(m=>Number(m.own)===Number(picked)&&m.sides>=source.minimum);
    const list=el('div',null,left);
    function show(){list.replaceChildren();const a=sorted(own,oppSort).filter(m=>matches(m.opponent,oppQuery));oppPage=Math.min(oppPage,Math.max(0,Math.ceil(a.length/PAGE)-1));
      if(!a.length){empty(list,'該当キャラがいません');return;}
      const rows=table(list,[['対戦相手','lgd-character'],['勝率','lgd-value'],['対戦数','lgd-sides']]);a.slice(oppPage*PAGE,(oppPage+1)*PAGE).forEach(m=>{const tr=el('tr',null,rows);identity(m.opponent,el('td',null,tr,'lgd-character'));metric(el('td',null,tr),ratio(m.wins,m.sides),100,true);el('td',fmt(m.sides),tr);});paging(list,a.length,oppPage,v=>{oppPage=v;show();});}
    show();[['有利 TOP 3','win'],['不利 TOP 3','loss']].forEach(([label,key])=>{el('h3',label,right.card);sorted(own,key).slice(0,3).forEach((m,i)=>{const r=el('div',null,right.card,'lgd-quickrow');el('span',String(i+1),r,'lgd-muted');identity(m.opponent,r);metric(r,ratio(m.wins,m.sides),100,true);});});
  }
  function compare(){const s=current(),card=panel('地域別のキャラクター比較',view);picker(card.card,s,draw);
    const list=source.scopes.filter(x=>String(x.patch)===patch).map(x=>({region:x.region_code,character:x.characters.find(c=>Number(c.code)===Number(picked)),sum:sides(x)})).filter(x=>x.character);
    const max=Math.max(...list.map(x=>ratio(x.character.sides,x.sum)));
    const rows=table(card.card,[['地域','lgd-character'],['使用率','lgd-value'],['勝率','lgd-value'],['使用回数','lgd-sides']]);
    list.forEach(x=>{const tr=el('tr',null,rows);const r=el('td',regionLabel(x.region),tr,'lgd-character');if(Number(x.region)===region)r.style.fontWeight='800';metric(el('td',null,tr),ratio(x.character.sides,x.sum),max);metric(el('td',null,tr),ratio(x.character.wins,x.character.sides),100,true);el('td',fmt(x.character.sides),tr);});
  }
  const tabNames=[['ranking','ランキング'],['matchup','キャラ相性'],['compare','地域比較']];
  const tabButtons=new Map();tabNames.forEach(([key,label])=>tabButtons.set(key,button(label,tabs,()=>setView(key),'lgd-tab')));
  function draw(){if(!source)return;view.replaceChildren();tabButtons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===active)));if(active==='ranking')ranking();else if(active==='matchup')matchup();else compare();}
  function setView(next){if(next!==active){active=next;draw();}}
  const regionButtons=new Map();regionNames.forEach((label,i)=>{const b=button(label,regions,()=>{region=i;scopeChanged();},'lgd-region');b.disabled=true;regionButtons.set(i,b);});
  function scopeChanged(){if(!current())return;version.value=patch;regionButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===region)));page=0;oppPage=0;contextDraw();draw();}
  version.addEventListener('change',()=>{patch=version.value;scopeChanged();});
  async function load(){
    if(state==='loading'||state==='ready')return;
    state='loading';retry.hidden=true;version.disabled=true;regionButtons.forEach(b=>b.disabled=true);status.hidden=false;status.textContent='履歴統計を読み込み中…';
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
    try{
      const url=new URL('legion-history.html',location.href);
      if(url.origin!==location.origin)throw Error('origin');
      const response=await fetch(url,{credentials:'omit',redirect:'error',signal:controller.signal});
      if(!response.ok)throw Error('http');
      const html=await response.text();
      if(html.length>300000)throw Error('length');
      const first='<script>const PAYLOAD=',last=';\n\nconst q=';
      const start=html.indexOf(first);
      if(start<0||html.indexOf(first,start+first.length)>=0)throw Error('start');
      const stop=html.indexOf(last,start+first.length);
      if(stop<0)throw Error('end');
      const raw=html.slice(start+first.length,stop);
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),v=>v.toString(16).padStart(2,'0')).join('');
      if(hash!=='1daa44ec4a1c308816823d5ae274d28bb8d4837396b566b8e0d6ee44f2ab6808')throw Error('pin');
      const d=JSON.parse(raw);
      if(d.schema!=='pt-legion-history-public/1'||d.publication!==true||d.minimum!==30||d.method!=='DIRECT_ONLY'||d.region_labels!=='CODE_ONLY_UNVERIFIED_GEOGRAPHY'||d.matches!==4761276||d.scopes.length!==16)throw Error('contract');
      source=d;version.replaceChildren();
      const patches=[...new Set(d.scopes.map(s=>String(s.patch)))];patches.forEach(p=>{const scope=d.scopes.find(s=>String(s.patch)===p);selectOption(version,p,'Ver. '+p+'（'+date(scope.days[0])+'〜'+date(scope.days.at(-1))+'）');});
      patch=String(d.scopes[0].patch);region=Number(d.scopes[0].region_code);picked=Number(d.scopes[0].characters[0].code);
      version.disabled=false;regionButtons.forEach(b=>b.disabled=false);total.querySelector('strong').textContent=fmt(d.matches);
      status.textContent='';status.hidden=true;context.hidden=false;tabs.hidden=false;view.hidden=false;state='ready';scopeChanged();
    }catch{
      source=null;version.replaceChildren();version.disabled=true;regionButtons.forEach(b=>b.disabled=true);view.replaceChildren();view.hidden=true;context.hidden=true;tabs.hidden=true;state='failed';retry.hidden=false;
      status.hidden=false;status.textContent='履歴統計を読み込めませんでした。';
    }finally{clearTimeout(timer);}
  }
  tab.addEventListener('click',()=>{if(state==='idle')load();});
  const sub=tab.querySelector('small');if(sub)sub.textContent='地域別統計';
  if(!root.hidden&&tab.getAttribute('aria-pressed')==='true')load();
})();

  }
  function startFallback(){
/* LEGION historical data: read-only, lazy, pinned public document. */
(()=>{'use strict';
  const root=document.getElementById('region-box'), tab=document.getElementById('legion-switch');
  if(!root || !tab || document.getElementById('lg-history-embedded')) return;
  const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==null)n.textContent=text;if(parent)parent.append(n);return n;};
  const box=el('section',null,null,'chart-card rn-card');box.id='lg-history-embedded';
  const header=el('header',null,box);el('h2','LEGION 履歴統計',header);
  const body=el('div',null,box,'card-content');
  el('p','12/13〜22の履歴統計（17日欠損・27日対象外）。地域名は参考分類です。現在の統計とは別のデータです。',body);
  const toolbar=el('div',null,body,'rn-tools');
  const label=el('label','ゲーム版・地域 ',toolbar,'rn-control');
  const scope=el('select',null,label);scope.disabled=true;scope.setAttribute('aria-label','履歴のゲーム版・地域');
  const retry=el('button','再試行',toolbar);retry.type='button';retry.hidden=true;
  const status=el('p','履歴統計を読み込みます。',body);status.setAttribute('role','status');
  const output=el('div',null,body);
  const link=el('a','独立履歴ページを開く',body);link.href='legion-history.html';
  root.prepend(box);
  let state='idle', source=null;
  // Broad reference aliases only; not an official geographic definition.
  const regionNames=Object.freeze({0:'アジア',1:'中東',2:'オセアニア',3:'南北アメリカ',4:'欧州',5:'アフリカ'});
  const regionLabel=code=>Object.hasOwn(regionNames,code)?regionNames[code]:'地域'+code;
  const pct=(n,d)=>(100*n/d).toFixed(2)+'%';
  const name=code=>{const n=source.character_names[String(code)];return root.legionUI?.characterLabel(n)||n;};
  function table(parent,head,rows){
    const t=el('table',null,parent,'detail-table'),tr=el('tr',null,el('thead',null,t));
    head.forEach(x=>{const h=el('th',x,tr);h.scope='col';});
    const b=el('tbody',null,t);for(const row of rows){const tr=el('tr',null,b);row.forEach(v=>el('td',v,tr));}
  }
  function draw(){
    output.replaceChildren();
    const s=source.scopes[Number(scope.value)];if(!s)return;
    const sum=s.characters.reduce((n,c)=>n+c.sides,0);
    el('h3','キャラクター使用率・勝率',output);
    el('p','ゲーム版 '+s.patch+' / '+regionLabel(s.region_code)+' / 観測日 '+s.days.join('、')+' / 対象側数 '+sum.toLocaleString('ja-JP'),output);
    table(output,['キャラ','使用率','勝率'],s.characters.map(c=>[name(c.code),pct(c.sides,sum),pct(c.wins,c.sides)]));
    el('h3','相性表',output);
    if(s.matchups===null){el('p','最低件数不足のため非表示',output);return;}
    const l=el('label','使用キャラ ',output,'rn-control'),pick=el('select',null,l);
    pick.setAttribute('aria-label','履歴相性表の使用キャラ');
    s.characters.forEach(c=>{const o=el('option',name(c.code),pick);o.value=c.code;});
    const results=el('div',null,output);
    const render=()=>{results.replaceChildren();table(results,['キャラ','相手','勝率'],s.matchups.filter(m=>m.own===Number(pick.value)).map(m=>[name(m.own),name(m.opponent),pct(m.wins,m.sides)]));};
    pick.addEventListener('change',render);render();
  }
  async function load(){
    if(state==='loading'||state==='ready')return;
    state='loading';retry.hidden=true;scope.disabled=true;status.textContent='履歴統計を読み込み中…';
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
    try{
      const url=new URL('legion-history.html',location.href);
      if(url.origin!==location.origin)throw Error('origin');
      const response=await fetch(url,{credentials:'omit',redirect:'error',signal:controller.signal});
      if(!response.ok)throw Error('http');
      const html=await response.text();
      if(html.length>300000)throw Error('length');
      const first='<script>const PAYLOAD=',last=';\n\nconst q=';
      const start=html.indexOf(first);
      if(start<0||html.indexOf(first,start+first.length)>=0)throw Error('start');
      const stop=html.indexOf(last,start+first.length);
      if(stop<0)throw Error('end');
      const raw=html.slice(start+first.length,stop);
      // Pin exact already-approved public aggregate; never execute the source HTML.
      const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),v=>v.toString(16).padStart(2,'0')).join('');
      if(hash!=='1daa44ec4a1c308816823d5ae274d28bb8d4837396b566b8e0d6ee44f2ab6808')throw Error('pin');
      const d=JSON.parse(raw);
      if(d.schema!=='pt-legion-history-public/1'||d.publication!==true||d.minimum!==30||d.method!=='DIRECT_ONLY'||d.region_labels!=='CODE_ONLY_UNVERIFIED_GEOGRAPHY'||d.matches!==4761276||d.scopes.length!==16)throw Error('contract');
      source=d;scope.replaceChildren();
      d.scopes.forEach((s,i)=>{const o=el('option','版 '+s.patch+' / '+regionLabel(s.region_code),scope);o.value=i;});
      scope.disabled=false;scope.value='0';status.textContent='4,761,276試合（収録全体）';
      draw();state='ready';
    }catch{
      source=null;scope.replaceChildren();scope.disabled=true;output.replaceChildren();state='failed';retry.hidden=false;
      status.textContent='履歴統計を確認できませんでした。再試行するか独立履歴ページをご利用ください。';
    }finally{clearTimeout(timer);}
  }
  scope.addEventListener('change',()=>{if(state==='ready')draw();});
  retry.addEventListener('click',load);
  tab.addEventListener('click',()=>{if(state==='idle')load();});
  // Preserve existing analytics tab switching and existing future-data controls.
  const sub=tab.querySelector('small');if(sub)sub.textContent='地域別・履歴参照';
  if(!root.hidden&&tab.getAttribute('aria-pressed')==='true')load();
})();

  }
})();
