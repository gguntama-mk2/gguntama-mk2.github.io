/* PROJECT T Analytics 01 — isolated read-only dashboard. No Wavu API calls, no persistence. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Number(n).toLocaleString('ja-JP');
  const pct = (n) => (100 * n).toFixed(2) + '%';
  const jpTime = (s) => new Date(s).toLocaleString('ja-JP', {timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}) + ' JST';
  const rankColors = ['#813b45','#4e506e','#344d69','#a27d3d','#32634c','#816447','#5a626b'];
  const keys = ['rank','usage','win','matchup'];
  const titles = {rank:'段位分布',usage:'キャラ使用率',win:'キャラ勝率',matchup:'キャラ相性'};
  // Temporary operator policy: keep verified public aggregates visible after the freshness threshold.
  const allowStalePublicAggregate = true;
  const active = {doc:null,scope:null,search:'',modalType:null,expiresTimer:null};
  const validISO = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(s) && /(Z|[+-]\d{2}:\d{2})$/.test(s) && Number.isFinite(Date.parse(s));
  const validName = s => typeof s === 'string' && s.length > 0 && s.length <= 160 && s.trim() === s;
  const elt = (tag, cls, value) => {const n=document.createElement(tag); if(cls)n.className=cls; if(value!==undefined)n.textContent=String(value); return n;};
  const setText = (id,value) => {$(id).textContent=String(value);};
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
  const allowedWavuRequests = n => Number.isInteger(n) && ((n >= 1 && n <= 6) || n === 124);
  const wavu24Period = (start, end) => Date.parse(end) - Date.parse(start) === 86400000 &&
    new Date(Date.parse(end)).toISOString().slice(11, 19) === '13:20:00';
  function validate(doc){
    if(!doc || doc.schema!=='project-t-wavu-public/1' || doc.publication!=='PUBLIC_AGGREGATE' ||
       doc.source!=='Wavu Wank (PROJECT T独自集計)' || doc.source_url!=='https://wank.wavu.wiki/api' ||
       !validISO(doc.observed) || !validISO(doc.expires) || Date.parse(doc.expires)<=Date.parse(doc.observed) ||
       !Number.isInteger(doc.minimum_count) || doc.minimum_count<30 ||
       !allowedWavuRequests(doc.requests) ||
       !Number.isInteger(doc.match_count) || doc.match_count<1 ||
       !Array.isArray(doc.scopes) || !doc.scopes.length || doc.scopes.length>8) throw Error('公開集計の形式が異なります');
    // Never import individual replay/player identifiers to a display path.
    const forbidden=new Set(['polaris_id','p1_polaris_id','p2_polaris_id','tekken_id','user_id','p1_name','p2_name','battle_id','battle_key','replays','battles']);
    const scan=(value,depth=0)=>{if(depth>20)throw Error('階層上限'); if(Array.isArray(value))value.forEach(x=>scan(x,depth+1));else if(value && typeof value==='object')for(const [k,v] of Object.entries(value)){if(forbidden.has(k))throw Error('識別情報を含む');scan(v,depth+1);}};
    scan(doc);
    let sides=0;
    const fullDay = doc.requests === 124, periods = new Set();
    for(const entry of doc.scopes){
      if(!entry || !entry.scope || !entry.metrics)throw Error('集計対象の構造が不正です');
      const s=entry.scope;
      if(!['region','rank_scope','patch'].every(k=>validName(s[k])) || !validISO(s.period_start) || !validISO(s.period_end) || Date.parse(s.period_end)>Date.parse(doc.observed) || Date.parse(s.period_end)<=Date.parse(s.period_start)) throw Error('集計期間が不正です');
      if(fullDay && !wavu24Period(s.period_start,s.period_end))throw Error('24時間の集計期間が不正です');
      periods.add(Date.parse(s.period_end));
      const m=entry.metrics;
      if(Object.keys(m).sort().join(',')!==keys.slice().sort().join(','))throw Error('指標に不足があります');
      const sample=m.usage.sample_count;
      if(!Number.isInteger(sample) || sample<2 || sample%2 || m.win.sample_count!==sample || m.matchup.sample_count!==sample || !Number.isInteger(m.rank.sample_count) || m.rank.sample_count>sample || m.rank.sample_count<0)throw Error('集計母数が不正です');
      sides+=sample;
      for(const k of keys){
        const x=m[k];
        if(!x || !Array.isArray(x.rows) || x.rows.length>(fullDay && k==='matchup'?4096:1000) || !Number.isInteger(x.sample_count) || x.sample_count<0 || !['AVAILABLE_AGGREGATE','NOT_PROVIDED','INSUFFICIENT_SAMPLE'].includes(x.status) || ((x.status==='AVAILABLE_AGGREGATE')!==(x.rows.length>0)))throw Error('指標データが不正です');
        const seen=new Set();
        for(const row of x.rows){
          const sig=JSON.stringify(row.id);if(seen.has(sig))throw Error('重複行');seen.add(sig);
          const keyOk=k==='matchup' ? (Array.isArray(row.id)&&row.id.length===2&&row.id.every(validName)) : validName(row.id);
          const rate=(k==='rank'||k==='usage')?row.share:row.win_rate;
          const n=(k==='rank'||k==='usage')?row.count:row.denominator;
          if(!keyOk || !Number.isFinite(rate) || rate<0 || rate>1 || !Number.isInteger(n) || n<doc.minimum_count || n>x.sample_count)throw Error('計数と割合が不正です');
          if((k==='rank'||k==='usage') && Math.abs(rate - n/x.sample_count)>1e-8)throw Error('割合の整合性がありません');
        }
      }
    }
    if((fullDay && periods.size!==1) || sides !== doc.match_count*2)throw Error('対戦参加数に不整合があります');
    return doc;
  }
  function available(k){const m=active.scope?.metrics?.[k];return m?.status==='AVAILABLE_AGGREGATE'?m:null;}
  const sortedCache=new WeakMap();
  function sorted(k){const m=available(k);if(!m)return [];if(!sortedCache.has(m))sortedCache.set(m,[...m.rows].sort((a,b)=>(b.share??b.win_rate)-(a.share??a.win_rate)));return sortedCache.get(m);}
  function statusEmpty(id,text){const n=$(id);n.replaceChildren(elt('li','empty-message',text));}
  const mobile=document.documentElement.dataset.ptVariant==='m';
  const narrow=window.matchMedia('(max-width:740px)');
  let sort='usage',dsort='usage',matchMode='all',chosen='',detailType='usage',showAll=false,rankSort='order',rankDesc=false;
  const jp={ALISA:'アリサ',ANNA:'アンナ','ARMOR KING':'アーマーキング',ASUKA:'飛鳥',AZUCENA:'アズセナ',BOB:'ボブ',BRYAN:'ブライアン',CLAUDIO:'クラウディオ',CLIVE:'クライヴ','DEVIL JIN':'デビル仁',DRAGUNOV:'ドラグノフ',EDDY:'エディ',FAHKUMRAM:'ファーカムラム',FENG:'フェン',HEIHACHI:'平八',HWOARANG:'ファラン','JACK-8':'ジャック8',JIN:'仁',JUN:'準',KAZUYA:'一八',KING:'キング',KUMA:'クマ',KUNIMITSU:'州光',LARS:'ラース',LAW:'ロウ',LEE:'リー',LEO:'レオ',LEROY:'リロイ',LIDIA:'リディア',LILI:'リリ',MIARY_ZO:'ミアリズー','MIARY ZO':'ミアリズー',NINA:'ニーナ',PANDA:'パンダ',PAUL:'ポール',RAVEN:'レイヴン',REINA:'麗奈','ROGER JR.':'ロジャージュニア',SHAHEEN:'シャヒーン',STEVE:'スティーブ',VICTOR:'ヴィクター',XIAOYU:'シャオユウ',YOSHIMITSU:'吉光','YUJIRO HANMA':'勇次郎',ZAFINA:'ザフィーナ'};
  const charName=id=>jp[id]||id;
  const findName=(id,q)=>String(id).toLowerCase().includes(q.toLowerCase())||charName(id).includes(q)||(id==='YUJIRO HANMA'&&'範馬勇次郎'.includes(q))||(id==='ROGER JR.'&&'ロジャーJr.'.toLowerCase().includes(q.toLowerCase()));
  function roster(){return [...new Set([...Object.keys(window.PT_STAT_EYES||{}),...sorted('usage').map(r=>r.id),...sorted('win').map(r=>r.id)])].sort((a,b)=>a.localeCompare(b,'en'));}
  const joinCache=new WeakMap();
  function joined(){if(!active.scope)return [];if(joinCache.has(active.scope))return joinCache.get(active.scope);const u=sorted('usage'),w=sorted('win'),wm=new Map(w.map((r,i)=>[r.id,{...r,rank:i+1}])),um=new Map(u.map((r,i)=>[r.id,{...r,rank:i+1}]));const rows=[...new Set([...um.keys(),...wm.keys()])].map(id=>({id,u:um.get(id),w:wm.get(id)}));joinCache.set(active.scope,rows);return rows;}
  function rankedRoster(){const map=new Map(joined().map(r=>[r.id,r]));return roster().map(id=>map.get(id)||{id});}
  function ordered(rows,k){return [...rows].sort((a,b)=>k==='name'?charName(a.id).localeCompare(charName(b.id),'ja')||a.id.localeCompare(b.id,'en'):(k==='win'?(b.w?.win_rate??-1)-(a.w?.win_rate??-1):k==='count'?(b.w?.denominator??-1)-(a.w?.denominator??-1):(b.u?.share??-1)-(a.u?.share??-1))||a.id.localeCompare(b.id,'en'));}
  function rateNode(v){if(v==null)return elt('span','neutral','—');const shown=Number((100*v).toFixed(2));return elt('strong',shown>50?'positive':shown<50?'negative':'neutral',(shown>50?'▲ ':shown<50?'▼ ':'= ')+pct(v));}
  function identity(id){const n=imgFor(id,'char');n.title=charName(id);return n;}
  function meter(v,win=false,max=1){const s=elt('span','a-meter'+(win?' a-winmeter':''));const bar=elt('progress');bar.max=max;bar.value=v;bar.setAttribute('aria-label',(win?'勝率 ':'使用率 ')+pct(v)+' / 軸上限 '+pct(max));s.append(bar);return s;}
  function metricText(r,k){const d=elt('div','a-metric');const w=k==='win',m=w?r.w:r.u;if(!m){d.append(elt('span','neutral','未収録'));return d;}if(w)d.append(rateNode(m.win_rate));else d.append(elt('strong','',pct(m.share)));d.append(elt('small','',w?'勝敗確定 '+fmt(m.denominator)+'側':fmt(m.count)+'回'));return d;}
  // ---- all-rank distribution: every observed rank individually, unlisted people shown apart.
  const rankOrder=Object.keys(window.PT_STAT_RANK_IMAGES||{});
  const rankPos=id=>{const i=rankOrder.indexOf(id);return i<0?9999:i;};
  function renderRank(){
    const list=$('rank-list'),un=$('rank-unlisted');list.replaceChildren();un.replaceChildren();const m=available('rank');
    if(!m){statusEmpty('rank-list','段位データ未提供');setText('rank-caption','段位データ未提供');if(!mobile)setText('rank-axis-note','');un.hidden=true;return;}
    const rows=[...sorted('rank')];
    rows.sort((a,b)=>rankSort==='order'?rankPos(a.id)-rankPos(b.id)||a.id.localeCompare(b.id,'ja'):rankSort==='count'?b.count-a.count||rankPos(a.id)-rankPos(b.id):b.share-a.share||rankPos(a.id)-rankPos(b.id));
    if(rankDesc)rows.reverse();
      const byId=new Map(rows.map(r=>[r.id,r]));
      const known=rankOrder.length>0;
      let ids;
      if(rankSort==='order'&&known){
        const extra=rows.filter(r=>!rankOrder.includes(r.id)).map(r=>r.id);
        ids=[...rankOrder.slice(0,-1),...extra,rankOrder[rankOrder.length-1]];
        if(rankDesc)ids.reverse();
      }else{
        ids=[...rows.map(r=>r.id),...rankOrder.filter(id=>!byId.has(id))];
      }
    if(!mobile){
      const peak=Math.max(0,...rows.map(r=>r.share));
      const max=Math.max(.05,Math.ceil(peak/.05)*.05);
      for(const id of ids){
        const r=byId.get(id),li=elt('li','rn-rk'+(r?'':' rk-unobserved'));
        li.append(elt('strong','rk-pct',r?pct(r.share):'—'));
        const track=elt('div','rk-vertical');
        if(r){
          const bar=elt('progress');bar.max=max;bar.value=r.share;
          bar.setAttribute('aria-label',id+' 割合 '+pct(r.share)+'／軸上限 '+pct(max));track.append(bar);
        }else{track.append(elt('span','rk-na','未掲載'));}
        li.append(track,imgFor(id,'rank'),elt('small','rk-cnt',r?fmt(r.count)+'人':'未掲載'));
        li.title=id+'：'+(r?fmt(r.count)+'人／'+pct(r.share):'個別集計未掲載');
        list.append(li);
      }
      setText('rank-axis-note','棒の上限 '+pct(max)+' ／ 左から右へ横スクロールできます。未掲載の段位は0人を意味しません。');
    }else{
      const max=Math.max(.05,...rows.map(r=>r.share));
      for(const id of ids){const r=byId.get(id),li=elt('li','rn-rk'+(r?'':' rk-unobserved'));li.append(imgFor(id,'rank'),elt('strong','rk-pct',r?pct(r.share):'—'),elt('small','rk-cnt',r?fmt(r.count)+'人':'未掲載'));if(r)li.append(meter(r.share,false,max));else li.append(elt('span','rk-na-mobile','個別集計未掲載'));list.append(li);}
    }
    const listed=rows.reduce((a,r)=>a+r.count,0),other=m.sample_count-listed;
    setText('rank-caption',rows.length+'段位・掲載 '+fmt(listed)+'人 / 観測 '+fmt(m.sample_count)+'人（期間内の最終段位）');
    un.hidden=other<=0;if(other>0)un.textContent='未掲載・未分類 '+fmt(other)+'人（'+pct(other/m.sample_count)+'）：人数が少ない段位などで、既知の段位には振り分けていません。';
  }
  // ---- character selector (built once per data load; selection only toggles state)
  // Analytics_Character01 — reads only the validated active scope.
  let characterDialog = null, characterId = '', characterTrigger = null, characterFrame = 0;
  const characterPairs = new WeakMap();
  function characterPairMap(){
    const scope=active.scope;
    if(!characterPairs.has(scope)){
      const map=new Map();
      for(const row of sorted('matchup')){
        if(!map.has(row.id[0]))map.set(row.id[0],new Map());
        map.get(row.id[0]).set(row.id[1],row);
      }
      characterPairs.set(scope,map);
    }
    return characterPairs.get(scope).get(characterId)||new Map();
  }
  function acButton(text,label,action){const b=elt('button','ac-btn',text);b.type='button';b.setAttribute('aria-label',label);b.addEventListener('click',action);return b;}
  function acSelect(label,options){const s=elt('select','ac-input');s.setAttribute('aria-label',label);for(const [v,t] of options){const o=elt('option','',t);o.value=v;s.append(o);}return s;}
  function acSection(title){const s=elt('section','ac-section');s.append(elt('h4','',title));return s;}
  function acMetric(label,value){const n=elt('div','ac-metric');n.append(elt('small','',label),value instanceof Node?value:elt('strong','',value));return n;}
  function acEnsure(){
    if(characterDialog)return characterDialog;
    const d=elt('dialog','ac-dialog');d.id='ac-character-dialog';d.setAttribute('aria-labelledby','ac-title');
    const header=elt('header','ac-header');const close=acButton('✕','キャラクター統計を閉じる',()=>d.close());close.id='ac-close';
    const title=elt('h3','','キャラクター総合統計');title.id='ac-title';header.append(close,title);
    const nav=elt('div','ac-nav');const prev=acButton('‹','前のキャラクター',()=>acStep(-1)),next=acButton('›','次のキャラクター',()=>acStep(1));
    const select=acSelect('キャラクター切り替え',[]);select.id='ac-select';select.addEventListener('change',()=>acChoose(select.value));nav.append(prev,select,next);
    const scroll=elt('div','ac-scroll');scroll.id='ac-scroll';
    const hero=elt('div','ac-hero');hero.id='ac-hero';
    const summary=acSection('総合統計');const metrics=elt('div','ac-metrics');metrics.id='ac-metrics';summary.append(metrics);
    const comparison=acSection('キャラ相性');const tools=elt('div','ac-tools');const search=elt('input','ac-input');search.type='search';search.id='ac-search';search.placeholder='相手キャラクター名で検索';search.setAttribute('aria-label','相手キャラクター名で検索');search.autocomplete='off';
    const order=acSelect('相性の並べ替え',[['win','勝率が高い順'],['loss','勝率が低い順'],['count','母数順'],['name','A〜Z']]);order.id='ac-sort';
    const filter=acSelect('相性の絞り込み',[['all','全キャラ'],['high','50%超'],['low','50%未満'],['equal','50%'],['missing','未掲載']]);filter.id='ac-filter';tools.append(search,order,filter);
    const count=elt('p','ac-note');count.id='ac-count';count.setAttribute('role','status');
    const rows=elt('ol','ac-rows');rows.id='ac-rows';comparison.append(tools,count,rows,elt('p','ac-note','自キャラ側の勝率。母数は勝敗確定参加側。未掲載は0%ではありません。ミラーは両側を数えます。'));
    const extra=elt('div');extra.id='ac-extra';
    const info=acSection('集計情報・出典');const details=elt('dl','ac-info');details.id='ac-info';info.append(details);
    scroll.append(hero,summary,comparison,extra,info);d.append(header,nav,scroll);document.body.append(d);
    search.addEventListener('input',()=>{if(characterFrame)cancelAnimationFrame(characterFrame);characterFrame=requestAnimationFrame(()=>{characterFrame=0;if(d.open&&enforceExpiry())acRenderPairs();});});
    for(const control of [order,filter])control.addEventListener('change',()=>{if(d.open&&enforceExpiry())acRenderPairs();});
    d.addEventListener('click',e=>{if(e.target===d)d.close();});
    d.addEventListener('close',()=>{
      if(characterFrame)cancelAnimationFrame(characterFrame);characterFrame=0;
      const id=characterId,trigger=characterTrigger;characterId='';characterTrigger=null;
      if(active.doc&&enforceExpiry()&&roster().includes(id)&&chosen!==id)setChosen(id);
      if(trigger?.isConnected)trigger.focus({preventScroll:true});
    });
    characterDialog=d;return d;
  }
  function acRenderPairs(){
    const pairs=characterPairMap(),q=$('ac-search').value.trim(),mode=$('ac-filter').value,order=$('ac-sort').value;
    const ids=[...new Set([...roster(),...pairs.keys()])];
    const rows=ids.map(id=>({id,r:pairs.get(id)})).filter(x=>findName(x.id,q)).filter(x=>{
      if(mode==='all')return true;if(mode==='missing')return !x.r;if(!x.r)return false;
      const p=Number((100*x.r.win_rate).toFixed(2));return mode==='high'?p>50:mode==='low'?p<50:p===50;
    });
    rows.sort((a,b)=>{
      if(order==='name')return a.id.localeCompare(b.id,'en');
      if(Boolean(a.r)!==Boolean(b.r))return a.r?-1:1;
      if(!a.r)return a.id.localeCompare(b.id,'en');
      return (order==='count'?b.r.denominator-a.r.denominator:order==='loss'?a.r.win_rate-b.r.win_rate:b.r.win_rate-a.r.win_rate)||a.id.localeCompare(b.id,'en');
    });
    const frag=document.createDocumentFragment();for(const x of rows){
      const li=elt('li','ac-row');const name=identity(x.id);if(x.id===characterId)name.append(elt('small','ac-mirror','同キャラ'));
      li.append(name);if(x.r){li.append(meter(x.r.win_rate,true),rateNode(x.r.win_rate),elt('small','ac-den',fmt(x.r.denominator)+'側'));}
      else li.append(elt('span','ac-unavailable','未掲載（母数不足・未収録等）'));frag.append(li);
    }
    if(!rows.length)frag.append(elt('li','ac-note','該当する相性がありません。'));
    $('ac-rows').replaceChildren(frag);$('ac-count').textContent=`表示 ${rows.length}/${ids.length}キャラ・掲載 ${pairs.size}組・最小母数 ${fmt(active.doc.minimum_count)}側`;
  }
  function acChoose(id){
    if(!enforceExpiry()||!roster().includes(id))return;
    characterId=id;$('ac-select').value=id;
    const r=joined().find(x=>x.id===id)||{},u=r.u,w=r.w,na='未収録';
    $('ac-hero').replaceChildren(identity(id),elt('small','ac-note',id));
    $('ac-metrics').replaceChildren(acMetric('使用率',u?pct(u.share):na),acMetric('使用順位',u?u.rank+'位':na),acMetric('使用回数',u?fmt(u.count)+'回':na),acMetric('勝率',w?rateNode(w.win_rate):na),acMetric('勝率順位',w?w.rank+'位':na),acMetric('勝率の母数',w?fmt(w.denominator)+'側':na));
    const d=active.doc,s=active.scope.scope;const info=[['集計期間',jpTime(s.period_start)+' ～ '+jpTime(s.period_end)],['最終観測',jpTime(d.observed)],[allowStalePublicAggregate?'更新遅延基準':'有効期限',jpTime(d.expires)],['対象','ランクマッチ / '+s.rank_scope],['バージョン',s.patch],['地域',s.region],['全使用率母数',fmt(active.scope.metrics.usage.sample_count)+'参加側'],['最小母数',fmt(d.minimum_count)+'側'],['出典',d.source],['出典URL',d.source_url],['範囲',d.scope_note||'公開リプレイ観測統計。悉皆調査ではありません。']];
    $('ac-info').replaceChildren(...info.map(([k,v])=>{const div=elt('div');div.append(elt('dt','',k),elt('dd','',v));return div;}));
    acRenderPairs();acRenderExtended();$('ac-scroll').scrollTop=0;
  }
  function acStep(step){if(!enforceExpiry())return;const ids=roster(),i=ids.indexOf(characterId);if(ids.length)acChoose(ids[(i+step+ids.length)%ids.length]);}
  function openCharacter(id,trigger){
    if(!enforceExpiry()||!roster().includes(id)||document.querySelector('dialog[open]'))return;
    const d=acEnsure();if(typeof d.showModal!=='function')return;
    characterTrigger=trigger;const sel=$('ac-select');sel.replaceChildren(...roster().map(v=>{const o=elt('option','',charName(v));o.value=v;return o;}));
    $('ac-search').value='';$('ac-sort').value='win';$('ac-filter').value='all';acChoose(id);d.showModal();$('ac-close').focus({preventScroll:true});
  }
  function clearCharacter(){
    if(!characterDialog)return;
    characterId='';characterTrigger=null;if(characterFrame)cancelAnimationFrame(characterFrame);characterFrame=0;
    if(characterDialog.open)characterDialog.close();for(const id of ['ac-hero','ac-metrics','ac-rows','ac-info','ac-select','ac-extra'])$(id).replaceChildren();$('ac-count').textContent='';
  }

  // Analytics_Character02: optional extension, no new fetch, no storage.
  const acExtCache=new WeakMap(), acHistoryCache=new WeakMap();
  function acExtension(){
    const scope=active.scope;if(!scope)return null;
    if(acExtCache.has(scope))return acExtCache.get(scope);
    let out=null;
    try{
      const d=scope.character_detail,m=scope.metrics,min=active.doc.minimum_count,sides=m.usage.sample_count;
      const ok=v=>{if(!v)throw Error('invalid character detail');};
      const shape=(x,n)=>Array.isArray(x)&&x.length<=50000&&x.every(r=>Array.isArray(r)&&r.length===n);
      const num=x=>Number.isInteger(x)&&x>=0&&x<=sides;
      const add=(map,k,v)=>map.set(k,(map.get(k)||0)+v);
      const pair=(...x)=>JSON.stringify(x);
      const names=x=>validName(x);
      if(!d)throw Error('not supplied');
      ok(Object.keys(d).sort().join(',')==='matchup_rows,rank_rows,rank_status,rank_totals,schema,totals'&&d.schema==='character-detail/1'&&['AVAILABLE','LIMIT_REACHED','SIZE_LIMIT'].includes(d.rank_status));
      ok(shape(d.totals,3)&&shape(d.rank_totals,2)&&shape(d.rank_rows,4)&&shape(d.matchup_rows,5));
      const totals=new Map(),rt=new Map(),cr=new Map(),pairs=new Map(),rankSum=new Map(),cw=new Map(),cl=new Map(),pw=new Map(),pl=new Map(),bw=new Map(),bl=new Map();
      const usage=new Map(m.usage.rows.map(r=>[r.id,r])),win=new Map(m.win.rows.map(r=>[r.id,r])),basePairs=new Map(m.matchup.rows.map(r=>[pair(...r.id),r]));
      for(const [c,w,l] of d.totals){const n=w+l;ok(names(c)&&num(w)&&num(l)&&n>=min&&!totals.has(c)&&usage.get(c)?.count===n&&win.get(c)?.denominator===n&&Math.abs(win.get(c).win_rate-w/n)<=1e-8);totals.set(c,[w,l]);}
      ok(totals.size===usage.size&&totals.size===win.size);
      let rankN=0;for(const [r,n] of d.rank_totals){ok(names(r)&&num(n)&&n>=min&&!rt.has(r));rt.set(r,n);rankN+=n;}ok(rankN<=sides);
      const byChar=new Map(),byRankPair=new Map();
      for(const [c,r,w,l] of d.rank_rows){const k=pair(c,r),n=w+l;ok(names(c)&&names(r)&&num(w)&&num(l)&&n>=min&&n<=(rt.get(r)||0)&&totals.has(c)&&!cr.has(k));cr.set(k,[w,l]);add(rankSum,r,n);add(cw,c,w);add(cl,c,l);if(!byChar.has(c))byChar.set(c,[]);byChar.get(c).push([r,w,l]);}
      for(const [r,n] of rankSum)ok(n<=rt.get(r));for(const [c,w] of cw)ok(w<=totals.get(c)[0]&&cl.get(c)<=totals.get(c)[1]);
      for(const [c,r,o,w,l] of d.matchup_rows){const k=pair(c,r,o),parent=pair(c,r),base=pair(c,o),n=w+l,b=basePairs.get(base);ok(names(c)&&names(r)&&names(o)&&num(w)&&num(l)&&n>=min&&cr.has(parent)&&b&&n<=b.denominator&&!pairs.has(k));pairs.set(k,true);add(pw,parent,w);add(pl,parent,l);add(bw,base,w);add(bl,base,l);if(!byRankPair.has(parent))byRankPair.set(parent,[]);byRankPair.get(parent).push([o,w,l]);}
      for(const [k,w] of pw)ok(w<=cr.get(k)[0]&&pl.get(k)<=cr.get(k)[1]);
      for(const [k,w] of bw){const b=basePairs.get(k),n=b.denominator,v=Math.round(n*b.win_rate);ok(Math.abs(v/n-b.win_rate)<=1e-8&&w<=v&&bl.get(k)<=n-v);}
      ok(d.rank_status==='AVAILABLE'||(!rt.size&&!cr.size&&!pairs.size));out={totals,rt,byChar,byRankPair,status:d.rank_status};
    }catch(_){out=null;}
    acExtCache.set(scope,out);return out;
  }
  function acHistory(){
    const scope=active.scope,doc=active.doc;if(!scope||!doc)return [];
    if(acHistoryCache.has(scope))return acHistoryCache.get(scope);
    const result=[];const current=Date.parse(scope.scope.period_end),day=86400000,min=doc.minimum_count;
    try{
      const ok=v=>{if(!v)throw Error('invalid history');};
      ok(doc.requests===124&&min===30&&scope.scope.region==='地域情報なし（全件）'&&scope.scope.rank_scope==='全段位（期間内試合）'&&Array.isArray(doc.history)&&doc.history.length<=14&&new Date(current).toISOString().slice(11,19)==='13:20:00');
      let previous=0;
      for(const item of doc.history){
        const time=Date.parse(item.period_end),obs=Date.parse(item.observed);ok(validISO(item.period_end)&&validISO(item.observed)&&time>previous&&current-time>=day&&current-time<=14*day&&(current-time)%day===0&&obs>=time&&obs<=time+7200000&&Number.isInteger(item.match_count)&&item.match_count>0&&item.match_count<=1000000&&Array.isArray(item.patches)&&item.patches.length>0&&item.patches.length<=8);previous=time;
        const ids=new Set();let sum=0;let candidate=null;
        for(const p of item.patches){
          ok(/^game_version [1-9][0-9]{0,5}$/.test(p.patch)&&!ids.has(p.patch)&&p.metrics&&Object.keys(p.metrics).sort().join(',')==='rank,usage,win');ids.add(p.patch);
          const n=p.metrics.usage.sample_count;ok(Number.isInteger(n)&&n>0&&n%2===0&&n<=2000000&&p.metrics.win.sample_count===n);sum+=n;
          const maps={};for(const k of ['rank','usage','win']){const m=p.metrics[k],sample=m.sample_count;ok(Number.isInteger(sample)&&sample>0&&sample<=n&&Array.isArray(m.rows)&&m.rows.length>0&&m.rows.length<=100);const seen=new Map();let count=0;
            for(const r of m.rows){const c=k==='win'?r.denominator:r.count,v=k==='win'?r.win_rate:r.share;ok(validName(r.id)&&!seen.has(r.id)&&Number.isInteger(c)&&c>=min&&c<=sample&&Number.isFinite(v)&&v>=0&&v<=1&&(k==='win'||Math.abs(v-c/sample)<=1e-8));seen.set(r.id,r);count+=c;}ok(count<=sample);maps[k]=seen;}
          ok(maps.usage.size===maps.win.size);for(const [id,r] of maps.win)ok(maps.usage.get(id)?.count===r.denominator);
          if(p.patch===scope.scope.patch)candidate=maps;
        }
        ok(sum===item.match_count*2);if(candidate)result.push({time,maps:candidate});
      }
    }catch(_){result.length=0;}
    acHistoryCache.set(scope,result);return result;
  }
  function acRankPairs(){
    const ext=acExtension(),rank=$('ac-rank-choice').value,rows=ext?.byRankPair.get(JSON.stringify([characterId,rank]))||[];
    const map=new Map(rows.map(([id,w,l])=>[id,[w,l]])),q=$('ac-rank-query').value.trim(),sort=$('ac-rank-sort').value;
    const ids=[...new Set([...roster(),...map.keys()])].filter(id=>findName(id,q));
    ids.sort((a,b)=>{const x=map.get(a),y=map.get(b);if(sort==='name')return a.localeCompare(b,'en');if(!x||!y)return x?-1:y?1:a.localeCompare(b,'en');return (sort==='count'?(y[0]+y[1])-(x[0]+x[1]):sort==='loss'?x[0]/(x[0]+x[1])-y[0]/(y[0]+y[1]):y[0]/(y[0]+y[1])-x[0]/(x[0]+x[1]))||a.localeCompare(b,'en');});
    const frag=document.createDocumentFragment();for(const id of ids){const li=elt('li','ac-row'),x=map.get(id);li.append(identity(id));if(x){const [w,l]=x,n=w+l;li.append(meter(w/n,true),rateNode(w/n),elt('small','ac-den',fmt(n)+'側'));}else li.append(elt('span','ac-unavailable','未掲載'));frag.append(li);}
    $('ac-rank-pairs').replaceChildren(frag);$('ac-rank-pair-count').textContent=`表示 ${ids.length}キャラ / 掲載 ${map.size}組（自キャラの対戦時段位）`;
  }
  function acTrendChart(points,key,label){
    const values=points.map(p=>key==='usage'?p.u?.share:p.w?.win_rate), available=values.filter(Number.isFinite);
    if(!available.length)return elt('p','ac-note',label+'：掲載値なし');
    const max=key==='usage'?Math.min(1,Math.max(.01,Math.ceil(Math.max(...available)*100)/100)):1;
    const start=points[0].date,end=points.at(-1).date,day=86400000;
    const svg=scatterElement('svg',{viewBox:'0 0 340 145',role:'img','aria-label':label+'（欠測日は線で結ばない）',class:'ac-trend-svg'});
    const x=d=>43+282*(d-start)/Math.max(day,end-start),y=v=>111-90*v/max;
    for(const ratio of [0,.5,1]){const yy=y(max*ratio);svg.append(scatterElement('line',{x1:43,x2:325,y1:yy,y2:yy,class:'ac-chart-grid'}),scatterElement('text',{x:39,y:yy+3,'text-anchor':'end',class:'ac-chart-label'},pct(max*ratio)));}
    let last=null;points.forEach((p,i)=>{const v=values[i];if(!Number.isFinite(v)){last=null;return;}const xx=x(p.date),yy=y(v);if(last&&p.date-last.date===day)svg.append(scatterElement('line',{x1:last.x,y1:last.y,x2:xx,y2:yy,class:'ac-chart-line'}));const c=scatterElement('circle',{cx:xx,cy:yy,r:3,class:'ac-chart-point'});c.append(scatterElement('title',{},jpTime(new Date(p.date).toISOString())+' '+pct(v)));svg.append(c);last={date:p.date,x:xx,y:yy};});
    const dateLabel=d=>new Date(d+9*3600000).toISOString().slice(5,10);svg.append(scatterElement('text',{x:43,y:128,class:'ac-chart-label'},dateLabel(start)),scatterElement('text',{x:325,y:128,'text-anchor':'end',class:'ac-chart-label'},dateLabel(end)));
    const box=elt('div','ac-trend-chart');box.append(elt('h5','',label),svg);return box;
  }
  function acRenderExtended(){
    const host=$('ac-extra');host.replaceChildren();const ext=acExtension(),r=joined().find(x=>x.id===characterId),total=ext?.totals.get(characterId);
    const count=acSection('勝敗内訳');const cards=elt('div','ac-metrics');cards.append(acMetric('勝利参加側',total?fmt(total[0]):'未収録'),acMetric('敗北参加側',total?fmt(total[1]):'未収録'),acMetric('引き分け','集計対象外'));count.append(cards,elt('p','ac-note','勝敗確定ランクマッチのみ。同キャラ対戦では両側を計上。'));host.append(count);
    const ranks=acSection('キャラクター別段位分布・段位別使用率・勝率');const rankRows=ext?.byChar.get(characterId)||[];
    if(!ext||ext.status!=='AVAILABLE'||!rankRows.length){ranks.append(elt('p','ac-note',ext?.status==='SIZE_LIMIT'?'容量上限により段位別集計は未掲載。':ext?.status==='LIMIT_REACHED'?'集計上限により段位別集計は未掲載。':'キャラ別段位データは未提供、または母数不足です。'));}
    else{
      const list=elt('ol','ac-rows ac-rank-rows');const sortedRanks=[...rankRows].sort((a,b)=>rankPos(a[0])-rankPos(b[0])||a[0].localeCompare(b[0],'ja'));
      ranks.append(elt('p','ac-note','対戦時の自キャラ側段位による参加側分布（プレイヤー人数ではありません）。分布＝該当段位の参加側÷自キャラ全参加側、使用率＝該当キャラ参加側÷同段位全参加側。段位不明・母数不足は非掲載。'));
      for(const [rank,w,l] of sortedRanks){const n=w+l,li=elt('li','ac-rank-row');li.append(imgFor(rank,'rank'),acMetric('参加側',fmt(n)),acMetric('分布',r?.u? pct(n/r.u.count):'—'),acMetric('段位内使用率',pct(n/ext.rt.get(rank))),acMetric('勝率',rateNode(w/n)));list.append(li);}
      ranks.append(list);const pairSection=acSection('段位別キャラ相性');const controls=elt('div','ac-tools');const sel=acSelect('自キャラの段位',sortedRanks.map(x=>[x[0],x[0]]));sel.id='ac-rank-choice';const query=elt('input','ac-input');query.id='ac-rank-query';query.type='search';query.placeholder='相手名で検索';query.setAttribute('aria-label','段位別相性の相手名検索');const order=acSelect('段位別相性の並べ替え',[['win','勝率順'],['loss','低勝率順'],['count','母数順'],['name','A〜Z']]);order.id='ac-rank-sort';controls.append(query,sel,order);const status=elt('p','ac-note');status.id='ac-rank-pair-count';status.setAttribute('role','status');const pairs=elt('ol','ac-rows');pairs.id='ac-rank-pairs';pairSection.append(controls,status,pairs);ranks.append(pairSection);
      for(const e of [sel,order])e.addEventListener('change',()=>{if(enforceExpiry())acRankPairs();});let queued=false;query.addEventListener('input',()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;if(query.isConnected&&characterDialog?.open&&enforceExpiry())acRankPairs();});});
    }
    host.append(ranks);if($('ac-rank-choice'))acRankPairs();
    const trend=acSection('日別推移・前日比');const history=acHistory();
    const current=Date.parse(active.scope.scope.period_end),nowMaps={usage:new Map(sorted('usage').map(v=>[v.id,v])),win:new Map(sorted('win').map(v=>[v.id,v]))};
    const item=(date,maps)=>{const u=maps.usage.get(characterId),w=maps.win.get(characterId);const position=(m,k)=>[...m.values()].sort((a,b)=>b[k]-a[k]).findIndex(v=>v.id===characterId)+1;return {date,u,w,ur:u?position(maps.usage,'share'):0,wr:w?position(maps.win,'win_rate'):0};};
    if(!history.length){trend.append(elt('p','ac-note','同じゲームバージョン・24時間集計の比較可能な履歴が未提供。'));}
    else{const points=[...history.map(v=>item(v.time,v.maps)),item(current,nowMaps)],today=points.at(-1),prev=points.find(v=>current-v.date===86400000),delta=(a,b)=>a==null||b==null?'—':((a-b)*100>=0?'+':'')+((a-b)*100).toFixed(2)+' pt',movement=(a,b)=>!a||!b?'—':(b-a>0?'↑ '+(b-a):b-a<0?'↓ '+(a-b):'変動なし');
      const kpis=elt('div','ac-metrics');kpis.append(acMetric('使用率 前日比',delta(today.u?.share,prev?.u?.share)),acMetric('勝率 前日比',delta(today.w?.win_rate,prev?.w?.win_rate)),acMetric('使用順位 前日比',movement(today.ur,prev?.ur)),acMetric('勝率順位 前日比',movement(today.wr,prev?.wr)));trend.append(kpis,elt('p','ac-note','同一バージョン・24時間集計のみ。欠測日は補完しません。順位は掲載キャラ内。'));
      const graphs=elt('div','ac-trend-graphs');graphs.append(acTrendChart(points,'usage','使用率推移'),acTrendChart(points,'win','勝率推移'));trend.append(graphs);const table=elt('div','ac-trend-table');for(const p of points){const line=elt('div','ac-trend-row');line.append(elt('strong','',jpTime(new Date(p.date).toISOString())),acMetric('使用率',p.u?pct(p.u.share):'—'),acMetric('使用順位',p.ur?p.ur+'位':'—'),acMetric('勝率',p.w?pct(p.w.win_rate):'—'),acMetric('勝率順位',p.wr?p.wr+'位':'—'),acMetric('勝率母数',p.w?fmt(p.w.denominator)+'側':'—'));table.append(line);}trend.append(table);
    }host.append(trend);
  }

  let hashApplied=false;
  function fillStrip(){
    const box=$('char-strip');box.replaceChildren();const have=new Set(joined().map(r=>r.id)),ids=roster();
    for(const id of ids){const b=elt('button','rn-chip');b.type='button';b.dataset.character=id;b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-pressed',String(id===chosen));b.append(identity(id));if(!have.has(id))b.append(elt('small','rn-miss','未収録'));box.append(b);}
    setText('select-count','全'+ids.length+'キャラ・A〜Z');filterStrip();
  }
  function filterStrip(){const q=$('char-search').value.trim();const f=$('char-filter').value,have=new Set(joined().map(r=>r.id));for(const b of $('char-strip').children)b.hidden=!findName(b.dataset.character,q)||(f==='available'&&!have.has(b.dataset.character))||(f==='missing'&&have.has(b.dataset.character));}
  function markStrip(){for(const b of $('char-strip').children)b.setAttribute('aria-pressed',String(b.dataset.character===chosen));}
  function cell(label,value){const d=elt('div','rn-cell');d.append(elt('small','',label));if(value instanceof Node)d.append(value);else d.append(elt('strong','',value));return d;}
  function renderSummary(){
    const box=$('char-summary');box.replaceChildren();box.hidden=!chosen;if(!chosen)return;
    const r=joined().find(x=>x.id===chosen)||{},u=r.u,w=r.w,na='未収録';
    box.append(identity(chosen),cell('使用率',u?pct(u.share):na),cell('使用順位',u?u.rank+'位':na),cell('使用回数',u?fmt(u.count)+'回':na),cell('勝率',w?rateNode(w.win_rate):na),cell('勝率順位',w?w.rank+'位':na),cell('勝率の母数',w?fmt(w.denominator)+'側':na));
  }
  function setChosen(id){chosen=id;try{history.replaceState(null,'',id?'#'+encodeURIComponent(id):location.pathname+location.search);}catch(_){}markStrip();renderSummary();renderRanking();renderMatchup();syncScatter();}
  function ratingRow(r){const li=elt('li','rn-row'+(r.id===chosen?' sel':''));li.dataset.character=r.id;const b=elt('button','char-link');b.type='button';b.append(identity(r.id));b.addEventListener('click',()=>{if(enforceExpiry())setChosen(r.id);});
    const na=()=>elt('span','neutral','未収録');const cu=elt('div','c-use'),cw=elt('div','c-win'),ws=elt('div','c-wsub');
    if(r.u){cu.append(elt('strong','',pct(r.u.share)),meter(r.u.share,false,ranking.maxU));}else cu.append(na());
    if(r.w){cw.append(rateNode(r.w.win_rate),meter(r.w.win_rate,true));ws.append(elt('small','c-wrk',r.w.rank+'位'),elt('small','c-den',fmt(r.w.denominator)+'側'));}else{cw.append(na());}
    li.append(elt('small','rn-n',r.u?.rank??'—'),b,cu,elt('small','c-cnt',r.u?fmt(r.u.count)+'回':'未収録'),cw,ws);return li;}
  const ranking={maxU:.01};
  function syncRankToggle(rows,cap){const expanded=showAll,can=rows.length>(mobile?10:15);for(const id of ['rank-toggle','rank-toggle-bottom']){const b=$(id);b.hidden=id==='rank-toggle-bottom'?!expanded||!can:!can;b.setAttribute('aria-expanded',String(expanded));b.textContent=expanded?'閉じる（上位のみ）':'全て表示（'+rows.length+'）';}}
  function renderRanking(){const list=$('usage-list');list.replaceChildren();const q=$('main-search').value.trim();const all=rankedRoster();const rows=ordered(all,sort).filter(r=>findName(r.id,q));
    if(!rows.length){statusEmpty('usage-list','該当データなし');setText('usage-subtitle','表示 0件 / 該当データなし');syncRankToggle(rows,0);return;}
    ranking.maxU=Math.max(.01,Math.ceil(Math.max(0,...all.map(r=>100*(r.u?.share??0))))/100);
    const cap=showAll?rows.length:(mobile?10:15);let shown=rows.slice(0,cap);
    if(chosen&&!shown.some(r=>r.id===chosen)){const c=rows.find(r=>r.id===chosen);if(c)shown=[...shown,c];}
    const frag=document.createDocumentFragment();for(const r of shown)frag.append(ratingRow(r));list.append(frag);
    syncRankToggle(rows,cap);
    setText('usage-subtitle',`表示 ${shown.length}/${rows.length}件・掲載 ${joined().length}/${all.length}キャラ・使用率母数 ${(available('usage')?fmt(available('usage').sample_count):'—')}参加側・勝率母数は各行`);}
  function renderMatchup(){const list=$('matchup-list'),low=$('matchup-low');list.replaceChildren();low.replaceChildren();
    if(!chosen){setText('matchup-target','キャラクターを選ぶと相性を表示します');list.append(elt('li','empty-message','上のキャラクター選択から選んでください'));list.hidden=false;low.hidden=true;setText('matchup-subtitle','母数30件未満の組合せは表示しません');return;}
    setText('matchup-target',charName(chosen));
    const rows=sorted('matchup').filter(x=>x.id[0]===chosen);const shown=x=>Number((100*x.win_rate).toFixed(2));
    const high=rows.filter(x=>shown(x)>50),lows=rows.filter(x=>shown(x)<50).reverse(),equal=rows.filter(x=>shown(x)===50);
    function fill(el,rs,label){el.append(elt('li','match-label',label));if(!rs.length){el.append(elt('li','empty-message',rows.length?'掲載相性なし':'未収録（相性データなし）'));return;}for(const x of rs){const li=elt('li','matchup-row');{const d=x.win_rate-.5;li.classList.add(d>0.0005?'mx-up':d<-0.0005?'mx-down':'mx-eq');li.style.setProperty('--d',String(Math.min(1,Math.abs(d)/.1)));}li.append(identity(x.id[1]),elt('small','matchup-count','母数 '+fmt(x.denominator)+'側'),rateNode(x.win_rate));el.append(li);}}
    if(matchMode==='all'||matchMode==='high')fill(list,high,'勝率が高い相手（50%超）');
    if(matchMode==='all'||matchMode==='low')fill(low,lows,'勝率が低い相手（50%未満）');
    if(matchMode==='equal'||(matchMode==='all'&&equal.length))fill(low,equal,'50%の組合せ');
    list.hidden=matchMode==='low'||matchMode==='equal';low.hidden=matchMode==='high';
    setText('matchup-subtitle',`${charName(chosen)} / 掲載相性 ${rows.length}行・母数30以上・逆向き補完なし`);}
  // ---- scatter: one point per character with both validated metrics, no interpolation.
  let scatterScale='zoom',scatterW=760;
  function scatterRows(){const f=$('scatter-filter').value;return ordered(joined().filter(r=>r.u&&r.w&&(f==='all'||(f==='high'&&r.w.win_rate>.5)||(f==='low'&&r.w.win_rate<.5)||(f==='equal'&&r.w.win_rate===.5))),'usage');}
  function scatterElement(tag,attrs={},value){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(value!==undefined)n.textContent=String(value);return n;}
  function selectScatter(){const sel=$('scatter-select'),detail=$('scatter-detail'),svg=$('scatter-svg');detail.replaceChildren();const r=scatterRows().find(x=>x.id===sel.value);for(const point of svg.querySelectorAll('.scatter-point'))point.classList.toggle('selected',point.dataset.character===sel.value);svg.querySelector('.scatter-selected-label')?.remove();if(!r)return;detail.append(identity(r.id),metricText(r,'usage'),metricText(r,'win'));const selected=svg.querySelector('.scatter-point.selected');if(selected){selected.parentNode.append(selected);const x=Number(selected.getAttribute('cx')),y=Number(selected.getAttribute('cy')),far=x>scatterW-110;svg.append(scatterElement('text',{x:far?x-8:x+8,y:y<28?y+15:y-8,'text-anchor':far?'end':'start',class:'scatter-selected-label'},charName(r.id)));}}
  function syncScatter(){const sel=$('scatter-select');if(sel.disabled)return;sel.value=scatterRows().some(r=>r.id===chosen)?chosen:'';selectScatter();}
  function clearScatter(message){$('scatter-svg').replaceChildren();$('scatter-detail').replaceChildren();const sel=$('scatter-select');sel.replaceChildren(elt('option','','—'));sel.disabled=true;setText('scatter-caption',message);setText('scatter-count','—');}
  function renderScatter(){const rows=scatterRows(),svg=$('scatter-svg'),sel=$('scatter-select');clearScatter('表示できる比較データがありません');if(!rows.length)return;
    const W=narrow.matches?360:760,H=narrow.matches?270:300;scatterW=W;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
    const m=available('usage'),p=active.scope.scope;const xMax=Math.max(1,Math.ceil(Math.max(...rows.map(r=>100*r.u.share))));const left=43,right=W-15,top=13,bottom=H-38;const values=rows.map(r=>100*r.w.win_rate);const lo=scatterScale==='full'?0:Math.max(0,Math.floor((Math.min(45,...values)-1)/5)*5),hi=scatterScale==='full'?100:Math.min(100,Math.ceil((Math.max(55,...values)+1)/5)*5);const X=v=>left+(right-left)*v/xMax,Y=v=>bottom-(bottom-top)*(v-lo)/(hi-lo);const step=scatterScale==='full'?25:((hi-lo)>40?10:5);const ticks=[];for(let v=lo;v<=hi;v+=step)ticks.push(v);if(!ticks.includes(50))ticks.push(50);if(!ticks.includes(hi))ticks.push(hi);ticks.sort((a,b)=>a-b);
    for(const v of ticks){svg.append(scatterElement('line',{x1:left,y1:Y(v),x2:right,y2:Y(v),class:v===50?'scatter-baseline':'scatter-grid'}),scatterElement('text',{x:left-5,y:Y(v)+3,'text-anchor':'end'},v+'%'));}
    for(let i=0;i<=4;i++){const v=xMax*i/4;svg.append(scatterElement('line',{x1:X(v),y1:top,x2:X(v),y2:bottom,class:'scatter-grid'}),scatterElement('text',{x:X(v),y:bottom+15,'text-anchor':'middle'},Number(v.toFixed(2))+'%'));}
    const cy=(top+bottom)/2;svg.append(scatterElement('line',{x1:left,y1:top,x2:left,y2:bottom,class:'scatter-axis'}),scatterElement('line',{x1:left,y1:bottom,x2:right,y2:bottom,class:'scatter-axis'}),scatterElement('text',{x:(left+right)/2,y:H-8,'text-anchor':'middle'},'使用率'),scatterElement('text',{x:12,y:cy,transform:`rotate(-90 12 ${cy})`,'text-anchor':'middle'},'勝率'));
    sel.replaceChildren();const none=elt('option','','（選択なし）');none.value='';sel.append(none);
    for(const r of rows){const option=elt('option','',charName(r.id));option.value=r.id;sel.append(option);const v=Number((r.w.win_rate*100).toFixed(2));const point=scatterElement('circle',{cx:X(100*r.u.share),cy:Y(100*r.w.win_rate),r:4,class:'scatter-point '+(v<50?'low':v===50?'equal':''),'data-character':r.id,tabindex:0,role:'button','aria-label':charName(r.id)+' 使用率 '+pct(r.u.share)+' 勝率 '+pct(r.w.win_rate)});point.append(scatterElement('title',{},charName(r.id)+' 使用率 '+pct(r.u.share)+' ('+fmt(r.u.count)+'回) / 勝率 '+pct(r.w.win_rate)+' (母数 '+fmt(r.w.denominator)+'側)'));const choose=()=>{if(enforceExpiry())setChosen(r.id);};point.addEventListener('click',choose);point.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}});svg.append(point);}
    sel.disabled=false;setText('scatter-count',fmt(rows.length)+'キャラ');setText('scatter-caption',p.region+' / '+p.patch+' / '+p.rank_scope+' / '+jpTime(p.period_start)+' ～ '+jpTime(p.period_end)+' / 使用率母数 '+fmt(m.sample_count)+'参加側 / 勝率軸 '+lo+'–'+hi+'%');syncScatter();
  }
  // ---- data-driven conditions: 0 options = 未提供, 1 = info only, 2+ = pulldown of existing values only.
  const condDefs=[['patch','バージョン','filter-patch'],['region','地域','filter-region'],['rank_scope','段位','filter-rank']];
  function onCond(e){if(!enforceExpiry())return;const k=condDefs.find(d=>d[2]===e.target.id)[0];const cand=active.doc.scopes.filter(s=>s.scope[k]===e.target.value);const cur={};for(const d of condDefs)cur[d[0]]=$(d[2])?.value??active.scope.scope[d[0]];const exact=cand.find(s=>condDefs.every(d=>s.scope[d[0]]===cur[d[0]]));active.scope=exact||cand[0]||active.scope;buildConditions();render();}
  function buildConditions(){const box=$('conditions');box.replaceChildren();
    for(const [k,label,id] of condDefs){const vs=active.doc?[...new Set(active.doc.scopes.map(x=>x.scope[k]))]:[];
      if(vs.length>=2){const l=elt('label','cond');l.append(elt('span','',label));const s=elt('select');s.id=id;for(const v of vs){const o=elt('option','',v);o.value=v;s.append(o);}s.value=active.scope.scope[k];s.addEventListener('change',onCond);l.append(s);box.append(l);}
      else{const d=elt('div','cond info');d.append(elt('small','',label),elt('strong','',vs.length===1?vs[0]:'未提供'));box.append(d);}}
    const t=elt('div','cond info');t.append(elt('small','','集計対象'),elt('strong','','ランクマッチ'));box.append(t);
    const p=elt('div','cond info period-box');const ps=elt('strong','','—');ps.id='period-label';p.append(elt('small','','集計期間'),ps);box.append(p);}
  function populateScope(){active.scope=active.doc.scopes[0];buildConditions();}
  function render(){if(!active.doc||!active.scope)return;const {scope,metrics}=active.scope;const sides=metrics.usage.sample_count;const ids=roster();if(!hashApplied){hashApplied=true;try{const h=decodeURIComponent(location.hash.slice(1));if(h&&ids.includes(h))chosen=h;}catch(_){}}if(chosen&&!ids.includes(chosen))chosen='';
    setText('tile-matches',fmt(sides/2));setText('tile-sides','参加側 '+fmt(sides));setText('tile-players',available('rank')?fmt(metrics.rank.sample_count):'未提供');setText('tile-characters',fmt(joined().length));setText('tile-characters-sub','選択欄 全'+ids.length+'キャラ中');setText('tile-ranks',available('rank')?fmt(metrics.rank.rows.length):'未提供');
    setText('period-label',jpTime(scope.period_start)+' ～ '+jpTime(scope.period_end));
    setText('info-period',jpTime(scope.period_start)+' ～ '+jpTime(scope.period_end));setText('info-observed',jpTime(active.doc.observed));setText('info-expires',jpTime(active.doc.expires));setText('info-version',scope.patch);setText('info-region',scope.region);setText('info-min',fmt(active.doc.minimum_count)+'件');
    refreshFreshness();setText('region-status','地域別データ未提供・接続保留');
    fillStrip();renderSummary();renderRank();renderRanking();renderMatchup();renderScatter();}
  function closeDialog(id){const d=$(id);if(d.open){if(d.close)d.close();else d.removeAttribute('open');}}
  let detailPage=0;
  function clearData(msg){$('detail-pager').hidden=true;setText('detail-page','—');detailPage=0;clearScatter(msg);active.doc=null;active.scope=null;chosen='';if(active.expiresTimer)clearTimeout(active.expiresTimer);setText('validity',msg);setText('data-status',msg);setText('region-status','地域別データ未提供');
    for(const id of ['tile-matches','tile-sides','tile-players','tile-characters','tile-characters-sub','tile-ranks','detail-count','select-count','info-period','info-observed','info-expires','info-version','info-region','info-min','matchup-target'])setText(id,'—');
    for(const id of ['rank-unlisted','char-summary','char-strip','matchup-low','detail-body','detail-head','matrix-table'])$(id).replaceChildren();$('char-summary').hidden=true;
    for(const id of ['rank-list','usage-list','matchup-list'])statusEmpty(id,msg);if(!mobile)setText('rank-axis-note','');for(const id of ['rank-caption','usage-subtitle','matchup-subtitle'])setText(id,msg);
    for(const id of ['rank-toggle','rank-toggle-bottom'])$(id).hidden=true;showAll=false;
    buildConditions();setText('period-label','有効な公開集計なし');for(const id of ['detail-dialog','matrix-dialog'])closeDialog(id);clearCharacter();}
  function refreshFreshness(){if(!active.doc)return;const d=active.doc,stale=Date.now()>=Date.parse(d.expires);const label=$('info-expires').previousElementSibling;if(label&&label.tagName==='DT')label.textContent=allowStalePublicAggregate?'更新遅延基準':'有効期限';const msg=(stale?'更新遅延・最終正常集計':'公開集計')+' / 観測 '+jpTime(d.observed)+' / '+(allowStalePublicAggregate?'更新遅延基準 ':'期限 ')+jpTime(d.expires);const status=stale?'更新遅延 / 最終正常集計':'公開集計 / 表示可能';if($('validity').textContent!==msg)setText('validity',msg);if($('data-status').textContent!==status)setText('data-status',status);}
  function enforceExpiry(){if(!active.doc)return false;if(!allowStalePublicAggregate&&Date.now()>=Date.parse(active.doc.expires)){clearData('データ更新待ち（期限切れ）');return false;}refreshFreshness();return true;}
  function show(id){const d=$(id);if(!d.open){if(d.showModal)d.showModal();else d.setAttribute('open','');}}

  function tableHead(labels){const tr=elt('tr');for(const label of labels)tr.append(elt('th','',label));$('detail-head').replaceChildren(tr);}
  // Design07: paginate only the large directional matchup list. Search always covers every published row.
  const detailPageSize=50;
  function pageBounds(length,page){const pages=Math.max(1,Math.ceil(length/detailPageSize));const current=Math.min(Math.max(0,page),pages-1);return {pages,current,start:current*detailPageSize,end:Math.min(length,(current+1)*detailPageSize)};}
  function renderDetails(reset=true){
    if(reset)detailPage=0;
    const q=$('detail-filter').value.trim(),body=$('detail-body');
    const fragment=document.createDocumentFragment();let rows=[];let range=null;
    $('detail-dialog').dataset.kind=detailType;
    if(detailType==='usage'||detailType==='win'){
      tableHead(['キャラクター','使用率 / 回数','勝率 / 母数','勝率順位']);
      rows=ordered(rankedRoster(),dsort).filter(r=>findName(r.id,q));
      for(const r of rows){const tr=elt('tr');for(const n of [identity(r.id),metricText(r,'usage'),metricText(r,'win'),elt('span','',r.w?.rank??'—')]){const td=elt('td');td.append(n);tr.append(td);}fragment.append(tr);}
    }else if(detailType==='missing'){
      tableHead(['キャラクター','使用率・勝率','相性']);const j=new Map(joined().map(r=>[r.id,r]));const a=new Set(sorted('matchup').map(r=>r.id[0]));
      rows=roster().filter(id=>findName(id,q)&&(!j.get(id)?.u||!j.get(id)?.w||!a.has(id)));
      for(const id of rows){const tr=elt('tr');const td=elt('td');td.append(identity(id));tr.append(td,elt('td','',j.get(id)?.u&&j.get(id)?.w?'掲載あり':'— / データなし'),elt('td','',a.has(id)?'掲載あり':'— / データなし'));fragment.append(tr);}
    }else{
      const isMatch=detailType==='matchup';tableHead(isMatch?['自キャラ → 相手','勝率','母数']:['段位','割合','人数']);
      rows=sorted(detailType).filter(r=>Array.isArray(r.id)?(chosen&&(q===chosen||q===charName(chosen))?r.id[0]===chosen:r.id.some(id=>findName(id,q))):findName(r.id,q));
      range=isMatch?pageBounds(rows.length,detailPage):null;if(range)detailPage=range.current;
      for(const r of range?rows.slice(range.start,range.end):rows){
        const tr=elt('tr'),td=elt('td'),value=elt('td','detail-right');
        if(isMatch){const pair=elt('span','detail-pair');pair.append(identity(r.id[0]),elt('span','vs-text','→'),identity(r.id[1]));td.append(pair);value.append(rateNode(r.win_rate));}
        else{td.append(imgFor(r.id,'rank'));value.textContent=pct(r.share);}
        tr.append(td,value,elt('td','detail-right',fmt(r.count??r.denominator)));fragment.append(tr);
      }
    }
    if(!rows.length){const tr=elt('tr'),td=elt('td','empty-message','該当データなし');td.colSpan=detailType==='usage'||detailType==='win'?4:3;tr.append(td);fragment.append(tr);}
    body.replaceChildren(fragment);
    const pager=$('detail-pager');pager.hidden=!range||range.pages<2;
    if(range){setText('detail-page',`${range.current+1} / ${range.pages} ページ`);$('detail-prev').disabled=range.current===0;$('detail-next').disabled=range.current>=range.pages-1;}
    setText('detail-count',fmt(rows.length)+'件'+(range&&rows.length?`（${fmt(range.start+1)}–${fmt(range.end)}件を表示）`:'')+' / '+active.scope.scope.region+' / '+jpTime(active.scope.scope.period_start)+' ～ '+jpTime(active.scope.scope.period_end));
    $('detail-sort').parentElement.hidden=!['usage','win'].includes(detailType);$('detail-sort').value=dsort;$('detail-tabs').value=detailType==='win'?'usage':detailType;
    $('detail-scroll').scrollTop=0;
  }
  function renderMatrix(){const rows=sorted('matchup'),table=$('matrix-table');table.replaceChildren();const rowIds=[...new Set(rows.map(r=>r.id[0]))],colIds=[...new Set([...joined().map(r=>r.id),...rows.flatMap(r=>r.id)])];const order=ordered(joined(),'usage').map(r=>r.id);const compare=(a,b)=>(order.indexOf(a)<0?999:order.indexOf(a))-(order.indexOf(b)<0?999:order.indexOf(b))||a.localeCompare(b);rowIds.sort(compare);colIds.sort(compare);const index=new Map(rows.map(r=>[JSON.stringify(r.id),r]));const thead=elt('thead'),head=elt('tr');head.append(elt('th','','自キャラ / 相手'));for(const id of colIds){const th=elt('th');th.append(identity(id));head.append(th);}thead.append(head);const tbody=elt('tbody');for(const id of rowIds){const tr=elt('tr',id===chosen?'sel':''),th=elt('th');th.append(identity(id));tr.append(th);for(const opp of colIds){const r=index.get(JSON.stringify([id,opp])),td=elt('td',r?(r.win_rate>=.55?'heat-high':r.win_rate<=.45?'heat-low':''):'');if(r)td.append(rateNode(r.win_rate),elt('small','','n='+fmt(r.denominator)));else td.textContent='—';tr.append(td);}tbody.append(tr);}table.append(thead,tbody);}
  async function load(){clearData('公開集計を確認中');try{const r=await fetch('./wavu/stats-snapshot.json',{mode:'same-origin',credentials:'omit',cache:'no-store',redirect:'error'});if(!r.ok)throw Error('取得不可');const cap=2*1024*1024;if(Number(r.headers.get('content-length')||0)>cap)throw Error('容量上限');const reader=r.body.getReader();let bytes=0,parts=[];while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>cap){await reader.cancel();throw Error('容量上限');}parts.push(value);}const data=new Uint8Array(bytes);let pos=0;for(const v of parts){data.set(v,pos);pos+=v.length;}const d=validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data)));if(!allowStalePublicAggregate&&Date.now()>=Date.parse(d.expires))throw Error('期限切れ');active.doc=d;populateScope();render();const remaining=Date.parse(d.expires)-Date.now();if(remaining>0)active.expiresTimer=setTimeout(enforceExpiry,Math.min(remaining+50,2147483647));}catch(_){clearData(allowStalePublicAggregate?'公開集計の取得・検証に失敗':'データ未提供・期限切れ');}}
  $('main-sort').addEventListener('change',()=>{if(enforceExpiry()){sort=$('main-sort').value;renderRanking();}});
  $('rank-sort').addEventListener('change',()=>{if(enforceExpiry()){rankSort=$('rank-sort').value;rankDesc=false;$('rank-dir').value='normal';renderRank();}});
  $('rank-dir').addEventListener('change',()=>{if(enforceExpiry()){rankDesc=$('rank-dir').value==='reverse';renderRank();}});
  for(const id of ['rank-toggle','rank-toggle-bottom'])$(id).addEventListener('click',()=>{if(enforceExpiry()){showAll=!showAll;renderRanking();if(!showAll&&id==='rank-toggle-bottom')$('rank-toggle').focus();}});
  $('char-filter').addEventListener('change',()=>{if(enforceExpiry())filterStrip();});
  $('char-strip').addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(!k||!e.target.classList.contains('rn-chip'))return;const v=[...$('char-strip').children].filter(b=>!b.hidden),i=v.indexOf(e.target),n=v[i+k];if(n){e.preventDefault();n.focus();}});
  $('char-strip').addEventListener('click',e=>{const b=e.target.closest('.rn-chip');if(b&&enforceExpiry()){setChosen(b.dataset.character);openCharacter(b.dataset.character,b);}});
  $('char-all').addEventListener('click',()=>{if(enforceExpiry()){$('char-search').value='';$('char-filter').value='all';filterStrip();setChosen('');}});
  $('char-search').addEventListener('input',()=>{if(enforceExpiry())filterStrip();});
  $('scatter-select').addEventListener('change',()=>{if(enforceExpiry())setChosen($('scatter-select').value);});
  $('scatter-mode').addEventListener('change',()=>{if(enforceExpiry()){scatterScale=$('scatter-mode').value;renderScatter();}});
  $('scatter-filter').addEventListener('change',()=>{if(enforceExpiry())renderScatter();});
  narrow.addEventListener?.('change',()=>{if(active.doc)renderScatter();});
  function switchScope(region){$('global-panel').hidden=region;$('region-box').hidden=!region;$('global-switch').setAttribute('aria-pressed',String(!region));$('legion-switch').setAttribute('aria-pressed',String(region));if(!region)enforceExpiry();}
  $('global-switch').addEventListener('click',()=>switchScope(false));$('legion-switch').addEventListener('click',()=>switchScope(true));
  $('main-search').addEventListener('input',()=>{if(enforceExpiry())renderRanking();});
  $('match-switch').addEventListener('change',()=>{if(enforceExpiry()){matchMode=$('match-switch').value;renderMatchup();}});
  for(const b of document.querySelectorAll('[data-open-detail]'))b.addEventListener('click',()=>{if(enforceExpiry()){detailType=b.dataset.openDetail;dsort=detailType==='win'?'win':'usage';$('detail-filter').value=(detailType==='matchup'&&chosen)?charName(chosen):'';renderDetails();show('detail-dialog');}});
  $('detail-tabs').addEventListener('change',()=>{if(enforceExpiry()){detailType=$('detail-tabs').value;renderDetails();}});
  $('detail-sort').addEventListener('change',()=>{if(enforceExpiry()){dsort=$('detail-sort').value;renderDetails();}});
  let detailFrame=0;function scheduleDetail(){if(detailFrame)cancelAnimationFrame(detailFrame);detailFrame=requestAnimationFrame(()=>{detailFrame=0;if($('detail-dialog').open&&enforceExpiry())renderDetails();});}
  $('detail-filter').addEventListener('input',scheduleDetail);
  for(const [id,step] of [['detail-prev',-1],['detail-next',1]])$(id).addEventListener('click',()=>{if(detailFrame){cancelAnimationFrame(detailFrame);detailFrame=0;}if(enforceExpiry()){detailPage+=step;renderDetails(false);}});
  $('matrix-open').addEventListener('click',()=>{if(enforceExpiry()){renderMatrix();show('matrix-dialog');$('matrix-table').querySelector('tr.sel')?.scrollIntoView({block:'center'});}});
  for(const [id,close] of [['detail-dialog','detail-close'],['matrix-dialog','matrix-close']]){$(close).addEventListener('click',()=>closeDialog(id));$(id).addEventListener('click',e=>{if(e.target===$(id))closeDialog(id);});}
  // Design03: original common-menu page order, native modal focus containment.
  // Do not initialize site-wide authentication, storage, theme, or external time services.
  const menu=$('a-menu-dialog'),menuTrigger=$('a-menu');
  function closeMenu(){if(menu.open)menu.close();}
  function openMenu(){if(menu.open||document.querySelector('dialog[open]'))return;menu.showModal();menuTrigger.setAttribute('aria-expanded','true');menuTrigger.setAttribute('aria-label','メニューを閉じる');(menu.querySelector('[aria-current="page"]')||$('a-menu-close')).focus({preventScroll:true});}
  menuTrigger.addEventListener('click',()=>{if(menu.open)closeMenu();else openMenu();});
  $('a-menu-close').addEventListener('click',closeMenu);
  const menuTheme=$('a-menu-theme'),menuThemes=new Set(['gold','navy','heat','steel','jade','dojo']),menuThemeKey='tekken-checksheet-theme';
  function restoreMenuTheme(){let v='gold';try{v=localStorage.getItem(menuThemeKey)||v;}catch(_){}if(!menuThemes.has(v))v='gold';menu.dataset.menuTheme=v;menuTheme.value=v;}
  restoreMenuTheme();window.addEventListener('pageshow',restoreMenuTheme);
  menuTheme.addEventListener('change',()=>{const v=menuTheme.value;if(!menuThemes.has(v))return;menu.dataset.menuTheme=v;try{localStorage.setItem(menuThemeKey,v);}catch(_){}});
  menu.addEventListener('click',e=>{const b=e.target.closest('button[data-menu-href]');if(b){const target=b.dataset.menuHref;closeMenu();if(b.dataset.go!=='analytics')location.assign(target);return;}if(e.target===menu)closeMenu();});
  menu.addEventListener('close',()=>{menuTrigger.setAttribute('aria-expanded','false');menuTrigger.setAttribute('aria-label','メニューを開く');menuTrigger.focus({preventScroll:true});});
  window.addEventListener('popstate',closeMenu);window.addEventListener('pagehide',closeMenu);
  $('a-up').addEventListener('click',()=>window.scrollTo({top:0,behavior:'auto'}));
  // Official TCLK local-zone formatting and explicit unsynchronized fallback.
  // External sync is deliberately not imported: current CSP allows self only.
  const clockFmt=new Intl.DateTimeFormat('ja-JP',{year:'numeric',month:'numeric',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  function clockParts(now){const g=Object.fromEntries(clockFmt.formatToParts(now).map(p=>[p.type,p.value]));const offset=-now.getTimezoneOffset(),abs=Math.abs(offset);const zone=clockFmt.resolvedOptions().timeZone==='Asia/Tokyo'?'JST':'UTC'+(offset<0?'-':'+')+Math.floor(abs/60)+(abs%60?':'+String(abs%60).padStart(2,'0'):'');return {date:mobile?`${g.month}/${g.day}（${g.weekday}）`:`${g.year}年${g.month}月${g.day}日 ${g.weekday}曜日`,time:`${g.hour}:${g.minute}:${g.second}`,zone};}
  function clock(){const c=clockParts(new Date()),[h,m,s]=c.time.split(':');setText('a-clock-date',c.date);setText('a-clock-h',h);setText('a-clock-m',m);setText('a-clock-s',(mobile?':':'')+s);if(!mobile)setText('a-clock-zone',c.zone);$('tclk').title='端末時計（外部時刻同期なし）';}
  let clockTimer;function clockLoop(){clearTimeout(clockTimer);if(document.hidden)return;clock();clockTimer=setTimeout(clockLoop,1000-Date.now()%1000+8);}
  clockLoop();document.addEventListener('visibilitychange',clockLoop);window.addEventListener('pageshow',clockLoop);window.addEventListener('pagehide',()=>clearTimeout(clockTimer));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)enforceExpiry();});window.addEventListener('pageshow',()=>enforceExpiry());load();
})();
