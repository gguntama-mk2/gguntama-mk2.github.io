const _z18=pt55Lazy({"jin":"@Af04739a5ea36ec57b222","kazuya":"@A0907d7502b01c01b1e34","jun":"@A05f3baa2492130d91519","paul":"@Afa5e515d655d323589cd","law":"@Aa0d45a8a837449ceeb72","king":"@Aa8799936817659bd87e0","lars":"@A2d1c2f00e7b96de17d15","xiaoyu":"@A7b7db5c3ddfe0380702e","jack8":"@Af662c1311e38968e5656","nina":"@Aa29bfe6b26f4d435d4eb","asuka":"@Ad08e03bcb39e4f540bc8","leroy":"@A0f548f623af6ea5e2910","lili":"@A5145ea1e5eae58f13ff6","hwoarang":"@A57b50dc58ce82b56ea77","bryan":"@Ae118e6be0f4f29fff3b4","claudio":"@A0e6d10024b0a3b464ed2","azucena":"@A5105d4475cb696ec93ab","raven":"@A9c30068144266095bdc5","yoshimitsu":"@Ae584ffc9b0d2f169d625","steve":"@A720c235ec55846c66889","dragunov":"@Aa85d45d6accbc7f89b9f","leo":"@A1604446f8a93605062b5","shaheen":"@A4ff6418319eb2380cf84","kuma":"@Adcc0542dd11ca10547c8","feng":"@Ac1050b0bb60c97049346","panda":"@A9f249fe74cb6ed4058c8","zafina":"@A8bbcf2b5dfa109885151","lee":"@Aaba79de8476cb4300216","alisa":"@Af7ff828c64f07919552a","devil-jin":"@A73cbeec76955552d6ae8","victor":"@A0fc5e74e19b338942f47","reina":"@A4ba40f07111cd115b892","eddy":"@Ae89910101f21c940e92f","lidia":"@Ac387282ebfd8087f535a","heihachi":"@A2e9561ba5fbe2c0d76bb","clive":"@Abb18959727ce66ddf503","anna":"@A71bc0ed8663fb1a209ac","fahkumram":"@Ab945f59fc912b14f97c9","armorking":"@Ab86f5ae9f8bedf6927ca","miary":"@A299faf394bacfc910e7e","kunimitsu":"@A595439cd66aa2bf765d9","bob":"@Adda52b990345d41fd9e9","roger-jr":"@Ad203664fd84f98a876c5","yujiro-hanma":"@A3474e5cb252fd278081c"});
'use strict';

// PT57: preserved 4K bytes, display-size derivatives, and safe roster fallback.
const PT57Portrait=(()=>{
 const thumbs=pt55Lazy({"jin":"@Ade1638e2aa8a49ade320","kazuya":"@A3e1f941fe93cedd48363","jun":"@A1da216ef8e66a26c8928","paul":"@A2b432383bdb55558d830","law":"@A9cf65c67f8110675903f","king":"@Ae2940946ae4414aea3eb","lars":"@A67446c7408eacc291c17","xiaoyu":"@A5f564e39a1e90ad209fa","jack8":"@A36c381e2415c01014e93","nina":"@Ab0db1facf25609032500","asuka":"@Abb024774f9346994e0b7","leroy":"@A0366b0374d4401fdb460","lili":"@A3783506686823b8f8cb7","hwoarang":"@A2b043c1e0844ad42e208","bryan":"@A502171ecd5359c749dcf","claudio":"@A72362bebf5917685c574","azucena":"@Ad688e638541cf6bb058c","raven":"@A258abdd4768272612a93","yoshimitsu":"@Aa10cf88c68eec0853095","steve":"@Ae1477a0f6e6b44dac041","dragunov":"@A98b529655f058486d191","leo":"@Ae3e28cd6650979241c80","shaheen":"@Ad70693d69954cada3d8e","kuma":"@A9fdbe78a384d129ae836","feng":"@Ab295674a50cd85e4275b","panda":"@A91d72f26f3ba75e40ec2","zafina":"@Af8766046a42cae04d347","lee":"@A535097573272fbb6ebe4","alisa":"@Adc8c9ebbb8de39c576af","devil-jin":"@A5611d1455eb809ff6036","victor":"@A39923680bd454fd3dc3d","reina":"@Aa4ccab6fb794aa0b21f9","eddy":"@A21e3cd7e784b80ac812f","lidia":"@A1d78631963ee8710c5be","heihachi":"@A05ea2a34637a4382767d","clive":"@A87cc452d77c25ec99f30","anna":"@A90ad5534bfaff65bdb16","fahkumram":"@A17f2b5c7fc8136f3d535","armorking":"@Ace17c86af9e03616fb32","miary":"@A5aaff2ff04b2125fa91e","kunimitsu":"@A877062d63926f75c6631","bob":"@A7f6c47ccc802a3df9ca0","roger-jr":"@A4eb4b5111cdf24772ad7"}), full=Object.freeze({"jin":"jin-7d864e8def47ea704275.webp","kazuya":"kazuya-4480e6a05aabba7d50e8.webp","jun":"jun-1c769231742a089661f4.webp","paul":"paul-c8ee4e8e878c919d7ce0.webp","law":"law-ed8d0cff95a5d336bc1c.webp","king":"king-08ab36b03aec020ae5e7.webp","lars":"lars-5bcc503506d08c86decd.webp","xiaoyu":"xiaoyu-56905bc3aacff561baf2.webp","jack8":"jack8-9d89a9cdd69aa7199473.webp","nina":"nina-f7104a62750d8994d62c.webp","asuka":"asuka-54f1f538b2be8afc1ab0.webp","leroy":"leroy-6498cfd88e33d48365af.webp","lili":"lili-def1c80efbe31aa8f312.webp","hwoarang":"hwoarang-bbfd2bcb9f7e80a77ab0.webp","bryan":"bryan-87e7ff17c51aa3547c06.webp","claudio":"claudio-09db04949a3defa43038.webp","azucena":"azucena-d926151c73b2f9f855f9.webp","raven":"raven-cd99c7dca75b1f8a39b0.webp","yoshimitsu":"yoshimitsu-76d5ad69dee8ec76eadd.webp","steve":"steve-8989323bc20c9fdfde4f.webp","dragunov":"dragunov-5337c34786bb28575fa0.webp","leo":"leo-a09d92054a9c27c467c9.webp","shaheen":"shaheen-38326f86f90003459d9f.webp","kuma":"kuma-dfa59c74fbb1d5ef4d48.webp","feng":"feng-420f3651c776e48c5976.webp","panda":"panda-c5b5556718d26e0e0f2e.webp","zafina":"zafina-aaeebb517b18e5463473.webp","lee":"lee-cc7d09e4faf220795652.webp","alisa":"alisa-0d30ba6aa3064e4ee8cd.webp","devil-jin":"devil-jin-329aab46870306a0c65e.webp","victor":"victor-7e2d72a24a828e137b5d.webp","reina":"reina-b4fc8f6c437dcd5312aa.webp","eddy":"eddy-80cdf65e85cb211be4e0.webp","lidia":"lidia-1da1104c58ba6b1cca54.webp","heihachi":"heihachi-442176ad4318f101fa23.webp","clive":"clive-619a914507a9b7eabfde.webp","anna":"anna-b24dce44f7da1df23efe.webp","fahkumram":"fahkumram-1854409ea1c9734f8f0c.webp","armorking":"armorking-e5eda1e010248bc1babb.webp","miary":"miary-b0a2c657f3783f0b11ce.webp","kunimitsu":"kunimitsu-0dd72a620fcebbbb9309.webp","bob":"bob-12574150535e15ffbbae.webp","roger-jr":"roger-jr-f92a0753c51e252023a0.webp"});
 const has=id=>Object.hasOwn(full,id);
 const web=()=>document.documentElement.dataset.ptCatalog==='1'&&/^https?:$/.test(pt55Page.protocol);
 const small=id=>(has(id)?thumbs[id]:null)||_z18[id]||'';
 const source=(id,high=false)=>{
  const fallback=small(id);if(!high||!has(id)||!web())return fallback;
  try{const u=new URL('portraits/full/'+full[id],location.href);if(u.origin===window.origin&&!u.username&&!u.password)return {url:u.href,fallback}}catch{}
  return fallback;
 };
 const image=src=>new Promise((resolve,reject)=>{const im=new Image();const settle=(ok)=>{clearTimeout(timer);im.onload=im.onerror=null;if(ok)resolve(im);else{im.src='';reject(Error('画像の読込不可'))}};const timer=setTimeout(()=>settle(false),30000);im.onload=()=>settle(true);im.onerror=()=>settle(false);im.src=src;});
 let queue=Promise.resolve();
 function load(src,active=()=>true,max=2160){
  if(typeof src==='string')return image(src);
  const run=async()=>{if(!active())throw Error('読込取消');try{const im=await image(src.url);if(!active()){im.src='';throw Error('読込取消')}if(im.naturalWidth!==3840||im.naturalHeight!==3840){im.src='';throw Error('仕様外の画像')}const cv=document.createElement('canvas');cv.width=cv.height=Math.min(max,3840);const c=cv.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(im,0,0,cv.width,cv.height);im.src='';return cv}catch(e){if(!active())throw e;return image(src.fallback)}};
  const job=queue.then(run);queue=job.catch(()=>{});return job
 }
 return {has,web,small,source,load,count:Object.keys(full).length};
})();


