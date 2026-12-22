'use strict';
(()=>{
 const $=id=>document.getElementById(id),root=$('pt-live');if(!root)return;
 const enabled=root.dataset.liveEnabled==='true';
 const ENDPOINT='https://api.project-t-god.com/api/live/v1/streams';
 const MAX=1024*1024,TTL=600,COOLDOWN=60000,AUTO=300;
 // 632 s was the last measured interval, not a change to the 600 s TTL.
 // Only successful observations in this tab refine this scheduling hint.
 const STEP=COOLDOWN/1000,INITIAL_GAP=632,SETTLE=4;
 let expectedGap=INITIAL_GAP,confirmed=null,problem=false,plannedAge=AUTO;
 const monotonic=()=>performance.now();
 const search=$('live-search'),refresh=$('live-refresh'),list=$('live-streams');
 const tabs=Array.from(root.querySelectorAll('[data-live-provider]'));
 const labels={'':'全配信一覧',youtube:'YouTube',twitch:'Twitch',chzzk:'CHZZK'};
 let provider='',snapshot=null,loading=false,lastAttempt=-Infinity,composing=false;
 let imageGeneration=null;const images=new Map();
 const activeProvider=()=>provider===''||provider==='twitch';
 const now=()=>Math.floor(Date.now()/1000);
 const validTime=v=>Number.isSafeInteger(v)&&v>=0;
 function parse(d){
  if(!d||d.schema!=='pt-live-display/1'||d.published!==true||!Array.isArray(d.providers)||d.providers.length!==2||!Array.isArray(d.items)||d.items.length>1000||!validTime(d.checked_at)||Math.abs(now()-d.checked_at)>TTL)throw Error('snapshot');
  if(d.providers.map(p=>p?.provider).sort().join(',')!=='chzzk,twitch')throw Error('providers');
  const provider=d.providers.filter(p=>p&&p.provider==='twitch');
  if(provider.length!==1||provider[0].status!=='COMPLETE'||!validTime(provider[0].checked_at))throw Error('provider');
  const stamp=provider[0].checked_at;
  if(stamp>d.checked_at||d.checked_at-stamp>=TTL||now()-stamp>=TTL||stamp>now()+30)throw Error('stale');
  const seen=new Set(),rows=d.items.map(r=>{
   if(!r||r.provider!=='twitch'||r.status!=='LIVE'||r.checked_at!==stamp||typeof r.provider_stream_id!=='string'||!/^\d{1,30}$/.test(r.provider_stream_id)||seen.has(r.provider_stream_id)||typeof r.display_name!=='string'||!r.display_name.trim()||r.display_name.length>150||typeof r.title!=='string'||!r.title.trim()||r.title.length>500||typeof r.official_url!=='string'||!/^https:\/\/www\.twitch\.tv\/[a-zA-Z0-9_]{1,25}$/.test(r.official_url)||!(r.viewer_count===null||(Number.isSafeInteger(r.viewer_count)&&r.viewer_count>=0))||!(r.started_at===null||(validTime(r.started_at)&&r.started_at<=stamp))||!(r.language===null||(typeof r.language==='string'&&/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/.test(r.language))))throw Error('row');
   seen.add(r.provider_stream_id);return r;
  });
  return {stamp,rows,serverAge:d.checked_at-stamp};
 }
 // Provider time identifies the observation. HTTP time never renews its lease.
 function age(){
  if(!confirmed)return Infinity;
  return Math.max(now()-confirmed.stamp,Math.floor((monotonic()-confirmed.origin)/1000));
 }
 function fresh(){return snapshot!==null&&age()<TTL&&confirmed.stamp<=now()+30;}
 function plan(t){
  if(t<AUTO)return AUTO;
  // Reposition the last ordinary read before the expected handover. Leave the
  // FULL cooldown free for the new result. No burst, new endpoint or extra timer.
  const target=Math.min(TTL+STEP,Math.max(AUTO,expectedGap+SETTLE));
  const pre=target-STEP;
  if(t+STEP>pre)return Math.max(target,t+STEP);
  return t+2*STEP>pre?pre:t+STEP;
 }
 function accept(data){
  const {stamp,rows,serverAge}=data;
  // Use the older clock estimate. A slow response cannot buy extra display time.
  const origin=Math.min(monotonic()-Math.max(0,now()-stamp)*1000,lastAttempt-serverAge*1000);
  if(monotonic()-origin>=TTL*1000)throw Error('late');
  if(confirmed){
   const gap=stamp-confirmed.stamp;
   if(gap<0||(!gap&&(age()>=TTL||confirmed.retired)))throw Error('replayed');
   if(!gap){
    // The same observation cannot prove a disappearance. Drop conflicting
    // membership immediately and wait for a distinct valid generation.
    const ids=new Set(rows.map(r=>r.provider_stream_id));
    if(ids.size!==confirmed.members.length||confirmed.members.some(id=>!ids.has(id))){
     confirmed.retired=true;throw Error('conflict');
    }
    confirmed.origin=Math.min(origin,confirmed.origin);
   }else if(gap>=AUTO&&gap<=TTL+STEP){
    expectedGap=gap;
   }else expectedGap=INITIAL_GAP;
  }
  if(!confirmed||stamp>confirmed.stamp)confirmed={stamp,origin,retired:false,members:rows.map(r=>r.provider_stream_id)};
  snapshot={stamp,rows};
  problem=false;
  // Cooldown starts at request dispatch. Do not count transfer time twice.
  plannedAge=plan(Math.max(0,age()-Math.floor((monotonic()-lastAttempt)/1000)));
 }
 function clockLabel(stamp){
  const d=new Date((stamp+9*3600)*1000),pad=n=>String(n).padStart(2,'0');
  return pad(d.getUTCMonth()+1)+'/'+pad(d.getUTCDate())+' '+[d.getUTCHours(),d.getUTCMinutes(),d.getUTCSeconds()].map(pad).join(':')+'（日本時間）';
 }
 function updateControls(){
  refresh.disabled=!enabled||!activeProvider()||loading||monotonic()-lastAttempt<COOLDOWN;
 }
 function showStatus(available,count,filtered){
  const active=enabled&&activeProvider(),box=$('live-empty');
  const waiting=active&&!available&&confirmed&&!problem&&age()<TTL+2*STEP;
  let state='inactive',title='現在表示できる配信情報はありません',detail='';
  if(available){
   state=count?'listed':filtered?'filtered':'empty';
   title=count?'':filtered?'条件に合う配信はありません':'現在、掲載中の配信はありません';
   if(filtered)detail='検索条件を変更するか、クリアしてください。';
  }else if(waiting){
   state='waiting';title='配信情報を更新中';
   detail='新しい情報が届くと、自動で表示します。';
  }else if(active&&!confirmed&&loading&&!problem){
   state='loading';title='読み込み中';
  }else if(active){
   state='unavailable';title='配信情報を確認できません';
   detail='時間をおいて自動で再確認します。';
  }
  const label=active&&confirmed?'最終確認　'+clockLabel(confirmed.stamp):'';
  if($('live-observed').textContent!==label)$('live-observed').textContent=label;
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
  const login=r.official_url.split('/').pop(),u=r.thumbnail_url;
  const expected='https://static-cdn.jtvnw.net/previews-ttv/live_user_'+login+'-320x180.jpg';
  return r.thumbnail_source==='twitch_preview'&&typeof u==='string'&&u.toLowerCase()===expected.toLowerCase()&&r.thumbnail_updated_at===r.checked_at?u+'?v='+r.checked_at:null;
 }
 function imageKey(r){return JSON.stringify([r.provider_stream_id,r.checked_at,r.display_name,previewURL(r)]);}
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
 function render(){
  if(confirmed&&(age()>=TTL||confirmed.stamp>now()+30)){
   snapshot=null;confirmed.retired=true;confirmed.members.length=0;
  }
  if(imageGeneration!==snapshot){
   // Preserve existing image nodes only for the exact same fresh preview.
   // Ended streams, changed metadata and expired snapshots release references.
   const keep=new Set(snapshot?snapshot.rows.map(imageKey):[]);
   for(const key of images.keys())if(!keep.has(key))images.delete(key);
   imageGeneration=snapshot;
  }
  const ready=fresh(),available=ready&&activeProvider(),lang=$('live-language').value,order=$('live-order').value,q=search.value.trim().normalize('NFKC').toLocaleLowerCase();
  tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.liveProvider===provider)));
  $('live-list-title').textContent=labels[provider];
  $('live-twitch-status').textContent='Twitch';
  $('live-status').textContent='';
  const rows=available?snapshot.rows.filter(r=>{const l=r.language?.split('-')[0]||'';return (!q||(r.display_name+' '+r.title).normalize('NFKC').toLocaleLowerCase().includes(q))&&(!lang||(lang==='unknown'?!l:lang==='other'?!!l&&!['ja','en','ko','zh'].includes(l):l===lang));}):[];
  rows.sort((a,b)=>order==='name'?a.display_name.localeCompare(b.display_name,'ja'):order==='recent'?(b.started_at??-1)-(a.started_at??-1):(b.viewer_count??-1)-(a.viewer_count??-1));
  list.replaceChildren();
  for(const r of rows){
   const item=text('article','','ptl-stream'),main=text('div','','ptl-stream-main'),a=text('a',r.display_name),view=text('div','','ptl-viewers');
   a.href=r.official_url;a.target='_blank';a.rel='noopener noreferrer';main.append(a,text('p',r.title),text('small','Twitch / '+(r.language||'言語不明')));
   if(typeof r.player_profile_hash==='string'&&/^#players\/[A-Z]{2}\/(pro|highlevel|streamer)\/[a-z0-9][a-z0-9_-]{0,47}$/.test(r.player_profile_hash)){const link=text('a','ユーザープロファイル');link.href=(location.pathname.endsWith('/live-m.html')?'sp.html':'pc.html')+r.player_profile_hash;link.target='_blank';link.rel='noopener noreferrer';main.append(link);}
   view.append(text('small','視聴者数'),text('strong',r.viewer_count===null?'不明':r.viewer_count.toLocaleString('ja-JP')+'人'));item.append(thumbnail(r),main,view);list.append(item);
  }
  $('live-count').textContent=available?'件数：'+rows.length:'';
  $('live-filter-summary').textContent=available?rows.length+'件の配信を表示':'';
  showStatus(available,rows.length,available&&snapshot.rows.length>0&&Boolean(q||lang));
 }
 async function readBounded(response){
  if(!response.ok||!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||'')||!response.body){try{await response.body?.cancel();}catch(_){}throw Error('response');}
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let bytes=0,body='';
  try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX)throw Error('capacity');body+=decoder.decode(value,{stream:true});}return JSON.parse(body+decoder.decode());}
  finally{try{await reader.cancel();}catch(_){}reader.releaseLock();}
 }
 async function load(){
  if(!enabled||document.hidden||!activeProvider()||loading||monotonic()-lastAttempt<COOLDOWN)return;
  loading=true;lastAttempt=monotonic();
  if(!snapshot||!fresh())render();else updateControls();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
   const response=await fetch(ENDPOINT,{method:'GET',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});
   const data=parse(await readBounded(response));
   if(controller.signal.aborted)throw Error('timeout');
   accept(data);
  }catch(_){
   // Neither loss of publication (including HTTP 503) nor a failed read is
   // a successful zero. Never retain stale cards. The time and a membership
   // check for a still-valid observation allow safe transient-error recovery.
   snapshot=null;problem=true;
  }finally{clearTimeout(timer);loading=false;render();}
 }
 function tick(){
  if((snapshot&&!fresh())||(confirmed&&confirmed.members.length&&age()>=TTL)||
     ($('live-empty').dataset.state==='waiting'&&age()>=TTL+2*STEP))render();
  else if(refresh.disabled&&!loading&&activeProvider()&&monotonic()-lastAttempt>=COOLDOWN)updateControls();
  if(!document.hidden&&activeProvider()&&(!confirmed||age()>=plannedAge))load();
 }
 for(const b of tabs)b.addEventListener('click',()=>{if(!Object.prototype.hasOwnProperty.call(labels,b.dataset.liveProvider))return;provider=b.dataset.liveProvider;render();});
 search.addEventListener('compositionstart',()=>{composing=true;});search.addEventListener('compositionend',()=>{composing=false;render();});search.addEventListener('input',e=>{if(!composing&&!e.isComposing)render();});
 for(const id of ['live-language','live-order'])$(id).addEventListener('change',render);
 $('live-reset').addEventListener('click',()=>{search.value='';$('live-language').value='';$('live-order').value='viewers';render();});
 refresh.addEventListener('click',load);
 render();
 if(enabled){
  setInterval(tick,1000);
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('pageshow',tick);
  tick();
 }
})();
