'use strict';

const _z4=(()=>{
const {el,btn,label,input,num,select,character,rank,names,R,theme,card,fit,preview,get,set,clip}=PT;
const fail=m=>{throw Error(m)};
const str=(v,n)=>typeof v==='string'&&v.length<=n?v:fail('文字列の形式または長さが不正です');
const nonempty=(v,n)=>{const s=str(v,n).trim();return s||fail('必須項目が空欄です')};
const integer=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b?v:fail('数値範囲が不正です');
const pct=(n,d)=>d?(100*n/d).toFixed(2)+'%':'—';
const fmt=n=>n.toLocaleString('ja-JP');
const own=(o,k)=>Object.hasOwn(o,k);
function date(v,optional=false){str(v,10);if(optional&&v==='')return '';if(!/^\d{4}-\d{2}-\d{2}$/.test(v))fail('日付はYYYY-MM-DD形式');const d=new Date(v+'T00:00:00Z');if(!Number.isFinite(d.valueOf())||d.toISOString().slice(0,10)!==v)fail('日付が不正です');return v}
const today=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
const validChar=v=>typeof v==='string'&&own(names,v)?v:fail('キャラIDが不正です');
const validRank=v=>v===''||R.includes(v)?v:fail('段位が不正です');
const normalizeChar=s=>({'JACK-8':'jack8','ARMOR KING':'armorking','MIARY ZO':'miary','ROGER JR.':'roger-jr','DEVIL JIN':'devil-jin'}[s]||s.toLowerCase());
const charLabel=s=>names[normalizeChar(s)]||s;
const source=PT_W4_SNAPSHOT;
function aggregate(period,patch='all'){
 const p=source.periods[period];if(!p)fail('期間が不正です');const scopes=p.scopes.filter(s=>patch==='all'||s.patch===patch);if(!scopes.length)fail('ゲームバージョンが不正です');
 const usage=new Map(),win=new Map(),rank=new Map();const days=new Set();let rankSample=0,unlisted=0;
 for(const s of scopes){s.days.forEach(d=>days.add(d));rankSample+=s.rankSample;unlisted+=s.rankUnlisted;for(const [id,,n] of s.usage)usage.set(id,(usage.get(id)||0)+n);for(const [id,,n,w] of s.win){const a=win.get(id)||[0,0];a[0]+=n;a[1]+=w;win.set(id,a)}for(const [id,,n] of s.rank)rank.set(id,(rank.get(id)||0)+n)}
 const usageTotal=[...usage.values()].reduce((a,b)=>a+b,0),rankTotal=[...rank.values()].reduce((a,b)=>a+b,0);
 return {period:p,days:days.size,scopeDays:[...days].sort(),patch,usageTotal,rankTotal,rankSample,unlisted,chars:[...usage].map(([id,n])=>({id,name:charLabel(id),count:n,winN:win.get(id)?.[0]||0,wins:win.get(id)?.[1]||0})),ranks:[...rank].map(([name,count])=>({name,count}))};
}
function rankPercent(a,id){const index=R.indexOf(id),r=a.ranks.find(r=>r.name===id);if(index<0||!r||!a.rankTotal||a.ranks.some(x=>!R.includes(x.name)))return null;return a.ranks.filter(x=>R.indexOf(x.name)>=index).reduce((n,x)=>n+x.count,0)/a.rankTotal}
const gradeColors35=['a87c52','aeb5bf','9faab8','42b8c3','28aec2','168dca','56bd48','26b843','35c35f','dbc438','efbf36','e8a631','ef903b','e58126','e76532','b83a53','ca293f','cf3652','bc8fdd','b67fd6','b46ad5','87bbd9','64aecf','488cb3','3f95c6','8654c4','9c5ae4','e1c245','ead26e','ecabb8','ea98ad','d7849b','dc748e','d96283','d45881','be4873','ad3960','ab4466'];
function shade35(rankMode,x,i,n){
 if(rankMode)return '#'+(gradeColors35[R.indexOf(x.name)]||'88aabb');
 return 'hsl('+(199+Math.round(58*i/Math.max(n-1,1)))+',59%,65%)'
}
function rankRows36(a){
 // Never add placeholders to the source, count, or percentile cohort.
 const byName=new Map(a.ranks.map(x=>[x.name,x]));
 return R.map(name=>byName.get(name)??{name,count:null,missing:true})
}
function miniChart35(rankMode){
 const a=aggregate('year'),rows=rankMode?rankRows36(a):a.chars.sort((x,y)=>x.id.localeCompare(y.id,'en'));
 const mx=Math.max(1,...rows.filter(x=>!x.missing).map(x=>x.count));
 return el('span',{class:'g35-mini'},...rows.map((x,i)=>{
  const b=el('i');
  if(x.missing){b.className='g36-gap';b.setAttribute('title',x.name+'　数値未掲載');return b}
  b.style.height=(x.count/mx*100)+'%';b.style.backgroundColor=shade35(rankMode,x,i,rows.length);return b
 }))
}
function aggregateTool(root,id){
 const mobileGraph=document.documentElement.dataset.ptVariant==='m',rankMode=id==='22',period=select([['day','日間'],['week','週間'],['month','月間'],['year','年間']],'year'),patch=select([['all','全バージョン']],'all');
 const order=select([['az','英名 A–Z'],['count','使用数順'],['win','勝率順']],'az'),rankPick=rank(''),query=input('',100),minCount=num(1,1,1000000000);
 const box=(cls,...kids)=>el('div',{class:'g35-'+cls},...kids),txt=(text,tag='span')=>el(tag,{text});
 const summary=box('summary'),view=box(mobileGraph?'view g48-horizontal':'view'),periodText=box('period'),foot=box('foot'),about=box('about'),status=box('status'),title=txt('','strong'),guide=txt('','small');
 let metric='usage',a,rows=[],pinned=null,busy=false,shown=null,ceil=1,columns=[];
 const use=btn('使用率',()=>change('usage')),win=btn('勝率',()=>change('win')),save=btn('PNG保存',exportChart);
 const metricName=()=>rankMode?'段位分布':metric==='win'?'勝率':'使用率';
 const total=()=>rankMode?a.rankTotal:a.usageTotal;
 const key=x=>rankMode?x.name:x.id;
 const winRate=x=>x.winN?x.wins/x.winN:-1;
 const short=v=>v===null||v<0?'—':v>0&&v<.0001?'<0.01%':+((100*v).toFixed(v<.01?2:1))+'%';
 const ratio=v=>v===null?'算出対象なし':v>0&&v<.0001?'<0.01%':(v*100).toFixed(2)+'%';
 const itemUrl=x=>rankMode?window.PTObs?.rank(R.indexOf(x.name))?.img:window.PTObs?.eyeForSlug(normalizeChar(x.id));
 const avatar=(x,cls)=>x.url?el('img',{class:cls,alt:'',src:x.url,draggable:false}):txt('');
 const fields=x=>rankMode?[['延べ人数',x.missing?'—':fmt(x.count)],['構成比',x.missing?'—':ratio(x.share)],['上位（同段位含む）',x.missing?'—':ratio(x.top)]]:
  [['選択数',fmt(x.count)],['使用率',ratio(x.share)],['勝率',x.wr<0?'—':ratio(x.wr)],['勝利数 / 集計数',fmt(x.wins)+' / '+fmt(x.winN)]];
 function describe(x){
  if(shown===x)return;
  if(shown)columns[shown.i]?.classList.remove('g35-on');
  shown=x;
  if(!x){summary.replaceChildren(txt('選択段位の掲載なし'));return}
  columns[x.i].classList.add('g35-on');
  summary.replaceChildren(box('identity',avatar(x,'g35-portrait'),box('label',txt(x.missing?'選択段位・数値未掲載':rankMode?'選択段位':x.id,'small'),txt(x.name,'strong'))),
   ...fields(x).map(([k,v])=>box('number',txt(k,'small'),txt(v,'strong'))))
 }
 function pin(x){
  if(pinned)columns[pinned.i]?.setAttribute('aria-pressed','false');
  pinned=x;
  if(x)columns[x.i].setAttribute('aria-pressed','true');
  if(rankMode)rankPick.value=x?.name||'';
  if(x)guide.textContent=rankMode?'— は数値未掲載（0人と区別）':'棒を選択して詳細を表示';
  describe(x);save.disabled=!x||busy;
 }
 function change(value){metric=value;draw()}
 function column(x){
  const bar=mobileGraph?box('bar'):box('bar',txt(short(x.value))),base=box('base',bar);
  if(mobileGraph){bar.style.width=!x.missing&&x.value>0?Math.min(100,x.value/ceil*100)+'%':'0%';if(x.value>0)bar.style.minWidth='1px'}
  else {if(!x.missing)bar.style.height=Math.max(0,x.value/ceil*100)+'%';if(x.value>0)bar.style.minHeight='1px'}
  if(!x.missing)bar.style.backgroundColor=x.color;
  const name=box('name',avatar(x,'g35-thumb'),txt(x.name));
  const accessible=x.name+'　'+(x.missing?'数値未掲載。':'')+fields(x).map(([k,v])=>k+' '+v).join('、');
  const col=el('button',{type:'button',class:'g35-col'+(mobileGraph?' g48-row':'')+(x.missing?' g36-gap':''),'aria-label':accessible,'aria-pressed':'false'},...(mobileGraph?[name,base,el('span',{class:'g48-value',text:short(x.value)})]:[base,name]));
  if(!mobileGraph)col.onmouseenter=()=>describe(x);
  col.onfocus=col.onclick=()=>pin(x);
  col.onkeydown=e=>{
   const dest=mobileGraph?{ArrowUp:x.i-1,ArrowDown:x.i+1,Home:0,End:rows.length-1}:{ArrowLeft:x.i-1,ArrowRight:x.i+1,Home:0,End:rows.length-1};
   if(own(dest,e.key)){e.preventDefault();columns[dest[e.key]]?.focus()}
  };
  return col
 }
 view.onmouseleave=()=>describe(pinned);
 const ticks=()=>box('axis',...[0,1,2,3,4].map(j=>txt(short(ceil*(4-j)/4))));
 function draw(){
  const before=rankMode?rankPick.value:pinned?.id;
  const kept=rankMode&&before;
  if(!a||a.period!==source.periods[period.value]||a.patch!==patch.value)a=aggregate(period.value,patch.value);shown=pinned=null;rows=[];columns=[];
  summary.replaceChildren();view.replaceChildren();save.disabled=true;guide.textContent='';if(!busy)status.textContent='';
  title.textContent=metricName();
  win.setAttribute('aria-pressed',metric==='win');use.setAttribute('aria-pressed',metric==='usage');
  const periodSummary=a.period.first+' ～ '+a.period.last+'　'+a.period.available+'/'+a.period.requested+'日';
  periodText.textContent=periodSummary+'　'+(a.patch==='all'?'全バージョン':a.patch.replace(/^game_version\s+/,'バージョン ')+'・'+a.days+'日');
  about.textContent='保存原本 '+source.asOf+' 時点 ／ JST '+a.period.boundary+' 日境界。期間全体 '+fmt(a.period.matches)+' 試合。選択バージョンの収録 '+a.days+'日。\n'+
   (rankMode?'集計対象は延べ '+fmt(a.rankSample)+'人。未掲載の延べ '+fmt(a.unlisted)+'人を除いた掲載分が分母です。同じ人を複数日に数えるため、ユニーク人数や現在の順位を表しません。':
   '両側を含む掲載選択数が使用率の分母です。勝率は各キャラの勝利数をその掲載集計数で割った値です。複数バージョンを含む場合は母数による加重集計です。未掲載キャラを0件で補完しません。')+
   '\n絞り込んでも分母は変わりません。'+(a.period.missing.length?'未収録日　'+a.period.missing.join('、'):'期間内に未収録日はありません。');
  const all=rankMode?rankRows36(a):a.chars;
  if(!rankMode&&(minCount.value===''||!minCount.checkValidity())){foot.textContent='最小キャラ選択数は 1 ～ 1,000,000,000 の整数で入力してください。';return}
  rows=all.filter(x=>(rankMode||x.count>=+minCount.value)&&_z17.match(query.value,x.name,x.id||''));
  rows.sort((x,y)=>rankMode?R.indexOf(x.name)-R.indexOf(y.name):
   (order.value==='win'?winRate(y)-winRate(x):order.value==='count'?y.count-x.count:0)||x.id.localeCompare(y.id,'en'));
  const N=rows.length;
  foot.textContent='表示 '+N+' / '+all.length+(rankMode?' 段位（掲載 '+rows.filter(x=>!x.missing).length+'）　総計 '+fmt(total())+'人（延べ）':' キャラ　全掲載 '+fmt(total())+' 選択（両側）');
  if(!N||(!rankMode&&!total())){view.append(txt('該当する掲載データがありません。'));return}
  rows=rows.map((x,i)=>{
   const wr=winRate(x),share=x.missing||!total()?null:x.count/total(),value=rankMode||metric==='usage'?share:wr;
   return {...x,i,share,wr,value,top:rankMode&&!x.missing?rankPercent(a,x.name):null,color:shade35(rankMode,x,i,N),url:itemUrl(x)}
  });
  const peak=rows.reduce((m,x)=>(x.value??-1)>(m.value??-1)?x:m);
  const noData=rankMode&&peak.value===null;
  view.classList.toggle('g36-blank',noData);
  ceil=!rankMode&&metric==='win'?1:([.0004,.001,.002,.004,.01,.02,.04,.08,.1,.12,.16,.2,.24,.3,.4,.6,.8,1].find(v=>v>=peak.value)||1);
  columns=rows.map(column);
  if(mobileGraph){
   const axis=el('div',{class:'g48-axis','aria-hidden':'true'},txt(''),el('div',{class:'g48-scale'},txt('0%'),txt(short(ceil))),txt(''));
   view.append(box('part',axis,...columns));
  }else{
  const half=N>20?Math.ceil(N/2):N;
  for(let i=0;i<N;i+=half){
   const slice=columns.slice(i,i+half),part=box('part',ticks(),...slice);
   part.style.flexGrow=String(slice.length);
   if(noData)part.append(txt('数値未掲載','small'));view.append(part)
  }}
  const found=rows.find(x=>key(x)===before);
  if(!found&&kept&&!query.value.trim()){
   guide.textContent=before+' は期間または検索の対象外です。棒を選び直してください。';
   summary.append(txt('選択段位の掲載なし'));
  }else{
   pin(found||peak)
  }
 }
 function refreshPatches(){
  patch.replaceChildren(el('option',{value:'all',text:'全バージョン'}),...source.periods[period.value].scopes.map(s=>el('option',{value:s.patch,text:s.patch.replace(/^game_version\s+/,'バージョン ')})));
  patch.value='all';draw()
 }
 period.onchange=refreshPatches;patch.onchange=order.onchange=query.oninput=minCount.oninput=draw;
 rankPick.onchange=()=>{const selected=!query.value&&rows.find(x=>x.name===rankPick.value);if(selected){if(!busy)status.textContent='';pin(selected);return}query.value='';draw()};
 const filters=box('filters',label('集計期間',period),label('ゲームバージョン',patch),
  ...(rankMode?[label('段位を選択',rankPick)]:[label('並び順',order),label('最小キャラ選択数',minCount)]),label(rankMode?'段位検索':'キャラ名・ID検索',query));
 const heading=box('head',title,periodText,...(rankMode?[]:[box('switch',use,win)]));
 const panel=box('panel',heading,summary,view,box('bottom',foot,guide,save),status);
 root.append(box(rankMode?'wrap g35-ranks':'wrap',filters,panel,el('details',{},el('summary',{text:'集計の定義・未収録日'}),about)));
 refreshPatches();
 async function exportChart(){
  if(busy||!pinned)return;
  busy=true;save.disabled=true;status.textContent='画像を作成中…';
  const dataset=rows,active=pinned,max=ceil,heading=metricName(),stamp=periodText.textContent,caption=foot.textContent,extras=fields(active);
  const done=(ok,msg)=>{status.textContent=msg;busy=false;save.disabled=!pinned};
  try{
   const assets=await Promise.all(dataset.map(async x=>{if(!x.url)return null;const im=new Image();im.src=x.url;try{await im.decode();return im}catch{return null}}));
   const cv=el('canvas',{width:1920,height:1080}),c=cv.getContext('2d');
   const ink=rankMode?'#f5f2eb':'#f1f4fa',muted=rankMode?'#c5c0b6':'#bfc9d7',edge=rankMode?'#49453d':'#374150';
   function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
   function text(s,x,y,w,size,color=ink,align='left'){
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
    do{c.font='400 '+size+'px '+_z24(s)}while(c.measureText(s).width>w&&--size>=12);
    c.fillText(s,x,y,w)
   }
   function pic(im,x,y,w,h){
    if(!im)return;
    const scale=rankMode?Math.min(w/im.width,h/im.height):Math.max(w/im.width,h/im.height);
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
    c.drawImage(im,x+(w-im.width*scale)/2,y+(h-im.height*scale)/2,im.width*scale,im.height*scale);c.restore()
   }
   rect(0,0,1920,1080,rankMode?'#282622':'#171d28');text('PROJECT T',54,62,195,30,'#edc26c');text(heading,258,62,390,42);text(stamp,1864,62,1160,28,muted,'right');
   rect(54,116,1812,132,rankMode?'#33312c':'#222b38');pic(assets[active.i],77,147,248,70);
   const info=[[active.missing?'選択段位・数値未掲載':rankMode?'選択段位':active.id,active.name],...extras];
   info.forEach(([k,v],i)=>{const w=1490/info.length,x=357+i*w;text(k,x,151,w-22,22,muted);text(v,x,203,w-22,38)});
   const base=778,extent=470;
   if(rankMode&&dataset.every(x=>x.value===null)){
    text('数値未掲載',991,546,1450,38,muted,'center');
    rect(116,base,1750,2,edge)
   }else for(let i=0;i<=4;i++){const y=base-extent*i/4;rect(116,y,1750,2,edge);text(short(max*i/4),102,y,82,20,muted,'right')}
   const dx=1750/dataset.length;
   dataset.forEach((x,i)=>{
    const cx=116+dx*(i+.5),w=Math.min(91,dx*.72),h=x.value>0?Math.max(1,x.value/max*extent):0;
    if(h>0){rect(cx-w/2,base-h,w,h,x.color);
    const shade=c.createLinearGradient(0,base-h,0,base);shade.addColorStop(0,'#00000000');shade.addColorStop(1,'#00000058');rect(cx-w/2,base-h,w,h,shade);
    if(x===active){c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(cx-w/2-1,base-h,w+2,h)}
    }else if(x===active){rect(cx-w/2,base+6,w,4,'#edc26c')}
    text(short(x.value),cx,base-h-20,dx-2,x.missing?26:18,x===active?ink:muted,'center');
    const side=Math.min(75,dx-3);
    pic(assets[i],cx-side/2,792,side,30);
    Array.from(x.name).forEach((s,j)=>text(s,cx,841+j*19,dx-2,18,x===active?ink:muted,'center'))
   });
   rect(54,990,1812,2,edge);text(caption,54,1034,890,25);
   text(rankMode?'— は数値未掲載。延べ人数で集計し、個人順位は示しません':'絞り込みによる分母の変更なし・掲載分を集計',1866,1034,895,23,muted,'right');
   PT.download(cv,rankMode?'PT_rank_observation.png':'PT_character_'+(heading==='勝率'?'wins':'usage')+'.png',done)
  }catch{done(false,'画像を作成できませんでした。')}
 }
}
function row(title,a,b,f){const bar=el('div',{class:'w4-bar-fill'});bar.style.width=Math.max(0,Math.min(1,f||0))*100+'%';return el('div',{class:'w4-row'},el('div',{class:'w4-row-head'},el('strong',{text:title}),el('small',{text:a})),el('small',{text:b}),el('div',{class:'w4-bar'},bar))}
const EMPTY={schema:'pt-local-matches/1',source:'手動記録（利用者入力）',matches:[]};
function matchValid(m){if(!m)fail('試合データ不正');const id=nonempty(m.id,100),p1=nonempty(m.p1,100),p2=nonempty(m.p2,100);if(p1===p2)fail('同一ID同士の試合は不可');if(!['p1','p2','draw'].includes(m.winner))fail('勝者不明・形式不正');return {id,date:date(m.date),p1,p2,c1:validChar(m.c1),c2:validChar(m.c2),r1:validRank(m.r1??''),r2:validRank(m.r2??''),winner:m.winner,session:str(m.session??'',80),replay:str(m.replay??'',120)}}
function datasetValid(o,limit=5000){if(!o||o.schema!=='pt-local-matches/1'||!Array.isArray(o.matches)||o.matches.length>limit)fail('データ形式または件数上限が不正です');const source=nonempty(o.source,160),seen=new Set(),matches=o.matches.map(m=>{const x=matchValid(m);if(seen.has(x.id))fail('試合ID重複');seen.add(x.id);return x});const d={schema:'pt-local-matches/1',source,matches};if(JSON.stringify(d).length>1500000)fail('データ容量上限を超えました');return d}
function loadData(type){try{return datasetValid(get('w4-'+type,type==='manual'?EMPTY:{...EMPTY,source:'未登録の取込データ'}),type==='manual'?1000:5000)}catch{return {...EMPTY,source:'保存データを読込できません'}}}
function filterMatches(d,f={}){const from=date(f.from??'',true),to=date(f.to??'',true);if(from&&to&&from>to)fail('開始日と終了日が逆です');return d.matches.filter(m=>(!from||m.date>=from)&&(!to||m.date<=to)&&(!f.player||m.p1===f.player||m.p2===f.player)&&(!f.char||m.c1===f.char||m.c2===f.char)&&(!f.session||m.session===f.session)&&(!f.replay||m.replay===f.replay))}
function perspective(m,id){if(m.p1!==id&&m.p2!==id)fail('選手ID不一致');const a=m.p1===id;return {id:m.id,date:m.date,session:m.session,replay:m.replay,char:a?m.c1:m.c2,rank:a?m.r1:m.r2,opponent:a?m.p2:m.p1,oppChar:a?m.c2:m.c1,result:m.winner==='draw'?'draw':m.winner===(a?'p1':'p2')?'win':'loss'}}
function stats(d,id,f={}){nonempty(id,100);const matches=filterMatches(d,{...f,player:id}).map(m=>perspective(m,id)),counts={win:0,loss:0,draw:0},chars=new Map(),opponents=new Map(),oppChars=new Map();function tally(map,k,result){const x=map.get(k)||{id:k,n:0,win:0,loss:0,draw:0};x.n++;x[result]++;map.set(k,x)}for(const m of matches){counts[m.result]++;tally(chars,m.char,m.result);tally(opponents,m.opponent,m.result);tally(oppChars,m.oppChar,m.result)}const latest=matches.map(m=>m.date).sort().at(-1)||'',ranks=[...new Set(matches.filter(m=>m.date===latest).map(m=>m.rank))];return {n:matches.length,...counts,matches,latest,latestRank:ranks.length===1?ranks[0]:'',days:new Set(matches.map(m=>m.date)).size,chars:[...chars.values()].sort((a,b)=>b.n-a.n||a.id.localeCompare(b.id)),opponents:[...opponents.values()].sort((a,b)=>b.n-a.n),oppChars:[...oppChars.values()]}}
function describe(t){return fmt(t.n)+'戦 / '+t.win+'勝 '+t.loss+'敗 '+t.draw+'分 / 勝率 '+pct(t.win,t.n)}
function writeData(type,d){const v=datasetValid(d,type==='manual'?1000:5000);if(!set('w4-'+type,v))fail('端末保存容量または権限不足。以前の記録を保持しました。JSONで保管してください');return v}
return {aggregateTool,miniChart35,aggregate,rankPercent,matchValid,datasetValid,filterMatches,perspective,stats,loadData,writeData};
})();