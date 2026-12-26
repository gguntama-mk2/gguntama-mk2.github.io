/* PROJECT T Analytics 01 — isolated read-only dashboard. No external match-data API calls, no persistence. */
(() => {
  'use strict';const ptNoW=s=>String(s==null?'':s).replace(/Wavu\s+Wank/gi,'公開の対戦記録').replace(/https?:\/\/wank\.wavu\.wiki\S*/gi,'').replace(/Wavu\s*/gi,'').trim();
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Number(n).toLocaleString('ja-JP');
  const pct = (n) => (100 * n).toFixed(2) + '%';
  const jpTime = (s) => s==null?'未収録':new Date(s).toLocaleString('ja-JP', {timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}) + ' JST';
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
  const fullDayWavuRequests = n => Number.isInteger(n) && (n === 124 || n === 125);
  const allowedWavuRequests = n => Number.isInteger(n) && ((n >= 1 && n <= 6) || fullDayWavuRequests(n));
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
    const fullDay = fullDayWavuRequests(doc.requests), periods = new Set();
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
  function available(k){const m=rankView()?.metrics?.[k];return m?.status==='AVAILABLE_AGGREGATE'?m:null;}
  const sortedCache=new WeakMap();
  function sorted(k){const m=available(k);if(!m)return [];if(!sortedCache.has(m))sortedCache.set(m,[...m.rows].sort((a,b)=>(b.share??b.win_rate)-(a.share??a.win_rate)));return sortedCache.get(m);}
  function statusEmpty(id,text){const n=$(id);n.replaceChildren(elt('li','empty-message',text));}
  const mobile=document.documentElement.dataset.ptVariant==='m';
  const narrow=window.matchMedia('(max-width:740px)');
  let sort='usage',dsort='usage',matchMode='desc',chosen='',detailType='usage',showAll=false,rankSort='order',rankDesc=false;
  const jp={ALISA:'アリサ',ANNA:'アンナ','ARMOR KING':'アーマーキング',ASUKA:'飛鳥',AZUCENA:'アズセナ',BOB:'ボブ',BRYAN:'ブライアン',CLAUDIO:'クラウディオ',CLIVE:'クライヴ','DEVIL JIN':'デビル仁',DRAGUNOV:'ドラグノフ',EDDY:'エディ',FAHKUMRAM:'ファーカムラム',FENG:'フェン',HEIHACHI:'平八',HWOARANG:'ファラン','JACK-8':'ジャック8',JIN:'仁',JUN:'準',KAZUYA:'一八',KING:'キング',KUMA:'クマ',KUNIMITSU:'州光',LARS:'ラース',LAW:'ロウ',LEE:'リー',LEO:'レオ',LEROY:'リロイ',LIDIA:'リディア',LILI:'リリ',MIARY_ZO:'ミアリズ','MIARY ZO':'ミアリズ',NINA:'ニーナ',PANDA:'パンダ',PAUL:'ポール',RAVEN:'レイヴン',REINA:'麗奈','ROGER JR.':'ロジャーJr',SHAHEEN:'シャヒーン',STEVE:'スティーブ',VICTOR:'ヴィクター',XIAOYU:'シャオユウ',YOSHIMITSU:'吉光','YUJIRO HANMA':'範馬勇次郎',ZAFINA:'ザフィーナ'};
  const charName=id=>Object.prototype.hasOwnProperty.call(jp,id)?jp[id]:id;
  const findName=(id,q)=>String(id).toLowerCase().includes(q.toLowerCase())||charName(id).includes(q)||(id==='YUJIRO HANMA'&&'範馬勇次郎'.includes(q))||(id==='ROGER JR.'&&('ロジャーJr.'.toLowerCase().includes(q.toLowerCase())||'ロジャージュニア'.includes(q)));
  // NF05.1: skip redundant sorting; compare the complete ordered input so late
  // image-map additions, metric changes and transient rank views stay correct.
  let rosterInput=null,rosterOrder=null;
  function roster(){
    const ids=[...new Set([...Object.keys(window.PT_STAT_EYES||{}),...sorted('usage').map(r=>r.id),...sorted('win').map(r=>r.id)])];
    if(!rosterInput||ids.length!==rosterInput.length||ids.some((id,i)=>id!==rosterInput[i])){
      rosterInput=ids;rosterOrder=ids.slice().sort((a,b)=>a.localeCompare(b,'en'));
    }
    return rosterOrder.slice();
  }
  const joinCache=new WeakMap();
  function joined(){const view=rankView();if(!view)return [];if(joinCache.has(view))return joinCache.get(view);const u=sorted('usage'),w=sorted('win'),wm=new Map(w.map((r,i)=>[r.id,{...r,rank:i+1}])),um=new Map(u.map((r,i)=>[r.id,{...r,rank:i+1}]));const rows=[...new Set([...um.keys(),...wm.keys()])].map(id=>({id,u:um.get(id),w:wm.get(id)}));joinCache.set(view,rows);return rows;}
  function rankedRoster(){const map=new Map(joined().map(r=>[r.id,r]));return roster().map(id=>map.get(id)||{id});}
  function ordered(rows,k){return [...rows].sort((a,b)=>k==='name'?charName(a.id).localeCompare(charName(b.id),'ja')||a.id.localeCompare(b.id,'en'):(k==='win'?(b.w?.win_rate??-1)-(a.w?.win_rate??-1):k==='count'?(b.w?.denominator??-1)-(a.w?.denominator??-1):(b.u?.share??-1)-(a.u?.share??-1))||a.id.localeCompare(b.id,'en'));}
  function rateNode(v,partial=false){if(v==null)return elt('span','neutral','—');const shown=Number((100*v).toFixed(2));return elt('strong',shown>50?'positive':shown<50?'negative':'neutral',(shown>50?'▲ ':shown<50?'▼ ':'= ')+pct(v)+(partial?'（掲載分）':''));}
  function identity(id){const n=imgFor(id,'char');n.title=charName(id);return n;}
  function meter(v,win=false,max=1){const s=elt('span','a-meter'+(win?' a-winmeter':''));const bar=elt('progress');bar.max=max;bar.value=v;bar.setAttribute('aria-label',(win?'勝率 ':'使用率 ')+pct(v)+' / 軸上限 '+pct(max));s.append(bar);return s;}
  function metricText(r,k){const d=elt('div','a-metric');const w=k==='win',m=w?r.w:r.u;if(!m){d.append(elt('span','neutral',selectedRank?rankMissingText(k):'未収録'));return d;}if(w)d.append(rateNode(m.win_rate,m.partial));else d.append(elt('strong','',usageLabel(m)));d.append(elt('small','',w?'勝敗確定 '+fmt(m.denominator)+'回':fmt(m.count)+'回'+publicationMark(m)));return d;}
  // ---- all-rank distribution: every observed rank individually, unlisted people shown apart.
  const rankOrder=Object.keys(window.PT_STAT_RANK_IMAGES||{});
  const rankPos=id=>{const i=rankOrder.indexOf(id);return i<0?9999:i;};
  function renderRank(){
    const list=$('rank-list'),un=$('rank-unlisted');list.replaceChildren();un.replaceChildren();const m=available('rank');
    if(!m){const message=selectedRank&&active.scope?.metrics.rank.rows.length?'対象段位の人数は未掲載（母数不足・未収録）':'段位データ未提供';statusEmpty('rank-list',message);setText('rank-caption',message);if(!mobile)setText('rank-axis-note','');un.hidden=true;return;}
    const rows=[...sorted('rank')];
    rows.sort((a,b)=>rankSort==='order'?rankPos(a.id)-rankPos(b.id)||a.id.localeCompare(b.id,'ja'):b.share-a.share||rankPos(a.id)-rankPos(b.id));
    if(rankDesc)rows.reverse();
      const byId=new Map(rows.map(r=>[r.id,r]));
      const known=rankOrder.length>0;
      let ids;
      if(selectedRank){
        ids=rankSort==='order'?[...rankGroups.get(selectedRank)]:[...rows.map(r=>r.id),...rankGroups.get(selectedRank).filter(id=>!byId.has(id))];
        if(rankSort==='order'&&rankDesc)ids.reverse();
      }else if(rankSort==='order'&&known){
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
        li.append(track,imgFor(id,'rank'),elt('small','rk-cnt',r?formatRankPeople(r.count):'未掲載'));
        li.title=id+'：'+(r?formatRankPeople(r.count)+'／'+pct(r.share):'個別集計未掲載');
        list.append(li);
      }
      setText('rank-axis-note','棒の上限 '+pct(max)+' ／ 左から右へ横スクロールできます。未掲載の段位は0を意味しません。');
    }else{
      const max=Math.max(.05,...rows.map(r=>r.share));
      for(const id of ids){const r=byId.get(id),li=elt('li','rn-rk'+(r?'':' rk-unobserved'));li.append(imgFor(id,'rank'),elt('strong','rk-pct',r?pct(r.share):'—'),elt('small','rk-cnt',r?formatRankPeople(r.count):'未掲載'));if(r)li.append(meter(r.share,false,max));else li.append(elt('span','rk-na-mobile','個別集計未掲載'));list.append(li);}
    }
    const listed=rows.reduce((a,r)=>a+r.count,0),other=m.sample_count-listed;
    setText('rank-caption',selectedRank?rankLabel()+'・掲載 '+formatRankPeople(listed)+' / 全段位の観測 '+formatRankPeople(m.sample_count)+'に対する割合'+(isMultiDayRank()?'（延べ人数）':''):rows.length+'段位・掲載 '+formatRankPeople(listed)+' / 観測 '+formatRankPeople(m.sample_count)+'（'+pshortRank()+'）');
    un.hidden=!!selectedRank||other<=0;if(!un.hidden)un.textContent='未掲載・未分類 '+formatRankPeople(other)+'（'+pct(other/m.sample_count)+'）：人数が少ない段位などで、既知の段位には振り分けていません。';
  }
  // ---- character selector (built once per data load; selection only toggles state)
  // Analytics_Character01 — reads only the validated active scope.
  let characterDialog = null, characterId = '', characterTrigger = null, characterFrame = 0;
  const characterPairs = new WeakMap();
  function characterPairMap(){
    const scope=rankView();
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
    const rows=elt('ol','ac-rows');rows.id='ac-rows';comparison.append(tools,count,rows,elt('p','ac-note','自キャラ側の勝率。母数は勝敗確定参加回数。未掲載は0%ではありません。ミラーは両側を数えます。'));
    const extra=elt('div');extra.id='ac-extra';
    const info=acSection('集計情報');const details=elt('dl','ac-info');details.id='ac-info';const credits=elt('details','ac-note');credits.append(elt('summary','','出典'));const credit=elt('p');credit.id='ac-source';credits.append(credit);info.append(details,credits);
    scroll.append(globalRankControl(),panelPeriodControl('キャラクター総合統計',true),hero,summary,comparison,extra,info);d.append(header,nav,scroll);document.body.append(d);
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
      li.append(name);if(x.r){li.append(meter(x.r.win_rate,true),rateNode(x.r.win_rate,x.r.partial),elt('small','ac-den',selectedRank?pairCounts(x.r):fmt(x.r.denominator)+'回'));}
      else li.append(elt('span','ac-unavailable',selectedRank?rankMissingText('matchup'):'未掲載（母数不足・未収録等）'));frag.append(li);
    }
    if(!rows.length)frag.append(elt('li','ac-note','該当する相性がありません。'));
    $('ac-rows').replaceChildren(frag);$('ac-count').textContent=`表示 ${rows.length}/${ids.length}キャラ・掲載 ${pairs.size}組・最小母数 ${fmt(active.doc.minimum_count)}回`;
  }
  function acChoose(id){
    if(!enforceExpiry()||!roster().includes(id))return;
    characterId=id;$('ac-select').value=id;updatePeriodTitles();
    const r=joined().find(x=>x.id===id)||{},u=r.u,w=r.w,na=selectedRank?rankMissingText():'未収録',winNA=selectedRank?rankMissingText('win'):na;
    $('ac-hero').replaceChildren(identity(id));
    $('ac-metrics').replaceChildren(acMetric('使用率',u?usageLabel(u):na),acMetric('使用順位',u?u.rank+'位'+publicationMark(u):na),acMetric('使用回数',u?fmt(u.count)+'回'+publicationMark(u):na),acMetric('勝率',w?rateNode(w.win_rate,w.partial):winNA),acMetric('勝率順位',w?w.rank+'位'+publicationMark(w):winNA),acMetric('勝率の母数',w?fmt(w.denominator)+'回'+publicationMark(w):winNA));
    const d=active.doc,s=active.scope.scope,denominator=selectedRank?rankView().denominator:active.scope.metrics.usage.sample_count;
    const info=[['集計期間',jpTime(s.period_start)+' ～ '+jpTime(s.period_end)],['最終観測',d.periodMeta?'元観測日時未収録':jpTime(d.observed)],[d.periodMeta?'表示期限':allowStalePublicAggregate?'更新遅延基準':'有効期限',d.periodMeta?'なし':jpTime(d.expires)],['対象','ランクマッチ / '+(selectedRank?rankLabel():s.rank_scope)],['バージョン',s.patch],['地域',s.region],['使用率母数',denominator===null?'未提供':fmt(denominator)+'回'],['最小母数',fmt(d.minimum_count)+'回'],['範囲',ptNoW(d.scope_note)||'公開リプレイ観測統計。悉皆調査ではありません。']];
    if(selectedRank)info.push(['段位別集計',$('global-rank-status').textContent]);
    $('ac-info').replaceChildren(...info.map(([k,v])=>{const div=elt('div');div.append(elt('dt','',k),elt('dd','',v));return div;}));
    setText('ac-source',[ptNoW(d.source),/wavu/i.test(d.source_url||'')?'':d.source_url].filter(Boolean).join(' / '));
    acRenderPairs();acRenderExtended();$('ac-scroll').scrollTop=0;
  }
  function acStep(step){if(!enforceExpiry())return;const ids=roster(),i=ids.indexOf(characterId);if(ids.length)acChoose(ids[(i+step+ids.length)%ids.length]);}
  function openCharacter(id,trigger){
    if(!enforceExpiry()||!roster().includes(id)||document.querySelector('dialog[open]'))return;
    const d=acEnsure();syncPanelPeriods();if(typeof d.showModal!=='function')return;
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
  function acExtension(scope=active.scope,doc=active.doc){
    if(!scope||!doc)return null;
    if(acExtCache.has(scope))return acExtCache.get(scope);
    let out=null;
    try{
      const d=scope.character_detail,m=scope.metrics,min=doc.minimum_count,sides=m.usage.sample_count;
      const ok=v=>{if(!v)throw Error('invalid character detail');};
      const shape=(x,n)=>Array.isArray(x)&&x.length<=50000&&x.every(r=>Array.isArray(r)&&r.length===n);
      const num=x=>Number.isInteger(x)&&x>=0&&x<=sides;
      const add=(map,k,v)=>map.set(k,(map.get(k)||0)+v);
      const pair=(...x)=>JSON.stringify(x);
      const names=x=>validName(x);
      if(!d)throw Error('not supplied');
      ok(Object.keys(d).sort().join(',')==='matchup_rows,rank_rows,rank_status,rank_totals,schema,totals'&&d.schema==='character-detail/1'&&['AVAILABLE','LIMIT_REACHED','SIZE_LIMIT','MATCHUP_LIMIT_REACHED','MATCHUP_SIZE_LIMIT'].includes(d.rank_status));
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
      ok(d.rank_status==='AVAILABLE'||(!pairs.size&&(['MATCHUP_LIMIT_REACHED','MATCHUP_SIZE_LIMIT'].includes(d.rank_status)||(!rt.size&&!cr.size))));out={totals,rt,byChar,byRankPair,rankSum,status:d.rank_status};
    }catch(_){out=null;}
    acExtCache.set(scope,out);return out;
  }

  const rankGroups = new Map([
    ['入門生～天龍', ['入門生','初段','二段','勇士','策士','闘士','餓狼','荒鷲','猛象','剛拳','邪拳','戒拳','修羅','羅刹','羅傑','臥龍','真龍','天龍']],
    ['拳帝～武神', ['拳帝','炎帝','戦帝','風神','雷神','鬼神','武神']],
    ['鉄拳王～鉄拳神極', ['鉄拳王','鉄拳覇王','鉄拳神','鉄拳神極']],
    ['破壊神～破壊神弐', ['破壊神','破壊神壱','破壊神弐']],
    ...['破壊神参','破壊神肆','破壊神伍','破壊神陸','破壊神漆','破壊神∞'].map(rank=>[rank,[rank]]),
  ]);
  let selectedRank='';
  const rankViews=new WeakMap();
  const rankLabel=()=>selectedRank||'全段位';
  const rankMetric=(rows,sample_count,status='NOT_PROVIDED')=>({
    rows,sample_count,status:rows.length?'AVAILABLE_AGGREGATE':status,
  });
  const rankMissingText=(metric='usage')=>{
    const status=rankView()?.metrics[metric]?.status;
    return status==='LOADING'?'読み込み中':status==='INSUFFICIENT_SAMPLE'?'母数不足':status==='NOT_PROVIDED'?'未提供':status==='UNVERIFIED'?'取得・検証不可':'未掲載（母数不足・未収録）';
  };

  function rankAggregate(scope,source,extension,ranks,minimum,unavailable='NOT_PROVIDED'){
    const selected=new Set(ranks),raw=scope.metrics;
    // Player counts are last-observed ranks, separate from the rank at each match.
    const distribution=rankMetric(raw.rank.rows.filter(row=>selected.has(row.id)),raw.rank.sample_count);
    const empty=status=>({metrics:{rank:distribution,usage:rankMetric([],0,status),win:rankMetric([],0,status),
      matchup:rankMetric([],0,status)},denominator:null,extension:null});
    if(!extension)return empty(source?.character_detail?'UNVERIFIED':unavailable);
    if(!['AVAILABLE','MATCHUP_LIMIT_REACHED','MATCHUP_SIZE_LIMIT'].includes(extension.status))return empty('NOT_PROVIDED');

    const {rt,rankSum,byChar,byRankPair,totals}=extension;
    const recordedSides=[...rt.values()].reduce((sum,count)=>sum+count,0);
    const allRanksKnown=recordedSides===source.metrics.usage.sample_count;
    // 内訳が提供されている日に載っていない段位は、参加30回未満。残りの段位まで未提供にはしない。
    const denominator=ranks.reduce((sum,rank)=>sum+(rt.get(rank)||0),0);
    const usage=[],win=[],matchup=[];
    for(const [id,allRows] of byChar){
      const indexed=new Map(allRows.map(([rank,wins,losses])=>[rank,[wins,losses]]));
      const rows=allRows.filter(([rank])=>selected.has(rank));
      if(!rows.length)continue;
      const wins=rows.reduce((sum,row)=>sum+row[1],0);
      const losses=rows.reduce((sum,row)=>sum+row[2],0);
      const count=wins+losses;
      const characterComplete=allRows.reduce((sum,row)=>sum+row[1]+row[2],0)===totals.get(id).reduce((a,b)=>a+b);
      const partial=!characterComplete&&ranks.some(rank=>
        !indexed.has(rank)&&!(rt.has(rank)?(rankSum.get(rank)||0)===rt.get(rank):allRanksKnown));
      if(count>=minimum){
        if(denominator!==null&&denominator>=minimum)usage.push({id,count,share:count/denominator,partial});
        win.push({id,denominator:count,wins,losses,win_rate:wins/count,partial});
      }
      if(extension.status!=='AVAILABLE')continue;
      const opponents=new Map(),residualRanks=new Set();
      for(const [rank,w,l] of rows){
        const matches=byRankPair.get(JSON.stringify([id,rank]))||[];
        if(matches.reduce((sum,row)=>sum+row[1]+row[2],0)<w+l)residualRanks.add(rank);
        for(const [opponent,won,lost] of matches){
          if(!opponents.has(opponent))opponents.set(opponent,{wins:0,losses:0,ranks:new Set()});
          const item=opponents.get(opponent);
          item.wins+=won;item.losses+=lost;item.ranks.add(rank);
        }
      }
      for(const [opponent,item] of opponents){
        const n=item.wins+item.losses;
        if(n<minimum)continue;
        const incomplete=partial||[...residualRanks].some(rank=>!item.ranks.has(rank));
        matchup.push({id:[id,opponent],denominator:n,wins:item.wins,losses:item.losses,
          win_rate:item.wins/n,partial:incomplete});
      }
    }
    const status='INSUFFICIENT_SAMPLE';
    return {denominator,extension,metrics:{rank:distribution,usage:rankMetric(usage,denominator,status),
      win:rankMetric(win,denominator,status),matchup:rankMetric(matchup,denominator,
        extension.status==='AVAILABLE'?status:'NOT_PROVIDED')}};
  }

  // RankBlocks01: 選んだ期間ちょうどの段位別集計。段位を選んだとき（またはキャラ詳細を開いたとき）だけ読む。
  const rankBlockStates=new WeakMap();let rankBlockIndex=null;
  const rankGroupOf=rank=>[...rankGroups.values()].findIndex(ranks=>ranks.includes(rank));
  async function rankBlockLoad(doc,signal){
    const E=window.PT_PERIOD7_ENGINE;if(typeof E?.rankLoad!=='function')throw Error('RANK_ENGINE');
    const wanted=new Set(doc.scopes.flatMap(x=>x.periodDays));
    const got=await E.rankLoad(doc.periodMeta.first,doc.periodMeta.anchor,{index:rankBlockIndex,signal,fetcher:(url,opts)=>fetch(url,{...opts,mode:'same-origin',signal})});
    rankBlockIndex=got.index;const patches=got.patches,have=new Set(got.days),latest=dailyEndDay(pstate.latest);
    // まとまりへ入る前の新しい日は、公開済みの日次から補う。
    for(const day of [...wanted].filter(d=>!have.has(d)&&(d===latest||archivedRankDays.has(d))).sort().slice(-31)){
      const daily=day===latest?pstate.latest:await readArchivedRankDay(day);if(signal?.aborted)throw Error('PERIOD_ABORTED');
      for(const source of daily?.scopes||[]){
        if(!acExtension(source,daily))continue;
        let extra;try{extra=E.rankFromDetail(day,source.metrics.usage.sample_count,source.character_detail,got.index,rankGroupOf);}catch(_){continue;}
        const prior=patches.get(source.scope.patch);patches.set(source.scope.patch,prior?E.rankCombine([prior,extra],got.index.ranks.length):extra);
      }
    }
    const result=new WeakMap();
    for(const scope of doc.scopes){
      const parts=scope.combined?[...patches.values()]:[patches.get(scope.scope.patch)].filter(Boolean);if(!parts.length)continue;
      const all=E.rankCombine(parts,got.index.ranks.length,scope.combined===true);if(!all.days.every(d=>scope.periodDays.includes(d)))throw Error('RANK_SCOPE_DAYS');
      if(all.days.length===scope.periodDays.length&&all.sides!==scope.metrics.usage.sample_count)throw Error('RANK_SCOPE_TOTAL');
      result.set(scope,all);
    }
    return result;
  }
  function ensureRankBlocks(doc=active.doc){
    if(!doc?.periodMeta||rankBlockStates.has(doc))return;
    const state={status:'LOADING',scopes:null},controller=new AbortController(),timer=setTimeout(()=>controller.abort(),90000);rankBlockStates.set(doc,state);
    rankBlockLoad(doc,controller.signal).then(scopes=>{state.scopes=scopes;state.status='READY';},()=>{state.status='FAILED';}).finally(()=>{
      clearTimeout(timer);for(const scope of doc.scopes)rankViews.delete(scope);
      if(active.doc!==doc)return;
      if(selectedRank)refreshRankSelection();else if(characterDialog?.open&&roster().includes(characterId))acRenderExtended();
    });
  }
  function rankBlockView(scope,rank){
    const state=rankBlockStates.get(active.doc),acc=state?.scopes?.get(scope),ranks=rankGroups.get(rank);
    const distribution=rankMetric(scope.metrics.rank.rows.filter(row=>ranks.includes(row.id)),scope.metrics.rank.sample_count);
    if(!acc){const status=state?.status==='LOADING'?'LOADING':state?.status==='FAILED'?'UNVERIFIED':'NOT_PROVIDED',none=()=>rankMetric([],0,status);return {denominator:null,extension:null,metrics:{rank:distribution,usage:none(),win:none(),matchup:none()}};}
    return {...rankAccView(acc,rank,active.doc.minimum_count,distribution),coverage:{days:acc.days,total:scope.periodDays.length}};
  }
  function rankAccView(acc,rank,minimum,distribution){
    const v=window.PT_PERIOD7_ENGINE.rankGroupView(acc,rankGroups.get(rank),[...rankGroups.keys()].indexOf(rank),rankBlockIndex,minimum),enough=v.denominator>=minimum;
    const metric=rows=>rankMetric(enough?rows:[],v.denominator,'INSUFFICIENT_SAMPLE');
    return {denominator:v.denominator,shortDays:v.shortDays,extension:{status:'AVAILABLE',byChar:v.byChar},metrics:{rank:distribution,usage:metric(v.usage),win:metric(v.win),matchup:metric(v.matchup)}};
  }
  function rankView(){
    const scope=active.scope,doc=active.doc;
    if(!scope||!selectedRank)return scope;
    if(!rankViews.has(scope))rankViews.set(scope,new Map());
    const cache=rankViews.get(scope);
    if(!cache.has(selectedRank)){
      if(doc.periodMeta){ensureRankBlocks(doc);const view=rankBlockView(scope,selectedRank);if(!view.extension)return view;cache.set(selectedRank,view);return view;}
      cache.set(selectedRank,rankAggregate(scope,scope,acExtension(scope,doc),rankGroups.get(selectedRank),doc.minimum_count));
    }
    return cache.get(selectedRank);
  }

  const publicationMark=row=>row?.partial?'（掲載分）':'';
  const usageLabel=row=>(row.partial?'下限 ':'')+pct(row.share);
  function pairCounts(row){
    const counts=matrixWinLoss(row);
    return counts?'勝 '+fmt(counts[0])+' / 敗 '+fmt(counts[1])+' / 母数 '+fmt(row.denominator)+publicationMark(row):'母数 '+fmt(row.denominator)+'回';
  }

  const rankControlLabel='集計対象段位';
  function refreshRankSelection(){
    trendReset();
    render();
    if(characterDialog?.open)acChoose(characterId);
    if($('detail-dialog').open)renderDetails();
    if(matrixWizardReady())matrixWizardRender();
  }
  function globalRankControl(){
    const label=elt('label','cond');
    const select=acSelect(rankControlLabel, [['','全段位'],...[...rankGroups.keys()].map(rank=>[rank,rank])]);
    select.dataset.globalRank='';select.value=selectedRank;
    select.addEventListener('change',()=>{
      if(!enforceExpiry()){select.value=selectedRank;return;}
      selectedRank=select.value;
      refreshRankSelection();
    });
    label.append(elt('span','',rankControlLabel),select);
    return label;
  }

  function rankCoverageText(view=rankView()){
    const c=view?.coverage;
    return selectedRank&&c?'段位の内訳 '+c.days.length+'/'+c.total+'日':'';
  }
  function syncRankControls(){
    for(const select of document.querySelectorAll('[data-global-rank]'))select.value=selectedRank;
    const note=$('global-rank-status');
    if(!note)return;
    if(!selectedRank){
      if(note.textContent)note.textContent='';
      return;
    }
    const view=rankView();
    if(!view?.extension){
      note.textContent=rankLabel()+' / 段位×キャラ：'+rankMissingText()+'。段位分布は公開値を使用。';
      return;
    }
    const denominator=view.denominator,coverage=view.coverage,missing=coverage?coverage.total-coverage.days.length:0;
    note.textContent=rankLabel()+'の集計 / 参加回数 '+(denominator<active.doc.minimum_count?rankMissingText():fmt(denominator)+'回')+(coverage?' / 選んだ期間の '+coverage.days.length+'/'+coverage.total+'日を集計':'')+
      (missing>0?'（残り'+missing+'日は段位の内訳が未収録）':'')+(view.shortDays?' / 参加30回未満の'+view.shortDays+'日は含みません':'')+
      '。使用率はこの段位帯の参加回数に占める割合。「掲載分」は、30回未満の組合せを除いた値です。';
  }

  const archivedRankDays=new Map([
    ['2026-12-06',{bytes:661525,sha256:'95ffa95310450e9aac3edd783a0df24d4ab2c6e27443f21bcbf0034dea2a69be'}],
    ['2026-12-07',{bytes:618621,sha256:'3c6d1b1a910f1e88f52b032f2c1f762e8993dce2b25f4cf1edb9a59588829ca9'}],
    ['2026-12-08',{bytes:615635,sha256:'02e2722427f241cb98794c1ac12acb72331433da5a05d12e3c30dd9fcebbc0b2'}],
    ['2026-12-09',{bytes:615859,sha256:'146676fde208a86465d7d845331505c9fb884b76d68e187fc157e5cdfa936405'}],
    ['2026-12-11',{bytes:618984,sha256:'01eae8d6c906db0adf686c2ce4b03c10c04c41c32d342f37ea19202e574b01bc'}],
  ]);
  function mergeRankHistoryIndex(value,pins,validDate){
  const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const exact=(v,keys)=>isObject(v)&&Object.keys(v).sort().join(',')===keys;
  if(!exact(value,'entries,schema')||value.schema!=='project-t-rank-history/1'||!isObject(value.entries)||Object.keys(value.entries).length>4096)return null;
  const merged=new Map(pins);
  for(const [day,entry] of Object.entries(value.entries)){
    if(!validDate(day)||!exact(entry,'bytes,sha256')||!Number.isSafeInteger(entry.bytes)||entry.bytes<1||entry.bytes>2*1024*1024||typeof entry.sha256!=='string'||!/^[0-9a-f]{64}$/.test(entry.sha256))return null;
    const prior=merged.get(day);
    if(prior&&(prior.bytes!==entry.bytes||prior.sha256!==entry.sha256))return null;
    merged.set(day,entry);
  }
  return merged;
}
  async function refreshRankHistoryIndex(signal){
    try{
      const value=await periodRead('index.json',INDEX_CAP,signal,null,false,'./wavu/rank-history/');
      if(signal?.aborted)return false;
      const merged=mergeRankHistoryIndex(value,archivedRankDays,pdate);
      if(!merged)return false;
      for(const [day,entry] of merged)archivedRankDays.set(day,entry);
      return true;
    }catch(_){return false;}
  }
  const rankDayArchive=new Map(),rankDayRequests=new Map(),rankDayFailures=new Set();
  async function readArchivedRankDay(date){
    const expected=archivedRankDays.get(date);
    if(!expected)return null;
    if(rankDayArchive.has(date))return rankDayArchive.get(date);
    if(rankDayRequests.has(date))return rankDayRequests.get(date);
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
    const request=periodRead(date+'.json',PERIOD_CAP,controller.signal,expected,false,'./wavu/rank-history/')
      .then(validate).then(doc=>{
        if(dailyEndDay(doc)!==date)throw Error('RANK_ARCHIVE_DAY');
        rankDayArchive.set(date,doc);rankDayFailures.delete(date);return doc;
      }).catch(()=>{
        rankDayFailures.add(date);return null;
      }).finally(()=>{clearTimeout(timeout);rankDayRequests.delete(date);});
    rankDayRequests.set(date,request);return request;
  }
  function acHistory(){
    const scope=active.scope,doc=active.doc;if(!scope||!doc)return [];
    if(acHistoryCache.has(scope))return acHistoryCache.get(scope);
    const result=[];const current=Date.parse(scope.scope.period_end),day=86400000,min=doc.minimum_count;
    try{
      const ok=v=>{if(!v)throw Error('invalid history');};
      ok(!doc.periodMeta&&fullDayWavuRequests(doc.requests)&&min===30&&scope.scope.region==='地域情報なし（全件）'&&scope.scope.rank_scope==='全段位（期間内試合）'&&Array.isArray(doc.history)&&doc.history.length<=14&&new Date(current).toISOString().slice(11,19)==='13:20:00');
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
    const frag=document.createDocumentFragment();for(const id of ids){const li=elt('li','ac-row'),x=map.get(id);li.append(identity(id));if(x){const [w,l]=x,n=w+l;li.append(meter(w/n,true),rateNode(w/n),elt('small','ac-den',fmt(n)+'回'));}else li.append(elt('span','ac-unavailable','未掲載'));frag.append(li);}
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
  function acPeriodExtension(){
    ensureRankBlocks();const state=rankBlockStates.get(active.doc),acc=state?.scopes?.get(active.scope),win=active.scope.metrics.win.rows;
    const totals=new Map(win.map(r=>{const w=Math.round(r.denominator*r.win_rate);return [r.id,[w,r.denominator-w]];}));
    if(!acc)return {status:state?.status==='LOADING'?'LOADING':'NOT_PROVIDED',totals,rt:new Map(),byChar:new Map()};
    const names=rankBlockIndex.ranks,byChar=new Map();
    for(const [k,[w,l]] of acc.rows){const cut=k.indexOf('|'),id=k.slice(cut+1);if(!byChar.has(id))byChar.set(id,[]);byChar.get(id).push([names[Number(k.slice(0,cut))],w,l]);}
    return {status:'MATCHUP_SIZE_LIMIT',period:true,totals,rt:new Map(names.map((r,i)=>[r,acc.ranks[i]])),byChar,byRankPair:new Map()};
  }
  function acRenderExtended(){
    if(selectedRank){
      const host=$('ac-extra'),record=joined().find(row=>row.id===characterId)?.w,summary=acSection('勝敗内訳');
      const cards=elt('div','ac-metrics'),mark=publicationMark(record),missing=rankMissingText('win');
      cards.append(acMetric('勝利回数',record?fmt(record.wins)+mark:missing),acMetric('敗北回数',record?fmt(record.losses)+mark:missing));
      summary.append(cards);
      const trend=acSection(detailPeriodKind()==='day'?'日別推移・前日比':'期間内の日別推移'),plot=elt('div');
      trend.append(plot);host.replaceChildren(summary,trend);
      drawCharacterRankTrend(plot);return;
    }
    const host=$('ac-extra');host.replaceChildren();const ext=active.doc.periodMeta?acPeriodExtension():acExtension(),r=joined().find(x=>x.id===characterId),total=ext?.totals.get(characterId);
    const count=acSection('勝敗内訳');const cards=elt('div','ac-metrics');cards.append(acMetric('勝利回数',total?fmt(total[0]):'未収録'),acMetric('敗北回数',total?fmt(total[1]):'未収録'),acMetric('引き分け','集計対象外'));count.append(cards,elt('p','ac-note','勝敗確定ランクマッチのみ。同キャラ対戦では両側を計上。'));host.append(count);
    const ranks=acSection('キャラクター別段位分布・段位別使用率・勝率');const rankRows=ext?.byChar.get(characterId)||[];
    if(!ext||!['AVAILABLE','MATCHUP_LIMIT_REACHED','MATCHUP_SIZE_LIMIT'].includes(ext.status)||!rankRows.length){ranks.append(elt('p','ac-note',ext?.status==='SIZE_LIMIT'?'容量上限により段位別集計は未掲載。':ext?.status==='LIMIT_REACHED'?'集計上限により段位別集計は未掲載。':ext?.status==='LOADING'?'段位別の集計を読み込み中…':'キャラ別段位データは未提供、または母数不足です。'));}
    else{
      const list=elt('ol','ac-rows ac-rank-rows');const sortedRanks=[...rankRows].sort((a,b)=>rankPos(a[0])-rankPos(b[0])||a[0].localeCompare(b[0],'ja'));
      ranks.append(elt('p','ac-note','対戦時の自キャラ側段位による参加回数分布（プレイヤー人数ではありません）。分布＝該当段位の参加回数÷自キャラ全参加回数、使用率＝該当キャラ参加回数÷同段位全参加回数。段位不明・母数不足は非掲載。'));
      for(const [rank,w,l] of sortedRanks){const n=w+l,li=elt('li','ac-rank-row');li.append(imgFor(rank,'rank'),acMetric('参加回数',fmt(n)),acMetric('分布',r?.u? pct(n/r.u.count):'—'),acMetric('段位内使用率',pct(n/ext.rt.get(rank))),acMetric('勝率',rateNode(w/n)));list.append(li);}
      ranks.append(list);const pairSection=acSection('段位別キャラ相性');if(ext.status!=='AVAILABLE'){pairSection.append(elt('p','ac-note',ext.period?'期間の段位別相性は、画面上の「集計対象段位」を選ぶと表示します。':ext.status==='MATCHUP_SIZE_LIMIT'?'容量上限により段位別相性のみ未掲載。':'集計上限により段位別相性のみ未掲載。'));ranks.append(pairSection);}else{const controls=elt('div','ac-tools');const sel=acSelect('自キャラの段位',sortedRanks.map(x=>[x[0],x[0]]));sel.id='ac-rank-choice';const query=elt('input','ac-input');query.id='ac-rank-query';query.type='search';query.placeholder='相手名で検索';query.setAttribute('aria-label','段位別相性の相手名検索');const order=acSelect('段位別相性の並べ替え',[['win','勝率順'],['loss','低勝率順'],['count','母数順'],['name','A〜Z']]);order.id='ac-rank-sort';controls.append(query,sel,order);const status=elt('p','ac-note');status.id='ac-rank-pair-count';status.setAttribute('role','status');const pairs=elt('ol','ac-rows');pairs.id='ac-rank-pairs';pairSection.append(controls,status,pairs);ranks.append(pairSection);
      for(const e of [sel,order])e.addEventListener('change',()=>{if(enforceExpiry())acRankPairs();});let queued=false;query.addEventListener('input',()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;if(query.isConnected&&characterDialog?.open&&enforceExpiry())acRankPairs();});});}
    }
    host.append(ranks);if($('ac-rank-choice'))acRankPairs();
    const trend=acSection('日別推移・前日比');const history=acHistory();
    const current=Date.parse(active.scope.scope.period_end),nowMaps={usage:new Map(sorted('usage').map(v=>[v.id,v])),win:new Map(sorted('win').map(v=>[v.id,v]))};
    const item=(date,maps)=>{const u=maps.usage.get(characterId),w=maps.win.get(characterId);const position=(m,k)=>[...m.values()].sort((a,b)=>b[k]-a[k]).findIndex(v=>v.id===characterId)+1;return {date,u,w,ur:u?position(maps.usage,'share'):0,wr:w?position(maps.win,'win_rate'):0};};
    if(!history.length){trend.append(elt('p','ac-note','同じゲームバージョン・24時間集計の比較可能な履歴が未提供。'));}
    else{const points=[...history.map(v=>item(v.time,v.maps)),item(current,nowMaps)],today=points.at(-1),prev=points.find(v=>current-v.date===86400000),delta=(a,b)=>a==null||b==null?'—':((a-b)*100>=0?'+':'')+((a-b)*100).toFixed(2)+' pt',movement=(a,b)=>!a||!b?'—':(b-a>0?'↑ '+(b-a):b-a<0?'↓ '+(a-b):'変動なし');
      const kpis=elt('div','ac-metrics');kpis.append(acMetric('使用率 前日比',delta(today.u?.share,prev?.u?.share)),acMetric('勝率 前日比',delta(today.w?.win_rate,prev?.w?.win_rate)),acMetric('使用順位 前日比',movement(today.ur,prev?.ur)),acMetric('勝率順位 前日比',movement(today.wr,prev?.wr)));trend.append(kpis,elt('p','ac-note','同一バージョン・24時間集計のみ。欠測日は補完しません。順位は掲載キャラ内。'));
      const graphs=elt('div','ac-trend-graphs');graphs.append(acTrendChart(points,'usage','使用率推移'),acTrendChart(points,'win','勝率推移'));trend.append(graphs);const table=elt('div','ac-trend-table');for(const p of points){const line=elt('div','ac-trend-row');line.append(elt('strong','',jpTime(new Date(p.date).toISOString())),acMetric('使用率',p.u?pct(p.u.share):'—'),acMetric('使用順位',p.ur?p.ur+'位':'—'),acMetric('勝率',p.w?pct(p.w.win_rate):'—'),acMetric('勝率順位',p.wr?p.wr+'位':'—'),acMetric('勝率母数',p.w?fmt(p.w.denominator)+'回':'—'));table.append(line);}trend.append(table);
    }host.append(trend);
  }

  let hashApplied=false;
  function fillStrip(){
    const box=$('char-strip');box.replaceChildren();const have=new Set(joined().map(r=>r.id)),ids=roster();
    for(const id of ids){const b=elt('button','rn-chip');b.type='button';b.dataset.character=id;b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-pressed',String(id===chosen));b.append(identity(id));if(!have.has(id))b.append(elt('small','rn-miss',selectedRank?'未掲載':'未収録'));box.append(b);}
    setText('select-count','全'+ids.length+'キャラ・A〜Z');
  }
  function markStrip(){for(const b of $('char-strip').children)b.setAttribute('aria-pressed',String(b.dataset.character===chosen));}
  function setChosen(id){chosen=id;try{history.replaceState(null,'',id?'#'+encodeURIComponent(id):location.pathname+location.search);}catch(_){}markStrip();renderRanking();renderMatchup();syncScatter();}
  // The left column follows the selected order; searches and truncated lists retain full-list positions.
  const rankingLabels={usage:'使用順位',win:'勝率順位',count:'母数順位',name:'名前順'};
  function rankingOrder(all,mode){const rows=ordered(all,mode);if(mode==='usage'||mode==='win'){const key=mode==='usage'?'u':'w';rows.sort((a,b)=>(a[key]?.rank??Infinity)-(b[key]?.rank??Infinity)||0);}return rows;}
  function rankingNumber(r,mode,index){if(mode==='usage')return r.u?.rank??'—';if(mode==='win')return r.w?.rank??'—';if(mode==='count'&&!r.w)return '—';return index+1;}
  function ratingRow(r,number,label){const li=elt('li','rn-row'+(r.id===chosen?' sel':''));li.dataset.character=r.id;const b=elt('button','char-link');b.type='button';b.append(identity(r.id));b.setAttribute('aria-haspopup','dialog');b.addEventListener('click',()=>{if(enforceExpiry()){setChosen(r.id);const trigger=[...$('usage-list').querySelectorAll('button.char-link')].find(x=>x.closest('li')?.dataset.character===r.id);openCharacter(r.id,trigger||$('main-sort'));}});
    const na=k=>elt('span','neutral',selectedRank?rankMissingText(k):'未収録');const cu=elt('div','c-use'),cw=elt('div','c-win'),ws=elt('div','c-wsub');
    if(r.u){cu.append(elt('strong','',usageLabel(r.u)),meter(r.u.share,false,ranking.maxU));}else cu.append(na('usage'));
    if(r.w){cw.append(rateNode(r.w.win_rate,r.w.partial),meter(r.w.win_rate,true));ws.append(elt('small','c-wrk',r.w.rank+'位'),elt('small','c-den',fmt(r.w.denominator)+'回'));}else{cw.append(na('win'));}
    const n=elt('small','rn-n',number);n.title=label+'：'+number;n.setAttribute('aria-label',n.title);li.append(n,b,cu,elt('small','c-cnt',r.u?fmt(r.u.count)+'回'+publicationMark(r.u):na('usage').textContent),cw,ws);return li;}
  const ranking={maxU:.01};
  function syncRankToggle(rows,cap){const expanded=showAll,can=rows.length>(mobile?10:15);for(const id of ['rank-toggle','rank-toggle-bottom']){const b=$(id);b.hidden=id==='rank-toggle-bottom'?!expanded||!can:!can;b.setAttribute('aria-expanded',String(expanded));b.textContent=expanded?'閉じる（上位のみ）':'全て表示（'+rows.length+'）';}}
  function renderRanking(){const list=$('usage-list');list.replaceChildren();const all=rankedRoster();const order=rankingOrder(all,sort),label=rankingLabels[sort]||rankingLabels.usage;setText('usage-order-label',label);const positions=new Map(order.map((r,i)=>[r.id,rankingNumber(r,sort,i)]));const rows=order;
    if(!rows.length){statusEmpty('usage-list','該当データなし');setText('usage-subtitle','表示 0件 / 該当データなし');syncRankToggle(rows,0);return;}
    ranking.maxU=Math.max(.01,Math.ceil(Math.max(0,...all.map(r=>100*(r.u?.share??0))))/100);
    const cap=showAll?rows.length:(mobile?10:15);let shown=rows.slice(0,cap);
    if(chosen&&!shown.some(r=>r.id===chosen)){const c=rows.find(r=>r.id===chosen);if(c)shown=[...shown,c];}
    const frag=document.createDocumentFragment();for(const r of shown)frag.append(ratingRow(r,positions.get(r.id),label));list.append(frag);
    syncRankToggle(rows,cap);
    setText('usage-subtitle',`表示 ${shown.length}/${rows.length}件・掲載 ${joined().length}/${all.length}キャラ・使用率母数 ${(available('usage')?fmt(available('usage').sample_count):'—')}回・勝率母数は各行`);}
  let matchupSelectScope=null;
  function syncMatchupSelect(){
    const sel=$('matchup-char-select');
    if(matchupSelectScope!==active.scope){
      matchupSelectScope=active.scope;
      const placeholder=elt('option','','キャラクターを選択');placeholder.value='';sel.replaceChildren(placeholder);
      if(active.scope)for(const id of roster()){const opt=elt('option','',charName(id));opt.value=id;sel.append(opt);}
    }
    sel.disabled=!active.scope||sel.options.length<2;sel.value=active.scope?chosen:'';
  }
  function matchupOrder(rows,mode){return [...rows].sort((a,b)=>(mode==='asc'?a.win_rate-b.win_rate:b.win_rate-a.win_rate)||a.id[1].localeCompare(b.id[1],'en'));}
  function renderMatchup(){syncMatchupSelect();syncPcDiagram();const list=$('matchup-list'),low=$('matchup-low');list.replaceChildren();low.replaceChildren();list.hidden=false;low.hidden=true;
    if(!chosen){list.append(elt('li','empty-message','キャラクターを選択してください'));setText('matchup-subtitle','母数30件未満の組合せは表示しません');return;}
    const rows=matchupOrder(sorted('matchup').filter(x=>x.id[0]===chosen),matchMode);
    if(!rows.length)list.append(elt('li','empty-message',selectedRank?rankMissingText('matchup'):'未収録（相性データなし）'));
    const fragment=document.createDocumentFragment();
    for(const x of rows){const li=elt('li','matchup-row'),d=x.win_rate-.5;li.classList.add(d>0.0005?'mx-up':d<-0.0005?'mx-down':'mx-eq');li.style.setProperty('--d',String(Math.min(1,Math.abs(d)/.1)));li.append(identity(x.id[1]),elt('small','matchup-count',selectedRank?pairCounts(x):'母数 '+fmt(x.denominator)+'回'),rateNode(x.win_rate,x.partial));fragment.append(li);}
    list.append(fragment);
    setText('matchup-subtitle',`掲載相性 ${rows.length}行・母数30以上・逆向き補完なし`);}
  // ---- scatter: one point per character with both validated metrics, no interpolation.
  let scatterScale='zoom',scatterW=760;
  function scatterRows(){const f=$('scatter-filter').value,shown=r=>Number((100*r.w.win_rate).toFixed(2));return ordered(joined().filter(r=>r.u&&r.w&&(f==='all'||(f==='high'&&shown(r)>50)||(f==='low'&&shown(r)<50)||(f==='equal'&&shown(r)===50))),'usage');}
  function scatterElement(tag,attrs={},value){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(value!==undefined)n.textContent=String(value);return n;}
  function selectScatter(){const sel=$('scatter-select'),detail=$('scatter-detail'),svg=$('scatter-svg');detail.replaceChildren();const r=scatterRows().find(x=>x.id===sel.value);for(const point of svg.querySelectorAll('.scatter-point'))point.classList.toggle('selected',point.dataset.character===sel.value);svg.querySelector('.scatter-selected-label')?.remove();if(!r)return;detail.append(identity(r.id),metricText(r,'usage'),metricText(r,'win'));const selected=svg.querySelector('.scatter-point.selected');if(selected){selected.parentNode.append(selected);const x=Number(selected.getAttribute('cx')),y=Number(selected.getAttribute('cy')),far=x>scatterW-110;svg.append(scatterElement('text',{x:far?x-8:x+8,y:y<28?y+15:y-8,'text-anchor':far?'end':'start',class:'scatter-selected-label'},charName(r.id)));}}
  function syncScatter(){const sel=$('scatter-select');sel.value=scatterRows().some(r=>r.id===chosen)?chosen:'';selectScatter();}
  function clearScatter(message){$('scatter-svg').replaceChildren();$('scatter-detail').replaceChildren();const sel=$('scatter-select');sel.replaceChildren(elt('option','','—'));sel.disabled=true;sel.hidden=true;setText('scatter-caption',message);setText('scatter-count','—');}
  let scatterNear=typeof IntersectionObserver!=='function',scatterPending=false;
  if(!scatterNear){
    new IntersectionObserver(entries=>{
      scatterNear=entries.some(entry=>entry.isIntersecting);
      if(scatterNear&&scatterPending&&active.scope)renderScatter();
    },{rootMargin:'160px'}).observe($('card-scatter'));
  }
  function renderScatter(){
    if(!scatterNear){scatterPending=true;clearScatter('グラフは表示位置に近づくと描画します');return;}
    scatterPending=false;const rows=scatterRows(),svg=$('scatter-svg'),sel=$('scatter-select');clearScatter(selectedRank?rankMissingText():'表示できる比較データがありません');if(!rows.length)return;
    const W=narrow.matches?360:760,H=narrow.matches?270:300;scatterW=W;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
    const m=available('usage'),p=active.scope.scope;const xMax=Math.max(1,Math.ceil(Math.max(...rows.map(r=>100*r.u.share))));const left=43,right=W-15,top=13,bottom=H-38;const values=rows.map(r=>100*r.w.win_rate);const lo=scatterScale==='full'?0:Math.max(0,Math.floor((Math.min(45,...values)-1)/5)*5),hi=scatterScale==='full'?100:Math.min(100,Math.ceil((Math.max(55,...values)+1)/5)*5);const X=v=>left+(right-left)*v/xMax,Y=v=>bottom-(bottom-top)*(v-lo)/(hi-lo);const step=scatterScale==='full'?25:((hi-lo)>40?10:5);const ticks=[];for(let v=lo;v<=hi;v+=step)ticks.push(v);if(!ticks.includes(50))ticks.push(50);if(!ticks.includes(hi))ticks.push(hi);ticks.sort((a,b)=>a-b);
    for(const v of ticks){svg.append(scatterElement('line',{x1:left,y1:Y(v),x2:right,y2:Y(v),class:v===50?'scatter-baseline':'scatter-grid'}),scatterElement('text',{x:left-5,y:Y(v)+3,'text-anchor':'end'},v+'%'));}
    for(let i=0;i<=4;i++){const v=xMax*i/4;svg.append(scatterElement('line',{x1:X(v),y1:top,x2:X(v),y2:bottom,class:'scatter-grid'}),scatterElement('text',{x:X(v),y:bottom+15,'text-anchor':'middle'},Number(v.toFixed(2))+'%'));}
    const cy=(top+bottom)/2;svg.append(scatterElement('line',{x1:left,y1:top,x2:left,y2:bottom,class:'scatter-axis'}),scatterElement('line',{x1:left,y1:bottom,x2:right,y2:bottom,class:'scatter-axis'}),scatterElement('text',{x:(left+right)/2,y:H-8,'text-anchor':'middle'},'使用率'),scatterElement('text',{x:12,y:cy,transform:`rotate(-90 12 ${cy})`,'text-anchor':'middle'},'勝率'));
    sel.replaceChildren();const none=elt('option','','（選択なし）');none.value='';sel.append(none);
    for(const r of rows){const option=elt('option','',charName(r.id));option.value=r.id;sel.append(option);const v=Number((r.w.win_rate*100).toFixed(2));const point=scatterElement('circle',{cx:X(100*r.u.share),cy:Y(100*r.w.win_rate),r:4,class:'scatter-point '+(v<50?'low':v===50?'equal':''),'data-character':r.id,tabindex:0,role:'button','aria-label':charName(r.id)+' 使用率 '+usageLabel(r.u)+' 勝率 '+pct(r.w.win_rate)+publicationMark(r.w)});point.append(scatterElement('title',{},charName(r.id)+' 使用率 '+usageLabel(r.u)+' ('+fmt(r.u.count)+'回) / 勝率 '+pct(r.w.win_rate)+publicationMark(r.w)+' (母数 '+fmt(r.w.denominator)+'回)'));const choose=()=>{if(enforceExpiry())setChosen(r.id);};point.addEventListener('click',choose);point.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}});svg.append(point);}
    sel.disabled=rows.length<2;sel.hidden=sel.disabled;setText('scatter-count',fmt(rows.length)+'キャラ');setText('scatter-caption',p.region+' / '+p.patch+' / '+(selectedRank?rankLabel():p.rank_scope)+' / '+jpTime(p.period_start)+' ～ '+jpTime(p.period_end)+' / 使用率母数 '+fmt(m.sample_count)+'参加回数 / 勝率軸 '+lo+'–'+hi+'%'+(selectedRank?' / 一部は掲載分（使用率は下限）':''));syncScatter();
  }
  // ---- data-driven conditions: 0 options = 未提供, 1 = info only, 2+ = pulldown of existing values only.
  const condDefs=[['patch','バージョン','filter-patch'],['region','地域','filter-region'],['rank_scope','保存スコープ','filter-rank']];
  // 期間に複数のバージョンがあるときは、期間全体の合算を最初に出す。バージョンを自分で選んだときだけ、その版を引き継ぐ。
  let versionPicked='';
  const ALL_VERSIONS='全バージョン合算';
  function onCond(e){
    if(!enforceExpiry()||!active.scope)return;
    const def=condDefs.find(d=>d[2]===e.target.id);if(!def)return;
    const k=def[0],previous=active.scope,cand=active.doc.scopes.filter(s=>s.scope[k]===e.target.value);
    if(!cand.length){e.target.value=previous.scope[k];return;}
    const cur={...previous.scope,[k]:e.target.value};
    const exact=cand.find(s=>condDefs.every(d=>s.scope[d[0]]===cur[d[0]]));
    active.scope=exact||cand[0];if(k==='patch')versionPicked=active.scope.combined?'':active.scope.scope.patch;
    buildConditions();render();if(tstate.data)trendRender();
  }
  function buildConditions(){const box=$('conditions');box.replaceChildren();
    if(!active.scope)setText('global-rank-status','');
    for(const [k,label,id] of condDefs){const vs=active.doc?[...new Set(active.doc.scopes.map(x=>x.scope[k]))]:[];
      if(k==='patch')vs.sort((a,b)=>(b===ALL_VERSIONS)-(a===ALL_VERSIONS)||b.localeCompare(a,'en',{numeric:true}));
      if(vs.length>=2||(k==='patch'&&vs.length===1)){
        const l=elt('label','cond');l.append(elt('span','',label));const s=elt('select');s.id=id;
        for(const v of vs){const o=elt('option','',v);o.value=v;s.append(o);}
        s.value=active.scope.scope[k];s.disabled=vs.length<2;
        s.addEventListener('change',onCond);l.append(s);box.append(l);
      }
      else if(k!=='rank_scope'){const d=elt('div','cond info');d.append(elt('small','',label),elt('strong','',vs.length===1?vs[0]:'未提供'));box.append(d);}}
    // Backfill53: preserve the full version label for mobile, including single-version info mode.
    const versionControl=$('filter-patch');
    if(versionControl && active.scope){
      versionControl.title=active.scope.scope.patch+(versionControl.disabled?'（この集計期間の収録バージョンは1種類）':'（収録バージョンを切り替え）');
      versionControl.setAttribute('aria-label','バージョン：'+active.scope.scope.patch);
    }else{
      const versionInfo=box.querySelector('.cond.info');
      if(versionInfo && active.scope){
        const full=active.scope.scope.patch;
        versionInfo.title='バージョン：'+full;
        versionInfo.setAttribute('aria-label','バージョン：'+full);
        const label=versionInfo.querySelector('strong');
        if(label){label.title=full;label.style.overflowWrap='anywhere';label.style.whiteSpace='normal';}
      }
    }
    const t=elt('div','cond info');t.append(elt('small','','集計対象'),elt('strong','','ランクマッチ'));box.append(t);
    const rankControl=globalRankControl(),rankSelect=rankControl.querySelector('select');
    rankSelect.disabled=!active.scope;
    rankSelect.setAttribute('aria-describedby','global-rank-status');
    box.append(rankControl);
    const p=elt('div','cond info period-box');const ps=elt('strong','','—');ps.id='period-label';p.append(elt('small','','集計期間'),ps);box.append(p);
    // This is informational only: existing scope-specific KPI is unchanged.
    const totals=elt('p','rn-note','');totals.id='bf53-total-matches';totals.hidden=true;totals.style.gridColumn='1 / -1';box.append(totals);}
  function populateScope(){active.scope=active.doc.scopes[0];buildConditions();}
  function periodDisplaySuffix(doc,includeRankDetail=true){
    if(!doc)return '';
    const k=doc.periodMeta?.kind;
    const names={day:'日',week:'週',month:'月',year:'年',last7:'過去7日',last30:'過去30日',last365:'過去365日',range:'任意期間'};
    const c=includeRankDetail&&selectedRank?rankView()?.coverage:null;
    return '（'+(k&&Object.prototype.hasOwnProperty.call(names,k)?names[k]:fullDayWavuRequests(doc.requests)?'日':'短時間')+(c?'・段位詳細 '+c.days.length+'/'+c.total+'日':'')+'）';
  }
  function updatePeriodTitles(){
    const suffix=periodDisplaySuffix(active.doc);
    for(const [id,label] of [['usage-title','キャラクターランキング'],['rank-title','全段位分布'],['matchup-title','キャラ相性'],['scatter-title','使用率 × 勝率'],['detail-title','すべての集計'],['ac-title','キャラクター総合統計']]){
      const node=$(id);if(node)node.textContent=label+(id==='rank-title'?periodDisplaySuffix(active.doc,false):suffix);
    }
    for(const [selector,label] of [['#matrix-dialog .dialog-header h3','全相性表'],['#ac-metrics','総合統計'],['#ac-rows','キャラ相性']]){
      const el=document.querySelector(selector),heading=selector==='#matrix-dialog .dialog-header h3'?el:el?.closest('.ac-section')?.querySelector('h4');
      if(heading)heading.textContent=label+suffix;
    }
  }
  function render(){if(!active.doc||!active.scope)return;updatePeriodTitles();syncRankControls();
    const {scope}=active.scope,view=rankView(),metrics=view.metrics,sides=metrics.usage.sample_count,ids=roster();
    if(!hashApplied){hashApplied=true;try{const h=decodeURIComponent(location.hash.slice(1));if(h&&ids.includes(h))chosen=h;}catch(_){}}if(chosen&&!ids.includes(chosen))chosen='';
    const matchLabel=$('tile-matches').previousElementSibling;if(matchLabel){matchLabel.dataset.base??=matchLabel.textContent;matchLabel.textContent=selectedRank?'参加回数':matchLabel.dataset.base;}
    setText('tile-matches',selectedRank?(view.denominator===null||view.denominator<active.doc.minimum_count?rankMissingText():fmt(view.denominator)):fmt(sides/2));
    setText('tile-sides',selectedRank?'この段位帯の対戦回数（1試合で両者を数えます）':'参加回数 '+fmt(sides)+'回');
    // Distinguish the validated all-version period total from selected scope KPI.
    const totalNote=$('bf53-total-matches');
    if(totalNote){
      const meta=active.doc.periodMeta;
      totalNote.hidden=false;
      totalNote.toggleAttribute('data-rank-filtered',!!selectedRank);
      totalNote.textContent=!meta?'':active.scope.combined?'選んだ期間の全バージョンを合算 / '+fmt(active.doc.match_count)+'試合（'+meta.available+'/'+meta.days+'日収録）。バージョンを選ぶと、その版だけに絞れます。':'期間の全バージョン合計 '+fmt(active.doc.match_count)+'試合（'+meta.available+'/'+meta.days+'日収録）'+(active.doc.scopes.length>1?' / 表示中は '+scope.patch+' の'+active.scope.periodDays.length+'日分だけ':'');
    }
    const wanted=rankGroups.get(selectedRank);
    const rankCount=available('rank')?(wanted?(metrics.rank.rows.length===wanted.length?'':'掲載 ')+fmt(metrics.rank.rows.reduce((sum,row)=>sum+row.count,0)):fmt(metrics.rank.sample_count)):'未提供';
    setText('tile-players',rankCount);setText('tile-characters',selectedRank&&!view.extension?rankMissingText():fmt(joined().length));setText('tile-characters-sub','選択欄 全'+ids.length+'キャラ中');setText('tile-ranks',available('rank')?fmt(metrics.rank.rows.length):'未提供');
    setText('period-label',jpTime(scope.period_start)+' ～ '+jpTime(scope.period_end));
    setText('info-period',jpTime(scope.period_start)+' ～ '+jpTime(scope.period_end));setText('info-observed',jpTime(active.doc.observed));setText('info-expires',jpTime(active.doc.expires));setText('info-version',scope.patch);setText('info-region',scope.region);setText('info-min',fmt(active.doc.minimum_count)+'件');
    refreshFreshness();
    fillStrip();renderRank();renderRanking();renderMatchup();renderScatter();}
  function closeDialog(id){const d=$(id);if(d.open){if(d.close)d.close();else d.removeAttribute('open');}}
  let detailPage=0;
  function clearData(msg){$('detail-pager').hidden=true;setText('detail-page','—');detailPage=0;clearScatter(msg);active.doc=null;active.scope=null;chosen='';updatePeriodTitles();if(active.expiresTimer)clearTimeout(active.expiresTimer);setText('validity',msg);setText('data-status',msg);
    for(const id of ['tile-matches','tile-sides','tile-players','tile-characters','tile-characters-sub','tile-ranks','detail-count','select-count','info-period','info-observed','info-expires','info-version','info-region','info-min'])setText(id,'—');syncMatchupSelect();
    for(const id of ['rank-unlisted','char-strip','matchup-low','detail-body','detail-head','matrix-table'])$(id).replaceChildren();
    clearPcDiagram(msg);for(const id of ['rank-list','usage-list','matchup-list'])statusEmpty(id,msg);if(!mobile)setText('rank-axis-note','');for(const id of ['rank-caption','usage-subtitle','matchup-subtitle'])setText(id,msg);
    for(const id of ['rank-toggle','rank-toggle-bottom'])$(id).hidden=true;showAll=false;
    buildConditions();setText('period-label','有効な公開集計なし');for(const id of ['detail-dialog','matrix-dialog'])closeDialog(id);clearCharacter();}
  function refreshFreshness(){if(!active.doc)return;if(active.doc.periodMeta){periodFreshness();return;}periodLabels();const d=active.doc,now=Date.now(),day=dailyEndDay(d),due=dueDay(now),stale=now>=Date.parse(d.expires)||!!day&&day<due;const scheduleNote=day?' / 対象日 '+day+' / 更新確認基準 '+due+'（端末時計・JST 00:30）':' / 短時間集計・24時間日次未確認';const label=$('info-expires').previousElementSibling;if(label&&label.tagName==='DT')label.textContent=allowStalePublicAggregate?'更新遅延基準':'有効期限';const msg=(stale?'更新遅延・最終正常集計':'公開集計')+' / 観測 '+jpTime(d.observed)+' / '+(allowStalePublicAggregate?'更新遅延基準 ':'期限 ')+jpTime(d.expires)+scheduleNote;const status=stale?'更新遅延 / 最終正常集計':day?'公開集計 / 表示可能':'短時間集計 / 24時間日次未確認';if($('validity').textContent!==msg)setText('validity',msg);if($('data-status').textContent!==status)setText('data-status',status);}
  function enforceExpiry(){if(!active.doc)return false;if(!active.doc.periodMeta&&!allowStalePublicAggregate&&Date.now()>=Date.parse(active.doc.expires)){clearData('データ更新待ち（期限切れ）');return false;}refreshFreshness();return true;}
  function show(id){const d=$(id);if(!d.open){if(d.showModal)d.showModal();else d.setAttribute('open','');}}

  function tableHead(labels){const tr=elt('tr');for(const label of labels)tr.append(elt('th','',label));$('detail-head').replaceChildren(tr);}
  // Design07: paginate only the large directional matchup list. Search always covers every published row.
  const detailPageSize=50;
  function pageBounds(length,page){const pages=Math.max(1,Math.ceil(length/detailPageSize));const current=Math.min(Math.max(0,page),pages-1);return {pages,current,start:current*detailPageSize,end:Math.min(length,(current+1)*detailPageSize)};}
  function detailFilterMatch(id,q){return !q||(Array.isArray(id)?id[0]===q:id===q);}
  function detailFilterChoices(preferred=$('detail-filter').value){
    const select=$('detail-filter'),rank=detailType==='rank';
    const ids=rank?[...new Set(sorted('rank').map(r=>r.id))].sort((a,b)=>rankPos(a)-rankPos(b)||a.localeCompare(b,'ja')):roster();
    const all=rank?'全段位':'全キャラクター';
    const signature=JSON.stringify([detailType,ids]);
    if(select.dataset.choices!==signature){
      const first=elt('option','',all);first.value='';select.replaceChildren(first);
      for(const id of ids){const o=elt('option','',rank?id:charName(id));o.value=id;select.append(o);}
      select.dataset.choices=signature;
    }
    select.value=ids.includes(preferred)?preferred:'';
    select.setAttribute('aria-label',rank?'段位で絞り込み':detailType==='matchup'?'自キャラで絞り込み':'キャラクターで絞り込み');
    select.disabled=ids.length===0;
  }
  let detailPeriodToken=0,detailPeriodBusy=false;
  function detailPeriodKind(){return active.doc?.periodMeta?.kind||(fullDayWavuRequests(active.doc?.requests)?'day':'');}
  function detailPeriodMessage(msg){const node=$('detail-period-status');node.textContent=msg;node.hidden=!msg;}
  function detailPeriodSync(){
    const sel=$('detail-period-select');
    $('detail-period-control').hidden=false;
    sel.disabled=!active.doc||pstate.initializing||detailPeriodBusy;
    if(!detailPeriodBusy)sel.value=detailPeriodKind();
  }
  function detailPeriodReset(){++detailPeriodToken;detailPeriodBusy=false;detailPeriodMessage('');detailPeriodSync();}
  async function detailPeriodChange(){
    const kind=$('detail-period-select').value;
    if(!$('detail-dialog').open||!enforceExpiry()||pstate.initializing||!PERIOD7_KINDS.includes(kind)){detailPeriodSync();return;}
    if(detailPeriodKind()===kind){detailPeriodMessage('');detailPeriodSync();return;}
    const previous=active.doc,type=detailType,token=++detailPeriodToken,guard=()=>token===detailPeriodToken&&$('detail-dialog').open&&detailType===type;
    detailPeriodBusy=true;detailPeriodSync();detailPeriodMessage(PERIOD_LABEL[kind]+'：確認中（現在の集計を維持）');
    try{
      const anchor=$('period-date').value||null;
      const useLatest=kind==='day'&&dailyEndDay(pstate.latest)&&(!anchor||anchor===dailyEndDay(pstate.latest));
      const ok=useLatest?periodLatest(true):await periodSelect(kind,anchor,false,null,guard);
      if(!guard())return;
      if(!ok||detailPeriodKind()!==kind||!active.scope)throw Error('DETAIL_PERIOD_UNAVAILABLE');
      renderDetails();
      const m=active.doc.periodMeta;detailPeriodMessage(selectedRank&&!rankView().extension?rankLabel()+'：段位×キャラ '+rankMissingText()+'。':m?'収録 '+m.available+'/'+m.days+'日。':'');
    }catch(_){if(guard()){try{if(active.scope)renderDetails();detailPeriodMessage(active.doc===previous?'選択期間を取得できません。現在の集計を維持しています。':'期間切替後の表示確認に失敗しました。表示中の期間をご確認ください。');}catch(_){$('detail-head').replaceChildren();$('detail-body').replaceChildren();$('detail-pager').hidden=true;setText('detail-count','集計表示失敗');detailPeriodMessage('集計を表示できません。画面を開き直してください。');}}}
    finally{if(token===detailPeriodToken){detailPeriodBusy=false;detailPeriodSync();}}
  }
  function renderDetails(reset=true){
    if(reset)detailPage=0;
    detailFilterChoices();const q=$('detail-filter').value,body=$('detail-body');
    const fragment=document.createDocumentFragment();let rows=[];let range=null;
    $('detail-dialog').dataset.kind=detailType;
    if(detailType==='usage'||detailType==='win'){
      tableHead(['キャラクター','使用率 / 回数','勝率 / 母数','勝率順位']);
      rows=ordered(rankedRoster(),dsort).filter(r=>detailFilterMatch(r.id,q));
      for(const r of rows){const tr=elt('tr');for(const n of [identity(r.id),metricText(r,'usage'),metricText(r,'win'),elt('span','',r.w?.rank??'—')]){const td=elt('td');td.append(n);tr.append(td);}fragment.append(tr);}
    }else if(detailType==='missing'){
      tableHead(['キャラクター','使用率・勝率','相性']);const j=new Map(joined().map(r=>[r.id,r]));const a=new Set(sorted('matchup').map(r=>r.id[0]));
      rows=roster().filter(id=>detailFilterMatch(id,q)&&(!j.get(id)?.u||!j.get(id)?.w||!a.has(id)));
      for(const id of rows){const tr=elt('tr');const td=elt('td');td.append(identity(id));tr.append(td,elt('td','',j.get(id)?.u&&j.get(id)?.w?'掲載あり':'— / データなし'),elt('td','',a.has(id)?'掲載あり':'— / データなし'));fragment.append(tr);}
    }else{
      const isMatch=detailType==='matchup';tableHead(isMatch?['自キャラ → 相手','勝率',selectedRank?'勝敗・母数':'母数']:['段位','割合',isMultiDayRank()?'延べ人数':'人数']);
      rows=sorted(detailType).filter(r=>detailFilterMatch(r.id,q));
      range=isMatch?pageBounds(rows.length,detailPage):null;if(range)detailPage=range.current;
      for(const r of range?rows.slice(range.start,range.end):rows){
        const tr=elt('tr'),td=elt('td'),value=elt('td','detail-right');
        if(isMatch){const pair=elt('span','detail-pair');pair.append(identity(r.id[0]),elt('span','vs-text','→'),identity(r.id[1]));td.append(pair);value.append(rateNode(r.win_rate,r.partial));}
        else{td.append(imgFor(r.id,'rank'));value.textContent=pct(r.share);}
        tr.append(td,value,elt('td','detail-right',isMatch&&selectedRank?pairCounts(r):fmt(r.count??r.denominator)));fragment.append(tr);
      }
    }
    if(!rows.length){const tr=elt('tr'),td=elt('td','empty-message',selectedRank?rankMissingText(detailType):'該当データなし');td.colSpan=detailType==='usage'||detailType==='win'?4:3;tr.append(td);fragment.append(tr);}
    body.replaceChildren(fragment);
    const pager=$('detail-pager');pager.hidden=!range||range.pages<2;
    if(range){setText('detail-page',`${range.current+1} / ${range.pages} ページ`);$('detail-prev').disabled=range.current===0;$('detail-next').disabled=range.current>=range.pages-1;}
    setText('detail-count',fmt(rows.length)+'件'+(range&&rows.length?`（${fmt(range.start+1)}–${fmt(range.end)}件を表示）`:'')+' / '+rankLabel()+(detailType!=='rank'&&rankCoverageText()?' / '+rankCoverageText():'')+' / '+active.scope.scope.region+' / '+jpTime(active.scope.scope.period_start)+' ～ '+jpTime(active.scope.scope.period_end));
    $('detail-sort').disabled=!['usage','win'].includes(detailType);$('detail-sort').parentElement.hidden=$('detail-sort').disabled;$('detail-sort').value=dsort;$('detail-tabs').value=detailType==='win'?'usage':detailType;
    $('detail-scroll').scrollTop=0;detailPeriodSync();
  }
  // RankMatchup02: independent row/column order; English canonical IDs, missing metrics last.
  const matrixOrder={row:'az',col:'az'};
  const matrixModes=new Set(['az','za','win-desc','win-asc','usage-desc','usage-asc','count-desc','count-asc','affinity-asc','affinity-desc']);
  const matrixAZ=(a,b)=>a.localeCompare(b,'en',{sensitivity:'base'})||a.localeCompare(b,'en');
  function matrixSetAxisMode(order,axis,mode){
    const other=axis==='row'?'col':'row';
    order[axis]=mode;
    if(mode.startsWith('affinity-')&&order[other].startsWith('affinity-'))order[other]='az';
  }
  function matrixFocusRows(ids,reference,mode,index,metrics=null){
    const rows=ids.map(id=>({id,record:index.get(JSON.stringify([reference,id]))}));
    if(mode==='az'||mode==='za')return rows.sort((a,b)=>(mode==='za'?-1:1)*matrixAZ(a.id,b.id));
    // この表に出ている数字で並べる。勝率＝基準キャラ対その相手の勝率、回数＝その組合せの n。使用率だけは相手キャラ全体の値（行に表示する）。
    const [key,dir]=mode.split('-'),value=row=>key==='usage'?metrics?.get(row.id)?.u?.share:key==='count'?row.record?.denominator:row.record?.win_rate;
    return rows.sort((a,b)=>{const x=value(a),y=value(b),ax=Number.isFinite(x),by=Number.isFinite(y);if(ax!==by)return ax?-1:1;if(ax&&x!==y)return dir==='asc'?x-y:y-x;return matrixAZ(a.id,b.id);});
  }
  function matrixWinLoss(r){
    if(!r||!Number.isSafeInteger(r.denominator)||r.denominator<=0||!Number.isFinite(r.win_rate)||r.win_rate<0||r.win_rate>1)return null;
    const n=r.denominator,rate=r.win_rate;
    if(r.wins!==undefined||r.losses!==undefined){
      return Number.isSafeInteger(r.wins)&&Number.isSafeInteger(r.losses)&&r.wins>=0&&r.losses>=0&&r.wins+r.losses===n&&Math.abs(r.wins/n-rate)<=1e-8?[r.wins,r.losses]:null;
    }
    const raw=n*rate,wins=Math.round(raw),tolerance=Math.max(1e-9,4*Number.EPSILON*n);
    return tolerance<.25&&Math.abs(raw-wins)<=tolerance&&wins>=0&&wins<=n?[wins,n-wins]:null;
  }
  function renderMatrixFocus(table,ids,reference,mode,index,metrics=null){
    const thead=elt('thead'),head=elt('tr'),base=elt('th','','基準キャラ'),opp=elt('th');const labels=elt('div','pt-focus-opponent');for(const label of ['相手キャラ','勝敗','勝率'])labels.append(elt('span','',label));opp.append(labels);opp.setAttribute('aria-label','相手キャラ / 勝敗 / 勝率');
    base.scope='col';opp.scope='col';head.append(base,opp);thead.append(head);
    const tbody=elt('tbody');
    for(const {id,record:r} of matrixFocusRows(ids,reference,mode,index,metrics)){
      const tr=elt('tr',id===chosen?'sel':''),th=elt('th'),td=elt('td',r?(r.win_rate>=.55?'heat-high':r.win_rate<=.45?'heat-low':''):'');
      tr.dataset.character=id;th.scope='row';th.append(identity(reference));
      const item=elt('div','pt-focus-opponent'),result=elt('div','pt-focus-result'),wl=elt('div','pt-focus-wl'),counts=matrixWinLoss(r);
      if(counts)wl.append(elt('span','positive',fmt(counts[0])+'勝'),elt('span','negative',fmt(counts[1])+'敗'));else wl.append(elt('span','neutral',r?'未確認':'—'));
      const opponent=identity(id);if(mode.startsWith('usage-')){const u=metrics?.get(id)?.u;opponent.append(elt('small','pt-matrix-key','使用率 '+(u?usageLabel(u):'—')));}
      item.append(opponent,wl);if(r)result.append(rateNode(r.win_rate,r.partial),elt('small','','n='+fmt(r.denominator)+publicationMark(r)));else result.append(elt('span','neutral','—'));
      item.append(result);td.append(item);tr.append(th,td);tbody.append(tr);
    }
    table.append(thead,tbody);
  }
  function matrixComparator(mode,metrics,axis,index){
    if(mode==='az'||mode==='za')return (a,b)=>(mode==='za'?-1:1)*matrixAZ(a,b);
    const [key,dir]=mode.split('-');
    const value=id=>{if(key==='affinity')return matrixReference?index.get(JSON.stringify(axis==='row'?[id,matrixReference]:[matrixReference,id]))?.win_rate:undefined;const r=metrics.get(id);return key==='win'?r?.w?.win_rate:key==='usage'?r?.u?.share:r?.w?.denominator;};
    return (a,b)=>{const x=value(a),y=value(b),ax=Number.isFinite(x),by=Number.isFinite(y);if(ax!==by)return ax?-1:1;if(ax&&x!==y)return dir==='asc'?x-y:y-x;return matrixAZ(a,b);};
  }
  let matrixReference=null;
  function matrixSyncReference(){
    const ids=roster().sort(matrixAZ),activeMode=Object.values(matrixOrder).some(v=>v.startsWith('affinity-'));
    if(matrixReference===null||matrixReference&&!ids.includes(matrixReference))matrixReference=ids.includes(chosen)?chosen:'';
    const sig=JSON.stringify(ids);
    for(const el of document.querySelectorAll('[data-matrix-reference]')){
      const box=el.closest('[data-matrix-reference-box]');box.hidden=!activeMode;el.disabled=!activeMode;box.parentElement.classList.toggle('has-affinity',activeMode);
      if(el.dataset.roster!==sig){const options=[['','基準キャラを選択'],...ids.map(id=>[id,charName(id)])].map(([id,label])=>{const o=elt('option','',label);o.value=id;return o;});el.replaceChildren(...options);el.dataset.roster=sig;}
      el.value=matrixReference;
    }
  }
  function matrixSyncOrder(){for(const el of document.querySelectorAll('[data-matrix-axis]'))el.value=matrixOrder[el.dataset.matrixAxis];matrixSyncReference();}
  const matrixWizard={token:0,ref:'',kind:'',doc:null,scope:null,busy:false,sort:'az'};
  const matrixWizardAll='__PT_ALL_CHARACTERS__';
  function matrixWizardReady(){return !!(matrixWizard.ref&&matrixWizard.kind&&!matrixWizard.busy&&matrixWizard.doc===active.doc&&matrixWizard.scope===active.scope&&$('matrix-dialog').open);}
  function matrixWizardVisibility(){
    const ready=matrixWizardReady(),all=matrixWizard.ref===matrixWizardAll;
    $('matrix-wizard-period').disabled=!matrixWizard.ref||matrixWizard.busy;
    $('matrix-wizard-char').disabled=matrixWizard.busy;
    $('matrix-wizard-sort').hidden=!ready||all;
    $('matrix-dialog').querySelector('.pt-matrix-order').hidden=!ready||!all;
    $('matrix-dialog').querySelector('.matrix-scroll').hidden=!ready;
  }
  function matrixWizardInit(){
    ++matrixWizard.token;Object.assign(matrixWizard,{ref:'',kind:'',doc:null,scope:null,busy:false,sort:'az'});
    const sel=$('matrix-wizard-char');sel.replaceChildren();
    for(const [id,label] of [['','基準キャラを選択'],[matrixWizardAll,'全キャラクター（全相性表）'],...roster().sort(matrixAZ).map(id=>[id,charName(id)])]){const opt=elt('option','',label);opt.value=id;sel.append(opt);}
    // 基準キャラを1人選ぶ表では「相性」は「勝率」と同じ並びになるので、選択肢を1つにまとめる。
    for(const o of $('matrix-wizard-sort-select').options){const label={'win-desc':'この相手への勝率 高い順','win-asc':'この相手への勝率 低い順','usage-desc':'相手キャラの使用率 高い順','usage-asc':'相手キャラの使用率 低い順','count-desc':'対戦回数（n） 多い順','count-asc':'対戦回数（n） 少ない順'}[o.value];if(label)o.textContent=label;if(o.value.startsWith('affinity-')){o.hidden=true;o.disabled=true;}}
    sel.value='';$('matrix-wizard-period').value='';$('matrix-wizard-sort-select').value='az';$('matrix-table').replaceChildren();
    $('matrix-help').open=false;setText('matrix-wizard-status','① 基準キャラを選択してください。');matrixWizardVisibility();
  }
  function matrixWizardRender(){
    matrixWizardVisibility();if(!matrixWizardReady())return;
    const table=$('matrix-table'),scroll=table.parentElement;
    const status=PERIOD_LABEL[matrixWizard.kind]+' / '+rankLabel()+' / '+jpTime(active.scope.scope.period_end)+' 終了'+(rankCoverageText()?' / '+rankCoverageText():'');
    setText('matrix-wizard-status',status+(selectedRank?' / '+(available('matchup')?'掲載分の勝敗を表示':rankMissingText('matchup')):''));
    if(selectedRank&&!available('matchup')){table.replaceChildren();return;}
    if(matrixWizard.ref===matrixWizardAll){renderMatrix(table,true);}
    else{
      table.replaceChildren();table.classList.add('pt-matrix-focus');table.setAttribute('aria-label',charName(matrixWizard.ref)+' / '+rankLabel()+periodDisplaySuffix(active.doc));
      const index=new Map(sorted('matchup').map(r=>[JSON.stringify(r.id),r])),metrics=new Map(joined().map(r=>[r.id,r]));
      renderMatrixFocus(table,roster(),matrixWizard.ref,matrixWizard.sort,index,metrics);
    }
    scroll.scrollTop=0;scroll.scrollLeft=0;
  }
  $('matrix-wizard-char').addEventListener('change',()=>{
    const ref=$('matrix-wizard-char').value;if(!enforceExpiry()||ref&&ref!==matrixWizardAll&&!roster().includes(ref))return;
    ++matrixWizard.token;Object.assign(matrixWizard,{ref,kind:'',doc:null,scope:null,busy:false,sort:'az'});
    $('matrix-wizard-period').value='';$('matrix-wizard-sort-select').value='az';$('matrix-table').replaceChildren();
    setText('matrix-wizard-status',ref?'② 集計期間を選択してください。':'① 基準キャラを選択してください。');matrixWizardVisibility();
  });
  $('matrix-wizard-period').addEventListener('change',async()=>{
    const kind=$('matrix-wizard-period').value,ref=matrixWizard.ref;if(!ref||!enforceExpiry())return;
    if(!PERIOD7_KINDS.includes(kind)){++matrixWizard.token;Object.assign(matrixWizard,{kind:'',doc:null,scope:null,busy:false});$('matrix-table').replaceChildren();setText('matrix-wizard-status','② 集計期間を選択してください。');matrixWizardVisibility();return;}
    const token=++matrixWizard.token,guard=()=>token===matrixWizard.token&&$('matrix-dialog').open;
    Object.assign(matrixWizard,{kind:'',doc:null,scope:null,busy:true});matrixWizardVisibility();$('matrix-table').replaceChildren();
    setText('matrix-wizard-status','集計期間を確認中…');
    try{
      const current=active.doc?.periodMeta?.kind||(fullDayWavuRequests(active.doc?.requests)?'day':'');
      if(current!==kind){const anchor=$('period-date').value||null;if(!await periodSelect(kind,anchor,false,guard))throw Error('PERIOD_UNAVAILABLE');}
      if(!guard())return;
      const actual=active.doc?.periodMeta?.kind||(fullDayWavuRequests(active.doc?.requests)?'day':'');
      if(actual!==kind||!active.scope||ref!==matrixWizardAll&&!roster().includes(ref))throw Error('PERIOD_MISMATCH');
      Object.assign(matrixWizard,{kind,doc:active.doc,scope:active.scope,busy:false});
      if(ref===matrixWizardAll){matrixOrder.row='az';matrixOrder.col='az';matrixReference='';matrixSyncOrder();}
      matrixWizardRender();
    }catch(_){if(guard()){Object.assign(matrixWizard,{kind:'',doc:null,scope:null,busy:false});$('matrix-wizard-period').value='';setText('matrix-wizard-status','選択期間の集計を取得できません。期間を選び直してください。');matrixWizardVisibility();}}
    finally{if(token===matrixWizard.token){matrixWizard.busy=false;matrixWizardVisibility();}}
  });
  $('matrix-wizard-sort-select').addEventListener('change',()=>{const v=$('matrix-wizard-sort-select').value;if(matrixWizardReady()&&matrixModes.has(v)&&enforceExpiry()){matrixWizard.sort=v;matrixWizardRender();}});
  $('matrix-wizard-reset').addEventListener('click',()=>{if(matrixWizardReady()&&enforceExpiry()){matrixWizard.sort='az';$('matrix-wizard-sort-select').value='az';matrixWizardRender();}});
  $('matrix-dialog').addEventListener('close',()=>{if(!$('matrix-dialog').open){++matrixWizard.token;matrixWizard.busy=false;matrixWizard.doc=null;matrixWizard.scope=null;}});
  function matrixUpdateOrder(){
    matrixSyncOrder();
    if(matrixWizardReady()&&matrixWizard.ref===matrixWizardAll)matrixWizardRender();
    if(!mobile){pcDiagramScope=null;syncPcDiagram();}
  }
  for(const el of document.querySelectorAll('[data-matrix-axis]'))el.addEventListener('change',()=>{const axis=el.dataset.matrixAxis;if((axis==='row'||axis==='col')&&matrixModes.has(el.value)&&enforceExpiry()){matrixSetAxisMode(matrixOrder,axis,el.value);matrixUpdateOrder();}else matrixSyncOrder();});
  for(const el of document.querySelectorAll('[data-matrix-reference]'))el.addEventListener('change',()=>{if(enforceExpiry()&&(el.value===''||roster().includes(el.value))){matrixReference=el.value;matrixUpdateOrder();}else matrixSyncReference();});
  for(const el of document.querySelectorAll('[data-matrix-reset]'))el.addEventListener('click',()=>{if(enforceExpiry()){matrixOrder.row='az';matrixOrder.col='az';matrixUpdateOrder();}});
  function renderMatrix(table=$('matrix-table'),fullRoster=false){const rows=sorted('matchup');table.replaceChildren();const extra=fullRoster?roster():[];let rowIds=[...new Set([...extra,...rows.map(r=>r.id[0])])],colIds=[...new Set([...extra,...joined().map(r=>r.id),...rows.flatMap(r=>r.id)])];matrixSyncOrder();const metrics=new Map(joined().map(r=>[r.id,r])),index=new Map(rows.map(r=>[JSON.stringify(r.id),r]));const mode=[matrixOrder.row,matrixOrder.col].find(v=>v.startsWith('affinity-')),focus=!!(mode&&matrixReference&&roster().includes(matrixReference));table.classList.toggle('pt-matrix-focus',focus);table.setAttribute('aria-label','全相性表 / '+rankLabel()+periodDisplaySuffix(active.doc));if(focus){renderMatrixFocus(table,roster(),matrixReference,mode,index);return;}rowIds.sort(matrixComparator(matrixOrder.row,metrics,'row',index));colIds.sort(matrixComparator(matrixOrder.col,metrics,'col',index));const keyed=(id,mode)=>{const n=identity(id),m=metrics.get(id),k=mode.split('-')[0],text=k==='win'?(m?.w?pct(m.w.win_rate):'—'):k==='usage'?(m?.u?pct(m.u.share):'—'):k==='count'?(m?.w?fmt(m.w.denominator)+'回':'—'):'';if(text)n.append(elt('small','pt-matrix-key',text));return n;};const thead=elt('thead'),head=elt('tr');const corner=elt('th','','自キャラ / 相手');corner.scope='col';head.append(corner);for(const id of colIds){const th=elt('th');th.scope='col';th.append(keyed(id,matrixOrder.col));head.append(th);}thead.append(head);const tbody=elt('tbody');for(const id of rowIds){const tr=elt('tr',id===chosen?'sel':''),th=elt('th');if(fullRoster)tr.dataset.character=id;th.scope='row';th.append(keyed(id,matrixOrder.row));tr.append(th);for(const opp of colIds){const r=index.get(JSON.stringify([id,opp])),td=elt('td',r?(r.win_rate>=.55?'heat-high':r.win_rate<=.45?'heat-low':''):'');if(r)td.append(rateNode(r.win_rate,r.partial),elt('small','',selectedRank?pairCounts(r):'n='+fmt(r.denominator)));else td.textContent='—';tr.append(td);}tbody.append(tr);}table.append(thead,tbody);}
  // PC only: SF6-style full directional diagram, reusing the existing validated matchup rows.
  let pcDiagramScope=null,pcDiagramNear=typeof IntersectionObserver!=='function';
  function clearPcDiagram(message){if(mobile)return;const table=$('pc-diagram-table');if(!table)return;table.replaceChildren();pcDiagramScope=null;setText('pc-diagram-status',message);}
  // PeriodMatrixUI01: visible horizontal navigation for the wide PC matchup matrix.
  function installPcMatrixPan(){
    if(mobile)return;
    const area=$('pc-diagram-scroll'),table=$('pc-diagram-table');
    if(!area||!table||$('pc-matrix-pan'))return;
    const shell=elt('div','pt-matrix-scroll-shell');
    const makeAxis=(vertical)=>{
      const nav=elt('div',vertical?'pt-matrix-pan-y':'pt-matrix-pan');
      nav.id=vertical?'pc-matrix-pan-y':'pc-matrix-pan';
      nav.setAttribute('role','group');nav.setAttribute('aria-label',vertical?'相性表の縦スクロール':'相性表の横スクロール');
      const prev=elt('button','',vertical?'▲':'◀ 左へ'),next=elt('button','',vertical?'▼':'右へ ▶'),range=elt('input');
      prev.type='button';next.type='button';range.type='range';range.min='0';range.max='0';range.step='1';range.value='0';
      prev.setAttribute('aria-label',vertical?'上へ':'左へ');next.setAttribute('aria-label',vertical?'下へ':'右へ');
      range.setAttribute('aria-label',vertical?'相性表の縦位置':'相性表の横位置');range.setAttribute('aria-orientation',vertical?'vertical':'horizontal');
      const prop=vertical?'scrollTop':'scrollLeft',size=vertical?'clientHeight':'clientWidth',extent=vertical?'scrollHeight':'scrollWidth';
      const sync=()=>{
        const max=Math.max(0,area[extent]-area[size]),pos=Math.max(0,Math.min(max,area[prop]));
        nav.hidden=max<1;range.max=String(max);range.value=String(Math.round(pos));range.disabled=max<1;
        prev.disabled=pos<=1;next.disabled=pos>=max-1;
      };
      const step=direction=>area.scrollBy({[vertical?'top':'left']:direction*Math.max(80,Math.round(area[size]*.75)),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
      prev.addEventListener('click',()=>step(-1));next.addEventListener('click',()=>step(1));
      range.addEventListener('input',()=>{area[prop]=Number(range.value);sync();});
      nav.append(prev,range,next);return {nav,sync};
    };
    const x=makeAxis(false),y=makeAxis(true),sync=()=>{x.sync();y.sync();};
    area.before(x.nav,shell);shell.append(area,y.nav);
    area.classList.add('pt-custom-scrollbars');
    area.addEventListener('scroll',sync,{passive:true});
    if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(sync);observer.observe(area);observer.observe(table);}
    else window.addEventListener('resize',sync,{passive:true});
    new MutationObserver(sync).observe(table,{childList:true,subtree:true});
    sync();
  }
  function syncPcDiagram(){if(mobile)return;const table=$('pc-diagram-table'),host=$('pc-diagram');if(!table||!host)return;
    if(pcDiagramScope!==rankView()){table.replaceChildren();pcDiagramScope=null;setText('pc-diagram-status',active.scope?'表示位置に近づくと対戦ダイヤグラムを描画します':'集計待ち');}
    if(!active.scope||host.hidden||!pcDiagramNear)return;
    if(pcDiagramScope!==rankView()){if(!available('matchup')){setText('pc-diagram-status',selectedRank?rankMissingText('matchup'):'掲載できる相性データがありません');return;}renderMatrix(table,true);pcDiagramScope=rankView();setText('pc-diagram-status','縦＝自キャラ／横＝相手。n=勝率の集計参加回数（勝利数＋敗北数）。同キャラ対戦は1試合につき2回。— は未掲載（0%ではありません）。');}
    else for(const tr of table.querySelectorAll('tbody tr'))tr.classList.toggle('sel',tr.dataset.character===chosen);
  }
  if(!mobile&&$('pc-diagram')){
    if(typeof IntersectionObserver==='function')new IntersectionObserver(entries=>{pcDiagramNear=entries.some(e=>e.isIntersecting);if(pcDiagramNear)syncPcDiagram();},{rootMargin:'160px'}).observe($('pc-diagram'));
    $('pc-diagram-toggle').addEventListener('click',()=>{if(!enforceExpiry())return;const host=$('pc-diagram'),list=$('pc-matchup-list'),toList=!host.hidden;host.hidden=toList;list.hidden=!toList;$('pc-matchup-filter').hidden=!toList;const button=$('pc-diagram-toggle');button.textContent=toList?'対戦ダイヤグラム':'選択キャラ一覧';button.setAttribute('aria-expanded',String(toList));if(!toList){if(typeof IntersectionObserver!=='function')pcDiagramNear=true;syncPcDiagram();}});
  }
  async function load(){clearData('公開集計を確認中');try{const r=await fetch('./wavu/stats-snapshot.json',{mode:'same-origin',credentials:'omit',cache:'no-store',redirect:'error'});if(!r.ok)throw Error('取得不可');const cap=2*1024*1024;if(Number(r.headers.get('content-length')||0)>cap)throw Error('容量上限');const reader=r.body.getReader();let bytes=0,parts=[];while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>cap){await reader.cancel();throw Error('容量上限');}parts.push(value);}const data=new Uint8Array(bytes);let pos=0;for(const v of parts){data.set(v,pos);pos+=v.length;}const d=validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data)));if(!allowStalePublicAggregate&&Date.now()>=Date.parse(d.expires))throw Error('期限切れ');active.doc=d;populateScope();render();const remaining=Date.parse(d.expires)-Date.now();if(remaining>0)active.expiresTimer=setTimeout(enforceExpiry,Math.min(remaining+50,2147483647));}catch(_){clearData(allowStalePublicAggregate?'公開集計の取得・検証に失敗':'データ未提供・期限切れ');}}
  $('main-sort').addEventListener('change',()=>{if(enforceExpiry()){sort=$('main-sort').value;renderRanking();}});
  $('rank-sort').addEventListener('change',()=>{if(enforceExpiry()){rankSort=$('rank-sort').value;rankDesc=false;const dir=$('rank-dir');dir.options[0].textContent=rankSort==='share'?'多い順':'低い段位順';dir.options[1].textContent=rankSort==='share'?'少ない順':'高い段位順';dir.value='normal';renderRank();}});
  $('rank-dir').addEventListener('change',()=>{if(enforceExpiry()){rankDesc=$('rank-dir').value==='reverse';renderRank();}});
  for(const id of ['rank-toggle','rank-toggle-bottom'])$(id).addEventListener('click',()=>{if(enforceExpiry()){showAll=!showAll;renderRanking();if(!showAll&&id==='rank-toggle-bottom')$('rank-toggle').focus();}});
  $('char-strip').addEventListener('keydown',e=>{const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(!k||!e.target.classList.contains('rn-chip'))return;const v=[...$('char-strip').children].filter(b=>!b.hidden),i=v.indexOf(e.target),n=v[i+k];if(n){e.preventDefault();n.focus();}});
  $('char-strip').addEventListener('click',e=>{const b=e.target.closest('.rn-chip');if(b&&enforceExpiry()){setChosen(b.dataset.character);openCharacter(b.dataset.character,b);}});
  $('scatter-select').addEventListener('change',()=>{if(enforceExpiry())setChosen($('scatter-select').value);});
  $('scatter-mode').addEventListener('change',()=>{if(enforceExpiry()){scatterScale=$('scatter-mode').value;renderScatter();}});
  $('scatter-filter').addEventListener('change',()=>{if(enforceExpiry())renderScatter();});
  narrow.addEventListener?.('change',()=>{if(active.doc)renderScatter();});
  function switchScope(region){$('global-panel').hidden=region;$('region-box').hidden=!region;$('global-switch').setAttribute('aria-pressed',String(!region));$('legion-switch').setAttribute('aria-pressed',String(region));if(!region)enforceExpiry();}
  $('global-switch').addEventListener('click',()=>switchScope(false));$('legion-switch').addEventListener('click',()=>switchScope(true));
  $('matchup-char-select').addEventListener('change',()=>{if(!enforceExpiry())return;const id=$('matchup-char-select').value;if(id===''||roster().includes(id))setChosen(id);else syncMatchupSelect();});
  $('match-switch').addEventListener('change',()=>{if(enforceExpiry()){matchMode=$('match-switch').value;renderMatchup();}});
  for(const b of document.querySelectorAll('[data-open-detail]'))b.addEventListener('click',()=>{if(enforceExpiry()){detailType=b.dataset.openDetail;dsort=detailType==='win'?'win':'usage';detailFilterChoices(detailType==='matchup'&&chosen?chosen:'');detailPeriodReset();renderDetails();show('detail-dialog');}});
  $('detail-tabs').addEventListener('change',()=>{if(enforceExpiry()){detailType=$('detail-tabs').value;detailPeriodReset();detailFilterChoices('');renderDetails();}});
  $('detail-sort').addEventListener('change',()=>{if(enforceExpiry()){dsort=$('detail-sort').value;renderDetails();}});
  let detailFrame=0;function scheduleDetail(){if(detailFrame)cancelAnimationFrame(detailFrame);detailFrame=requestAnimationFrame(()=>{detailFrame=0;if($('detail-dialog').open&&enforceExpiry())renderDetails();});}
  $('detail-filter').addEventListener('change',scheduleDetail);
  $('detail-period-select').addEventListener('change',detailPeriodChange);
  $('detail-dialog').addEventListener('close',()=>{if(!$('detail-dialog').open)detailPeriodReset();});
  for(const [id,step] of [['detail-prev',-1],['detail-next',1]])$(id).addEventListener('click',()=>{if(detailFrame){cancelAnimationFrame(detailFrame);detailFrame=0;}if(enforceExpiry()){detailPage+=step;renderDetails(false);}});
  $('matrix-open').addEventListener('click',()=>{if(enforceExpiry()){matrixWizardInit();show('matrix-dialog');matrixWizardVisibility();}});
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
  let clockTimer,freshMinute=-1;function clockLoop(){clearTimeout(clockTimer);if(document.hidden)return;clock();const minute=Math.floor(Date.now()/60000);if(active.doc&&minute!==freshMinute){freshMinute=minute;enforceExpiry();}clockTimer=setTimeout(clockLoop,1000-Date.now()%1000+8);}
  for(const id of ['detail-dialog','matrix-dialog'])$(id).querySelector('.dialog-header').after(globalRankControl());
  clockLoop();document.addEventListener('visibilitychange',clockLoop);window.addEventListener('pageshow',clockLoop);window.addEventListener('pagehide',()=>clearTimeout(clockTimer));
  // Period03: read-only period archive UI. Default daily path remains unchanged.
  const PERIOD_DAYS=Object.freeze({day:1,week:7,month:30,year:365});
  const PERIOD_LABEL=Object.freeze({day:'日',week:'週',month:'月',year:'年',last7:'過去7日',last30:'過去30日',last365:'過去365日',range:'任意期間'});
  const PERIOD_CAP=2*1024*1024, INDEX_CAP=512*1024, PERIOD_ROOT='./wavu/periods/';
  const BF45_ROOT='./wavu/history32/'; const BF45_ANCHOR='2026-12-07'; const BF45_GEN='bb7950217db48338cc7b968cba9bbe3b77cea3e85cca43ac701231e3d316e27d';
  const PERIOD7_KINDS=['day','week','month','year','last7','last30','last365','range'];
  let characterPeriodPending=false;
  function panelPeriodControl(title,insideCharacter=false){
    const label=elt('label','cond');
    const select=acSelect(title+'の集計期間', [['','集計期間'],...PERIOD7_KINDS.map(kind=>[kind,PERIOD_LABEL[kind]])]);
    select.options[0].disabled=true;select.dataset.panelPeriod='';select.disabled=true;
    select.value=detailPeriodKind();
    select.addEventListener('change',async()=>{
      const kind=select.value;
      if(!PERIOD7_KINDS.includes(kind)||!enforceExpiry()||pstate.busy||pstate.initializing){syncPanelPeriods();return;}
      const character=insideCharacter&&characterDialog?.open?characterId:'';
      characterPeriodPending=!!character;
      try{
        await (kind==='range'?periodSelect(kind):periodTabAction(kind));
        if(character&&characterDialog.open&&roster().includes(character))acChoose(character);
      }finally{
        characterPeriodPending=false;
        syncPanelPeriods();
      }
    });
    label.append(elt('span','','集計期間'),select);return label;
  }
  function syncPanelPeriods(){
    const kind=detailPeriodKind();
    for(const select of document.querySelectorAll('[data-panel-period]')){
      select.value=pstate.busy?pstate.requested:kind;
      select.disabled=pstate.busy||pstate.initializing||!active.doc;
    }
  }
  const pstate={latest:null,index:null,controller:null,seq:0,shown:'day',requested:'day',anchor:'',generation:'',busy:false,initializing:true};
  const pcheck=(ok)=>{if(!ok)throw Error('PERIOD_FORMAT');};
  const pkeys=(v,ks)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===ks.slice().sort().join(',');
  const pint=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
  const phash=h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h);
  const pdate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
  const pshift=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+86400000*n).toISOString().slice(0,10);
  const ptime=d=>d+'T13:20:00Z';
  // Unknown labels are the exact bounded numeric fallbacks already allowed by the fixed publisher.
  // No guessed identity, no ID alias merge, no invented image. Unknown names outside the contract fail closed.
  const periodCharId=(id,known)=>typeof id==='string'&&validName(id)&&(known.has(id)||Object.prototype.hasOwnProperty.call(jp,id)||(/^未確認キャラID (0|[1-9][0-9]{0,9})$/.test(id)&&Number(id.slice('未確認キャラID '.length))<4294967296));
  const periodRankId=(id,known)=>typeof id==='string'&&validName(id)&&(known.has(id)||/^段位ID (?:[0-9]|[1-9][0-9])$/.test(id));
  const formatRankPeople=count=>fmt(count)+'人';
  const isMultiDayRank=()=>!!active.doc?.periodMeta&&active.doc.periodMeta.kind!=='day';
  const pshortRank=()=>isMultiDayRank()?'各日の最終段位で集計した延べ人数':'期間内の最終段位';
  function periodIndex(v){
    pcheck(pkeys(v,['schema','latest','entries'])&&v.schema==='project-t-period-index/1'&&pdate(v.latest)&&v.entries&&typeof v.entries==='object'&&!Array.isArray(v.entries));
    const dates=Object.keys(v.entries);pcheck(dates.length>=1&&dates.length<=3660&&dates.every(d=>pdate(d)&&phash(v.entries[d]))&&dates.sort().at(-1)===v.latest);return v;
  }
  function periodManifest(v,anchor){
    pcheck(pkeys(v,['schema','as_of','files'])&&v.schema==='project-t-period-generation/1'&&v.as_of===anchor&&pkeys(v.files,Object.keys(PERIOD_DAYS).map(k=>k+'.json')));
    for(const x of Object.values(v.files))pcheck(pkeys(x,['sha256','bytes'])&&phash(x.sha256)&&pint(x.bytes,1,PERIOD_CAP));return v;
  }
  function periodAdapt(v,kind,anchor,chars,ranks){
    const days=PERIOD_DAYS[kind];pcheck(days&&pdate(anchor)&&pkeys(v,['schema','period','requested_days','first_day_jst','last_day_jst','day_boundary_jst','available_days','missing_days','coverage_complete','match_count','note','scopes']));
    const first=pshift(anchor,1-days),calendar=Array.from({length:days},(_,i)=>pshift(first,i));
    pcheck(v.schema==='project-t-period-preview/1'&&v.period===kind&&v.requested_days===days&&v.first_day_jst===first&&v.last_day_jst===anchor&&v.day_boundary_jst==='22:20'&&pint(v.available_days,0,days)&&Array.isArray(v.missing_days)&&v.missing_days.length===days-v.available_days&&v.coverage_complete===(days===v.available_days)&&pint(v.match_count,0,days*1000000)&&typeof v.note==='string'&&v.note.length<=500&&Array.isArray(v.scopes)&&v.scopes.length<=8);
    const missing=new Set(v.missing_days),present=new Set(calendar.filter(d=>!missing.has(d)));pcheck(missing.size===v.missing_days.length&&[...missing].every(d=>calendar.includes(d))&&present.size===v.available_days);
    const allDays=new Set(),patches=new Set();let sideTotal=0;const scopes=[];
    for(const e of v.scopes){
      pcheck(pkeys(e,['patch','days','metrics'])&&/^game_version [1-9][0-9]{0,5}$/.test(e.patch)&&!patches.has(e.patch)&&Array.isArray(e.days)&&e.days.length>0&&new Set(e.days).size===e.days.length&&e.days.every(d=>present.has(d))&&pkeys(e.metrics,['rank','usage','win','matchup']));
      patches.add(e.patch);e.days.forEach(d=>allDays.add(d));const m=e.metrics,n=m.usage.sample_count;
      pcheck(pint(n,2,e.days.length*2000000)&&n%2===0&&m.win.sample_count===n&&m.matchup.sample_count===n&&pint(m.rank.sample_count,1,n));sideTotal+=n;
      const metrics={},seen={};for(const k of ['rank','usage','win','matchup']){
        const x=m[k],dist=k==='rank'||k==='usage',pair=k==='matchup',countKey=dist?'count':'denominator';
        pcheck(pkeys(x,['sample_count','published_row_count_total','rows','unit'])&&pint(x.sample_count,1,n)&&x.unit===(k==='rank'?'daily_player_observations':'match_sides')&&Array.isArray(x.rows)&&x.rows.length>=1&&x.rows.length<=(pair?4096:100));
        const rows=[],map=new Map();let sum=0;
        for(const r of x.rows){
          pcheck(pkeys(r,dist?['id','days_with_published_row','patch_days','count','share_lower_bound']:['id','days_with_published_row','patch_days','denominator','wins','losses','win_rate']));
          pcheck(pair?Array.isArray(r.id)&&r.id.length===2&&r.id.every(id=>periodCharId(id,chars)):(k==='rank'?periodRankId(r.id,ranks):periodCharId(r.id,chars)));
          const sig=JSON.stringify(r.id),c=r[countKey];pcheck(!map.has(sig)&&r.patch_days===e.days.length&&pint(r.days_with_published_row,1,e.days.length)&&pint(c,30,x.sample_count));sum+=c;
          let row;if(dist){pcheck(Number.isFinite(r.share_lower_bound)&&Math.abs(r.share_lower_bound-c/x.sample_count)<=1e-8);row={id:r.id,count:c,share:r.share_lower_bound};}
          else{pcheck(pint(r.wins,0,c)&&pint(r.losses,0,c)&&r.wins+r.losses===c&&Number.isFinite(r.win_rate)&&Math.abs(r.win_rate-r.wins/c)<=1e-8);row={id:r.id,denominator:c,win_rate:r.win_rate,...(pair?{wins:r.wins,losses:r.losses}:{})};}
          map.set(sig,row);rows.push(row);
        }
        pcheck(sum===x.published_row_count_total&&sum<=x.sample_count);seen[k]=map;metrics[k]={status:'AVAILABLE_AGGREGATE',sample_count:x.sample_count,rows};
      }
      pcheck(seen.usage.size===seen.win.size);for(const [id,r] of seen.win)pcheck(seen.usage.get(id)?.count===r.denominator);
      for(const r of seen.matchup.values()){const [a,b]=r.id,other=seen.matchup.get(JSON.stringify([b,a]));pcheck(other&&other.denominator===r.denominator&&Math.abs(other.win_rate+r.win_rate-1)<=1e-8&&r.denominator<=seen.usage.get(JSON.stringify(a))?.count&&r.denominator<=seen.usage.get(JSON.stringify(b))?.count);}
      scopes.push({scope:{patch:e.patch,region:'地域情報なし（全件）',rank_scope:'全段位（期間内試合）',period_start:ptime(pshift(first,-1)),period_end:ptime(anchor)},metrics,periodDays:e.days.slice().sort()});
    }
    pcheck(allDays.size===present.size&&sideTotal===v.match_count*2&&(v.available_days===0)===(scopes.length===0));
    return {minimum_count:30,match_count:v.match_count,source:'Wavu Wank (PROJECT T独自集計)',source_url:'https://wank.wavu.wiki/api',observed:null,expires:null,history:[],scope_note:`収録 ${v.available_days}/${days}日。日別掲載行のみ合算。使用率・段位割合は掲載分の下限値。勝率は掲載分の勝敗母数で加重。欠損・未掲載は0ではありません。`,periodMeta:{kind,anchor,first,days,available:v.available_days,missing:[...missing].sort()},scopes};
  }
  async function periodRead(path,limit,signal,expected,history=false,root=history?BF45_ROOT:PERIOD_ROOT){
    const res=await fetch(root+path,{mode:'same-origin',credentials:'omit',cache:expected?'default':'no-store',redirect:'error',signal});pcheck(res.ok&&Number(res.headers.get('content-length')||0)<=limit&&res.body);
    const reader=res.body.getReader();let n=0,parts=[];try{while(true){const {value,done}=await reader.read();if(done)break;n+=value.byteLength;if(n>limit)throw Error('PERIOD_CAP');parts.push(value);}}catch(e){try{await reader.cancel();}catch(_){}throw e;}
    const bytes=new Uint8Array(n);let pos=0;for(const part of parts){bytes.set(part,pos);pos+=part.length;}
    if(expected){pcheck(!expected.bytes||expected.bytes===n);pcheck(globalThis.crypto?.subtle);const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');pcheck(h===expected.sha256);}
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  }
  function periodLabels(){const label=$('tile-players').previousElementSibling,sub=$('tile-players').nextElementSibling;if(label)label.textContent=isMultiDayRank()?'延べ人数':'観測プレイヤー数';if(sub)sub.textContent=isMultiDayRank()?'同じ人も日ごとに数えます':'最終段位ベース';}
  // Freshness is not coverage. Use the local clock only; no network polling or fabricated failures.
  function dueDay(now){return new Date(now+30600000-86400000).toISOString().slice(0,10);}
  function freshnessState(now,anchor,indexLatest,dailyDay,available,days){
    const due=dueDay(now),reference=[due,dailyDay||''].sort().at(-1);
    const historical=!!indexLatest&&anchor<indexLatest;
    const latestBehind=!!indexLatest&&indexLatest<reference;
    const missing=days-available;
    return {due,reference,historical,latestBehind,missing,selectedBehind:anchor<reference,
      dailyAhead:!!dailyDay&&!!indexLatest&&dailyDay>indexLatest,indexAhead:!!dailyDay&&!!indexLatest&&indexLatest>dailyDay};
  }
  function dailyEndDay(d){return fullDayWavuRequests(d?.requests)&&d.scopes?.length?new Date(Date.parse(d.scopes[0].scope.period_end)+32400000).toISOString().slice(0,10):null;}
  function periodFreshness(){const m=active.doc.periodMeta,f=freshnessState(Date.now(),m.anchor,pstate.index?.latest,dailyEndDay(pstate.latest),m.available,m.days);
    const coverage=f.missing?'一部収録':'収録完了';const selected=f.historical?'過去日を表示中':f.selectedBehind?'更新遅延の可能性':'保存済み集計';
    const gap=f.latestBehind?' / 保存日一覧が基準より古い':f.indexAhead?' / 日次と期間の更新日が不一致':'';
    const note=` / 表示対象 ${m.anchor} / 更新確認基準 ${f.due}（端末時計・JST 00:30）${pstate.index?' / 取得済み保存日一覧の末尾 '+pstate.index.latest:' / 保存日一覧未確認'}${dailyEndDay(pstate.latest)?' / 取得済み日次 '+dailyEndDay(pstate.latest):' / 24時間日次未確認'}${gap}`;
    setText('info-observed','期間別集計・元観測日時未収録');setText('info-expires','表示期限なし（更新状態は別判定）');const label=$('info-expires').previousElementSibling;if(label)label.textContent='表示期限';setText('data-status',`期間別集計 / ${coverage} / ${selected}${gap}`);setText('validity',`${PERIOD_LABEL[m.kind]} / 収録 ${m.available}/${m.days}日・選択バージョン ${active.scope.periodDays.length}日${note}。${ptNoW(active.doc.scope_note)}`);periodLabels();}
  function periodStatusVisibility(){const msg=$('period-message'),status=$('period-status');if(status&&msg)status.hidden=msg.hidden;}
  function periodStatus(msg,quiet=false){const node=$('period-message');setText('period-message',msg);if(node)node.hidden=quiet||!msg;periodStatusVisibility();}
  function periodControls(){
    const selected=PERIOD_LABEL[pstate.requested],shown=active.doc?(active.doc.periodMeta?PERIOD_LABEL[pstate.shown]+'別':'日次'):'なし';
    for(const b of $('period-tabs').querySelectorAll('button')){b.disabled=pstate.initializing;b.setAttribute('aria-pressed',String(b.dataset.period===pstate.requested));}
    $('period-tabs').setAttribute('aria-busy',String(pstate.busy));
    setText('period-selection','選択：'+selected+' / 表示中：'+shown);
    for(const [id,show] of [['period7-month',['week','month'].includes(pstate.requested)],['period7-week',pstate.requested==='week'],['period7-year',pstate.requested==='year']]){const x=$(id);if(x){x.closest('label').hidden=!show;x.disabled=pstate.busy||pstate.initializing||!pstate.index;}}
    const range=pstate.requested==='range';
    for(const id of ['period-range-from','period-range-to']){const x=$(id);if(x){x.closest('label').hidden=!range;x.disabled=pstate.initializing||pstate.busy||!pstate.index||!x.options.length;}}
    const apply=$('period-range-apply');if(apply){apply.hidden=!range;apply.disabled=pstate.initializing||pstate.busy||!rangeSelectionValid();}
    const hint=$('period-range-hint');if(hint){hint.hidden=!range;hint.textContent=rangeSummary();}
    const date=$('period-date');date.closest('label').hidden=!['day'].includes(pstate.requested);date.disabled=pstate.initializing||pstate.busy||!pstate.index||date.options.length<2;
    $('period-commands').hidden=!range;
    periodStatusVisibility();
    if($('detail-dialog').open)detailPeriodSync();
    syncPanelPeriods();window.PT_DATE_CONTROLS?.sync();
  }
  function rangeSelectionValid(){const from=$('period-range-from')?.value,to=$('period-range-to')?.value;return !!(pstate.index&&pdate(from)&&pdate(to)&&from<=to&&Object.prototype.hasOwnProperty.call(pstate.index.entries,from)&&Object.prototype.hasOwnProperty.call(pstate.index.entries,to)&&(Date.parse(to)-Date.parse(from))/86400000<3660);}
  function rangeSummary(){if(!pstate.index)return '保存日一覧を取得後に選択できます。';if(!rangeSelectionValid())return '開始日と終了日を正しい順序で選択してください（最大3660日）。';const from=$('period-range-from').value,to=$('period-range-to').value,total=(Date.parse(to)-Date.parse(from))/86400000+1,n=Object.keys(pstate.index.entries).filter(d=>d>=from&&d<=to).length;return '選択 '+from+' ～ '+to+' / 収録 '+n+'/'+total+'日（適用前）';}
  function periodDates(index){
    const s=$('period-date');s.replaceChildren();
    for(const d of Object.keys(index.entries).sort().reverse()){const o=elt('option','',d);o.value=d;s.append(o);}
    const day=pstate.anchor||dailyEndDay(pstate.latest);
    // Never select a disabled phantom date. Keep the latest actually archived day selected.
    const outside=day&&!Object.prototype.hasOwnProperty.call(index.entries,day);
    s.value=outside?index.latest:(day||index.latest);
    if(outside){const o=elt('option','',day+'（保存日一覧外・選択不可）');o.value='';o.disabled=true;s.prepend(o);s.value=index.latest;}
    s.hidden=s.options.length<2;const shown=$('period-date-fixed');shown.hidden=!s.hidden;shown.textContent=s.hidden?s.value:'保存日を取得後に選択';
    const saved=Object.keys(index.entries).sort(),defaultFrom=saved.find(d=>d>=pshift(index.latest,-6))||index.latest;
    for(const [id,size,def] of [['period7-month',7,index.latest.slice(0,7)],['period7-year',4,index.latest.slice(0,4)]]){const x=$(id);if(!x)continue;const previous=x.value,values=[...new Set(saved.map(d=>d.slice(0,size)))].reverse();x.replaceChildren();for(const v of values){const o=elt('option','',size===7?v.slice(0,4)+'年 '+Number(v.slice(5))+'月':v+'年');o.value=v;x.append(o);}x.value=values.includes(previous)?previous:def;}
    period7SyncWeeks();
    for(const [id,def] of [['period-range-from',defaultFrom],['period-range-to',index.latest]]){const x=$(id);if(!x)continue;const prior=x.value;x.replaceChildren();for(const d of [...saved].reverse()){const o=elt('option','',d);o.value=d;x.append(o);}x.value=saved.includes(prior)?prior:def;}
    window.PT_DATE_CONTROLS?.sync();
  }
  function periodCommit(doc,kind,anchor,gen,keepMatrix=false,keepDetail=false){const oldDoc=active.doc,oldScope=active.scope,oldChosen=chosen;for(const id of ['detail-dialog','matrix-dialog'])if(!(keepMatrix&&id==='matrix-dialog')&&!(keepDetail&&id==='detail-dialog'))closeDialog(id);if(!characterPeriodPending)clearCharacter();const apply=(d,s)=>{clearTimeout(active.expiresTimer);active.expiresTimer=null;active.doc=d;active.scope=s;buildConditions();render();periodLabels();if(!d.periodMeta){const remaining=Date.parse(d.expires)-Date.now();if(remaining>0)active.expiresTimer=setTimeout(enforceExpiry,Math.min(remaining+50,2147483647));}};try{apply(doc,doc.scopes.find(s=>s.scope.patch===(doc.scopes[0].combined?versionPicked:oldScope?.scope.patch))||doc.scopes[0]);}catch(e){chosen=oldChosen;try{if(oldDoc&&oldScope)apply(oldDoc,oldScope);else clearData('集計未提供');}catch(_){clearData('集計表示に失敗');}throw e;}pstate.shown=kind;pstate.anchor=anchor;pstate.generation=gen;trendReset();}
  // Period7: verified public day archive -> existing shared chart/detail model.
  // No external match-data requests. Unpublished rows are never converted to zero-valued rows.
  function period7DefaultCalendar(latest){
    if(!pdate(latest))return;
    const m=$('period7-month'),y=$('period7-year');
    if(m&&!m.dataset.userSelected)m.value=latest.slice(0,7);
    if(y&&!y.dataset.userSelected)y.value=latest.slice(0,4);
    const w=$('period7-week');
    period7SyncWeeks();
    if(w&&!w.dataset.userSelected){const d=Number(latest.slice(8,10));w.value=String(Math.min(5,Math.floor((d-1)/7)+1));}
  }
  // A fifth calendar week does not exist in 28-day February. Never offer an impossible range.
  function period7SyncWeeks(){
    const month=$('period7-month')?.value,week=$('period7-week');
    if(!week||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month||''))return;
    const days=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),0)).getUTCDate();
    for(const option of week.options)option.disabled=Number(option.value)>Math.ceil(days/7);
    if(week.selectedOptions[0]?.disabled){week.value=String(Math.ceil(days/7));delete week.dataset.userSelected;}
  }
  function period7Options(kind,anchor){
    const latest=pstate.index?.latest||anchor;
    const month=$('period7-month')?.value||latest.slice(0,7);
    const week=Number($('period7-week')?.value||1);
    const year=Number($('period7-year')?.value||latest.slice(0,4));
    return {day:anchor||latest,month,week,year,...(kind==='range'?{from:$('period-range-from').value,to:$('period-range-to').value}:{})};
  }
  function periodReadFailureText(days){
    return days?.length?' / 保存日取得・検証失敗 '+days.length+'日（'+days.slice(0,5).join('、')+(days.length>5?' ほか':'')+'）。該当日を除外。':'';
  }
  function period7Combined(scopes,m){
    const metrics={};
    for(const k of ['rank','usage','win','matchup']){
      const dist=k==='rank'||k==='usage',map=new Map();let sample=0;
      for(const s of scopes){sample+=s.metrics[k].sample_count;for(const r of s.metrics[k].rows){const key=JSON.stringify(r.id),v=map.get(key)||{id:r.id,n:0,w:0};v.n+=dist?r.count:r.denominator;if(!dist)v.w+=Math.round(r.denominator*r.win_rate);map.set(key,v);}}
      const rows=[...map.values()].map(v=>dist?{id:v.id,count:v.n,share:v.n/sample,share_lower_bound:v.n/sample}:{id:v.id,denominator:v.n,win_rate:v.w/v.n,...(k==='matchup'?{wins:v.w,losses:v.n-v.w}:{})});
      metrics[k]={status:rows.length?'AVAILABLE_AGGREGATE':'NOT_PROVIDED',sample_count:sample,rows};
    }
    // バージョンの切り替わり日は、同じ日が両方の版に入る。日付は1日として数え、件数は総数との一致で確かめる。
    const days=[...new Set(scopes.flatMap(s=>s.periodDays))].sort();pcheck(days.length===m.availableDays&&scopes.every(s=>new Set(s.periodDays).size===s.periodDays.length)&&metrics.usage.sample_count===m.matchCount*2);
    return {combined:true,scope:{patch:ALL_VERSIONS,region:scopes[0].scope.region,rank_scope:scopes[0].scope.rank_scope,period_start:ptime(pshift(m.range.start,-1)),period_end:ptime(m.range.effectiveEnd)},metrics,periodDays:days};
  }
  function period7ToDoc(result){
    const m=result,single=m.scopes.length<2,scopes=m.scopes.map(e=>{
      const metrics={};for(const k of ['rank','usage','win','matchup']){
        const src=e.metrics[k];metrics[k]={status:src.rows.length?'AVAILABLE_AGGREGATE':'NOT_PROVIDED',sample_count:src.sample_count,rows:src.rows.map(r=>k==='rank'||k==='usage'?{id:r.id,count:r.count,share:r.count/src.sample_count,share_lower_bound:r.share_lower_bound}:{id:r.id,denominator:r.count,win_rate:r.win_rate,...(k==='matchup'?{wins:r.wins,losses:r.losses}:{})})};
      }
      return {scope:{patch:e.patch,region:'地域情報なし（全件）',rank_scope:'全段位（期間内試合）',period_start:ptime(pshift(single?m.range.start:e.days[0],-1)),period_end:ptime(single?m.range.effectiveEnd:e.days.at(-1))},metrics,periodDays:e.days};
    });
    pcheck(scopes.length>0&&m.ready);
    if(!single)scopes.unshift(period7Combined(scopes,m));
    return {minimum_count:30,match_count:m.matchCount,source:'Wavu Wank (PROJECT T独自集計)',source_url:'https://wank.wavu.wiki/api',observed:null,expires:null,history:[],scope_note:'公開済み日別掲載行のみ合算。未掲載・欠損は0ではありません。'+m.warning+periodReadFailureText(m.failedDays),periodMeta:{kind:m.kind,anchor:m.range.effectiveEnd,first:m.range.start,days:m.elapsedDays,requestedDays:m.requestedDays,available:m.availableDays,missing:m.missingDays,failedDays:m.failedDays||[]},scopes};
  }
  // HistoricalDateFix02: one validated index and matching per-date roots.
  let historicalRoots={default:PERIOD_ROOT},historicalNote='';
  async function historicalIndex(signal){
    const normal=periodIndex(await periodRead('index.json',INDEX_CAP,signal));
    const roots={default:PERIOD_ROOT};let entries={...normal.entries},note='';
    try{
      const root='./backfill-history/global-2026-12-06-bf28/';
      const res=await fetch(root+'index.json',{credentials:'omit',cache:'no-store',redirect:'error',signal});
      pcheck(res.ok&&Number(res.headers.get('content-length')||0)<=INDEX_CAP);
      const reader=res.body.getReader();let total=0,parts=[];
      while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>INDEX_CAP){await reader.cancel();throw Error('INDEX_CAP');}parts.push(value);}
      const bytes=new Uint8Array(total);let pos=0;for(const part of parts){bytes.set(part,pos);pos+=part.length;}
      const archive=periodIndex(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
      entries={...archive.entries,...normal.entries};
      for(const date of Object.keys(archive.entries))if(!Object.prototype.hasOwnProperty.call(normal.entries,date))roots[date]=root;
      note=' / 履歴アーカイブ '+(Object.keys(roots).length-1)+'日を参照';
    }catch(e){if(signal.aborted)throw e;note=' / 履歴アーカイブ未取得（通常公開分のみ）';}
    pcheck(!signal.aborted);historicalRoots=roots;historicalNote=note;
    return {schema:normal.schema,entries,latest:Object.keys(entries).sort().at(-1)};
  }
  // Per archived day, allow bounded time for the two verified static files and aggregation.
  const period7DeadlineMs=count=>Math.max(60000,Math.min(21600000,30000+count*6000));
  async function period7Select(kind,anchor=null,reload=false,matrixGuard=null,detailGuard=null){
    if(pstate.initializing)return false;
    const seq=++pstate.seq;pstate.controller?.abort();const controller=new AbortController();pstate.controller=controller;pstate.requested=kind;pstate.busy=true;periodControls();periodStatus(PERIOD_LABEL[kind]+'：集計を読み込み中…');
    let timer=setTimeout(()=>controller.abort(),60000);
    try{
      let idx=pstate.index;if(!idx||reload){[idx]=await Promise.all([historicalIndex(controller.signal),refreshRankHistoryIndex(controller.signal)]);pcheck(seq===pstate.seq&&!controller.signal.aborted);pstate.index=idx;periodDates(idx);period7DefaultCalendar(idx.latest);}
      pcheck(!!window.PT_PERIOD7&&!!window.PT_PERIOD7_ENGINE);
      if(kind==='range'&&!rangeSelectionValid())throw Error('INVALID_RANGE');
      const options=period7Options(kind,anchor||idx.latest);
      const roots=historicalRoots,merged=idx,archiveNote=historicalNote;
      const plan=window.PT_PERIOD7.plan(kind,{...options,latest:idx.latest});
      const total=Object.keys(idx.entries).filter(d=>d>=plan.start&&d<=plan.effectiveEnd).length;
      // Long historical selections must not inherit the old fixed 60-second deadline.
      clearTimeout(timer);timer=setTimeout(()=>controller.abort(),period7DeadlineMs(total));
      const result=await window.PT_PERIOD7_ENGINE.run(kind,options,{index:merged,roots,signal:controller.signal,allowPartialRead:kind!=='day',
        fetcher:(url,opts)=>fetch(url,{...opts,mode:'same-origin',signal:controller.signal}),
        onProgress:(done,count)=>{if(seq===pstate.seq&&!controller.signal.aborted)periodStatus(PERIOD_LABEL[kind]+'：集計を読み込み中 '+done+'/'+count+'日（旧表示を維持）');}
      });
      pcheck(seq===pstate.seq&&!controller.signal.aborted&&(!matrixGuard||matrixGuard())&&(!detailGuard||detailGuard()));
      const doc=period7ToDoc(result);
      periodCommit(doc,kind,result.range.effectiveEnd,'',!!matrixGuard,!!detailGuard);
      if(kind==='day')$('period-date').value=result.range.effectiveEnd;
      periodStatus((kind==='range'?doc.periodMeta.first+' ～ '+doc.periodMeta.anchor+' / ':'')+'収録 '+doc.periodMeta.available+'/'+doc.periodMeta.days+'日'+archiveNote+'。掲載済み行のみ集計。'+(doc.scopes[0].combined?'期間内の'+(doc.scopes.length-1)+'バージョンを合算。':'')+periodReadFailureText(result.failedDays));
      
      refreshFreshness();return true;
    }catch(e){if(seq===pstate.seq){periodStatus(PERIOD_LABEL[kind]+'：選択期間の集計を表示できません。現在の集計を維持。');refreshFreshness();}return false;}
    finally{clearTimeout(timer);if(seq===pstate.seq){pstate.busy=false;pstate.controller=null;periodControls();}}
  }
  async function periodSelect(kind,anchor=null,reload=false,matrixGuard=null,detailGuard=null){
    if(PERIOD7_KINDS.includes(kind))return period7Select(kind,anchor,reload,matrixGuard,detailGuard);
    if(pstate.initializing)return;const seq=++pstate.seq;pstate.controller?.abort();const controller=new AbortController();pstate.controller=controller;pstate.requested=kind;pstate.busy=true;periodControls();periodStatus(PERIOD_LABEL[kind]+'：保存済み集計を確認中…（現在の表示を維持）');const timer=setTimeout(()=>controller.abort(),15000);
    try{let idx=pstate.index;if(!idx||reload){idx=periodIndex(await periodRead('index.json',INDEX_CAP,controller.signal));pcheck(seq===pstate.seq&&!controller.signal.aborted);pstate.index=idx;periodDates(idx);period7DefaultCalendar(idx.latest);refreshFreshness();}anchor=anchor||idx.latest;pcheck(pdate(anchor)&&Object.prototype.hasOwnProperty.call(idx.entries,anchor));let history=false,gen=idx.entries[anchor];
      if(kind!=='day'){
        try{const hi=periodIndex(await periodRead('index.json',INDEX_CAP,controller.signal,null,true));
          if(Object.prototype.hasOwnProperty.call(hi.entries,anchor)){history=true;gen=hi.entries[anchor];}
        }catch(e){if(controller.signal.aborted)throw e;if(anchor===BF45_ANCHOR){history=true;gen=BF45_GEN;}}
      }
      if(pstate.generation===gen&&pstate.shown===kind){pcheck((!matrixGuard||matrixGuard())&&(!detailGuard||detailGuard()));periodStatus(PERIOD_LABEL[kind]+'：確認済みの選択期間を表示中');return true;}
      const base='generations/'+gen+'/',manifest=periodManifest(await periodRead(base+'manifest.json',16384,controller.signal,{sha256:gen},history),anchor),name=kind+'.json';
      const data=await periodRead(base+name,PERIOD_CAP,controller.signal,manifest.files[name],history);
      const doc=periodAdapt(periodExpand05(data),kind,anchor,new Set(Object.keys(window.PT_STAT_EYES||{})),new Set(Object.keys(window.PT_STAT_RANK_IMAGES||{})));pcheck(seq===pstate.seq&&!controller.signal.aborted&&doc.scopes.length>0&&(!matrixGuard||matrixGuard())&&(!detailGuard||detailGuard()));
      periodCommit(doc,kind,anchor,gen,!!matrixGuard,!!detailGuard);$('period-date').value=anchor;periodStatus(`収録 ${doc.periodMeta.available}/${doc.periodMeta.days}日。`);return true;
    }catch(_){if(seq===pstate.seq){periodStatus(PERIOD_LABEL[kind]+'：選択期間の集計を表示できません。'+(active.doc?'表示中の集計は切り替えていません。':'確認済み集計なし。'));refreshFreshness();if(pstate.index)periodDates(pstate.index);}}
    finally{clearTimeout(timer);if(seq===pstate.seq){pstate.busy=false;pstate.controller=null;periodControls();}}
  }
  function periodLatest(keepDetail=false){
    if(pstate.initializing)return;
    ++pstate.seq;pstate.controller?.abort();pstate.controller=null;pstate.busy=false;pstate.requested='day';
    if(!pstate.latest){periodStatus('日：最新日次集計が未取得です。ページを再読み込みしてください。');periodControls();return;}
    if(active.doc!==pstate.latest)periodCommit(pstate.latest,'day','','',false,keepDetail===true);
    pstate.shown='day';pstate.anchor='';pstate.generation='';
    if(pstate.index)periodDates(pstate.index);
    if(!pstate.index&&dailyEndDay(pstate.latest))$('period-date-fixed').textContent=dailyEndDay(pstate.latest);
    periodStatus('',true);periodControls();return true;
  }
  function periodTabAction(kind){if(kind==='range'){++pstate.seq;pstate.controller?.abort();pstate.controller=null;pstate.busy=false;pstate.requested=kind;periodStatus('任意期間：開始日と終了日を選び、期間を適用してください。現在の集計は維持します。');periodControls();return false;}const date=$('period-date').value||null;const historical=!!(date&&pstate.index?.entries[date]&&date!==dailyEndDay(pstate.latest));if(kind==='day'&&pstate.latest&&!historical)return periodLatest();return periodSelect(kind,date);}
  function periodInit(){
    for(const [id,title] of [['card-usage','キャラクターランキング'],['card-rank','全段位分布'],
      ['card-matchup','キャラクター相性'],['card-scatter','使用率と勝率']]){
      $(id).querySelector('header').append(panelPeriodControl(title));
    }
    const panel=elt('section','chart-card rn-card');panel.id='period-card';panel.setAttribute('aria-label','期間別集計');
    const header=elt('header');header.append(elt('h2','','集計期間'));
    const tabs=elt('nav','scope-tabs');tabs.id='period-tabs';tabs.setAttribute('aria-label','期間切替');
    for(const k of PERIOD7_KINDS){const b=elt('button','',PERIOD_LABEL[k]);b.type='button';b.dataset.period=k;b.setAttribute('aria-label',PERIOD_LABEL[k]+'別集計');b.addEventListener('click',()=>periodTabAction(k));tabs.append(b);}
    const selection=elt('small','','選択：日 / 表示中：なし');selection.id='period-selection';header.append(tabs,selection);
    const content=elt('div','card-content'),conditions=elt('div','period-actions'),dateControls=elt('div','period-date-controls'),commands=elt('div','period-commands'),l=elt('label','cond period-date');l.append(elt('span','','集計終了日'));
    const month=elt('select');month.id='period7-month';month.setAttribute('aria-label','対象月');
    const week=elt('select');week.id='period7-week';week.setAttribute('aria-label','月内の週');for(let i=1;i<=5;i++){const o=elt('option','',i+'週（'+(i*7-6)+'日～'+(i===5?'末日':i*7+'日')+'）');o.value=String(i);week.append(o);}
    const year=elt('select');year.id='period7-year';year.setAttribute('aria-label','対象年');
    const period7Apply=()=>periodSelect(pstate.requested,$('period-date').value||null);
    for(const control of [month,week,year])control.addEventListener('change',()=>{control.dataset.userSelected='1';if(control===month)period7SyncWeeks();period7Apply();});
    const ml=elt('label','cond period-month');ml.append(elt('span','','対象月'),month);const wl=elt('label','cond period-week');wl.append(elt('span','','月内の週'),week);const yl=elt('label','cond period-year');yl.append(elt('span','','対象年'),year);dateControls.append(l,ml,wl,yl);
    const date=elt('select');date.id='period-date';date.setAttribute('aria-label','保存日');date.append(elt('option','','保存日を取得後に選択'));date.firstChild.value='';date.hidden=true;
    const fixedDate=elt('strong','','保存日一覧は未取得');fixedDate.id='period-date-fixed';date.addEventListener('change',()=>periodSelect(pstate.requested,date.value));l.append(date,fixedDate);
    for(const [id,label] of [['period-range-from','集計開始日'],['period-range-to','集計終了日']]){const box=elt('label','cond pt-date-range');box.hidden=true;const s=elt('select');s.id=id;s.dataset.ptDatePicker='';s.setAttribute('aria-label',label);s.disabled=true;s.addEventListener('change',periodControls);box.append(elt('span','',label),s);dateControls.append(box);}
    const hint=elt('p','rn-note');hint.id='period-range-hint';hint.hidden=true;dateControls.append(hint);
    const apply=elt('button','','期間を適用');apply.type='button';apply.id='period-range-apply';apply.hidden=true;apply.disabled=true;apply.addEventListener('click',()=>{if(rangeSelectionValid())periodSelect('range');});commands.append(apply);
    commands.id='period-commands';commands.hidden=true;
    conditions.append(dateControls,commands);
    const msg=elt('p','rn-note','最新日次集計を確認中');msg.id='period-message';msg.setAttribute('role','status');msg.setAttribute('aria-live','polite');
    
    // CompactConditions01: keep the existing controls and dynamic data nodes; only relocate their layout.
    const side=elt('div','pt-period-context');side.setAttribute('aria-label','現在の集計条件');
    const rankStatus=elt('p','rn-note');rankStatus.id='global-rank-status';rankStatus.setAttribute('role','status');
    side.append($('conditions'),rankStatus);
    const status=elt('div','pt-period-status');status.id='period-status';status.append(msg);
    content.append(conditions);panel.append(header,content,side,status);$('global-panel').prepend(panel);pstate.busy=true;periodControls();
  }
  async function periodDailyReady(){
    pstate.latest=active.doc;const day=dailyEndDay(pstate.latest);if(day)$('period-date-fixed').textContent=day;
    periodStatus(active.doc?'日：最新日次集計を表示中。保存日一覧を確認中…':'最新日次集計未提供。保存日一覧を確認中…');
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
    try{
      const [idx]=await Promise.all([historicalIndex(controller.signal),refreshRankHistoryIndex(controller.signal)]);pcheck(!controller.signal.aborted);
      periodDates(idx);pstate.index=idx;period7DefaultCalendar(idx.latest);refreshFreshness();
      periodStatus(active.doc?'':'最新日次集計未提供。保存済み期間を選択してください。',!!active.doc);
    }catch(_){
      periodStatus(active.doc?'保存日一覧を取得できません。再読み込みしてください。':'最新日次集計・保存日一覧未取得。再読み込みしてください。');
    }finally{clearTimeout(timer);pstate.initializing=false;pstate.busy=false;periodControls();}
    // 毎日の集計ファイルより新しい日が保存済みなら、開いた時点でその日を出す（古い日を最新として見せない）。操作が始まっていれば何もしない。
    const newest=pstate.index?.latest;
    if(newest&&newest>(day||'')&&pstate.seq===0&&pstate.requested==='day'&&!document.querySelector('dialog[open]'))await period7Select('day',newest);
  }

  // Period04 optional sidecar, never fetched during initial daily load.
  const tstate={seq:0,controller:null,data:null};
  // Period05 compact public JSON -> existing strict Period03 adapter. No requests here.
  function periodExpand05(v){
    if(v?.schema!=='project-t-period-compact/1')return v;
    pcheck(pkeys(v,['schema','period','requested_days','first_day_jst','last_day_jst','day_boundary_jst','available_days','missing_days','coverage_complete','match_count','note','scopes'])&&Array.isArray(v.scopes)&&v.scopes.length<=8);
    const scopes=v.scopes.map(e=>{
      pcheck(pkeys(e,['patch','days','metrics'])&&Array.isArray(e.days)&&e.days.length>=1&&e.days.length<=365&&pkeys(e.metrics,['rank','usage','win','matchup']));
      const metrics={};for(const k of ['rank','usage','win','matchup']){
        const m=e.metrics[k],dist=k==='rank'||k==='usage';pcheck(pkeys(m,['sample_count','rows'])&&pint(m.sample_count,1,730000000)&&Array.isArray(m.rows)&&m.rows.length>=1&&m.rows.length<=(k==='matchup'?4096:100));
        let sum=0;const rows=m.rows.map(x=>{pcheck(Array.isArray(x)&&x.length===(dist?3:4)&&pint(x[1],1,e.days.length)&&pint(x[2],30,m.sample_count));sum+=x[2];const r={id:x[0],days_with_published_row:x[1],patch_days:e.days.length};if(dist)return {...r,count:x[2],share_lower_bound:x[2]/m.sample_count};pcheck(pint(x[3],0,x[2]));return {...r,denominator:x[2],wins:x[3],losses:x[2]-x[3],win_rate:x[3]/x[2]};});
        pcheck(sum<=m.sample_count);metrics[k]={sample_count:m.sample_count,published_row_count_total:sum,rows,unit:k==='rank'?'daily_player_observations':'match_sides'};
      }return {patch:e.patch,days:e.days,metrics};
    });return {...v,schema:'project-t-period-preview/1',scopes};
  }
  function trendPointer05(v,gen,anchor){pcheck(pkeys(v,['schema','base_generation','as_of','manifest_sha256'])&&v.schema==='project-t-period-trend-index/1'&&v.base_generation===gen&&v.as_of===anchor&&phash(v.manifest_sha256));return v.manifest_sha256;}

  function trendManifest(m,gen,anchor){pcheck(pkeys(m,['schema','base_generation','as_of','files'])&&m.schema==='project-t-period-trend-manifest/1'&&m.base_generation===gen&&m.as_of===anchor&&pkeys(m.files,Object.keys(PERIOD_DAYS).map(k=>k+'.json')));for(const v of Object.values(m.files))pcheck(pkeys(v,['sha256','bytes'])&&phash(v.sha256)&&pint(v.bytes,1,PERIOD_CAP));return m;}
  function trendValidate(v,gen,kind,anchor,doc,chars){
    const n=PERIOD_DAYS[kind];pcheck(pkeys(v,['schema','base_generation','period','as_of','current','previous','points'])&&v.schema==='project-t-period-trend/1'&&v.base_generation===gen&&v.period===kind&&v.as_of===anchor&&n&&pdate(anchor));
    function check(x,first,last){const span=(Date.parse(last)-Date.parse(first))/86400000+1;pcheck(pkeys(x,['first','last','days','patches'])&&x.first===first&&x.last===last&&pint(x.days,0,span)&&x.patches&&typeof x.patches==='object'&&!Array.isArray(x.patches)&&Object.keys(x.patches).length<=8);let side=0,dayMax=0;for(const [p,g] of Object.entries(x.patches)){pcheck(/^game_version [1-9][0-9]{0,5}$/.test(p)&&pkeys(g,['days','sides','rows'])&&pint(g.days,1,x.days)&&pint(g.sides,2,g.days*2000000)&&g.sides%2===0&&Array.isArray(g.rows)&&g.rows.length<=100);let seen=new Set(),count=0;for(const r of g.rows){pcheck(Array.isArray(r)&&r.length===4&&periodCharId(r[0],chars)&&!seen.has(r[0])&&pint(r[1],30,g.sides)&&pint(r[2],0,r[1])&&pint(r[3],1,g.days));seen.add(r[0]);count+=r[1];}pcheck(count<=g.sides);side+=g.sides;dayMax=Math.max(dayMax,g.days);}pcheck(side<=x.days*2000000&&(x.days===0)===(side===0)&&dayMax<=x.days);return x;}
    const first=pshift(anchor,1-n),cur=check(v.current,first,anchor);check(v.previous,pshift(first,-n),pshift(first,-1));pcheck(cur.days===doc.periodMeta.available&&Object.keys(cur.patches).length===doc.scopes.length);let sides=0;
    for(const s of doc.scopes){const g=cur.patches[s.scope.patch],m=s.metrics;pcheck(g&&g.days===s.periodDays.length&&g.sides===m.usage.sample_count&&g.rows.length===m.usage.rows.length);const u=new Map(m.usage.rows.map(r=>[r.id,r])),w=new Map(m.win.rows.map(r=>[r.id,r]));for(const [id,c,win] of g.rows)pcheck(u.get(id)?.count===c&&w.get(id)?.denominator===c&&Math.abs(w.get(id).win_rate-win/c)<1e-8);sides+=g.sides;}pcheck(sides===doc.match_count*2);
    const step=kind==='year'?7:1,expected=[];let end=anchor;while(end>=first){const size=Math.min(step,(Date.parse(end)-Date.parse(first))/86400000+1);expected.push([pshift(end,1-size),end]);end=pshift(end,-size);}expected.reverse();pcheck(Array.isArray(v.points)&&v.points.length===expected.length);
    let days=0;const sums=new Map();v.points.forEach((x,i)=>{check(x,...expected[i]);days+=x.days;for(const [p,g] of Object.entries(x.patches)){if(!sums.has(p))sums.set(p,{days:0,sides:0,rows:new Map()});const a=sums.get(p);a.days+=g.days;a.sides+=g.sides;for(const [id,c,w,d] of g.rows){const z=a.rows.get(id)||[0,0,0];z[0]+=c;z[1]+=w;z[2]+=d;a.rows.set(id,z);}}});pcheck(days===cur.days&&sums.size===Object.keys(cur.patches).length);for(const [p,g] of Object.entries(cur.patches)){const a=sums.get(p);pcheck(a&&a.days===g.days&&a.sides===g.sides&&a.rows.size===g.rows.length);for(const [id,c,w,d] of g.rows)pcheck(JSON.stringify(a.rows.get(id))===JSON.stringify([c,w,d]));}return v;
  }
  function trendValues(g,id){if(!g)return null;const row=g.rows.find(r=>r[0]===id);if(!row)return null;const [,c,w,d]=row;return {usage:c/g.sides,win:w/c,ur:1+g.rows.filter(r=>r[1]>c).length,wr:1+g.rows.filter(r=>r[2]*c>w*r[1]).length,days:d,count:c};}
  function trendCompare(v,patch,id){const n=PERIOD_DAYS[v.period],a=v.current.patches[patch],b=v.previous.patches[patch],x=trendValues(a,id),y=trendValues(b,id);const complete=v.current.days===n&&v.previous.days===n&&a?.days===n&&b?.days===n;return {complete:!!complete,matchDelta:complete?(a.sides-b.sides)/2:null,values:complete&&x?.days===n&&y?.days===n?{usage:x.usage-y.usage,win:x.win-y.win,ur:y.ur-x.ur,wr:y.wr-x.wr}:null};}
  const rankTrendUnavailable='この期間の段位別推移・前期間比較は未提供です。';
  const rankTrendCache=new WeakMap(),rankBlockDays=new Map();
  async function rankBlockDay(day,rank,scope){
    try{
      const E=window.PT_PERIOD7_ENGINE;
      if(!rankBlockDays.has(day))rankBlockDays.set(day,E.rankLoad(day,day,{index:rankBlockIndex,fetcher:(url,opts)=>fetch(url,{...opts,mode:'same-origin'})}).then(x=>x.patches));
      // 切り替わり日は1日に2つの版がある。版を選んでいるときは、その版の分だけを使う。
      const patches=await rankBlockDays.get(day),parts=scope.combined?[...patches.values()]:[patches.get(scope.scope.patch)].filter(Boolean);if(!parts.length)return null;
      return rankAccView(E.rankCombine(parts,rankBlockIndex.ranks.length,true),rank,30,rankMetric([],0));
    }catch(_){rankBlockDays.delete(day);return null;}
  }
  function rankTrendPlan(meta,scope,archiveDays,latest){
  if(!meta||meta.kind==='day')return null;
  const eligible=new Set(scope.periodDays||[]);
  const known=[...new Set([...archiveDays,latest].filter(d=>d&&d>=meta.first&&d<=meta.anchor&&eligible.has(d)))].sort();
  const span=(Date.parse(meta.anchor)-Date.parse(meta.first))/86400000+1;
  if(!Number.isInteger(span)||span<1||span>366)return null;
  const days=Array.from({length:span},(_,i)=>pshift(meta.first,i));
  return {days,known,eligible};
}
  const rankTrendDay=()=>active.doc&&active.scope?(detailPeriodKind()==='day'?(rankView()?.extension?active.scope.scope.period_end.slice(0,10):null):active.doc.periodMeta?.anchor||null):null;
  async function rankTrendEntries(date,rank,scope,current,meta,latestDoc){
    const blockDays=rankBlockIndex&&meta&&meta.kind!=='day'&&(scope.periodDays||[]).length<=62?rankBlockIndex.days:[];
    const period=rankTrendPlan(meta,scope,[...archivedRankDays.keys(),...blockDays],dailyEndDay(latestDoc));
    const known=[...archivedRankDays.keys()].filter(day=>day>=pshift(date,-14)&&day<date).sort();
    const earlier=known.length?Array.from({length:(Date.parse(date)-Date.parse(known[0]))/86400000},(_,i)=>pshift(known[0],i)):[];
    const entries=[],requested=period?period.days:earlier;
    for(let i=0;i<requested.length;i+=4)entries.push(...await Promise.all(requested.slice(i,i+4).map(async day=>{
      if(period&&!period.known.includes(day))return {day,view:null,missing:'未提供'};
      if(period&&blockDays.includes(day)){const view=await rankBlockDay(day,rank,scope);if(view)return {day,view};}
      const doc=period&&day===dailyEndDay(latestDoc)?latestDoc:await readArchivedRankDay(day);
      const source=scope.combined&&doc?.scopes.length>1?null:doc?.scopes.find(item=>scope.combined||['patch','region','rank_scope'].every(key=>item.scope[key]===scope.scope[key]));
      if(!source)return {day,view:null,missing:rankDayFailures.has(day)?'取得・検証不可':'未提供'};
      if(!rankTrendCache.has(source))rankTrendCache.set(source,new Map());
      const cache=rankTrendCache.get(source);
      if(!cache.has(rank))cache.set(rank,rankAggregate(source,source,acExtension(source,doc),rankGroups.get(rank),doc.minimum_count));
      return {day,view:cache.get(rank)};
    })));
    return period?entries:[...entries,{day:date,view:current}];
  }
  function rankPeriodExact(entries,days,ranks,minimum){
  if(!days.length||!ranks?.length||new Set(days).size!==days.length)return null;
  const wanted=new Set(days),selected=new Set(ranks),seen=new Set(),totals=new Map();
  let denominator=0;
  for(const {day,view} of entries){
    if(!wanted.has(day))continue;
    if(seen.has(day)||!view?.extension||!Number.isSafeInteger(view.denominator)||view.denominator<0)return null;
    const e=view.extension;
    if(!['AVAILABLE','MATCHUP_LIMIT_REACHED','MATCHUP_SIZE_LIMIT'].includes(e.status))return null;
    let covered=0;
    for(const [id,rows] of e.byChar){
      for(const [rank,w,l] of rows){
        if(!selected.has(rank))continue;
        if(!Number.isSafeInteger(w)||!Number.isSafeInteger(l)||w<0||l<0)return null;
        const v=totals.get(id)||{w:0,l:0};v.w+=w;v.l+=l;totals.set(id,v);covered+=w+l;
      }
    }
    if(covered!==view.denominator)return null;
    denominator+=covered;seen.add(day);
  }
  if(seen.size!==days.length||!Number.isSafeInteger(denominator)||denominator<minimum)return null;
  const rows=[...totals].map(([id,{w,l}])=>({id,w,n:w+l})).filter(r=>r.n>=minimum);
  const standings=(compare)=>{
    const sorted=[...rows].sort(compare),out=new Map();let rank=0;
    sorted.forEach((row,i)=>{if(i===0||compare(sorted[i-1],row)!==0)rank=i+1;out.set(row.id,rank);});
    return out;
  };
  const usage=standings((a,b)=>b.n-a.n);
  const win=standings((a,b)=>{const x=BigInt(b.w)*BigInt(a.n)-BigInt(a.w)*BigInt(b.n);return x>0n?1:x<0n?-1:0;});
  return new Map(rows.map(r=>[r.id,{share:r.n/denominator,win_rate:r.w/r.n,ur:usage.get(r.id),wr:win.get(r.id)}]));
}
  function rankPeriodCompare(current,previous,id){
  const a=current?.get(id),b=previous?.get(id);
  return a&&b?{usage:a.share-b.share,win:a.win_rate-b.win_rate,ur:b.ur-a.ur,wr:b.wr-a.wr}:null;
}
  async function rankTrendComparison(entries,date,rank,scope,doc,latestDoc){
    const meta=doc.periodMeta,first=meta?.first||date,end=meta?.anchor||date;
    const n=(Date.parse(end)-Date.parse(first))/86400000+1;
    if(!Number.isInteger(n)||n<1||n>366)return null;
    const days=Array.from({length:n},(_,i)=>pshift(first,i)),prior=days.map(d=>pshift(d,-n)),ranks=rankGroups.get(rank);
    const current=rankPeriodExact(entries,days,ranks,doc.minimum_count);
    if(!current)return null;
    const latest=dailyEndDay(latestDoc);
    // 段位別のまとまりがある日も、前の期間との比較に使う。
    const blocks=new Set(rankBlockIndex&&n<=62?rankBlockIndex.days:[]);
    if(prior.some(d=>d!==latest&&!archivedRankDays.has(d)&&!blocks.has(d)))return null;
    const old=await rankTrendEntries(prior.at(-1),rank,{...scope,periodDays:prior},null,{kind:'comparison',first:prior[0],anchor:prior.at(-1)},latestDoc);
    const previous=rankPeriodExact(old,prior,ranks,doc.minimum_count);
    return previous?{current,previous,first,end,previousFirst:prior[0],previousEnd:prior.at(-1)}:null;
  }
  function renderRankTrend(host,entries,id,rank){
    const notes=elt('p','rn-note');
    const points=entries.map(({day,view,missing})=>({day,date:Date.parse(ptime(day)),missing:missing||'未掲載',
      u:view?.metrics.usage.rows.find(row=>row.id===id),w:view?.metrics.win.rows.find(row=>row.id===id)}));
    const current=points.at(-1),previous=points.find(point=>point.day===pshift(current.day,-1));
    const delta=(a,b,key)=>!a||!b||a.partial||b.partial?'比較不可':((a[key]-b[key])*100).toFixed(2)+' pt';
    const meta=active.doc?.periodMeta;
    notes.textContent=meta&&meta.kind!=='day'?
      rank+' / '+charName(id)+' / 期間内の日別の内訳 '+entries.filter(x=>x.view?.extension).length+'/'+meta.days+'日。未提供日は補完しません。'+((active.scope?.periodDays||[]).length>62?'62日を超える期間では、日別の推移は一部の日だけです。':''):
      rank+' / '+charName(id)+' / 前日比　使用率 '+delta(current.u,previous?.u,'share')+
      '・勝率 '+delta(current.w,previous?.w,'win_rate')+'。両日の完全な掲載値がある場合に比較します。';
    const comparison=entries.comparison,result=rankPeriodCompare(comparison?.current,comparison?.previous,id);
    const signed=v=>(v>0?'+':'')+v;
    const change=elt('p','rn-note',result?
      '同じ日数の直前期間 '+comparison.previousFirst+'～'+comparison.previousEnd+' との比較：使用率 '+signed((result.usage*100).toFixed(2))+' pt・勝率 '+signed((result.win*100).toFixed(2))+' pt・使用率順位 '+signed(result.ur)+'・勝率順位 '+signed(result.wr)+'（正は上昇。同率は同順位）':
      '前期間比較・順位変動：比較不可（両期間の全日・全対象段位内訳の一致と最小母数が必要）。');
    const table=elt('div','ac-trend-table');
    for(const point of points){
      const row=elt('div','ac-trend-row');
      row.append(elt('strong','',point.day),acMetric('使用率',point.u?usageLabel(point.u):point.missing),
        acMetric('勝率',point.w?rateNode(point.w.win_rate,point.w.partial):point.missing),
        acMetric('勝敗・母数',point.w?pairCounts(point.w):point.missing));
      table.append(row);
    }
    const graphs=elt('div','ac-trend-grid');
    graphs.append(acTrendChart(points,'usage','使用率（非掲載を含む点は下限）'),acTrendChart(points,'win','勝率（掲載された勝敗）'));
    host.replaceChildren(notes,change,graphs,table);
  }
  async function drawCharacterRankTrend(host){
    const date=rankTrendDay(),rank=selectedRank,id=characterId,scope=active.scope,doc=active.doc;
    if(!date){host.append(elt('p','ac-note',rankTrendUnavailable));return;}
    host.append(elt('p','ac-note','公開済みの日別段位データを確認中…'));
    const entries=await rankTrendEntries(date,rank,scope,rankView(),doc.periodMeta,pstate.latest);
    entries.comparison=await rankTrendComparison(entries,date,rank,scope,doc,pstate.latest);
    if(!host.isConnected||!characterDialog?.open||characterId!==id||rank!==selectedRank||scope!==active.scope||doc!==active.doc)return;
    if(!entries.some(x=>x.view?.extension)||(!doc.periodMeta||doc.periodMeta.kind==='day')&&entries.length<2){host.replaceChildren(elt('p','ac-note','同じ段位・バージョンの過去日データは未提供です。'));return;}
    renderRankTrend(host,entries,id,rank);
  }
  async function loadRankTrend(){
    const date=rankTrendDay(),seq=++tstate.seq,rank=selectedRank,scope=active.scope,doc=active.doc;
    if(!date){setText('period-trend-status',rankTrendUnavailable);return;}
    const button=$('period-trend-load');
    button.disabled=true;setText('period-trend-status','公開済みの日別段位データを確認中…');
    const entries=await rankTrendEntries(date,rank,scope,rankView(),doc.periodMeta,pstate.latest);
    entries.comparison=await rankTrendComparison(entries,date,rank,scope,doc,pstate.latest);
    if(seq!==tstate.seq||scope!==active.scope||doc!==active.doc)return;
    button.disabled=false;
    if(!entries.some(x=>x.view?.extension)||(!doc.periodMeta||doc.periodMeta.kind==='day')&&entries.length<2){setText('period-trend-status','同じ段位・バージョンの過去日データは未提供です。');return;}
    tstate.rankEntries=entries;setText('period-trend-status','公開済みの日別段位データを表示。欠測日は線で結びません。');trendRender();
  }
  function trendReset(){tstate.seq++;tstate.controller?.abort();tstate.data=null;tstate.rankEntries=null;const box=$('period-trend-body');if(box)box.replaceChildren();const status=$('period-trend-status');if(status)status.textContent=selectedRank&&!rankTrendDay()?rankTrendUnavailable:'推移を表示する場合のみ読み込みます。';const button=$('period-trend-load');if(button)button.disabled=false;}
  function trendIds(v,known){const ids=new Set(known);for(const x of [v.current,v.previous,...v.points])for(const g of Object.values(x.patches))for(const row of g.rows)ids.add(row[0]);return [...ids].sort((a,b)=>a.localeCompare(b,'en'));}
  function trendChoices(v){const sel=$('period-trend-char'),old=sel.value;sel.replaceChildren();for(const id of trendIds(v,Object.keys(window.PT_STAT_EYES||{}))){const opt=elt('option','',charName(id));opt.value=id;sel.append(opt);}if([...sel.options].some(o=>o.value===old))sel.value=old;}
  function trendRender(){
    if(selectedRank){
      if(tstate.rankEntries)renderRankTrend($('period-trend-body'),tstate.rankEntries,$('period-trend-char').value,selectedRank);
      return;
    }
    const v=tstate.data;if(!v)return;const patch=active.scope.scope.patch,id=$('period-trend-char').value,box=$('period-trend-body');box.replaceChildren();const c=trendCompare(v,patch,id),n=PERIOD_DAYS[v.period];const delta=x=>x===null?'—':(x>=0?'+':'')+fmt(x);const pp=x=>x===null?'—':(x>=0?'+':'')+(x*100).toFixed(2)+' pt';
    box.append(elt('p','rn-note',`同一バージョン ${patch} / 前期間 ${v.previous.first} ～ ${v.previous.last} / 収録 ${v.previous.days}/${n}日（該当バージョン ${v.previous.patches[patch]?.days||0}日）`));const comparison=elt('div','rn-conds');for(const [k,val] of [['対戦数 前期間比',delta(c.matchDelta)],['使用率差',pp(c.values?.usage??null)],['勝率差',pp(c.values?.win??null)],['使用順位変動',delta(c.values?.ur??null)],['勝率順位変動',delta(c.values?.wr??null)]]){const item=elt('div','cond info');item.append(elt('small','',k),elt('strong','',val));comparison.append(item);}box.append(comparison);if(!c.values)box.append(elt('p','rn-note','比較可能な同一バージョン・全日収録・対象キャラの掲載行が不足しています。欠損は0にしません。'));
    const points=v.points.map(p=>{const g=p.patches[patch],x=trendValues(g,id);return {label:p.last,range:p.first===p.last?p.last:p.first+' ～ '+p.last,days:g?.days??0,matches:g?g.sides/2:null,usage:x?.usage??null,win:x?.win??null,ur:x?.ur??null,wr:x?.wr??null};});
    // No interpolated lines across nulls; only observed points. SVG uses existing chart classes.
    for(const [key,label,format] of [['matches','対戦数推移',fmt],['usage','使用率推移',pct],['win','勝率推移',pct],['ur','使用順位推移',fmt],['wr','勝率順位推移',fmt]]){const vals=points.map(p=>p[key]).filter(x=>x!==null),section=elt('section','chart-card rn-card');section.append(elt('h3','',label));if(!vals.length){section.append(elt('p','rn-note','未収録'));box.append(section);continue;}const svg=scatterElement('svg',{viewBox:'0 0 640 150',role:'img','aria-label':label+'（欠損は線を接続しない）',width:'100%'});const max=Math.max(...vals),min=Math.min(...vals),rank=key==='ur'||key==='wr',x=i=>45+(points.length===1?275:550*i/(points.length-1)),y=z=>min===max?70:rank?20+100*(z-min)/(max-min):120-100*(z-min)/(max-min);let last=null;points.forEach((p,i)=>{const z=p[key];if(z===null){last=null;return;}const cur=[x(i),y(z)];if(last)svg.append(scatterElement('line',{x1:last[0],y1:last[1],x2:cur[0],y2:cur[1],stroke:'currentColor','stroke-width':2}));const dot=scatterElement('circle',{cx:cur[0],cy:cur[1],r:4,fill:'currentColor'});dot.append(scatterElement('title',{},p.range+' '+format(z)+' / 収録 '+p.days+'日'));svg.append(dot);last=cur;});svg.append(scatterElement('text',{x:45,y:143,fill:'currentColor','font-size':10},points[0].label),scatterElement('text',{x:595,y:143,fill:'currentColor','font-size':10,'text-anchor':'end'},points.at(-1).label));section.append(svg,elt('p','rn-note','観測値範囲 '+format(min)+' ～ '+format(max)+(rank?'（小さい順位が上）':'')));box.append(section);}
    const list=elt('div','ac-trend-table');for(const p of points){const line=elt('div','ac-trend-row');line.append(elt('strong','',p.range),elt('small','','収録 '+p.days+'日'),...[[ '対戦数',p.matches===null?'—':fmt(p.matches)],['使用率',p.usage===null?'—':pct(p.usage)],['勝率',p.win===null?'—':pct(p.win)],['使用順位',p.ur===null?'—':p.ur+'位'],['勝率順位',p.wr===null?'—':p.wr+'位']].map(([k,val])=>acMetric(k,val)));list.append(line);}box.append(elt('p','rn-note','使用率は掲載行の合算値（下限）、勝率は掲載勝敗母数による加重値。順位は各区間の掲載キャラ内。同率は同順位。年は7日区間、日・週・月は日別。日内の時間別データは未収録。'),list);
  }
  async function trendLoad(){if(selectedRank){await loadRankTrend();return;}if(active.doc?.periodMeta&&PERIOD7_KINDS.includes(active.doc.periodMeta.kind)){setText('period-trend-status','この期間の前期間比較は公開データ未提供です。基本統計は表示できます。');return;}if(pstate.busy||!active.doc?.periodMeta||!phash(pstate.generation)){setText('period-trend-status','期間別集計を選択してください。日次集計はそのまま表示します。');return;}trendReset();const seq=tstate.seq,gen=pstate.generation,kind=pstate.shown,anchor=pstate.anchor,doc=active.doc,controller=new AbortController();tstate.controller=controller;$('period-trend-load').disabled=true;setText('period-trend-status','推移データ確認中');const timer=setTimeout(()=>controller.abort(),15000);try{const root='trends/'+gen+'/',pointer=trendPointer05(await periodRead(root+'index.json',16384,controller.signal),gen,anchor),base=root+pointer+'/',m=trendManifest(await periodRead(base+'manifest.json',16384,controller.signal,{sha256:pointer}),gen,anchor),file=kind+'.json';const v=trendValidate(await periodRead(base+file,PERIOD_CAP,controller.signal,m.files[file]),gen,kind,anchor,doc,new Set(Object.keys(window.PT_STAT_EYES||{})));if(seq!==tstate.seq||controller.signal.aborted||doc!==active.doc)return;trendChoices(v);tstate.data=v;setText('period-trend-status','取得済み実集計のみ表示');trendRender();}catch(_){if(seq===tstate.seq)setText('period-trend-status','推移データを表示できません。基本統計は維持します。');}finally{clearTimeout(timer);if(seq===tstate.seq)$('period-trend-load').disabled=false;}}
  function trendInit(){const host=elt('section','chart-card rn-card');host.setAttribute('aria-label','期間推移・前期間比較');const header=elt('header');header.append(elt('h2','','推移・前期間比較'),panelPeriodControl('推移・前期間比較'));const content=elt('div','card-content'),controls=elt('div','rn-conds'),label=elt('label','cond');label.append(elt('span','','キャラクター'));const sel=elt('select');sel.id='period-trend-char';for(const id of Object.keys(window.PT_STAT_EYES||{})){const opt=elt('option','',charName(id));opt.value=id;sel.append(opt);}sel.value=Object.keys(window.PT_STAT_EYES||{}).includes('BRYAN')?'BRYAN':sel.value;sel.addEventListener('change',trendRender);label.append(sel);const button=elt('button','','推移・前期間比較を表示');button.id='period-trend-load';button.type='button';button.addEventListener('click',trendLoad);controls.append(label,button);const status=elt('p','rn-note','推移を表示する場合のみ読み込みます。');status.id='period-trend-status';status.setAttribute('role','status');const body=elt('div');body.id='period-trend-body';content.append(controls,status,body);host.append(header,content);$('card-info').before(host);}

  document.addEventListener('visibilitychange',()=>{if(!document.hidden)enforceExpiry();});window.addEventListener('pageshow',()=>enforceExpiry());periodInit();trendInit();installPcMatrixPan();load().then(periodDailyReady);
})();
