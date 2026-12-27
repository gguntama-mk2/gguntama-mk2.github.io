'use strict';
const _z24=(s)=>/^(?:[+−-]?\d[0-9A-Z .,%+×:/_−–-]*|[A-Z][0-9A-Z .,%+×:/_−–-]*)$/.test(String(s).trim())?"\"OPTIEngeEtienne\",\"OPTI Enge Etienne\",\"Corporate Logo Rounded ver3 Bold\",\"Corporate Logo Rounded ver3\",\"Corporate Logo Rounded\",\"コーポレート・ロゴ（ラウンド）ver3\",\"Yu Gothic UI\",\"Meiryo\",\"Noto Sans CJK JP\",sans-serif":"\"Corporate Logo Rounded ver3 Bold\",\"Corporate Logo Rounded ver3\",\"Corporate Logo Rounded\",\"コーポレート・ロゴ（ラウンド）ver3\",\"Yu Gothic UI\",\"Meiryo\",\"Noto Sans CJK JP\",sans-serif";

const PT=(()=>{

const C=[...PT_DATA.characters].sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
const R=PT_DATA.ranks;
const names=Object.fromEntries(C.map(c=>[c.id,c.name]));
const theme={gold:'#e9b85e',navy:'#6cb9ff',heat:'#ff786a',jade:'#62d2a4',steel:'#c5d0db',violet:'#c4a0ff'};
const el=(tag,props={},...children)=>{const e=document.createElement(tag);for(const[k,v]of Object.entries(props)){if(k==='class')e.className=v;else if(k==='text')e.textContent=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k in e)e[k]=v;else e.setAttribute(k,v);}e.append(...children);return e};
const btn=(t,fn,cls='')=>el('button',{type:'button',text:t,onclick:fn,class:cls});
const label=(t,e)=>el('label',{},t,e);
const input=(v='',max=100)=>el('input',{value:v,maxLength:max,autocomplete:'off'});
const num=(v,min,max,step=1)=>el('input',{type:'number',value:v,min,max,step,required:true});
const select=(options,value)=>{const e=el('select');for(let o of options){if(!Array.isArray(o))o=[o,o];e.append(el('option',{value:o[0],text:o[1]}));}e.value=value??e.options[0]?.value??'';if(e.selectedIndex<0)e.selectedIndex=0;return e};
const character=(v='',required=false)=>select([...(required?[[ '', '選択してください']]:[['','指定なし']]),...C.map(c=>[c.id,c.name])],v);
const rank=v=>select(['',...R].map(x=>[x,x||'指定なし']),v);
const palette=v=>select(Object.keys(theme),v||'gold');
const get=(k,def)=>{try{return pt55JSON(localStorage.getItem('pt-tools17-inspect26:'+k)??'null')??def}catch{return def}};
const set=(k,v)=>{try{localStorage.setItem('pt-tools17-inspect26:'+k,JSON.stringify(v));return true}catch{return false}};
const clip=async(value,node)=>{try{await navigator.clipboard.writeText(value);node.textContent='コピーしました'}catch{const t=el('textarea',{value,readOnly:true});node.replaceChildren(t);t.select();try{node.textContent=document.execCommand('copy')?'コピーしました':'コピー欄を選択してください';if(node.textContent==='コピー欄を選択してください')node.append(t)}catch{node.replaceChildren(t)}}};
const enc=o=>{const b=new TextEncoder().encode(JSON.stringify(o));if(b.length>9000)throw Error('共有コードの上限を超えています');return btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const dec=s=>{if(typeof s!=='string'||s.length>12000)throw Error('共有コードの上限を超えています');if(!/^[A-Za-z0-9_-]+={0,2}$/.test(s))throw Error('共有コードの形式を確認してください');return pt55JSON(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))};
const share=(id,o)=>{const code=enc({v:1,id,o});if(!/^https?:$/.test(pt55Page.protocol))return {url:'',code};const u=new URL(pt55Page.href);u.search='';u.hash='share='+code;return {url:u.href,code}};
const readShare=()=>{try{const h=pt55Page.hash;if(!h||h.length>12010)return null;const a=new URLSearchParams(h.slice(1)).getAll('share');if(a.length!==1)return null;const p=dec(a[0]);return p?.v===1&&['7','9','10','11','overlay-6'].includes(p.id)&&p.o&&typeof p.o==='object'&&!Array.isArray(p.o)?p:null}catch{return null}};
const qr=(canvas,txt)=>{const q=new PTQR(-1,PTQRLevel.L);q.addData(txt);q.make();const m=q.getModuleCount(),scale=4;canvas.width=canvas.height=(m+8)*scale;const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);c.fillStyle='#000';for(let y=0;y<m;y++)for(let x=0;x<m;x++)if(q.isDark(y,x))c.fillRect((x+4)*scale,(y+4)*scale,scale,scale)};
const download=(canvas,name,done=()=>{})=>{let finished=false;const finish=(ok,msg)=>{if(!finished){finished=true;done(ok,msg)}};try{canvas.toBlob(blob=>{if(finished)return;if(!blob){finish(false,'画像データを生成できませんでした');return}let u=null,a=null;try{u=URL.createObjectURL(blob);a=el('a',{href:u,download:name});document.body.append(a);a.click();finish(true,'PNGのダウンロードを要求しました。保存先を確認してください')}catch(e){finish(false,'ダウンロードを開始できませんでした')}finally{try{a?.remove()}catch{}if(u!==null){const url=u;setTimeout(()=>URL.revokeObjectURL(url),30000)}}},'image/png')}catch(e){finish(false,'画像データを生成できませんでした')}};
function fit(c,s,x,y,width,max=60,min=14,align='left',stroke=false){s=String(s??'').replace(/\s+/g,' ').trim();let size=max;c.textAlign=align;c.textBaseline='middle';while(size>min){c.font='400 '+size+'px '+_z24(s);if(c.measureText(s).width<=width)break;size--}c.font='400 '+size+'px '+_z24(s);if(c.measureText(s).width>width){let a=Array.from(s);while(a.length&&c.measureText(a.join('')+'…').width>width)a.pop();s=a.join('')+'…'}if(stroke){c.strokeStyle='#0c1016';c.lineWidth=Math.max(3,size*.1);c.lineJoin='round';c.strokeText(s,x,y)}c.fillText(s,x,y)}
function card(canvas,w,h,accent){canvas.width=w;canvas.height=h;const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#101824');g.addColorStop(1,'#253140');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle=accent;c.fillRect(36,34,80,6);c.fillStyle='#f4f4f5';fit(c,'PROJECT T',w-34,38,w-75,24,14,'right');return c}
function preview(w,h,file,draw){const can=el('canvas',{width:w,height:h,ariaLabel:'生成画像プレビュー'}),msg=el('div',{class:'muted'});let busy=false;const save=btn('PNG保存',()=>{if(busy)return;try{draw(can);if(can.pt35pending){msg.textContent='画像を読み込んでいます';return}busy=true;msg.textContent='PNG生成中…';download(can,file,(ok,message)=>{busy=false;msg.textContent=message})}catch(e){busy=false;msg.textContent='プレビューを生成できませんでした'}},'primary');msg.setAttribute('role','status');const box=el('div',{class:'preview'},can,el('small',{text:w+' × '+h+' px'}),el('div',{class:'buttons'},btn('プレビュー更新',()=>draw(can)),save),msg);can.pt35redo=()=>{draw(can);if(!can.pt35pending&&msg.textContent==='画像を読み込んでいます')msg.textContent='画像が準備できました。PNG保存を押してください'};return{can,box,save,refresh:()=>draw(can)}}
return {C,R,names,theme,el,btn,label,input,num,select,character,rank,palette,get,set,clip,enc,dec,share,readShare,qr,download,fit,card,preview};
})();

