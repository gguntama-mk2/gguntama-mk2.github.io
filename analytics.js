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
  function fillStrip(){
    const box=$('char-strip');box.replaceChildren();const have=new Set(joined().map(r=>r.id)),ids=roster();
    for(const id of ids){const b=elt('button','rn-chip');b.type='button';b.dataset.character=id;b.setAttribute('aria-pressed',String(id===chosen));b.append(identity(id));if(!have.has(id))b.append(elt('small','rn-miss','未収録'));box.append(b);}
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
  function setChosen(id){chosen=id;markStrip();renderSummary();renderRanking();renderMatchup();syncScatter();}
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
    function fill(el,rs,label){el.append(elt('li','match-label',label));if(!rs.length){el.append(elt('li','empty-message',rows.length?'掲載相性なし':'未収録（相性データなし）'));return;}for(const x of rs){const li=elt('li','matchup-row');li.append(identity(x.id[1]),elt('small','matchup-count','母数 '+fmt(x.denominator)+'側'),rateNode(x.win_rate));el.append(li);}}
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
  function render(){if(!active.doc||!active.scope)return;const {scope,metrics}=active.scope;const sides=metrics.usage.sample_count;const ids=roster();if(chosen&&!ids.includes(chosen))chosen='';
    setText('tile-matches',fmt(sides/2));setText('tile-sides','参加側 '+fmt(sides));setText('tile-players',available('rank')?fmt(metrics.rank.sample_count):'未提供');setText('tile-characters',fmt(joined().length));setText('tile-characters-sub','選択欄 全'+ids.length+'キャラ中');setText('tile-ranks',available('rank')?fmt(metrics.rank.rows.length):'未提供');
    setText('period-label',jpTime(scope.period_start)+' ～ '+jpTime(scope.period_end));
    setText('info-period',jpTime(scope.period_start)+' ～ '+jpTime(scope.period_end));setText('info-observed',jpTime(active.doc.observed));setText('info-expires',jpTime(active.doc.expires));setText('info-version',scope.patch);setText('info-region',scope.region);setText('info-min',fmt(active.doc.minimum_count)+'件');
    setText('validity','公開集計・観測 '+jpTime(active.doc.observed)+' / 期限 '+jpTime(active.doc.expires));setText('data-status','公開集計 / 表示可能');setText('region-status','地域別データ未提供・接続保留');
    fillStrip();renderSummary();renderRank();renderRanking();renderMatchup();renderScatter();}
  function closeDialog(id){const d=$(id);if(d.open){if(d.close)d.close();else d.removeAttribute('open');}}
  let detailPage=0;
  function clearData(msg){$('detail-pager').hidden=true;setText('detail-page','—');detailPage=0;clearScatter(msg);active.doc=null;active.scope=null;chosen='';if(active.expiresTimer)clearTimeout(active.expiresTimer);setText('validity',msg);setText('data-status',msg);setText('region-status','地域別データ未提供');
    for(const id of ['tile-matches','tile-sides','tile-players','tile-characters','tile-characters-sub','tile-ranks','detail-count','select-count','info-period','info-observed','info-expires','info-version','info-region','info-min','matchup-target'])setText(id,'—');
    for(const id of ['rank-unlisted','char-summary','char-strip','matchup-low','detail-body','detail-head','matrix-table'])$(id).replaceChildren();$('char-summary').hidden=true;
    for(const id of ['rank-list','usage-list','matchup-list'])statusEmpty(id,msg);if(!mobile)setText('rank-axis-note','');for(const id of ['rank-caption','usage-subtitle','matchup-subtitle'])setText(id,msg);
    for(const id of ['rank-toggle','rank-toggle-bottom'])$(id).hidden=true;showAll=false;
    buildConditions();setText('period-label','有効な公開集計なし');for(const id of ['detail-dialog','matrix-dialog'])closeDialog(id);}
  function enforceExpiry(){if(!active.doc)return false;if(Date.now()>=Date.parse(active.doc.expires)){clearData('データ更新待ち（期限切れ）');return false;}return true;}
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
  async function load(){clearData('公開集計を確認中');try{const r=await fetch('./wavu/stats-snapshot.json',{mode:'same-origin',credentials:'omit',cache:'no-store',redirect:'error'});if(!r.ok)throw Error('取得不可');const cap=2*1024*1024;if(Number(r.headers.get('content-length')||0)>cap)throw Error('容量上限');const reader=r.body.getReader();let bytes=0,parts=[];while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>cap){await reader.cancel();throw Error('容量上限');}parts.push(value);}const data=new Uint8Array(bytes);let pos=0;for(const v of parts){data.set(v,pos);pos+=v.length;}const d=validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data)));if(Date.now()>=Date.parse(d.expires))throw Error('期限切れ');active.doc=d;populateScope();render();active.expiresTimer=setTimeout(enforceExpiry,Math.min(Date.parse(d.expires)-Date.now()+50,2147483647));}catch(_){clearData('データ未提供・期限切れ');}}
  $('main-sort').addEventListener('change',()=>{if(enforceExpiry()){sort=$('main-sort').value;renderRanking();}});
  $('rank-sort').addEventListener('change',()=>{if(enforceExpiry()){rankSort=$('rank-sort').value;rankDesc=false;$('rank-dir').value='normal';renderRank();}});
  $('rank-dir').addEventListener('change',()=>{if(enforceExpiry()){rankDesc=$('rank-dir').value==='reverse';renderRank();}});
  for(const id of ['rank-toggle','rank-toggle-bottom'])$(id).addEventListener('click',()=>{if(enforceExpiry()){showAll=!showAll;renderRanking();if(!showAll&&id==='rank-toggle-bottom')$('rank-toggle').focus();}});
  $('char-filter').addEventListener('change',()=>{if(enforceExpiry())filterStrip();});
  $('char-strip').addEventListener('click',e=>{const b=e.target.closest('.rn-chip');if(b&&enforceExpiry())setChosen(b.dataset.character);});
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
