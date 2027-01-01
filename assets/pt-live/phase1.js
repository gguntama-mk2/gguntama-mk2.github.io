'use strict';
(()=>{
 const $=id=>document.getElementById(id),root=$('pt-live');if(!root)return;
 const enabled=root.dataset.liveEnabled==='true';
 const ENDPOINT='https://api.project-t-god.com/api/live/v1/streams';
 const MAX=1024*1024,TTL=600,COOLDOWN=60000,AUTO=300;
 // These are scheduling hints only. A hint can never extend the 600s lease.
 // The first planned handover is at expiry. Do not ask at 584s and
 // then wait out the 60s cooldown. A learned gap still takes precedence.
 const STEP=COOLDOWN/1000,INITIAL_GAP=TTL,SETTLE=4,WAIT_CAP=300;
 let expectedGap=INITIAL_GAP,confirmed=null,problem=false,plannedAge=AUTO;
 let retryAt=0,waitStarted=null,failures=0;
 const monotonic=()=>performance.now();
 const search=$('live-search'),refresh=$('live-refresh'),list=$('live-streams');
 const tabs=Array.from(root.querySelectorAll('[data-live-provider]'));
 const labels={'':'全配信一覧',youtube:'YouTube',twitch:'Twitch',chzzk:'CHZZK'};
 const listTitles={'':'全配信一覧',youtube:'YouTube配信一覧',twitch:'Twitch配信一覧',chzzk:'CHZZK配信一覧'};
 let provider='',snapshot=null,loading=false,lastAttempt=-Infinity,composing=false;
 let imageGeneration=null;const images=new Map(),cards=new Map(),cardParts=new WeakMap();
 const activeProvider=()=>provider===''||provider==='twitch';
 const yt=window.PTYoutubeLive02?.create({enabled:enabled&&root.dataset.youtubeLiveEnabled==='true',onChange:()=>render()});
 const ytActive=()=>!!yt?.enabled&&(provider===''||provider==='youtube');
 let ytImageGeneration=-1;
 const recentHistory=new Map();let recentKey='',recentExpiry=Infinity;
 // Memory-only prior verified observation; never a current LIVE card.
 let lastTwitchObservation=null;
 // Prior observations are display-only, never members of the live snapshot.
 // Use the ordinary list layout, with distinctly labelled, image-free cards.
 const priorCards=new Map();
 function clearPrior(){for(const node of priorCards.values())node.remove();priorCards.clear();}
 function renderPrior(missing,q,lang,order){
  const saved=lastTwitchObservation,t=age();
  // Bridge the local handover as well as a verified 204 wait. A failure,
  // clock discontinuity, confirmed replacement or expiry ends this display.
  // This does not renew the lease, alter retries, or assert a LIVE status.
  const allowed=enabled&&missing.includes('twitch')&&displayWait()
   &&saved&&confirmed&&saved.stamp===confirmed.stamp&&t>=TTL&&t<TTL+WAIT_CAP;
  const rows=allowed?saved.rows.filter(r=>{
   const l=r.language?.split('-')[0]||'';
   return !prefs.hide.has('twitch:'+r.login)
    &&(!q||(r.name+' '+r.title).normalize('NFKC').toLocaleLowerCase().includes(q))
    &&(!lang||(lang==='unknown'?!l:lang==='other'?!!l&&!['ja','en','ko','zh'].includes(l):l===lang));
  }):[];
  if(order==='name')rows.sort((a,b)=>a.name.localeCompare(b.name,'ja'));
  rows.sort((a,b)=>Number(prefs.fav.has('twitch:'+b.login))-Number(prefs.fav.has('twitch:'+a.login)));
  const keyed=rows.map(r=>[JSON.stringify([saved.stamp,r.login]),r]),desired=new Set(keyed.map(x=>x[0]));
  for(const [key,node] of priorCards)if(!desired.has(key)){node.remove();priorCards.delete(key);}
  for(let i=0;i<keyed.length;i++){
   const [key,r]=keyed[i];let item=priorCards.get(key);
   const k='twitch:'+r.login, favOn=prefs.fav.has(k);
   if(!item){
    item=text('article','','ptl-stream ptl-prior-card');
    item.dataset.observation='previous';
    const frame=text('a','','ptl-thumbnail'),main=text('div','','ptl-stream-main'),head=text('div','','ptl-row-head'),foot=text('div','','ptl-row-foot'),view=text('div','','ptl-viewers');
    const url='https://www.twitch.tv/'+r.login;
    frame.href=url;frame.target='_blank';frame.rel='noopener noreferrer';frame.setAttribute('aria-label',r.name+' のTwitchチャンネルを開く');
    frame.append(text('span','前回確認','ptl-thumbnail-fallback'));
    const a=text('a',r.name,'ptl-row-name');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.title=r.name+'\n'+r.title;a.dir='auto';
    const fav=button('','ptl-fav',()=>setPref('fav',k,r.name,!prefs.fav.has(k)));
    head.append(fav,serviceIcon('twitch'),a);
    const title=text('p',r.title);title.dir='auto';title.title=r.title;
    foot.append(text('small','最終確認 '+clockLabel(saved.stamp).replace('（日本時間）','')));
    const hide=button('非表示','ptl-row-hide',()=>setPref('hide',k,r.name,true));hide.setAttribute('aria-label',r.name+' を自分の画面で非表示にする');
    main.append(head,title,foot);
    view.append(text('strong','確認待ち','ptl-prior-badge'),text('span','現在未確認','ptl-row-elapsed'),hide);
    item.append(frame,main,view);priorCards.set(key,item);
   }
   const fav=item.querySelector('.ptl-fav');
   syncFav(fav,{provider:'twitch',official_url:'https://www.twitch.tv/'+r.login,display_name:r.name});
   item.toggleAttribute('data-fav',favOn);
   const index=cards.size+i;
   if(list.children[index]!==item)list.insertBefore(item,list.children[index]||null);
  }
  return rows.length;
 }
 function renderRecent(missing,q,lang,order){
  const box=$('live-recent-preview'),target=$('live-recent-rows');
  if(!box||!target)return renderPrior(missing,q,lang,order);
  const cutoff=now()-86400, selected=[];
  if(enabled&&!lang)for(const service of missing){
   const seen=new Set();
   const local=service==='twitch'&&waitStarted!==null&&waiting()&&confirmed&&age()<TTL+WAIT_CAP
    &&lastTwitchObservation?.stamp===confirmed.stamp?lastTwitchObservation.rows:[];
   const rows=[...local,...(recentHistory.get(service)||[])].filter(r=>r.last_seen>=cutoff&&r.last_seen<=now()+60).sort((a,b)=>b.last_seen-a.last_seen);
   for(const r of rows){
    if(seen.has(r.login)||q&&!(r.name+' '+r.title).normalize('NFKC').toLocaleLowerCase().includes(q))continue;
    seen.add(r.login);selected.push(r);if(seen.size>=4)break;
   }
  }
  selected.sort((a,b)=>b.last_seen-a.last_seen);
  recentExpiry=selected.length?Math.min(...selected.map(r=>r.last_seen+86401)):Infinity;
  const key=JSON.stringify(selected);
  if(key!==recentKey){recentKey=key;target.replaceChildren();
   for(const r of selected){
    const node=text('article','','ptl-recent-entry'),name=text('strong',r.name);
    name.title=r.name;const title=text('span',r.title);title.title=r.title;
    node.append(name,title,text('small',(r.provider==='youtube'?'YouTube':'Twitch')+' · '+clockLabel(r.last_seen)));
    target.append(node);
   }
  }
  box.hidden=selected.length===0;
  return 0;
 }
 document.addEventListener('pt-live-recent-history',e=>{
  const d=e.detail;if(!d||!['twitch','youtube'].includes(d.service)||!Array.isArray(d.rows))return;
  recentHistory.set(d.service,d.rows);render();
 });
 const now=()=>Math.floor(Date.now()/1000);
 const validTime=v=>Number.isSafeInteger(v)&&v>=0;
 // Record the complete response before any UI filter. Keep only the minimum
 // required to reconstruct an observation. No background work or storage.
 const historyPanel=$('live-history'),historyFind=$('live-history-search');
 const journal=[],historyLimit=120;
 let truncated=false,journalAllGames=false;
 const loginOf=r=>r.official_url.split('/').pop().toLowerCase();
 const identity=r=>JSON.stringify([loginOf(r),r.provider_stream_id,r.started_at,typeof r.player_profile_hash==='string']);
 function remember({stamp,rows,served,allGames}){
  if(allGames===true)journalAllGames=true;
  if(journal.length===historyLimit){journal.shift();truncated=true;}
  journal.push({observed_at:stamp,served_at:served,items:rows.map(r=>({
   login:loginOf(r),stream:r.provider_stream_id,started_at:r.started_at,
   profile_link:typeof r.player_profile_hash==='string'
  }))});
  refreshHistory();
 }
 function withdraw(stamp){
  if(journal.at(-1)?.observed_at===stamp)journal.pop();
  refreshHistory();
 }
 function intervals(){
  // A new stream or a return after a real absence starts another interval.
  // Neither one proves when, or why, the previous stream ended.
  const active=new Map(),all=[];
  for(const {observed_at:at,items} of journal){
   const current=new Map(items.map(r=>[r.login,r.stream]));
   for(const [login,entry] of active){
    if(current.get(login)!==entry.stream){
     entry.missing=at;entry.changed=current.has(login);active.delete(login);
    }
   }
   for(const r of items){
    const prior=active.get(r.login);
    if(prior){prior.last=at;continue;}
    const entry={...r,first:at,last:at,missing:null};
    all.push(entry);active.set(r.login,entry);
   }
  }
  return all.sort((a,b)=>b.last-a.last||a.login.localeCompare(b.login));
 }
 function refreshHistory(){
  if(!historyPanel||!enabled)return;
  historyPanel.hidden=false;
  $('live-history-count').textContent='観測 '+journal.length+'回';
  $('live-history-save').disabled=!journal.length;
  if(!historyPanel.open)return;
  const filter=historyFind.value.trim().toLowerCase();
  const shown=intervals().filter(r=>r.login.includes(filter));
  const target=$('live-history-rows');target.replaceChildren();
  const info=shown.length?shown.length+'件の掲載期間':filter?'一致する履歴はありません':'掲載の記録はまだありません';
  $('live-history-note').textContent=info+(shown.length>60?'（最新60件を表示）':'')+(truncated?'　直近120回の範囲で集計':'');
  const time=t=>t===null?'不明':clockLabel(t).replace('（日本時間）','');
  for(const item of shown.slice(0,60)){
   const li=text('li','','ptl-interval'),head=text('div','','ptl-history-heading');
   const state=item.missing===null?'最終確認時に掲載':item.changed?'別の配信に変更':'非掲載・配信終了は未確認';
   head.append(text('strong',item.login),text('span',state));li.append(head);
   const dl=text('dl','');
   const slot=(label,t)=>{const pair=text('div','');pair.append(text('dt',label),text('dd',time(t)));dl.append(pair);};
   slot('配信開始',item.started_at);slot('掲載を初確認',item.first);
   slot('掲載を最終確認',item.last);
   if(item.missing!==null)slot(item.changed?'新しい配信を確認':'非掲載を確認',item.missing);
   li.append(dl);target.append(li);
  }
 }
 if(historyPanel&&enabled){
  historyPanel.addEventListener('toggle',refreshHistory);
  historyFind.addEventListener('input',refreshHistory);
  $('live-history-save').addEventListener('click',()=>{
   if(!journal.length)return;
   const output={schema:'pt-live-journal/5',scope:journalAllGames?'twitch_registered_public_all_games':'twitch_tekken8_public',truncated,observations:journal};
   const blob=new Blob([JSON.stringify(output,null,2)],{type:'application/json'});
   const a=document.createElement('a'),u=URL.createObjectURL(blob);
   a.href=u;a.download='PT_LIVE_'+journal.at(-1).observed_at+'.json';
   try{a.click();}finally{setTimeout(()=>URL.revokeObjectURL(u),1000);}
  });
  refreshHistory();
 }

 // Only use the device date to catch a grossly implausible response. The TLS response carries both times in the same epoch.
 function parse(d){
  if(!d||d.schema!=='pt-live-display/1'||d.published!==true||!Array.isArray(d.providers)||d.providers.length!==2||!Array.isArray(d.items)||d.items.length>1000||!validTime(d.checked_at)||Math.abs(now()-d.checked_at)>TTL)throw Error('snapshot');
  if(d.providers.map(p=>p?.provider).sort().join(',')!=='chzzk,twitch')throw Error('providers');
  const provider=d.providers.filter(p=>p&&p.provider==='twitch');
  if(provider.length!==1||provider[0].status!=='COMPLETE'||!validTime(provider[0].checked_at))throw Error('provider');
  const stamp=provider[0].checked_at;
  if(stamp>d.checked_at||d.checked_at-stamp>=TTL)throw Error('stale');
  const seen=new Set(),channels=new Set(),rows=d.items.map(r=>{
   if(!r||r.provider!=='twitch'||r.status!=='LIVE'||r.checked_at!==stamp||typeof r.provider_stream_id!=='string'||!/^\d{1,30}$/.test(r.provider_stream_id)||seen.has(r.provider_stream_id)||typeof r.display_name!=='string'||!r.display_name.trim()||r.display_name.length>150||typeof r.title!=='string'||!r.title.trim()||r.title.length>500||typeof r.official_url!=='string'||!/^https:\/\/www\.twitch\.tv\/[a-zA-Z0-9_]{1,25}$/.test(r.official_url)||!(r.viewer_count===null||(Number.isSafeInteger(r.viewer_count)&&r.viewer_count>=0))||!(r.started_at===null||(validTime(r.started_at)&&r.started_at<=stamp))||!(r.language===null||(typeof r.language==='string'&&/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/.test(r.language))))throw Error('row');
   const login=loginOf(r);
   if(channels.has(login))throw Error('duplicate channel');
   channels.add(login);seen.add(r.provider_stream_id);return r;
  });
  return {stamp,rows,served:d.checked_at,serverAge:d.checked_at-stamp,allGames:d.registered_all_games===true};
 }
 // Provider time identifies the observation. HTTP time never renews its lease.
 function age(){
  if(!confirmed)return Infinity;
  return Math.floor((monotonic()-confirmed.origin)/1000);
 }
 function fresh(){return snapshot!==null&&age()<TTL;}
 function plan(t){
  if(t<AUTO)return AUTO;
  // Plan around the observed handover. Expiry is handled by tick(), even
  // when the tab is not due for a read. One check at the lease boundary
  // gets a bounded wait instruction in the slower part of the day.
  const target=Math.min(TTL,Math.max(TTL-16,expectedGap+SETTLE));
  if(t>=target)return t+STEP;
  if(t+2*STEP>target)return Math.max(target,t+STEP);
  return Math.min(t+2*STEP,target-STEP);
 }
 function waiting(){
  if(problem)return false;
  if(waitStarted!==null)return monotonic()-waitStarted<WAIT_CAP*1000;
  return confirmed!==null&&age()>=TTL&&age()<TTL+STEP;
 }
 // Display-only. Never authorize an old card or a request from this state.
 const hint=$('live-recheck'),notice=$('live-status');
 if(hint){hint.className='ptl-note';notice.after(hint);}
 function checking(){
  return !problem&&loading&&waitStarted===null&&confirmed&&age()>=TTL&&age()<TTL+WAIT_CAP;
 }
 function displayWait(){return waiting()||checking();}
 function showRecheck(){
  if(!hint)return;
  let next='';
  if(enabled&&activeProvider()&&displayWait()){
   // lastAttempt is reset at dispatch. Do not display a new timer in flight.
   const due=Math.max(lastAttempt+COOLDOWN,retryAt,
    waitStarted===null&&confirmed?confirmed.origin+plannedAge*1000:0);
   const left=Math.ceil((due-monotonic())/1000);
   next=loading||left<=0?'Twitch：一覧を確認中':'Twitch：次の確認まであと'+left+'秒';
  }
  if(hint.textContent!==next)hint.textContent=next;
  hint.hidden=!next;
  // Keep the stable status accessible. Do not announce a changing timer.
  const cls=next&&notice.textContent==='Twitch：次の確認待ち'?'ptl-note ptl-sr':'ptl-note';
  if(notice.className!==cls)notice.className=cls;
 }
 async function requireEmpty204(response){
  // A network 204 can expose an already-ended ReadableStream in Chromium.
  // A constructed Response(null, ...) instead exposes a null body.
  if(response.body===null)return;
  const reader=response.body.getReader();
  try{
   const part=await reader.read();
   if(!part.done||part.value!==undefined)throw Error('nonempty wait');
  }finally{
   try{await reader.cancel();}catch(_){}
   reader.releaseLock();
  }
 }
 function waitForResult(response){
  const raw=response.headers.get('retry-after');
  if(response.status!==204||
     response.headers.get('x-pt-live-state')!=='waiting'||!/^\d{2,3}$/.test(raw||''))throw Error('no signal');
  const delay=Number(raw),received=monotonic();
  if(delay<STEP||delay>180)throw Error('wait bound');
  // Neither an empty observation nor permission to resurrect a retired card.
  // The marker is never inserted in either history or matched with an end.
  if(waitStarted===null)waitStarted=received;
  if(received-waitStarted>=WAIT_CAP*1000)throw Error('late wait');
  // A 204 carries no generation. A mismatched wait must not become
  // eligible on a later render just because the local clock advanced.
  if(age()<TTL||age()>=TTL+WAIT_CAP)lastTwitchObservation=null;
  snapshot=null;
  if(confirmed){confirmed.retired=true;confirmed.members.length=0;}
  problem=false;retryAt=lastAttempt+delay*1000;
 }
 function accept(data){
  const {stamp,rows,serverAge,served}=data;
  // Charge the whole round trip to the lease. Compare server times only;
  // lastAttempt and received are on the same monotonic browser clock.
  const received=monotonic(),origin=lastAttempt-serverAge*1000;
  if(monotonic()-origin>=TTL*1000)throw Error('late');
  if(confirmed){
   const gap=stamp-confirmed.stamp;
   // No replay of a response captured before the last successful read.
   // One second of slack accounts for integer server timestamps.
   const minimum=Math.max(0,Math.floor((lastAttempt-confirmed.received)/1000)-1);
   if(served-confirmed.served<minimum)throw Error('replayed response');
   if(gap<0||(!gap&&(age()>=TTL||confirmed.retired)))throw Error('replayed');
   if(!gap){
    // The same observation cannot prove a disappearance. Drop conflicting
    // membership immediately and wait for a distinct valid generation.
    const ids=new Set(rows.map(identity));
    if(ids.size!==confirmed.members.length||confirmed.members.some(id=>!ids.has(id))){
     confirmed.retired=true;withdraw(stamp);throw Error('conflict');
    }
    confirmed.origin=Math.min(origin,confirmed.origin);
   }else if(gap>=AUTO&&gap<=TTL+WAIT_CAP){
    expectedGap=gap;
   }else expectedGap=INITIAL_GAP;
  }
  const next=!confirmed||stamp>confirmed.stamp;
  if(next)confirmed={stamp,origin,retired:false,members:rows.map(identity)};
  confirmed.served=served;confirmed.received=received;
  snapshot={stamp,rows};
  problem=false;retryAt=0;waitStarted=null;failures=0;
  // Cooldown starts at request dispatch. Do not count transfer time twice.
  plannedAge=plan(Math.max(0,age()-Math.floor((monotonic()-lastAttempt)/1000)));
  // A fully revalidated same-generation 200 can recover after a refusal.
  // It neither advances the observation stamp nor appends a journal entry.
  lastTwitchObservation={stamp,rows:rows.map(r=>({provider:'twitch',login:loginOf(r),name:r.display_name,title:r.title,language:r.language,last_seen:stamp}))};
  if(next)remember(data);
 }
 function clockLabel(stamp){
  const d=new Date((stamp+9*3600)*1000),pad=n=>String(n).padStart(2,'0');
  return pad(d.getUTCMonth()+1)+'/'+pad(d.getUTCDate())+' '+[d.getUTCHours(),d.getUTCMinutes(),d.getUTCSeconds()].map(pad).join(':')+'（日本時間）';
 }
 function updateControls(){
  refresh.disabled=!enabled||(!(activeProvider()&&!loading&&monotonic()-lastAttempt>=COOLDOWN&&monotonic()>=retryAt)&&!(ytActive()&&yt.canRefresh()));
 }
 function availability(twitchExpected,youtubeExpected,twitchAvailable,youtubeAvailable,twitchWaiting,youtubeBusy,youtubeConnecting){
  const partial=(twitchExpected&&!twitchAvailable)||(youtubeExpected&&!youtubeAvailable);
  const notices=[];
  if(twitchExpected&&!twitchAvailable)notices.push(twitchWaiting?'Twitch：次の確認待ち':!confirmed&&!problem?'Twitch：確認中':'Twitch：現在確認できません');
  if(youtubeExpected&&!youtubeAvailable)notices.push(youtubeConnecting?'YouTube：確認中':'YouTube：現在確認できません');
  else if(youtubeExpected&&youtubeBusy)notices.push('YouTube：前回確認済み・再確認中');
  return {partial,notice:notices.join(' / ')};
 }
 const noticeFor=notice=>provider==='chzzk'?'CHZZK：まだ取得されていません':notice;
 function showStatus(available,count,filtered,partial){
  const active=enabled&&(activeProvider()||ytActive()),box=$('live-empty');
  const pending=activeProvider()&&active&&!available&&displayWait();
  let state='inactive',title='現在表示できる配信情報はありません',detail=provider==='chzzk'?'CHZZKの配信情報はまだ取得していません。':'配信情報を取得できるようになると、ここに表示します。';
  if(available&&!count&&partial){
   state='partial';title='一部の配信状況を確認中';
   detail='確認済みの範囲では掲載対象がありません。未確認のサービスは終了と判断していません。';
  }else if(available){
   state=count?'listed':filtered?'filtered':'empty';
   title=count?'':filtered?'条件に合う配信はありません':'現在、掲載中の配信はありません';
   detail=filtered?'検索条件を変更するか、クリアしてください。':'配信が始まると、ここに自動で表示します。';
  }else if(pending){
   state='waiting';title='次の配信確認を待っています';
   detail='最新の情報が届くと、ここに自動で表示します。';
  }else if(active&&!confirmed&&loading&&!problem||!activeProvider()&&ytActive()&&yt.connecting?.()){
   state='loading';title='読み込み中';detail='しばらくお待ちください。';
  }else if(active){
   state='unavailable';title='配信情報を確認できません';
   detail='時間をおいて自動で再確認します。';
  }
  const label=[activeProvider()&&active&&confirmed?(yt?.enabled?'Twitch ':'')+'最終確認　'+clockLabel(confirmed.stamp):'',ytActive()&&yt.stamp()!==null?'YouTube 最終確認　'+clockLabel(yt.stamp())+(yt.busy?.()?'（再確認中）':''):''].filter(Boolean).join(' / ');
  showRecheck();
  const observed=label||'最終確認　—';
  if($('live-observed').textContent!==observed)$('live-observed').textContent=observed;
  box.hidden=count>0;
  if(box.dataset.state!==state){
   box.dataset.state=state;
   $('live-empty-title').textContent=title;
   $('live-empty-detail').textContent=detail;
  }
  updateControls();
 }
 function text(tag,value,cls){const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e;}
 function previewURL(r){
  if(r.provider==='youtube')return window.PTYoutubeLive02.thumbnail(r.thumbnail_url);
  const login=r.official_url.split('/').pop(),u=r.thumbnail_url;
  const expected='https://static-cdn.jtvnw.net/previews-ttv/live_user_'+login+'-320x180.jpg';
  return r.thumbnail_source==='twitch_preview'&&typeof u==='string'&&u.toLowerCase()===expected.toLowerCase()&&r.thumbnail_updated_at===r.checked_at?u+'?v='+r.checked_at:null;
 }
 function imageKey(r){return JSON.stringify([r.provider,r.provider_stream_id,r.official_url,r.display_name,previewURL(r)]);}
 function thumbnail(r){
  const key=imageKey(r);if(images.has(key))return images.get(key);
  const frame=text('a','','ptl-thumbnail'),fallback=text('span','画像なし','ptl-thumbnail-fallback');frame.href=r.official_url;frame.target='_blank';frame.rel='noopener noreferrer';frame.setAttribute('aria-label',r.display_name+' の配信ページを開く');frame.append(fallback);
  const u=previewURL(r);
  if(u!==null){
   const img=document.createElement('img');img.alt=r.display_name+' の配信プレビュー';img.width=320;img.height=180;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
   img.addEventListener('load',()=>{fallback.hidden=true;},{once:true});img.addEventListener('error',()=>{img.remove();fallback.hidden=false;},{once:true});
   img.src=u;frame.append(img);
  }
  images.set(key,frame);return frame;
 }
 // Presentation identity excludes observation clock, viewers, and image refresh.
 function cardKey(r){return JSON.stringify([r.provider,r.provider_stream_id,r.official_url,r.display_name,r.title,r.language,r.game_evidence,r.player_profile_hash]);}
 function syncCards(container,cache,rows,build){
  const keyed=rows.map(r=>[cardKey(r),r]),desired=new Set(keyed.map(x=>x[0]));
  for(const [key,node] of cache)if(!desired.has(key)){node.remove();cache.delete(key);}
  for(let i=0;i<keyed.length;i++){
   const [key,r]=keyed[i];let item=cache.get(key);
   if(!item){item=build(r);cache.set(key,item);}
   else{
    const parts=cardParts.get(item),keyNow=imageKey(r);
    if(parts.imageKey!==keyNow){const frame=thumbnail(r);item.replaceChild(frame,parts.frame);parts.frame=frame;parts.imageKey=keyNow;}
    const viewers=viewerLabel(r);
    if(parts.viewer.textContent!==viewers)parts.viewer.textContent=viewers;
    const elapsed=elapsedLabel(r);
    if(parts.elapsed.textContent!==elapsed)parts.elapsed.textContent=elapsed;
   }
   syncFav(cardParts.get(item).fav,r);item.toggleAttribute('data-fav',prefs.fav.has(streamerKey(r)));
   if(container.children[i]!==item)container.insertBefore(item,container.children[i]||null);
  }
 }
 function viewerLabel(r){return r.viewer_count===null?'不明':r.viewer_count.toLocaleString('ja-JP')+'人';}
 // Slim rows: elapsed time comes only from the published start time.
 function elapsedLabel(r){
  if(r.started_at===null)return '開始時刻不明';
  const m=Math.max(0,Math.floor((now()-r.started_at)/60)),h=Math.floor(m/60);
  return h?h+'時間'+m%60+'分':m+'分';
 }
 const ICONS={
  youtube:'M21.58 6.19a2.75 2.75 0 0 0-1.94-1.95C17.93 3.78 12 3.78 12 3.78s-5.93 0-7.64.46a2.75 2.75 0 0 0-1.94 1.95A28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 5.81 2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95A28.7 28.7 0 0 0 22 12a28.7 28.7 0 0 0-.42-5.81ZM10 15.5v-7l6 3.5Z',
  twitch:'M4 2h18v13l-5 5h-4l-4 4v-4H4V2Zm2 2v14h4v2l2-2h4l4-4V4H6Zm4 3h2v6h-2Zm5 0h2v6h-2Z',
  profile:'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.6 0-8.5 2.4-8.5 5.5V21h17v-1.5c0-3.1-3.9-5.5-8.5-5.5Z'
 };
 function serviceIcon(p){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','ptl-row-icon');svg.dataset.provider=p;
  if(labels[p]){svg.setAttribute('role','img');svg.setAttribute('aria-label',labels[p]);}else svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',ICONS[p]);path.setAttribute('fill-rule','evenodd');path.setAttribute('fill','currentColor');
  svg.append(path);return svg;
 }
 let shownMinute=-1;
 // Favorites and hidden streamers: kept in this browser only. Nothing is sent.
 const PREF='pt-live-prefs/1',PREF_MAX=200;
 const prefs={fav:new Map(),hide:new Map()};
 try{const d=JSON.parse(localStorage.getItem(PREF)||'{}');for(const kind of ['fav','hide'])if(Array.isArray(d?.[kind]))for(const e of d[kind].slice(0,PREF_MAX))if(Array.isArray(e)&&typeof e[0]==='string'&&typeof e[1]==='string'&&e[0].length<=220&&e[1].length<=200)prefs[kind].set(e[0],e[1]);}catch(_){}
 function savePrefs(){try{localStorage.setItem(PREF,JSON.stringify({fav:[...prefs.fav],hide:[...prefs.hide]}));}catch(_){}}
 // Twitch: channel login. YouTube rows carry no channel id, so the channel name is used.
 const streamerKey=r=>r.provider+':'+(r.provider==='twitch'?loginOf(r):r.display_name.trim().toLowerCase());
 let hiddenShown=null;
 function setPref(kind,key,name,on){
  const map=prefs[kind];
  if(on){if(map.size>=PREF_MAX)map.delete(map.keys().next().value);map.set(key,name);prefs[kind==='fav'?'hide':'fav'].delete(key);}
  else map.delete(key);
  savePrefs();render();
 }
 function syncFav(button,r){
  const on=prefs.fav.has(streamerKey(r));
  if(button.getAttribute('aria-pressed')===String(on))return;
  button.setAttribute('aria-pressed',String(on));button.textContent=on?'★':'☆';
  button.setAttribute('aria-label',r.display_name+(on?' をお気に入りから外す':' をお気に入りにする'));button.title=on?'お気に入りから外す':'お気に入りにする';
  button.closest('.ptl-stream')?.toggleAttribute('data-fav',on);
 }
 function button(label,cls,run){const b=text('button',label,cls);b.type='button';b.addEventListener('click',e=>{e.preventDefault();run();});return b;}
 function renderHidden(){
  let box=$('live-hidden');
  if(!box){
   if(!prefs.hide.size)return;
   box=text('details','','ptl-hidden');box.id='live-hidden';box.append(text('summary',''),text('div','','ptl-hidden-list'));list.before(box);
  }
  box.hidden=!prefs.hide.size;
  const key=JSON.stringify([...prefs.hide]);if(key===hiddenShown)return;hiddenShown=key;
  box.firstChild.textContent='非表示にした配信者 '+prefs.hide.size+'人';
  box.lastChild.replaceChildren(...[...prefs.hide].map(([k,name])=>button(name+'を戻す','ptl-hidden-back',()=>setPref('hide',k,name,false))));
 }
 function render(){
  if(confirmed&&age()>=TTL){
   snapshot=null;confirmed.retired=true;confirmed.members.length=0;
  }
  if(imageGeneration!==snapshot||ytImageGeneration!==(yt?.generation()??-1)){
   // Preserve existing image nodes only for the exact same fresh preview.
   // Ended streams, changed metadata and expired snapshots release references.
   const keep=new Set([...(snapshot?snapshot.rows:[]),...(yt?.rows()||[])].map(imageKey));
   for(const key of images.keys())if(!keep.has(key))images.delete(key);
   imageGeneration=snapshot;ytImageGeneration=yt?.generation()??-1;
  }
  const ready=fresh(),twitchAvailable=ready&&activeProvider(),youtubeAvailable=ytActive()&&yt.available(),available=twitchAvailable||youtubeAvailable,lang=$('live-language').value,order=$('live-order').value,q=search.value.trim().normalize('NFKC').toLocaleLowerCase();
  tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.liveProvider===provider)));
  $('live-list-title').textContent=listTitles[provider];
  $('live-twitch-status').textContent='Twitch';
  const status=availability(enabled&&activeProvider(),ytActive(),twitchAvailable,youtubeAvailable,displayWait(),yt?.busy?.(),yt?.connecting?.());
  $('live-status').textContent=noticeFor(status.notice);
  const allRows=[...(twitchAvailable?snapshot.rows:[]),...(youtubeAvailable?yt.rows():[])];
  const matched=available?allRows.filter(r=>{const l=r.language?.split('-')[0]||'';return (!q||(r.display_name+' '+r.title).normalize('NFKC').toLocaleLowerCase().includes(q))&&(!lang||(lang==='unknown'?!l:lang==='other'?!!l&&!['ja','en','ko','zh'].includes(l):l===lang));}):[];
  const rows=matched.filter(r=>!prefs.hide.has(streamerKey(r))),hidden=matched.length-rows.length;
  rows.sort((a,b)=>order==='name'?a.display_name.localeCompare(b.display_name,'ja'):order==='recent'?(b.started_at??-1)-(a.started_at??-1):(b.viewer_count??-1)-(a.viewer_count??-1));
  // Favorites first; the chosen order is kept inside each group (stable sort).
  rows.sort((a,b)=>prefs.fav.has(streamerKey(b))-prefs.fav.has(streamerKey(a)));
  shownMinute=Math.floor(now()/60);
  syncCards(list,cards,rows,r=>{
   const item=text('article','','ptl-stream'),main=text('div','','ptl-stream-main'),head=text('div','','ptl-row-head'),foot=text('div','','ptl-row-foot'),a=text('a',r.display_name,'ptl-row-name'),view=text('div','','ptl-viewers');
   a.href=r.official_url;a.target='_blank';a.rel='noopener noreferrer';a.title=r.display_name+'\n'+r.title;
   const fav=button('','ptl-fav',()=>setPref('fav',streamerKey(r),r.display_name,!prefs.fav.has(streamerKey(r))));
   head.append(fav,serviceIcon(r.provider),a);
   if(r.provider==='youtube'){const note=text('small',r.game_evidence==='reviewed_video'?'管理者確認済み':r.game_evidence==='registered_channel'?'登録配信者':'タイトル推定');foot.append(note);}
   foot.append(text('small',r.language||'言語不明'));
   if(typeof r.player_profile_hash==='string'&&/^#players\/[A-Z]{2}\/(pro|highlevel|streamer)\/[a-z0-9][a-z0-9_-]{0,47}$/.test(r.player_profile_hash)){const link=text('a','','ptl-row-profile');link.append(serviceIcon('profile'),text('span','プロフィール'));link.setAttribute('aria-label',r.display_name+' のユーザープロファイル');link.title='ユーザープロファイル';link.href=(location.pathname.endsWith('/live-m.html')?'sp.html':'pc.html')+r.player_profile_hash;link.target='_blank';link.rel='noopener noreferrer';foot.append(link);}
   const hide=button('非表示','ptl-row-hide',()=>setPref('hide',streamerKey(r),r.display_name,true));
   hide.setAttribute('aria-label',r.display_name+' を自分の画面で非表示にする');
   main.append(head,text('p',r.title),foot);
   const viewer=text('strong',viewerLabel(r)),elapsed=text('span',elapsedLabel(r),'ptl-row-elapsed'),frame=thumbnail(r);
   view.append(text('small','視聴者数','ptl-sr'),viewer,text('small','配信時間','ptl-sr'),elapsed,hide);
   item.append(frame,main,view);cardParts.set(item,{viewer,elapsed,frame,fav,imageKey:imageKey(r)});return item;
  });
  renderHidden();
  $('live-count').textContent='件数：'+(available?rows.length:'—');
  const priorCount=renderRecent([...(enabled&&activeProvider()&&!twitchAvailable?['twitch']:[]),...(ytActive()&&!youtubeAvailable?['youtube']:[])],q,lang,order);
  const summary=available?rows.length+'件の配信を表示'+(hidden?'（非表示 '+hidden+'件）':''):'';
  $('live-filter-summary').textContent=[summary,priorCount?'Twitch 前回確認 '+priorCount+'件（現在未確認）':''].filter(Boolean).join(' / ');
  showStatus(available,rows.length,available&&allRows.length>0&&Boolean(q||lang||hidden),status.partial);
 }
 async function readBounded(response){
  if(response.status!==200||!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||'')||!response.body){try{await response.body?.cancel();}catch(_){}throw Error('response');}
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let bytes=0,body='';
  try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX)throw Error('capacity');body+=decoder.decode(value,{stream:true});}return JSON.parse(body+decoder.decode());}
  finally{try{await reader.cancel();}catch(_){}reader.releaseLock();}
 }
 async function load(){
  if(!enabled||document.hidden||!activeProvider()||loading||monotonic()-lastAttempt<COOLDOWN||monotonic()<retryAt)return;
  guardResume();const cycle=suspensions;loading=true;lastAttempt=monotonic();
  if(!snapshot||!fresh())render();else updateControls();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
   const response=await fetch(ENDPOINT,{method:'GET',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});
   if(response.status===204){
    await requireEmpty204(response);
    guardResume();
    if(controller.signal.aborted||cycle!==suspensions)throw Error('timeout');
    waitForResult(response);return;
   }
   const data=parse(await readBounded(response));
   guardResume();
   if(controller.signal.aborted||cycle!==suspensions)throw Error('timeout');
   accept(data);
  }catch(_){
   // Neither loss of publication (including HTTP 503) nor a failed read is
   // a successful zero. Never retain stale cards. The time and a membership
   // check for a still-valid observation allow safe transient-error recovery.
   snapshot=null;lastTwitchObservation=null;problem=true;failures=Math.min(4,failures+1);retryAt=lastAttempt+Math.min(300000,COOLDOWN*2**(failures-1));
  }finally{clearTimeout(timer);loading=false;render();}
 }
 // Some platforms suspend the monotonic clock during sleep. A long
 // suspension must never restore an old card or count as a disappearance.
 let slept=false,wallSample=Date.now(),monoSample=monotonic(),suspensions=0;
 function guardResume(){
  const w=Date.now(),m=monotonic(),wallGap=w-wallSample,elapsed=m-monoSample;
  wallSample=w;monoSample=m;
  // A clock discontinuity cannot revive a previous observation.
  const invalidated=lastTwitchObservation&&(wallGap<0||elapsed<0||Math.abs(wallGap-elapsed)>2000);
  if(invalidated){lastTwitchObservation=null;clearPrior();}
  if((document.hidden||slept)&&wallGap-elapsed>2000){
   if(loading)suspensions++;
   if(confirmed)confirmed.origin-=wallGap-elapsed;
   if(waitStarted!==null){waitStarted-=wallGap-elapsed;retryAt=0;}
  }
  if(invalidated)render();
 }
 function tick(){
  guardResume();slept=document.hidden;yt?.tick(ytActive());
  const m=monotonic(),box=$('live-empty');
  if(lastTwitchObservation&&confirmed&&age()>=TTL+WAIT_CAP){lastTwitchObservation=null;render();}
  if((priorCards.size&&!displayWait())||now()>=recentExpiry||(snapshot&&!fresh())||(confirmed&&confirmed.members.length&&age()>=TTL)||
     (box.dataset.state==='waiting'&&!displayWait())||$('live-status').textContent!==noticeFor(availability(enabled&&activeProvider(),ytActive(),fresh()&&activeProvider(),ytActive()&&yt.available(),displayWait(),yt?.busy?.(),yt?.connecting?.()).notice))render();
  else{
   showRecheck();
   if(cards.size&&!document.hidden&&Math.floor(now()/60)!==shownMinute)render();
   if(refresh.disabled&&!loading&&activeProvider()&&m>=retryAt&&m-lastAttempt>=COOLDOWN)updateControls();
  }
  if(!document.hidden&&activeProvider()&&m>=retryAt&&(problem||waitStarted!==null||!confirmed||age()>=plannedAge))load();
 }
 for(const b of tabs)b.addEventListener('click',()=>{if(!Object.prototype.hasOwnProperty.call(labels,b.dataset.liveProvider))return;provider=b.dataset.liveProvider;render();if(ytActive())void yt.load();});
 search.addEventListener('compositionstart',()=>{composing=true;});search.addEventListener('compositionend',()=>{composing=false;render();});search.addEventListener('input',e=>{if(!composing&&!e.isComposing)render();});
 for(const id of ['live-language','live-order'])$(id).addEventListener('change',render);
 $('live-reset').addEventListener('click',()=>{search.value='';$('live-language').value='';$('live-order').value='viewers';render();});
 refresh.addEventListener('click',()=>{if(activeProvider())void load();if(ytActive())void yt.load();});
 render();
 if(enabled){
  setInterval(tick,1000);
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('pagehide',()=>{slept=true;});
  window.addEventListener('pageshow',tick);
  tick();
 }
})();
