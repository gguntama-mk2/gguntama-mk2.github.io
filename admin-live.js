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
   try{if(write&&(path===base+'/registered/named'||path===base+'/registered/status'||path===base+'/registered/pending-status'||path===base+'/registered/promote')){await ctx.refreshIdentity(principal);if(!authorized())throw Error('管理者権限を確認してください');}const data=await ctx.api(path,write?{method:'POST',body:JSON.parse(options.body),retried:true}:{fresh:true});if(!authorized())throw Error('管理者権限を確認してください');return data;}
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
  if(namedBusy||registeredBusy||busy||namedVersion===null||r.provider!=='twitch'||r.channel_id!==null||r.paused||r.profile?.status!=='MATCH'||!authorized())return;
  const version=namedVersion;namedBusy=true;namedVersion=null;namedControls();let saved=false;
  try{
   namedStatus('公式IDを確認しています（許可・予算範囲内のみ）');
   const d=await request(registeredPath+'/promote',{method:'POST',body:JSON.stringify({...version,url:r.url})});
   if(d.status==='HOLD_PROVIDER'){await loadNamed();namedStatus('公式ID確認保留：取得許可・予算・稼働条件を確認してください。登録は保持しています。');return;}
   if(d.status!=='VERIFIED_DISABLED'||d.revision!==version.revision+1||d.named_revision!==version.named_revision||typeof d.channel_id!=='string'||!/^\d{1,30}$/.test(d.channel_id))throw Error('保存応答未確認');
   saved=true;await loadNamed();
   const found=namedRows.filter(v=>v.provider==='twitch'&&v.url===r.url);
   if(found.length!==1||found[0].channel_id!==d.channel_id||found[0].enabled!==false||found[0].display_name!==r.display_name)throw Error('保存後照合不一致');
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
   if(!current||current.enabled!==enabled||current.url!==r.url)throw Error('保存後照合不一致');
   namedStatus(enabled?'掲載設定を復元しました（実配信取得は正式許可範囲内のみ）':'掲載設定を停止しました（登録データは保持）');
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
  $('named-save').disabled=namedBusy||namedVersion===null;$('pending-replace-save').disabled=namedBusy||namedVersion===null;
 }
 function renderNamed(){
  if(!namedLoaded)return;
  const q=$('named-search').value.trim().normalize('NFKC').toLowerCase(),provider=$('named-filter').value,state=$('named-state').value,sort=$('named-sort').value;
  const size=[20,50,100].includes(Number($('named-size').value))?Number($('named-size').value):20;
  const rows=namedRows.filter(r=>(!provider||r.provider===provider)&&(!state||rowState(r)===state)&&(!q||[rowLabel(r),r.url,r.channel_id??''].some(v=>String(v).normalize('NFKC').toLowerCase().includes(q))));
  if(sort==='name'||sort==='provider')rows.sort((a,b)=>(sort==='provider'?String(a.provider).localeCompare(String(b.provider)):0)||String(rowLabel(a)).localeCompare(String(rowLabel(b)),'ja',{numeric:true,sensitivity:'base'})||String(a.url).localeCompare(String(b.url)));
  const pages=Math.max(1,Math.ceil(rows.length/size));namedPage=Math.max(0,Math.min(namedPage,pages-1));
  const offset=namedPage*size,visible=rows.slice(offset,offset+size);
  const nodes=visible.map(r=>{
   const tr=document.createElement('tr'),identity=document.createElement('td');
   identity.append(text('strong',rowLabel(r)));const url=text('span',r.url);url.className='ptla-url';identity.append(url);const profile=r.profile;const player=text('span',profile?.status==='MATCH'?'公開プロフィール：'+profile.player.name:profile?.status==='AMBIGUOUS'?'公開プロフィール：重複・要確認':profile?.status==='HOLD_PUBLICATION'?'公開プロフィール：確認不能':'公開プロフィール：未紐付け');player.className='ptla-url';identity.append(player);
   const state=rowState(r),cell=text('td',state==='pending'?'ID確認待ち':state==='enabled'?'掲載設定有効':r.paused&&r.channel_id!==null?'停止・要確認':'停止');cell.className='ptla-state';cell.dataset.state=state;
   const edit=text('button','編集');edit.type='button';edit.className='btn';edit.addEventListener('click',()=>{if(namedBusy||!authorized())return;editMode(r);$('named-name').focus();});
   const td=document.createElement('td');td.className='ptla-row-actions';td.append(edit);if(r.channel_id===null||!r.paused){const toggle=text('button',r.channel_id===null?(r.paused?'再開':'停止'):(r.enabled?'停止':'復元'));toggle.type='button';toggle.className='btn';toggle.addEventListener('click',()=>r.channel_id===null?changePending(r):setRowEnabled(r));td.append(toggle);}if(r.provider==='twitch'&&r.channel_id===null&&!r.paused&&r.profile?.status==='MATCH'){const verify=text('button','公式ID確認');verify.type='button';verify.className='btn';verify.addEventListener('click',()=>verifyPending(r));td.append(verify);}tr.append(identity,text('td',providerLabel(r.provider)),cell,td);return tr;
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
  namedVersion=null;namedControls();const d=await request(namedPath);
  if(!Number.isSafeInteger(d.revision)||!Number.isSafeInteger(d.named_revision)||!Array.isArray(d.rows)||!Array.isArray(d.pending))throw Error('台帳応答');
  namedRows=[...d.rows,...d.pending];namedLoaded=true;
  $('count-all').textContent=String(namedRows.length);
  for(const p of ['twitch','youtube','chzzk'])$('count-'+p).textContent=String(namedRows.filter(r=>r.provider===p).length);
  $('count-pending').textContent='公式ID確認待ち '+namedRows.filter(r=>rowState(r)==='pending').length+'件 ／ 掲載設定有効 '+namedRows.filter(r=>rowState(r)==='enabled').length+'件 ／ 停止 '+namedRows.filter(r=>rowState(r)==='disabled').length+'件（実際の配信中件数ではありません）';
  renderNamed();namedVersion={revision:d.revision,named_revision:d.named_revision};
 }
 async function refreshNamed(){if(namedBusy)return;namedBusy=true;namedControls();try{await loadNamed();namedStatus(restoredDraft?'入力を復元しました。内容を確認して登録してください。':'登録 '+namedRows.length+'件');restoredDraft=false;}catch(e){namedStatus('登録台帳の読込失敗：'+e.message+'。登録一覧を再取得してください。');}finally{namedBusy=false;namedControls();}}
 $('named-reload').addEventListener('click',refreshNamed);
 $('named-form').addEventListener('submit',async e=>{e.preventDefault();if(namedBusy||namedVersion===null||!authorized())return;
  $('named-reauth').hidden=true;const url=$('named-url').value.trim(),display_name=$('named-name').value.trim(),version=namedVersion;namedBusy=true;namedVersion=null;namedControls();let saved=false;
  try{const d=await request(namedPath,{method:'POST',body:JSON.stringify({...version,url,display_name})});
   if(!['SAVED','REGISTERED_PENDING_ID'].includes(d.status)||![version.revision,version.revision+1].includes(d.revision)||![version.named_revision,version.named_revision+1].includes(d.named_revision))throw Error('保存未確認');
   saved=true;editMode(null);await loadNamed();namedStatus(d.status==='SAVED'?'登録完了（取得・掲載は許可範囲内）':'登録完了（公式ID確認待ち・取得なし）');if($('details').open)refreshRegistered();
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
 controls();namedControls();restoredDraft=restoreDraft();
 enter=()=>{refreshNamed();if($('details').open){refresh(0);refreshRegistered();}};
 }
 return {mount,enter:()=>enter()};
})();
