'use strict';
window.PTAdminLive=(()=>{
 let enter=()=>{};
 function mount(root,ctx){
 const $=id=>root.querySelector("#ptla-"+id), token="";
 const principal=ctx.principal();
 const base='/api/v1/admin/live', limit=50; let rev=null, offset=0,total=0,busy=false;
 const text=(tag,value)=>{const el=document.createElement(tag);el.textContent=String(value);return el;};
 function status(s){$('status').textContent=s;}
 function controls(){ for(const id of ['action','provider','url'])$(id).disabled=busy;$('candidate').disabled=busy||$('action').value==='exclude'; $('reload').disabled=busy;$('save').disabled=busy||rev===null;$('prev').disabled=busy||rev===null||offset===0;$('next').disabled=busy||rev===null||offset+limit>=total; }
 let requestTail=Promise.resolve();
 function authorized(){return ctx.active()&&principal&&ctx.principal()===principal;}
 function request(path,options={}){
  const write=options.method==='POST';
  const run=async()=>{for(let attempt=0;;attempt++){
   if(!authorized())throw Error('管理者権限を確認してください');
   try{if(write&&(path===base+'/registered/named'||path===base+'/registered/status'||path===base+'/registered/pending-status'||path===base+'/registered/promote'||path===base+'/registered/auto-enroll')){await ctx.refreshIdentity(principal);if(!authorized())throw Error('管理者権限を確認してください');}const data=await ctx.api(path,write?{method:'POST',body:JSON.parse(options.body),retried:true}:{fresh:true});if(!authorized())throw Error('管理者権限を確認してください');return data;}
   catch(e){e.code=e.status;if(write||e.status!==503||attempt>=2||!authorized())throw e;await new Promise(resolve=>setTimeout(resolve,150*(attempt+1)));}
  }};
  const task=requestTail.then(run);requestTail=task.catch(()=>{});return task;
 }
 function render(s){if(s.schema!==1||s.publication!=='HOLD'||!Number.isSafeInteger(s.review?.revision)||!Array.isArray(s.queue?.rows)||!Array.isArray(s.providers)||!Array.isArray(s.history?.rows)||!Number.isSafeInteger(s.queue.total)||s.queue.offset!==offset)throw Error('応答形式エラー');
  const entries=[['候補',s.review.candidate_rows],['審査対象リンク',s.review.review_links],['下書き',s.review.intake_drafts],['非掲載下書き',s.review.nonlisting_drafts],['版',s.review.revision],['正式承認',s.review.approved]];
  $('summary').replaceChildren(...entries.map(([k,v])=>{const d=document.createElement('div');d.append(text('dt',k),text('dd',v));return d;}));
  $('queue').replaceChildren(...s.queue.rows.map(r=>{const tr=document.createElement('tr');tr.append(text('td',r.key),text('td',r.provider),text('td',r.status));return tr;}));
  $('health').replaceChildren(...s.providers.map(r=>text('li',r.provider+' — '+r.health)));
  $('budget').textContent='正式残枠：未確認（'+String(s.budget?.status??'HOLD')+'）';
  $('history').replaceChildren(...s.history.rows.map(r=>text('li',r.revision+' / '+r.action)));
  $('historypage').textContent='履歴 '+s.history.rows.length+'件 / 全'+s.history.total+'件（候補一覧と同じオフセット）';
  total=Math.max(s.queue.total,s.history.total);$('page').textContent=s.queue.rows.length?`${offset+1}–${offset+s.queue.rows.length} / ${s.queue.total}件`:`このページの候補0件 / 全${s.queue.total}件`;rev=s.review.revision;
 }
 async function load(){rev=null;controls();const s=await request(base+'/workspace?offset='+offset+'&limit='+limit);render(s);}
 async function refresh(newOffset){if(busy)return;busy=true;offset=newOffset;controls();try{await load();status('最新状態を表示中');}catch(e){rev=null;status('読込失敗：'+e.message+'。再取得してください。');}finally{busy=false;controls();}}
 $('reload').addEventListener('click',()=>refresh(0));$('prev').addEventListener('click',()=>refresh(Math.max(0,offset-limit)));$('next').addEventListener('click',()=>refresh(offset+limit));
 $('action').addEventListener('change',controls);
 $('draft').addEventListener('submit',async e=>{e.preventDefault();if(busy||rev===null)return;const command={action:$('action').value,provider:$('provider').value,url:$('url').value.trim()};if(command.action==='intake'){command.origin='admin_draft';command.candidate_id=$('candidate').value.trim()||null;}const revision=rev;busy=true;rev=null;controls();let saved=false;try{const j=await request(base+'/review/draft',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':token},body:JSON.stringify({revision,command})});if(j.status!=='DRAFT_ONLY'||j.publication!=='HOLD'||!Number.isSafeInteger(j.revision)||(j.revision!==revision&&j.revision!==revision+1))throw Error('保存応答未確認');saved=true;$('url').value='';$('candidate').value='';await load();status('下書き保存応答確認・最新状態表示（公開なし）');}catch(e){rev=null;status(saved?'保存応答確認済み・再取得失敗。再取得してください。':e.code===409?'他の操作で版が変わりました。入力を保持しています。再取得して確認してください。':e.code===400||e.code===413||e.code===415?'入力内容が拒否されました。入力を保持しています。再取得して修正してください。':'保存結果を確認できません。再送せず再取得してください。');}finally{busy=false;controls();}});
 let registeredRevision=null,registeredBusy=false;
 const registeredPath=base+'/registered',registeredStatus=s=>{$('registered-status').textContent=s;};
 function editRegistered(r){$('registered-provider').value=r.provider;$('registered-id').value=r.channel_id;$('registered-url').value=r.url;$('registered-candidate').value=r.candidate_id??'';$('registered-enabled').checked=r.enabled;}
 async function readRegistered(){
  registeredRevision=null;$('registered-save').disabled=true;
  const d=await request(registeredPath);if(!Number.isSafeInteger(d.revision)||!Array.isArray(d.rows))throw Error('台帳応答');
  $('registered-rows').replaceChildren(...d.rows.map(r=>{const tr=document.createElement('tr'),button=text('button','編集');button.type='button';button.className='btn';button.addEventListener('click',()=>{if(!registeredBusy&&ctx.active())editRegistered(r);});const td=document.createElement('td');td.append(button);tr.append(text('td',r.provider),text('td',r.channel_id),text('td',r.enabled?'有効（署名範囲内のみ）':'停止'),text('td',r.candidate_id??'—'),text('td',r.profile?.status==='MATCH'?r.profile.player.name+' ('+r.profile.player.id+')':r.profile?.status==='AMBIGUOUS'?'重複・要確認':r.profile?.status==='HOLD_PUBLICATION'?'連携未確認':'未連携'),td);return tr;}));
  registeredRevision=d.revision;registeredStatus('登録 '+d.rows.length+'件・版 '+d.revision);
 }
 async function refreshRegistered(){if(registeredBusy)return;registeredBusy=true;try{await readRegistered();}catch(e){registeredStatus('台帳未確認：'+e.message);}finally{registeredBusy=false;$('registered-save').disabled=registeredRevision===null;}}
 $('registered-reload').addEventListener('click',refreshRegistered);
 $('registered-resolve').addEventListener('click',async()=>{if(registeredBusy)return;registeredBusy=true;const button=$('registered-resolve'),status=$('registered-match');button.disabled=true;$('registered-save').disabled=true;try{
  const provider=$('registered-provider').value,url=$('registered-url').value.trim();const d=await request(registeredPath+'/resolve',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':token},body:JSON.stringify({provider,url})});
  if(provider!==$('registered-provider').value||url!==$('registered-url').value.trim())throw Error('入力が変更されました');
  if(typeof d.channel_id==='string'&&(d.status==='API_VERIFIED'||d.status==='ID_EXTRACTED'))$('registered-id').value=d.channel_id;
  const profile=d.profile?.player;status.replaceChildren(text('span',d.status==='API_VERIFIED'?'公式APIでID確認済み':d.status==='ID_EXTRACTED'?'URLからID抽出（実在確認なし）':'公式ID確認保留'));
  if(d.profile?.status==='MATCH'&&profile&&typeof profile.name==='string'){status.append(text('span',' / 公開プレイヤー：'+profile.name+' ('+profile.id+')'));if(typeof profile.profile_hash==='string'&&/^#players\/[A-Z]{2}\/(pro|highlevel|streamer)\/[a-z0-9][a-z0-9_-]{0,47}$/.test(profile.profile_hash)){const a=text('a','プロフィールを開く');a.href='https://www.project-t-god.com/pc.html'+profile.profile_hash;a.target='_blank';a.rel='noopener noreferrer';status.append(' ',a);}}
  else if(d.profile?.status==='AMBIGUOUS')status.append(text('span',' / 公開プレイヤー重複・要確認'));
 }catch(e){status.textContent='照合保留：'+e.message;}finally{registeredBusy=false;button.disabled=false;$('registered-save').disabled=registeredRevision===null;}});
 $('registered-form').addEventListener('submit',async e=>{e.preventDefault();if(registeredBusy||registeredRevision===null)return;registeredBusy=true;$('registered-save').disabled=true;const revision=registeredRevision;registeredRevision=null;
  const row={provider:$('registered-provider').value,channel_id:$('registered-id').value.trim(),url:$('registered-url').value.trim(),candidate_id:$('registered-candidate').value.trim()||null,enabled:$('registered-enabled').checked};
  try{const d=await request(registeredPath,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':token},body:JSON.stringify({revision,row})});if(d.status!=='SAVED'||d.revision!==revision+1)throw Error('保存未確認');await readRegistered();registeredStatus('保存済み・取得は署名範囲内のみ');refreshNamed();}catch(e){registeredStatus('保存結果を確認できません。再送せず一覧を再取得してください。');}finally{registeredBusy=false;$('registered-save').disabled=registeredRevision===null;}
 });
 let enrollment=null;
 let namedVersion=null,namedBusy=false,restoredDraft=false,namedRows=[],namedPage=0,namedLoaded=false,namedEditing=null;
 const namedPath=registeredPath+'/named',namedStatus=s=>{$('named-status').textContent=s;};
 const draftKey='pt-live-named-reauth-v26', draftTTL=15*60*1000;
 function keepDraft(){
  const url=$('named-url').value, name=$('named-name').value;
  sessionStorage.setItem(draftKey,JSON.stringify({principal,url,name,at:Date.now()}));
 }
 function restoreDraft(){
  try{const raw=sessionStorage.getItem(draftKey);if(!raw)return false;sessionStorage.removeItem(draftKey);
   const d=JSON.parse(raw),age=Date.now()-d.at;
   if(d.principal!==principal||!Number.isSafeInteger(d.at)||age<0||age>draftTTL||typeof d.url!=='string'||d.url.length>2000||typeof d.name!=='string'||d.name.length>120)return false;
   $('named-url').value=d.url;$('named-name').value=d.name;return true;
  }catch(_){return false;}
 }
 function authRecovery(){
  const box=$('named-reauth');box.hidden=false;box.replaceChildren(text('p','認証が確認できませんでした。Google または Discord の同じアカウントで再ログインしてください。入力は保持し、戻った後に登録できます。'));
  for(const [provider,label] of [['google','Googleで再ログイン'],['discord','Discordで再ログイン']]){
   const button=text('button',label);button.type='button';button.className='btn';
   button.addEventListener('click',()=>{if(namedBusy||!authorized())return;try{keepDraft();location.assign(ctx.reauthUrl(provider));}catch(_){namedStatus('入力の保持に失敗しました。URLと登録名を控えてから再ログインしてください。');}});
   box.append(button);
  }
 }
 async function verifyPending(r){
  if(!current(r)||r.provider!=='twitch'||r.channel_id!==null||r.paused||!owner(r))return;
  const version=namedVersion;namedBusy=true;namedVersion=null;namedControls();let saved=false;
  try{
   namedStatus('公式IDを確認しています（許可・予算範囲内のみ）');
   const d=await request(registeredPath+'/promote',{method:'POST',body:JSON.stringify({...version,url:r.url})});
   if(d.status==='HOLD_PROVIDER'){
    held.add(r.url);await loadNamed();
    namedStatus('ID未取得。公式IDの該当なし・許可範囲外・利用上限・稼働条件のいずれかです。登録を保持しました。');return;
   }
   if(d.status!=='VERIFIED_DISABLED'||d.revision!==version.revision+1||d.named_revision!==version.named_revision||typeof d.channel_id!=='string'||!/^\d{1,30}$/.test(d.channel_id))throw Error('保存応答未確認');
   saved=true;await loadNamed();
   const found=namedRows.filter(v=>v.provider==='twitch'&&v.url===r.url);
   if(found.length!==1||found[0].channel_id!==d.channel_id||found[0].enabled!==false||found[0].display_name!==r.display_name||found[0].paused||owner(found[0])?.id!==owner(r)?.id)throw Error('保存後照合不一致');
   namedStatus('公式ID確認・登録完了。掲載設定は停止のままです。取得は正式許可範囲内のみ。');
  }catch(e){
   namedVersion=null;
   namedStatus(saved?'保存応答確認済み・一覧照合未完了。再取得してください。':e.code===400||e.code===409?'登録・本人紐付け・台帳競合を確認してください。':'確認結果未確定。再送せず一覧を再取得してください。');
   if(!saved&&(e.code===401||e.code===403))authRecovery();
  }finally{namedBusy=false;namedControls();}
 }
 async function changePending(r,newUrl=null){
  if(namedBusy||registeredBusy||busy||namedVersion===null||r.channel_id!==null||!authorized())return;
  const version=namedVersion,enabled=newUrl===null?!!r.paused:false;
  if(newUrl!==null&&(!channelKey(r.provider,newUrl)||r.paused)){namedStatus('同一サービスの確認可能なURLを指定してください。');return;}
  namedBusy=true;namedVersion=null;namedControls();let saved=false;
  try{
   const d=await request(registeredPath+'/pending-status',{method:'POST',body:JSON.stringify({...version,url:r.url,enabled,new_url:newUrl})});
   if(d.status!=='SAVED'||d.revision!==version.revision||d.named_revision!==version.named_revision+(newUrl===null?1:2))throw Error('保存応答未確認');
   saved=true;await loadNamed();
   const old=namedRows.find(v=>v.provider===r.provider&&v.url===r.url&&v.channel_id===null);
   if(!old||old.paused!==!enabled||old.display_name!==r.display_name)throw Error('旧登録の照合不一致');
   if(newUrl!==null&&!namedRows.some(v=>v.provider===r.provider&&v.url===newUrl&&v.channel_id===null&&v.paused===false&&v.display_name===r.display_name))throw Error('新登録の照合不一致');
   if(newUrl!==null){editMode(null);namedStatus('新URLを確認待ちで追加・旧URLを停止しました。');}
   else namedStatus(enabled?'ID確認待ちに戻しました（配信取得は開始しません）':'未確認チャンネルを停止しました（登録保持）');
  }catch(e){
   namedVersion=null;
   namedStatus(saved?'保存応答確認済み・一覧照合未完了。再取得してください。':e.code===400||e.code===409?'URL・本人紐付け・台帳競合を確認してください。変更結果は一覧で確認してください。':'保存結果未確認。再送せず一覧を再取得してください。');
   if(!saved&&(e.code===401||e.code===403))authRecovery();
  }finally{namedBusy=false;namedControls();}
 }
 async function setRowEnabled(r){
  if(namedBusy||registeredBusy||busy||namedVersion===null||r.channel_id===null||!authorized())return;
  const revision=namedVersion.revision;const enabled=!r.enabled;
  namedBusy=true;namedVersion=null;namedControls();let saved=false;
  try{
   const d=await request(registeredPath+'/status',{method:'POST',body:JSON.stringify({revision,provider:r.provider,channel_id:r.channel_id,enabled})});
   if(d.status!=='SAVED'||d.revision!==revision+1)throw Error('保存応答未確認');
   saved=true;await loadNamed();
   const current=namedRows.find(v=>v.provider===r.provider&&v.channel_id===r.channel_id);
   if(!current||current.enabled!==enabled||current.url!==r.url||(enabled&&r.provider==='twitch'&&(current.paused||owner(current)?.id!==owner(r)?.id)))throw Error('保存後照合不一致');
   namedStatus(enabled?'掲載設定をオンにしました。監視対象で配信中の場合に限り表示されます。':'掲載設定を停止しました（登録データは保持）');
   if($('details').open)await refreshRegistered();
  }catch(e){
   namedVersion=null;
   namedStatus(saved?'保存応答確認済み・一覧照合未完了。再取得してください。':e.code===409?'台帳競合またはID重複。再取得して確認してください。':'停止・復元結果未確認。再送せず一覧を再取得してください。');
   if(!saved&&(e.code===401||e.code===403))authRecovery();
  }finally{namedBusy=false;namedControls();}
 }
 const providerLabel=p=>({twitch:'Twitch',youtube:'YouTube',chzzk:'CHZZK'}[p]||p);
 const rowState=r=>r.paused?'disabled':r.channel_id===null?'pending':r.enabled?'enabled':'disabled';
 const rowLabel=r=>r.display_name??r.channel_id??'未設定';
 // ID resolution stays on the existing, authenticated admin routes. The browser
 // never supplies a candidate ID to /promote and never grants monitoring rights.
 const review=document.createElement('dialog'), panel=text('div',''), note=text('div','');
 const tools=text('div',''), reviewHead=text('div',''), reviewContent=text('div','');
 const reviewTitle=text('h3','掲載までの手順');
 let reviewing=null, lastButton=null, reviewBusy=false;
 const held=new Set();
 function btn(label,action,primary=false){
  const b=text('button',label);b.type='button';b.className=primary?'btn primary':'btn';
  b.addEventListener('click',action);return b;
 }
 function group(...items){const g=text('div','');g.className='ptla-tools';g.append(...items);return g;}
 function message(value,tone='note'){
  note.dataset.tone=tone;note.textContent=value;
  if(value&&review.open)note.scrollIntoView({block:'nearest'});
 }
 function filterPending(provider){
  $('named-search').value='';$('named-filter').value=provider;$('named-state').value=provider?'pending':'';
  namedPage=0;renderNamed();$('named-page').scrollIntoView({block:'center'});
 }
 const twitchFilter=btn('Twitch 未確認',()=>filterPending('twitch'));
 const youtubeFilter=btn('YouTube 保留',()=>filterPending('youtube'));
 const resetFilter=btn('全件表示',()=>filterPending(''));
 const closeReview=btn('閉じる',()=>review.close());
 function prepareReview(){
  const css=text('style',`
#secLive dialog .ptla-owner-check{display:flex;gap:.6rem;align-items:flex-start;line-height:1.6;margin:1rem 0;cursor:pointer}
dialog .ptla-owner-check input[type=checkbox]{width:1.2rem;height:1.2rem;flex:none;margin:.25rem 0}
.ptla-enroll-info{line-height:1.55;overflow-wrap:anywhere;padding:.6rem .8rem;border-inline-start:3px solid currentColor}
/* LIVE ID review. Styles stay inside the existing admin tab. */
#secLive .ptla-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}
#secLive .ptla-tools .btn{min-height:38px;font-size:13px;white-space:normal}
#secLive .ptla-tools .btn[aria-pressed=true]{border-color:var(--accent);color:var(--accent);background:var(--panel2)}
#secLive .ptla-tools .ptla-review-pick{font-variant-numeric:tabular-nums}
#secLive .ptla-table th:nth-child(1){width:37%}
#secLive .ptla-table th:nth-child(2){width:12%}
#secLive .ptla-table th:nth-child(3){width:24%}
#secLive .ptla-table th:nth-child(4){width:27%}
#secLive .ptla-row-actions .btn{font-size:12px;white-space:normal}
#secLive .ptla-table td{white-space:normal;overflow-wrap:anywhere}
#secLive .ptla-state strong{display:block;font-size:13px}
#secLive .ptla-state small{display:block;color:var(--sub);line-height:1.55;margin-top:3px;font-size:12px}
#secLive .ptla-state[data-state=waiting]{color:var(--sub)}
#secLive .ptla-id-dialog{width:min(560px,calc(100vw - 24px));max-width:100%;max-height:88vh;max-height:88dvh;color:var(--text);background:var(--panel);border:1px solid var(--line);border-radius:14px;box-shadow:0 12px 60px #0007;padding:0;overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere}
#secLive .ptla-id-dialog::backdrop{background:rgb(3 6 16 / 75%)}
#secLive .ptla-id-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 18px;background:var(--panel);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:2}
#secLive .ptla-id-top h3{font-size:17px;margin:0}
#secLive .ptla-id-top .btn{flex:none;min-height:36px}
#secLive .ptla-id-content{padding:16px 18px 20px}
#secLive .ptla-id-content p{margin:6px 0 12px}
#secLive .ptla-id-content .ptla-person{display:grid;gap:4px;background:var(--bg);padding:12px;border-radius:8px;margin-bottom:16px}
#secLive .ptla-id-content a{color:#96ceff;text-decoration:underline;overflow-wrap:anywhere}
#secLive .ptla-id-content h4{font-size:15px;margin:0 0 4px;color:var(--accent)}
#secLive .ptla-id-content .btn{min-height:40px;white-space:normal;overflow-wrap:anywhere;max-width:100%}
#secLive .ptla-id-content .btn.primary{min-height:44px}
#secLive .ptla-live-only .btn{width:100%;font-weight:700;margin:0}
#secLive .ptla-live-only+small{display:block;line-height:1.5;margin-top:10px;color:var(--sub)}
#secLive .ptla-id-content label.ptla-owner-check{display:flex;align-items:flex-start;gap:10px;padding:12px;border:1px solid var(--line);border-radius:8px}
#secLive .ptla-id-content label.ptla-owner-check:has(:checked){border-color:var(--accent)}
#secLive .ptla-id-content label{display:grid;gap:6px;margin:10px 0 6px;font-size:13px}
#secLive .ptla-id-content :is(select,input[type=search],textarea){color:var(--text);background:var(--bg);border:1px solid var(--line);border-radius:7px;padding:8px;min-height:40px;display:block;min-width:0;width:100%;font:inherit}
#secLive .ptla-id-content label.ptla-confirm{display:flex;align-items:flex-start;gap:8px;font-size:14px}
#secLive .ptla-id-content input[type=checkbox]{width:18px;height:18px;flex:none}
#secLive .ptla-h06{margin:0;padding:0;list-style:none}
#secLive .ptla-h06 li{display:grid;gap:4px;border-top:1px solid var(--line);padding:12px 0}
#secLive .ptla-h06 strong{font-size:14px;color:var(--text)}
#secLive .ptla-h06 time,#secLive .ptla-h06 small,#secLive .ptla-h06-note{font-size:12px;line-height:1.65;font-variant-numeric:tabular-nums;color:var(--sub)}
#secLive .ptla-h06 li[data-kind=published] strong{color:var(--ok,#7de5aa)}
#secLive .ptla-h06 li[data-kind=pending] strong{color:var(--accent,#f6d069)}
#secLive .ptla-h06-summary{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 14px}
#secLive .ptla-h06-summary button{flex:1 1 auto;margin:0}
#secLive .ptla-h06-summary button[aria-pressed=true]{border-color:var(--accent);color:var(--accent)}

#secLive .ptla-id-content details{margin-top:14px;padding-top:10px;border-top:1px solid var(--line)}
#secLive .ptla-id-content summary{cursor:pointer;font-weight:bold;padding:6px 0}
#secLive .ptla-id-content [role=status]:not(:empty){padding:10px 12px;border-left:3px solid var(--accent);background:var(--bg);border-radius:4px;margin:14px 0 0;white-space:pre-line}
#secLive .ptla-id-content [data-tone=ok]{border-color:var(--ok)}
#secLive .ptla-id-content [data-tone=error]{border-color:var(--ng)}
#secLive :is(.ptla-id-dialog,.ptla-tools,.ptla-table) :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
@media(max-width:700px){
 #secLive .ptla-table td:nth-child(4){grid-column:1/-1;grid-row:auto;display:flex;flex-wrap:wrap;gap:6px}
 #secLive .ptla-table td:nth-child(3){grid-column:1/-1}
 #secLive .ptla-row-actions .btn{margin:0;min-height:40px;flex:1 0 auto}
 #secLive .ptla-id-content{padding:14px}
 #secLive .ptla-tools .btn{flex:1 1 auto;min-height:42px}
 #secLive .ptla-id-content :is(select,input[type=search],textarea){font-size:16px}
}

  `);
  tools.className='ptla-tools';tools.id='ptla-review-tools';tools.setAttribute('role','group');tools.setAttribute('aria-label','ID未確認の絞り込み');
  tools.append(twitchFilter,youtubeFilter,resetFilter);
  for(const b of tools.children){b.disabled=true;b.setAttribute('aria-pressed','false');}
  const pending=$('named-state').querySelector('option[value="pending"]');
  if(pending)pending.textContent='ID未取得';
  $('count-pending').after(tools);
  review.className='ptla-id-dialog';review.id='ptla-review-dialog';reviewTitle.id='ptla-review-title';
  reviewTitle.tabIndex=-1;review.setAttribute('aria-labelledby',reviewTitle.id);
  reviewHead.className='ptla-id-top';reviewHead.append(reviewTitle,closeReview);
  reviewContent.className='ptla-id-content';note.setAttribute('role','status');note.setAttribute('aria-atomic','true');
  reviewContent.append(panel,note);review.append(reviewHead,reviewContent);root.append(css,review);
  review.addEventListener('cancel',e=>{if(reviewBusy)e.preventDefault();});
  review.addEventListener('close',()=>{reviewing=null;panel.replaceChildren();message('');
   if(!lastButton?.isConnected||lastButton.disabled)$('named-reload').focus();lastButton=null;});
 }
 function updateFilters(q,provider,state){
  const count=p=>namedRows.filter(r=>r.provider===p&&rowState(r)==='pending').length;
  twitchFilter.textContent='Twitch 未確認 '+count('twitch')+'件';
  youtubeFilter.textContent='YouTube 保留 '+count('youtube')+'件';
  for(const [b,p] of [[twitchFilter,'twitch'],[youtubeFilter,'youtube'],[resetFilter,'']]){
   b.disabled=false;b.setAttribute('aria-pressed',String(!q&&provider===p&&state===(p?'pending':'')));
  }
 }
 function owner(r){
  const p=r.profile?.player;
  return r.profile?.status==='MATCH'&&typeof p?.id==='string'&&/^[a-z0-9][a-z0-9_-]{0,47}$/.test(p.id)&&typeof p.name==='string'&&p.name.trim()?p:null;
 }
 const enrollmentSummary=text('p','');
 enrollmentSummary.setAttribute('role','status');
 enrollmentSummary.className='ptla-enroll-info';
 const autoHelp={
  NO_MONITOR:['監視対象外','設定は保存されています。現行の監視許可または有効な照合記録を確認できないため、配信を取得していません。'],
  PRIOR_REVIEW:['前回の照合を要確認','以前の照合結果を保護しています。本人の最新URLを確認してください。同じIDは自動で再取得しません。'],
  QUEUED:['照合予約済み','通常の配信確認後、通信枠に余裕があるときに照合します。再予約は不要です。'],
  CLAIMED:['処理中・結果待ち','送信準備を記録しました。表示が変わらない場合は管理記録を確認してください。再送はしません。'],
  UNCERTAIN:['照合結果が未確定','通信または本人情報を確認できませんでした。重複取得を避けるため自動再送を停止しました。'],
  NOT_FOUND:['公式IDが見つかりません','本人のチャンネルで最新のURLを確認してください。同じURLは自動で再取得しません。'],
  REVIEW:['照合結果を要確認','IDの重複、登録内容の変更、通信枠を確認してください。掲載は保留中です。'],
  ID_SAVED_OFF:['ID保存済み・要確認','登録の途中で処理が止まりました。管理記録と公開プロフィールの照合が必要です。'],
  SUSPENDED:['自動掲載を停止中','公開プロフィールと登録URL、掲載設定、監視許可を確認してください。'],
  CANCELLED:['予約を取り消しました','登録またはプロフィールの変更を検出し、照合前に停止しました。'],
  EXPIRED:['取得許可の期限切れ','古い予約を新しい許可に引き継いで送信することはありません。'],
  ACTIVE:['監視対象に追加済み','対象のゲームの配信を検出すると掲載し、終了を確認すると非表示にします。']
 };
 function trialOpen(e){
  return e?.trial07===true&&['READY','FULL'].includes(e.state)&&e.maximum===100&&
   e.trial_until===1798761600&&Number.isSafeInteger(e.available)&&e.available>=0&&e.available<=56&&
   Number.isSafeInteger(e.queued)&&e.queued>=0&&e.queued<=56&&e.live_only===true;
 }
 function enrollmentInfo(){
  const e=enrollment;
  if(!e)return '';
  if(trialOpen(e))return 'Twitch 試行中　監視上限100人 ／ 照合待ち '+e.queued+'人 ／ 新規予約可能 '+e.available+'人。'+
   '通常監視を優先し、通信枠に余裕があるときにまとめて照合します。2027年1月1日 午前9時（日本時間）に通常設定に戻ります。';
  if(e.state==='READY'&&[e.daily_left,e.total_left,e.maximum].every(Number.isSafeInteger))
   return 'Twitch 新規ID照合　今日の残り '+e.daily_left+'件（日本時間9時更新） ／ 許可期間の残り '+e.total_left+'件（予約 '+(e.queued||0)+'件） ／ 監視上限 '+e.maximum+'人';
  return ({NO_SCOPE:'新規IDの取得許可は0件です。監視対象を追加するには新しい署名付き許可が必要です。',
    FULL:'監視枠が上限です。新規の予約はできません。',FIXED:'新規IDの照合は事前に許可されたチャンネルに限ります。',
    INACTIVE:'自動照合は停止中です。定時処理の稼働状況を確認してください。'})[e.state]||'新規IDの取得許可を確認できません。自動照合は保留中です。';
 }
 function standaloneCandidate(r,scope=enrollment){
  return scope?.live_only===true&&r.provider==='twitch'&&!r.paused&&r.channel_id===null&&
   r.profile?.status==='NO_MATCH'&&r.profile.player===null&&channelKey('twitch',r.url)?.kind==='login';
 }
 function standaloneActive(r){return r.provider==='twitch'&&r.listing_mode==='LIVE_ONLY'&&!!r.channel_id;}
 function resumeStandalone(r,scope=enrollment){
  return standaloneActive(r)&&!r.enabled&&!r.paused&&r.auto_state==='SUSPENDED'&&
   scope?.live_only===true&&['READY','FULL'].includes(scope.state);
 }
 function canQueue(r){
  return r.provider==='twitch'&&!r.paused&&(!r.auto_state||['CANCELLED','EXPIRED'].includes(r.auto_state))&&r.channel_id===null&&(owner(r)||standaloneCandidate(r))&&
   enrollment?.state==='READY'&&(enrollment.trial07===true?trialOpen(enrollment)&&enrollment.available>0:
    Number.isSafeInteger(enrollment.total_left)&&enrollment.total_left>(enrollment.queued||0));
 }
 function explain(r){
  if(r.provider==='twitch'&&!r.paused&&Object.hasOwn(autoHelp,r.auto_state)){
   if(canQueue(r))return [autoHelp[r.auto_state][0],'送信前に停止しました。本人確認からやり直せます。','再確認して予約'];
   if(r.listing_mode==='LIVE_ONLY'){
    if(r.auto_state==='SUSPENDED')return ['LIVE掲載を停止中',r.enabled?'監視許可とチャンネルの登録内容を確認してください。':'登録内容は保存されています。',resumeStandalone(r)?'掲載を再開':'状況を見る'];
    if(r.auto_state==='ACTIVE')return ['監視対象に追加済み','鉄拳8の配信中だけLIVEに表示します。','監視の詳細'];
    if(r.auto_state==='ID_SAVED_OFF')return ['ID保存済み・要確認','公式IDと登録状態を確認してください。自動で再取得しません。','状況を見る'];
   }
   const [title,reason]=autoHelp[r.auto_state];
   return [title,reason,r.auto_state==='ACTIVE'?'監視の詳細':'状況を見る'];
  }
  if(r.paused)return ['停止中','登録は保持しています。',null];
  if(r.provider==='youtube')return [r.channel_id===null?'YouTubeのID未取得':r.enabled?'掲載設定オン':'停止中','YouTubeの配信取得は保留中です。','保留の理由'];
  if(r.channel_id!==null){
   if(r.enabled)return ['掲載設定オン','許可された配信中のチャンネルだけ表示します。',null];
   if(r.provider==='twitch')return ['ID登録済み・停止中','掲載設定がオフです。','掲載設定'];
   return ['停止中','ID登録済み',null];
  }
  if(r.provider!=='twitch')return ['ID未取得','公式チャンネルURLを確認してください。','手順を見る'];
  if(r.profile?.status==='NO_MATCH'){
   if(canQueue(r))return ['チャンネル確認待ち','プレイヤー登録は不要です。','LIVEだけに掲載'];
   if(enrollment?.live_only)return ['照合枠の空き待ち','登録済みです。枠が空いてから予約してください。','状況を見る'];
   return ['プロフィール未連携','LIVE単独掲載の許可を確認できません。','掲載方法を見る'];
  }
  if(r.profile?.status==='AMBIGUOUS')return ['プロフィール重複','同じURLが複数人に登録されています。','重複を確認'];
  if(!owner(r))return ['プロフィール確認不可','公開情報を読み直してください。','再読込'];
  if(canQueue(r))return ['本人の確認待ち','公開プロフィールと一致しました。','自動掲載を設定'];
  if(enrollment&&enrollment.state!=='FIXED')return ['公式IDの取得待ち',enrollment.state==='READY'?'許可期間の取得枠は予約済み、または使用済みです。':enrollmentInfo(),'理由を見る'];
  if(held.has(r.url))return ['ID照合を保留','取得許可・登録URLを確認してください。','解決手順'];
  return ['公式ID未取得','プロフィール連携済み','IDを確認'];
 }
 // Snapshot attached to the normal administrator read. No fetch, retry, export or persistent cache.
 let historyView=null, historyDeadline=0, historyTimer=0, historyOpen=false;
 const isHistoryRow=r=>standaloneActive(r)&&r.auto_state==='ACTIVE'&&r.enabled===true&&!r.paused;
 const posInt=n=>Number.isSafeInteger(n)&&n>0&&n<4102444800;
 const clockJst=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 function forgetHistory(){
  clearTimeout(historyTimer);historyTimer=0;historyView=null;historyDeadline=0;
  if(historyOpen){
   historyOpen=false;
   panel.replaceChildren();
   if(review.open)review.close();
  }
 }
 function useHistory(d,began){
  if(!authorized()||document.hidden||d?.schema!==6||!posInt(d.at)||!posInt(d.until)||d.until<=d.at||d.until-d.at>120||
     !d.rows||typeof d.rows!=='object'||Array.isArray(d.rows)||Object.keys(d.rows).length>56)return;
  const ttl=(d.until-d.at)*1000-(performance.now()-began);
  if(ttl<=0)return;
  const parsed=new Map();
  for(const [cid,pair] of Object.entries(d.rows)){
   const r=namedRows.find(v=>v.channel_id===cid&&isHistoryRow(v));
   if(!r||!/^[1-9][0-9]{0,29}$/.test(cid)||!Array.isArray(pair)||pair.length!==2||pair[0]!==r.revision||
      !Number.isSafeInteger(pair[0])||pair[0]<1||!Array.isArray(pair[1])||pair[1].length>20)return;
   let prev=d.at+1;
   for(const row of pair[1]){
    if(!Array.isArray(row)||row.length!==4)return;
    const [t,sent,stream,start]=row;
    if(!posInt(t)||t>=prev||d.at-t>=604800||
       (sent!==null&&(!posInt(sent)||sent<t||sent> d.at||sent-t>=600))||
       (stream===null?start!==null:(typeof stream!=='string'||!/^[1-9][0-9]{0,29}$/.test(stream)||!posInt(start)||start>t)))return;
    prev=t;
   }
   parsed.set(r,pair[1]);
  }
  historyView={at:d.at,rows:parsed};historyDeadline=performance.now()+ttl;
  historyTimer=setTimeout(forgetHistory,ttl);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)forgetHistory();});
 window.addEventListener('pagehide',forgetHistory);
 window.addEventListener('hashchange',()=>{if(!authorized())forgetHistory();});
 new MutationObserver(()=>{if(root.hidden||!authorized())forgetHistory();}).observe(root,{attributes:true,attributeFilter:['hidden','class','style']});
 review.addEventListener('close',()=>{historyOpen=false;});
 function showHistory(r,b){
  if(!current(r)||!isHistoryRow(r)||reviewBusy||review.open)return;
  if(performance.now()>=historyDeadline||document.hidden)forgetHistory();
  lastButton=b;reviewing=r;historyOpen=true;message('');reviewTitle.textContent='掲載履歴';
  const name=text('div','');name.className='ptla-person';
  name.append(text('strong',rowLabel(r)),text('span','Twitch　／　LIVEのみ'));
  panel.replaceChildren(name);
  const list=historyView?.rows.get(r);
  if(!list){
   panel.append(text('p','履歴を確認できません。管理画面の登録一覧を読み直してください。保存が保留中の場合は、次の正常な監視をお待ちください。'));
  }else if(!list.length){
   panel.append(text('p','まだ保存された観測はありません。監視に追加された後の記録から表示します。'));
  }else{
   const stamp=t=>clockJst.format(new Date(t*1000));
   const info=text('p','日本時間　'+stamp(historyView.at)+' 時点・直近'+list.length+'回');
   info.className='ptla-h06-note';
   const explanation=text('p','掲載は公開一覧の送信を確認した記録です。非掲載だけでは配信終了と判定しません。');
   const rows=text('ol','');rows.className='ptla-h06';
   const help=text('p','');help.setAttribute('role','status');help.hidden=true;
   const tabs=text('div','');tabs.className='ptla-h06-summary';
   const all=btn('すべて '+list.length+'件',()=>draw(false));
   const posted=btn('掲載のみ '+list.filter(x=>x[1]&&x[2]).length+'件',()=>draw(true));
   tabs.append(all,posted);
   function draw(filter){
    if(!current(r)||document.hidden||!historyView||performance.now()>=historyDeadline){forgetHistory();return;}
    all.setAttribute('aria-pressed',String(!filter));posted.setAttribute('aria-pressed',String(filter));
    const items=[];
    for(const [t,sent,stream,start] of list){
     if(filter&&!(sent&&stream))continue;
     const li=text('li',''),time=text('time',stamp(t)+'　通常監視');
     time.dateTime=new Date(t*1000).toISOString();
     li.dataset.kind=sent&&stream?'published':sent?'missing':'pending';
     const state=sent?(stream?'公開一覧に掲載':'一覧に非掲載・終了未確認'):(stream?'鉄拳8を検出・掲載未確認':'掲載状況は未確認');
     li.append(time,text('strong',state));
     if(start)li.append(text('small','配信開始 '+stamp(start)+' ／ 配信ID '+stream));
     li.append(text('small',sent?'一覧送信 '+stamp(sent):'この観測の一覧送信は確認できません。'));
     items.push(li);
    }
    rows.replaceChildren(...items);help.hidden=!!items.length;
    help.textContent=items.length?'':'この期間に掲載を確認した記録はありません。';
   }
   panel.append(info,explanation,tabs,help,rows);draw(false);
  }
  review.showModal();review.scrollTop=0;reviewTitle.focus();
 }

 function addRowControls(td,r,action){
  if(isHistoryRow(r)){
   const openHistory=btn('掲載履歴',()=>showHistory(r,openHistory));
   openHistory.dataset.review='1';openHistory.disabled=namedBusy||!namedVersion;td.append(openHistory);
  }
  if(action){
   const open=btn(action,()=>openReview(r,open),r.provider==='twitch');
   open.dataset.review='1';open.disabled=namedBusy||!namedVersion;td.append(open);
  }
  td.append(btn('編集',()=>{if(namedBusy||!authorized())return;editMode(r);$('named-name').focus();}));
  if(r.channel_id===null||!r.paused){
   if(r.channel_id!==null&&r.provider==='twitch'&&!r.enabled)return;
   td.append(btn(r.channel_id===null?(r.paused?'確認対象に戻す':'停止'):(r.enabled?'停止':'復元'),
    ()=>r.channel_id===null?changePending(r):setRowEnabled(r)));
  }
 }
 function current(r){return authorized()&&namedVersion!==null&&namedRows.includes(r)&&!namedBusy&&!busy&&!registeredBusy;}
 function openReview(r,trigger){
  if(!current(r)||review.open||reviewBusy)return;
  lastButton=trigger;showReview(r);review.showModal();reviewTitle.focus();
 }
 function goTab(tab){
  if(!authorized()||reviewBusy)return;
  const target=document.querySelector('#tabs button[data-tab="'+tab+'"]');
  if(!target||target.disabled||target.hidden){message('上部の管理メニューから開いてください。');return;}
  review.close();target.click();target.focus();
 }
 function more(label,...items){const el=text('details','');el.append(text('summary',label),...items);return el;}
 function panelLink(r){
  const box=text('div','');box.className='ptla-person';box.append(text('strong',rowLabel(r)+'　/　'+providerLabel(r.provider)));
  const key=channelKey(r.provider,r.url);
  if(key){const a=text('a',key.url+' ↗');a.href=key.url;a.target='_blank';a.rel='noopener noreferrer';box.append(a);}
  else box.append(text('span',r.url));
  if(key&&r.provider==='twitch'){
   const copy=btn('URLをコピー',async()=>{
    try{await navigator.clipboard.writeText(key.url);copy.textContent='コピーしました';}
    catch(_){const f=document.createElement('input');f.readOnly=true;f.value=key.url;f.setAttribute('aria-label','コピー用URL');copy.replaceWith(f);f.focus();f.select();}
   });
   box.append(group(copy));
  }
  if(standaloneActive(r))box.append(text('span','LIVEのみ・プロフィールリンクなし'));
  else if(owner(r))box.append(text('span','公開プレイヤー　'+owner(r).name+' （'+owner(r).id+'）'));
  if(r.channel_id)box.append(text('span','登録ID　'+r.channel_id));
  return box;
 }
 function requestInfo(r){
  const data=text('textarea','');data.readOnly=true;data.rows=5;data.setAttribute('aria-label','監視許可の確認用メモ');
  data.value=['PROJECT T LIVE　Twitch '+(r.channel_id?'監視対象の確認':'公式ID取得対象の確認'),
   'チャンネル　'+r.url,'公開プレイヤー　'+owner(r).id,r.channel_id?'登録ID　'+r.channel_id:'公式ID　未取得',
   '登録版　'+namedVersion.revision+' / '+namedVersion.named_revision].join('\n');
  const copy=btn('確認用メモをコピー',async()=>{
   try{await navigator.clipboard.writeText(data.value);copy.textContent='コピーしました';}
   catch(_){data.focus();data.select();copy.textContent='選択した内容をコピーしてください';}
  });
  return more('取得許可を確認するには',text('p','登録だけでは監視対象に追加されません。許可外の場合は、管理者がこのURLのID取得と確認後の監視を別途承認する必要があります。メモをコピーしても送信や許可の変更は行いません。'),data,group(copy));
 }
 function showReview(r){
  reviewing=r;message('');review.scrollTop=0;
  const [title,help]=explain(r);reviewTitle.textContent=title;panel.replaceChildren(panelLink(r));
  const players=btn('プレイヤー管理を開く',()=>goTab('players'));
  const reload=btn('登録状況を読み直す',()=>runReview(r,'reload'));
  if(r.paused){panel.append(text('p','停止中です。再開は一覧から行ってください。'));return;}
  if(r.provider==='youtube'){
   panel.append(text('p',r.channel_id?'YouTubeのIDは登録済みです。LIVEの自動取得は現在保留中です。':'YouTube LIVEの自動取得は現在保留中です。@ハンドルや旧形式のURLから公式IDを自動取得する処理は動いていません。'),
    text('p','登録内容は保持されています。取得の再開までこの画面での操作は不要です。'));return;
  }
  if(r.provider!=='twitch'){panel.append(text('p',help));return;}
  if(Object.hasOwn(autoHelp,r.auto_state)&&!canQueue(r)){
   panel.append(text('p',help),group(reload));
   if(resumeStandalone(r))panel.append(group(btn('LIVEの掲載を再開',()=>runReview(r,'enable'),true)));
   else if(!standaloneActive(r)&&r.auto_state==='SUSPENDED'&&r.channel_id&&!r.enabled&&owner(r))
    panel.append(group(btn('掲載を有効にする',()=>runReview(r,'enable'),true)));
   if(r.listing_mode!=='LIVE_ONLY'&&['SUSPENDED','NOT_FOUND','CANCELLED'].includes(r.auto_state))panel.append(group(players));
   return;
  }
  if(r.channel_id!==null){
   if(r.enabled){panel.append(text('p','掲載設定はオンです。許可されたチャンネルが対象のゲームを配信し、定時取得で検出されるとLIVEに表示されます。'));}
   else if(owner(r)){
    panel.append(text('p','上のチャンネルと公開プレイヤーを確認してください。掲載を有効にしても、監視許可の範囲と配信状況によっては表示されません。'),
     group(btn('掲載を有効にする',()=>runReview(r,'enable'),true)));
   }else panel.append(text('p','掲載の前に同じURLを本人の公開プロフィールに登録してください。'),group(players,reload));
   if(owner(r))panel.append(requestInfo(r));return;
  }
  if(r.profile?.status==='NO_MATCH'){
   if(canQueue(r)&&standaloneCandidate(r)){
    reviewTitle.textContent='LIVEだけに掲載';
    const check=document.createElement('input'),label=text('label','');
    const submit=btn('自動掲載を予約',()=>{
     if(check.checked&&standaloneCandidate(r)&&canQueue(r))runReview(r,'liveOnly');
    },true);
    check.type='checkbox';label.className='ptla-owner-check';
    submit.disabled=true;
    check.addEventListener('change',()=>{submit.disabled=!check.checked||reviewBusy;});
    label.append(check,text('span','上のURLが本人のTwitchチャンネルであることを確認しました'));
    const actions=group(submit);actions.classList.add('ptla-live-only');
    panel.append(text('h4','プレイヤー登録は不要です'),
     text('p','公式IDを照合し、鉄拳8の配信中だけ表示します。プロフィールは作成・変更・公開しません。'),
     label,actions);
    if(trialOpen(enrollment))panel.append(text('p',enrollmentInfo()));
    else if(!enrollment.daily_left)panel.append(text('p','本日の照合枠は使用済みです。予約後、日本時間の午前9時以降に順番に照合します。'));
    else panel.append(text('small','本日の照合枠は残り'+enrollment.daily_left+'件です。通常の配信確認後に順番に照合します。'));
   }else panel.append(text('p',help),group(reload));
   const extra=text('div',''),optional=more('プレイヤーにも連携する（任意）',extra);
   // A LIVE-only review never opens or reads the community draft.
   optional.addEventListener('toggle',()=>{
    if(!optional.open||extra.childElementCount||reviewing!==r)return;
    try{addDraftChoice(r,extra);}catch(_){extra.append(text('p','下書きを確認できません。プレイヤー管理で確認してください。'));}
    extra.append(group(players));
   });
   panel.append(optional);return;
  }
  if(!owner(r)){
   panel.append(text('p',r.profile?.status==='AMBIGUOUS'?'プレイヤー管理で上記URLを使っている人を調べ、本人だけに残してください。修正を公開してから読み直してください。':'公開情報の確認ができません。登録は保持しています。時間をおいて読み直してください。'),group(players,reload));return;
  }
  if(canQueue(r)){
   const check=document.createElement('input'),label=text('label','');
   check.type='checkbox';label.className='ptla-owner-check';
   const submit=btn('自動掲載を予約',()=>{if(check.checked&&canQueue(r))runReview(r,'enroll');},true);
   submit.disabled=true;check.addEventListener('change',()=>{submit.disabled=!check.checked||reviewBusy;});
   label.append(check,text('span','上のリンクが本人のチャンネルであることを確認し、公式IDが一致したら掲載を許可します。'));
   panel.append(text('h4','本人のチャンネルを確認'),text('p','リンク先と公開プレイヤーを確認してください。予約後は通常の配信確認に合わせて公式IDを取得します。対象ゲームの配信中だけ表示します。'),
    text('p',enrollmentInfo()),label,group(submit));
   if(!trialOpen(enrollment)&&!enrollment.daily_left)panel.append(text('p','今日の照合枠は残っていません。次の枠まで待機します。'));
   return;
  }
  if(enrollment&&enrollment.state!=='FIXED'){
   panel.append(text('p',help),text('p','登録内容は保存済みです。許可後にここで本人のチャンネルを確認してください。'),group(reload));return;
  }
  panel.append(text('h4','2　Twitchの公式IDを照合'),text('p','リンクからチャンネルを確認してください。照合に成功するとIDを保存し、続けて掲載設定を選べます。許可外の取得や自動再送は行いません。'));
  panel.append(text('p','照合の受付時間は日本時間の0時15分から22時30分までです。監視の許可が必要な場合は下の手順をご覧ください。'));
  if(held.has(r.url))panel.append(text('p','直前の照合でIDを取得できませんでした。URL・取得許可・通信上限・受付時間を確認し、条件が変わってから再度お試しください。'));
  panel.append(group(btn('公式IDを照合して保存',()=>runReview(r,'verify'),true),reload),requestInfo(r));
  const replace=btn('URLの修正へ',()=>{
   if(!current(r)||reviewBusy)return;
   if(namedEditing!==r&&($('named-url').value||$('named-name').value)){message('登録フォームに入力があります。保存またはキャンセルしてからやり直してください。');return;}
   review.close();editMode(r);$('pending-new-url').focus();
  });
  panel.append(more('改名などでURLが変わった場合',text('p','まずプレイヤー管理で旧URLを残し、同じ人に新しいTwitchのURLを追加して公開します。次にここから新URLを登録します。旧URLは停止して履歴を残します。'),group(players,replace)));
 }
 // A draft change is local. Use the community editor's lock, validation,
 // history and storage comparison. Never publish or overwrite a social link.
 function twitchLinks(p){
  const s=p.socials||{};
  return [s.twitch,...(s.others||[]).filter(x=>x.platform==='twitch').map(x=>x.url)].filter(Boolean);
 }
 function hasLink(p,key){return twitchLinks(p).some(url=>channelKey('twitch',url)?.key===key);}
 function addDraftChoice(r,panel){
  const cm=window.PTAdminCommunity, target=channelKey('twitch',r.url);
  const hint=text('p','');
  if(!cm?.getState||!cm?.replaceState||!cm?.sameStorage||!target||!cm.sameStorage()){
   panel.append(text('p','下書きの状態を確認できません。プレイヤー管理で本人の「SNS・配信サイト」に上記のURLを追加してください。'));return;
  }
  const snapshot=cm.getState(),list=snapshot.players.filter(p=>!p.hidden),original=JSON.stringify(snapshot);
  // The community editor may display the seed while retaining a damaged backup.
  // Never let an unrelated LIVE edit replace such a draft.
  try{
   const saved=localStorage.getItem('PROJECT_T_ADMIN_COMMUNITY_DRAFT_V1');
   if(saved!==null&&cm.validate(JSON.parse(saved)).length)throw Error('');
  }catch(_){panel.append(text('p','保存済みの下書きを確認できません。プレイヤー管理で復元または内容の確認を行ってください。'));return;}
  const normalize=s=>String(s).normalize('NFKC').trim().toLowerCase();
  const tokens=normalize(rowLabel(r)).split('/').map(v=>v.trim()).filter(Boolean);
  const attrs=p=>[p.name,p.id,...(p.aliases||[])].map(normalize);
  const rank=p=>attrs(p).some(v=>tokens.includes(v))?0:1;
  list.sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name,'ja'));
  const local=snapshot.players.filter(p=>hasLink(p,target.key));
  if(local.length){
   panel.append(text('p','同じURLが下書きにあります。対象は '+local.map(p=>p.name+'（'+p.id+'）').join('、')+' です。追加は行いません。余分なパラメータや重複を確認し、公開後に読み直してください。'),
    group(btn('公開画面で差分を確認',()=>goTab('publish'))));return;
  }
  const search=document.createElement('input'),pick=document.createElement('select'),check=document.createElement('input');
  search.type='search';search.placeholder='名前・別名・プレイヤーID';search.maxLength=120;
  const choices=text('label','プレイヤーを検索');choices.append(search);
  const label=text('label','連携するプレイヤー');label.append(pick);
  const notice=text('label','');notice.className='ptla-confirm';check.type='checkbox';
  notice.append(check,document.createTextNode('本人のチャンネルであることを確認しました'));
  const save=btn('下書きにURLを追加',async()=>{
   const id=pick.value;
   if(!id||!check.checked||!current(r)||reviewBusy)return;
   const selected=list.find(p=>p.id===id);
   if(!selected)return;
   reviewBusy=true;closeReview.disabled=true;panel.inert=true;message('公開情報と下書きを照合しています。');
   try{
    await ctx.refreshIdentity(principal);
    const pub=await request('/api/v1/community/published'),d=await request(namedPath);
    if(!current(r)||!sameRow(d,r)||!cm.sameStorage()||JSON.stringify(cm.getState())!==original)throw Error('');
    if(pub?.schema!==1||pub.published!==true||!Number.isSafeInteger(pub.version)||pub.version<1||pub.data?.schema!==1||!Array.isArray(pub.data.players))throw Error('');
    const published=pub.data.players,people=published.filter(p=>p.id===id);
    if(people.length!==1||people[0].name!==selected.name||people[0].hidden){
     message('選択した人が公開版と一致しません。プレイヤー管理で最新のプロフィールを確認してください。','error');return;
    }
    if(published.some(p=>hasLink(p,target.key))){
     message('公開版にも同じチャンネルがあります。URLの余分なパラメータや登録の重複を確認してください。追加は行いません。','error');return;
    }
    if(JSON.stringify(twitchLinks(people[0]))!==JSON.stringify(twitchLinks(selected))){
     message('公開中のTwitchリンクと下書きが異なります。既存リンクを保護するため、プレイヤー管理で差分を確認してください。','error');return;
    }
    const next=cm.getState(),p=next.players.find(v=>v.id===id),social=p.socials||(p.socials={});
    if(!social.twitch){social.twitch=target.url;social.twitch_verification='source-unverified';}
    else (social.others||(social.others=[])).push({platform:'twitch',label:'',url:target.url,verification:'source-unverified'});
    p.updatedAt=new Date().toISOString();
    if(cm.validate(next).length){message('下書きの入力内容やSNSの件数をプレイヤー管理で確認してください。保存していません。','error');return;}
    if(!await cm.replaceState(next,'LIVE管理からTwitchのURLを追加'))throw Error('');
    panel.replaceChildren(panelLink(r),text('h4','下書きに追加しました'),text('p',selected.name+' の公開前の変更です。「公開」でほかの変更も含めて差分を確認してください。公開後にLIVE管理へ戻ると連携状況を読み直します。'),
     group(btn('公開画面で差分を確認',()=>goTab('publish'),true)));
    message('この操作で公開・ID取得・掲載は行っていません。','ok');
   }catch(_){message('登録または下書きの状態を確認できません。再操作の前に一覧とプレイヤー管理を読み直してください。','error');}
   finally{reviewBusy=false;panel.inert=false;closeReview.disabled=false;}
  },true);
  const change=()=>{
   check.checked=false;save.disabled=true;const p=list.find(p=>p.id===pick.value);check.disabled=!p;
   hint.textContent=p?(p.name+' に '+target.url+' を追加します。'+(twitchLinks(p).length?'既存のTwitchリンクは残します。':'')):'候補にいない場合は上のURLをコピーし、「プレイヤー管理」→「新規登録」→「SNS・配信サイト」でTwitchを指定して保存・公開してください。';
  };
  function choose(){
   const q=normalize(search.value);pick.replaceChildren(new Option('本人を選択してください',''));
   for(const p of list)if(!q||attrs(p).some(v=>v.includes(q)))pick.add(new Option(p.name+'（'+p.id+'）',p.id));
   change();
  }
  search.addEventListener('input',choose);pick.addEventListener('change',change);
  check.addEventListener('change',()=>{save.disabled=!check.checked||!pick.value;});choose();
  panel.append(choices,label,hint,notice,group(save),text('p','保存先はこの端末の下書きです。公開後に公式IDを照合します。'));
 }
 function sameRow(d,r){
  if(!namedVersion||d.revision!==namedVersion.revision||d.named_revision!==namedVersion.named_revision||!Array.isArray(d.rows)||!Array.isArray(d.pending))return false;
  const a=[...d.rows,...d.pending].filter(x=>x.provider===r.provider&&x.url===r.url);
  const v=a[0];
  return a.length===1&&v.channel_id===r.channel_id&&v.display_name===r.display_name&&v.enabled===r.enabled&&!v.paused&&
   v.listing_mode===r.listing_mode&&v.auto_state===r.auto_state&&
   v.profile?.status===r.profile?.status&&owner(v)?.id===owner(r)?.id;
 }
 async function runReview(r,action){
  if(reviewBusy||reviewing!==r||!current(r)){if(!reviewBusy)message('最新の登録一覧を読み直してください。');return;}
  reviewBusy=true;closeReview.disabled=true;panel.inert=true;message('最新の登録を確認しています。');
  try{
   if(action==='reload'){
    await refreshNamed();
   }else{
    const snapshot=await request(namedPath);
    const only=action==='liveOnly',restoring=action==='enable'&&standaloneActive(r);
    const allowed=only?standaloneCandidate(r,snapshot.enrollment):
     restoring?resumeStandalone(r,snapshot.enrollment):!!owner(r);
    if(!current(r)||!sameRow(snapshot,r)||!allowed){
     namedVersion=null;namedControls();throw Error('');
    }
    if((action==='enroll'||only)&&canQueue(r)){
     if(snapshot.enrollment?.state!=='READY'||snapshot.pending.find(v=>v.url===r.url)?.auto_state!==r.auto_state)throw Error('');
     const version=namedVersion;
     namedBusy=true;namedVersion=null;namedControls();
     try{
      const result=await request(registeredPath+'/auto-enroll',{method:'POST',body:JSON.stringify({
       ...version,url:r.url,...(only?{mode:'LIVE_ONLY',confirm_channel:true}:{player_id:owner(r).id,confirm_owner:true})})});
      if(result.status!=='QUEUED'||result.revision!==version.revision||result.named_revision!==version.named_revision)throw Error('');
      await loadNamed();
      const fresh=namedRows.find(v=>v.provider==='twitch'&&v.url===r.url);
      if(!fresh||only!==(fresh.listing_mode==='LIVE_ONLY')||(!Object.hasOwn(autoHelp,fresh.auto_state)||['CANCELLED','EXPIRED'].includes(fresh.auto_state)))throw Error('');
      namedStatus('保存を確認しました。'+autoHelp[fresh.auto_state][0]);
     }catch(e){namedStatus('予約結果は未確認です。一覧更新で状態を確認してください。');throw e;}
     finally{namedBusy=false;namedControls();}
    }else if(action==='verify'&&r.channel_id===null){
     message('Twitchの公式IDを照合しています。');await verifyPending(r);
    }else if(action==='enable'&&!r.enabled&&typeof r.channel_id==='string'&&/^[0-9]{1,30}$/.test(r.channel_id)){
     message('掲載設定を保存しています。');await setRowEnabled(r);
    }else throw Error('');
   }
   const rows=namedRows.filter(x=>x.provider===r.provider&&x.url===r.url);
   if(!namedVersion||rows.length!==1){throw Error('');}
   const row=rows[0];
   if(action==='verify'&&row.channel_id!==null)held.delete(r.url);
   showReview(row);
   if(action==='reload')message('最新の登録を読み込みました。');
   else message($('named-status').textContent,row.channel_id!==null?'ok':'note');
   reviewTitle.focus({preventScroll:true});
  }catch(_){
   const info=$('named-status').textContent;
   panel.replaceChildren(panelLink(r),text('p','結果が確定するまで、同じ操作を繰り返さないでください。閉じて「一覧更新」で確認できます。'));
   message((/照合未完了|認証|未確認|再送|登録台帳の読込失敗|競合/.test(info)?info:'権限、登録またはプロフィールが変わった可能性があります。')+' 自動再送は行いません。','error');
  }finally{panel.inert=false;reviewBusy=false;closeReview.disabled=false;}
 }

 function editMode(r){
  namedEditing=r||null;
  $('pending-replace').hidden=!(r&&r.channel_id===null&&!r.paused&&r.profile?.status==='MATCH');$('pending-new-url').value='';
  $('form-title').textContent=r?'チャンネル編集':'チャンネル登録';
  $('named-save').textContent=r?'変更を保存':'登録する';
  $('named-cancel').hidden=!r;
  $('named-url').readOnly=!!r;
  $('named-url').value=r?r.url:'';
  $('named-name').value=r?(r.display_name??''):'';
 }
 function namedControls(){
  for(const id of ['named-url','named-name','named-reload','named-bulk','named-cancel','pending-new-url','pending-replace-save'])$(id).disabled=namedBusy;
  for(const b of root.querySelectorAll('[data-review]'))b.disabled=namedBusy||!namedVersion;
  $('named-save').disabled=namedBusy||namedVersion===null;$('pending-replace-save').disabled=namedBusy||namedVersion===null;
 }
 function renderNamed(){
  if(!namedLoaded)return;
  const q=$('named-search').value.trim().normalize('NFKC').toLowerCase(),provider=$('named-filter').value,state=$('named-state').value,sort=$('named-sort').value;
  updateFilters(q,provider,state);
  const size=[20,50,100].includes(Number($('named-size').value))?Number($('named-size').value):20;
  const rows=namedRows.filter(r=>(!provider||r.provider===provider)&&(!state||rowState(r)===state)&&(!q||[rowLabel(r),r.url,r.channel_id??''].some(v=>String(v).normalize('NFKC').toLowerCase().includes(q))));
  if(sort==='name'||sort==='provider')rows.sort((a,b)=>(sort==='provider'?String(a.provider).localeCompare(String(b.provider)):0)||String(rowLabel(a)).localeCompare(String(rowLabel(b)),'ja',{numeric:true,sensitivity:'base'})||String(a.url).localeCompare(String(b.url)));
  const pages=Math.max(1,Math.ceil(rows.length/size));namedPage=Math.max(0,Math.min(namedPage,pages-1));
  const offset=namedPage*size,visible=rows.slice(offset,offset+size);
  const nodes=visible.map(r=>{
   const tr=document.createElement('tr'),identity=document.createElement('td');
   identity.append(text('strong',rowLabel(r)));const url=text('span',r.url);url.className='ptla-url';identity.append(url);const profile=r.profile;const player=text('span',r.listing_mode==='LIVE_ONLY'?'LIVEのみ・プロフィールリンクなし':owner(r)?'公開プロフィール：'+profile.player.name:profile?.status==='AMBIGUOUS'?'公開プロフィール：重複・要確認':profile?.status==='HOLD_PUBLICATION'?'公開プロフィール：確認不能':standaloneCandidate(r)?'LIVE単独掲載に対応':'公開プロフィール：未紐付け');player.className='ptla-url';identity.append(player);
   const [title,detail,action]=explain(r),cell=text('td','');
   cell.append(text('strong',title),text('small',detail));cell.className='ptla-state';
   cell.dataset.state=(r.provider==='youtube'&&!r.paused)||(r.auto_state&&r.auto_state!=='ACTIVE')?'waiting':rowState(r);
   const td=text('td','');td.className='ptla-row-actions';addRowControls(td,r,action);
   tr.append(identity,text('td',providerLabel(r.provider)),cell,td);return tr;
  });
  if(!nodes.length){const tr=document.createElement('tr'),td=text('td','該当するチャンネルはありません');td.colSpan=4;tr.append(td);nodes.push(tr);}
  $('named-rows').replaceChildren(...nodes);
  $('named-page').textContent=(rows.length?offset+1+'–'+(offset+visible.length):'0')+' / '+rows.length+'件（全'+namedRows.length+'件）';
  $('named-pagenum').textContent=(namedPage+1)+' / '+pages;
  $('named-prev').disabled=namedPage===0;$('named-next').disabled=namedPage>=pages-1;
 }
 for(const id of ['named-search','named-filter','named-state','named-sort','named-size'])$(id).addEventListener(id==='named-search'?'input':'change',()=>{namedPage=0;renderNamed();});
 $('named-prev').addEventListener('click',()=>{namedPage--;renderNamed();});
 $('named-next').addEventListener('click',()=>{namedPage++;renderNamed();});
 $('named-cancel').addEventListener('click',()=>{if(!namedBusy)editMode(null);});
 $('pending-replace-save').addEventListener('click',()=>{if(namedEditing&&namedEditing.channel_id===null&&!namedEditing.paused){const u=$('pending-new-url').value.trim();if(u)return changePending(namedEditing,u);}});
 async function loadNamed(){
  forgetHistory();const began=performance.now();namedVersion=null;namedControls();const d=await request(namedPath);
  if(!Number.isSafeInteger(d.revision)||!Number.isSafeInteger(d.named_revision)||!Array.isArray(d.rows)||!Array.isArray(d.pending))throw Error('台帳応答');
  enrollment=d.enrollment||null;
  enrollmentSummary.textContent=enrollmentInfo();enrollmentSummary.hidden=!enrollment;
  tools.after(enrollmentSummary);
  namedRows=[...d.rows,...d.pending];namedLoaded=true;useHistory(d.live_history06,began);
  $('count-all').textContent=String(namedRows.length);
  for(const p of ['twitch','youtube','chzzk'])$('count-'+p).textContent=String(namedRows.filter(r=>r.provider===p).length);
  $('count-pending').textContent='ID未取得 '+namedRows.filter(r=>rowState(r)==='pending').length+'件 ／ 掲載設定有効 '+namedRows.filter(r=>rowState(r)==='enabled').length+'件 ／ 停止 '+namedRows.filter(r=>rowState(r)==='disabled').length+'件（実際の配信中件数ではありません）';
  renderNamed();namedVersion={revision:d.revision,named_revision:d.named_revision};
 }
 async function refreshNamed(){if(namedBusy)return;namedBusy=true;namedControls();try{await loadNamed();namedStatus(restoredDraft?'入力を復元しました。内容を確認して登録してください。':'登録 '+namedRows.length+'件');restoredDraft=false;}catch(e){namedStatus('登録台帳の読込失敗：'+e.message+'。登録一覧を再取得してください。');}finally{namedBusy=false;namedControls();}}
 $('named-reload').addEventListener('click',refreshNamed);
 $('named-form').addEventListener('submit',async e=>{e.preventDefault();if(namedBusy||namedVersion===null||!authorized())return;
  $('named-reauth').hidden=true;const rawUrl=$('named-url').value.trim();
  const url=/^https:\/\/(?:www\.)?twitch\.tv\/[A-Za-z0-9_]{1,25}\/?\?lang=[A-Za-z]{2,3}(?:-[A-Za-z]{2,4})?$/.test(rawUrl)?rawUrl.split('?')[0]:rawUrl,display_name=$('named-name').value.trim(),version=namedVersion;namedBusy=true;namedVersion=null;namedControls();let saved=false;
  try{const d=await request(namedPath,{method:'POST',body:JSON.stringify({...version,url,display_name})});
   if(!['SAVED','REGISTERED_PENDING_ID'].includes(d.status)||![version.revision,version.revision+1].includes(d.revision)||![version.named_revision,version.named_revision+1].includes(d.named_revision))throw Error('保存未確認');
   saved=true;editMode(null);await loadNamed();
   const next=namedRows.find(v=>v.provider==='twitch'&&v.url===url);
   if(next&&canQueue(next)&&d.status==='REGISTERED_PENDING_ID')
    setTimeout(()=>{if(current(next))openReview(next,$('named-reload'));},0);
   namedStatus(d.status==='SAVED'?'登録完了（取得・掲載は許可範囲内）':'登録しました。一覧からID未取得の理由と次の操作を確認してください。');if($('details').open)refreshRegistered();
  }catch(e){if(!saved&&(e.code===401||e.code===403)){namedStatus('登録は認証で拒否されました。入力は保持しています。');authRecovery();}else namedStatus(saved?'登録済み・一覧の再取得に失敗しました。':e.code===400?'URLまたは登録名を確認してください。':e.code===409?'台帳が更新されました。登録一覧を再取得してください。':'登録結果未確認。再送前に登録一覧を再取得してください。');}finally{namedBusy=false;namedControls();}
 });

 // Only explicitly published channel URLs. No provider calls or inferred channels.
 const providers=['twitch','youtube','chzzk'];
 const reservedTwitch=new Set('directory videos downloads settings subscriptions inventory search login signup wallet drops turbo store team friends p jobs about'.split(' '));
 const reservedYoutube=new Set('watch live shorts feed playlist results'.split(' '));
 function channelKey(provider,raw){
  if(typeof raw!=='string'||raw.length>2000)return null;
  raw=raw.trim();const m=/^https?:\/\/([^/?#]+)(\/[^?#]*)(?:\?([^#]*))?$/i.exec(raw);
  if(!m||/[\s\\]/.test(raw))return null;
  // Only known presentation/tracking parameters; never interpret video or redirect URLs as channels.
  if(m[3]&&!m[3].split('&').every(v=>/^(?:utm_[a-z_]+|lang|si|tt_content|tt_medium|feature)=[A-Za-z0-9_%+.-]*$/i.test(v)))return null;
  const host=m[1].toLowerCase();let path;
  try{path=decodeURIComponent(m[2]).replace(/\/+$/,'');}catch(_){return null;}
  if(/[\s\\?#\u0000-\u001f\u007f]/.test(path))return null;
  let v,kind,url;
  if(provider==='twitch'&&['twitch.tv','www.twitch.tv'].includes(host)){
   v=/^\/([A-Za-z0-9_]{1,25})$/.exec(path)?.[1]?.toLowerCase();if(!v||reservedTwitch.has(v))return null;
   kind='login';url='https://www.twitch.tv/'+v;
  }else if(provider==='youtube'&&['youtube.com','www.youtube.com'].includes(host)){
   if((v=/^\/channel\/(UC[A-Za-z0-9_-]{22})$/.exec(path)?.[1])){kind='id';url='https://www.youtube.com/channel/'+v;}
   else if((v=/^\/@([^/\\?#\s]{1,100})$/.exec(path)?.[1])){kind='handle';url='https://www.youtube.com/@'+encodeURIComponent(v);}
   else if(/^\/(?:c\/|user\/)?[A-Za-z0-9_-]{1,100}$/.test(path)&&!reservedYoutube.has(path.slice(1).toLowerCase())){kind='legacy';v=path;url='https://www.youtube.com'+path;}
   else return null;
  }else if(provider==='chzzk'&&host==='chzzk.naver.com'){
   v=/^\/(?:live\/)?([a-f0-9]{32})$/.exec(path)?.[1];if(!v)return null;
   kind='id';url='https://chzzk.naver.com/'+v;
  }else return null;
  return {provider,kind,key:provider+':'+kind+':'+v,url};
 }
 function planChannels(pub,registry){
  if(pub?.schema!==1||pub.published!==true||!Number.isSafeInteger(pub.version)||pub.version<1||pub.data?.schema!==1||!Array.isArray(pub.data.players)||pub.data.players.length>3000)throw Error('正式公開プレイヤー台帳を確認できません');
  const players=pub.data.players,ids=new Set(),links=new Map(),invalid=new Set(),missing=[],holds=[];
  for(const p of players){
   if(typeof p?.id!=='string'||!/^[a-z0-9][a-z0-9_-]{0,47}$/.test(p.id)||ids.has(p.id)||typeof p.name!=='string')throw Error('公開プレイヤー台帳の形式が不正です');
   ids.add(p.id);const name=p.name.trim(),soc=p.socials||{};let supplied=false;
   for(const provider of providers){
    const urls=[soc[provider],...(Array.isArray(soc.others)?soc.others.filter(x=>x?.platform===provider).map(x=>x.url):[])];
    for(const raw of urls){
     if(raw===undefined||raw===null||raw==='')continue;
     supplied=true;const c=channelKey(provider,raw);
     if(!c){holds.push({name,provider,reason:'URL形式要確認'});continue;}
     if(!name||name.length>120||/[\u0000-\u001f\u007f\ud800-\udfff]/u.test(name)){invalid.add(c.key);holds.push({name,provider,reason:'登録名要確認'});continue;}
     if(!links.has(c.key))links.set(c.key,{...c,owners:new Map()});
     links.get(c.key).owners.set(p.id,name);
    }
   }
   if(!supplied)missing.push(name);
  }
  const existing=new Map(),unknown=new Set(),counts=Object.fromEntries(providers.map(p=>[p,0])),todo=[],matchedBy=Object.fromEntries(providers.map(p=>[p,0]));
  for(const r of [...registry.rows,...registry.pending]){
   if(!providers.includes(r.provider))continue;
   const c=channelKey(r.provider,r.url);
   if(!c){unknown.add(r.provider);continue;}
   if(!existing.has(c.key))counts[r.provider]++;
   existing.set(c.key,r);
   // Existing official ID is also a known identity, even when its stored URL is a handle.
   if(r.provider==='youtube'&&typeof r.channel_id==='string'&&/^UC[A-Za-z0-9_-]{22}$/.test(r.channel_id))existing.set('youtube:id:'+r.channel_id,r);
  }
  for(const c of links.values()){
   const names=[...c.owners.values()];if(c.owners.size!==1||invalid.has(c.key)){holds.push({name:names.join(' / '),provider:c.provider,reason:'URL所有者重複'});continue;}
   if(existing.has(c.key)){matchedBy[c.provider]++;continue;}
   if(unknown.has(c.provider)){holds.push({name:names[0],provider:c.provider,reason:'既存URL形式要確認'});continue;}
   if(counts[c.provider]>=100){holds.push({name:names[0],provider:c.provider,reason:'サービス別100件上限'});continue;}
   counts[c.provider]++;todo.push({url:c.url,display_name:names[0],provider:c.provider,key:c.key,kind:c.kind});
  }
  return {todo,matchedBy,missing,holds,players:players.length,version:pub.version};
 }
 function bulkStatus(s){$('named-bulk-status').textContent=s;}
 $('named-bulk').addEventListener('click',async()=>{
  if(namedBusy||registeredBusy||busy||!authorized())return;
  namedBusy=true;namedVersion=null;namedControls();$('named-reauth').hidden=true;
  let saved=0,plan=null,inFlight=false;
  try{
   bulkStatus('正式公開プレイヤー台帳を照合しています…');
   const pub=await request('/api/v1/community/published');
   const reg=await request(namedPath);
   if(!Number.isSafeInteger(reg.revision)||!Number.isSafeInteger(reg.named_revision)||!Array.isArray(reg.rows)||!Array.isArray(reg.pending))throw Error('登録台帳応答');
   plan=planChannels(pub,reg);
   const holdList=$('named-bulk-holds');holdList.replaceChildren(...plan.holds.map(r=>text('li',r.name+' / '+r.provider+' / '+r.reason)),...plan.missing.map(n=>text('li',n+' / 配信チャンネルURLなし')));$('named-bulk-details').hidden=!(plan.holds.length||plan.missing.length);
   let version={revision:reg.revision,named_revision:reg.named_revision};
   for(const row of plan.todo){
    if(!authorized())throw Error('管理者画面を離れたため停止しました');
    bulkStatus('登録中 '+saved+'/'+plan.todo.length+'件（'+row.provider+'）');
    inFlight=true;
    const d=await request(namedPath,{method:'POST',body:JSON.stringify({...version,url:row.url,display_name:row.display_name})});
    if(d.status!==(row.kind==='id'?'SAVED':'REGISTERED_PENDING_ID')||d.revision!==version.revision+(row.kind==='id'?1:0)||d.named_revision!==version.named_revision+1)throw Error('保存応答が想定と異なります');
    version={revision:d.revision,named_revision:d.named_revision};saved++;inFlight=false;
   }
   await loadNamed();
   const persisted=new Map(namedRows.map(r=>[channelKey(r.provider,r.url)?.key,r.display_name]));
   if(plan.todo.some(r=>persisted.get(r.key)!==r.display_name))throw Error('保存後の一覧照合が不一致です');
   const detail=providers.map(p=>p+' 新規'+plan.todo.filter(r=>r.provider===p).length+'／既登録'+plan.matchedBy[p]).join('・');
   bulkStatus('一括登録完了：新規 '+saved+'件（'+detail+'）／保留 '+plan.holds.length+'件／URL未登録 '+plan.missing.length+'人（公開プレイヤー '+plan.players+'人・版 '+plan.version+'）。配信取得設定は変更していません。');
  }catch(e){
   if(e.code===401||e.code===403){authRecovery();}
   bulkStatus('一括登録停止：成功応答 '+saved+'件'+(plan?'／対象 '+plan.todo.length+'件':'')+'。'+(inFlight?'最後の登録結果は未確認です。':'')+(e.code===401||e.code===403?'再ログイン後に同じボタンを押すと既登録を除外して続行します。':'登録一覧を確認後、必要な場合のみ再実行してください。')+' '+e.message);
  }finally{namedBusy=false;namedControls();}
 });

 $('details').addEventListener('toggle',()=>{if($('details').open&&authorized()){refresh(0);refreshRegistered();}});
 prepareReview();controls();namedControls();restoredDraft=restoreDraft();
 enter=()=>{refreshNamed();if($('details').open){refresh(0);refreshRegistered();}};
 }
 return {mount,enter:()=>enter()};
})();