/* Local files and approved same-origin artwork for all shared pickers. */
const _z0=(()=>{
 const entries=new Map(),chosen=new Map(),crcTable=new Uint32Array(256);
 for(let i=0;i<256;i++){let c=i;for(let b=0;b<8;b++)c=(c>>>1)^((c&1)?0xedb88320:0);crcTable[i]=c>>>0}
 const crc=b=>{let c=0xffffffff;for(const v of b)c=crcTable[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0};
 const mt=p=>/\.webp$/i.test(p)?'image/webp':/\.png$/i.test(p)?'image/png':/\.jpe?g$/i.test(p)?'image/jpeg':'';
 const candidate=p=>!!mt(p)&&!/(?:^|\/)(?:__MACOSX|\.)|overview|comparison|(?:^|\/)(?:index|contact.?sheet|thumbnail|thumbs?)[._\/]/i.test(p)&&!p.includes('..');
 const textDecoder=new TextDecoder('utf-8',{fatal:true});
 const view=b=>new DataView(b);
 const byteLimit=12*1024*1024,packedLimit=byteLimit+65536,inspected=new WeakMap();
 function inspectBytes(bytes,mime){
  const info=_z3.photoInfo34(bytes,false,45000000,16384);
  if(info.mime!==mime)throw Error('画像形式不一致');
  return info;
 }
 async function inspectFile(file){
  if(!file||!mt(file.name)||!Number.isSafeInteger(file.size)||file.size<24||file.size>byteLimit)throw Error('PNG・JPEG・WebP、12MB以下の画像を選択');
  if(!inspected.has(file)){
   const bytes=new Uint8Array(await file.arrayBuffer());
   if(bytes.length!==file.size)throw Error('画像の読み込みが不完全です');
   inspected.set(file,inspectBytes(bytes,mt(file.name)));
  }
  return file;
 }
 async function scan(file){
  if(file.size<22||file.size>2e9)throw Error('ZIPサイズ非対応');
  const tail=await file.slice(Math.max(0,file.size-65557)).arrayBuffer(),d=view(tail);let end=-1;
  for(let i=d.byteLength-22;i>=0;i--)if(d.getUint32(i,true)===0x06054b50&&i+22+d.getUint16(i+20,true)===d.byteLength){end=i;break}
  if(end<0||d.getUint16(end+4,true)||d.getUint16(end+6,true))throw Error('通常の単一ZIPを選んでください');
  const total=d.getUint16(end+10,true),size=d.getUint32(end+12,true),off=d.getUint32(end+16,true);
  if(total!==d.getUint16(end+8,true)||total>5000||size>12e6||off+size>file.size-d.byteLength+end)throw Error('ZIP目録の上限または不正');
  const cd=view(await file.slice(off,off+size).arrayBuffer()),list=[];let i=0;
  for(let j=0;j<total;j++){
   if(i+46>cd.byteLength||cd.getUint32(i,true)!==0x02014b50)throw Error('ZIP目録が破損');
   const flags=cd.getUint16(i+8,true),method=cd.getUint16(i+10,true),checksum=cd.getUint32(i+16,true),packed=cd.getUint32(i+20,true),bytes=cd.getUint32(i+24,true),nl=cd.getUint16(i+28,true),ex=cd.getUint16(i+30,true),co=cd.getUint16(i+32,true),offset=cd.getUint32(i+42,true);
   if(i+46+nl+ex+co>cd.byteLength)throw Error('ZIP目録の範囲不正');
   let path='';try{path=textDecoder.decode(new Uint8Array(cd.buffer,i+46,nl))}catch{}
   if(candidate(path)&&!(flags&1)&&[0,8].includes(method)&&bytes>=24&&bytes<=byteLimit&&packed>0&&packed<=packedLimit&&(method!==0||packed===bytes)&&offset+30+packed<=off){
    const category=path.split('/').slice(0,2).join('/')||'画像';
    list.push({id:file.name+'::'+path,label:path.split('/').pop(),category,path,file,offset,method,packed,bytes,checksum,directory:off});
   }
   i+=46+nl+ex+co;
  }
  if(i!==cd.byteLength)throw Error('ZIP目録の余剰データ');
  return list;
 }
 async function read(e){
  if(e.direct)return inspectFile(e.file);
  if(!Number.isSafeInteger(e.bytes)||e.bytes<24||e.bytes>byteLimit||!Number.isSafeInteger(e.packed)||e.packed<1||e.packed>packedLimit||![0,8].includes(e.method)||(e.method===0&&e.packed!==e.bytes))throw Error('ZIP画像のサイズ不正');
  const d=view(await e.file.slice(e.offset,e.offset+30).arrayBuffer());
  if(d.byteLength!==30||d.getUint32(0,true)!==0x04034b50||d.getUint16(8,true)!==e.method||(d.getUint16(6,true)&1))throw Error('ZIP画像ヘッダーが不正');
  const start=e.offset+30+d.getUint16(26,true)+d.getUint16(28,true),end=start+e.packed;if(end>e.file.size||end>e.directory)throw Error('ZIP画像の範囲不正');
  const compressed=e.file.slice(start,end);let b;
  if(e.method===0)b=new Uint8Array(await compressed.arrayBuffer());
  else{
   if(typeof DecompressionStream!=='function')throw Error('圧縮ZIPの展開に対応していません。軽量WebP版を使用してください');
   b=new Uint8Array(e.bytes);
   const reader=compressed.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();let n=0;
   try{while(true){const {value,done}=await reader.read();if(done)break;if(value.byteLength>b.length-n){await reader.cancel();throw Error('展開上限を超過')}b.set(value,n);n+=value.byteLength}}finally{reader.releaseLock()}
   if(n!==e.bytes)throw Error('ZIP画像の展開サイズ不一致');
  }
  if(b.length!==e.bytes||crc(b)!==e.checksum)throw Error('画像CRC不一致');
  const mime=mt(e.path),info=inspectBytes(b,mime),file=new File([b],e.label,{type:mime});
  inspected.set(file,info);return file
 }
 function asData(file){return new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(String(f.result));f.onerror=no;f.readAsDataURL(file)})}
 function image(src){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error('画像を読み込めません'));im.src=src})}
 async function normalize(file,max=1920){
  await inspectFile(file);
  const src=await asData(file),im=await image(src);
  if(!im.width||!im.height||im.width*im.height>45e6)throw Error('画像の寸法上限');
  const ratio=Math.min(1,max/Math.max(im.width,im.height));
  if(ratio===1&&/^data:image\/(?:png|jpeg|webp);base64,/.test(src))return {src,im,label:file.name};
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*ratio));c.height=Math.max(1,Math.round(im.height*ratio));const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,c.width,c.height);
  const url=c.toDataURL('image/webp',.88);return {src:url,im:await image(url),label:file.name}
 }
 function cover(c,im,x,y,w,h){if(!im)return;const k=Math.max(w/im.width,h/im.height);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.imageSmoothingQuality='high';c.drawImage(im,x+(w-im.width*k)/2,y+(h-im.height*k)/2,im.width*k,im.height*k);c.restore()}
 function cropContain(c,im,x,y,w,h){if(!im)return;const k=Math.min(w/im.width,h/im.height);c.imageSmoothingQuality='high';c.drawImage(im,x+(w-im.width*k)/2,y+(h-im.height*k),im.width*k,im.height*k)}
 const current=k=>chosen.get(k)||null;
 // Only the web build opts in. Static origin paths are derived from the validated host,
 // never from a URL in the manifest or an input field.
 const catalogBase=()=>{
  if(document.documentElement.dataset.ptCatalog!=='1'||!/^https?:$/.test(pt55Page.protocol))return null;
  const base=new URL('backgrounds/',location.href);
  return base.origin===window.origin&&!base.username&&!base.password?base:null;
 };
 let catalog=null;
 async function getBytes(base,path,limit,signal){
  const job=new AbortController(),abort=()=>job.abort(),timeout=setTimeout(abort,limit===byteLimit?30000:12000);
  try{
   if(signal.aborted)throw Error();
   signal.addEventListener('abort',abort,{once:true});
   const res=await fetch(new URL(path,base),{signal:job.signal,mode:'same-origin',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:path==='catalog.json'?'no-cache':'default'});
   const type=(res.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
   if(res.status!==200||!res.body||Number(res.headers.get('content-length'))>limit||
      (type!==(path==='catalog.json'?'application/json':'image/webp')&&type!=='application/octet-stream'))throw Error();
   const reader=res.body.getReader(),chunks=[];let n=0;
   try{
    while(true){
     const {done,value}=await reader.read();if(done)break;
     n+=value.byteLength;if(n>limit)throw Error();chunks.push(value);
    }
   }finally{reader.releaseLock()}
   const bytes=new Uint8Array(n);let start=0;
   for(const chunk of chunks){bytes.set(chunk,start);start+=chunk.length}
   return bytes;
  }catch{abort();throw Error('共通背景を取得できませんでした。時間をおいてお試しください。')}
  finally{clearTimeout(timeout);signal.removeEventListener('abort',abort)}
 }
 function parseCatalog(bytes){
  const data=pt55JSON(textDecoder.decode(bytes)),ids=new Set();
  const valid=(v,n)=>typeof v==='string'&&v.trim()&&[...v].length<=n&&!/[\p{C}<>\/\\]/u.test(v);
  if(data?.version!==1||!Array.isArray(data.items)||data.items.length>1000)throw Error();
  return data.items.map(item=>{
   const {id,name,category,keywords=''}=item;
   if(typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id)||ids.has(id)||!valid(name,40)||!valid(category,20)||(keywords!==''&&!valid(keywords,100)))throw Error();
   ids.add(id);
   return {id:'site:'+id,site:id,label:name,category,path:[category,name,keywords].filter(Boolean).join(' · ')};
  });
 }
 async function remote(base,e,small,signal){
  const bytes=await getBytes(base,(small?'thumb/':'full/')+e.site+'.webp',small?131072:byteLimit,signal);
  const side=small?320:3840,info=_z3.photoInfo34(bytes,false,side*side,side);
  if(info.mime!=='image/webp')throw Error('画像の形式が正しくありません。');
  if(small)return new Blob([bytes],{type:info.mime});
  if(window.crypto?.subtle){
   const digest=new Uint8Array(await window.crypto.subtle.digest('SHA-256',bytes));
   if(Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')!==e.site)throw Error('画像が更新されました。ページを再読み込みしてください。');
  }
  const file=new File([bytes],e.site+'.webp',{type:info.mime});
  inspected.set(file,info);return file;
 }
 function picker(key,onPick,onClear=()=>{},opts={}){
  const {el,btn}=PT,details=el('details',{class:'pt38-library'}),status=el('small',{role:'status',class:'muted pt43-bg-status',tabIndex:0});
  const files=el('input',{type:'file',accept:'.zip,.png,.jpg,.jpeg,.webp',multiple:true,'aria-label':'画像またはZIPを追加'});
  const base=catalogBase();
  const filter=el('input',{type:'search',placeholder:base?'番号・画像名・作品名で検索':'画像名・分類で検索',maxLength:100,'aria-label':'背景を検索'}),category=el('select',{'aria-label':'背景の分類'});
  const grid=el('div',{class:'pt38-tiles'}),pager=el('div',{class:'pt38-pager'}),presets=opts.presets||[];
  let page=0,rows=[],urls=[],listing=null,thumbnails=null,pending=null,adding=false,watcher=null;
  const collator=new Intl.Collator('ja',{numeric:true});
  const thumbQueues=[Promise.resolve(),Promise.resolve()];let nextThumb=0;
  const chosenPreset=()=>presets.find(e=>e.preset===opts.activePreset?.());
  const thumbImage=el('img',{class:'pt43-selected-image',alt:'',hidden:true}),placeholder=el('span',{class:'pt43-selected-placeholder',text:'未選択'}),thumb=el('div',{class:'pt43-selected-thumb','aria-hidden':'true'},thumbImage,placeholder),name=el('span',{class:'pt43-selected-name',text:current(key)?.label||'背景未選択'}),selected=el('div',{class:'pt38-selected pt43-selected'},thumb,name);let thumbSrc='';
  const report=message=>{status.textContent=message;status.title=message;status.scrollTop=0};
  const selectedRow=()=>current(key)||chosenPreset()||null;
  const active=e=>e.preset!==undefined?!current(key)&&chosenPreset()?.preset===e.preset:current(key)?.entryId===e.id;
  const paintActive=()=>{for(const tile of grid.children)tile.setAttribute('aria-pressed',String(active(tile.ptBgRow)))};
  const updateSelected=()=>{const v=selectedRow(),src=v?.src||'';if(src!==thumbSrc){thumbSrc=src;if(src)thumbImage.src=src;else thumbImage.removeAttribute('src')}thumbImage.hidden=!src;placeholder.hidden=!!src;placeholder.textContent=v?'標準':'未選択';name.textContent=v?.label||'背景未選択';name.title=name.textContent;paintActive()};
  function cancelPick(){
   if(pending){pending.abort();pending=null;report('')}
  }
  async function pick(e){
   if(adding||pending?.id===e.id)return;
   cancelPick();
   if(e.preset!==undefined){
    try{opts.onPreset(e.preset);updateSelected();report('背景を適用しました')}catch(err){report('背景を適用できません。'+err.message)}
    return;
   }
   const job=new AbortController();job.id=e.id;pending=job;
   const valid=()=>pending===job&&details.open&&details.isConnected;
   report('選択した画像を読み込んでいます…');
   try{
    const blob=e.site?await remote(base,e,false,job.signal):await read(e);
    if(!valid())return;
    const v=opts.prepare?await opts.prepare(blob):await normalize(blob,opts.max||1920);
    if(!valid())return;
    const prev=current(key);v.entryId=e.id;v.label=e.label;chosen.set(key,v);
    try{onPick(v,blob)}catch(err){if(prev)chosen.set(key,prev);else chosen.delete(key);throw err}
    updateSelected();report('背景を適用しました');
   }catch(err){if(valid())report('背景を適用できません。'+err.message)}
   finally{if(pending===job)pending=null}
  }
  function dropTiles(){
   thumbnails?.abort();thumbnails=null;grid.replaceChildren();
   for(const u of urls)URL.revokeObjectURL(u);urls=[];
  }
  function paint(){
   dropTiles();if(!details.open)return;
   thumbnails=new AbortController();const {signal}=thumbnails;
   const q=filter.value.normalize('NFKC').toLowerCase().trim().split(/\s+/).filter(Boolean),cat=category.value;
   const matches=rows.filter(e=>(!cat||e.category===cat)&&(!q.length||q.every(word=>[e.path,e.label,e.category].some(s=>s.normalize('NFKC').toLowerCase().includes(word)))));
   const max=Math.ceil(matches.length/12);page=Math.max(0,Math.min(max-1,page));
   for(const e of matches.slice(page*12,page*12+12)){
    const tile=el('button',{type:'button',class:'pt38-tile',title:e.path||e.label}),im=e.preset==='legacy'?el('div',{class:'pt42-plain-thumb',text:'標準デザイン'}):el('img',{alt:'',loading:'lazy'});
    tile.ptBgRow=e;tile.append(im,el('span',{text:e.label}));grid.append(tile);tile.onclick=()=>pick(e);
    if(e.preset!==undefined){if(e.src)im.src=e.src;continue}
    const lane=nextThumb++%2;
    thumbQueues[lane]=thumbQueues[lane].then(async()=>{
     if(signal.aborted||!tile.isConnected)return;
     const blob=e.site?await remote(base,e,true,signal):await read(e);
     if(signal.aborted||!tile.isConnected)return;
     const u=URL.createObjectURL(blob);urls.push(u);im.src=u;
    }).catch(()=>{im.alt='プレビューなし';if(!e.site)tile.disabled=true});
   }
   const prev=btn('‹',()=>{page--;paint()}),next=btn('›',()=>{page++;paint()});
   prev.setAttribute('aria-label','前のページ');next.setAttribute('aria-label','次のページ');
   prev.disabled=page===0;next.disabled=page>=max-1;
   pager.replaceChildren(prev,el('span',{text:(max?page+1:0)+' / '+max+' ページ · '+matches.length+'件'}),next);paintActive();
  }
  function groups(){
   const old=category.value,compare=(a,b)=>collator.compare(a.path,b.path);
   rows=[...presets,...[...entries.values()].sort(compare),...(catalog||[])];
   const options=[...new Set(rows.map(e=>e.category))].sort(collator.compare);
   category.replaceChildren(el('option',{value:'',text:'すべての分類'}),...options.map(x=>el('option',{value:x,text:x})));
   category.value=options.includes(old)?old:'';paint();
  }
  files.onchange=async()=>{
   if(adding)return;
   cancelPick();adding=true;let n=0,errors=[];
   try{
    for(const f of Array.from(files.files||[])){
     try{
      const list=/\.zip$/i.test(f.name)?await scan(f):candidate(f.name)?[{id:f.name+'::'+f.size,path:f.name,label:f.name,category:'追加画像',file:f,direct:true}]:[];
      for(const e of list){entries.set(e.id,e);n++}
     }catch(err){errors.push(f.name+'：'+err.message)}
    }
    report(n+'件の画像を登録しました'+(errors.length?' ／ '+errors.join('、'):''));
    filter.value=category.value='';page=0;groups();
   }finally{adding=false;files.value=''}
  };
  filter.oninput=category.onchange=()=>{page=0;paint()};
  const clear=btn('背景を外す',()=>{cancelPick();chosen.delete(key);onClear();updateSelected();report('背景を外しました')});
  details.append(el('summary',{text:opts.title||'共通背景ライブラリ'}),selected,
   el('div',{class:'pt38-file'},files,el('small',{text:base?'共通背景は1ページ12件です。画像やWebPのZIPもこの端末で追加できます。':'WebPのZIPをそのまま選べます。表示中の最大12枚と選択画像だけを読み込みます。'})),
   el('div',{class:'pt38-filter'},filter,category,clear),status,grid,pager);
  function close(){
   listing?.abort();listing=null;cancelPick();dropTiles();
   watcher?.disconnect();watcher=null;
  }
  async function open(){
   if(!details.isConnected||!details.open||watcher)return;
   if(typeof MutationObserver==='function'){
    watcher=new MutationObserver(()=>{if(!details.isConnected)close()});
    for(let parent=details.parentNode;parent;parent=parent.parentNode)watcher.observe(parent,{childList:true});
   }
   groups();if(!base||catalog||listing)return;
   const job=new AbortController(),loading='共通背景の一覧を読み込んでいます…';
   listing=job;report(loading);
   try{
    const bytes=await getBytes(base,'catalog.json',524288,job.signal);
    if(job.signal.aborted||!details.isConnected||!details.open)return;
    catalog=parseCatalog(bytes);groups();
    if(status.textContent===loading)report(catalog.length?'共通背景を'+catalog.length+'件読み込みました。':'');
   }catch{
    if(!job.signal.aborted&&status.textContent===loading)report('共通背景を読み込めません。開き直すと再試行します。端末の画像は引き続き使えます。');
   }finally{if(listing===job)listing=null}
  }
  details.ptBgReset=()=>{cancelPick();chosen.delete(key);updateSelected()};
  details.ptBgSync=updateSelected;details.ontoggle=()=>details.open?open():close();
  updateSelected();if(opts.open){details.open=true;queueMicrotask(open)}
  return details;
 }
 return {scan,read,normalize,current,picker,cover,cropContain,crc,chosen};
})();
