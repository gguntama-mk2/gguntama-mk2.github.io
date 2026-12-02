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
    if(sides !== doc.match_count*2)throw Error('対戦参加数に不整合があります');
    return doc;
  }
  function available(k){const m=active.scope?.metrics?.[k];return m?.status==='AVAILABLE_AGGREGATE'?m:null;}
  const sortedCache=new WeakMap();
  function sorted(k){const m=available(k);if(!m)return [];if(!sortedCache.has(m))sortedCache.set(m,[...m.rows].sort((a,b)=>(b.share??b.win_rate)-(a.share??a.win_rate)));return sortedCache.get(m);}
  function statusEmpty(id,text){const n=$(id);n.replaceChildren(elt('p','empty-message',text));}
  function renderRank(){
    const m=available('rank');const legend=$('rank-legend');legend.replaceChildren();
    $('rank-donut').replaceChildren();
    if(!m){$('rank-more').replaceChildren();setText('rank-caption','段位データ未提供');statusEmpty('rank-legend','表示できる段位データがありません');setText('rank-center','—');return;}
    const all=sorted('rank'),top=all.slice(0,5);
    const pieces=top.map((r,i)=>({name:r.id,share:r.share,color:rankColors[i]}));
    const other=Math.max(0,1-top.reduce((s,r)=>s+r.share,0));
    if(other>0)pieces.push({name:'その他・未掲載',share:other,color:rankColors[6]});
    const svg=$('rank-donut'),ns='http://www.w3.org/2000/svg',cx=72,cy=72,r=59,c=2*Math.PI*r;
    const base=document.createElementNS(ns,'circle');base.setAttribute('cx',cx);base.setAttribute('cy',cy);base.setAttribute('r',r);base.setAttribute('fill','none');base.setAttribute('stroke','#393e44');base.setAttribute('stroke-width','21');svg.append(base);
    let start=0;
    for(const p of pieces){
      const v=document.createElementNS(ns,'circle');v.setAttribute('cx',cx);v.setAttribute('cy',cy);v.setAttribute('r',r);
      v.setAttribute('fill','none');v.setAttribute('stroke',p.color);v.setAttribute('stroke-width','21');v.setAttribute('stroke-dasharray',`${(p.share*c).toFixed(3)} ${(c*(1-p.share)).toFixed(3)}`);v.setAttribute('stroke-dashoffset',(-start*c).toFixed(3));v.setAttribute('transform',`rotate(-90 ${cx} ${cy})`);v.setAttribute('role','presentation');svg.append(v);start+=p.share;
    }
    setText('rank-center',all.length+'段位');
    for(const p of pieces){const li=elt('li','legend-row');const sw=elt('span','swatch');sw.style.backgroundColor=p.color;li.append(sw);if(p.name.startsWith('その他'))li.append(elt('span','legend-name',p.name));else li.append(imgFor(p.name,'rank'));li.append(elt('strong','legend-value',pct(p.share)));const original=top.find(r=>r.id===p.name);li.append(elt('small','legend-count',fmt(original?original.count:m.sample_count-top.reduce((a,r)=>a+r.count,0))+'人'));legend.append(li);}
    $('rank-caption').textContent='掲載 '+fmt(all.reduce((a,r)=>a+r.count,0))+'人 / 観測 '+fmt(m.sample_count)+'人（観測期間内の最終段位）';const more=$('rank-more');more.replaceChildren();for(const r of all.slice(5,10)){const li=elt('li','legend-row');li.append(imgFor(r.id,'rank'),elt('strong','legend-value',pct(r.share)),elt('small','legend-count',fmt(r.count)+'人'));more.append(li);}
  }
  const mobile=document.documentElement.dataset.ptVariant==='m';
  let sort='usage',dsort='usage',matchMode='high',chosen='',detailType='usage';
  const jp={ALISA:'アリサ',ANNA:'アンナ','ARMOR KING':'アーマーキング',ASUKA:'飛鳥',AZUCENA:'アズセナ',BOB:'ボブ',BRYAN:'ブライアン',CLAUDIO:'クラウディオ',CLIVE:'クライヴ','DEVIL JIN':'デビル仁',DRAGUNOV:'ドラグノフ',EDDY:'エディ',FAHKUMRAM:'ファーカムラム',FENG:'フェン',HEIHACHI:'平八',HWOARANG:'ファラン','JACK-8':'ジャック8',JIN:'仁',JUN:'準',KAZUYA:'一八',KING:'キング',KUMA:'クマ',KUNIMITSU:'州光',LARS:'ラース',LAW:'ロウ',LEE:'リー',LEO:'レオ',LEROY:'リロイ',LIDIA:'リディア',LILI:'リリ',MIARY_ZO:'ミアリズー','MIARY ZO':'ミアリズー',NINA:'ニーナ',PANDA:'パンダ',PAUL:'ポール',RAVEN:'レイヴン',REINA:'麗奈','ROGER JR.':'ロジャーJr.',SHAHEEN:'シャヒーン',STEVE:'スティーブ',VICTOR:'ヴィクター',XIAOYU:'シャオユウ',YOSHIMITSU:'吉光','YUJIRO HANMA':'範馬勇次郎',ZAFINA:'ザフィーナ'};
  const findName=(id,q)=>String(id).toLowerCase().includes(q.toLowerCase())||(jp[id]||'').includes(q);
  function roster(){return [...new Set([...Object.keys(window.PT_STAT_EYES||{}),...sorted('usage').map(r=>r.id),...sorted('win').map(r=>r.id)])].sort((a,b)=>a.localeCompare(b,'en'));}
  const joinCache=new WeakMap();
  function joined(){if(!active.scope)return [];if(joinCache.has(active.scope))return joinCache.get(active.scope);const u=sorted('usage'),w=sorted('win'),wm=new Map(w.map((r,i)=>[r.id,{...r,rank:i+1}])),um=new Map(u.map((r,i)=>[r.id,{...r,rank:i+1}]));const rows=[...new Set([...um.keys(),...wm.keys()])].map(id=>({id,u:um.get(id),w:wm.get(id)}));joinCache.set(active.scope,rows);return rows;}
  function ordered(rows,k){return [...rows].sort((a,b)=>k==='name'?a.id.localeCompare(b.id,'en'):(k==='win'?(b.w?.win_rate??-1)-(a.w?.win_rate??-1):k==='count'?(b.w?.denominator??-1)-(a.w?.denominator??-1):(b.u?.share??-1)-(a.u?.share??-1))||a.id.localeCompare(b.id,'en'));}
  function rateNode(v){if(v==null)return elt('span','neutral','—');const shown=Number((100*v).toFixed(2));return elt('strong',shown>50?'positive':shown<50?'negative':'neutral',(shown>50?'▲ ':shown<50?'▼ ':'= ')+pct(v));}
  function identity(id){const n=imgFor(id,'char');if(jp[id])n.title=jp[id];return n;}
  function meter(v,win=false,max=1){const s=elt('span','a-meter'+(win?' a-winmeter':''));const bar=elt('progress');bar.max=max;bar.value=v;bar.setAttribute('aria-label',(win?'勝率 ':'使用率 ')+pct(v)+' / 軸上限 '+pct(max));s.append(bar);return s;}
  function metricText(r,k){const d=elt('div','a-metric');const w=k==='win',m=w?r.w:r.u;if(!m){d.append(elt('span','neutral','—'));return d;}if(w)d.append(rateNode(m.win_rate));else d.append(elt('strong','',pct(m.share)));d.append(elt('small','',w?'勝敗確定 '+fmt(m.denominator)+'側':fmt(m.count)+'回'));return d;}
  function paintChosen(){const b=$('pick-open');b.replaceChildren();b.disabled=!chosen;if(chosen)b.append(identity(chosen),elt('span','pick-caret','⌄'));else b.textContent='キャラ選択';}
  function setChosen(id){chosen=id;$('matchup-character').value=id;paintChosen();renderMatchup();}
  function renderRanking(){const list=$('usage-list');list.replaceChildren();const focus=document.body.dataset.focus;const rows=ordered(joined(),sort).filter(r=>findName(r.id,$('main-search').value.trim()));setText('usage-title',mobile?'キャラ使用率':'キャラクターランキング');if(!rows.length){statusEmpty('usage-list','該当データなし');setText('usage-subtitle','表示 0件 / 該当データなし');return;}
    const maxUsage=Math.max(.01,Math.ceil(Math.max(0,...joined().map(r=>100*(r.u?.share??0))))/100);setText('usage-meter-scale','使用率 0–'+Math.round(maxUsage*100)+'%');const cap=focus==='usage'||$('main-search').value.trim()?rows.length:(mobile?5:13);for(const r of rows.slice(0,cap)){const li=elt('li','a-rankrow');const b=elt('button','char-link');b.type='button';b.append(identity(r.id));b.addEventListener('click',()=>{if(enforceExpiry()){setChosen(r.id);switchFocus('matchup');}});li.append(elt('small','order-num',r.u?.rank??'—'),b);if(!mobile)li.append(r.u?meter(r.u.share,false,maxUsage):elt('span','a-meter'));li.append(metricText(r,'usage'));if(!mobile)li.append(r.w?meter(r.w.win_rate,true):elt('span','a-meter'));li.append(metricText(r,'win'));if(!mobile)li.append(elt('small','order-num',r.w?.rank??'—'));list.append(li);}
    setText('usage-subtitle',`表示 ${Math.min(cap,rows.length)}/${rows.length}件・使用率母数 ${(available('usage')?fmt(available('usage').sample_count):'—')}参加側・勝率母数は各行`);}
  function renderWin(){const list=$('win-list');list.replaceChildren();const rows=ordered(joined(),'win').filter(r=>r.w);if(!rows.length){statusEmpty('win-list','勝率データ未提供');return;}for(const r of rows.slice(0,document.body.dataset.focus==='win'?rows.length:5)){const li=elt('li','a-rankrow');li.append(elt('small','order-num',r.w.rank),identity(r.id),metricText(r,'usage'),metricText(r,'win'));list.append(li);}setText('win-subtitle','勝敗確定参加側・母数は各行 / 基準50%');}
  function fillMatchupSelect(){const s=$('matchup-character');s.replaceChildren();const names=roster();for(const n of names){const o=elt('option','',n);o.value=n;s.append(o);}s.disabled=!names.length;chosen=names.includes(chosen)?chosen:(names.includes('KAZUYA')?'KAZUYA':names[0]||'');s.value=chosen;paintChosen();}
  function renderMatchup(){const list=$('matchup-list'),low=$('matchup-low'),summary=$('char-summary');list.replaceChildren();low.replaceChildren();summary.replaceChildren();const r=joined().find(x=>x.id===chosen);for(const k of ['usage','win']){const cell=metricText(r||{},k);cell.prepend(elt('small','',k==='usage'?'使用率':'勝率'));summary.append(cell);}const rows=sorted('matchup').filter(x=>x.id[0]===chosen);const shown=x=>Number((100*x.win_rate).toFixed(2));const high=rows.filter(x=>shown(x)>50),lows=rows.filter(x=>shown(x)<50).reverse(),equal=rows.filter(x=>shown(x)===50);function fill(el,rs,label){el.append(elt('li','match-label',label));if(!rs.length){el.append(elt('li','empty-message','掲載相性なし'));return;}for(const x of rs){const li=elt('li','matchup-row');li.append(identity(x.id[1]),elt('small','matchup-count','母数 '+fmt(x.denominator)),rateNode(x.win_rate));el.append(li);}}
    const cap=document.body.dataset.focus==='all'&&!mobile?5:1000;if(mobile){fill(list,(matchMode==='high'?high:lows).slice(0,cap),matchMode==='high'?'勝率50%超':'勝率50%未満');if(equal.length&&document.body.dataset.focus!=='all')fill(low,equal,'50%の組合せ');}else{fill(list,high.slice(0,cap),'勝率が高い相手');fill(low,lows.slice(0,cap),'勝率が低い相手');if(equal.length&&document.body.dataset.focus!=='all')fill(low,equal,'50%の組合せ');}
    setText('matchup-subtitle',`${chosen||'—'} / 掲載相性 ${rows.length}行・母数30以上・逆向き補完なし`);}
  // Design02: one point per character with both validated metrics, no interpolation or invented data.
  let scatterScale='zoom';
  function scatterRows(){return ordered(joined().filter(r=>r.u&&r.w),'usage');}
  function scatterElement(tag,attrs={},value){const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(value!==undefined)n.textContent=String(value);return n;}
  function selectScatter(){const sel=$('scatter-select'),detail=$('scatter-detail');detail.replaceChildren();const r=scatterRows().find(x=>x.id===sel.value);for(const point of $('scatter-svg').querySelectorAll('.scatter-point'))point.classList.toggle('selected',point.dataset.character===sel.value);const svg=$('scatter-svg');svg.querySelector('.scatter-selected-label')?.remove();if(!r)return;detail.append(identity(r.id),metricText(r,'usage'),metricText(r,'win'));const selected=svg.querySelector('.scatter-point.selected');if(selected){const x=Number(selected.getAttribute('cx')),y=Number(selected.getAttribute('cy'));svg.append(scatterElement('text',{x:x>250?x-7:x+7,y:y<28?y+15:y-8,'text-anchor':x>250?'end':'start',class:'scatter-selected-label'},r.id));}}
  function clearScatter(message){$('scatter-svg').replaceChildren();$('scatter-detail').replaceChildren();const sel=$('scatter-select');sel.replaceChildren(elt('option','','—'));sel.disabled=true;setText('scatter-caption',message);setText('scatter-count','—');}
  function renderScatter(){const rows=scatterRows(),svg=$('scatter-svg'),sel=$('scatter-select'),prior=sel.value;clearScatter('表示できる比較データがありません');if(!rows.length)return;
    const m=available('usage'),p=active.scope.scope;const xMax=Math.max(1,Math.ceil(Math.max(...rows.map(r=>100*r.u.share))));const left=43,right=345,top=13,bottom=232;const values=rows.map(r=>100*r.w.win_rate);const lo=scatterScale==='full'?0:Math.max(0,Math.floor((Math.min(45,...values)-1)/5)*5),hi=scatterScale==='full'?100:Math.min(100,Math.ceil((Math.max(55,...values)+1)/5)*5);const X=v=>left+(right-left)*v/xMax,Y=v=>bottom-(bottom-top)*(v-lo)/(hi-lo);const step=scatterScale==='full'?25:((hi-lo)>40?10:5);const ticks=[];for(let v=lo;v<=hi;v+=step)ticks.push(v);if(!ticks.includes(50))ticks.push(50);if(!ticks.includes(hi))ticks.push(hi);ticks.sort((a,b)=>a-b);
    for(const v of ticks){svg.append(scatterElement('line',{x1:left,y1:Y(v),x2:right,y2:Y(v),class:v===50?'scatter-baseline':'scatter-grid'}),scatterElement('text',{x:left-5,y:Y(v)+3,'text-anchor':'end'},v+'%'));}
    for(let i=0;i<=4;i++){const v=xMax*i/4;svg.append(scatterElement('line',{x1:X(v),y1:top,x2:X(v),y2:bottom,class:'scatter-grid'}),scatterElement('text',{x:X(v),y:bottom+15,'text-anchor':'middle'},Number(v.toFixed(2))+'%'));}
    svg.append(scatterElement('line',{x1:left,y1:top,x2:left,y2:bottom,class:'scatter-axis'}),scatterElement('line',{x1:left,y1:bottom,x2:right,y2:bottom,class:'scatter-axis'}),scatterElement('text',{x:194,y:262,'text-anchor':'middle'},'使用率'),scatterElement('text',{x:12,y:123,transform:'rotate(-90 12 123)','text-anchor':'middle'},'勝率'));
    sel.replaceChildren();for(const r of rows){const option=elt('option','',r.id+(jp[r.id]?' / '+jp[r.id]:''));option.value=r.id;sel.append(option);const v=Number((r.w.win_rate*100).toFixed(2));const point=scatterElement('circle',{cx:X(100*r.u.share),cy:Y(100*r.w.win_rate),r:4,class:'scatter-point '+(v<50?'low':v===50?'equal':''),'data-character':r.id,tabindex:0,role:'button','aria-label':r.id+' 使用率 '+pct(r.u.share)+' 勝率 '+pct(r.w.win_rate)});point.append(scatterElement('title',{},r.id+' 使用率 '+pct(r.u.share)+' ('+fmt(r.u.count)+'回) / 勝率 '+pct(r.w.win_rate)+' (母数 '+fmt(r.w.denominator)+'側)'));const choose=()=>{if(enforceExpiry()){sel.value=r.id;selectScatter();}};point.addEventListener('click',choose);point.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}});svg.append(point);}
    sel.disabled=false;sel.value=rows.some(r=>r.id===prior)?prior:rows[0].id;setText('scatter-count',fmt(rows.length)+'キャラ');setText('scatter-caption',p.region+' / '+p.patch+' / '+p.rank_scope+' / '+jpTime(p.period_start)+' ～ '+jpTime(p.period_end)+' / 使用率母数 '+fmt(m.sample_count)+'参加側 / 勝率軸 '+lo+'–'+hi+'%');selectScatter();
  }
  function populateScope(){const scopes=active.doc.scopes;active.scope=scopes[0];for(const [id,k] of [['filter-patch','patch'],['filter-region','region'],['filter-rank','rank_scope']]){const s=$(id);s.replaceChildren();const vs=[...new Set(scopes.map(x=>x.scope[k]))];for(const v of vs){const o=elt('option','',v);o.value=v;s.append(o);}s.value=active.scope.scope[k];s.disabled=vs.length<2;} }
  function render(){if(!active.doc||!active.scope)return;const {scope,metrics}=active.scope;const sides=metrics.usage.sample_count;setText('tile-matches',fmt(sides/2));setText('tile-sides','参加側 '+fmt(sides));setText('tile-players',available('rank')?fmt(metrics.rank.sample_count):'—');setText('tile-characters',fmt(joined().length)+' / '+(roster().length||'—'));setText('tile-observed',jpTime(active.doc.observed));setText('period-label',jpTime(scope.period_start)+' ～ '+jpTime(scope.period_end));setText('source-label',active.doc.source+' / '+scope.patch);setText('validity','公開集計・観測 '+jpTime(active.doc.observed)+' / 期限 '+jpTime(active.doc.expires));setText('data-status','公開集計 / 表示可能');setText('region-status','地域別データ未提供・接続保留');renderRank();renderRanking();renderWin();fillMatchupSelect();renderMatchup();renderScatter();}
  function closeDialog(id){const d=$(id);if(d.open){if(d.close)d.close();else d.removeAttribute('open');}}
  function clearData(msg){$('detail-pager').hidden=true;setText('detail-page','—');detailPage=0;clearScatter(msg);active.doc=null;active.scope=null;chosen='';paintChosen();if(active.expiresTimer)clearTimeout(active.expiresTimer);setText('validity',msg);setText('data-status',msg);setText('region-status','地域別データ未提供');for(const id of ['tile-matches','tile-sides','tile-players','tile-characters','tile-observed','rank-center','detail-count'])setText(id,'—');setText('period-label','有効な公開集計なし');setText('source-label','公開集計未提供または期限切れ');for(const id of ['rank-donut','rank-more','char-summary','matchup-low','detail-body','detail-head','matrix-table','pick-list'])$(id).replaceChildren();for(const id of ['rank-legend','usage-list','win-list','matchup-list'])statusEmpty(id,msg);for(const id of ['rank-caption','usage-subtitle','win-subtitle','matchup-subtitle'])setText(id,msg);for(const id of ['filter-region','filter-rank','filter-patch','matchup-character']){const s=$(id);s.replaceChildren(elt('option','','—'));s.disabled=true;}for(const id of ['detail-dialog','matrix-dialog','pick-dialog'])closeDialog(id);}
  function enforceExpiry(){if(!active.doc)return false;if(Date.now()>=Date.parse(active.doc.expires)){clearData('データ更新待ち（期限切れ）');return false;}return true;}
  function switchFocus(mode){if(!['all',...keys].includes(mode))return;const previous=document.body.dataset.focus;document.body.dataset.focus=mode;for(const b of document.querySelectorAll('[data-focus-button]'))b.setAttribute('aria-pressed',String(b.dataset.focusButton===mode));if(!enforceExpiry()||mode===previous)return;if(mode==='all'||mode==='usage')renderRanking();if(mode==='all'||mode==='win')renderWin();if(mode==='all'||mode==='matchup')renderMatchup();}
  function show(id){const d=$(id);if(!d.open){if(d.showModal)d.showModal();else d.setAttribute('open','');}}
  function tableHead(labels){const tr=elt('tr');for(const label of labels)tr.append(elt('th','',label));$('detail-head').replaceChildren(tr);}
  // Design07: paginate only the large directional matchup list. Search always covers every published row.
  const detailPageSize=50;
  let detailPage=0;
  function pageBounds(length,page){const pages=Math.max(1,Math.ceil(length/detailPageSize));const current=Math.min(Math.max(0,page),pages-1);return {pages,current,start:current*detailPageSize,end:Math.min(length,(current+1)*detailPageSize)};}
  function renderDetails(reset=true){
    if(reset)detailPage=0;
    const q=$('detail-filter').value.trim(),body=$('detail-body');
    const fragment=document.createDocumentFragment();let rows=[];let range=null;
    $('detail-dialog').dataset.kind=detailType;
    if(detailType==='usage'||detailType==='win'){
      tableHead(['キャラクター','使用率 / 回数','勝率 / 母数','勝率順位']);
      rows=ordered(joined(),dsort).filter(r=>findName(r.id,q));
      for(const r of rows){const tr=elt('tr');for(const n of [identity(r.id),metricText(r,'usage'),metricText(r,'win'),elt('span','',r.w?.rank??'—')]){const td=elt('td');td.append(n);tr.append(td);}fragment.append(tr);}
    }else if(detailType==='missing'){
      tableHead(['キャラクター','使用率・勝率','相性']);const j=new Map(joined().map(r=>[r.id,r]));const a=new Set(sorted('matchup').map(r=>r.id[0]));
      rows=roster().filter(id=>findName(id,q)&&(!j.get(id)?.u||!j.get(id)?.w||!a.has(id)));
      for(const id of rows){const tr=elt('tr');const td=elt('td');td.append(identity(id));tr.append(td,elt('td','',j.get(id)?.u&&j.get(id)?.w?'掲載あり':'— / データなし'),elt('td','',a.has(id)?'掲載あり':'— / データなし'));fragment.append(tr);}
    }else{
      const isMatch=detailType==='matchup';tableHead(isMatch?['自キャラ → 相手','勝率','母数']:['段位','割合','人数']);
      rows=sorted(detailType).filter(r=>Array.isArray(r.id)?r.id.some(id=>findName(id,q)):findName(r.id,q));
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
    $('detail-sort').hidden=!['usage','win'].includes(detailType);
    for(const b of document.querySelectorAll('[data-detail]'))b.setAttribute('aria-pressed',String(b.dataset.detail===detailType||b.dataset.detail==='usage'&&detailType==='win'));
    for(const b of document.querySelectorAll('[data-dsort]'))b.setAttribute('aria-pressed',String(b.dataset.dsort===dsort));
    $('detail-scroll').scrollTop=0;
  }
  function renderPick(){const list=$('pick-list');list.replaceChildren();const withMatch=new Set(sorted('matchup').map(r=>r.id[0]));for(const id of roster().filter(id=>findName(id,$('pick-search').value.trim()))){const b=elt('button','pick-item');b.type='button';b.append(identity(id));b.setAttribute('aria-pressed',String(id===chosen));if(!withMatch.has(id))b.append(elt('small','','相性なし'));b.addEventListener('click',()=>{if(enforceExpiry()){setChosen(id);closeDialog('pick-dialog');}});list.append(b);}}
  function renderMatrix(){const rows=sorted('matchup'),table=$('matrix-table');table.replaceChildren();const rowIds=[...new Set(rows.map(r=>r.id[0]))],colIds=[...new Set([...joined().map(r=>r.id),...rows.flatMap(r=>r.id)])];const order=ordered(joined(),'usage').map(r=>r.id);const compare=(a,b)=>(order.indexOf(a)<0?999:order.indexOf(a))-(order.indexOf(b)<0?999:order.indexOf(b))||a.localeCompare(b);rowIds.sort(compare);colIds.sort(compare);const index=new Map(rows.map(r=>[JSON.stringify(r.id),r]));const thead=elt('thead'),head=elt('tr');head.append(elt('th','','自キャラ / 相手'));for(const id of colIds){const th=elt('th');th.append(identity(id));head.append(th);}thead.append(head);const tbody=elt('tbody');for(const id of rowIds){const tr=elt('tr'),th=elt('th');th.append(identity(id));tr.append(th);for(const opp of colIds){const r=index.get(JSON.stringify([id,opp])),td=elt('td',r?(r.win_rate>=.55?'heat-high':r.win_rate<=.45?'heat-low':''):'');if(r)td.append(rateNode(r.win_rate),elt('small','','n='+fmt(r.denominator)));else td.textContent='—';tr.append(td);}tbody.append(tr);}table.append(thead,tbody);}
  async function load(){clearData('公開集計を確認中');try{const r=await fetch('./wavu/stats-snapshot.json',{mode:'same-origin',credentials:'omit',cache:'no-store',redirect:'error'});if(!r.ok)throw Error('取得不可');const cap=2*1024*1024;if(Number(r.headers.get('content-length')||0)>cap)throw Error('容量上限');const reader=r.body.getReader();let bytes=0,parts=[];while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>cap){await reader.cancel();throw Error('容量上限');}parts.push(value);}const data=new Uint8Array(bytes);let pos=0;for(const v of parts){data.set(v,pos);pos+=v.length;}const d=validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data)));if(Date.now()>=Date.parse(d.expires))throw Error('期限切れ');active.doc=d;populateScope();render();active.expiresTimer=setTimeout(enforceExpiry,Math.min(Date.parse(d.expires)-Date.now()+50,2147483647));}catch(_){clearData('データ未提供・期限切れ');}}
  for(const b of document.querySelectorAll('[data-focus-button]'))b.addEventListener('click',()=>switchFocus(b.dataset.focusButton));
  for(const id of ['filter-region','filter-rank','filter-patch'])$(id).addEventListener('change',()=>{if(!enforceExpiry())return;const k={'filter-region':'region','filter-rank':'rank_scope','filter-patch':'patch'}[id];const candidates=active.doc.scopes.filter(s=>s.scope[k]===$(id).value);const exact=candidates.find(s=>s.scope.region===$('filter-region').value&&s.scope.patch===$('filter-patch').value&&s.scope.rank_scope===$('filter-rank').value);active.scope=exact||candidates[0]||active.scope;for(const [i,key] of [['filter-region','region'],['filter-rank','rank_scope'],['filter-patch','patch']])$(i).value=active.scope.scope[key];render();});
  for(const b of document.querySelectorAll('[data-sort]'))b.addEventListener('click',()=>{if(enforceExpiry()){sort=b.dataset.sort;for(const x of document.querySelectorAll('[data-sort]'))x.setAttribute('aria-pressed',String(x===b));renderRanking();}});
  $('scatter-select').addEventListener('change',()=>{if(enforceExpiry())selectScatter();});
  for(const b of document.querySelectorAll('[data-scale]'))b.addEventListener('click',()=>{if(enforceExpiry()){scatterScale=b.dataset.scale;for(const x of document.querySelectorAll('[data-scale]'))x.setAttribute('aria-pressed',String(x===b));renderScatter();}});
  function switchScope(region){$('global-panel').hidden=region;$('region-box').hidden=!region;$('global-switch').setAttribute('aria-pressed',String(!region));$('legion-switch').setAttribute('aria-pressed',String(region));if(!region)enforceExpiry();}
  $('global-switch').addEventListener('click',()=>switchScope(false));$('legion-switch').addEventListener('click',()=>switchScope(true));
  $('main-search').addEventListener('input',()=>{if(enforceExpiry())renderRanking();});$('matchup-character').addEventListener('change',()=>{if(enforceExpiry())setChosen($('matchup-character').value);});
  for(const b of document.querySelectorAll('[data-match]'))b.addEventListener('click',()=>{if(enforceExpiry()){matchMode=b.dataset.match;for(const x of document.querySelectorAll('[data-match]'))x.setAttribute('aria-pressed',String(x===b));renderMatchup();}});
  for(const b of document.querySelectorAll('[data-open-detail]'))b.addEventListener('click',()=>{if(enforceExpiry()){detailType=b.dataset.openDetail;dsort=detailType==='win'?'win':'usage';$('detail-filter').value='';renderDetails();show('detail-dialog');}});
  for(const b of document.querySelectorAll('[data-detail]'))b.addEventListener('click',()=>{if(enforceExpiry()){detailType=b.dataset.detail;renderDetails();}});
  for(const b of document.querySelectorAll('[data-dsort]'))b.addEventListener('click',()=>{if(enforceExpiry()){dsort=b.dataset.dsort;for(const x of document.querySelectorAll('[data-dsort]'))x.setAttribute('aria-pressed',String(x===b));renderDetails();}});
  let detailFrame=0;function scheduleDetail(){if(detailFrame)cancelAnimationFrame(detailFrame);detailFrame=requestAnimationFrame(()=>{detailFrame=0;if($('detail-dialog').open&&enforceExpiry())renderDetails();});}
  $('detail-filter').addEventListener('input',scheduleDetail);
  for(const [id,step] of [['detail-prev',-1],['detail-next',1]])$(id).addEventListener('click',()=>{if(detailFrame){cancelAnimationFrame(detailFrame);detailFrame=0;}if(enforceExpiry()){detailPage+=step;renderDetails(false);}});$('pick-open').addEventListener('click',()=>{if(enforceExpiry()){$('pick-search').value='';renderPick();show('pick-dialog');const selected=$('pick-list').querySelector('[aria-pressed="true"]');if(selected)selected.scrollIntoView({block:'nearest'});(mobile?$('pick-close'):$('pick-search')).focus({preventScroll:true});}});$('pick-search').addEventListener('input',()=>{if(enforceExpiry())renderPick();});$('matrix-open').addEventListener('click',()=>{if(enforceExpiry()){renderMatrix();show('matrix-dialog');}});
  for(const [id,close] of [['detail-dialog','detail-close'],['pick-dialog','pick-close'],['matrix-dialog','matrix-close']]){$(close).addEventListener('click',()=>closeDialog(id));$(id).addEventListener('click',e=>{if(e.target===$(id)&&id!=='pick-dialog')closeDialog(id);});}
  // Design03: original common-menu page order, native modal focus containment.
  // Do not initialize site-wide authentication, storage, theme, or external time services.
  const menu=$('a-menu-dialog'),menuTrigger=$('a-menu');
  function closeMenu(){if(menu.open)menu.close();}
  function openMenu(){if(menu.open||document.querySelector('dialog[open]'))return;menu.showModal();menuTrigger.setAttribute('aria-expanded','true');menuTrigger.setAttribute('aria-label','メニューを閉じる');(menu.querySelector('[aria-current="page"]')||$('a-menu-close')).focus({preventScroll:true});}
  menuTrigger.addEventListener('click',()=>{if(menu.open)closeMenu();else openMenu();});
  $('a-menu-close').addEventListener('click',closeMenu);
  menu.addEventListener('click',e=>{if(e.target===menu||e.target.closest('a[href]'))closeMenu();});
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
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)enforceExpiry();});window.addEventListener('pageshow',()=>enforceExpiry());switchFocus('all');load();
})();
