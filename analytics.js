/* PROJECT T Analytics 01 — isolated read-only dashboard. No Wavu API calls, no persistence. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Number(n).toLocaleString('ja-JP');
  const pct = (n) => (100 * n).toFixed(1) + '%';
  const jpTime = (s) => new Date(s).toLocaleString('ja-JP', {timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}) + ' JST';
  const rankColors = ['#813b45','#4e506e','#344d69','#a27d3d','#32634c','#816447','#5a626b'];
  const keys = ['rank','usage','win','matchup'];
  const titles = {rank:'段位分布',usage:'キャラ使用率',win:'キャラ勝率',matchup:'キャラ相性'};
  const active = {doc:null,scope:null,search:'',modalType:null,expiresTimer:null};
  const validISO = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(s) && /(Z|[+-]\d{2}:\d{2})$/.test(s) && Number.isFinite(Date.parse(s));
  const validName = s => typeof s === 'string' && s.length > 0 && s.length <= 160 && s.trim() === s;
  const elt = (tag, cls, value) => {const n=document.createElement(tag); if(cls)n.className=cls; if(value!==undefined)n.textContent=String(value); return n;};
  const setText = (id,value) => {$(id).textContent=String(value);};
  function imgFor(name, type) {
    const holder=elt('span',type==='rank'?'rank-identity':'character-identity');
    const map=type==='rank' ? window.PT_STAT_RANK_IMAGES : window.PT_STAT_EYES;
    const file=map?.[name];
    if(typeof file==='string' && /^a\/[a-f0-9]{12}\.webp$/.test(file)){
      const i=elt('img',type==='rank'?'rank-icon':'eye-icon');i.src=file;i.alt='';i.loading='lazy';i.decoding='async';i.setAttribute('aria-hidden','true');
      i.addEventListener('error',()=>i.remove(),{once:true});holder.append(i);
    }
    holder.append(elt('span',type==='rank'?'rank-label':'character-label',name));
    return holder;
  }
  function validate(doc){
    if(!doc || doc.schema!=='project-t-wavu-public/1' || doc.publication!=='PUBLIC_AGGREGATE' ||
       doc.source!=='Wavu Wank (PROJECT T独自集計)' || doc.source_url!=='https://wank.wavu.wiki/api' ||
       !validISO(doc.observed) || !validISO(doc.expires) || Date.parse(doc.expires)<=Date.parse(doc.observed) ||
       !Number.isInteger(doc.minimum_count) || doc.minimum_count<30 ||
       !Number.isInteger(doc.requests) || doc.requests<1 || doc.requests>6 ||
       !Number.isInteger(doc.match_count) || doc.match_count<1 ||
       !Array.isArray(doc.scopes) || !doc.scopes.length || doc.scopes.length>8) throw Error('公開集計の形式が異なります');
    // Never import individual replay/player identifiers to a display path.
    const forbidden=new Set(['polaris_id','p1_polaris_id','p2_polaris_id','tekken_id','user_id','p1_name','p2_name','battle_id','battle_key','replays','battles']);
    const scan=(value,depth=0)=>{if(depth>20)throw Error('階層上限'); if(Array.isArray(value))value.forEach(x=>scan(x,depth+1));else if(value && typeof value==='object')for(const [k,v] of Object.entries(value)){if(forbidden.has(k))throw Error('識別情報を含む');scan(v,depth+1);}};
    scan(doc);
    let sides=0;
    for(const entry of doc.scopes){
      if(!entry || !entry.scope || !entry.metrics)throw Error('集計対象の構造が不正です');
      const s=entry.scope;
      if(!['region','rank_scope','patch'].every(k=>validName(s[k])) || !validISO(s.period_start) || !validISO(s.period_end) || Date.parse(s.period_end)>Date.parse(doc.observed) || Date.parse(s.period_end)<=Date.parse(s.period_start)) throw Error('集計期間が不正です');
      const m=entry.metrics;
      if(Object.keys(m).sort().join(',')!==keys.slice().sort().join(','))throw Error('指標に不足があります');
      const sample=m.usage.sample_count;
      if(!Number.isInteger(sample) || sample<2 || sample%2 || m.win.sample_count!==sample || m.matchup.sample_count!==sample || !Number.isInteger(m.rank.sample_count) || m.rank.sample_count>sample || m.rank.sample_count<0)throw Error('集計母数が不正です');
      sides+=sample;
      for(const k of keys){
        const x=m[k];
        if(!x || !Array.isArray(x.rows) || x.rows.length>1000 || !Number.isInteger(x.sample_count) || x.sample_count<0 || !['AVAILABLE_AGGREGATE','NOT_PROVIDED','INSUFFICIENT_SAMPLE'].includes(x.status) || ((x.status==='AVAILABLE_AGGREGATE')!==(x.rows.length>0)))throw Error('指標データが不正です');
        for(const row of x.rows){
          const keyOk=k==='matchup' ? (Array.isArray(row.id)&&row.id.length===2&&row.id.every(validName)) : validName(row.id);
          const rate=(k==='rank'||k==='usage')?row.share:row.win_rate;
          const n=(k==='rank'||k==='usage')?row.count:row.denominator;
          if(!keyOk || !Number.isFinite(rate) || rate<0 || rate>1 || !Number.isInteger(n) || n<doc.minimum_count || n>x.sample_count)throw Error('計数と割合が不正です');
          if((k==='rank'||k==='usage') && Math.abs(rate - n/x.sample_count)>1e-8)throw Error('割合の整合性がありません');
        }
      }
    }
    if(sides !== doc.match_count*2)throw Error('対戦参加数に不整合があります');
    return doc;
  }
  function available(k){const m=active.scope?.metrics?.[k];return m?.status==='AVAILABLE_AGGREGATE'?m:null;}
  function sorted(k){const m=available(k);if(!m)return [];return [...m.rows].sort((a,b)=>(b.share??b.win_rate)-(a.share??a.win_rate));}
  function statusEmpty(id,text){const n=$(id);n.replaceChildren(elt('p','empty-message',text));}
  function imageBarRow(row,k){
    const li=elt('li','metric-row');
    const id=Array.isArray(row.id)?row.id[0]:row.id;
    li.append(imgFor(id,'char'));
    const ratio=k==='usage'?row.share:row.win_rate;
    const b=elt('span','meter');const f=elt('span','meter-fill');f.style.width=(Math.min(1,ratio/(k==='usage'?0.09:0.65))*100).toFixed(2)+'%';b.append(f);li.append(b);
    const value=elt('span','row-value',pct(ratio));value.title=k==='usage'?fmt(row.count)+'回':fmt(row.denominator)+'参加側';li.append(value);
    return li;
  }
  function renderRank(){
    const m=available('rank');const legend=$('rank-legend');legend.replaceChildren();
    $('rank-donut').replaceChildren();
    if(!m){statusEmpty('rank-legend','表示できる段位データがありません');setText('rank-center','—');return;}
    const all=sorted('rank'),top=all.slice(0,5);
    const pieces=top.map((r,i)=>({name:r.id,share:r.share,color:rankColors[i]}));
    const other=Math.max(0,1-top.reduce((s,r)=>s+r.share,0));
    if(other>0)pieces.push({name:'その他・集計対象外',share:other,color:rankColors[6]});
    const svg=$('rank-donut'),ns='http://www.w3.org/2000/svg',cx=72,cy=72,r=59,c=2*Math.PI*r;
    const base=document.createElementNS(ns,'circle');base.setAttribute('cx',cx);base.setAttribute('cy',cy);base.setAttribute('r',r);base.setAttribute('fill','none');base.setAttribute('stroke','#393e44');base.setAttribute('stroke-width','21');svg.append(base);
    let start=0;
    for(const p of pieces){
      const v=document.createElementNS(ns,'circle');v.setAttribute('cx',cx);v.setAttribute('cy',cy);v.setAttribute('r',r);
      v.setAttribute('fill','none');v.setAttribute('stroke',p.color);v.setAttribute('stroke-width','21');v.setAttribute('stroke-dasharray',`${(p.share*c).toFixed(3)} ${(c*(1-p.share)).toFixed(3)}`);v.setAttribute('stroke-dashoffset',(-start*c).toFixed(3));v.setAttribute('transform',`rotate(-90 ${cx} ${cy})`);v.setAttribute('role','presentation');svg.append(v);start+=p.share;
    }
    setText('rank-center',all.length+'段位');
    for(const p of pieces){const li=elt('li','legend-row');const sw=elt('span','swatch');sw.style.backgroundColor=p.color;li.append(sw);if(p.name.startsWith('その他'))li.append(elt('span','legend-name',p.name));else li.append(imgFor(p.name,'rank'));li.append(elt('strong','legend-value',pct(p.share)));legend.append(li);}
    $('rank-caption').textContent='観測プレイヤー '+fmt(m.sample_count)+'人 / 上位5段位を色分け';
  }
  function renderUsage(){const m=available('usage'),list=$('usage-list');list.replaceChildren();
    if(!m){statusEmpty('usage-list','使用率データ未提供');return;}
    const rows=sorted('usage').slice(0,10);rows.forEach(r=>list.append(imageBarRow(r,'usage')));
    setText('usage-subtitle',`全${m.rows.length}キャラ・参加側${fmt(m.sample_count)}件`);
  }
  function renderWin(){const m=available('win'),list=$('win-list');list.replaceChildren();
    if(!m){statusEmpty('win-list','勝率データ未提供');return;}
    sorted('win').slice(0,5).forEach(r=>list.append(imageBarRow(r,'win')));
    setText('win-subtitle',`勝敗確定 ${fmt(m.sample_count)}参加側 / 上位5キャラ`);
  }
  function fillMatchupSelect(){
    const s=$('matchup-character'),m=available('matchup');const old=s.value;s.replaceChildren();
    if(!m){const o=elt('option','', '未提供');o.value='';s.append(o);s.disabled=true;return;}
    const counts=new Map();for(const r of m.rows)counts.set(r.id[0],(counts.get(r.id[0])||0)+r.denominator);
    const names=[...counts].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
    for(const n of names){const o=elt('option','',n);o.value=n;s.append(o);}
    s.disabled=false;s.value=names.includes(old)?old:(names.includes('KAZUYA')?'KAZUYA':names[0]);
  }
  function renderMatchup(){const m=available('matchup'),list=$('matchup-list');list.replaceChildren();if(!m){statusEmpty('matchup-list','相性データ未提供');return;}
    const char=$('matchup-character').value;
    const rows=sorted('matchup').filter(r=>r.id[0]===char).slice(0,4);
    if(!rows.length){statusEmpty('matchup-list','選択キャラの条件を満たす結果がありません');return;}
    for(const r of rows){const li=elt('li','matchup-row');li.append(imgFor(r.id[1],'char'));li.append(elt('span','matchup-count','母数 '+fmt(r.denominator)));li.append(elt('strong','matchup-value',pct(r.win_rate)));list.append(li);}
    setText('matchup-subtitle',char+' の相手別・勝率上位 '+rows.length+'件');
  }
  function populateScope(){const scopes=active.doc.scopes,fields=[['filter-patch','patch'],['filter-region','region'],['filter-rank','rank_scope']];
    for(const [id,key] of fields){const s=$(id);s.replaceChildren();const values=[...new Set(scopes.map(x=>x.scope[key]))];for(const v of values){const o=elt('option','',v);o.value=v;s.append(o);}s.disabled=values.length===1;}
    active.scope=scopes[0];for(const [id,key] of fields)$(id).value=active.scope.scope[key];
  }
  function render(){if(!active.doc||!active.scope)return;const {scope}=active;
    setText('tile-matches',fmt(active.doc.match_count));setText('tile-players',available('rank')?fmt(scope.metrics.rank.sample_count):'—');setText('tile-characters',available('usage')?fmt(scope.metrics.usage.rows.length):'—');setText('tile-observed',jpTime(active.doc.observed));
    setText('period-label',jpTime(scope.scope.period_start)+' 〜 '+jpTime(scope.scope.period_end));
    setText('source-label',active.doc.source+' / '+scope.scope.patch);
    setText('data-status','公開集計 / 表示可能');
    renderRank();renderUsage();renderWin();fillMatchupSelect();renderMatchup();
  }
  function clearData(message){
    active.doc=null;active.scope=null;setText('data-status',message);
    for(const id of ['tile-matches','tile-players','tile-characters','tile-observed'])setText(id,'—');
    setText('period-label','有効な公開集計を表示できません');setText('source-label','公開用JSONが未提供、または期限切れです');
    $('rank-donut').replaceChildren();setText('rank-center','—');
    for(const id of ['rank-legend','usage-list','win-list','matchup-list'])statusEmpty(id,message);
  }
  function expired(){return !active.doc || Date.now()>=Date.parse(active.doc.expires);}
  function enforceExpiry(){if(expired()){clearData('データ更新待ち');return false;}return true;}
  function switchFocus(mode){if(!['all',...keys].includes(mode))return;document.body.dataset.focus=mode;
    for(const b of document.querySelectorAll('[data-focus-button]'))b.setAttribute('aria-pressed',String(b.dataset.focusButton===mode));
  }
  function renderDetails(type,filter=''){
    const m=available(type),body=$('detail-body');body.replaceChildren();if(!m){body.append(elt('tr','', '表示可能な集計がありません'));return;}
    const matches=sorted(type).filter(r=>((Array.isArray(r.id)?r.id.join(' VS '):r.id).toLocaleLowerCase()).includes(filter.toLocaleLowerCase()));
    $('detail-count').textContent=fmt(matches.length)+'件 / 全'+fmt(m.rows.length)+'件';
    const frag=document.createDocumentFragment();for(const r of matches){const tr=elt('tr');const id=elt('td');
      if(type==='matchup'){id.append(imgFor(r.id[0],'char'),elt('span','vs-text','VS'),imgFor(r.id[1],'char'));}else id.append(imgFor(r.id,type==='rank'?'rank':'char'));
      tr.append(id,elt('td','detail-right',pct(r.share??r.win_rate)),elt('td','detail-right',fmt((type==='rank'||type==='usage')?r.count:r.denominator)));frag.append(tr);
    }body.append(frag);
  }
  async function load(){clearData('公開集計を確認中');
    try{
      const r=await fetch('./wavu/stats-snapshot.json',{mode:'same-origin',credentials:'omit',cache:'no-store',redirect:'error'});
      if(!r.ok)throw Error('取得不可');
      const contentLength=Number(r.headers.get('content-length')||0);if(contentLength>2*1024*1024)throw Error('容量上限');
      const txt=await r.text();if(txt.length>2*1024*1024)throw Error('容量上限');
      const d=validate(JSON.parse(txt));if(Date.now()>=Date.parse(d.expires))throw Error('公開集計の期限切れ');
      active.doc=d;populateScope();render();
      const ms=Date.parse(d.expires)-Date.now();if(active.expiresTimer)clearTimeout(active.expiresTimer);
      active.expiresTimer=setTimeout(enforceExpiry,Math.min(ms+50,2147483647));
    }catch(_){clearData('データ未提供・期限切れ');}
  }
  for(const b of document.querySelectorAll('[data-focus-button]'))b.addEventListener('click',()=>switchFocus(b.dataset.focusButton));
  for(const id of ['filter-region','filter-rank','filter-patch'])$(id).addEventListener('change',()=>{
    if(!enforceExpiry())return;
    const region=$('filter-region').value,rank=$('filter-rank').value,patch=$('filter-patch').value;
    const s=active.doc.scopes.find(s=>s.scope.region===region&&s.scope.rank_scope===rank&&s.scope.patch===patch);
    if(s)active.scope=s;else active.scope=active.doc.scopes.find(s=>s.scope.region===region)||active.doc.scopes[0];
    for(const [id,key] of [['filter-patch','patch'],['filter-region','region'],['filter-rank','rank_scope']])$(id).value=active.scope.scope[key];
    render();
  });
  $('matchup-character').addEventListener('change',()=>{if(enforceExpiry())renderMatchup();});
  const dialog=$('detail-dialog');
  for(const b of document.querySelectorAll('[data-open-detail]'))b.addEventListener('click',()=>{
    if(!enforceExpiry())return;active.modalType=b.dataset.openDetail;
    setText('detail-title',titles[active.modalType]+'・全データ');$('detail-filter').value='';renderDetails(active.modalType);
    if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
  });
  $('detail-filter').addEventListener('input',()=>{if(enforceExpiry()&&active.modalType)renderDetails(active.modalType,$('detail-filter').value);});
  $('detail-close').addEventListener('click',()=>{if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');});
  dialog.addEventListener('click',ev=>{if(ev.target===dialog&&typeof dialog.close==='function')dialog.close();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)enforceExpiry();});
  switchFocus('all');load();
})();
