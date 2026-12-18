/* OppCurrent01: independent opponent settings, authenticated NET host only. */
(function(g){"use strict";
let active=null;
const el=(tag,txt)=>{const x=document.createElement(tag);if(txt!=null)x.textContent=txt;return x;};
const canon=x=>Array.isArray(x)?"["+x.map(canon).join(",")+"]":x&&typeof x==="object"?"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canon(x[k])).join(",")+"}":JSON.stringify(x);
const guard=v=>{const m=/^\s*[-−–]\s*(\d+)\s*(?:F\s*)?s?(?:\s*F)?(?=\s|[（(+：:/／、]|$)/i.exec(String(v||""));return m&&+m[1]>=10&&+m[1]<=39?+m[1]:null;};
const startup=v=>{const m=/^\s*(?:i\s*)?(\d+)\s*F?(?:\s*[〜～~−–-]\s*(\d+)\s*F?)?(?=\s|[（(+：:/／、]|$)/i.exec(String(v||""));if(!m||/^[〜～~−–-]|(?:変動|以上|以降|遅延)/.test(String(v||"").slice(m[0].length).trim()))return null;const f=Math.max(+m[1],+(m[2]||m[1]));return f>=1&&f<=99?f:null;};
function mount(root,opts){
 unmount();const st=active={root,opts,seq:0,pair:null,rows:new Map(),dirty:false,busy:false,locked:null};
 const alive=()=>active===st;
 const title=el("h2","相手の技から調べる設定"),note=el("p","現行の確定反撃表から自動割り当てします。手動設定・非表示は対戦組み合わせと相手技IDごとに保存します。"),status=el("p");status.setAttribute("role","status");
 const self=el("select"),opp=el("select"),enemy=el("select"),mode=el("select"),moves=el("select");moves.multiple=true;moves.size=8;
 const field=(text,control)=>{const label=el("label",text+" ");label.appendChild(control);return label;};
 const button=(text,fn)=>{const b=el("button",text);b.type="button";b.addEventListener("click",fn);return b;};
 const option=(v,t)=>{const o=el("option",t);o.value=String(v);return o;};
 const selectMode=[["auto","自動（現行表に連動）"],["manual","手動で指定"],["hidden","表示しない"]];
 selectMode.forEach(([v,t])=>mode.appendChild(option(v,t)));
 const load=button("対戦組み合わせを取得",loadPair),apply=button("この技の設定を下書きに追加",applyRow),save=button("下書き保存",()=>write("saveDraft")),publish=button("公開",()=>write("publish")),check=button("保存結果を再照合",reconcile);
 const summary=el("p"),detail=el("p");const filter=el("input");filter.type="search";filter.placeholder="相手の技名・コマンドで検索";
 const selected=el("ul");root.replaceChildren(title,note,field("自キャラ",self),field("相手キャラ",opp),load,status,summary,field("技検索",filter),field("相手の技",enemy),field("設定",mode),detail,field("手動で選ぶ反撃技（最大12）",moves),apply,selected,save,publish,check);
 function msg(t){if(alive())status.textContent=t;}
 function sync(){if(!alive())return;const has=!!st.pair,selectedPair=has&&self.value===st.pair.self.id&&opp.value===st.pair.opponent.id;const disabled=st.busy||!!st.locked;
 self.disabled=opp.disabled=load.disabled=disabled;enemy.disabled=mode.disabled=filter.disabled=!selectedPair||disabled;moves.disabled=!selectedPair||disabled||mode.value!=="manual";apply.disabled=!selectedPair||disabled||!enemy.value;save.disabled=!selectedPair||disabled||!st.dirty;publish.disabled=!selectedPair||disabled||st.dirty||st.pair.draft_revision==null;check.hidden=!st.locked;check.disabled=st.busy;
 summary.textContent=has?(st.pair.self.id+" 対 "+st.pair.opponent.id+(selectedPair?"":"（選択先未取得・編集停止）")+" ｜ 独自設定 ")+st.rows.size+"件／"+(st.dirty?"未保存":"保存済み")+"／公開版 "+(st.pair.published_revision??"未公開"):"対戦組み合わせ未選択";
 selected.replaceChildren(...[...st.rows.values()].sort((a,b)=>a.enemy.k-b.enemy.k).map(x=>el("li",x.enemy.n+" "+x.enemy.g+"："+(x.mode==="hidden"?"非表示":x.moves.map(m=>m.n).join("／")))));
 }
 async function auth(){const s=await opts.session();if(!alive()||s.principal!==opts.identity.principal||s.permission_epoch!==opts.identity.epoch){const e=Error("権限が変更されました");e.status=403;throw e;}return s;}
 async function req(path,body){const s=await auth(),headers={};if(body){headers["Content-Type"]="application/json";headers["X-CSRF-Token"]=s.csrf;headers["X-PNINT-Principal"]=s.principal;headers["X-PNINT-Permission-Epoch"]=String(s.permission_epoch);}
 let r;try{r=await fetch(opts.apiBase+"/api/net/opponent/"+path,{method:body?"POST":"GET",credentials:"include",cache:"no-store",headers,body:body?JSON.stringify(body):undefined});}catch(e){if(body)e.unknown=true;throw e;}
 if(!r.ok){const e=Error("HTTP "+r.status);e.status=r.status;if(body&&r.status>=500)e.unknown=true;throw e;}
 try{return await r.json();}catch(e){if(body)e.unknown=true;throw e;}}
 const pairPath=()=>encodeURIComponent(st.pair.self.id)+"/"+encodeURIComponent(st.pair.opponent.id);
 const rows=()=>[...st.rows.values()].sort((a,b)=>a.enemy.k-b.enemy.k);
 function adopt(p){if(!p||!Array.isArray(p.self?.moves)||!Array.isArray(p.opponent?.moves)||!Number.isSafeInteger(p.revision)||!Array.isArray(p.published)||!(p.draft===null||Array.isArray(p.draft)))throw Error("取得形式が不正です");
 st.pair=p;st.rows=new Map((p.draft||p.published).map(x=>[x.enemy.k,x]));st.dirty=false;fillEnemy();}
 function fillEnemy(){const old=enemy.value,q=filter.value.normalize("NFKC").toLowerCase();enemy.replaceChildren(option("","相手の技を選択"));for(const m of st.pair?.opponent.moves||[]){if(guard(m.guard)==null||!((m.name+" "+m.command).normalize("NFKC").toLowerCase().includes(q)))continue;enemy.appendChild(option(m.k,m.name+" ｜ "+m.command+" ｜ "+m.guard));}if([...enemy.options].some(x=>x.value===old))enemy.value=old;paintRow();}
 function paintRow(){const m=enemy.value===""?null:st.pair?.opponent.moves.find(x=>x.k===+enemy.value);const row=m?st.rows.get(m.k):null;mode.value=row?.mode||"auto";moves.replaceChildren();const f=m?guard(m.guard):null;if(f!=null)for(const x of st.pair.self.moves){const n=startup(x.startup);if(n==null||n>f)continue;const o=option(x.k,x.name+" ｜ "+x.command+" ｜ "+x.startup);o.selected=!!row?.moves.some(z=>z.k===x.k);moves.appendChild(o);}detail.textContent=m?"ガード "+m.guard+"。自動時は公開側の現行確定反撃表から算出。手動指定時は距離・構え・しゃがみ条件も確認してください。":"";sync();}
 function applyRow(){if(st.busy||st.locked||!st.pair||self.value!==st.pair.self.id||opp.value!==st.pair.opponent.id)return;const m=enemy.value===""?null:st.pair.opponent.moves.find(x=>x.k===+enemy.value);if(!m)return;const old=canon(rows());if(mode.value==="auto")st.rows.delete(m.k);else{const list=mode.value==="manual"?[...moves.selectedOptions].map(o=>st.pair.self.moves.find(x=>x.k===+o.value)).filter(Boolean):[];if(mode.value==="manual"&&(!list.length||list.length>12)){msg("手動反撃技を1〜12件選択してください。");return;}
 st.rows.set(m.k,{enemy:{k:m.k,n:m.name,c:m.command,g:m.guard},mode:mode.value,moves:list.map(x=>({k:x.k,n:x.name,c:x.command,s:x.startup}))});}if(canon(rows())!==old)st.dirty=true;msg("画面内の下書きに反映しました。まだサーバーには保存されていません。");sync();}
 function lost(e){if(e.status===401||e.status===403){opts.onLost();return true;}return false;}
 async function loadPair(){if(st.busy||st.locked)return;if(st.dirty&&!g.confirm("未保存の変更を破棄して別の組み合わせを読み込みますか？"))return;const a=self.value,b=opp.value;if(!a||!b)return;st.busy=true;const seq=++st.seq;sync();try{const p=await req(encodeURIComponent(a)+"/"+encodeURIComponent(b));if(!alive()||seq!==st.seq)return;if(p.self?.id!==a||p.opponent?.id!==b)throw Error("組み合わせが一致しません");adopt(p);msg("最新の設定を取得しました。");}catch(e){if(alive()&&!lost(e))msg("読み込みできません："+e.message+"。専用API・DB移行が未成立の場合は使用できません。");}finally{if(alive()){st.busy=false;sync();}}}
 const op=()=>"op-"+Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
 async function write(kind){if(!st.pair||self.value!==st.pair.self.id||opp.value!==st.pair.opponent.id||st.busy||st.locked||(kind==="publish"&&st.dirty))return;if(kind==="publish"&&!g.confirm("保存済みのこの対戦組み合わせの設定を公開しますか？"))return;const p=st.pair,expected=rows(),body={operation_id:op(),expected_revision:p.revision,self_base:p.self_base,opp_base:p.opp_base,...(kind==="saveDraft"?{rows:expected}:{draft_revision:p.draft_revision})};st.busy=true;sync();try{const r=await req(pairPath()+"/"+kind,body);if(!alive())return;if(r.status!=="applied"||r.operation_id!==body.operation_id||r.revision!==p.revision+1){const e=Error("保存応答の照合失敗");e.unknown=true;throw e;}st.locked={kind,expected,rev:r.revision};await verify();}catch(e){if(alive()&&!lost(e)){if(e.unknown)st.locked={kind,expected,rev:p.revision+1};msg(st.locked?"結果不明です。再送せず再照合してください。":"保存できません："+e.message+"。未保存設定は維持しました。");}}finally{if(alive()){st.busy=false;sync();}}}
 async function verify(){const l=st.locked,p=await req(pairPath());if(!alive()||st.locked!==l)return;const v=l.kind==="publish"?p.published:p.draft;if(p.revision!==l.rev||!Array.isArray(v)||canon(v)!==canon(l.expected))throw Error("最新保存版と一致しません。");adopt(p);st.locked=null;msg(l.kind==="publish"?"公開設定を読み戻して一致しました。":"下書き保存と読み戻しが一致しました。");}
 async function reconcile(){if(!st.locked||st.busy)return;st.busy=true;sync();try{await verify();}catch(e){if(alive()&&!lost(e))msg("未確認のままです。再送禁止。"+e.message);}finally{if(alive()){st.busy=false;sync();}}}
 self.addEventListener("change",sync);opp.addEventListener("change",sync);enemy.addEventListener("change",paintRow);mode.addEventListener("change",sync);filter.addEventListener("input",()=>{if(st.pair)fillEnemy();});
 sync();Promise.resolve().then(auth).then(()=>opts.store.list()).then(list=>{if(!alive())return;for(const c of list){self.appendChild(option(c.id,c.name||c.id));opp.appendChild(option(c.id,c.name||c.id));}if(opp.options.length>1)opp.selectedIndex=1;msg("キャラを選び、対戦組み合わせを取得してください。");},e=>{if(alive()&&!lost(e))msg("キャラ一覧を取得できません。");});
}
function unmount(){if(active){active.seq++;active.root.replaceChildren();active=null;}}
g.PTOppAdmin={mount,unmount,status:()=>({dirty:!!active?.dirty,busy:!!active?.busy,locked:!!active?.locked})};
})(window);
