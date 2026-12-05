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
const jp={ALISA:'アリサ',ANNA:'アンナ','ARMOR KING':'アーマーキング',ASUKA:'飛鳥',AZUCENA:'アズセナ',BOB:'ボブ',BRYAN:'ブライアン',CLAUDIO:'クラウディオ',CLIVE:'クライヴ','DEVIL JIN':'デビル仁',DRAGUNOV:'ドラグノフ',EDDY:'エディ',FAHKUMRAM:'ファーカムラム',FENG:'フェン',HEIHACHI:'平八',HWOARANG:'ファラン','JACK-8':'ジャック8',JIN:'仁',JUN:'準',KAZUYA:'一八',KING:'キング',KUMA:'クマ',KUNIMITSU:'州光',LARS:'ラース',LAW:'ロウ',LEE:'リー',LEO:'レオ',LEROY:'リロイ',LIDIA:'リディア',LILI:'リリ',MIARY_ZO:'ミアリズー','MIARY ZO':'ミアリズー',NINA:'ニーナ',PANDA:'パンダ',PAUL:'ポール',RAVEN:'レイヴン',REINA:'麗奈','ROGER JR.':'ロジャーJr',SHAHEEN:'シャヒーン',STEVE:'スティーブ',VICTOR:'ヴィクター',XIAOYU:'シャオユウ',YOSHIMITSU:'吉光','YUJIRO HANMA':'範馬勇次郎',ZAFINA:'ザフィーナ'};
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
