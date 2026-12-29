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

/* LEGION historical data: read-only, lazy, pinned public document. */
(()=>{'use strict';
  const root=document.getElementById('region-box'), tab=document.getElementById('legion-switch');
  if(!root || !tab || document.getElementById('lg-history-embedded')) return;
  const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==null)n.textContent=text;if(parent)parent.append(n);return n;};
  const box=el('section',null,null,'chart-card rn-card');box.id='lg-history-embedded';
  const header=el('header',null,box);el('h2','LEGION 履歴統計',header);
  const body=el('div',null,box,'card-content');
  el('p','2026年12月13〜22日（17日欠損・27日対象外）の履歴参照。地域名（参考）は複数の公開ソースで一致した大分類です。メーカー公式対応表ではなく、国籍・居住地を示しません。未確認コードは番号のみ表示します。現在の地域・国別統計とは別のデータです。',body);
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
  const regionLabel=code=>'地域コード '+code+(Object.hasOwn(regionNames,code)?'（参考：'+regionNames[code]+'）':'');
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
      scope.disabled=false;scope.value='0';status.textContent='4,761,276試合（収録全体）・直接観測・地域コード別・履歴参照用';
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
