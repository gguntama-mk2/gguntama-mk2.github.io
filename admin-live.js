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
   try{if(write&&path===base+'/registered/named'){await ctx.refreshIdentity(principal);if(!authorized())throw Error('管理者権限を確認してください');}const data=await ctx.api(path,write?{method:'POST',body:JSON.parse(options.body),retried:true}:{fresh:true});if(!authorized())throw Error('管理者権限を確認してください');return data;}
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
 let namedVersion=null,namedBusy=false,restoredDraft=false;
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
  const box=$('named-reauth');box.hidden=false;box.replaceChildren(text('p','管理者の登録には直近のログインが必要です。Google または Discord の同じアカウントで再ログインしてください。入力は保持し、戻った後に登録できます。'));
  for(const [provider,label] of [['google','Googleで再ログイン'],['discord','Discordで再ログイン']]){
   const button=text('button',label);button.type='button';button.className='btn';
   button.addEventListener('click',()=>{if(namedBusy||!authorized())return;try{keepDraft();location.assign(ctx.reauthUrl(provider));}catch(_){namedStatus('入力の保持に失敗しました。URLと登録名を控えてから再ログインしてください。');}});
   box.append(button);
  }
 }
 function namedControls(){for(const id of ['named-url','named-name','named-reload'])$(id).disabled=namedBusy;$('named-save').disabled=namedBusy||namedVersion===null;}
 async function loadNamed(){
  namedVersion=null;namedControls();const d=await request(namedPath);
  if(!Number.isSafeInteger(d.revision)||!Number.isSafeInteger(d.named_revision)||!Array.isArray(d.rows)||!Array.isArray(d.pending))throw Error('台帳応答');
  $('named-rows').replaceChildren(...[...d.rows,...d.pending].map(r=>{const tr=document.createElement('tr'),edit=text('button','編集');edit.type='button';edit.className='btn';edit.addEventListener('click',()=>{if(namedBusy||!authorized())return;$('named-url').value=r.url;$('named-name').value=r.display_name??'';$('named-url').focus();});const td=document.createElement('td');td.append(edit);tr.append(text('td',r.display_name??r.channel_id??'未設定'),text('td',r.url),text('td',r.channel_id===null?'登録済み・公式ID確認待ち':r.enabled?'登録済み・取得は許可範囲内のみ':'停止'),td);return tr;}));
  namedVersion={revision:d.revision,named_revision:d.named_revision};
 }
 async function refreshNamed(){if(namedBusy)return;namedBusy=true;namedControls();try{await loadNamed();namedStatus(restoredDraft?'入力を復元しました。内容を確認して登録してください。':'登録 '+$('named-rows').children.length+'件');restoredDraft=false;}catch(e){namedStatus('登録台帳の読込失敗：'+e.message+'。登録一覧を再取得してください。');}finally{namedBusy=false;namedControls();}}
 $('named-reload').addEventListener('click',refreshNamed);
 $('named-form').addEventListener('submit',async e=>{e.preventDefault();if(namedBusy||namedVersion===null||!authorized())return;
  $('named-reauth').hidden=true;const url=$('named-url').value.trim(),display_name=$('named-name').value.trim(),version=namedVersion;namedBusy=true;namedVersion=null;namedControls();let saved=false;
  try{const d=await request(namedPath,{method:'POST',body:JSON.stringify({...version,url,display_name})});
   if(!['SAVED','REGISTERED_PENDING_ID'].includes(d.status)||![version.revision,version.revision+1].includes(d.revision)||![version.named_revision,version.named_revision+1].includes(d.named_revision))throw Error('保存未確認');
   saved=true;$('named-url').value='';$('named-name').value='';await loadNamed();namedStatus(d.status==='SAVED'?'登録完了（取得・掲載は許可範囲内）':'登録完了（公式ID確認待ち・取得なし）');if($('details').open)refreshRegistered();
  }catch(e){if(!saved&&(e.code===401||e.code===403)){namedStatus('登録は認証で拒否されました。入力は保持しています。');authRecovery();}else namedStatus(saved?'登録済み・一覧の再取得に失敗しました。':e.code===400?'URLまたは登録名を確認してください。':e.code===409?'台帳が更新されました。登録一覧を再取得してください。':'登録結果未確認。再送前に登録一覧を再取得してください。');}finally{namedBusy=false;namedControls();}
 });
 $('details').addEventListener('toggle',()=>{if($('details').open&&authorized()){refresh(0);refreshRegistered();}});
 controls();namedControls();restoredDraft=restoreDraft();
 enter=()=>{refreshNamed();if($('details').open){refresh(0);refreshRegistered();}};
 }
 return {mount,enter:()=>enter()};
})();