const _z19=(()=>{
 const {C,names,el,btn,label,input,select,clip,share,dec,qr,preview}=PT;
 const ids=C.map(c=>c.id), colors=['#d66e68','#e7a46f','#e4cb78','#83b88d','#82a6d4'];
 const initial=()=>({title:'キャラクターTier表',rows:['S','A','B','C','D'].map((n,i)=>({n,color:colors[i],ids:[]}))});
 // Test29 code and saved presets use v1. Missing ink means automatic contrast.
 const isColor=v=>typeof v==='string'&&/^#[\da-f]{6}$/i.test(v);
 function colorsFrom(source,keys){
  const result={};
  for(const k of keys)if(Object.hasOwn(source,k)){
   if(!isColor(source[k]))throw Error('色の指定が正しくありません');
   result[k]=source[k].toLowerCase()
  }
  return result
 }
 function valid(o){
  if(!o||typeof o.title!=='string'||!Array.isArray(o.rows)||o.rows.length<1||o.rows.length>10)throw Error('Tierデータ形式が不正です');
  const seen=new Set();
  return {title:o.title.slice(0,100),rows:o.rows.map(r=>{
   if(!r||typeof r.n!=='string'||!isColor(r.color)||!Array.isArray(r.ids))throw Error('Tier行が不正です');
   return {n:r.n.slice(0,24),color:r.color,ids:r.ids.map(id=>{
    if(!ids.includes(id)||seen.has(id))throw Error('キャラIDが不正・重複しています');
    seen.add(id);return id
   }),...colorsFrom(r,['ink'])}
  }),...colorsFrom(o,['titleInk','nameInk'])}
 }
 function luminance(hex){
  const a=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return .2126*a[0]+.7152*a[1]+.0722*a[2]
 }
 function dim(a,b){
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)<3
 }
 function contrast(bg){return luminance(bg)>.179?'#141414':'#ffffff'}
 const rankInk=row=>row.ink||contrast(row.color);
 function themeColor(k,fallback){
  const v=typeof getComputedStyle==='function'?getComputedStyle(document.documentElement).getPropertyValue(k).trim():'';
  return isColor(v)?v.toLowerCase():fallback
 }
 function unranked(st){const used=new Set(st.rows.flatMap(r=>r.ids));return ids.filter(id=>!used.has(id))}
 // target anchor + edge supports both same-row reordering and cross-row insertion.
 function moved(st,id,row,anchor=null,after=false){if(!ids.includes(id)||!Number.isInteger(row)||row< -1||row>=st.rows.length)return null;if(anchor===id)return null;
  const old=st.rows.findIndex(r=>r.ids.includes(id));if(row<0&&old<0)return null;
  if(anchor!==null&&(row<0||!st.rows[row].ids.includes(anchor)))return null;
  const next=structuredClone(st);for(const r of next.rows)r.ids=r.ids.filter(x=>x!==id);
  if(row>=0){const dest=next.rows[row].ids;const at=anchor===null?dest.length:dest.indexOf(anchor)+(after?1:0);dest.splice(at,0,id)}
  return JSON.stringify(st)===JSON.stringify(next)?null:next
 }
 const asset=Object.freeze(Object.defineProperties({},Object.fromEntries(ids.map(id=>[id,{enumerable:true,get:()=>PT57Portrait.small(id)}]))));
 // Original assets are not altered. A viewport frames the saved upper-body image.
 function cropRect(id,w,h){
 if(id==='yujiro-hanma'){const size=Math.min(w,h);return [(w-size)/2,0,size,size]}
 const size=Math.min(w,h);return [(w-size)/2,(h-size)/2,size,size]}
 function portrait(id){const im=el('img',{src:asset[id],alt:'',draggable:false,decoding:'async'});im.onerror=()=>{const old=_z18[id];if(im.src!==old){im.onerror=null;im.src=old}};return el('span',{class:'pt28-portrait'+(id==='yujiro-hanma'?' pt28-yujiro':'')},im)}
 const cache=new Map();let loading=null;
 const brandSrc=window.PT55.expand("@Aa3d86898fdb618c026b9");
 const brandFont='400 20px "MaruGoKawa"';
 let brandImage=null,brandReady=false,brandLoading=null;
 function loadBrand(){
  if(!brandLoading){
   const image=new Promise(resolve=>{const im=new Image();im.onload=()=>{brandImage=im;resolve(true)};im.onerror=()=>resolve(false);im.src=brandSrc});
   const font=Promise.resolve().then(()=>document.fonts.load(brandFont,'PROJECT T')).then(faces=>faces.length>0&&faces.every(face=>face.status==='loaded')).catch(()=>false);
   brandLoading=Promise.all([image,font]).then(ok=>brandReady=ok.every(Boolean));
  }
  return brandLoading
 }
 function preload(){if(!loading)loading=Promise.all(ids.map(id=>new Promise(resolve=>{const im=new Image();im.onload=()=>{cache.set(id,im);resolve(true)};im.onerror=()=>{im.onerror=()=>resolve(false);im.src=_z18[id]};im.src=asset[id]})));return loading}
 function metrics(st){
  const cell=96,labelW=128;
  for(let cols=10;cols<=44;cols++){
    const lines=st.rows.reduce((n,r)=>n+Math.max(1,Math.ceil(r.ids.length/cols)),0);
    const w=labelW+cols*cell+16,h=w/16*9;
    if(h>=141+lines*cell){
      const extra=Math.floor((h-141-lines*cell)/st.rows.length);
      return {cell,cols,labelW,w,h,extra:Math.min(40,extra)}
    }
  }
  throw Error('ランクの行数を確認してください')
 }
 function renderPNG(can,st,readyCache=cache){const {cell,cols,labelW,w,h,extra}=metrics(st);can.width=w;can.height=h;const c=can.getContext('2d'),style=typeof getComputedStyle==='function'?getComputedStyle(document.documentElement):null,cv=(k,f)=>style?.getPropertyValue(k).trim()||f;
 const bg=cv('--bg','#0d0d10'),panel=cv('--panel','#17171c'),ink=cv('--text','#f3f1ea'),sub=cv('--sub','#a9a698'),accent=cv('--accent','#f2c14e'),line=cv('--line','#3a3a44');
 c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=accent;c.fillRect(0,0,w,5);
 c.fillStyle='rgba(255,255,255,.10)';c.fillRect(8,87,w-16,1);
 function text(s,x,y,max,size,col,align='left',edge=null){c.textBaseline='middle';c.textAlign=align;c.fillStyle=col;let v=String(s);for(;size>12;size--){c.font='400 '+size+'px '+_z24(v);if(c.measureText(v).width<=max)break}if(c.measureText(v).width>max){let a=Array.from(v);while(a.length&&c.measureText(a.join('')+'…').width>max)a.pop();v=a.join('')+'…'}if(edge){c.strokeStyle=edge;c.lineWidth=3;c.lineJoin='round';c.strokeText(v,x,y)}c.fillText(v,x,y)}
 text(st.title||'キャラクターTier表',16,49,w-230,32,st.titleInk||ink,'left',st.titleInk&&dim(st.titleInk,bg)?contrast(st.titleInk):null);can.pt35pending=!brandReady;
 if(brandReady){c.save();c.font=brandFont;c.textBaseline='middle';c.textAlign='right';c.fillStyle=accent;const right=w-16,tw=c.measureText('PROJECT T').width,side=32,gap=9;c.drawImage(brandImage,right-tw-gap-side,49-side/2,side,side);c.fillText('PROJECT T',right,49);c.restore()}let y=96+Math.floor((h-141-st.rows.reduce((sum,r)=>sum+Math.max(cell,Math.ceil(r.ids.length/cols)*cell)+extra,0))/2);
 for(const r of st.rows){const rh=Math.max(cell,Math.ceil(r.ids.length/cols)*cell)+extra;c.fillStyle=panel;c.fillRect(8,y,labelW+cols*cell,rh);c.fillStyle=r.color;c.fillRect(8,y,labelW,rh);
 c.fillStyle='rgba(255,255,255,.26)';c.fillRect(8,y,labelW,2);
 c.fillStyle='rgba(255,255,255,.09)';c.fillRect(8+labelW,y,cols*cell,1);
 c.fillStyle='rgba(0,0,0,.36)';c.fillRect(8,y+rh-2,labelW+cols*cell,2);text(r.n||'–',8+labelW/2,y+rh/2,labelW-14,38,rankInk(r),'center',dim(rankInk(r),r.color)?contrast(rankInk(r)):null);
 r.ids.forEach((id,i)=>{const x=8+labelW+(i%cols)*cell,yy=y+Math.floor(extra/2)+Math.floor(i/cols)*cell;c.fillStyle=line;c.fillRect(x+1,yy+1,cell-2,cell-2);const im=readyCache.get(id);if(im){const cr=cropRect(id,im.naturalWidth||im.width,im.naturalHeight||im.height);c.drawImage(im,...cr,x+2,yy+2,cell-4,cell-4)}else text(names[id],x+cell/2,yy+cell/2,cell-6,13,ink,'center');c.fillStyle=st.nameInk&&contrast(st.nameInk)==='#ffffff'?'rgba(247,247,247,.93)':'rgba(5,5,6,.87)';c.fillRect(x+2,yy+cell-20,cell-4,18);text(names[id],x+cell/2,yy+cell-11,cell-8,13,st.nameInk||'#ffffff','center')});y+=rh}
 text('配置 '+(ids.length-unranked(st).length)+' / '+ids.length+'　未配置 '+unranked(st).length,16,h-22,w-32,17,sub);return {width:w,height:h}
 }
 function mount(root,incoming){
 if(parent===window)document.documentElement.dataset.pt30Local="1";
 // Keep separate snapshots. A stale preset must never prevent current edits, or vice versa.
 const tableKey='pt-tools17-inspect26:9',presetKey=tableKey+'presets';
 const recover='「共有・プリセット」で共有コードを生成し、控えてから一覧で開き直してください。';
 const stale='別の画面で保存内容が変わりました。上書きを停止しました。';
 let st=initial(),tableStamp=null,tableWarning='',importNotice='',previous=null,imported=false;
 try{
  tableStamp=localStorage.getItem(tableKey);
  if(tableStamp!==null){st=valid(pt55JSON(tableStamp));previous=structuredClone(st)}
 }catch{tableWarning='配置データを読み取れないため上書きを停止しました。'}
 const history=[];
 if(incoming?.id==='9'){
  try{
   if(incoming.v!==1)throw Error('形式');
   const shared=valid(incoming.o);
   if(previous&&JSON.stringify(shared)!==JSON.stringify(previous))history.push(previous);
   st=shared;imported=true
  }catch{importNotice='共有データに誤りがあります。元の表を維持しました。'}
 }
 let picked='',ready=false,disposed=false;
 const validName=k=>k.length>0&&k.length<=60&&k===k.trim()&&!['__proto__','constructor','prototype'].includes(k);
 const damaged='プリセットに読み取れないデータがあります。既存データを保護し、保存を停止しました。';
 let presets=Object.create(null),presetStamp=null,presetWarning='';
 try{
  presetStamp=localStorage.getItem(presetKey);
  if(presetStamp!==null){
   const value=pt55JSON(presetStamp);
   if(!value||typeof value!=='object'||Array.isArray(value))throw Error('形式不正');
   for(const [k,v] of Object.entries(value)){
    if(!validName(k)){presetWarning=damaged;continue}
    try{valid(v);presets[k]=v}catch{presetWarning=damaged}
   }
  }
 }catch{presetWarning=damaged}
 const titleInput=input(st.title,100),board=el('div',{class:'pt28-board'}),tray=el('div',{class:'pt28-zone pt28-tray'}),hint=el('div',{class:'pt28-hint'}),status=el('small',{class:'muted'}),out=el('textarea',{rows:3,maxLength:12000}),q=el('canvas',{class:'qr hidden'}),presetName=input('',60),presetSelect=select(['']);
 hint.setAttribute('aria-live','polite');status.setAttribute('role','status');
 const p=preview(1104,621,'PT_tier.png',can=>{const m=renderPNG(can,st);const size=p.box.querySelector('small');if(size)size.textContent=m.width+' × '+m.height+' px'}),pDetails=el('details',{class:'pt28-preview'},el('summary',{text:'画像プレビュー・PNG保存'}),p.box);p.save.disabled=true;
 const warning=el('small',{class:'pt29-save-warn',role:'alert'});
 let writeError='',generated='',unsaved=false;
 const warn=()=>{
  const msg=tableWarning+writeError+presetWarning;
  warning.textContent=importNotice+msg+(msg?recover:'');
 };
 const persist=()=>{
  importNotice='';
  if(generated){
   q.className='qr hidden';
   if(out.value===generated){out.value='';out.placeholder='表が更新されました。新しい共有コードを生成してください。'}
   generated=''
  }
  if(!tableWarning){
   try{
    writeError='';
    const next=JSON.stringify(st);
    if(localStorage.getItem(tableKey)!==tableStamp)tableWarning=stale;
    else if(next!==tableStamp){localStorage.setItem(tableKey,next);tableStamp=next}
   }catch{writeError='配置を端末に保存できません。'}
  }
  unsaved=!!(writeError||tableWarning);warn()
 };
 function remember(){history.push(structuredClone(st));if(history.length>40)history.shift()}
 function replace(next){if(!next)return false;remember();st=next;titleInput.value=st.title;picked='';draw();return true}
 const undo=btn('元に戻す',()=>{if(!history.length)return;st=history.pop();titleInput.value=st.title;picked='';draw();status.textContent='直前の変更を取り消しました'});
 function commit(id,row,anchor=null,after=false){const next=moved(st,id,row,anchor,after);if(!next){picked='';syncPicked();return false}replace(next);status.textContent=names[id]+(row<0?'を未配置へ戻しました':'を '+(st.rows[row].n||'ランク')+' に配置しました');return true}
 let tapMode=false,tapContact=null;
 function syncPicked(){un.disabled=!picked;for(const b of board.querySelectorAll?.('[data-char]')||[])b.classList.toggle('is-picked',b.dataset.char===picked);for(const b of tray.querySelectorAll?.('[data-char]')||[])b.classList.toggle('is-picked',b.dataset.char===picked);hint.textContent=picked?'選択中：'+names[picked]+'。配置するランクを押してください。':tapMode?'画像をタップしてからランクをタップ。画像の上でも縦にスクロールできます。':'画像をドラッグして配置。ランク名を押すと行を編集できます。'}
 // One pointer owns the operation until release. Native HTML dragging cancels
 // pointer events, so neither the button nor its image is draggable.
 let drag=null, hover=null, ghost=null, scrollTimer=0, suppressClick=false;
 const paintTarget=hit=>{
  if(hover?.zone===hit?.zone&&hover?.t===hit?.t&&hover?.after===hit?.after)return;
  if(hover){hover.zone.classList.remove('pt28-target');hover.t?.classList.remove('pt28-before','pt28-after')}
  hover=hit;
  if(hit){
   hit.zone.classList.add('pt28-target');
   if(hit.t&&hit.anchor!==drag?.id)hit.t.classList.add(hit.after?'pt28-after':'pt28-before')
  }
 };
 function locate(x,y){
  const e=document.elementFromPoint(x,y);
  if(!e||!root.contains(e)||e.closest('.pt28-settings')||e.closest('.pt30-edit'))return null;
  const line=e.closest('.pt28-row');
  const zone=e.closest('[data-tier-zone]')||line?.querySelector('[data-tier-zone]');
  if(!zone||!root.contains(zone))return null;
  const row=Number(zone.dataset.tierZone);
  if(!Number.isInteger(row)||row< -1||row>=st.rows.length)return null;
  // Return to the tray even when the pointer is over another unranked image.
  if(row===-1)return {row,zone,t:null,anchor:null,after:false};
  let t=e.closest('[data-char]'),after=false;
  if(!t&&zone.contains(e)){
   // A narrow gap between thumbnails should behave like their nearest edge.
   const near=Array.from(zone.querySelectorAll('[data-char]')).map(b=>[b,b.getBoundingClientRect()]);
   const found=near.find(([,r])=>y>=r.top-2&&y<=r.bottom+2&&x>=r.left-3&&x<=r.right+3);
   if(found)t=found[0];
  }
  if(t){const r=t.getBoundingClientRect();after=x>=r.left+r.width/2}
  return {zone,row,t,anchor:t?.dataset.char??null,after}
 }
 function follow(x,y){
  ghost.style.left=x+'px';ghost.style.top=y+'px';
  const hit=locate(x,y);paintTarget(hit);
  const name=names[drag.id];
  const dest=!hit?'置きたいランクへ移動':hit.row<0?'未配置へ戻す':(st.rows[hit.row].n||'ランク')+' に配置';
  const feedback=name+' → '+dest;
  if(hint.textContent!==feedback)hint.textContent=feedback;
 }
 function scrollTick(){
  if(!drag?.active)return;
  const v=window.PT28Visible, x=drag.lastX, y=drag.pageY-(v?.frameTop??0);
  follow(x,y);
  const port=document.documentElement.dataset.docked33==='on'?document.querySelector('main>article'):null;
  const box=port?.getBoundingClientRect();
  if(box&&(x<box.left||x>box.right))return;
  const top=box?.top??v?.top??0,bottom=box?.bottom??v?.bottom??innerHeight;
  if(bottom<=top||x<0||x>window.innerWidth||y<top-8||y>bottom+8)return;
  const edge=Math.min(62,(bottom-top)/5);
  const power=y<top+edge?-1+(y-top)/edge:y>bottom-edge?1-(bottom-y)/edge:0;
  const delta=Math.round(22*Math.max(-1,Math.min(1,power)));
  if(!delta)return;
  if(port)port.scrollTop+=delta;
  else if(parent!==window&&v)parent.postMessage({ptTest27:'tierScroll',delta},(window.origin==='null'||window.origin.startsWith('file:'))?'*':window.origin);
  else window.scrollBy(0,delta)
 }
 function clearDrag(){
  const d=drag;drag=null;hint.style.minHeight='';
  clearInterval(scrollTimer);scrollTimer=0;
  paintTarget(null);ghost?.remove();ghost=null;
  document.body.classList.remove('pt29-dragging');
  if(d){
   d.source.classList.remove('pt29-source');
   try{if(d.source.hasPointerCapture?.(d.p))d.source.releasePointerCapture(d.p)}catch{}
  }
 }
 function cancel(){
  if(!drag)return;
  suppressClick=true;clearDrag();syncPicked();
 }
 function start(e,b,id){
  // Keep the native touch click. A vertical swipe must stay with the browser.
  if(tapMode&&e.pointerType==='touch')return;
  if(disposed||drag||e.isPrimary===false||e.button!==0)return;
  e.preventDefault();
  // A pending edit must not replace the button while it owns capture.
  if(document.activeElement&&root.contains(document.activeElement)&&document.activeElement.tagName==='INPUT')document.activeElement.blur();
  drag={id,p:e.pointerId,source:b,x:e.clientX,y:e.clientY,active:false,kind:e.pointerType};
  try{b.setPointerCapture(e.pointerId)}catch{}
 }
 function pastThreshold(e,d){
  return Math.hypot(e.clientX-d.x,e.clientY-d.y)>=(d.kind==='touch'?7:4)
 }
 function notePan(e){
  if(tapContact?.p!==e.pointerId)return;
  if(pastThreshold(e,tapContact))suppressClick=true
 }
 function movePointer(e){
  notePan(e);
  if(!drag||drag.p!==e.pointerId)return;
  if(e.pointerType==='mouse'&&e.buttons!==undefined&&!(e.buttons&1)){cancel();return}
  if(!drag.active){
   if(!pastThreshold(e,drag))return;
   hint.style.minHeight=Math.ceil(hint.getBoundingClientRect().height)+'px';drag.active=true;picked='';syncPicked();
   drag.source.classList.add('pt29-source');document.body.classList.add('pt29-dragging');
   ghost=el('div',{class:'pt28-ghost','aria-hidden':'true'},portrait(drag.id),el('span',{text:names[drag.id]}));
   const caption=ghost.children[1];
   caption.style.color=st.nameInk||'#ffffff';
   caption.style.background=st.nameInk&&contrast(st.nameInk)==='#ffffff'?'#f7f7f7ed':'#050506de';
   document.body.append(ghost);
   scrollTimer=setInterval(scrollTick,32);
  }
  e.preventDefault();drag.lastX=e.clientX;drag.pageY=e.clientY+(window.PT28Visible?.frameTop??0);
  follow(e.clientX,e.clientY)
 }
 function choose(id){
  if(picked&&picked!==id){const i=st.rows.findIndex(r=>r.ids.includes(id));if(i>=0){commit(picked,i,id,false);return}}
  picked=picked===id?'':id;syncPicked()
 }
 function end(e){
  if(tapContact?.p===e.pointerId){notePan(e);tapContact=null;return}
  if(!drag||drag.p!==e.pointerId)return;
  const d=drag;
  e.preventDefault();suppressClick=true;
  // Even a quick flick can end before the first coalesced pointermove arrives.
  const movedEnough=d.active||pastThreshold(e,d);
  const hit=movedEnough?locate(e.clientX,e.clientY):null;
  const tap=!movedEnough&&document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-char]')===d.source;
  clearDrag();
  if(hit)commit(d.id,hit.row,hit.anchor,hit.after);
  else if(tap)choose(d.id);
  else syncPicked()
 }
 function stopPointer(e){
  if(tapContact?.p===e.pointerId){tapContact=null;suppressClick=true}
  if(drag?.p===e.pointerId)cancel()
 }
 function onKey(e){
  if(e.key==='Escape'){if(drag)e.preventDefault();else if(!picked)setOpen(-1);cancel();picked='';syncPicked()}
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key?.toLowerCase()==='z'&&!drag&&!undo.disabled&&!['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName)&&root.contains(e.target)){e.preventDefault();undo.click()}
 }
 function onVis(){if(document.hidden)cancel()}
 function newDown(e){
  if(drag)return;
  if(e.isPrimary===false){if(tapContact)suppressClick=true;return}
  suppressClick=false;tapContact=null;
  if(tapMode&&e.pointerType==='touch'&&root.contains(e.target)
       &&(e.target.closest?.('[data-tier-zone]')||e.target.closest?.('.pt28-rank'))){
   tapContact={p:e.pointerId,x:e.clientX,y:e.clientY,kind:'touch'}
  }
 }
 function blockReplay(e){
  // Swallow only the compatibility click after this gesture, never the next physical press.
  if(suppressClick&&e.detail!==0&&root.contains(e.target)){
   suppressClick=false;e.preventDefault();e.stopImmediatePropagation()
  }
 }
 const signals=[
  [window,'pointerdown',newDown],[window,'pointermove',movePointer],[window,'pointerup',end],
  [window,'pointercancel',stopPointer],[window,'blur',cancel],[window,'pagehide',cancel],
  [document,'visibilitychange',onVis],[window,'keydown',onKey],[window,'click',blockReplay]
 ];
 for(const [host,event,fn] of signals)host.addEventListener(event,fn,event!=='blur');
 function detach(){for(const [host,event,fn] of signals)host.removeEventListener(event,fn,event!=='blur')}
 function tile(id){
  const b=el('button',{type:'button',class:'pt28-tile',title:names[id],draggable:false,'aria-label':names[id]},portrait(id),el('span',{class:'pt28-name',text:names[id]}));
  b.dataset.char=id;
  b.addEventListener('dragstart',e=>e.preventDefault());
  b.addEventListener('pointerdown',e=>start(e,b,id));
  b.addEventListener('lostpointercapture',e=>{if(drag?.source===b)stopPointer(e)});
  b.onclick=e=>{e.stopPropagation();if(!drag)choose(id)};
  return b
 }
 function zone(z,i){
  z.dataset.tierZone=String(i);
  z.onclick=e=>{if(picked&&!e.target.closest('[data-char]'))commit(picked,i)}
 }
 function updateRow(i,delta){const j=i+delta;if(j<0||j>=st.rows.length)return;const next=structuredClone(st);[next.rows[i],next.rows[j]]=[next.rows[j],next.rows[i]];replace(next)}
 // A color picker can emit many input events for a single change. Keep one undo point.
 let batch=null,openIndex=-1,rowViews=[];
 function finish(){batch=null}
 function applyLive(input,paint){
  if(batch!==input||!input){remember();batch=input||null}
  paint();undo.disabled=false;persist();
  if(ready&&pDetails.open)p.refresh()
 }
 function picker(cls,caption,onColor){
  const field=el('input',{type:'color',class:'pt30-'+cls,'aria-label':caption});
  function put(){
   if(!isColor(field.value))return;
   onColor(field.value.toLowerCase(),field)
  }
  field.oninput=put;
  field.onchange=()=>{put();finish()};
  field.onblur=finish;
  return field
 }
 function swatch(caption,field){
  return el('label',{class:'pt30-swatch',title:caption+'を変更'},field,el('span',{text:caption}))
 }
 function customValue(o,k,v){if(v===undefined)delete o[k];else o[k]=v}
 const titlePicker=picker('title-ink','タイトルの文字色',(v,f)=>changeGlobal('titleInk',v,f));
 const namePicker=picker('name-ink','キャラ名の文字色',(v,f)=>changeGlobal('nameInk',v,f));
 const normalTitle=btn('標準',()=>changeGlobal('titleInk',undefined), 'pt30-default');
 const normalName=btn('標準',()=>changeGlobal('nameInk',undefined), 'pt30-default');
 normalTitle.setAttribute('aria-label','タイトルの色をテーマの標準に戻す');
 normalName.setAttribute('aria-label','キャラ名の色を白に戻す');
 function changeGlobal(key,val,field){
  if(st[key]===val)return;
  applyLive(field,()=>{customValue(st,key,val);paintGlobal()})
 }
 function paintGlobal(){
  const t=st.titleInk||themeColor('--text','#f3f1ea'),k=st.nameInk||'#ffffff';
  titlePicker.value=t;namePicker.value=k;
  titleInput.style.color=st.titleInk||'';
  titleInput.style.backgroundColor=st.titleInk?contrast(t):'';
  normalTitle.disabled=!st.titleInk;normalName.disabled=!st.nameInk;
  for(const area of [board,tray]){
   area.style.setProperty('--pt30-caption',k);
   area.style.setProperty('--pt30-caption-plate',contrast(k)==='#ffffff'?'#f7f7f7ed':'#050506de')
  }
 }
 const search=el('input',{type:'search',placeholder:'名前で検索','aria-label':'未配置のキャラを検索',maxLength:40,autocomplete:'off'});
 const poolCount=el('span',{class:'pt30-pool-count'});
 const noResult=el('small',{class:'pt30-no-result'});
 const resetSearch=btn('解除',()=>{search.value='';filterPool();search.focus()},'pt30-clear');
 const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s/g,'').replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));
 function filterPool(){
  const filter=norm(search.value||'');let total=0,shown=0;
  for(const tile of tray.querySelectorAll('[data-char]')){
   const id=tile.dataset.char;
   tile.hidden=!!filter&&!norm(names[id]).includes(filter)&&!norm(id).includes(filter);
   total++;if(!tile.hidden)shown++
  }
  poolCount.textContent=filter?shown+' / '+total+'人':total+'人';
  noResult.textContent=!total?'全員を配置しました。ここにドラッグすると未配置に戻せます。':!shown?'該当する未配置キャラはいません。':'';
  noResult.hidden=shown!==0;resetSearch.disabled=!search.value
 }
 search.oninput=filterPool;
 function setOpen(index){
  openIndex=index;
  rowViews.forEach((v,i)=>v.expand(i===index))
 }
 function editRow(i){setOpen(openIndex===i?-1:i)}
 function setInk(i,value,field){
  const r=st.rows[i];if(r.ink===value)return;
  applyLive(field,()=>{customValue(r,'ink',value);rowViews[i].paint()})
 }
 function applyAll(i){
  const ink=st.rows[i].ink;
  if(!st.rows.some(row=>row.ink!==ink))return;
  applyLive(null,()=>{
   st.rows.forEach(row=>customValue(row,'ink',ink));
   rowViews.forEach(v=>v.paint())
  });
  status.textContent=ink?'全ランクに文字色を適用しました':'全ランクの文字色を自動に戻しました'
 }
 function makeRow(r,i){
  const rank=el('button',{type:'button',class:'pt28-rank',text:r.n||'–'});
  const z=el('div',{class:'pt28-zone','aria-label':(r.n||'ランク')+' の配置先'},...r.ids.map(tile));zone(z,i);
  const pickerInk=picker('ink','文字色',(v,f)=>setInk(i,v,f));
  const pickerBg=picker('bg','背景色',(v,f)=>{
   if(r.color.toLowerCase()!==v)applyLive(f,()=>{r.color=v;paint()})
  });
  const toggle=btn('編集',()=>editRow(i),'pt30-edit-toggle');
  const tools=el('div',{class:'pt28-settings pt30-row-tools'},swatch('文字色',pickerInk),swatch('背景色',pickerBg),toggle);
  const n=input(r.n,24);
  n.oninput=n.onchange=()=>{
   if(r.n!==n.value)applyLive(n,()=>{r.n=n.value;paint()})
  };
  n.onblur=finish;
  const auto=btn('自動',()=>setInk(i,undefined),'pt30-auto');
  const apply=btn('全行に反映',()=>applyAll(i),'pt30-apply');
  const samples=[['白','#ffffff'],['黒','#141414'],['金','#f5ca62'],['銀','#c4d0e3'],['赤','#d42a34'],['青','#2e86d3']].map(([name,hex])=>{
   const b=btn('',()=>setInk(i,hex),'pt30-sample');
   b.style.backgroundColor=hex;b.dataset.hex=hex;b.title='文字色を'+name+'に変更';
   b.setAttribute('aria-label',b.title);return b
  });
  const warning=el('small',{class:'pt30-low',text:'文字と背景が近い色です。自動で見やすい色に戻せます。'});
  const up=btn('↑',()=>{openIndex=i-1;updateRow(i,-1)},'pt30-up');
  const down=btn('↓',()=>{openIndex=i+1;updateRow(i,1)},'pt30-down');
  const del=btn('行を削除',()=>{
   if(st.rows.length<=1)return;
   if(r.ids.length&&!confirm('「'+(r.n||'この行')+'」を削除し、'+r.ids.length+'人を未配置に戻しますか？'))return;
   const next=structuredClone(st);next.rows.splice(i,1);openIndex=-1;replace(next)
  },'pt30-delete');
  up.disabled=i===0;down.disabled=i===st.rows.length-1;del.disabled=st.rows.length<=1;
  up.setAttribute('aria-label','行を上へ');down.setAttribute('aria-label','行を下へ');
  const done=btn('閉じる',()=>{setOpen(-1);toggle.focus()},'pt30-close');
  const edit=el('section',{class:'pt30-edit',id:'pt30-edit-'+i},
   el('div',{class:'pt30-rename'},label('ランク名',n),up,down,del),
   el('div',{class:'pt30-palette'},el('strong',{text:'文字色'}),...samples,auto,apply,done),warning);
  rank.onclick=()=>{if(picked)commit(picked,i);else editRow(i)};
  const row=el('div',{class:'pt28-row'},rank,z,tools,edit);
  function expand(on){
   edit.hidden=!on;toggle.textContent=on?'閉じる':'編集';
   for(const b of [rank,toggle]){b.setAttribute('aria-expanded',String(on));b.setAttribute('aria-controls','pt30-edit-'+i)}
   row.classList.toggle('pt30-open',on)
  }
  function paint(){
   const labelName=r.n||'ランク '+(i+1),fg=rankInk(r);
   rank.style.backgroundColor=r.color;rank.style.color=fg;
   rank.textContent=r.n||'–';rank.title=labelName+' の編集 / 選択キャラを配置';
   toggle.setAttribute('aria-label',labelName+' の編集を開閉');
   z.setAttribute('aria-label',labelName+' の配置先');
   pickerInk.value=fg;pickerBg.value=r.color.toLowerCase();
   pickerInk.setAttribute('aria-label',labelName+' の文字色');
   pickerBg.setAttribute('aria-label',labelName+' の背景色');
   auto.setAttribute('aria-pressed',String(!r.ink));
   for(const b of samples)b.setAttribute('aria-pressed',String(b.dataset.hex===r.ink));
   const low=dim(fg,r.color);
   rank.style.textShadow=low?'0 0 3px '+contrast(fg)+', 1px 1px 0 '+contrast(fg):'';
   warning.hidden=!low;
   apply.textContent=r.ink?'文字色を全行に反映':'全行を自動配色に';
   apply.title='文字色だけを変更し、背景色と配置は保持します'
  }
  paint();expand(openIndex===i);board.append(row);
  return {expand,paint}
 }
 function draw(save=true){
  if(disposed)return;if(drag)cancel();finish();
  if(openIndex>=st.rows.length)openIndex=-1;
  undo.disabled=!history.length;if(save)persist();else warn();board.replaceChildren();
  const remaining=unranked(st);tray.replaceChildren(...remaining.map(tile),noResult);zone(tray,-1);
  const placed=ids.length-remaining.length;
  count.textContent=placed+' / '+ids.length+' 配置済み';
  reset.disabled=!placed;add.disabled=st.rows.length>=10;
  rowViews=st.rows.map(makeRow);paintGlobal();filterPool();syncPicked();
  if(ready&&pDetails.open)p.refresh()
 }
 function updatePresets(){presetSelect.replaceChildren(el('option',{value:'',text:'保存済みプリセット'}),...Object.keys(presets).map(k=>el('option',{value:k,text:k})))}
 titleInput.oninput=titleInput.onchange=()=>{if(st.title!==titleInput.value)applyLive(titleInput,()=>{st.title=titleInput.value})};
 titleInput.onblur=finish;
 const count=el('strong',{class:'pt28-count'}), add=btn('＋ ランク追加',()=>{if(st.rows.length>=10){status.textContent='最大10行です';return}const next=structuredClone(st);openIndex=next.rows.length;next.rows.push({n:'NEW',color:'#9aa7b5',ids:[]});replace(next)}),
 reset=btn('全キャラを未配置へ',()=>{if(!st.rows.some(r=>r.ids.length))return;if(!confirm('全キャラクターを未配置へ戻しますか？ ランク設定は保持します。'))return;const next=structuredClone(st);next.rows.forEach(r=>r.ids=[]);replace(next)}),
 un=btn('選択中のキャラを未配置へ',()=>{if(picked)commit(picked,-1)});
 const png=btn('PNG保存',()=>{if(!ready){status.textContent='画像の準備が完了していません';return}p.save.click()},'primary');png.disabled=true;
 function presetMessage(value){presetStatus.textContent=value}
 function presetsCurrent(){
  try{
   if(localStorage.getItem(presetKey)===presetStamp)return true;
   presetWarning='プリセットの更新を検出しました。'+stale;
  }catch{presetWarning=damaged}
  warn();presetMessage(presetWarning);return false
 }
 function storePreset(){
  const k=presetName.value.trim();
  if(!validName(k))return presetMessage('プリセット名を1〜60文字で入力してください。予約名は使用できません。');
  if(presetWarning)return presetMessage(presetWarning);
  if(!presetsCurrent())return;
  if(Object.hasOwn(presets,k)&&!confirm('プリセット「'+k+'」を上書きしますか？'))return presetMessage('上書きを中止しました');
  try{
   const next={...presets,[k]:structuredClone(st)},raw=JSON.stringify(next);
   if(!presetsCurrent())return;
   localStorage.setItem(presetKey,raw);presetStamp=raw;presets=next;
   updatePresets();presetSelect.value=k;presetMessage('プリセットを保存しました')
  }catch{presetMessage('保存できません。既存プリセットを保持しました。'+recover)}
 }
 function loadPreset(){
  if(!presetsCurrent())return;
  try{
   const k=presetSelect.value;
   if(!Object.hasOwn(presets,k))throw Error('未選択');
   replace(valid(presets[k]));presetMessage('プリセットを読み込みました')
  }catch{presetMessage('プリセットを選択してください')}
 }
 const presetStatus=el('small',{class:'muted',role:'status'});
 out.oninput=()=>{generated='';q.className='qr hidden'};
 const shareBox=el('details',{class:'pt28-share'},el('summary',{text:'共有・プリセット'}),el('div',{class:'buttons'},
  btn('共有URL / QR生成',()=>{try{q.className='qr hidden';const s=share('9',st);out.value=generated=(pt55Page.protocol==='file:'||pt55Page.protocol==='about:')?s.code:s.url;qr(q,out.value);q.className='qr';status.textContent='共有内容を生成しました'}catch(e){status.textContent='QR生成不可：'+e.message}}),
  btn('共有コード生成',()=>{out.value=generated=share('9',st).code;q.className='qr hidden';status.textContent='現在の表の共有コードを生成しました'}),
  btn('コピー',()=>{if(!out.value.trim()){status.textContent='先に共有コードを生成してください';return}clip(out.value,status)}),
  btn('貼り付けた内容を復元',()=>{try{let raw=out.value.trim();if(raw.includes('#share='))raw=raw.split('#share=')[1];const d=dec(raw);if(d.v!==1||d.id!=='9')throw Error('対象外');replace(valid(d.o));status.textContent='復元しました'}catch(e){status.textContent='復元不可：'+e.message}})),out,q,
  el('div',{class:'split'},presetName,presetSelect),el('div',{class:'buttons'},btn('プリセット保存',storePreset),btn('プリセットを読み込む',loadPreset)),presetStatus);
 titleInput.setAttribute('aria-label','Tier表タイトル');
 titleInput.setAttribute('placeholder','タイトルを入力');
 const titleGroup=el('div',{class:'pt30-title-group'},label('Tier表タイトル',titleInput),swatch('文字色',titlePicker),normalTitle);
 const nameGroup=el('div',{class:'pt30-name-group'},swatch('キャラ名の色',namePicker),normalName);
 const poolTitle=el('div',{class:'pt30-pool-header'},el('h2',{text:'未配置キャラ'}),poolCount,el('div',{class:'pt30-search'},search,resetSearch),nameGroup);
 const top=el('div',{class:'pt28-top'},titleGroup,undo,png);
 const toolbar=el('div',{class:'pt28-tools buttons'},add,un,reset);
 const guide=el('div',{class:'pt30-guide'},hint,count);
 const byDrag=btn('ドラッグ',()=>setTouchMode(false),'pt32-drag');
 const byTap=btn('タップ配置・縦スクロール',()=>setTouchMode(true),'pt32-tap');
 const touchChoices=el('div',{class:'pt32-touch',role:'group','aria-label':'タッチ操作の切り替え'},byDrag,byTap);
 function setTouchMode(tap){
  if(drag)cancel();
  tapContact=null;tapMode=tap;
  editor.dataset.pt32Touch=tap?'tap':'drag';
  byDrag.setAttribute('aria-pressed',String(!tap));byTap.setAttribute('aria-pressed',String(tap));
  syncPicked()
 }
 const editor=el('section',{class:'pt28-editor'},top,warning,touchChoices,guide,board,toolbar,poolTitle,tray,
  el('small',{class:'pt28-source-note',text:'キャラクター44人。ロジャーJr.は『鉄拳8』公式のキャラクター画像を使用。'}),
  status,pDetails,shareBox);
 root.append(editor);setTouchMode(false);
 presetName.placeholder='プリセット名';presetName.setAttribute('aria-label','プリセット名');
 presetSelect.setAttribute('aria-label','保存済みの表');
 out.placeholder='共有コードをここに貼り付け';out.setAttribute('aria-label','共有コードまたはURL');
 pDetails.ontoggle=()=>{if(!disposed&&pDetails.open&&ready)p.refresh()};
 const observe=typeof MutationObserver==='function'?new MutationObserver(()=>{paintGlobal();if(ready&&pDetails.open)p.refresh()}):null;
 observe?.observe(document.documentElement,{attributeFilter:['data-theme'],attributes:true});
 if(imported)importNotice='共有された表を表示しています。編集するとこの端末に保存されます。';updatePresets();draw(false);
 Promise.all([preload(),loadBrand()]).then(([ok,brandOK])=>{if(disposed)return;ready=ok.every(Boolean)&&brandOK;p.save.disabled=!ready;png.disabled=!ready;if(ready){if(pDetails.open)p.refresh();status.textContent='キャラ画像44枚・ロゴ 準備完了'}else{status.textContent=brandOK?'一部キャラ画像の読み込みに失敗しました。PNG保存を停止しました':'PTロゴまたはフォントの読み込みに失敗しました。PNG保存を停止しました'}});
 const dispose=()=>{disposed=true;observe?.disconnect();clearDrag();detach()};
 dispose.canLeave=()=>!unsaved||confirm('この表の変更は端末に保存されていません。変更を破棄して移動しますか？ キャンセルすると共有コードを控えられます。');
 return dispose
 }
 return {initial,valid,unranked,moved,cropRect,metrics,renderPNG,mount,asset,loadBrand};
})();
