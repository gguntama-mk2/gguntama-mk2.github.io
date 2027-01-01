'use strict';
// 配信履歴（過去30日）。サーバーが公開中の一覧から記録した開始・終了を表示するだけ。
(()=>{
 const $=id=>document.getElementById(id),box=$('live-past');if(!box)return;
 const V1='https://api.project-t-god.com/api/live/v1/history',API='https://api.project-t-god.com/api/live/v2/history',MAX=512*1024,REFRESH=600000;
 const W=['日','月','火','水','木','金','土'];
 let page=1,channel='',provider='all',busy=false,last=null,timer=null,epoch=0,active=null,pending=null,lastNote='';
 // A planned wait keeps the requested filter separate from the rendered
 // history. Only a successful response may change the selected tab or rows.
 let waitingScope=null,twitchRetryAt=0,deferred=null;
 let drawnChannels=null,drawnRows=null,drawnPager=null,drawnSummary=null;
 const cache=new Map(),views=new Map(),CACHE_MAX=16;
 // Separate local recovery from the ten-minute fresh-view cache. These are
 // already-public history pages only, not current LIVE or server evidence.
 const STORE_KEY='pt-live-history-restore/1',STORE_TTL=24*3600000,STORE_MAX=8,STORE_CHARS=512*1024;
 const scopeKey=q=>JSON.stringify([q.provider,q.channel,q.page]);
 const current=()=>({provider,channel,page});
 const expected=q=>q.provider==='all'?['twitch','youtube']:q.provider==='chzzk'?[]:[q.provider];
 const missing=(q,d)=>expected(q).filter(p=>d.available?.[p]!==true);
 const complete=(q,d)=>missing(q,d).length===0;
 const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined&&txt!==null)e.textContent=txt;if(cls)e.className=cls;return e;};
 const ok=v=>Number.isSafeInteger(v)&&v>=0;
 const jst=t=>{const d=new Date((t+9*3600)*1000);return {m:d.getUTCMonth()+1,d:d.getUTCDate(),w:W[d.getUTCDay()],h:String(d.getUTCHours()).padStart(2,'0'),i:String(d.getUTCMinutes()).padStart(2,'0')};};
 const day=t=>{const j=jst(t);return j.m+'/'+j.d+'（'+j.w+'）';};
 const hm=t=>{const j=jst(t);return j.h+':'+j.i;};
 const dur=s=>{const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+'時間'+(m?m+'分':''):m+'分';};
 const label=p=>({youtube:'YouTube',twitch:'Twitch',chzzk:'CHZZK'})[p]||'';
 const rowId=r=>r.provider==='youtube'?/^UC[A-Za-z0-9_-]{22}$/.test(r.login):r.provider==='twitch'&&/^[a-z0-9_]{1,25}$/.test(r.login);
 const valid=d=>d&&d.schema==='pt-live-history/2'&&ok(d.page)&&ok(d.pages)&&d.page>=1&&d.page<=d.pages&&Array.isArray(d.items)&&d.items.length<=100&&Array.isArray(d.channels)&&d.channels.length<=1000&&d.summary&&ok(d.summary.streams)&&ok(d.summary.seconds)&&ok(d.summary.channels)&&d.items.every(r=>r&&typeof r.login==='string'&&rowId(r)&&typeof r.name==='string'&&r.name.length<=150&&ok(r.start)&&ok(r.last_seen)&&(r.end===null||ok(r.end))&&ok(r.seconds)&&Array.isArray(r.titles)&&r.titles.every(t=>typeof t==='string'&&t.length<=200)&&(r.provider!=='youtube'||/^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(r.archive)))&&d.channels.every(c=>c&&typeof c.login==='string'&&/^(?:twitch:[a-z0-9_]{1,25}|youtube:UC[A-Za-z0-9_-]{22})$/.test(c.login)&&typeof c.name==='string'&&ok(c.streams)&&ok(c.seconds));
 function legacy(d){
  if(!d||d.schema!=='pt-live-history/1'||!Array.isArray(d.items)||!Array.isArray(d.channels))throw Error('legacy');
  return {...d,schema:'pt-live-history/2',items:d.items.map(r=>({...r,provider:'twitch'})),channels:d.channels.map(r=>({...r,provider:'twitch',login:'twitch:'+r.login})),available:{twitch:true,youtube:false,chzzk:false}};
 }
 async function read(r,allowWait=false){
  // Only the Twitch v1 endpoint has a signed, bodyless planned-wait protocol.
  if(allowWait&&r.status===204&&r.headers.get('x-pt-live-state')==='waiting'){
   const raw=r.headers.get('retry-after')||'',delay=Number(raw);
   if(/^\d{2,3}$/.test(raw)&&delay>=60&&delay<=180){
    if(r.body!==null){
     const rd=r.body.getReader();
     try{const part=await rd.read();if(!part.done||part.value!==undefined)throw Error('nonempty wait');}
     finally{try{await rd.cancel();}catch(_){}rd.releaseLock();}
    }
    throw Object.assign(Error('planned wait'),{plannedWait:true,delay});
   }
  }
  if(r.status!==200||!/^application\/json/i.test(r.headers.get('content-type')||'')||!r.body)throw Object.assign(Error('response'),{refused:r.status===503,status:r.status});
  const rd=r.body.getReader(),dec=new TextDecoder('utf-8',{fatal:true});let n=0,s='';
  try{for(;;){const {done,value}=await rd.read();if(done)break;n+=value.byteLength;if(n>MAX)throw Error('size');s+=dec.decode(value,{stream:true});}return JSON.parse(s+dec.decode());}
  finally{try{await rd.cancel();}catch(_){}rd.releaseLock();}
 }
 function remember(q,d,note){
  const key=scopeKey(q);cache.delete(key);cache.set(key,{d,note,at:performance.now()});
  while(cache.size>CACHE_MAX)cache.delete(cache.keys().next().value);
 }
 function saved(q){
  const key=scopeKey(q),v=cache.get(key);if(!v)return null;
  if(performance.now()-v.at>=REFRESH){cache.delete(key);return null;}
  cache.delete(key);cache.set(key,v);return v;
 }
 // Persist only complete, exact Twitch-containing scopes. Do not merge
 // differently paginated services or synthesize missing observations.
 const scopeValid=q=>q&&(q.provider==='all'||q.provider==='twitch')&&typeof q.channel==='string'&&
   (!q.channel||/^twitch:[a-z0-9_]{1,25}$/.test(q.channel))&&ok(q.page)&&q.page>=1&&q.page<=1000;
 const recoverable=(q,d)=>scopeValid(q)&&valid(d)&&complete(q,d)&&d.available?.twitch===true&&d.page===q.page&&
   d.items.length>0&&d.summary.streams>=d.items.length&&
   d.items.every(r=>d.available?.[r.provider]===true&&(q.provider==='all'||r.provider===q.provider)&&
     (!q.channel||r.provider+':'+r.login===q.channel)&&r.start<=r.last_seen&&(r.end===null||r.start<=r.end&&r.end<=r.last_seen))&&
   d.channels.every(c=>d.available?.[c.provider]===true&&c.login.startsWith(c.provider+':')&&(q.provider==='all'||c.provider===q.provider));
 function stored(){
  try{
   const raw=localStorage.getItem(STORE_KEY);if(!raw||raw.length>STORE_CHARS)return [];
   const values=JSON.parse(raw),now=Date.now();if(!Array.isArray(values)||values.length>STORE_MAX)return [];
   return values.filter(v=>v&&ok(v.at)&&v.at<=now&&now-v.at<STORE_TTL&&recoverable(v.q,v.d));
  }catch(_){return [];}
 }
 function storeValues(values){
  try{
   let a=values.slice(0,STORE_MAX),raw=JSON.stringify(a);
   while(a.length&&raw.length>STORE_CHARS){a.pop();raw=JSON.stringify(a);}
   if(a.length)localStorage.setItem(STORE_KEY,raw);else localStorage.removeItem(STORE_KEY);
  }catch(_){} // storage disabled or full must never break normal history
 }
 function persist(q,d){
  if(!scopeValid(q)||!complete(q,d)||d.available?.twitch!==true)return;
  const actual={...q,page:d.page},sameScope=v=>v.q.provider===q.provider&&v.q.channel===q.channel;
  let next=stored().filter(v=>!sameScope(v)||v.q.page!==q.page&&v.q.page!==d.page&&v.q.page<=d.pages);
  // A complete, authoritative zero is not an outage. Invalidate known old
  // Twitch-containing views for that scope, including a mixed all-service cache.
  if(d.summary.streams===0&&d.items.length===0){
   const obsolete=v=>q.channel?v.q.channel===q.channel:
    q.provider==='all'||v.q.provider==='twitch'||v.d.items.some(r=>r.provider==='twitch')||v.d.channels.some(c=>c.provider==='twitch');
   next=next.filter(v=>!obsolete(v));
   for(const [key,v] of cache){
    const [provider,channel,page]=JSON.parse(key);
    if(obsolete({q:{provider,channel,page},d:v.d}))cache.delete(key);
   }
  }
  if(recoverable(actual,d)){
   // Store only fields the public history renderer already uses.
   const safe={schema:d.schema,page:d.page,pages:d.pages,observed_at:ok(d.observed_at)?d.observed_at:null,
    available:{twitch:d.available.twitch===true,youtube:d.available.youtube===true,chzzk:false},
    summary:{streams:d.summary.streams,seconds:d.summary.seconds,channels:d.summary.channels},
    channels:d.channels.map(c=>({provider:c.provider,login:c.login,name:c.name,streams:c.streams,seconds:c.seconds})),
    items:d.items.map(r=>({provider:r.provider,login:r.login,name:r.name,start:r.start,last_seen:r.last_seen,end:r.end,
     seconds:r.seconds,titles:r.titles,archive:r.provider==='youtube'?r.archive:undefined}))};
   next.unshift({q:actual,d:safe,at:Date.now()});
  }
  // A verified empty view or clamped page invalidates the previous scope,
  // rather than letting earlier rows reappear following a subsequent error.
  storeValues(next);
 }
 function forget(q){
  if(!scopeValid(q))return;
  const key=scopeKey(q);cache.delete(key);storeValues(stored().filter(v=>scopeKey(v.q)!==key));
 }
 function restore(q,reason,allowTwitchOnly=false){
  if(!scopeValid(q))return false;
  const values=stored(),key=scopeKey(q);
  let entry=values.find(v=>scopeKey(v.q)===key),partial='';
  // If every history request failed, an exact Twitch first page can still be
  // shown in the unfiltered all tab. Never merge pages or imply all-service totals.
  if(!entry&&allowTwitchOnly&&q.provider==='all'&&!q.channel&&q.page===1){
   entry=values.find(v=>scopeKey(v.q)===scopeKey({provider:'twitch',channel:'',page:1}));
   if(entry)partial='Twitchのみの';
  }
  if(!entry)return false;
  const at=Math.floor(entry.at/1000),note=reason+' '+partial+'保存済み履歴（'+day(at)+' '+hm(at)+'取得時点の過去30日）を表示しています。現在の配信状況とは別です。';
  commit(q,entry.d,note);return true; // No fresh-cache promotion or recent-history event.
 }
 // Reuse the existing history refresh. If it falls inside Retry-After,
 // postpone that same tick instead of adding an independent polling loop.
 function refreshDue(){
  if(document.hidden||busy)return;
  const left=twitchRetryAt-performance.now();
  if(waitingScope&&left>0){
   if(deferred===null)deferred=setTimeout(()=>{deferred=null;refreshDue();},Math.ceil(left));
   return;
  }
  load(page,false,waitingScope,true);
 }
 function stopPending(){
  if(deferred!==null){clearTimeout(deferred);deferred=null;}
  waitingScope=null;
  ++epoch;if(active)active.abort();active=null;pending=null;busy=false;box.removeAttribute('aria-busy');
 }
 function commit(q,d,note){
  provider=q.provider;channel=q.channel;page=d.page;last=d;lastNote=note;
  views.set(provider,{channel,page});
  for(const x of box.querySelectorAll('[data-history-provider]'))x.setAttribute('aria-pressed',String(x.dataset.historyProvider===provider));
  $('live-past-status').textContent=note;draw();
 }
 async function load(p,replace=false,scope=null,force=false){
  const q=scope||{provider,channel,page:p};const key=scopeKey(q);
  if(busy&&!replace)return;if(pending&&scopeKey(pending)===key&&!force)return;
  if(waitingScope&&key===scopeKey(waitingScope)&&performance.now()<twitchRetryAt)return;
  if(last&&key===scopeKey(current())&&!force){
   if(busy||waitingScope){stopPending();$('live-past-status').textContent=lastNote;}
   return;
  }
  const prior=saved(q);
  if(prior&&!force){stopPending();commit(q,prior.d,prior.note);return;}
  stopPending();const id=epoch;pending=q;busy=true;box.setAttribute('aria-busy','true');
  $('live-past-status').textContent=last?'履歴を確認中…（現在の表示を保持）':'読み込み中…';
  const c=new AbortController();active=c;const t=setTimeout(()=>c.abort(),10000);
  const request=async url=>{
   const twitch=url.startsWith(V1+'?');
   if(twitch&&performance.now()<twitchRetryAt)throw Object.assign(Error('planned wait'),{plannedWait:true});
   return read(await fetch(url,{method:'GET',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:c.signal}),twitch);
  };
  try{
   let d,note='';
   if(q.provider==='chzzk'){
    d={schema:'pt-live-history/2',page:1,pages:1,items:[],channels:[],summary:{streams:0,seconds:0,channels:0},available:{chzzk:false}};
    note='CHZZKの配信履歴はまだ取得されていません。';
   }else if(q.provider==='twitch'){
    d=legacy(await request(V1+'?page='+q.page+(q.channel?'&channel='+encodeURIComponent(q.channel.replace(/^twitch:/,'')):'')));
   }else{
    const query='?page='+q.page+'&provider='+q.provider+(q.channel?'&channel='+encodeURIComponent(q.channel):'');
    try{
     try{d=await request(API+query);}
     catch(e){
      // Refused because another read was in progress: one more try before the Twitch-only fallback.
      if(!e.refused||c.signal.aborted)throw e;
      await new Promise(done=>setTimeout(done,2000+Math.floor(Math.random()*1000)));
      if(c.signal.aborted)throw e;
      d=await request(API+query);
     }
    }
    catch(e){if(q.provider!=='all'||c.signal.aborted||q.channel.startsWith('youtube:')||e.status===401||e.status===403)throw e;d=legacy(await request(V1+'?page='+q.page+(q.channel?'&channel='+encodeURIComponent(q.channel.replace(/^twitch:/,'')):'')));note='現在はTwitchの履歴のみ確認できています。';}
   }
   if(id!==epoch)return;
   if(!valid(d)||d.items.some(r=>d.available?.[r.provider]!==true)||d.channels.some(r=>d.available?.[r.provider]!==true))throw Error('data');
   const absent=missing(q,d);
   // V1 fallback (or an explicitly Twitch-only V2 result) is itself a
   // complete Twitch history page, not a complete all-service page.
   if(q.provider==='all'&&d.available?.twitch===true&&d.available?.youtube===false&&d.available?.chzzk!==true&&
      (!q.channel||q.channel.startsWith('twitch:'))&&d.items.every(r=>r.provider==='twitch')&&d.channels.every(c=>c.provider==='twitch')){
    persist({...q,provider:'twitch'},d);
   }
   if(absent.length){
    const unavailable=absent.map(label).join('・')+'の履歴を確認できません。';
    const oldNote=unavailable+'直前の確認済み履歴を表示しています。';
    const twitchZero=d.available?.twitch===true&&d.summary.streams===0&&d.items.length===0;
    if(!twitchZero&&last&&key===scopeKey(current())&&expected(q).some(p=>last.available?.[p]===true&&d.available?.[p]!==true)){
     lastNote=oldNote+(complete(q,last)?'':'（一部のサービスのみ）');
     $('live-past-status').textContent=lastNote;return;
    }
    if(!twitchZero&&prior&&complete(q,prior.d)){commit(q,prior.d,oldNote);return;}
    if(d.available?.twitch!==true&&restore(q,unavailable))return;
    // Never replace a specific provider/channel or page with a guessed zero
    // or a differently paginated partial result. Keep the current view.
    if(q.provider!=='all'||absent.length===expected(q).length||
       (q.channel&&absent.includes(q.channel.split(':')[0]))||q.page!==1){
     $('live-past-status').textContent=unavailable+(last?'現在の表示を保持しています。':'自動更新までお待ちください。');return;
    }
    note=unavailable+'確認できた'+expected(q).filter(p=>!absent.includes(p)).map(label).join('・')+'のみ表示しています。';
   }
   // Only fresh, validated, unfiltered first-page public history; no additional request.
   if(q.page===1&&!q.channel&&q.provider!=='chzzk'){
    const scopes=q.provider==='all'?['twitch','youtube']:[q.provider];
    for(const service of scopes){
     // Unavailable provider is not an authoritative zero. Keep its previously
     // verified public history only; preview has its own 24h expiry and never LIVE.
     if(d.available?.[service]!==true)continue;
     const rows=d.items.filter(r=>r.provider===service).map(r=>({name:r.name,login:r.login,provider:r.provider,last_seen:r.last_seen,title:r.titles.at(-1)||'タイトル不明'}));
     document.dispatchEvent(new CustomEvent('pt-live-recent-history',{detail:{service,rows}}));
    }
   }
   // Cache only complete views. Incomplete counts must never become the
   // basis for a later filter/page switch.
   if(complete(q,d)){
    remember(q,d,note);if(d.page!==q.page)remember({...q,page:d.page},d,note);
    persist(q,d);
   }
   commit(q,d,note);
  }catch(error){
   if(id===epoch){
    if(error.plannedWait===true&&!c.signal.aborted){
     if(error.delay!==undefined)twitchRetryAt=performance.now()+error.delay*1000;
     waitingScope={...q};
     if(restore(q,'Twitchの次回確認待ちです。',true))return;
     $('live-past-status').textContent=last?'Twitchの次回確認待ちです。直前の確認済み履歴を表示しています。':'Twitchの次回確認待ちです。自動更新までお待ちください。';
     return;
    }
    if(error.status===401||error.status===403)forget(q);
    else if(restore(q,'履歴の確認ができませんでした。',true))return;
    $('live-past-status').textContent=last?'履歴の切替・更新ができませんでした。直前の表示を保持しています。':'配信履歴を読み込めませんでした。時間をおいて自動で再確認します。';
   }
  }finally{clearTimeout(t);if(id===epoch){busy=false;active=null;pending=null;box.removeAttribute('aria-busy');}}
 }
 // 上の「サービスで絞り込む」と同じ図柄。履歴の行はどのサービスも文字を使わず、同じ大きさのアイコンだけにする。
 const ICONS={
  youtube:'M21.58 6.19a2.75 2.75 0 0 0-1.94-1.95C17.93 3.78 12 3.78 12 3.78s-5.93 0-7.64.46a2.75 2.75 0 0 0-1.94 1.95A28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 5.81 2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95A28.7 28.7 0 0 0 22 12a28.7 28.7 0 0 0-.42-5.81ZM10 15.5v-7l6 3.5Z',
  twitch:'M4 2h18v13l-5 5h-4l-4 4v-4H4V2Zm2 2v14h4v2l2-2h4l4-4V4H6Zm4 3h2v6h-2Zm5 0h2v6h-2Z',
  chzzk:'M13.5 1 3 13h8l-1 10L21 10h-8l.5-9Z'
 };
 function serviceIcon(p){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','ptl-past-icon');svg.setAttribute('role','img');svg.setAttribute('aria-label',label(p));svg.dataset.provider=p;
  path.setAttribute('d',ICONS[p]);path.setAttribute('fill-rule','evenodd');path.setAttribute('fill','currentColor');
  svg.append(path);return svg;
 }
 function draw(){
  const d=last,s=d.summary,scope=scopeKey(current());
  const sel=$('live-past-channel'),keep=channel;
  const channelsKey=JSON.stringify([scope,d.channels]);
  if(channelsKey!==drawnChannels){
   sel.replaceChildren(el('option','配信者：すべて'));sel.firstChild.value='';
   for(const c of d.channels){const o=el('option',(provider==='all'?label(c.provider)+'：':'')+c.name+'（'+c.streams+'回・'+dur(c.seconds)+'）');o.value=c.login;sel.append(o);}
   sel.value=keep;if(sel.value!==keep){const o=el('option','選択した配信者（履歴なし）');o.value=keep;sel.append(o);sel.value=keep;}
   drawnChannels=channelsKey;
  }
  const who=channel?(d.channels.find(c=>c.login===channel)?.name||channel)+'　':'';
  const partial=!complete(current(),d),summaryKey=JSON.stringify([scope,who,partial,s.streams,s.channels,ok(d.observed_at)?d.observed_at:null]);
  if(summaryKey!==drawnSummary){
   const sum=$('live-past-summary');sum.replaceChildren();
   const fact=(k,v)=>{const p=el('span','','ptl-past-fact');p.append(el('small',k),el('strong',v));sum.append(p);};
   fact(who+(partial?'確認済み分の':'')+'配信回数',s.streams+'回');fact(partial?'確認済み分の配信者':'配信者',s.channels+'人');
   fact('履歴の最終確認',ok(d.observed_at)?day(d.observed_at)+' '+hm(d.observed_at):'—');
   drawnSummary=summaryKey;
  }
  $('live-past-all').hidden=!channel;
  const rowsKey=JSON.stringify([scope,d.items]);
  if(rowsKey!==drawnRows){
   const body=$('live-past-rows');body.replaceChildren();
   // Day headings (JST) by the last confirmed time, which is how the server orders the list.
   const today=Math.floor((Date.now()/1000+9*3600)/86400);let shownDay=null;
   // All services in one time order. The server lists rows whose end is not fixed first,
   // which left an older YouTube row apart at the top.
   const items=[...d.items].sort((a,b)=>(b.end??b.last_seen)-(a.end??a.last_seen)||b.start-a.start);
   for(const r of items){
    const at=r.end??r.last_seen,n=Math.floor((at+9*3600)/86400);
    if(n!==shownDay){
     shownDay=n;const row=el('tr',null,'ptl-past-day'),cell=el('th',(n===today?'今日　':n===today-1?'昨日　':'')+day(at));
     cell.colSpan=4;cell.scope='rowgroup';row.append(cell);body.append(row);
    }
    const tr=el('tr');
    const name=el('td','','ptl-past-name'),b=el('a',r.name);b.href=r.provider==='youtube'?'https://www.youtube.com/channel/'+r.login:'https://www.twitch.tv/'+r.login;b.target='_blank';b.rel='noopener noreferrer';b.title=r.name+' のチャンネルを開く';name.append(b);
    const title=el('td','','ptl-past-title'),icon=serviceIcon(r.provider);
    const a=el('a','「'+(r.titles[r.titles.length-1]||'タイトル不明')+'」');a.href=r.provider==='youtube'?r.archive:'https://www.twitch.tv/'+r.login+'/videos?filter=archives&sort=time';a.target='_blank';a.rel='noopener noreferrer';a.title='アーカイブ（過去の配信）を開く';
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
   drawnRows=rowsKey;
  }
  $('live-past-empty').hidden=d.items.length>0||Boolean(lastNote);
  // Same scope and page count: retain focused controls and the page-entry draft.
  const pagerKey=JSON.stringify([scope,d.pages]);
  if(pagerKey!==drawnPager){pager(d);drawnPager=pagerKey;}
 }
 function pager(d){
  const nav=$('live-past-pages');nav.replaceChildren();nav.hidden=d.pages<=1;
  const go=(label,p,cur,aria)=>{const b=el('button',label);b.type='button';b.disabled=cur||p<1||p>d.pages;if(aria)b.setAttribute('aria-label',aria);if(cur)b.setAttribute('aria-current','page');b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();load(p,true);});nav.append(b);};
  go('«',1,d.page===1,'最初のページ');go('‹',d.page-1,d.page===1,'前のページ');
  const from=Math.max(1,Math.min(d.page-2,d.pages-4)),to=Math.min(d.pages,from+4);
  if(from>1)nav.append(el('span','…','ptl-past-gap'));
  for(let p=from;p<=to;p++)go(String(p),p,p===d.page,p+'ページ目');
  if(to<d.pages)nav.append(el('span','…','ptl-past-gap'));
  go('›',d.page+1,d.page===d.pages,'次のページ');go('»',d.pages,d.page===d.pages,'最後のページ');
  const jump=el('form','','ptl-past-jump'),inp=el('input');inp.type='number';inp.min='1';inp.max=String(d.pages);inp.value=String(d.page);inp.setAttribute('aria-label','移動するページ番号');
  const btn=el('button','移動');btn.type='submit';
  jump.append(inp,el('span','/ '+d.pages+'ページ'),btn);
  jump.addEventListener('submit',e=>{e.preventDefault();const n=Number(inp.value);if(Number.isInteger(n)&&n>=1&&n<=d.pages)load(n,true);});
  nav.append(jump);
 }
 $('live-past-channel').addEventListener('change',e=>{
  const selected=e.target.value;e.target.value=channel;load(1,true,{provider,channel:selected,page:1});
 });
 $('live-past-all').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();load(1,true,{provider,channel:'',page:1});});
 for(const b of box.querySelectorAll('[data-history-provider]'))b.addEventListener('click',e=>{
  e.preventDefault();e.stopPropagation();
  const p=b.dataset.historyProvider;if(!['all','youtube','twitch','chzzk'].includes(p))return;
  if(p===provider&&last){if(busy||waitingScope){stopPending();$('live-past-status').textContent=lastNote;}return;}
  const v=views.get(p)||{channel:'',page:1};load(v.page,true,{provider:p,channel:v.channel,page:v.page});
 });
 // Start after the LIVE list so the two do not ask the server at the same moment (also at each refresh).
 box.hidden=false;$('live-past-status').textContent='読み込み中…';
 setTimeout(()=>{
  if(!last&&!busy){if(waitingScope)refreshDue();else load(page);}
  timer=setInterval(refreshDue,REFRESH);
 },1500);
})();
