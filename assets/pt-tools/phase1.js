/* Phase 1 calculations; no fetch, no credentials, no external dependencies. */
(function(G){
"use strict";
const T=G.PTObs, keys=T.ITEMS.filter(([k])=>k.startsWith("x_")).map(([k])=>k);
const fin=v=>typeof v==="number"&&Number.isFinite(v), integer=v=>Number.isInteger(v);
const knownRank=v=>integer(v)&&T.rank(v)!==null;
const validChar=v=>integer(v)&&v>=0;
const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=v=>fin(v)?v.toLocaleString("ja-JP"):"—", pct=v=>fin(v)?v.toFixed(1)+"%":"—";
const name=v=>T.chara(v)?T.charaJp(v):validChar(v)?"キャラ #"+v:"—";
const rank=v=>knownRank(v)?T.rank(v).name:"—";
const blk=(label,html)=>'<div class="b xp"><span class="k">'+esc(label)+'</span><span class="v">'+html+'</span></div>';
const note=s=>'<span class="xs">'+esc(s)+'</span>';
const line=s=>'<span class="xl">'+s+'</span>';
const eye=id=>{const u=validChar(id)?T.eyeUrl(id):"";return u?'<span class="eye"><img src="'+esc(u)+'" alt="'+esc(name(id))+'"></span>':"";};
const stats=a=>{let w=0,l=0;for(const x of a){if(x.win===true)w++;else if(x.win===false)l++;}return {w,l,n:w+l,rate:w+l?100*w/(w+l):null};};
const wl=s=>'<span class="w">'+num(s.w)+'勝</span> <span class="l">'+num(s.l)+'敗</span>';
function ordered(a){return (Array.isArray(a)?a:[]).filter(x=>x&&fin(x.t)&&typeof x.win==="boolean").slice().sort((a,b)=>b.t-a.t);}
function dayStart(now,S){return T.dayStart(now,S.day);}
function seasonBounds(S,now){const sea=S.sea==="cur"?String(T.seasonNow()):S.sea;const i=T.SEASONS.findIndex(x=>x[0]===sea);const start=i===0?Date.parse("2024-03-27T00:00:00+09:00")/1000:Date.parse(T.SEASONS[i][1]+"T00:00:00+09:00")/1000;const end=i+1<T.SEASONS.length?Date.parse(T.SEASONS[i+1][1]+"T00:00:00+09:00")/1000:now+1;return [sea,start,end];}
function scope(d,S,k,now,sorted){
 const a=sorted||ordered(d.history||d.matches), c=d.coverage||{}, [sea,ss,se]=seasonBounds(S,now);let rows, label, lo,hi=now+1;
 if(k==="today"){lo=dayStart(now,S);rows=a.filter(x=>x.t>=lo&&x.t<hi);label="本日";}
 else if(k==="stream"){lo=S.start||now;rows=a.filter(x=>x.t>=lo&&x.t<hi);label="表示開始後";}
 else if(k==="last"){rows=a.filter(x=>x.t<hi).slice(0,S.n);label="直近"+S.n+"戦";lo=rows.length?rows[rows.length-1].t:now;}
 else if(k==="season"){lo=ss;hi=Math.min(hi,se);rows=a.filter(x=>x.t>=lo&&x.t<hi);label="シーズン"+sea;}
 else {lo=Date.parse("2024-03-27T00:00:00+09:00")/1000;rows=a.filter(x=>x.t>=lo&&x.t<hi);label="全期間";}
 const complete=d.source==="demo"||!!c.complete&&fin(c.from)&&fin(c.through)&&c.from<=lo&&c.through>=hi-1&&!d.scanning&&!d.error;
 return {rows,label,complete,status:complete?"公開記録":d.scanning?"集計中（取得分）":"取得分・未確認区間あり"};
}
function grouped(rows,key,min){const counts=new Map();for(const r of rows){const id=r[key];if(!integer(id)||id<0)continue;let c=counts.get(id);if(!c){c={id,w:0,l:0,n:0};counts.set(id,c);}c.n++;r.win?c.w++:c.l++;}return [...counts.values()].filter(x=>x.n>=min).map(x=>({...x,rate:100*x.w/x.n})).sort((a,b)=>b.rate-a.rate||b.n-a.n||a.id-b.id);}
function h2h(rows,id){if(typeof id!=="string"||!id)return null;return stats(rows.filter(x=>x.oppId===id));}
function peaks(rows){const m=new Map();for(const x of rows){if(knownRank(x.rank)&&validChar(x.my))m.set(x.my,Math.max(m.get(x.my)??-1,x.rank));}return [...m].sort((a,b)=>b[1]-a[1]||a[0]-b[0]);}
function best(rows){if(!rows.length)return null;let c=0,b=0;for(const x of rows.slice().reverse()){c=x.win?c+1:0;b=Math.max(b,c);}return b;}
function event(rows){const [a,b]=rows;if(!a||!b||a.t<=b.t||!validChar(a.my)||a.my!==b.my||!knownRank(a.rank)||!knownRank(b.rank)||a.rank===b.rank)return null;return {t:a.t,char:a.my,from:b.rank,to:a.rank,up:a.rank>b.rank,key:String(a.key||a.t)+":"+a.my+":"+a.rank+":"+b.rank};}
function rankday(rows,ch){const a=rows.filter(x=>x.my===ch&&knownRank(x.rank));return a.length?{from:a[a.length-1].rank,to:a[0].rank}:null;}
function rounds(rows){let n=0,shut=0,full=0,own=0,total=0;for(const x of rows){const r=x.rounds;if(!Array.isArray(r)||r.length!==2||!r.every(v=>integer(v)&&v>=0&&v<=3)||Math.max(...r)!==3||r[0]===r[1]||x.win!==(r[0]===3))continue;n++;shut+=r[0]===3&&r[1]===0?1:0;full+=r[0]+r[1]===5?1:0;own+=r[0];total+=r[0]+r[1];}return {n,shut:n?shut:null,full:n?100*full/n:null,rate:total?100*own/total:null,missing:rows.length-n};}
function pace(rows){let seconds=0;for(let i=1;i<rows.length;i++){const gap=rows[i-1].t-rows[i].t;if(gap>0&&gap<=900)seconds+=gap;}return {seconds:seconds||null,n:rows.length,perHour:seconds?rows.length*3600/seconds:null};}
function rating(rows,ch){return rows.filter(x=>x.my===ch).slice().reverse().map(x=>({before:fin(x.ratingBefore)?x.ratingBefore:null,after:fin(x.ratingBefore)&&fin(x.ratingChange)?x.ratingBefore+x.ratingChange:null}));}
function chart(points){const values=points.flatMap(p=>[p.before,p.after]).filter(fin);if(!values.length)return "—";const min=Math.min(...values),max=Math.max(...values),span=max-min||1,N=points.length*2;let paths=[],seg=[];const xy=(x,y)=>[8+x*224/Math.max(1,N-1),79-(y-min)*62/span].map(v=>v.toFixed(2)).join(",");points.forEach((p,i)=>{for(const [j,v] of [p.before,p.after].entries()){if(fin(v))seg.push(xy(2*i+j,v));else if(seg.length){paths.push(seg);seg=[];}}});if(seg.length)paths.push(seg);
 return '<svg class="xchart" viewBox="0 0 240 88" role="img" aria-label="Wavuレーティング推移、最小'+esc(min)+'、最大'+esc(max)+'"><path d="M8 79H232 M8 17H232" fill="none" stroke="currentColor" opacity=".24"/>'+paths.map(s=>s.length===1?'<circle cx="'+s[0].split(",")[0]+'" cy="'+s[0].split(",")[1]+'" r="3" fill="currentColor"/>':'<polyline points="'+s.join(" ")+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>').join("")+'</svg>'+line(num(values[0])+" → "+num(values[values.length-1]))+note("Wavu指標・欠損区間は接続しません");}
function demo(d,now){const opps=[0,1,2,6,11,14,15,21,22,32,33,34,40,44,47];const rows=d.matches.map((x,i)=>({...x,key:"demo-"+i,oppId:"DEMO-OPP-"+x.opp,oppName:"SAMPLE "+(x.opp+1),oppRank:20+x.opp%15,oppPower:280000+x.opp*1000,stage:[101,301,700][i%3],ratingBefore:1600+Math.floor((399-i)/4),ratingChange:x.win?8:-7,rank:i===0?34:i===1?33:x.rank}));const years=[Date.parse("2024-06-01T00:00:00Z")/1000,Date.parse("2025-06-01T00:00:00Z")/1000];for(let z=0;z<years.length;z++)for(let i=0;i<40;i++)rows.push({t:years[z]+i*300,key:"DEMO-H-"+z+"-"+i,win:i%5!==0,my:z?33:8,opp:opps[i%opps.length],oppId:"DEMO-OPP-"+opps[i%opps.length],oppName:"SAMPLE "+(opps[i%opps.length]+1),rank:30+z*5,power:300000,oppRank:29,oppPower:290000,stage:[101,301,700][i%3],rounds:i%5!==0?[3,i%3]:[1,3],ratingBefore:1500+i,ratingChange:i%5!==0?8:-8});return {...d,history:ordered(rows),coverage:{complete:true,from:0,through:now},kind:"demo"};}
function makeTracker(){let newest=null,active=null,until=0;return {update(d,nowMs){if(d.error||d.scanning)return null;const rows=ordered(d.history||d.matches),a=rows[0];if(!a)return null;if(newest===null){newest=a.t;if(d.source==="demo"){active=event(rows);until=nowMs+8000;}}else if(a.t>newest){newest=a.t;active=event(rows);until=nowMs+8000;}return active&&nowMs<until?active:null;}};}
function render(d,S,now,eventBadge){
 const rows=ordered(d.history||d.matches),latest=rows[0],ch=S.ch!==""?Number(S.ch):latest?.my,all=scope(d,S,"all",now,rows),today=scope(d,S,"today",now,rows),out=[];
 const add=(key,title,body)=>{if(S.items.includes(key))out.push([key,blk(title,body)]);};
 const status=sp=>note((d.error?"取得失敗・保存分 / ":"")+sp.status+(d.kind==="demo"?"・サンプル":d.kind==="fixture"?"・試験データ":""));
 const label=(sp,html)=>line('<span class="s">'+esc(sp.label)+'</span> '+html)+status(sp);
 const scopes=(S.rng.length?S.rng:["all"]).map(k=>scope(d,S,k,now,rows));
 const missing=d.scanning?"集計中":"—";
 add("x_opponent","直近の対戦相手",latest?line(esc(latest.oppName||"—"))+line(eye(latest.opp)+" "+esc(name(latest.opp)))+line(esc(rank(latest.oppRank))+" / 鉄拳力 "+num(latest.oppPower)):missing);
 const hs=S.h2hr==="selected"?scopes:[all];
 add("x_h2h","同一相手との通算成績",hs.map(sp=>{const st=h2h(sp.rows,latest?.oppId);const fully=sp.complete&&sp.rows.every(x=>typeof x.oppId==="string"&&x.oppId);return label(sp,st&&st.n?(st.n===1&&fully&&sp.label==="全期間"?"初対戦":wl(st)):st&&fully?"0戦":missing);}).join(""));
 add("x_char","対キャラ勝率ランキング",scopes.map(sp=>{const a=grouped(sp.rows,"opp",S.minmatch),list=arr=>arr.map(x=>'<span class="xrow">'+eye(x.id)+'<span class="xname">'+esc(name(x.id))+'</span><span>'+pct(x.rate)+' / '+x.n+'戦</span></span>').join("");return line('<span class="s">'+esc(sp.label)+'</span>')+(a.length?note("得意 TOP3")+list(a.slice(0,3))+note("苦手 TOP3")+list(a.slice().sort((x,y)=>x.rate-y.rate||y.n-x.n||x.id-y.id).slice(0,3)):line(missing))+status(sp);}).join(""));
 const pk=peaks(all.rows);add("x_peak","最高到達段位（全期間）",pk.length?line(esc(rank(pk[0][1])))+pk.map(([id,r])=>line(eye(id)+" "+esc(name(id))+" "+esc(rank(r)))).join("")+status(all):missing+status(all));
 add("x_best","歴代最多連勝",best(all.rows)===null?missing+status(all):num(best(all.rows))+"連勝"+note("公開記録上・欠落の可能性")+status(all));
 add("x_event","昇格・降格イベント",eventBadge?'<span class="xbadge '+(eventBadge.up?"w":"l")+'">'+(eventBadge.up?"昇格":"降格")+'</span>'+line(esc(rank(eventBadge.from)+" → "+rank(eventBadge.to)))+note("直近2試合同一キャラの段位差"):missing);
 const rd=rankday(today.rows,ch);add("x_rankday","本日の段位変動",rd?line(esc(name(ch)))+line(esc(rank(rd.from)+" → "+rank(rd.to)))+status(today):missing+status(today));
 const gs=(S.rng.filter(k=>k==="today"||k==="last").length?S.rng.filter(k=>k==="today"||k==="last"):["last"]).map(k=>scope(d,S,k,now,rows));
 add("x_rating","レーティング推移（Wavu）",gs.map(sp=>line(esc(sp.label+"・"+name(ch)))+chart(rating(sp.rows,ch))+status(sp)).join(""));
 add("x_stage","ステージ別勝率",scopes.map(sp=>line(esc(sp.label))+((grouped(sp.rows,"stage",S.minmatch).map(x=>line("ステージ #"+x.id+"　"+pct(x.rate)+" / "+x.n+"戦")).join(""))||line(missing))+status(sp)).join(""));
 add("x_rounds","ラウンド内容",scopes.map(sp=>{const r=rounds(sp.rows);return line(esc(sp.label))+line("3-0完封 "+num(r.shut)+"回")+line("フルラウンド率 "+pct(r.full))+line("ラウンド取得率 "+pct(r.rate))+note("有効 "+r.n+"戦 / 欠損 "+r.missing+"戦")+status(sp);}).join(""));
 const p=pace(today.rows);add("x_pace","本日のプレイ時間・試合ペース（推定）",line(p.seconds===null?missing:Math.floor(p.seconds/3600)+"時間"+Math.floor(p.seconds%3600/60)+"分")+line(p.perHour===null?"—":p.perHour.toFixed(1)+"戦/時")+note("15分以内の試合間隔の合計・休憩除外の近似")+status(today));
 return out;
}
G.PTPhase1=Object.freeze({keys,ordered,scope,grouped,h2h,peaks,best,event,rankday,rounds,pace,rating,chart,demo,makeTracker,render});
})(window);
