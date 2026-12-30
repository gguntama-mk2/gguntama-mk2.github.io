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
  link.id='lg-dashboard-style';link.rel='stylesheet';link.href='legion-dashboard.css?v=6fb84eb34ce7';
  let settled=false;
  function finish(ok){if(settled)return;settled=true;clearTimeout(deadline);
    if(ok){startDashboard();}else{link.remove();startFallback();}
  }
  link.addEventListener('load',()=>finish(true),{once:true});
  link.addEventListener('error',()=>finish(false),{once:true});
  const deadline=setTimeout(()=>finish(false),8000);
  document.head.append(link);
  function startDashboard(){
    // The regional document stays byte-pinned. Only the world tab needs the second aggregate.
    const catalog={"hash":"d80a6144a4a9576f43e67e0b2fb747653e3ff86a68842b468842b8ec8c8169d5","file":"legion-world-d80a6144a4a9.json","days":748,"from":"2024-12-02","to":"2026-12-27","matches":466397005,"versions":[["30306","2026-12-17","2026-12-27",11],["30302","2026-11-20","2026-12-17",28],["30301","2026-11-12","2026-11-20",9],["30202","2026-09-10","2026-11-12",64],["30201","2026-08-20","2026-09-10",22],["30101","2026-05-28","2026-08-20",85],["30002","2026-04-16","2026-05-28",43],["30001","2026-03-26","2026-04-16",22],["30000","2026-03-17","2026-03-26",10],["20901","2026-02-17","2026-03-17",29],["20900","2026-02-10","2026-02-17",8],["20801","2025-12-16","2026-02-10",57],["20800","2025-12-02","2025-12-16",15],["20602","2025-10-29","2025-12-02",35],["20601","2025-10-14","2025-10-29",16],["20500","2025-09-02","2025-10-14",43],["20400","2025-08-05","2025-09-02",29],["20302","2025-07-22","2025-08-05",15],["20301","2025-07-08","2025-07-22",15],["20200","2025-06-03","2025-07-08",36],["20100","2025-05-13","2025-06-03",22],["20003","2025-04-22","2025-05-13",22],["20002","2025-04-17","2025-04-22",6],["20001","2025-04-03","2025-04-17",15],["11300","2025-03-12","2025-03-31",20],["11201","2025-02-19","2025-03-10",19],["11100","2025-01-16","2025-02-17",33],["11001","2024-12-18","2025-01-14",27],["10901","2024-12-02","2024-12-16",15]]};
    const regions=['アジア','中東','オセアニア','南北アメリカ','欧州','アフリカ','地域6','地域7'];
    const modes=[['rank','ランキング'],['match','キャラ相性'],['area','地域比較'],['trend','版別推移']];
    const fmt=n=>n.toLocaleString('ja-JP'),pct=n=>n.toFixed(2)+'%',wr=c=>100*c.w/c.n;
    const share=(s,c)=>100*c.n/s.n;
    const delta=n=>(Math.abs(n)<.005?'±0.00':(n>0?'+':'−')+Math.abs(n).toFixed(2))+' pt';
    const tone=n=>Math.abs(n)<.005?'':n>0?' up':' down';
    const date=d=>d.slice(5).replace('-','/'),span=s=>date(s.days[0])+'〜'+(s.days[0].slice(0,4)===s.days.at(-1).slice(0,4)?'':s.days.at(-1).slice(0,4)+'年 ')+date(s.days.at(-1));
    const normalize=s=>String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s_.・ー-]/g,'');
    const name=id=>root.legionUI?.characterLabel(id)||id;
    const matches=(id,q)=>!q||normalize(name(id)+' '+id+(id==='ROGER JR.'?'ロジャージュニア':'')).includes(normalize(q));
    const E=(tag,p,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;if(p)p.append(n);return n};
    function label(n,txt){n.setAttribute('aria-label',txt);return n}
    function pressed(n,on){n.setAttribute('aria-pressed',String(on))}
    function btn(p,txt,func,cls='lgd-button'){const b=E('button',p,cls,txt);b.type='button';b.addEventListener('click',func);return b}
    function option(p,v,txt){const o=E('option',p,'',txt);o.value=v;return o}
    function select(p,title,vals,v,fn){
      const input=label(E('select',p,'lgd-select'),title);
      vals.forEach(([key,text])=>option(input,key,text));input.value=v;
      input.addEventListener('change',()=>fn(input.value));return input;
    }
    function field(p,title){const f=E('label',p,'lgd-field');E('span',f,'lgd-muted',title);return f}
    const icons={rank:'M4 20V11H8V20Z M10 20V4H14V20Z M16 20V8H20V20Z',match:'M3 3L8 4L20 16L16 20L4 8Z M14 18L18 14 M18 18L21 21 M16 8L20 4 M20 4L20 8 M8 16L4 20 M4 15L9 20',area:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12 M3 12H21 M12 3C6 8 6 16 12 21C18 16 18 8 12 3',trend:'M3 18L10 11L14 15L21 6 M15 6H21V12',find:'M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10 M15 15L21 21',star:'M12 2L15.1 8.2L22 9.2L17 14.1L18.2 21L12 17.7L5.8 21L7 14.1L2 9.2L8.9 8.2Z'};
    function icon(p,k){
      const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
      s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');path.setAttribute('d',icons[k]);s.append(path);p.prepend(s);
    }
    function eye(p,id){
      const file=window.PT_STAT_EYES?.[id];if(!/^a\/[a-f0-9]{12}\.webp$/.test(file||''))return;
      const im=E('img',p,'lgd-eye');im.alt='';im.width=86;im.height=26;im.loading='lazy';im.decoding='async';
      im.addEventListener('error',()=>im.hidden=true,{once:true});im.src=file;
    }
    function identity(p,id,fn){
      const wrap=fn?btn(p,'',fn,'lgd-identity'):E('span',p,'lgd-identity');
      eye(wrap,id);E('span',wrap,'lgd-name',name(id));return wrap;
    }
    function meter(p,n,max=100,win=false){
      const cell=E('div',p,'lgd-meter'+(win?' lgd-win'+tone(n-50):''));
      const track=E('span',cell,'lgd-track');track.setAttribute('aria-hidden','true');
      const bar=E('span',track,'lgd-bar');
      const len=win?Math.min(50,Math.abs(n-50)*2.5):Math.min(100,n/Math.max(max,.0001)*100);
      bar.style.width=len+'%';bar.style.left=(win?(n<50?50-len:50):0)+'%';
      E('strong',cell,'',pct(n));
    }
    const original=[...root.children],box=label(E('section',null,'lgd-dashboard'),'LEGION 履歴統計');
    box.id='lg-history-embedded';root.prepend(box);
    const head=E('div',box,'lgd-title'),brand=E('div',head,'lgd-brand');
    E('h2',brand,'','LEGION');E('span',brand,'lgd-muted','履歴統計');
    const total=E('div',head,'lgd-total'),what=E('span',total,'lgd-muted','地域別収録試合'),how=E('strong',total,'','—');
    const filters=E('div',box,'lgd-filters');
    const version=select(field(filters,'ゲームバージョン'),'ゲームバージョン',[],'',v=>{
      patch=v;
      if(!regional(v,lastArea)){if(region>=0)autoWorld=true;region=-1}
      else if(autoWorld){region=lastArea;autoWorld=false}
      scopeChange();
    });version.disabled=true;
    const rf=E('div',filters,'lgd-field');E('span',rf,'lgd-muted','地域');
    const choices=label(E('div',rf,'lgd-regions'),'地域');choices.setAttribute('role','group');
    const regionButtons=['世界全体',...regions].map((text,j)=>{
      const b=btn(choices,text,()=>{region=j-1;autoWorld=false;if(region>=0)lastArea=region;scopeChange()},'lgd-region');b.disabled=true;return b;
    });
    const worldNote=E('div',choices,'lgd-worldnote');worldNote.hidden=true;
    E('span',worldNote,'','この版は世界全体のみ');
    btn(worldNote,'地域別の版へ',()=>{region=lastArea;autoWorld=false;patch=lastRegional;scopeChange()},'lgd-textlink');
    const context=E('div',box,'lgd-context');context.setAttribute('aria-live','polite');context.hidden=true;
    const status=E('p',box,'lgd-state','履歴統計を読み込みます。');status.setAttribute('role','status');
    const retry=btn(box,'再試行',()=>source?scopeChange():load());retry.hidden=true;
    const tabs=label(E('nav',box,'lgd-tabs'),'統計の表示');tabs.hidden=true;
    const views=new Map();
    modes.forEach(([k,t])=>{const b=btn(tabs,t,()=>switchMode(k),'lgd-tab');icon(b,k);views.set(k,b)});
    const view=E('div',box,'lgd-view');view.hidden=true;
    const footer=E('div',box,'lgd-footer'),details=E('details',footer);
    E('summary',details,'','集計の見方');
    E('p',details,'','地域別は2026年12月13日〜22日の9日分（17日欠損、27日対象外）。地域名は参考分類で、居住地・国籍を示しません。地域6・7は地名との対応を確認できないため番号で区別します。');
    E('p',details,'','世界全体は'+catalog.from+'〜'+catalog.to+'の公開済み'+fmt(catalog.days)+'日分。地域別とは収録日や収録範囲が異なります。旧版では実装済みのキャラ数も異なります。未掲載の組み合わせは0勝として扱いません。');
    E('p',details,'','使用率は公開された使用回数を参加側の総数で割った値です。勝率は掲載分の勝数を掲載分の使用回数で割った値です。1試合は2人分。相性も選んだ側から見た記録で、同キャラ戦を含みます。バーは最多使用率と勝率50%が基準です。');
    E('p',details,'','星を押すとお気に入りに登録できます。保存先はこのブラウザです。');
    const legacy=E('details',root);legacy.id='lg-history-legacy';legacy.hidden=true;
    E('summary',legacy,'','その他の集計条件');original.forEach(n=>legacy.append(n));
    const legacyToggle=btn(details,'その他の集計条件',()=>{legacy.hidden=!legacy.hidden;legacy.open=!legacy.hidden;legacyToggle.setAttribute('aria-expanded',String(!legacy.hidden))});
    legacyToggle.setAttribute('aria-controls',legacy.id);legacyToggle.setAttribute('aria-expanded','false');
    legacy.addEventListener('toggle',()=>{if(!legacy.open){legacy.hidden=true;legacyToggle.setAttribute('aria-expanded','false')}});
    E('a',footer,'lgd-textlink','独立履歴ページ').href='legion-history.html';

    let source,world,fetching,patch,lastRegional,region=0,lastArea=0,autoWorld=false,chosen,active='rank',state='idle',ticket=0;
    const all=[],stars=new Set(),filter={rank:{q:'',sort:'usage',only:false},match:{q:'',sort:'win',only:false}};
    const starKey='pt-legion-stars-v2';
    try{
      const stored=JSON.parse(localStorage.getItem(starKey)||'[]');
      if(Array.isArray(stored))for(const id of stored.slice(0,64))if(typeof id==='string'&&id.length<=40)stars.add(id);
    }catch{}
    const regional=(v,i)=>all.find(x=>x.v===v&&x.i===i);
    const current=()=>region===-1?world?.find(x=>x.v===patch):regional(patch,region);
    const same=()=>region<0?world:all.filter(x=>x.i===region);
    const areaName=()=>region<0?'世界全体':regions[region];
    const byId=(s,id)=>s?.chars.find(c=>c.id===id);
    function ranked(a,key){
      return [...a].sort((a,b)=>(key==='name'?name(a.id).localeCompare(name(b.id),'ja'):key==='win'?wr(b)-wr(a):key==='loss'?wr(a)-wr(b):b.n-a.n)||a.id.localeCompare(b.id,'en'));
    }
    function currentHero(s){if(!byId(s,chosen))chosen=ranked(s.chars,'usage')[0].id;return byId(s,chosen)}
    // Before contracting content, keep the currently visible bottom edge in the document.
    // The minimum shrinks while scrolling back. It never reserves the full previous table.
    function floor(){
      if(view.hidden||root.hidden)return;
      const top=view.getBoundingClientRect().top;
      view.style.minHeight=Math.max(0,Math.ceil(innerHeight-top))+'px';
    }
    let tick=0;
    function release(){
      if(tick||root.hidden||!view.style.minHeight)return;
      tick=requestAnimationFrame(()=>{tick=0;if(root.hidden)return;
        const need=Math.max(0,Math.ceil(innerHeight-view.getBoundingClientRect().top));
        if(need<parseFloat(view.style.minHeight))view.style.minHeight=need+'px';
      });
    }
    window.addEventListener('scroll',release,{passive:true});window.addEventListener('resize',release,{passive:true});
    function switchMode(next){
      if(next===active)return;
      floor();active=next;draw();
    }
    function visit(id,mode){
      chosen=id;filter.match.q='';filter.match.only=false;
      active=mode;draw();
      // An explicit row drill-down can start below the fold. Tab clicks never call this.
      if(tabs.getBoundingClientRect().bottom<65)tabs.scrollIntoView({block:'start',behavior:'instant'});
    }
    function panel(parent,title,tag,cls=''){
      const card=E('section',parent,'lgd-card '+cls),top=E('div',card,'lgd-head');
      E('h3',top,'',title);const count=E('span',top,'lgd-muted',tag);return {card,count,top};
    }
    function table(parent,cols,cls){
      const t=E('table',parent,'lgd-table '+cls),head=E('tr',E('thead',t));
      cols.forEach(([t,c])=>{const h=E('th',head,c,t);h.scope='col'});
      return E('tbody',t);
    }
    function pick(p,s,fn){
      const wrap=E('div',p,'lgd-pick');eye(wrap,chosen);
      select(wrap,'使用キャラ',ranked(s.chars,'name').map(c=>[c.id,name(c.id)]),chosen,v=>{chosen=v;filter.match.q='';fn();view.querySelector('.lgd-pick select')?.focus({preventScroll:true})});
    }
    function topList(p,text,list,kind){
      const {card}=panel(p,text,kind==='match'?'勝率':'','lgd-quick');
      list.forEach((c,i)=>{
        const row=E('div',card,'lgd-quickrow');E('span',row,'lgd-pos',i+1);
        if(kind==='match')identity(row,c.id);
        else label(identity(row,c.id,()=>visit(c.id,'match')),name(c.id)+'の相性を見る');
        E('strong',row,tone(wr(c)-50),pct(wr(c)));
      });
    }
    function hero(p,s){
      const me=currentHero(s),side=E('section',p,'lgd-card lgd-hero');
      E('div',side,'lgd-kicker','注目キャラ');pick(side,s,draw);
      const strip=E('div',side,'lgd-strip');
      for(const [title,text] of [['使用率',pct(share(s,me))],['勝率',pct(wr(me))],['使用回数',fmt(me.n)]]){
        const stat=E('div',strip);E('span',stat,'lgd-muted',title);E('strong',stat,'',text)
      }
      const go=E('div',side,'lgd-actions');
      if(active==='match')btn(go,'ランキングへ',()=>switchMode('rank'));
      else btn(go,'相性を見る',()=>visit(chosen,'match'));
      btn(go,region<0?'版別推移':'地域比較',()=>switchMode(region<0?'trend':'area'));
    }
    function listing(){
      const s=current(),isMatch=active==='match',f=filter[active];
      const layout=E('div',view,'lgd-layout');
      const {card,count,top}=panel(layout,isMatch?'キャラ相性':'キャラクターランキング','','lgd-main');
      const side=E('aside',layout,'lgd-side');
      if(isMatch){
        pick(top,s,draw);
        if(!s.pairs){
          E('p',card,'lgd-state','この地域・版は相性の公開条件を満たしていません。');
          const links=E('div',card,'lgd-links');
          all.filter(x=>x.pairs).forEach(x=>btn(links,regions[x.i]+'  ·  Ver. '+x.v,()=>{region=lastArea=x.i;patch=x.v;autoWorld=false;scopeChange()}));
          btn(links,'同じ版の世界全体を見る',()=>{region=-1;autoWorld=false;scopeChange()});
          hero(side,s);return;
        }
      }
      const rows=isMatch?s.pairs.filter(c=>c.own===chosen):s.chars;
      const max=Math.max(...s.chars.map(c=>share(s,c)));
      const tools=E('div',card,'lgd-tools'),search=E('div',tools,'lgd-searchwrap');icon(search,'find');
      const hint=isMatch?'対戦相手を検索':'キャラ名で検索';
      const input=label(E('input',search,'lgd-search'),hint);input.type='search';input.placeholder=hint;input.value=f.q;
      input.addEventListener('input',()=>{f.q=input.value;show()});
      const opts=isMatch?[['win','勝率が高い順'],['loss','勝率が低い順'],['count','対戦数順'],['name','名前順']]:[['usage','使用率順'],['win','勝率順'],['loss','勝率が低い順'],['name','名前順']];
      select(tools,isMatch?'相性表並べ替え':'ランキング並べ替え',opts,f.sort,k=>{f.sort=k;show()});
      const fav=label(btn(tools,'',()=>{f.only=!f.only;show()},'lgd-fav'),'お気に入りのみ');icon(fav,'star');fav.title='お気に入りのみ';
      const list=E('div',card,'lgd-list');
      function show(){
        floor();list.replaceChildren();pressed(fav,f.only);
        const sorted=ranked(rows,f.sort),shown=sorted.filter(c=>matches(c.id,f.q)&&(!f.only||stars.has(c.id)));
        count.textContent=(shown.length===rows.length?'全':shown.length+' / ')+rows.length+'キャラ';
        if(!shown.length){
          E('p',list,'lgd-state',f.only&&!stars.size?'キャラ横の星を押すと、ここで絞り込めます。':'該当キャラがいません');
          btn(list,'絞り込みを解除',()=>{input.value=f.q='';f.only=false;show();input.focus({preventScroll:true})});return;
        }
        const body=table(list,[['#','lgd-pos'],['', 'lgd-pin'],[isMatch?'対戦相手':'キャラクター','lgd-char'],[isMatch?'対戦数':'使用回数','lgd-count'],[isMatch?'勝数':'使用率','lgd-rate'],['勝率','lgd-rate']],isMatch?'lgd-match':'lgd-rank');
        for(const c of shown){
          const tr=E('tr',body,stars.has(c.id)?'lgd-saved':'');
          const pos=sorted.indexOf(c)+1;E('td',tr,'lgd-pos',pos);
          const pin=btn(E('td',tr,'lgd-pin'),'',()=>{
            stars.has(c.id)?stars.delete(c.id):stars.add(c.id);
            try{localStorage.setItem(starKey,JSON.stringify([...stars]))}catch{}
            if(f.only){show();fav.focus({preventScroll:true})}else{pressed(pin,stars.has(c.id));tr.classList.toggle('lgd-saved',stars.has(c.id))}
          },'lgd-star');
          label(pin,name(c.id)+'のお気に入り');pressed(pin,stars.has(c.id));icon(pin,'star');
          const id=identity(E('td',tr,'lgd-char'),c.id,()=>visit(c.id,'match'));
          label(id,name(c.id)+(isMatch?'を使用キャラにする':'の相性を見る'));
          const countText=fmt(c.n);
          if(!isMatch)E('small',id.querySelector('.lgd-name'),'lgd-mobilecount',countText+'回');
          E('td',tr,'lgd-count',countText);
          const rate=E('td',tr,'lgd-rate');
          if(isMatch)rate.textContent=fmt(c.w);else meter(rate,share(s,c),max);
          meter(E('td',tr,'lgd-rate'),wr(c),100,true);
        }
      }
      show();
      if(isMatch){
        const pool=rows.filter(c=>c.id!==chosen);
        topList(side,'勝率が高い相手',ranked(pool,'win').slice(0,3),'match');
        topList(side,'勝率が低い相手',ranked(pool,'loss').slice(0,3),'match');
      }else{
        hero(side,s);topList(side,'勝率 TOP 5',ranked(s.chars,'win').slice(0,5),'rank');
      }
    }
    function comparison(trend){
      const s=current(),me=currentHero(s);
      const layout=E('div',view,'lgd-layout');
      const {card,top}=panel(layout,trend?'バージョン別の推移':'地域別のキャラ比較','','lgd-main');
      pick(top,s,draw);
      const group=trend?[...same()].sort((a,b)=>Number(b.v)-Number(a.v)):all.filter(x=>x.v===patch);
      const data=group.map(scope=>({scope,c:byId(scope,me.id)}));
      const avail=data.filter(x=>x.c);
      const max=Math.max(...avail.map(x=>share(x.scope,x.c)));
      const captions=trend?['バージョン','収録日数','使用率','勝率','前版比']:['地域','使用回数','使用率','勝率','勝率差'];
      const labels=['lgd-key','lgd-cases','lgd-rate','lgd-rate','lgd-diff'];
      const body=table(card,captions.map((h,i)=>[h,labels[i]]),'lgd-comparison');
      const key=sc=>trend?'Ver. '+sc.v:regions[sc.i];
      for(const [i,{scope:x,c}] of data.entries()){
        const tr=E('tr',body,s===x?'lgd-here':'');
        const cell=E('td',tr,'lgd-key');E('strong',cell,'',key(x));
        if(trend)E('small',cell,'lgd-muted',x.days[0].slice(0,4)+'年 · '+span(x));
        E('td',tr,'lgd-cases',trend?x.days.length+'日':c?fmt(c.n):'—');
        if(!c){E('td',tr,'lgd-muted','未収録').colSpan=3;continue}
        meter(E('td',tr,'lgd-rate'),share(x,c),max);meter(E('td',tr,'lgd-rate'),wr(c),100,true);
        const ref=trend?data[i+1]?.c:s===x?null:me;
        const d=ref?wr(c)-wr(ref):null;
        E('td',tr,'lgd-diff'+(ref?tone(d):''),ref?delta(d):trend?'—':'基準');
      }
      E('p',card,'lgd-caption',trend?'差は一つ前の掲載版との勝率差。未収録は比較から除外。':'差は'+areaName()+'との勝率差。使用回数もあわせてご覧ください。');
      const side=E('aside',layout,'lgd-side');
      const points=panel(side,name(chosen)+'の比較',trend?areaName():'Ver. '+s.v);
      for(const [title,fn] of [['使用率が最高',x=>share(x.scope,x.c)],['勝率が最高',x=>wr(x.c)]]){
        const best=avail.reduce((a,b)=>fn(a)>fn(b)?a:b);
        const stat=E('div',points.card,'lgd-record');E('span',stat,'lgd-muted',title);E('strong',stat,'',key(best.scope));E('b',stat,'',pct(fn(best)));
      }
      if(trend&&region>=0)btn(points.card,'世界全体の全'+catalog.versions.length+'版を見る',()=>{region=-1;autoWorld=false;scopeChange()});
      // The primary comparison remains compact. Below, compare the whole roster side by side.
      if(!trend){
        const versus=panel(view,'2地域の勝率を比較','','lgd-versus');
        const list=E('div',versus.card);
        let other=region===3?0:3;
        select(versus.top,'比較する地域',regions.map((x,i)=>[i,x]).filter(([k])=>region!==k),other,v=>{other=+v;show()});
        function show(){
          const selected=regional(patch,other);list.replaceChildren();
          const b=table(list,[['キャラクター','lgd-char'],[areaName(),'lgd-rate'],[regions[other],'lgd-rate'],['勝率差','lgd-diff']],'lgd-vs');
          const pairs=s.chars.map(c=>[c,byId(selected,c.id)]).filter(([,a])=>a).sort(([a,b],[c,d])=>Math.abs(wr(c)-wr(d))-Math.abs(wr(a)-wr(b)));
          for(const [a,b2] of pairs){
            const diff=wr(a)-wr(b2),r=E('tr',b);identity(E('td',r,'lgd-char'),a.id);
            meter(E('td',r,'lgd-rate'),wr(a),100,true);meter(E('td',r,'lgd-rate'),wr(b2),100,true);
            E('td',r,'lgd-diff'+tone(diff),delta(diff));
          }
          E('p',list,'lgd-caption',areaName()+' − '+regions[other]+'。勝率の差が大きい順に表示。');
        }
        show();
      }
    }
    function draw(){
      const s=current();if(!s)return;
      currentHero(s);
      views.forEach((b,k)=>pressed(b,k===active));
      view.replaceChildren();
      if(active==='rank'||active==='match')listing();else comparison(active==='trend');
    }
    function controls(){
      version.value=patch;
      const hasRegion=!!regional(patch,0);
      choices.classList.toggle('lgd-globalonly',!hasRegion);worldNote.hidden=hasRegion;
      regionButtons.forEach((b,j)=>{b.disabled=false;b.hidden=!hasRegion&&j>0;pressed(b,j-1===region)});
      views.get('area').hidden=region<0;tabs.classList.toggle('lgd-three',region<0);
      if(region<0&&active==='area')active='rank';
    }
    function showScope(){
      const s=current();if(!s)throw Error('scope');
      currentHero(s);view.hidden=false;tabs.hidden=false;context.hidden=false;
      status.hidden=true;retry.hidden=true;
      what.textContent=region<0?'世界全体 · 選択版の試合':'地域別 · 全収録試合';
      how.textContent=fmt(region<0?s.n/2:source.matches);
      context.replaceChildren();E('strong',context,'lgd-current',areaName());
      E('span',context,'',s.days[0].slice(0,4)+'年 '+span(s)+'（'+s.days.length+'日分）');
      const n=E('span',context,'','使用回数 ');E('b',n,'',fmt(s.n));
      E('span',context,'',s.chars.length+'キャラ');
      if(!s.pairs)E('span',context,'','相性は非公開');
      draw();
    }
    async function scopeChange(){
      const now=++ticket;floor();controls();retry.hidden=true;
      if(region>=0)lastRegional=patch;
      if(region<0&&!world){
        context.hidden=true;tabs.hidden=true;view.replaceChildren();
        status.hidden=false;status.textContent='世界全体の履歴を読み込み中…';
        what.textContent='世界全体';how.textContent='—';
        try{
          if(!fetching)fetching=loadWorld().finally(()=>{fetching=null});
          await fetching;
        }catch{
          if(now!==ticket)return;
          status.textContent='世界全体のデータを確認できません。再試行するか、地域別の版を選択してください。';retry.hidden=false;return;
        }
      }
      if(now===ticket)showScope();
    }
    async function read(path,max,hash,extract=s=>s){
      const url=new URL(path,location.href);if(url.origin!==location.origin)throw Error('origin');
      const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
      try{
        const r=await fetch(url,{credentials:'omit',mode:'same-origin',redirect:'error',signal:ctrl.signal});
        if(!r.ok)throw Error('http');const text=await r.text();if(text.length>max)throw Error('length');
        const raw=extract(text);
        const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),v=>v.toString(16).padStart(2,'0')).join('');
        if(sha!==hash)throw Error('pin');return JSON.parse(raw);
      }finally{clearTimeout(timer)}
    }
    async function loadWorld(){
      const d=await read(catalog.file,2400000,catalog.hash);
      if(d.schema!=='pt-legion-world/1'||d.minimum!==30||d.versions.length!==catalog.versions.length)throw Error('archive');
      const ids=d.roster;
      world=d.versions.map(({v,days,n,chars,pairs},i)=>{
        if(v!==catalog.versions[i][0]||days.length!==catalog.versions[i][3])throw Error('catalog');
        return {v,i:-1,days,n,chars:chars.filter(r=>r[1]>=30).map(([j,n,w])=>({id:ids[j],n,w})),
          pairs:pairs.filter(r=>r[2]>=30).map(([j,k,n,w])=>({own:ids[j],id:ids[k],n,w}))};
      });
    }
    async function load(){
      if(state==='loading'||state==='ready')return;
      state='loading';retry.hidden=true;status.hidden=false;status.textContent='履歴統計を読み込み中…';
      try{
        const d=await read('legion-history.html',300000,'1daa44ec4a1c308816823d5ae274d28bb8d4837396b566b8e0d6ee44f2ab6808',html=>{
          const first='<script>const PAYLOAD=',last=';\n\nconst q=',a=html.indexOf(first),b=html.indexOf(last,a+first.length);
          if(a<0||b<0||html.indexOf(first,a+first.length)>=0)throw Error('format');
          return html.slice(a+first.length,b);
        });
        if(d.schema!=='pt-legion-history-public/1'||d.publication!==true||d.minimum!==30||d.method!=='DIRECT_ONLY'||d.region_labels!=='CODE_ONLY_UNVERIFIED_GEOGRAPHY'||d.matches!==4761276||d.scopes.length!==16)throw Error('contract');
        const id=c=>d.character_names[String(c)];all.length=0;
        for(const s of d.scopes){
          const chars=s.characters.map(c=>({id:id(c.code),n:c.sides,w:c.wins}));
          if(chars.some(c=>c.n<30))throw Error('minimum');
          all.push({v:String(s.patch),i:s.region_code,days:s.days,n:chars.reduce((a,c)=>a+c.n,0),chars,
            pairs:s.matchups?.filter(m=>m.sides>=30).map(m=>({own:id(m.own),id:id(m.opponent),n:m.sides,w:m.wins}))});
        }
        source=d;version.replaceChildren();
        for(const [v,first,last,len] of catalog.versions){
          const regionalLabel=regional(v,0)?'地域別あり':first.slice(0,4)+'年 '+date(first);
          option(version,v,'Ver. '+v+'　'+regionalLabel);
        }
        patch=lastRegional=all[0].v;version.disabled=false;
        state='ready';await scopeChange();
      }catch{
        source=null;state='failed';status.hidden=false;retry.hidden=false;
        status.textContent='履歴統計を確認できません。再試行するか独立履歴ページをご利用ください。';
      }
    }
    tab.addEventListener('click',()=>{if(state==='idle')load();else if(state==='ready')view.style.minHeight=''});
    const sub=tab.querySelector('small');if(sub)sub.textContent='地域別統計';
    if(!root.hidden&&tab.getAttribute('aria-pressed')==='true')load();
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
