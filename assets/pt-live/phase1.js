'use strict';
(()=>{
 const $=id=>document.getElementById(id),root=$('pt-live');if(!root)return;
 const enabled=root.dataset.liveEnabled==='true';
 const ENDPOINT='https://api.project-t-god.com/api/live/v1/streams';
 const MAX=1024*1024,TTL=360,COOLDOWN=60000;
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
  if(stamp>d.checked_at||now()-stamp>=TTL||stamp>now()+30)throw Error('stale');
  const seen=new Set(),rows=d.items.map(r=>{
   if(!r||r.provider!=='twitch'||r.status!=='LIVE'||r.checked_at!==stamp||typeof r.provider_stream_id!=='string'||!/^\d{1,30}$/.test(r.provider_stream_id)||seen.has(r.provider_stream_id)||typeof r.display_name!=='string'||!r.display_name.trim()||r.display_name.length>150||typeof r.title!=='string'||!r.title.trim()||r.title.length>500||typeof r.official_url!=='string'||!/^https:\/\/www\.twitch\.tv\/[a-zA-Z0-9_]{1,25}$/.test(r.official_url)||!(r.viewer_count===null||(Number.isSafeInteger(r.viewer_count)&&r.viewer_count>=0))||!(r.started_at===null||(validTime(r.started_at)&&r.started_at<=stamp))||!(r.language===null||(typeof r.language==='string'&&/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/.test(r.language))))throw Error('row');
   seen.add(r.provider_stream_id);return r;
  });
  return {stamp,rows};
 }
 function fresh(){return snapshot!==null&&now()-snapshot.stamp<TTL&&snapshot.stamp<=now()+30;}
 function text(tag,value,cls){const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e;}
 function previewURL(r){
  const login=r.official_url.split('/').pop(),u=r.thumbnail_url;
  const expected='https://static-cdn.jtvnw.net/previews-ttv/live_user_'+login+'-320x180.jpg';
  return r.thumbnail_source==='twitch_preview'&&typeof u==='string'&&u.toLowerCase()===expected.toLowerCase()&&r.thumbnail_updated_at===r.checked_at?u+'?v='+r.checked_at:null;
 }
 function imageKey(r){return JSON.stringify([r.provider_stream_id,r.checked_at,r.display_name,previewURL(r)]);}
 function thumbnail(r){
  const key=imageKey(r);if(images.has(key))return images.get(key);
  const frame=text('div','','ptl-thumbnail'),fallback=text('span','画像なし','ptl-thumbnail-fallback');frame.append(fallback);
  const u=previewURL(r);
  if(u!==null){
   const img=document.createElement('img');img.alt=r.display_name+' の配信プレビュー';img.width=320;img.height=180;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
   img.addEventListener('load',()=>{fallback.hidden=true;},{once:true});img.addEventListener('error',()=>{img.remove();fallback.hidden=false;},{once:true});
   img.src=u;frame.append(img);
  }
  images.set(key,frame);return frame;
 }
 function render(){
  if(snapshot&&!fresh())snapshot=null;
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
  $('live-twitch-status').textContent=ready?'取得正常':loading?'取得中':'準備中';
  $('live-status').textContent=provider==='youtube'?'YouTube：API承認待ち':provider==='chzzk'?'CHZZK：公式取得準備中':ready?'Twitch登録配信者を表示中':loading?'Twitch配信情報を取得中':enabled?'Twitch配信情報は未確認です':'Twitch先行公開準備中';
  $('live-observed').textContent=available?'最終取得：'+new Date(snapshot.stamp*1000).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+' JST':'最終取得：未確認';
  const rows=available?snapshot.rows.filter(r=>{const l=r.language?.split('-')[0]||'';return (!q||(r.display_name+' '+r.title).normalize('NFKC').toLocaleLowerCase().includes(q))&&(!lang||(lang==='unknown'?!l:lang==='other'?!!l&&!['ja','en','ko','zh'].includes(l):l===lang));}):[];
  rows.sort((a,b)=>order==='name'?a.display_name.localeCompare(b.display_name,'ja'):order==='recent'?(b.started_at??-1)-(a.started_at??-1):(b.viewer_count??-1)-(a.viewer_count??-1));
  list.replaceChildren();
  for(const r of rows){
   const item=text('article','','ptl-stream'),main=text('div','','ptl-stream-main'),a=text('a',r.display_name),view=text('div','','ptl-viewers');
   a.href=r.official_url;a.target='_blank';a.rel='noopener noreferrer';main.append(a,text('p',r.title),text('small','Twitch / '+(r.language||'言語不明')));
   if(typeof r.player_profile_hash==='string'&&/^#players\/[A-Z]{2}\/(pro|highlevel|streamer)\/[a-z0-9][a-z0-9_-]{0,47}$/.test(r.player_profile_hash)){const link=text('a','選手プロフィール');link.href=(location.pathname.endsWith('/live-m.html')?'sp.html':'pc.html')+r.player_profile_hash;link.target='_blank';link.rel='noopener noreferrer';main.append(link);}
   view.append(text('small','視聴者数'),text('strong',r.viewer_count===null?'不明':r.viewer_count.toLocaleString('ja-JP')+'人'));item.append(thumbnail(r),main,view);list.append(item);
  }
  $('live-count').textContent=available?'件数：'+rows.length:'件数：未確認';
  $('live-filter-summary').textContent=available?'取得済み登録配信を表示':'未確認';
  $('live-empty').hidden=rows.length>0;
  $('live-empty-title').textContent=provider==='youtube'||provider==='chzzk'?'準備中':available?'該当する配信はありません':loading?'配信情報を取得しています':'配信状況は未確認です';
  $('live-empty-detail').textContent=available?'取得済みTwitchデータ内の件数です。':provider==='youtube'?'API承認待ち・通信停止中':provider==='chzzk'?'公式取得経路の準備中':'取得開始後に一覧が表示されます。';
  refresh.disabled=!enabled||!activeProvider()||loading||Date.now()-lastAttempt<COOLDOWN;
 }
 async function readBounded(response){
  if(!response.ok||!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||'')||!response.body){try{await response.body?.cancel();}catch(_){}throw Error('response');}
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let bytes=0,body='';
  try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX)throw Error('capacity');body+=decoder.decode(value,{stream:true});}return JSON.parse(body+decoder.decode());}
  finally{try{await reader.cancel();}catch(_){}reader.releaseLock();}
 }
 async function load(){
  if(!enabled||!activeProvider()||loading||Date.now()-lastAttempt<COOLDOWN)return;
  loading=true;lastAttempt=Date.now();render();const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{const response=await fetch(ENDPOINT,{method:'GET',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});snapshot=parse(await readBounded(response));}
  catch(_){snapshot=null;}finally{clearTimeout(timer);loading=false;render();}
 }
 for(const b of tabs)b.addEventListener('click',()=>{if(!Object.prototype.hasOwnProperty.call(labels,b.dataset.liveProvider))return;provider=b.dataset.liveProvider;render();});
 search.addEventListener('compositionstart',()=>{composing=true;});search.addEventListener('compositionend',()=>{composing=false;render();});search.addEventListener('input',e=>{if(!composing&&!e.isComposing)render();});
 for(const id of ['live-language','live-order'])$(id).addEventListener('change',render);
 $('live-reset').addEventListener('click',()=>{search.value='';$('live-language').value='';$('live-order').value='viewers';render();});
 refresh.addEventListener('click',load);
 render();if(enabled){setInterval(()=>{if((snapshot&&!fresh())||(!loading&&activeProvider()&&refresh.disabled&&Date.now()-lastAttempt>=COOLDOWN))render();},1000);document.addEventListener('visibilitychange',render);load();}
})();
