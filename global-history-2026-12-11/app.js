"use strict";
const INDEX_PIN="1e38c80ad2831f5e1351f5ba24f1575c8eded9eded1de75e3cf729493be00897";const CAP=2097152;const $=id=>document.getElementById(id);const fmt=n=>n.toLocaleString('ja-JP');const pct=(n,d)=>d?`${(100*n/d).toFixed(2)}%`:'—';const periods={day:1,week:7,month:30,year:365};const days=/^\d{4}-\d{2}-\d{2}$/;const hash=/^[a-f0-9]{64}$/;let idx,doc,seq=0,abort=null;
function need(x){if(!x)throw Error('集計検証不一致')}
async function read(path,pin,max,signal,bytes){need(hash.test(pin));const url=new URL(path,location.href);need(url.origin===location.origin);const r=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error',signal});need(r.ok&&r.body);let n=0,parts=[];const reader=r.body.getReader();while(true){const v=await reader.read();if(v.done)break;n+=v.value.length;if(n>max){await reader.cancel();throw Error('容量上限')}parts.push(v.value)}need(bytes===undefined||n===bytes);const b=new Uint8Array(n);let offset=0;for(const p of parts){b.set(p,offset);offset+=p.length}const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');need(actual===pin);return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b))}
function opts(el,items){el.replaceChildren();for(const [v,t] of items){const o=document.createElement('option');o.value=v;o.textContent=t;el.append(o)}}
function table(id,headers,rows){const t=$(id),head=document.createElement('thead'),hr=document.createElement('tr'),body=document.createElement('tbody');for(const v of headers){const th=document.createElement('th');th.scope='col';th.textContent=v;hr.append(th)}head.append(hr);for(const r of rows){const tr=document.createElement('tr');for(let i=0;i<r.length;i++){const td=document.createElement(i===0?'th':'td');if(i===0)td.scope='row';td.textContent=r[i];tr.append(td)}body.append(tr)}t.replaceChildren(head,body)}
function name(n){return n==='ROGER JR.'?'ロジャーJr':n}
function scope(){return doc.scopes.find(s=>s.patch===$('patch').value)}
function matchup(){const m=scope().metrics.matchup,base=$('character').value;const rows=m.rows.filter(r=>r[0][0]===base).sort((a,b)=>b[3]/b[2]-a[3]/a[2]||a[0][1].localeCompare(b[0][1]));$('matchup-denom').textContent='掲載済み相性行の母数（全キャラ） '+fmt(m.sample_count)+'回';table('matchup',['相手','勝率','勝敗','n'],rows.map(r=>[name(r[0][1]),pct(r[3],r[2]),fmt(r[3])+' / '+fmt(r[2]-r[3]),fmt(r[2])]))}
function render(){const s=scope();need(s);const m=s.metrics;const char=$('character').value;const characters=[...new Set(m.matchup.rows.map(r=>r[0][0]))].sort();opts($('character'),characters.map(n=>[n,name(n)]));if(characters.includes(char))$('character').value=char;for(const k of ['usage','win','rank'])$(k+'-denom').textContent='掲載済み行の母数 '+fmt(m[k].sample_count)+(k==='rank'?'人日':'回');table('usage',['キャラ','使用率','回数'],[...m.usage.rows].sort((a,b)=>b[2]-a[2]).map(r=>[name(r[0]),pct(r[2],m.usage.sample_count),fmt(r[2])]));table('win',['キャラ','勝率','勝敗','n'],[...m.win.rows].sort((a,b)=>b[3]/b[2]-a[3]/a[2]).map(r=>[name(r[0]),pct(r[3],r[2]),fmt(r[3])+' / '+fmt(r[2]-r[3]),fmt(r[2])]));table('rank',['段位','割合','人日'],[...m.rank.rows].sort((a,b)=>b[2]-a[2]).map(r=>[r[0],pct(r[2],m.rank.sample_count),fmt(r[2])]));matchup()}

async function load(){
  const id=++seq;if(abort)abort.abort();abort=new AbortController();const signal=abort.signal;
  const anchor=$('anchor').value,kind=$('period').value,prior=$('patch').value;
  $('result').hidden=true;$('patch').disabled=true;$('status').textContent='集計の照合中';
  try{
    need(Object.hasOwn(idx.entries,anchor)&&['day','last7','last30','last365'].includes(kind));
    const entries=Object.fromEntries(Object.entries(idx.entries).filter(([d])=>d<=anchor));
    const result=await window.PT_PERIOD7_ENGINE.run(kind,{day:anchor},{index:{schema:'project-t-period-index/1',latest:anchor,entries},roots:idx.roots,fetcher:(path,opts)=>{const u=new URL(path,location.href);need(u.origin===location.origin);return fetch(u,{...opts,signal});}});
    need(result.ready&&result.availableDays+result.missingDays.length===result.elapsedDays);
    if(anchor==='2026-12-11'&&kind==='last365')need(result.availableDays===36&&result.matchCount===19977070&&result.missingDays.length===329);
    if(id!==seq||signal.aborted)return;
    doc={scopes:result.scopes.map(s=>({patch:s.patch,days:s.days,metrics:Object.fromEntries(Object.entries(s.metrics).map(([k,m])=>[k,{sample_count:m.sample_count,rows:m.rows.map(r=>k==='win'||k==='matchup'?[r.id,r.days_with_published_row,r.count,r.wins]:[r.id,r.days_with_published_row,r.count])}]))}))};
    opts($('patch'),doc.scopes.map(s=>[s.patch,s.patch+' ('+s.days.length+'日)']));
    $('patch').value=doc.scopes.some(s=>s.patch===prior)?prior:doc.scopes.at(-1).patch;
    $('total').textContent=fmt(result.matchCount)+' 試合';$('coverage').textContent=result.availableDays+' / '+result.elapsedDays+' 日';
    $('range').textContent=result.range.start+' ～ '+result.range.effectiveEnd+'（JST 22:20 境界）';
    $('missing').textContent=result.missingDays.length?result.missingDays.join('、'):'なし';
    $('note').textContent=result.warning;render();$('result').hidden=false;$('patch').disabled=false;$('status').textContent='SHA256照合済み・固定保存版';
  }catch(e){if(id!==seq)return;$('status').textContent='集計を表示できません（照合・通信エラー）';$('result').hidden=true;}
}
async function start(){
  try{
    idx=await read('catalog.json',INDEX_PIN,524288);
    need(idx.schema==='pt-global-fixed-catalog/1'&&idx.as_of==='2026-12-11'&&Object.keys(idx.entries).length===36&&Object.keys(idx.roots).length===36&&Object.entries(idx.entries).every(([d,g])=>days.test(d)&&hash.test(g)&&['../wavu/periods/','../backfill-history/global-2026-12-06-bf28/','./recovered/'].includes(idx.roots[d])));
    opts($('anchor'),Object.keys(idx.entries).sort().reverse().map(d=>[d,d]));$('anchor').value=idx.as_of;$('period').value='last365';$('anchor').disabled=false;$('period').disabled=false;
    $('anchor').addEventListener('change',load);$('period').addEventListener('change',load);$('patch').addEventListener('change',render);$('character').addEventListener('change',matchup);await load();
  }catch(e){$('status').textContent='保存日一覧の検証に失敗しました';}
}
start();
