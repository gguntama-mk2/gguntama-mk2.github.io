'use strict';
// 配信履歴（過去30日）。サーバーが公開中の一覧から記録した開始・終了を表示するだけ。
(()=>{
 const $=id=>document.getElementById(id),box=$('live-past');if(!box)return;
 const API='https://api.project-t-god.com/api/live/v1/history',MAX=512*1024,REFRESH=600000;
 const W=['日','月','火','水','木','金','土'];
 let page=1,channel='',busy=false,last=null,timer=null;
 const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined&&txt!==null)e.textContent=txt;if(cls)e.className=cls;return e;};
 const ok=v=>Number.isSafeInteger(v)&&v>=0;
 const jst=t=>{const d=new Date((t+9*3600)*1000);return {m:d.getUTCMonth()+1,d:d.getUTCDate(),w:W[d.getUTCDay()],h:String(d.getUTCHours()).padStart(2,'0'),i:String(d.getUTCMinutes()).padStart(2,'0')};};
 const day=t=>{const j=jst(t);return j.m+'/'+j.d+'（'+j.w+'）';};
 const hm=t=>{const j=jst(t);return j.h+':'+j.i;};
 const dur=s=>{const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+'時間'+(m?m+'分':''):m+'分';};
 const valid=d=>d&&d.schema==='pt-live-history/1'&&ok(d.page)&&ok(d.pages)&&d.page>=1&&d.page<=d.pages&&Array.isArray(d.items)&&d.items.length<=100&&Array.isArray(d.channels)&&d.channels.length<=1000&&d.summary&&ok(d.summary.streams)&&ok(d.summary.seconds)&&ok(d.summary.channels)&&d.items.every(r=>r&&typeof r.login==='string'&&/^[a-z0-9_]{1,25}$/.test(r.login)&&typeof r.name==='string'&&r.name.length<=150&&ok(r.start)&&ok(r.last_seen)&&(r.end===null||ok(r.end))&&ok(r.seconds)&&Array.isArray(r.titles)&&r.titles.every(t=>typeof t==='string'&&t.length<=200))&&d.channels.every(c=>c&&typeof c.login==='string'&&/^[a-z0-9_]{1,25}$/.test(c.login)&&typeof c.name==='string'&&ok(c.streams)&&ok(c.seconds));
 async function read(r){
  if(r.status!==200||!/^application\/json/i.test(r.headers.get('content-type')||'')||!r.body)throw Error('response');
  const rd=r.body.getReader(),dec=new TextDecoder('utf-8',{fatal:true});let n=0,s='';
  try{for(;;){const {done,value}=await rd.read();if(done)break;n+=value.byteLength;if(n>MAX)throw Error('size');s+=dec.decode(value,{stream:true});}return JSON.parse(s+dec.decode());}
  finally{try{await rd.cancel();}catch(_){}rd.releaseLock();}
 }
 async function load(p){
  if(busy)return;busy=true;$('live-past-status').textContent='読み込み中…';
  const c=new AbortController(),t=setTimeout(()=>c.abort(),10000);
  try{
   const q='?page='+encodeURIComponent(p)+(channel?'&channel='+encodeURIComponent(channel):'');
   const d=await read(await fetch(API+q,{method:'GET',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:c.signal}));
   if(!valid(d))throw Error('data');
   last=d;page=d.page;$('live-past-status').textContent='';draw();
  }catch(_){
   $('live-past-status').textContent='配信履歴を読み込めませんでした。時間をおいて自動で再確認します。';
  }finally{clearTimeout(t);busy=false;}
 }
 function twitchIcon(){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','ptl-past-icon');svg.setAttribute('role','img');svg.setAttribute('aria-label','Twitch');
  path.setAttribute('d','M4 2h18v13l-5 5h-4l-4 4v-4H4V2Zm2 2v14h4v2l2-2h4l4-4V4H6Zm4 3h2v6h-2Zm5 0h2v6h-2Z');path.setAttribute('fill-rule','evenodd');path.setAttribute('fill','currentColor');
  svg.append(path);return svg;
 }
 function draw(){
  const d=last,s=d.summary;
  const sel=$('live-past-channel'),keep=channel;
  sel.replaceChildren(el('option','配信者：すべて'));sel.firstChild.value='';
  for(const c of d.channels){const o=el('option',c.name+'（'+c.streams+'回・'+dur(c.seconds)+'）');o.value=c.login;sel.append(o);}
  sel.value=keep;if(sel.value!==keep){channel='';sel.value='';}
  const who=channel?(d.channels.find(c=>c.login===channel)?.name||channel)+'　':'';
  const sum=$('live-past-summary');sum.replaceChildren();
  const fact=(k,v)=>{const p=el('span','','ptl-past-fact');p.append(el('small',k),el('strong',v));sum.append(p);};
  fact(who+'配信回数',s.streams+'回');if(!channel)fact('配信者',s.channels+'人');
  if(ok(d.observed_at))fact('履歴の最終確認',day(d.observed_at)+' '+hm(d.observed_at));
  $('live-past-all').hidden=!channel;
  const body=$('live-past-rows');body.replaceChildren();
  for(const r of d.items){
   const tr=el('tr');
   const name=el('td','','ptl-past-name'),b=el('a',r.name);b.href='https://www.twitch.tv/'+r.login;b.target='_blank';b.rel='noopener noreferrer';b.title=r.name+' のチャンネルを開く';name.append(b);
   const title=el('td','','ptl-past-title'),icon=twitchIcon();
   const a=el('a','「'+(r.titles[r.titles.length-1]||'タイトル不明')+'」');a.href='https://www.twitch.tv/'+r.login+'/videos?filter=archives&sort=time';a.target='_blank';a.rel='noopener noreferrer';a.title='アーカイブ（過去の配信）を開く';
   title.append(icon,a);if(r.titles.length>1)title.append(el('small','ほか'+(r.titles.length-1)+'件のタイトル','ptl-past-more'));
   const when=el('td','','ptl-past-when');
   // This separate, ten-minute history response cannot certify a current stream.
   const until=r.last_seen,dn=t=>Math.floor((t+9*3600)/86400),gap=dn(until)-dn(r.start);
   const lastTxt=(gap===0?'':gap===1?'翌':day(until)+' ')+hm(until);
   when.textContent=day(r.start)+' '+hm(r.start)+' 〜 '+lastTxt;
   const len=el('td',dur(r.seconds),'ptl-past-len');
   if(r.end===null)len.append(el('small','（最終確認時点）'));
   tr.append(name,title,when,len);body.append(tr);
  }
  $('live-past-empty').hidden=d.items.length>0;
  pager(d);
 }
 function pager(d){
  const nav=$('live-past-pages');nav.replaceChildren();nav.hidden=d.pages<=1;
  const go=(label,p,cur,aria)=>{const b=el('button',label);b.type='button';b.disabled=cur||p<1||p>d.pages;if(aria)b.setAttribute('aria-label',aria);if(cur)b.setAttribute('aria-current','page');b.addEventListener('click',()=>load(p));nav.append(b);};
  go('«',1,d.page===1,'最初のページ');go('‹',d.page-1,d.page===1,'前のページ');
  const from=Math.max(1,Math.min(d.page-2,d.pages-4)),to=Math.min(d.pages,from+4);
  if(from>1)nav.append(el('span','…','ptl-past-gap'));
  for(let p=from;p<=to;p++)go(String(p),p,p===d.page,p+'ページ目');
  if(to<d.pages)nav.append(el('span','…','ptl-past-gap'));
  go('›',d.page+1,d.page===d.pages,'次のページ');go('»',d.pages,d.page===d.pages,'最後のページ');
  const jump=el('form','','ptl-past-jump'),inp=el('input');inp.type='number';inp.min='1';inp.max=String(d.pages);inp.value=String(d.page);inp.setAttribute('aria-label','移動するページ番号');
  const btn=el('button','移動');btn.type='submit';
  jump.append(inp,el('span','/ '+d.pages+'ページ'),btn);
  jump.addEventListener('submit',e=>{e.preventDefault();const n=Number(inp.value);if(Number.isInteger(n)&&n>=1&&n<=d.pages)load(n);});
  nav.append(jump);
 }
 $('live-past-channel').addEventListener('change',e=>{channel=e.target.value;load(1);});
 $('live-past-all').addEventListener('click',()=>{channel='';load(1);});
 box.hidden=false;load(1);
 timer=setInterval(()=>{if(!document.hidden)load(page);},REFRESH);
})();
