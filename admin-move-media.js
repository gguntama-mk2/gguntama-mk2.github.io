/* PROJECT T authenticated administrator move-video registration.
   All authorization, CSRF, file validation and publication gates are server-side. */
(function(){
  "use strict";
  const API=location.hostname==="www.project-t-god.com"?"https://api.project-t-god.com":"";
  const make=(tag,text)=>{const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x;};
  const CHAR_RE=/^[a-z0-9][a-z0-9-]{0,47}$/;
  let registryItems=new Map(), registryReady=false;
  let host, csrf, catalogReady, characters=[], character, move, file, hit, notice, listing, uploadButton, busy=false, listSeq=0;
  // Only exact server-generated video paths for the displayed row may become links.
  function videoLink(cell,item,next=false){
    const char=item.character_id,k=item.site_k;
    let expected=null,raw=null;
    if(typeof char==="string" && CHAR_RE.test(char) && !/[^a-z0-9-]/.test(char) && Number.isSafeInteger(k) && k>=0 && k<=1000000){
      if(next){
        const draft=item.next_draft;
        if(draft && typeof draft.id==="string" && draft.id.length===36 && /^rev-[0-9a-f]{32}$/.test(draft.id)){
          expected="/api/v1/admin/move-media/"+char+"/"+k+"/next-asset/"+draft.id+"/video.mp4";
          raw=draft.video;
        }
      }else if(Number.isSafeInteger(item.revision) && item.revision>=1){
        expected="/api/v1/move-media/asset/"+char+"/"+k+"/video.mp4?v="+item.revision;
        raw=item.media && item.media.video;
      }
    }
    if(expected===null || typeof raw!=="string" || raw!==expected){
      cell.appendChild(make("span",next?"次版の動画URLが不正です":"動画URLが不正です"));
      return;
    }
    const a=make("a",next?"次版を確認（管理者のみ）":"動画を確認");
    a.href=API+expected;a.target="_blank";a.rel="noopener noreferrer";cell.appendChild(a);
  }
  function message(s,state){notice.textContent=s;notice.dataset.state=state||"neutral";}
  async function request(path,init={}){
    const headers={...(init.headers||{})};
    if(init.method==="POST")headers["X-CSRF-Token"]=csrf();
    const result=await fetch(API+path,{credentials:"include",...init,headers});
    const body=await result.json().catch(()=>null);
    if(!result.ok)throw Error(body&&typeof body.detail==="string"?body.detail:"HTTP "+result.status);
    if(!body || typeof body!=="object")throw Error("応答を確認できません。一覧で結果を確認してください。");
    return body;
  }
  function setCharacters(list){
    characters=Array.isArray(list)?list.filter(c=>c&&CHAR_RE.test(c.id)&&Array.isArray(c.moves)):[];
    if(!character)return;
    const prev=character.value;character.replaceChildren();
    for(const c of characters){const option=make("option",c.name+"（"+(c.en||c.id)+"）");option.value=c.id;character.appendChild(option);}
    if(characters.some(c=>c.id===prev))character.value=prev;
    else if(characters.some(c=>c.id==="bryan"))character.value="bryan";
    setMoves();
  }
  function setMoves(){
    const prevMove=move.value, prevName=move.selectedOptions[0] && move.selectedOptions[0].dataset.moveName;
    move.replaceChildren();
    const c=characters.find(x=>x.id===character.value);if(!c)return;
    c.moves.forEach((entry,index)=>{
      const k=Number.isSafeInteger(entry.k)?entry.k:index;
      const option=make("option",String(k)+" · "+entry.name);
      option.value=String(k);option.dataset.moveName=entry.name;move.appendChild(option);
    });
    if(Array.from(move.options).some(x=>x.value===prevMove && x.dataset.moveName===prevName))move.value=prevMove;
    else if (prevMove && file && file.files.length) { move.selectedIndex=-1; message("技表が更新されました。動画を付ける技を選び直してください。","error"); }
    else if(c.id==="bryan"&&Array.from(move.options).some(x=>x.value==="2"))move.value="2";
  }
  async function refresh(){
    const seq=++listSeq;
    registryReady=false;
    const data=await request("/api/v1/admin/move-media",{cache:"no-store"});
    if(seq!==listSeq)return;
    if(!Array.isArray(data.entries))throw Error("一覧の応答が不正です。");
    registryItems=new Map(data.entries.map(x=>[x.character_id+"/"+x.site_k,x]));
    registryReady=true;
    listing.replaceChildren();
    if(!data.entries||!data.entries.length){listing.appendChild(make("p","登録済みの動画はありません。"));return;}
    const table=make("table"),thead=make("thead"),tbody=make("tbody"),h=make("tr");table.className="pt-mobile-table";
    for(const col of ["キャラクター","技名 / k","状態","確認","操作"])h.appendChild(make("th",col));
    thead.appendChild(h);table.append(thead,tbody);
    for(const item of data.entries){
      const row=make("tr");
      row.appendChild(make("td",item.character_id));
      const curMove=((characters.find(x=>x.id===item.character_id)||{moves:[]}).moves.find(x=>x.k===item.site_k))||null;
      row.appendChild(make("td",(curMove?curMove.name:item.move_name)+" / "+item.site_k+(curMove&&curMove.name!==item.move_name?"（登録時の名前：" +item.move_name+"）":"")));
      row.appendChild(make("td",item.status==="published"?(item.next_draft?"公開中・次版下書きあり":"公開中"):"下書き"));
      const linkCell=make("td");
      if(item.status==="published"){
        videoLink(linkCell,item);
      }else linkCell.textContent="公開前";
      if(item.next_draft){
        linkCell.appendChild(make("br"));videoLink(linkCell,item,true);
      }
      row.appendChild(linkCell);
      const action=make("td"),btn=make("button",item.status==="published"?"非公開にする":"公開する");
      btn.type="button";btn.className="btn";
      btn.addEventListener("click",async()=>{
        if(busy)return;
        if(!registryReady)return message("登録済み動画の一覧を更新してください。","error");
        const method=item.status==="published"?"unpublish":"publish";
        if(!confirm(item.move_name+"の動画を"+(method==="publish"?"公開":"非公開")+"にしますか？"))return;
        busy=true;btn.disabled=true;
        uploadButton.disabled=true;
        try{
          const result=await request("/api/v1/admin/move-media/"+encodeURIComponent(item.character_id)+"/"+item.site_k+"/"+method+"?expected_revision="+encodeURIComponent(item.revision),{method:"POST"});
          if(result.revision!==item.revision || result.status!==(method==="publish"?"published":"draft"))throw Error("応答を確認できません。一覧で結果を確認してください。");
          message("公開状態を更新しました。","ok");
          try { await refresh(); } catch(e) { message("公開状態は更新されました。一覧の更新に失敗しました。","error"); }
        }catch(e){message(e.message,"error");}
        finally{busy=false;btn.disabled=false;uploadButton.disabled=false;}
      });
      action.appendChild(btn);
      if(item.next_draft){
        btn.disabled=true;
        for(const [method,label] of [["next-publish","次版を公開"],["next-discard","次版を破棄"]]){
          const next=make("button",label);next.type="button";next.className="btn";
          next.addEventListener("click",async()=>{
            if(busy||!registryReady)return;
            if(!confirm(item.move_name+"："+label+"しますか？"))return;
            busy=true;next.disabled=true;uploadButton.disabled=true;
            try{
              const query=new URLSearchParams({expected_revision:String(item.revision),expected_draft:item.next_draft.id});
              const result=await request("/api/v1/admin/move-media/"+encodeURIComponent(item.character_id)+"/"+item.site_k+"/"+method+"?"+query,{method:"POST"});
              if(result.character_id!==item.character_id||result.site_k!==item.site_k||result.status!=="published"||!Number.isSafeInteger(result.revision)||(method==="next-publish"?result.revision<=item.revision:result.revision!==item.revision))throw Error("応答を確認できません。一覧を更新してください。");
              message(label+"しました。","ok");
            }catch(e){message(e.message,"error");}
            finally{try{await refresh();}catch(e){message("一覧の再取得が必要です："+e.message,"error");}busy=false;next.disabled=false;uploadButton.disabled=false;}
          });
          action.appendChild(next);
        }
      }
      row.appendChild(action);
      ["キャラクター","技名 / k","状態","確認","操作"].forEach((label,i)=>{row.children[i].dataset.label=label;});
      tbody.appendChild(row);
    }
    listing.appendChild(table);
  }
  async function submit(ev){
    ev.preventDefault();
    if(busy)return;
    if(!catalogReady())return message("公開技表の読込をお待ちください。","error");
    const selected=move.selectedOptions[0], video=file.files&&file.files[0],char=character.value;
    if(!selected||!CHAR_RE.test(char)||!video){message("キャラクター・技・動画を選択してください。","error");return;}
    if(video.size>32*1024*1024||!/\.(mp4|mov|webm)$/i.test(video.name)){message("32MB以下のMP4/MOV/WebMを選択してください。","error");return;}
    const seconds=Number(hit.value);
    if(!Number.isFinite(seconds)||seconds<0||seconds>30){message("サムネイル位置は0〜30秒です。","error");return;}
    if(!registryReady)return message("登録済み動画の一覧を更新してください。","error");
    const existing=registryItems.get(char+"/"+move.value), isNext=existing&&existing.status==="published";
    if(isNext&&!confirm("公開中の動画を維持したまま、次版を"+(existing.next_draft?"差し替え":"下書き保存")+"しますか？"))return;
    const form=new FormData();
    form.set("character_id",char);form.set("site_k",move.value);
    const version=characters.find(c=>c.id===char).catalogVersion;
    if(isNext&&version===undefined)return message("公開技表の版を確認できません。","error");
    if (version!==undefined) form.set("catalog_version",version===null?"static":String(version));
    form.set("move_name",selected.dataset.moveName);form.set("hit_second",String(seconds));
    form.set("video",video,video.name);
    busy=true;uploadButton.disabled=true;file.disabled=true;message("動画を720pへ変換して下書き保存しています…");
    try{
      const query=isNext?"?"+new URLSearchParams({next:"1",expected_revision:String(existing.revision),expected_draft:existing.next_draft?existing.next_draft.id:"none"}):"";
      const result=await request("/api/v1/admin/move-media/upload"+query,{method:"POST",body:form});
      if(result.character_id!==char || result.site_k!==Number(form.get("site_k")) || result.status!=="draft" || !Number.isSafeInteger(result.revision))throw Error("応答を確認できません。一覧で結果を確認してください。");
      if(isNext&&!/^rev-[0-9a-f]{32}$/.test(result.next_draft||""))throw Error("次版の応答を確認できません。一覧を更新してください。");
      message(isNext?"現在公開中の動画を残したまま、新しい動画を下書きに保存しました。一覧の「次版を公開」で切り替えられます。":result.move_name+"を下書きに登録しました。一覧の「公開する」を押すと公開されます。","ok");
      file.value="";
      try { await refresh(); } catch(e) { message("下書きは保存されました。一覧の更新に失敗しました。","error"); }
    }catch(e){registryReady=false;message("登録結果を確認してください："+e.message,"error");try{await refresh();}catch(_){}}
    finally{busy=false;uploadButton.disabled=false;file.disabled=false;}
  }
  function field(label,ctrl){
    const item=make("label");item.className="pt-mm-field";item.appendChild(make("strong",label));item.appendChild(ctrl);return item;
  }
  function mount(target,context){
    host=target;csrf=context.csrf;catalogReady=context.catalogReady||(()=>true);host.replaceChildren();
    const panel=make("section");panel.className="card";
    panel.appendChild(make("h2","技動画の登録"));
    panel.appendChild(make("p","技を選んで動画を登録します。720pに変換してサムネイルを作成し、下書きとして保存します。公開は別操作です。公開中の動画は維持したまま次版を登録できます。"));
    const form=make("form");form.className="pt-mm-form";
    character=make("select");character.required=true;character.addEventListener("change",setMoves);
    move=make("select");move.required=true;
    file=make("input");file.type="file";file.accept=".mp4,.mov,.webm,video/mp4,video/quicktime,video/webm";file.required=true;
    hit=make("input");hit.type="number";hit.min="0";hit.max="30";hit.step="0.01";hit.value="0.95";hit.required=true;
    form.append(field("キャラクター",character),field("技",move),field("MP4 / MOV / WebM",file),field("サムネイル時刻（秒）",hit));
    uploadButton=make("button","アップロードして下書き保存");uploadButton.type="submit";uploadButton.className="btn primary";uploadButton.dataset.ptAction="save";
    form.appendChild(uploadButton);form.addEventListener("submit",submit);
    notice=make("p","動画を選択してください。");notice.setAttribute("role","status");notice.setAttribute("aria-live","polite");
    panel.append(form,notice);host.appendChild(panel);
    const second=make("section");second.className="card";second.appendChild(make("h2","登録済み動画"));
    const reload=make("button","一覧を更新");reload.type="button";reload.className="btn";reload.addEventListener("click",()=>refresh().catch(e=>message(e.message,"error")));
    second.appendChild(reload);listing=make("div");listing.className="tw pt-mobile-table-wrap";second.appendChild(listing);host.appendChild(second);
    setCharacters(context.characters?context.characters():[]);
    refresh().catch(e=>message("一覧を取得できませんでした："+e.message,"error"));
  }
  const reload=()=>typeof listing==="undefined"||!listing?Promise.resolve():refresh().catch(e=>message("一覧を取得できませんでした："+e.message,"error"));   // 技番号の振り直しを公開したあとに、登録の一覧を読み直す
  window.PTAdminMoveMedia=Object.freeze({mount,updateCharacters:setCharacters,reload});
})();
