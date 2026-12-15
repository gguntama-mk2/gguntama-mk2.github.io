'use strict';
(()=>{
 const $=id=>document.getElementById(id),root=$('pt-live');
 if(!root)return;
 const ENDPOINT='https://api.project-t-god.com/api/live/v1/streams';
 const MAX=1024*1024,TTL=360,COOLDOWN=60000;
 const tabs=Array.from(root.querySelectorAll('[data-live-tab]'));
 const labels={LIVE:'配信中',UPCOMING:'配信予定',favorites:'お気に入り'};
 const search=$('live-search'),refresh=$('live-refresh'),list=$('live-streams');
 let tab='LIVE',snapshot=null,loading=false,lastAttempt=-Infinity,composing=false;
 const now=()=>Math.floor(Date.now()/1000);
 const validTime=v=>Number.isSafeInteger(v)&&v>=0;
 function parse(d){
  if(!d||d.schema!=='pt-live-display/1'||d.published!==true||!Array.isArray(d.providers)||d.providers.length!==2||!Array.isArray(d.items)||d.items.length>1000||!validTime(d.checked_at)||Math.abs(now()-d.checked_at)>TTL)throw Error('snapshot');
  if(d.providers.map(p=>p?.provider).sort().join(',')!=='chzzk,twitch')throw Error('providers');
  const provider=d.providers.filter(p=>p&&p.provider==='twitch');
  if(provider.length!==1||provider[0].status!=='COMPLETE'||!validTime(provider[0].checked_at))throw Error('provider');
  const stamp=provider[0].checked_at;
  if(stamp>d.checked_at||now()-stamp>=TTL||stamp>now()+30)throw Error('stale');
  const seen=new Set(),rows=d.items.map(r=>{
   if(!r||r.provider!=='twitch'||r.status!=='LIVE'||r.checked_at!==stamp||typeof r.provider_stream_id!=='string'||!/^\d{1,30}$/.test(r.provider_stream_id)||seen.has(r.provider_stream_id)||typeof r.display_name!=='string'||!r.display_name.trim()||r.display_name.length>150||typeof r.title!=='string'||!r.title.trim()||r.title.length>500||typeof r.official_url!=='string'||!/^https:\/\/www\.twitch\.tv\/[a-zA-Z0-9_]{1,25}$/.test(r.official_url)||!(r.viewer_count===null||(Number.isSafeInteger(r.viewer_count)&&r.viewer_count>=0))||!(r.started_at===null||(validTime(r.started_at)&&r.started_at<=stamp))||!(r.language===null||(typeof r.language==='string'&&/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/.test(r.language))))throw Error('row');
   seen.add(r.provider_stream_id);return r;
  });
  return {stamp,rows};
 }
 function fresh(){return snapshot!==null&&now()-snapshot.stamp<TTL&&snapshot.stamp<=now()+30;}
 function text(tag,value,cls){const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e;}
 function render(){
  if(snapshot&&!fresh())snapshot=null;
  const ready=fresh(),provider=$('live-provider').value,lang=$('live-language').value,order=$('live-order').value,q=search.value.trim().normalize('NFKC').toLocaleLowerCase();
  tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.liveTab===tab)));
  $('live-list-title').textContent=labels[tab];
  $('live-twitch-status').textContent=ready?'取得正常':loading?'取得中':'未確認';
  $('live-status').textContent=ready?'Twitch配信情報を表示中':loading?'Twitch配信情報を取得中':'Twitch配信情報は未確認です';
  $('live-observed').textContent=ready?'最終取得：'+new Date(snapshot.stamp*1000).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+' JST ／ Twitch配信件数：'+snapshot.rows.length:'最終取得：未確認 ／ 配信件数：未確認';
  const rows=ready&&tab==='LIVE'&&provider!=='chzzk'?snapshot.rows.filter(r=>{
   const l=r.language?.split('-')[0]||'';
   return (!q||(r.display_name+' '+r.title).normalize('NFKC').toLocaleLowerCase().includes(q))&&(!lang||(lang==='unknown'?!l:lang==='other'?!!l&&!['ja','en','ko','zh'].includes(l):l===lang));
  }):[];
  rows.sort((a,b)=>order==='name'?a.display_name.localeCompare(b.display_name,'ja'):order==='recent'?(b.started_at??-1)-(a.started_at??-1):(b.viewer_count??-1)-(a.viewer_count??-1));
  list.replaceChildren();
  for(const r of rows){const item=text('article','','ptl-provider'),a=text('a',r.display_name);a.href=r.official_url;a.target='_blank';a.rel='noopener noreferrer';item.append(a,text('p',r.title),text('small',(r.language||'言語不明')+' ／ '+(r.viewer_count===null?'視聴者数不明':r.viewer_count.toLocaleString('ja-JP')+'人')));if(typeof r.player_profile_hash==='string'&&/^#players\/[A-Z]{2}\/(pro|highlevel|streamer)\/[a-z0-9][a-z0-9_-]{0,47}$/.test(r.player_profile_hash)){const profile=text('a','選手プロフィール');profile.href=(location.pathname.endsWith('/live-m.html')?'sp.html':'pc.html')+r.player_profile_hash;profile.target='_blank';profile.rel='noopener noreferrer';item.append(profile);}list.append(item);}
  const available=ready&&tab==='LIVE'&&provider!=='chzzk';
  $('live-count').textContent=available?'件数：'+rows.length:'件数：未確認';
  $('live-filter-summary').textContent=available?'Twitch取得済みデータを絞り込み中':'未接続サービスの件数は未確認です';
  $('live-empty').hidden=rows.length>0;
  $('live-empty-title').textContent=tab==='favorites'?'お気に入り機能は準備中です':tab==='UPCOMING'?'配信予定は未接続です':provider==='chzzk'?'CHZZKは未接続です':available?'該当する配信はありません':loading?'配信情報を取得しています':'配信情報を確認できません';
  $('live-empty-detail').textContent=available?'取得済みTwitchデータ内の件数です。他サービスは未確認です。':'未取得の情報を0件として表示しません。';
  refresh.disabled=loading||Date.now()-lastAttempt<COOLDOWN;
 }
 async function readBounded(response){
  if(!response.ok||!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||'')||!response.body){try{await response.body?.cancel();}catch(_){}throw Error('response');}
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let bytes=0,body='';
  try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX)throw Error('capacity');body+=decoder.decode(value,{stream:true});}return JSON.parse(body+decoder.decode());}
  finally{try{await reader.cancel();}catch(_){}reader.releaseLock();}
 }
 async function load(){
  if(loading||Date.now()-lastAttempt<COOLDOWN)return;
  loading=true;lastAttempt=Date.now();render();const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{const response=await fetch(ENDPOINT,{method:'GET',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});snapshot=parse(await readBounded(response));}
  catch(_){snapshot=null;}finally{clearTimeout(timer);loading=false;render();}
 }
 for(const b of tabs)b.addEventListener('click',()=>{if(!Object.prototype.hasOwnProperty.call(labels,b.dataset.liveTab))return;tab=b.dataset.liveTab;$('live-order').value=tab==='UPCOMING'?'schedule':'viewers';render();});
 search.addEventListener('compositionstart',()=>{composing=true;});search.addEventListener('compositionend',()=>{composing=false;render();});search.addEventListener('input',e=>{if(!composing&&!e.isComposing)render();});
 for(const id of ['live-provider','live-language','live-order'])$(id).addEventListener('change',render);
 $('live-reset').addEventListener('click',()=>{search.value='';$('live-provider').value='';$('live-language').value='';$('live-order').value=tab==='UPCOMING'?'schedule':'viewers';render();});
 refresh.addEventListener('click',load);
 // One initial read and user-initiated refresh only; no recurring API traffic.
 render();setInterval(()=>{if((snapshot&&!fresh())||(!loading&&refresh.disabled&&Date.now()-lastAttempt>=COOLDOWN))render();},1000);document.addEventListener('visibilitychange',render);load();
})();
