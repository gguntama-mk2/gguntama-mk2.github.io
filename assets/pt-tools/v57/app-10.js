'use strict';

// Test35. Reuse the original local eye strips and badges. Keep the native image data out of saved settings.
const _z6=(()=>{
 const cache=new Map(), family="\"Corporate Logo Rounded ver3 Bold\",\"Corporate Logo Rounded ver3\",\"Corporate Logo Rounded\",\"コーポレート・ロゴ（ラウンド）ver3\",\"Yu Gothic UI\",\"Meiryo\",\"Noto Sans CJK JP\",sans-serif";
 const eye=id=>window.PTStats33?.obs?.eyeForSlug(id);
 function decode(src){
   if(!src||!src.startsWith('data:image/webp;base64,'))return null;
   if(cache.has(src))return cache.get(src);
   const record={image:null,done:false};
   record.promise=new Promise(resolve=>{
     const im=new Image();
     im.onload=()=>{record.image=im;record.done=true;resolve()};
     im.onerror=()=>{record.done=true;resolve()};
     im.src=src;
   });
   cache.set(src,record);return record;
 }
 function use(can,sources){
   const rows=sources.map(decode),pending=rows.filter(r=>r&&!r.done),rev=can.pt35revision=(can.pt35revision||0)+1;
   can.pt35pending=!!pending.length;
   if(pending.length)Promise.all(pending.map(r=>r.promise)).then(()=>{
      if(can.pt35revision===rev&&can.isConnected!==false)can.pt35redo?.();
   });
   return rows.map(r=>r?.image||null)
 }
 function photo(c,img,x,y,w,h){
   if(!img)return;
   const k=Math.min(w/img.width,h/img.height),dw=img.width*k,dh=img.height*k;
   c.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh)
 }
 function match(can,st,ratings){
   const {C,names}=PT,photos=use(can,C.map(r=>eye(r.id)));
   can.width=1920;can.height=1080;
   const c=can.getContext('2d'),map=new Map(st.rows.map(r=>[r.id,r]));
   function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
   function print(v,x,y,w,sz,color,anchor='left',min=15){
     c.fillStyle=color;c.textBaseline='middle';c.textAlign=anchor;
     v=String(v||'');if(!v)return;
     for(;;){c.font='400 '+sz+'px '+_z24(v);if(sz<=min||c.measureText(v).width<=w)break;sz--}
     if(c.measureText(v).width>w){let a=Array.from(v);while(a.length&&c.measureText(a.join('')+'…').width>w)a.pop();v=a.join('')+'…'}
     c.fillText(v,x,y)
   }
   const own=C.findIndex(r=>r.id===st.self),head=own<0?36:330;
   rect(0,0,1920,1080,'#0e0f12');
   if(own>=0)photo(c,photos[own],36,22,272,68);
   print(names[st.self]||'自キャラ未指定',head,54,416,49,'#faf7ed');
   print('キャラクター相性表　/　自己評価',head+440,59,610,34,'#e7bf70');
   print('評価済み  '+st.rows.filter(r=>r.rating!=='').length+' / '+C.length,1580,60,278,28,'#dfdedd','right');
   print('PROJECT T',1888,57,268,36,'#edc779','right');
   rect(32,106,1856,2,'#6d6554');
   const colors={'-2':['#f4a7a3','#52282a'],'-1':['#f2c097','#4c3524'],'0':['#d1dbeb','#343e4c'],'1':['#a2e6d2','#164239'],'2':['#c9f6b7','#284a26'],'':['#a6a6aa','#232529']};
   C.forEach(({id,name},i)=>{
     const row=map.get(id)||{rating:'',note:''},x=32+(i%4)*467,y=125+Math.floor(i/4)*85;
     const [ink,bg]=colors[row.rating];
     rect(x,y,455,79,'#1b1c20');
     photo(c,photos[i],x+6,y+17,176,44);
     const cy=y+(row.note?23:39);
     print(name,x+192,cy,125,25,'#f8f8f7');
     rect(x+323,cy-17,126,35,bg);
     print(ratings[row.rating],x+386,cy,117,22,ink,'center');
     print(row.note,x+192,y+58,255,19,'#c9c9cc');
   });
 }
 return {match,eye}
})();

const _z7=(()=>{
const {el,btn,preview,share,dec,clip,names,theme}=PT;
const dark='#101720';
const panel='#202c3b';
const white='#f4f4f5';
const muted='#bac5d4';
let jaGraphemes;function units(s){return typeof Intl!=='undefined'&&typeof Intl.Segmenter==='function'?[...(jaGraphemes??=new Intl.Segmenter('ja',{granularity:'grapheme'})).segment(s)].map(x=>x.segment):Array.from(s)}
function normalized(s){return String(s??'').replace(/\s+/g,' ').trim()}
function linesAt(c,parts,w){const out=[];let line='';for(const ch of parts){if(line&&c.measureText(line+ch).width>w){out.push(line.trimEnd());line=''}if(!line&&ch===' ')continue;line+=ch}if(line)out.push(line.trimEnd());return out.length?out:['']}
function layout(c,s,w,h,max=48,min=16,cap=1){
 const text=normalized(s),parts=units(text);let size=max,lines=[],lh=0,limit=0;
 for(;size>=min;size--){c.font='700 '+size+'px system-ui,sans-serif';lh=Math.ceil(size*1.23);limit=Math.min(cap,Math.floor(h/lh));if(limit<1)continue;lines=linesAt(c,parts,w);if(lines.length<=limit&&lines.every(x=>c.measureText(x).width<=w))return {lines,size,lh,truncated:false}}
 size=min;c.font='700 '+size+'px system-ui,sans-serif';lh=Math.ceil(size*1.23);limit=Math.min(cap,Math.floor(h/lh));if(limit<1)return {lines:[],size,lh,truncated:!!text};lines=linesAt(c,parts,w);
 const overflow=lines.length>limit||lines.some(x=>c.measureText(x).width>w);lines=lines.slice(0,limit);if(overflow){const i=lines.length-1;let a=units(lines[i]);while(a.length&&c.measureText(a.join('')+'…').width>w)a.pop();lines[i]=c.measureText('…').width<=w?a.join('')+'…':'';for(let j=0;j<i;j++)if(c.measureText(lines[j]).width>w){let v=units(lines[j]);while(v.length&&c.measureText(v.join('')+'…').width>w)v.pop();lines[j]=c.measureText('…').width<=w?v.join('')+'…':''}}
 return {lines,size,lh,truncated:overflow}
}
function begin(canvas,w,h,accent=theme.gold,kicker=''){
 const jp="\"Corporate Logo Rounded ver3 Bold\",\"Corporate Logo Rounded ver3\",\"Corporate Logo Rounded\",\"コーポレート・ロゴ（ラウンド）ver3\",\"Yu Gothic UI\",\"Meiryo\",\"Noto Sans CJK JP\",sans-serif";
 canvas.width=w;canvas.height=h;const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,dark);g.addColorStop(1,'#283647');c.fillStyle=g;c.fillRect(0,0,w,h);const cut=[];const bounds=[];
 const rect=(x,y,bw,bh,color)=>{if(x<0||y<0||bw<0||bh<0||x+bw>w||y+bh>h)throw Error('画像領域外');c.fillStyle=color;c.fillRect(x,y,bw,bh)};
 const text=(s,x,y,bw,bh,opt={})=>{if(x<0||y<0||bw<=0||bh<=0||x+bw>w||y+bh>h)throw Error('文字領域外');const q=layout({set font(v){c.font=v.replace('system-ui,sans-serif',_z24(s)).replace(/^700 /,'400 ')},get font(){return c.font},measureText:v=>c.measureText(v)},s,bw,bh,opt.max??48,opt.min??16,opt.lines??1);if(q.truncated)cut.push(opt.field||'文字');c.font='400 '+q.size+'px '+_z24(s);c.fillStyle=opt.color||white;c.textBaseline='middle';c.textAlign=opt.align||'left';const tx=c.textAlign==='center'?x+bw/2:c.textAlign==='right'?x+bw:x;const top=y+(bh-q.lines.length*q.lh)/2;q.lines.forEach((v,i)=>c.fillText(v,tx,top+(i+.5)*q.lh));bounds.push({x,y,w:bw,h:bh,field:opt.field||'',lines:q.lines,size:q.size,lh:q.lh});return q};
 rect(0,0,w,7,accent);text(kicker,46,20,w*.61,50,{color:accent,max:24,min:14});text('PROJECT T',w-250,20,204,50,{align:'right',max:25,min:14});
 return {rect,text,cut,bounds,finish:()=>({width:w,height:h,truncated:[...new Set(cut)],bounds})}
}

// Test 36. Local VS art with authentic character-name lettering.
// Coordinates are relative to the outside edge on both sides of the source.
// Keep the lettering through its last pixel, exclude the inward stage graphic.
function vsCoverage36(x,y,upload){
 const fade=(a,b,u)=>{const t=Math.min(1,Math.max(0,(u-a)/(b-a)));return t*t*(3-2*t)};
 const inner=fade(523,760,x);
 const end=1044-230*inner;
 let opacity=(1-fade(end-151,end,y))*(1-fade(918,977,y)*fade(234,100,x));
 if(y>739)opacity*=1-fade(518,713,x)*fade(741,814,y);
 opacity*=1-fade(724,865,x)*fade(500,612,y);
 if(upload)opacity*=1-fade(852,989,y);
 return opacity;
}
const _z23=pt55Lazy({"art":{"alisa":["@A9a50b3f10b2a91e71ec8","@A3244ad6722dc0a7f754b"],"anna":["@A9fdd9ce539a6a4386aca","@A63d0ef113594447e632b"],"armorking":["@A45193f15dce9e1e2e426","@Ab48fbd500563cfc2624a"],"asuka":["@A3a6a31b678b0711d8c92","@A7d8878b5b470f8d5f263"],"azucena":["@Aeeef102926b2e7c8d52a","@A32aecd829fc3d3474bcf"],"bryan":["@Ab999ec0bbdcf3a41bc6c","@A310322ba6fac5b777a87"],"bob":["@A0e73cb2b23c9d1909f85","@A8095849a063d023d1e0b"],"claudio":["@A4767a67c187e0f762ef0","@A2bd301556bc0180bce6f"],"clive":["@Aaa6292ea717c022cd418","@A43a00ce7505b362fe689"],"devil-jin":["@A78f36a91ac4f69d635a0","@A1b880dd03afda6aa8d51"],"dragunov":["@A44b62c791de4fd694613","@Aaf5e5797f29898313608"],"eddy":["@Ab4f2bf1d62c1b31a5125","@Af5de858182e96b53e75d"],"fahkumram":["@Aceeb07cdaca451cba4b8","@A99a936ae9cb27ee1714a"],"feng":["@Ae55eeb8a2c9c1564b3f0","@Ad5edb52d6eb48336a42c"],"heihachi":["@Ac10dda582129d177053e","@Af57e29931951e2808548"],"hwoarang":["@A5e14b0e49c10efda08ea","@A705c415b51186b58aee0"],"jin":["@Abc31bc839f79c9bbec06","@A16915a59030ec9fd13e8"],"kazuya":["@A2f69c237314e9a6df8ce","@A2e842932fa04d4dd7935"],"jun":["@A1d899fa2d3f331ba43b9","@A4a2f0fd5060ce38d23d1"],"jack8":["@A2552591fdcade287697d","@A8b0afd4e0145f4c79105"],"king":["@A92dc041b718bad84fb17","@A34ef335e677cf0aa6ee9"],"kuma":["@A13786284d1c73648e64f","@A8ffd7af96f8f0fe98a06"],"kunimitsu":["@A1613f778af1889a99713","@A6a02890a53720a62dd6d"],"lars":["@A494e72d81f6d1733085f","@A56195fbc4a53edd7c063"],"law":["@A513bcde271209678fa84","@Afcb38a14c9da0b576be0"],"leroy":["@A383de746852c1d0de517","@A912661c6a87c9b8a4138"],"leo":["@A0f53a20637716f450a23","@Af0e5729c17cd0da61913"],"lee":["@A58ccd2d105e22443c456","@Ae6b166318d910864b51d"],"lidia":["@A8cca477fda29d65d0d39","@A632f44f95c97e196fe8c"],"lili":["@Abb03ac7feb09f365eb43","@Acbb90bf1262d3ba633ef"],"nina":["@Ac9287f248a51c5aef9d7","@Af9db7fd75322f63fffd1"],"miary":["@Aba2302069722694e8293","@Ab5573735e64d68afc715"],"paul":["@A77cf1d63a23fc90971b1","@Adf4c92bfd3dd0da880a6"],"panda":["@A2032d2c2f58d12076cf3","@A4a6d4c22a86927d0f495"],"raven":["@A2528a0ee8ee2a317670a","@Af7f78c6aa4e8e2779bbd"],"reina":["@A32e6b91a65b53567edda","@Aa480f88ea4b1c61746dc"],"roger-jr":["@Ac9926c5d8f2c407ed1fe","@Ab179e390d2a75ccbf8b8"],"victor":["@A8da4bad9190ffb1888cb","@Abb6b3aae5c17359dcb95"],"shaheen":["@A030c0834ee3a2c14e850","@A41a623017992ffd05fec"],"steve":["@A514587fd6f6fa218f28f","@A6e8738c39d7a8133bcfb"],"xiaoyu":["@A797b46de96c6664a54a9","@A4281b46a28fdb8ebe54e"],"zafina":["@Afcfeb5ad625780f6f732","@A422a58d30050d08e4b55"],"yoshimitsu":["@A37230c7016685273517b","@A6565b79e5b922efbc24d"]},"center":"@A41a3c42503a9382e9b2a","custom":"@A26c1946e05620f54b63a","back":"@Ac2c0a1707853a7248de4"});
const vsSession35=new WeakMap();
const vsSides35=['left','right'];
function vsInstall35(form,fields,p,help){
 const state={imgs:{},slots:[{},{}],pending:0,failed:0,redraw:()=>{}};vsSession35.set(p.can,state);
 const status=el('small',{role:'status'}),notes=el('small',{role:'status'}),more=el('details',{class:'pt35-vs-crop'},el('summary',{text:'手元のVS画面からパネルを切り出す'}));
 help.textContent='公式VS画面のキャラ名入りパネル '+Object.keys(_z23.art).length+' / '+PT.C.length+'キャラ。範馬勇次郎は素材未収録です。';
 more.append(el('p',{text:'左右それぞれ、選択したキャラが同じ側に写る16:9のVS画面を指定してください。キャラ名が入った左右のパネルを切り出します。プレイヤー名やIDが写っていない対戦画面を使用し、保存前に切り抜き範囲を確認してください。'}));
 function caption(){status.textContent=vsSides35.map((side,j)=>{
   const id=fields[side].value,slot=state.slots[j];
   return (j?'右':'左')+'　'+(!id?'未選択':names[id]+' ・ '+(slot.image?'取込済み':fields.portraitStyle?.value==='chest'&&PT57Portrait.has(id)?'チェストアップ':_z23.art[id]?'VSパネル':'素材未収録'));
 }).join('　／　')+(state.pending?'　読込中…':'')+(state.failed?'　読込失敗。画像を指定し直してください。':'')}
 for(const [j,side] of vsSides35.entries()){
   const name=j?'右':'左',slot=state.slots[j],input=el('input',{type:'file',accept:'image/jpeg,image/png,image/webp'});
   const clear=btn('差し替え画像を外す',()=>{reset(fields[side].value);p.refresh()});
   const key=el('span');
   function reset(id){slot.token={};slot.id=id;slot.busy=false;slot.image=null;clear.disabled=true;input.value='';input.disabled=!id;key.textContent=name+'側　'+(names[id]||'キャラを選択');notes.textContent=''}
   slot.reset=reset;reset(fields[side].value);
   input.addEventListener('change',async()=>{
      const file=input.files?.[0],id=fields[side].value;
      if(!file||!id)return;
      const token=slot.token={};slot.busy=true;clear.disabled=false;input.value='';p.refresh();
      let url;
      try{
       if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>16000000)throw Error('16 MB以内のJPEG・PNG・WebPを選択してください。');
       const bytes=new Uint8Array(await file.arrayBuffer());
       const info=_z3.photoInfo34(bytes,false,34000000,7680);
       if(info.mime!==file.type)throw Error('画像形式不一致');
       if(slot.token!==token||fields[side].value!==id)return;
       const src=new Image();url=URL.createObjectURL(file);
       await new Promise((resolve,reject)=>{src.onload=resolve;src.onerror=()=>reject(Error('画像を読み込めません。'));src.src=url});
       if(slot.token!==token||fields[side].value!==id)return;
       const w=src.naturalWidth,h=src.naturalHeight;
       if(w<640||w>7680||Math.abs((w/h)/(16/9)-1)>.012)throw Error('横640〜7680 pxの16:9のVS画面を選択してください。');
       const tile=el('canvas',{width:579,height:720}),g=tile.getContext('2d'),sw=h*868/1080;
       g.drawImage(src,j?w-sw:0,h*5/1080,sw,h*863/1080,0,0,579,720*863/1070);
       // Stop before any player ID. Feather a narrow strip below the lettering into the backdrop.
       g.drawImage(src,j?w-sw:0,h*858/1080,sw,h*10/1080,0,580,579,85);
       const pic=g.getImageData(0,0,579,720);
       for(let y=0;y<720;y++)for(let x=0;x<579;x++){
        const at=(y*579+x)*4,mask=vsCoverage36((j?578-x:x)*868/579,y*1070/720+5,true);
        if(!mask)pic.data.fill(0,at,at+4);
        else pic.data[at+3]=Math.round(pic.data[at+3]*mask);
       }
       g.putImageData(pic,0,0);
       slot.image=tile;notes.textContent=name+'側の切り抜きを反映しました。';
      }catch(e){if(slot.token===token)notes.textContent=e.message+(slot.image?' 直前の画像を維持しました。':'')}
      finally{if(url)URL.revokeObjectURL(url);if(slot.token===token){slot.busy=false;clear.disabled=!slot.image;p.refresh()}}
   });
   more.append(el('div',{class:'pt35-vs-slot'},el('label',{},key,input),clear));
 }
 more.append(notes,el('small',{text:'取込画像は今回のプレビューとPNGだけに使用します。端末保存・共有コードには含まれません。キャラを変更すると、その側の差し替え画像を外します。'}));
 form.append(status,more);
 state.redraw=()=>{
  caption();
  p.save.disabled=!fields.left.value||!fields.right.value||!!state.pending||!!state.failed;
 };
}
function versus(can,s){
 const a=theme[s.theme]||theme.gold,b=begin(can,1280,720,a,''),c=can.getContext('2d'),session=vsSession35.get(can);
 const W=1280,H=720;
 b.rect(0,0,W,H,'#0e0d13');c.imageSmoothingQuality='low';
 function load(key,src){
   if(!session||!src)return null;
   if(!session.imgs[key]){
    const ticket=session.imgs[key]={img:null,busy:true,error:false};
    const done=(img,error)=>{if(session.imgs[key]!==ticket)return;ticket.img=img;ticket.busy=false;ticket.error=error;if(can.isConnected!==false&&session.request)session.request()};
    PT57Portrait.load(src,()=>session.imgs[key]===ticket,1024).then(img=>done(img,false),()=>done(null,true));
   }
   const t=session.imgs[key];if(t.busy)session.pending++;
   else if(t.error)session.failed++;
   return !t.busy&&!t.error?t.img:null;
 }
 if(session){
  session.pending=session.failed=0;session.request=()=>versus(can,s);
  // Retain just the mark and the current pair, even on a full roster sweep.
  for(const k of Object.keys(session.imgs))if(k!=='center'&&k!=='custom'&&k!=='back'&&k!=='left_'+s.left+'_'+(s.portraitStyle||'panel')&&k!=='right_'+s.right+'_'+(s.portraitStyle||'panel')){
   delete session.imgs[k];
  }
 }
 // The same source supplied two distinct orientations, including the game lettering.
 const tag=normalized(s.middle)||'VS',custom=tag!=='VS';
 const center=load(custom?'custom':'center',custom?_z23.custom:_z23.center);
 const backdrop=load('back',_z23.back);
 const art=vsSides35.map((side,j)=>{
   const id=s[side],slot=session?.slots[j];
   if(slot&&slot.id!==id)slot.reset(id);
   if(slot?.busy)session.pending++;
   if(slot?.image)return slot.image;
   const mode=s.portraitStyle||'panel';return load(side+'_'+id+'_'+mode,mode==='chest'&&PT57Portrait.has(id)?PT57Portrait.source(id,true):_z23.art[id]?.[j])
 });
 if(backdrop){
  c.save();c.globalAlpha=.71;c.drawImage(backdrop,0,0,W,H);c.restore();
  const shade=c.createLinearGradient(0,405,0,H);shade.addColorStop(0,'rgba(7,7,12,0)');shade.addColorStop(.77,'rgba(7,7,12,.62)');shade.addColorStop(1,'rgba(4,5,8,.95)');b.rect(0,405,W,H-405,shade)
 }
 for(let j=0;j<2;j++){
  if(art[j]){const chest=s.portraitStyle==='chest'&&PT57Portrait.has(s[vsSides35[j]])&&!session?.slots[j]?.image;if(chest){const x=j?701:0;c.imageSmoothingQuality='high';_z0.cropContain(c,art[j],x,25,579,570);b.text(names[s[vsSides35[j]]]||'',x+14,550,551,47,{max:35,min:18,align:'center',color:'#f5f0ea'})}else c.drawImage(art[j],j?701:0,0,579,H);}
  else{
   b.text(names[s[vsSides35[j]]]||'キャラを選択',j?770:40,163,470,155,{max:66,min:24,lines:2,align:'center'});
   const msg=!s[vsSides35[j]]?'':session?.pending?'読込中':session?.failed?'読込失敗':'VSパネル未収録';
   if(msg)b.text(msg,j?770:40,325,470,64,{max:26,color:'#ccc7bc',align:'center'});
  }
 }
 if(center)c.drawImage(center,533,0,214,510);
 if(custom||!center){
  c.save();c.shadowColor='rgba(8,4,12,.95)';c.shadowBlur=7;c.shadowOffsetY=3;
  b.text(tag,427,255,426,142,{max:73,min:18,lines:2,color:a,field:'中央テキスト',align:'center'});
  c.restore()
 }
 for(let j=0;j<2;j++){
  const who=normalized(j?s.rn:s.ln);
  if(!who)continue;
  c.save();
  c.shadowColor='#000';c.shadowBlur=7;c.shadowOffsetY=2;
  b.text(who,j?706:64,578,510,102,{align:j?'right':'left',max:46,min:18,lines:2,field:(j?'右':'左')+'プレイヤー名',color:a});
  c.restore()
 }
 session?.redraw();
 return b.finish()
}
function contrast(hex){const rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.179?'#000000':'#ffffff'}
function top(can,s,ranks){return s.layout==='champion'?_z9.champion40(can,s,ranks):s.layout==='arena'?_z9.arena40(can,s,ranks):_z9.top(can,s,ranks)}
function smartPreview(w,h,file,draw){let detail=null;const message=el('small',{class:'card-fit-status'});message.setAttribute('role','status');const p=preview(w,h,file,can=>{detail=draw(can);message.textContent=detail.width+' × '+detail.height+' px / '+(detail.truncated.length?'画像内省略：'+detail.truncated.join('・')+'。全文は入力欄・元データを確認':'文字の省略なし')});p.box.className+=' card02-preview';p.box.querySelector('small').className='card02-original-size';p.box.append(message);return {...p,details:()=>detail}}
function profileShare(key,fields,state,apply){const out=el('textarea',{rows:3,maxLength:12000}),msg=el('small'),box=el('details',{},el('summary',{text:'入力内容の共有・復元'}));function clean(raw){if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('共有形式不正');const res={};for(const [k,e]of Object.entries(fields)){let v=raw[k]??((key==='12'&&k==='portraitStyle')?'panel':(key==='14'&&['ff','fn','plateLayout','plateColor','inkColor'].includes(k))?e.value:'');if(typeof v!=='string')throw Error('項目形式不正');if(k==='id'&&key==='7'){res[k]='';continue}const opts=e.options;if(e.tagName==='SELECT'&&opts?.length&&!Array.from(opts).some(o=>o.value===v))throw Error('選択項目不正');const lim=e.maxLength;if(Number.isInteger(lim)&&lim>=0&&v.length>lim)throw Error('文字数上限');res[k]=v}return res}
 box.append(el('p',{class:'notice',text:key==='7'?'共有コードの内容は相手が閲覧できます。自己紹介カードではTEKKEN IDを共有コードから除外します。ほかの入力欄に個人情報を含めないでください。復元時には既存TEKKEN IDを維持します。':'共有コードには入力した対戦者名などが含まれます。公開してよい内容か確認してください。'}),btn('共有コードを生成',()=>{try{out.value=share(key,clean(state())).code;msg.textContent=key==='7'?'共有コード生成済み（ID除外）':'共有コード生成済み'}catch(e){msg.textContent=e.message}}),btn('共有コードをコピー',()=>{if(out.value.trim())clip(out.value,msg);else msg.textContent='共有コードを生成してください'}),out,btn('共有コードから復元',()=>{try{const r=dec(out.value.trim());if(r.v!==1||r.id!==key)throw Error('共有対象不一致');const v=clean(r.o);if(key==='7')v.id=state().id;apply(v);msg.textContent='復元しました'}catch(e){msg.textContent='復元不可：'+e.message}}),msg);return box}
return {versus,vsInstall35,top,smartPreview,profileShare,layout,contrast};
})();

const _z8=pt55Lazy(["@Adca02b5b406a37879adc","@A9646e99b93b5a1bb8787","@A1d8abd77b5df2cd85a32"]);
/* PT38 original competition/title card renderer. */
const _z9=(()=>{
 const cached=new Map(),overrides=new Map();
 const fallback=()=>window.PTStats33.obs;
 const fontOptions=()=>[...fallback().FONTS.slice(0,-1),['opti','OPTIEngeEtienne',''],['corporate','Corporate Logo Rounded ver3 Bold',''],fallback().FONTS.at(-1)];
 function font(s,value){const t=fallback(),ff=s.ff||'';if(ff==='opti')return '"OPTIEngeEtienne",'+t.fontStack({ff:''});if(ff==='corporate')return t.fontStack({ff:''});if(ff==='custom')return t.fontStack({ff,fn:t.cleanFont(s.fn)});if(ff)return t.fontStack({ff});return _z24(value)}
 const ready=(can,srcs)=>{
  const keys=new Set(srcs.filter(Boolean).map(src=>typeof src==='string'?src:src.url));
  for(const [k,r] of cached)if(r.high&&!keys.has(k))cached.delete(k);
  const records=srcs.map(src=>{if(!src)return null;const high=typeof src!=='string',k=high?src.url:src;if(cached.has(k))return cached.get(k);const r={im:null,done:false,high};cached.set(k,r);r.p=PT57Portrait.load(src,()=>cached.get(k)===r).then(im=>{r.im=im},()=>{}).finally(()=>{r.done=true});while(cached.size>22){const stale=[...cached.keys()].find(key=>!keys.has(key));if(!stale)break;cached.delete(stale)}return r});
  const pending=records.filter(r=>r&&!r.done),rev=can.pt35revision=(can.pt35revision||0)+1;can.pt35pending=!!pending.length;
  if(pending.length)Promise.all(pending.map(r=>r.p)).then(()=>{if(can.pt35revision===rev&&can.isConnected!==false)can.pt35redo?.()});
  return records.map(r=>r?.im||null)
 };
 const color=(c,def)=>/^#[0-9a-f]{6}$/i.test(c||'')?c:def;
 const tones={gold:['#272622','#dfd5c3','#bca16a','#f5f0e6'],navy:['#222529','#d9dfe0','#7e9ba8','#edf2f4'],heat:['#312823','#eadbd1','#b47b67','#fff0e5'],steel:['#222322','#d2d3cf','#969a94','#f1f3f0'],jade:['#272e2a','#dce5db','#809b85','#eff4ec'],dojo:['#2e2821','#e5d9c6','#b18f62','#f9f2e6']};
 function begin(can,w,h,scale,s){
  can.width=w*scale;can.height=h*scale;const c=can.getContext('2d');c.scale(scale,scale);c.imageSmoothingQuality='high';const truncated=[],bounds=[];
  const rect=(x,y,W,H,col)=>{if(x<0||y<0||x+W>w+.001||y+H>h+.001)throw Error('領域外');c.fillStyle=col;c.fillRect(x,y,W,H)};
  const text=(v,x,y,W,H,max,min=14,ink='#fff',align='left',field='')=>{
   const original=String(v??'').replace(/\s+/g,' ').trim();let t=original,sz=max;c.fillStyle=ink;c.textBaseline='middle';c.textAlign=align;
   if(x<0||y<0||x+W>w+.001||y+H>h+.001)throw Error('文字領域外');
   for(;sz>=min;sz--){c.font='400 '+sz+'px '+font(s,t);if(c.measureText(t).width<=W&&sz<=H*.93)break}
   if(sz<min){sz=min;c.font='400 '+min+'px '+font(s,t);const a=Array.from(t);while(a.length&&c.measureText(a.join('')+'…').width>W)a.pop();t=a.join('')+'…';truncated.push(field||original)}
   c.fillText(t,x+(align==='center'?W/2:align==='right'?W:0),y+H/2,W);bounds.push({field,x,y,w:W,h:H});
  };
  const line=(x,y,X,Y,col='#ffffff30')=>{c.strokeStyle=col;c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()};
  return {c,rect,text,line,finish:()=>({width:w*scale,height:h*scale,truncated:[...new Set(truncated)],bounds})}
 }
 function top(can,s,ranks){
  const bg=_z0.current('top'),sources=s.rows.map(r=>overrides.get(r.char)?.src||PT57Portrait.source(r.char,true));
  const [m1,m2,m3,...portraits]=ready(can,[..._z8,...sources]);
  const b=begin(can,1920,1080,2,s),{c,rect,text,line}=b,toneset=tones[s.theme]||tones.steel,accent=toneset[2];
  rect(0,0,1920,1080,'#252420');if(bg){_z0.cover(c,bg.im,0,0,1920,1080);rect(0,0,1920,1080,'#15151399')}
  rect(0,0,1920,145,'#171715e8');
  text(s.title||'大会名を入力',48,23,1450,83,68,24,'#f3efe6','left','大会名');
  text(s.date||'日付未設定',48,103,800,32,24,15,'#c3beb2','left','日付');
  text('PROJECT T',1510,42,360,68,42,18,'#e8e5dc','right');
  const slots=[[48,166,690,550],[758,215,568,501],[1346,263,526,453],...[0,1,2,3,4].map(i=>[48+i*369,740,348,300])];
  slots.forEach(([x,y,w,h],i)=>{
   const portrait=portraits[i],r=s.rows[i],big=i<3,stage=big?['#b5a17b','#a5a7a5','#997a66'][i]:'#8e8d83',strip=big?100:76,rank=ranks[i];
   rect(x,y,w,h,'#2f302e');rect(x+1,y+1,w-2,h-strip-1,stage);
   // Flat print panel with asymmetric title strip, body crop from adopted/uploaded artwork.
   if(portrait){const inset=big?130:45,px=x+inset,py=y+7,pw=w-inset-8,ph=h-strip-8;_z0.cropContain(c,portrait,px,py,pw,ph)}
   else text(r.char?PT.names[r.char]:'キャラ未選択',x+20,y+h*.35,w-40,54,big?38:24,14,'#1c1c1a','center','キャラ');
   const medal=[m1,m2,m3][i];if(big&&medal)_z0.cropContain(c,medal,x+12,y+10,86,104);
   text(String(rank),x+12,y+(big&&medal?112:12),big?106:36,big?92:55,big?90:45,18,'#1a1917','center');
   rect(x,y+h-strip,w,strip,'#171715ef');
   text(r.name||'未入力',x+13,y+h-strip+4,w-26,big?58:43,big?55:34,15,'#f5f2e8','left',rank+'位 選手');
   text(PT.names[r.char]||'キャラ未設定',x+14,y+h-36,w-28,30,big?25:20,13,'#c6c0b3','left','キャラ');
   if(!big)line(x,y+h-1,x+w,y+h-1,'#ffffff38');
  });
  return b.finish()
 }
 // Second tournament design: an original PROJECT T champion spotlight, not a copy of the reference.
 function champion40(can,s,ranks){
  const bg=_z0.current('top'),sources=s.rows.map(r=>overrides.get(r.char)?.src||PT57Portrait.source(r.char,true));
  const [m1,m2,m3,...portraits]=ready(can,[..._z8,...sources]);
  const b=begin(can,1920,1080,2,s),{c,rect,text,line}=b;
  const tone=tones[s.theme]||tones.steel,accent=tone[2],paper=tone[3];
  const gold='#d0ad68',silver='#c5cdd4',bronze='#bc8d6d';
  const metal=[gold,silver,bronze];
  const fillPoly=(points,col)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill()};
  const gradient=(x,y,w,h,stops)=>{const g=c.createLinearGradient(x,y,x+w,y+h);stops.forEach(([n,col])=>g.addColorStop(n,col));return g};
  const clipBox=(x,y,w,h,fn)=>{c.save();c.beginPath();c.rect(x,y,w,h);c.clip();fn();c.restore()};
  const label=(v,x,y,w,h,size,min,ink=paper,align='left',field='')=>text(v,x,y,w,h,size,min,ink,align,field);
  const block=(x,y,w,h,tint)=>{rect(x,y,w,h,'#101216');rect(x+1,y+1,w-2,h-2,gradient(x,y,w,h,[[0,'#292c31'],[.32,'#191c20'],[1,'#101216']]));rect(x,y,w,1,tint)};
  // Brushed metal field, quiet diagonal bracing and an optional actual chosen background.
  rect(0,0,1920,1080,gradient(0,0,1920,1080,[[0,'#13151a'],[.48,'#2b3035'],[1,'#101216']]));
  if(bg){_z0.cover(c,bg.im,0,0,1920,1080);rect(0,0,1920,1080,'#0b0e13a8')}
  fillPoly([[0,0],[700,0],[445,1080],[0,1080]],'#0b0d1190');
  fillPoly([[1400,0],[1920,0],[1920,1080],[1720,1080]],'#10121870');
  for(let y=0;y<1080;y+=9)rect(0,y,1920,1,'#ffffff06');
  // Tournament masthead; restrained branding, not the source's tournament logo.
  rect(34,27,1852,112,'#101216ed');rect(34,27,1852,2,accent);
  label(s.title||'大会名を入力',57,38,1338,65,58,22,paper,'left','大会名');
  label(s.date||'日付未設定',59,106,540,23,22,13,'#bcbec2','left','開催日');
  line(1435,43,1435,123,'#ffffff35');
  label('PROJECT T',1454,43,403,46,40,20,paper,'right');
  label('TOURNAMENT RESULTS',1454,91,403,30,21,13,accent,'right');
  // Winner's portrait stage: full figure/chest-up stays within the largest stage.
  const hx=34,hy=157,hw=933,hh=834,artH=630;
  block(hx,hy,hw,hh,gold);
  clipBox(hx+3,hy+1,hw-4,artH-1,()=>{
   rect(hx+3,hy+1,hw-4,artH-1,gradient(hx,hy,hw,artH,[[0,'#2c2d2f'],[.42,'#20262b'],[1,'#0e1115']]));
   if(bg){_z0.cover(c,bg.im,hx+3,hy+1,hw-4,artH-1);rect(hx+3,hy+1,hw-4,artH-1,'#0c10168f')}
   // Offset bevel behind the portrait; asymmetric but distinct from reference's white frames.
   fillPoly([[hx+390,hy],[hx+hw-1,hy],[hx+hw-1,hy+artH],[hx+180,hy+artH]],'#ffffff09');
   c.strokeStyle='#d0ad6833';c.lineWidth=3;c.beginPath();c.moveTo(hx+420,hy+8);c.lineTo(hx+204,hy+artH-5);c.stroke();
   for(let k=0;k<5;k++){c.strokeStyle='#d0ad681c';c.lineWidth=1;c.beginPath();c.moveTo(hx+443+k*28,hy+8);c.lineTo(hx+227+k*28,hy+artH-5);c.stroke()}
   if(portraits[0])_z0.cropContain(c,portraits[0],hx+186,hy+12,hw-202,artH-12);
   else label(s.rows[0].char?PT.names[s.rows[0].char]:'キャラ未選択',hx+260,hy+256,hw-280,72,48,22,'#c1c2c4','center','優勝キャラ');
   rect(hx+3,hy+artH-70,hw-4,70,gradient(hx,hy+artH-70,0,70,[[0,'#10121600'],[1,'#101216b0']]));
  });
  // Integrated winner rank rail — separates the medal and rank from character artwork.
  fillPoly([[hx+4,hy+2],[hx+213,hy+2],[hx+192,hy+282],[hx+4,hy+322]],'#111418ee');
  rect(hx+5,hy+2,hw-6,2,gold);
  label('1',hx+23,hy+13,168,140,142,64,gold,'center','優勝順位');
  label('CHAMPION',hx+22,hy+159,162,32,23,13,paper,'center');
  if(m1)_z0.cropContain(c,m1,hx+54,hy+202,100,115);
  rect(hx+3,hy+artH,hw-4,hh-artH,'#101216');
  rect(hx+3,hy+artH,hw-4,3,gold);
  label('WINNER',hx+27,hy+artH+14,300,29,23,14,gold);
  label(s.rows[0].name||'未入力',hx+25,hy+artH+48,hw-54,96,86,23,paper,'left','1位 選手');
  label(PT.names[s.rows[0].char]||'キャラ未設定',hx+28,hy+artH+151,hw-56,34,32,14,'#bfc2c5','left','優勝キャラ名');
  // Right-side rank rails: top medalists slightly taller, four through eight equal.
  const rx=987,rw=899,heights=[123,115,107,107,107,107,107],gap=10;
  let y=157;
  for(let i=1;i<8;i++){
   const h=heights[i-1],r=s.rows[i],rank=ranks[i],medal=i<3?metal[i]:accent;
   block(rx,y,rw,h,medal);
   // a separate matte numeric cell (never covers portrait or player name).
   rect(rx+4,y+1,111,h-2,'#101216');
   label(String(rank),rx+10,y+8,100,h-16,i<3?81:71,34,medal,'center',rank+'位 順位');
   line(rx+115,y+9,rx+115,y+h-9,'#ffffff27');
   // Image bay without hard white frame. All image data originates from the existing/uploaded material.
   const bx=rx+123,bw=258;
   clipBox(bx,y+2,bw,h-4,()=>{
    rect(bx,y+2,bw,h-4,gradient(bx,y,bw,h,[[0,'#2f343a'],[1,'#15181d']]));
    if(portraits[i]){const im=portraits[i],z=Math.min((bw-10)/im.width,(h-5)/im.height*1.50);c.drawImage(im,bx+(bw-im.width*z)/2,y+3,im.width*z,im.height*z)}
    else label('NO ART',bx+5,y+20,bw-10,h-40,22,13,'#8a9097','center');
   });
   // Name field explicitly reserved. Large medal remains only in a compact badge bay.
   const tx=rx+401,tw=rw-421-(i<3?66:0);
   label(r.name||'未入力',tx,y+9,tw,h-45,i<3?50:45,16,paper,'left',rank+'位 選手');
   label(PT.names[r.char]||'キャラ未設定',tx,y+h-33,tw,27,24,13,'#adb3bb','left',rank+'位 キャラ名');
   if(i<3){const icon=i===1?m2:m3;if(icon)_z0.cropContain(c,icon,rx+rw-74,y+8,62,h-16)}
   line(rx+4,y+h-1,rx+rw-1,y+h-1,'#ffffff16');
   y+=h+gap;
  }
  // Optional organizer / event info and participant count are only in the second layout.
  rect(34,1011,1852,43,'#0d1015ed');rect(34,1011,1852,2,accent);
  if(s.eventInfo)label(s.eventInfo,56,1018,1090,30,24,13,'#dfe1e3','left','大会情報');
  else label('TEKKEN 8  /  TOP 8',56,1018,1090,30,23,13,'#bfc2c6');
  if(s.entrantCount)label('参加者 '+s.entrantCount+' 名',1165,1018,696,30,26,14,paper,'right','参加者数');
  else label('PROJECT T',1165,1018,696,30,22,13,accent,'right');
  return b.finish();
 }
 // Third tournament design, a large-format poster with an independent PROJECT T structure.
 function arena40(can,s,ranks){
  const bg=_z0.current('top'),sources=s.rows.map(r=>overrides.get(r.char)?.src||PT57Portrait.source(r.char,true));
  const [m1,m2,m3,...portraits]=ready(can,[..._z8,...sources]);
  const b=begin(can,1920,1080,2,s),{c,rect,text,line}=b,tone=tones[s.theme]||tones.steel,accent=tone[2];
  const ranked=['#d8ac5b','#c9d2de','#bc8969'];
  function grad(x,y,w,h,stops){const g=c.createLinearGradient(x,y,x+w,y+h);stops.forEach(([at,col])=>g.addColorStop(at,col));return g}
  function poly(points,color){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill()}
  function clip(x,y,w,h,fn){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();try{fn()}finally{c.restore()}}
  rect(0,0,1920,1080,grad(0,0,1920,1080,[[0,'#23262a'],[.45,'#121418'],[1,'#32363a']]));
  if(bg){_z0.cover(c,bg.im,0,0,1920,1080);rect(0,0,1920,1080,'#11131870')}
  // Low-contrast mechanical bracing, no source logos or competitor artwork.
  poly([[0,0],[598,0],[246,1080],[0,1080]],'#ffffff08');
  poly([[1580,0],[1920,0],[1920,1080],[1230,1080]],'#090b0f55');
  for(let x=0;x<1920;x+=96)line(x,0,Math.max(0,x-180),1080,'#ffffff08');
  rect(0,0,1920,138,'#101216e8');
  text(s.title||'大会名を入力',44,14,1410,81,68,24,'#f6f5f4','left','大会名');
  text(s.date||'日付未設定',48,99,725,29,24,14,'#bfc1c5','left','開催日');
  text('PROJECT T',1464,18,410,53,40,20,'#f6f5f4','right');
  text('TOURNAMENT  /  TOP 8',1464,84,410,36,23,14,accent,'right');
  line(44,137,1876,137,accent);
  // Large winner bay and two medalist portraits. Lower five are intentionally equal in area.
  const slots=[[40,153,862,592],[920,153,485,592],[1423,153,457,592],
   [40,762,352,238],[412,762,352,238],[784,762,352,238],[1156,762,352,238],[1528,762,352,238]];
  slots.forEach(([x,y,w,h],i)=>{
   const r=s.rows[i],rank=ranks[i],edge=i<3?ranked[i]:accent,im=portraits[i];
   const lower=i>2,banner=lower?67:i===0?131:108,ah=h-banner;
   rect(x,y,w,h,'#101216');rect(x+1,y+1,w-2,h-2,grad(x,y,w,h,[[0,'#33373c'],[.7,'#191c21'],[1,'#111317']]));
   clip(x+2,y+2,w-4,ah-2,()=>{
    if(bg){_z0.cover(c,bg.im,x+2,y+2,w-4,ah-2);rect(x+2,y+2,w-4,ah-2,'#1113189b')}
    // Angled, machined frame used as portrait stage rather than the reference's diamond treatment.
    const p=i===0?90:lower?28:46;
    poly([[x+p,y+2],[x+w-2,y+2],[x+w-2,y+ah],[x+2,y+ah]],edge+'28');
    line(x+p,y+2,x+2,y+ah,edge+'99');
    if(im){
     const inset=i===0?70:lower?14:18;
     const z=Math.min((w-2*inset)/im.width,(ah-8)/im.height*(i===0?1.22:lower?1.50:1.12));
     c.drawImage(im,x+(w-im.width*z)/2,y+7,im.width*z,im.height*z);
    }else text(PT.names[r.char]||'キャラ未選択',x+18,y+Math.round(ah*.35),w-36,46,32,15,'#b4b7bc','center','キャラ');
    rect(x+2,y+ah-37,w-4,37,grad(x,y+ah-37,0,37,[[0,'#10121600'],[1,'#10121695']]));
   });
   // Rank numeral and medal occupy separate corners; text never overlays a face.
   const badgeW=i===0?112:lower?62:88,badgeH=i===0?105:lower?53:78;
   poly([[x+3,y+3],[x+badgeW+9,y+3],[x+badgeW-1,y+badgeH+3],[x+3,y+badgeH+3]],'#101216ef');
   text(String(rank),x+7,y+5,badgeW-6,badgeH-4,i===0?93:lower?42:67,20,edge,'center',rank+'位');
   if(i<3){const medal=[m1,m2,m3][i],mw=i===0?86:62;if(medal)_z0.cropContain(c,medal,x+w-mw-12,y+12,mw,i===0?108:85)}
   rect(x+1,y+ah,w-2,banner-1,'#101216');rect(x+1,y+ah,w-2,2,edge);
   text(r.name||'未入力',x+14,y+ah+5,w-28,banner-(lower?29:42),i===0?84:lower?34:53,16,'#f4f4f3','left',rank+'位 選手');
   text(PT.names[r.char]||'キャラ未設定',x+15,y+h-(lower?25:34),w-30,lower?20:27,lower?19:27,13,'#b7bac0','left',rank+'位 キャラ名');
  });
  rect(0,1013,1920,67,'#101216ef');line(40,1013,1880,1013,accent);
  text(s.eventInfo||'TEKKEN 8  /  FINAL STANDINGS',45,1024,1280,40,27,13,'#dddfe1','left','大会情報');
  text(s.entrantCount?'参加者 '+s.entrantCount+' 名':'PROJECT T',1350,1024,524,40,28,14,'#f1f1f0','right','参加者数');
  return b.finish();
 }

 return {fontOptions,font,top,champion40,arena40,overrides};
})();

'use strict';
// Shared image foundation A: original layouts, bounded text, dimensions, contrast and local export.
const _z10=(()=>{
const {el}=PT;
const fontFamily='"Corporate Logo Rounded ver3 Bold","Corporate Logo Rounded ver3","Corporate Logo Rounded","Noto Sans CJK JP","Yu Gothic",Meiryo,sans-serif';
const sizes=Object.freeze({'wide':[1920,1080],'square':[1080,1080],'portrait':[1080,1350],'banner':[1500,500]});const logicalSizes=Object.freeze({...sizes,wide:[1600,900]});
const themes=Object.freeze({
 dark:{name:'墨 / Ink',bg:'#20211f',panel:'#292b27',fg:'#f0ede5',muted:'#c1bcb1',accent:'#c2a676'},
 arena:{name:'朱 / Vermilion',bg:'#f1e9e1',panel:'#e6d8cc',fg:'#352522',muted:'#69524b',accent:'#98483c'},
 light:{name:'生成り / Paper',bg:'#f6f3eb',panel:'#eae5d7',fg:'#252b30',muted:'#5a636a',accent:'#426b86'},
 pop:{name:'桜 / Sakura',bg:'#f7eef0',panel:'#ecdee6',fg:'#463342',muted:'#705669',accent:'#9b5576'},
 street:{name:'白黒 / Mono',bg:'#efefed',panel:'#dfdfdc',fg:'#222222',muted:'#555555',accent:'#292929'},
 square:{name:'若葉 / Sage',bg:'#ebefe6',panel:'#dce3d4',fg:'#24362b',muted:'#516354',accent:'#416d57'}
});
const isHex=v=>typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v);
function scales(size){return size==='wide'?[1,4/3,2]:[1,2]}
function dimensions(size,scale=1){if(!Object.hasOwn(sizes,size)||!scales(size).includes(scale))throw Error('画像サイズ不正');return sizes[size].map(x=>Math.round(x*scale))}
function drawScale(size,scale=1){return dimensions(size,scale)[0]/logicalSizes[size][0]}
function scaleChoices(size){return size==='wide'?[['1','フルHD（1920×1080）'],[String(4/3),'WQHD・2K（2560×1440）'],['2','4K UHD（3840×2160）']]:[['1','基準サイズ（'+dimensions(size,1).join('×')+'）'],['2','2倍高解像度（'+dimensions(size,2).join('×')+'）']]}
function begin(canvas,size,scale,theme,accent,style='standard'){
 const [w,h]=logicalSizes[size],[pw,ph]=dimensions(size,scale),p=themes[theme];if(!p||!isHex(accent))throw Error('配色不正');
 canvas.width=pw;canvas.height=ph;const c=canvas.getContext('2d');if(!c)throw Error('Canvas非対応');c.scale(pw/w,ph/h);const cut=[],bounds=[];
 const rect=(x,y,bw,bh,color)=>{if(x<0||y<0||bw<0||bh<0||x+bw>w+.01||y+bh>h+.01)throw Error('領域外');c.fillStyle=color;c.fillRect(x,y,bw,bh)};
 function text(str,x,y,bw,bh,opts={}){
  if(x<0||y<0||bw<=0||bh<=0||x+bw>w+.01||y+bh>h+.01)throw Error('文字領域外');
  const max=Math.max(12,Math.floor(opts.max||36)),min=Math.min(max,opts.min||12),q=_z7.layout({set font(v){c.font=v.replace('system-ui,sans-serif',fontFamily)},get font(){return c.font},measureText:v=>c.measureText(v)},str,bw,bh,max,min,opts.lines||1);
  // Layout uses system-ui 700; alternate style uses same measurement envelope with conservative inset.
  c.font=(opts.weight|| (style==='soft'?'400':'700'))+' '+q.size+'px '+fontFamily;if(q.lines.some(v=>c.measureText(v).width>bw))c.font='700 '+q.size+'px '+fontFamily;c.fillStyle=opts.color||p.fg;c.textAlign=opts.align==='center'?'center':'left';c.textBaseline='middle';
  const top=y+(bh-q.lines.length*q.lh)/2;q.lines.forEach((line,i)=>{c.fillText(line,x+(opts.align==='center'?bw/2:0),top+(i+.5)*q.lh);if(style==='bold'&&opts.emphasis)c.fillText(line,x+(opts.align==='center'?bw/2:0)+.5,top+(i+.5)*q.lh)});
  if(q.truncated)cut.push(opts.field||'文字');bounds.push({x,y,w:bw,h:bh,field:opts.field||'',...q});return q
 }
 rect(0,0,w,h,p.bg);
 return {w,h,p,c,rect,text,cut,bounds,finish:()=>({width:pw,height:ph,logicalWidth:w,logicalHeight:h,truncated:[...new Set(cut)],bounds})}
}
function blob(canvas,mime){return new Promise((resolve,reject)=>{try{canvas.toBlob(b=>b&&b.type===mime?resolve(b):reject(Error('指定形式の画像生成に失敗')),mime,.92)}catch(e){reject(e)}})}
function download(b,filename){const u=URL.createObjectURL(b);let a;try{a=el('a',{href:u,download:filename});document.body.append(a);a.click()}finally{a?.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}}
return {sizes,themes,isHex,dimensions,drawScale,scales,scaleChoices,begin,blob,download,contrast:_z7.contrast};
})();

'use strict';
const _z11=(()=>{
 const fontFamily='"Corporate Logo Rounded ver3 Bold","Corporate Logo Rounded ver3","Corporate Logo Rounded","Noto Sans CJK JP","Yu Gothic",Meiryo,sans-serif';
 function lines(c,values,width,font,firstWidth=width){c.save();c.font='700 '+font+'px '+fontFamily;const out=[];let line='';const fits=v=>c.measureText(v).width<=Math.max(1,(out.length?width:firstWidth)-3);
  for(const value of values.filter(Boolean)){const v=String(value),joined=line?line+' / '+v:v;if(fits(joined)){line=joined;continue}if(line)out.push(line);line='';if(fits(v)){line=v;continue}for(const ch of Array.from(v)){if(line&&!fits(line+ch)){out.push(line);line=''}line+=ch}}
  if(line)out.push(line);c.restore();return out
 }
 return {lines}
})();
const _z12=(()=>{
 const sources=new Map(),images=new Map(),pending=new Map(),failed=new Set();
 for(let i=0;i<PT.R.length;i++){const entry=window.PTObs?.rank(i);if(entry&&PT.R.includes(entry.name)&&typeof entry.img==='string'&&entry.img.startsWith('data:image/'))sources.set(entry.name,entry.img)}
 const source=name=>sources.get(name)||'';
 function load(name){if(!source(name)||images.has(name)||failed.has(name))return Promise.resolve();if(pending.has(name))return pending.get(name);
  const p=new Promise(resolve=>{const im=new Image();im.onload=()=>{if(im.width&&im.height)images.set(name,im);else failed.add(name);pending.delete(name);resolve()};im.onerror=()=>{failed.add(name);pending.delete(name);resolve()};im.src=source(name)});pending.set(name,p);return p}
 function needed(s){return [...new Set([...(s.show.chars?[s.mainRank,s.sub1Rank,s.sub2Rank,s.rankShow?s.rank:'',s.highest]:[]),s.visible.prTarget?s.prTarget:''].filter(k=>source(k))) ]}
 const waiting=names=>names.filter(k=>!images.has(k)&&!failed.has(k));
 function badge(b,rank,x,y,w,h,field,align='left'){const im=images.get(rank);if(!im||w<=0||h<=0)return false;const z=Math.min(w/im.width,h/im.height),iw=im.width*z,ih=im.height*z,xx=x+(align==='center'?(w-iw)/2:0),yy=y+(h-ih)/2;b.c.drawImage(im,xx,yy,iw,ih);b.bounds.push({x:xx,y:yy,w:iw,h:ih,field:field+'・段位画像',kind:'rank-image',rank});return true}
 function row(b,txt,value,rank,x,y,w,h,opts={}){if(rank&&images.has(rank)){const field=opts.field||'段位';if(value){const gap=Math.min(5,w*.06),bw=Math.min(w*.57,h*3.35),tw=w-bw-gap;if(tw>4){txt(value,x,y,tw,h,opts);badge(b,rank,x+tw+gap,y+h*.08,bw,h*.84,field,'center');return}}
   else{badge(b,rank,x,y+h*.06,w,h*.88,field,'left');return}}
  const text=[value,rank].filter(Boolean).join(' / ');if(text)txt(text,x,y,w,h,opts)
 }
 return {sources,source,load,needed,waiting,failed,images,badge,row}
})();

const _z13=(()=>{
const {el,btn,label,input,select,character,get,set,share,dec,clip,names,R,C,qr}=PT,A=_z10;
const KEY='profile-ultimate01',PRE='profile-ultimate-presets01',SCHEMA='pt-profile-ultimate/1';
const choices={platform:['PS5','Xbox','Steam'],device:['アケコン','レバーレス','パッド','キーボード'],series:['鉄拳1','鉄拳2','鉄拳3','鉄拳4','鉄拳5','鉄拳6','鉄拳7','鉄拳8','Tag','Tag2','鉄拳REV'],days:['月','火','水','木','金','土','日'],recruit:['FT3','FT5','FT10・長セット','ランクマ相手','カジュアル／ロビー','初心者同士','師匠募集','教えます','同段位希望','段位差OK','オフライン対戦会','大会チーム'],play:['攻め重視','守り重視','コンボ重視','投げ多め','横移動多め','研究勢','エンジョイ','ガチ'],attitude:['VC可','聞き専','テキストのみ','VCなし','誘ってほしい','自分から誘います','アドバイス歓迎','アドバイス不要','再戦歓迎','ワンアンドダンOK'],mode:['ランクマッチ','クイックマッチ','プレイヤーマッチ／ロビー','鉄拳ボール','ゴーストバトル','オフライン','大会','配信'],badges:['初心者歓迎','配信者','大会勢']};
choices.recruit.push('配信対戦相手');
const tagKeys=['recruit','play','attitude','mode'],snsKeys=['X','Discord','YouTube','Twitch','TikTok'],sections=['basic','chars','schedule','social'],rankValues=['','ランクなし',...R],years=['','1年未満','1〜3年','3〜5年','5〜10年','10年以上'];
const maxImage=450000,own=(o,k)=>Object.hasOwn(o,k),check=(v,m)=>{if(!v)throw Error(m)};
const chars=['main','sub1','sub2',...Array.from({length:4},(_,i)=>'pocket'+i),...Array.from({length:3},(_,i)=>'good'+i),...Array.from({length:3},(_,i)=>'bad'+i),'iconChar','bgChar'];
const ranks=['rank','highest','mainRank','sub1Rank','sub2Rank'];
const fieldGroups=[["基本情報",[["title","称号",["title"]],["region","地域",["region"]],["platform","プラットフォーム",["platform"]],["device","入力デバイス",["device"]],["id","TEKKEN ID",["id","idMode"]],["icon","アイコン",["iconChar","iconMode","avatar"]]]],["キャラクター・戦績",[["main","メインキャラ",["main","mainRank"]],["sub1","サブキャラ1",["sub1","sub1Rank"]],["sub2","サブキャラ2",["sub2","sub2Rank"]],["pocket","お気に入りキャラ",["pocket0","pocket1","pocket2","pocket3"]],["good","得意キャラ",["good0","good1","good2"]],["bad","苦手キャラ",["bad0","bad1","bad2"]],["rank","現在段位",["rank","rankShow"]],["highest","最高段位",["highest"]],["power","鉄拳力",["power"]],["series","シリーズ歴",["series"]],["year","プレイ歴",["year"]]]],["活動・対戦",[["days","活動曜日",["days"]],["weekday","平日の時間帯",["weekday"]],["weekend","休日の時間帯",["weekend"]],["recruit","募集",["recruit"]],["play","プレイスタイル",["play"]],["attitude","コミュニケーション",["attitude"]],["mode","プレイモード",["mode"]]]],["SNS・その他",[["dm","DM開放",["dm"]],["comment","ひとこと",["comment"]],["badges","バッジ",["badges"]],["cover","ヘッダー画像",["cover"]]]]];
const newFields=[["prTeam","チーム・所属",36,[]],["prLanguages","使用言語",26,["日本語","英語","日本語・英語","中国語","韓国語","その他"]],["prTimezone","活動タイムゾーン",20,["日本時間（JST）","UTC","北米時間","欧州時間","その他"]],["prTarget","目標段位",30,"ranks"],["prGoal","対戦・大会の目標",48,[]],["prFocus","練習中の課題",48,[]],["prStage","好きなステージ",36,[]],["prConnection","ネット接続環境",18,["有線","無線","どちらも使用"]],["prFrequency","対戦頻度",20,["ほぼ毎日","週数回","週末中心","不定期"]],["prContact","希望連絡方法",24,["XのDM","Discord","ゲーム内","対面","その他"]],["prOffline","オフライン対戦",24,["歓迎","予定が合えば","オンライン中心"]],["prBase","活動拠点・対戦会",36,[]],["prCustom1","自由項目1",48,[]],["prCustom2","自由項目2",48,[]]];
const newGroups=[["追加プロフィール",[["prTeam","チーム・所属",["prTeam"]],["prLanguages","使用言語",["prLanguages"]],["prTimezone","活動タイムゾーン",["prTimezone"]],["prTarget","目標段位",["prTarget"]],["prGoal","対戦・大会の目標",["prGoal"]],["prFocus","練習中の課題",["prFocus"]],["prStage","好きなステージ",["prStage"]],["prConnection","ネット接続環境",["prConnection"]],["prFrequency","対戦頻度",["prFrequency"]],["prContact","希望連絡方法",["prContact"]],["prOffline","オフライン対戦",["prOffline"]],["prBase","活動拠点・対戦会",["prBase"]],["prCustom1","自由項目1",["prCustom1","prCustomLabel1"]],["prCustom2","自由項目2",["prCustom2","prCustomLabel2"]]]]];
const displayFields=[...fieldGroups,...newGroups].flatMap(g=>g[1]);
const newKeys=new Set(newFields.map(x=>x[0]));
const textFields={name:20,id:48,title:20,region:48,weekday:60,weekend:60,comment:100,power:12,prCustomLabel1:18,prCustomLabel2:18,...Object.fromEntries(newFields.map(([k,,n])=>[k,n]))};
const str=(v,n)=>{check(typeof v==='string'&&Array.from(v).length<=n,'文字数または形式不正');return v};
const trunc=(v,n)=>Array.from(typeof v==='string'?v:'').slice(0,n).join('');
const enumv=(v,vs)=>{check(vs.includes(v),'選択項目不正');return v};
function defaults(){return {schema:SCHEMA,...Object.fromEntries(Object.keys(textFields).map(k=>[k,''])),...Object.fromEntries([...chars,...ranks].map(k=>[k,''])),...Object.fromEntries(Object.keys(choices).map(k=>[k,[]])),extras:Object.fromEntries(tagKeys.map(k=>[k,['','']])),sns:Object.fromEntries(snsKeys.map(k=>[k,''])),snsShow:Object.fromEntries(snsKeys.map(k=>[k,false])),show:Object.fromEntries(sections.map(k=>[k,true])),visible:Object.fromEntries(displayFields.map(([k])=>[k,!newKeys.has(k)])),design:'legacy',idMode:'hide',year:'',rankShow:true,dm:false,showOff:false,theme:'light',accent:A.themes.light.accent,bgOpacity:35,bgPosition:50,style:'standard',shape:'round',iconMode:'char',avatar:'',cover:'',size:'wide',scale:1,qrMode:'off'}}
function validate(o){
 check(o&&o.schema===SCHEMA&&!Array.isArray(o),'プロフィール形式不正');const s=defaults();
 for(const [k,n]of Object.entries(textFields))s[k]=str(o[k]??'',n);
 check(!s.power||/^\d{1,12}$/.test(s.power),'鉄拳力は12桁以内の整数');
 for(const k of chars)s[k]=enumv(o[k]??'',['',...Object.keys(names)]);
 for(const k of ranks)s[k]=enumv(o[k]??'',rankValues);
 for(const [k,values]of Object.entries(choices)){const v=o[k]??[];check(Array.isArray(v)&&v.length<=values.length&&new Set(v).size===v.length&&v.every(x=>values.includes(x)),'選択上限または形式不正');s[k]=v.slice()}
 for(const k of tagKeys){const a=o.extras?.[k]??['',''];check(Array.isArray(a)&&a.length===2,'その他タグ形式不正');s.extras[k]=a.map(x=>str(x,24))}
 for(const k of snsKeys){s.sns[k]=str(o.sns?.[k]??'',80);s.snsShow[k]=o.snsShow?.[k]===true}
 for(const k of sections)s.show[k]=o.show?.[k]!==false;
 if(o.visible!==undefined)check(o.visible&&typeof o.visible==='object'&&!Array.isArray(o.visible),'表示項目の形式不正');
 for(const [key] of displayFields){const v=o.visible?.[key];if(v!==undefined){check(typeof v==='boolean','表示項目の形式不正');s.visible[key]=v}}
 for(const [key,,limit,opts] of newFields){if(opts==='ranks')s[key]=enumv(s[key],rankValues);else if(opts.length)s[key]=enumv(s[key],['',...opts]);}

 s.idMode=enumv(o.idMode??'hide',['show','dm','hide']);s.year=enumv(o.year??'',years);s.rankShow=o.rankShow!==false;s.dm=o.dm===true;s.showOff=o.showOff===true;
 s.theme=enumv(o.theme??'dark',Object.keys(A.themes));s.accent=o.accent??A.themes[s.theme].accent;check(A.isHex(s.accent),'アクセント色不正');
 for(const k of ['bgOpacity','bgPosition']){const v=o[k]??s[k];check(Number.isInteger(v)&&v>=0&&v<=100,'背景調整不正');s[k]=v}
 s.style=enumv(o.style??'standard',['standard','bold','soft']);s.shape=enumv(o.shape??'round',['square','round']);s.iconMode=enumv(o.iconMode??'char',['char','portrait','upload','none']);
 s.avatar=o.avatar??'';check(typeof s.avatar==='string'&&s.avatar.length<=maxImage&&(!s.avatar||/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(s.avatar)),'画像形式または上限不正');
 s.cover=o.cover??'';check(typeof s.cover==='string'&&s.cover.length<=900000&&(!s.cover||/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(s.cover)),'ヘッダー画像形式または上限不正');
 s.size=enumv(o.size??'wide',Object.keys(A.sizes));s.design=enumv(o.design??'legacy',typeof _z15==='undefined'?['legacy']:_z15.keys);check(s.design==='legacy'||s.size==='wide','新背景は16:9専用です');s.scale=enumv(o.scale??1,A.scales(s.size));s.qrMode=enumv(o.qrMode??'off',['off','x','share']);return s
}
function migrate(old){const s=defaults();for(const k of ['name','id','comment'])s[k]=trunc(old?.[k],textFields[k]);for(const k of ['main','sub1','sub2'])if(own(names,old?.[k]))s[k]=old[k];if(R.includes(old?.rank))s.rank=old.rank;s.weekday=trunc(old?.time,60);s.extras.recruit[0]=trunc(old?.recruit,24);s.accent=PT.theme[old?.theme]||s.accent;return validate(s)}
function example(){const s=defaults();return validate({...s,name:'サンプル・T',title:'練習中',main:'jin',sub1:'kazuya',platform:['Steam'],device:['パッド'],days:['金','土','日'],weekday:'22:00〜24:00',weekend:'午後',recruit:['FT3','初心者同士'],play:['コンボ重視'],attitude:['テキストのみ'],comment:'架空の入力例です。気軽に対戦しましょう！'})}
// Only a detached copy is masked. The user's private draft and JSON backup keep every input.
function visibleProfile(raw){
 const s=validate(raw);
 for(const [key,,keys] of displayFields){if(s.visible[key])continue;
   for(const k of keys){if(Array.isArray(s[k]))s[k]=[];else if(typeof s[k]==='boolean')s[k]=false;else s[k]=''}
   if(key==='id')s.idMode='hide';if(key==='icon')s.iconMode='none';
   if(tagKeys.includes(key))s.extras[key]=['',''];
 }
 return s;
}
function extraRows(s,withRanks=false){return newFields.filter(([k])=>s.visible[k]&&s[k]).map(([k,label])=>k==='prTarget'&&withRanks?[label,'',s[k]]:[k.startsWith('prCustom')?(s['prCustomLabel'+k.slice(-1)].trim()||label):label,s[k]])}
function publicSettings(raw){const s=visibleProfile(raw);s.id='';s.idMode=s.idMode==='dm'?'dm':'hide';s.avatar='';s.cover='';if(s.iconMode==='upload')s.iconMode='none';for(const k of snsKeys){s.sns[k]='';s.snsShow[k]=false}if(s.qrMode==='x')s.qrMode='off';
 if(!s.show.basic){s.title=s.region='';s.platform=[];s.device=[];s.idMode='hide';s.iconChar='';s.iconMode='none'}
 if(!s.show.chars){for(const k of [...chars.filter(k=>!['iconChar','bgChar'].includes(k)),...ranks])s[k]='';s.power=s.year='';s.series=[];s.bgChar=''}
 if(!s.rankShow)s.rank='';
 if(!s.show.schedule){s.weekday=s.weekend='';s.days=[];for(const k of tagKeys){s[k]=[];s.extras[k]=['','']}}
 if(!s.show.social){s.comment='';s.dm=false}
 return s
}
function restorePacket(packet,localId=''){check(packet?.v===1&&packet.id==='7','共有対象が異なります');const s=packet.o?.schema===SCHEMA?publicSettings(packet.o):migrate(packet.o);s.id=trunc(localId,48);s.idMode=s.idMode==='dm'?'dm':'hide';return validate(s)}
function xURL(s){if(!s.show.social||!s.snsShow.X)return '';const v=s.sns.X.trim();const m=/^(?:@|https:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/)?([A-Za-z0-9_]{1,15})\/?$/.exec(v);return m?'https://x.com/'+m[1]:''}
function postText(raw){const s=visibleProfile(raw);return [s.name,s.show.chars?names[s.main]:'',s.show.chars&&s.rankShow?s.rank:''].filter(Boolean).join(' / ')+'\n#TEKKEN8_PlayerCard #PROJECT_T'}
function groupData(raw,withRanks=false){const s=visibleProfile(raw);
 const a=[],add=(arr,k,v)=>{if(v&&(!Array.isArray(v)||v.length))arr.push([k,Array.isArray(v)?v.join('・'):v])},addRank=(arr,k,v,rank)=>{if(v||rank)arr.push(withRanks?[k,v,rank]:[k,[v,rank].filter(Boolean).join(' / ')])},cname=k=>names[s[k]]||'',charList=ks=>[...new Set(ks.map(cname).filter(Boolean))];
 if(s.show.basic){const g=[];add(g,'称号',s.title);add(g,'地域',s.region);add(g,'環境',s.platform);add(g,'デバイス',s.device);add(g,'TEKKEN ID',s.idMode==='show'?s.id:s.idMode==='dm'?'DMで教えます':'');if(g.length)a.push(['基本',g])}
 if(s.show.chars){const g=[];const main=cname('main');addRank(g,'MAIN',main,s.mainRank);for(const k of ['sub1','sub2'])addRank(g,k==='sub1'?'サブ1':'サブ2',cname(k),s[k+'Rank']);add(g,'お気に入り',charList(['pocket0','pocket1','pocket2','pocket3']));add(g,'得意',charList(['good0','good1','good2']));add(g,'苦手',charList(['bad0','bad1','bad2']));add(g,'現在段位',s.rankShow?s.rank:'');addRank(g,'最高段位','',s.highest);add(g,'鉄拳力',s.power?Number(s.power).toLocaleString('ja-JP'):'');add(g,'シリーズ',s.series);add(g,'プレイ歴',s.year);if(g.length)a.push(['キャラ・段位',g])}
 if(s.show.schedule){const g=[];add(g,'曜日',s.days);add(g,'平日',s.weekday);add(g,'休日',s.weekend);const captions={recruit:'募集',play:'スタイル',attitude:'姿勢',mode:'モード'};for(const k of tagKeys){if(!s.visible[k])continue;const values=[...s[k],...s.extras[k].filter(Boolean)],off=choices[k].filter(x=>!s[k].includes(x));if(withRanks){if(values.length)g.push([captions[k],values.join('・'),'',values]);if(s.showOff&&off.length)g.push([captions[k]+' 未選択',off.join('・'),'',off])}else{add(g,captions[k],values);if(s.showOff)add(g,captions[k]+' 未選択',off)}}if(g.length)a.push(['活動・募集',g])}
 if(s.show.social){const g=[];for(const k of snsKeys)if(s.snsShow[k])add(g,k,s.sns[k]);if(s.dm)add(g,'DM','開放中');add(g,'コメント',s.comment);if(g.length)a.push(['SNS・コメント',g])}
 const extra=extraRows(s,withRanks);if(extra.length)a.push(['追加プロフィール',extra]);
 return a
}
function qrText(s){if(s.qrMode==='off')return '';if(s.qrMode==='x'){const u=xURL(s);check(u,'表示中のXに有効なユーザー名を入力');return u}check(['https:','http:'].includes(pt55Page.protocol),'ローカルファイルの共有URLは他端末で開けません');const u=share('7',publicSettings(s));check(u.code.length<=12000,'共有コード容量上限');return u.url}
function render(canvas,raw,{scale=1,photo=null,coverPhoto=null,qrCanvas=null,designPhoto=null}={}){
 const s=visibleProfile(raw);if(s.design!=='legacy')return _z15.render(canvas,s,{scale,photo,designPhoto,qrCanvas});const b=A.begin(canvas,s.size,scale,s.theme,s.accent,s.style),{w,h,p,c}=b;
 const pad=Math.round(w*.046),wide=s.size==='banner',portrait=s.size==='portrait',accent=s.accent,ink=p.fg,muted=p.muted;
 const f=Math.min(w/1080,h/690),rule=Math.max(1,Math.round(f)),gap=Math.max(10,Math.round(18*f)),footer=Math.round(h*.055),end=h-footer-gap*.5;
 const readable=(color,bg)=>{function lum(x){const v=x.slice(1).match(/../g).map(k=>parseInt(k,16)/255).map(k=>k<=.04045?k/12.92:((k+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]}const aa=lum(color),bb=lum(bg);return (Math.max(aa,bb)+.05)/(Math.min(aa,bb)+.05)>=4.5?color:ink};
 const keyColor=readable(accent,p.bg),lin=(x,y,ww)=>b.rect(x,y,ww,rule,p.muted),txt=(v,x,y,ww,hh,opts={})=>b.text(v,x,y,ww,hh,{color:ink,weight:s.style==='bold'?'700':'400',...opts});
 const label=(v,x,y,ww,hh)=>txt(v,x,y,ww,hh,{max:Math.max(13,Math.round(19*f)),min:10,color:muted,weight:'700'});
 const namesOf=ks=>[...new Set(ks.map(k=>names[s[k]]).filter(Boolean))].join(' / ');
 const primary=s.show.chars?names[s.main]||'':'',rank=s.show.chars&&s.rankShow?s.rank:'';
 const basic=s.show.basic,sch=s.show.schedule,charsOn=s.show.chars,soc=s.show.social;
 const tags=sch?['play','mode','recruit','attitude'].map((k,i)=>({title:['プレイスタイル','モード','募集','コミュニケーション'][i],values:s.visible[k]?[...s[k],...s.extras[k].filter(Boolean)]:[],off:s.visible[k]&&s.showOff?choices[k].filter(v=>!s[k].includes(v)):[]})).filter(t=>t.values.length||t.off.length):[];
 const charRows=charsOn?[
  ['メイン',primary,s.mainRank],
  ...['sub1','sub2'].map((k,i)=>['サブ '+(i+1),names[s[k]]||'',s[k+'Rank']]),
  ['お気に入り',namesOf(['pocket0','pocket1','pocket2','pocket3'])],['得意',namesOf(['good0','good1','good2'])],['苦手',namesOf(['bad0','bad1','bad2'])],
  ['最高段位','',s.highest],['鉄拳力',s.power?Number(s.power).toLocaleString('ja-JP'):''],['シリーズ',s.series.join(' / ')],['プレイ歴',s.year]
 ].filter(x=>x[1]||x[2]):[];
 const meta=[...(basic?[['称号',s.title],['地域',s.region],['環境',s.platform.join(' / ')],['操作',s.device.join(' / ')],['ID',s.idMode==='show'?s.id:s.idMode==='dm'?'DMで教えます':'']]:[]),...(sch?[['活動曜日',s.days.join('・')],['平日',s.weekday],['休日',s.weekend]]:[]),...(soc?[...snsKeys.filter(k=>s.snsShow[k]).map(k=>[k,s.sns[k]]),['DM',s.dm?'開放中':'']]:[])].filter(x=>x[1]);const additional=extraRows(s,true);
 const comment=soc?s.comment:'',hasBody=charRows.length||tags.length||meta.length||additional.length,header=Math.round(h*(wide?.29:coverPhoto?.29:portrait?.20:.235)),headY=pad*.47,headH=header-headY-gap*.5;
 let coverW=0;
 // Clean original print layout: one sheet, ruled sections, no tiled panels. Optional local picture only.
 b.rect(0,0,w,Math.max(5,Math.round(7*f)),accent);
 if(coverPhoto&&charsOn&&s.visible.cover){coverW=Math.round(w*(portrait?.36:.39));const cx=w-coverW,cy=0,ch=header;c.save();c.beginPath();c.rect(cx,cy,coverW,ch);c.clip();const z=Math.max(coverW/coverPhoto.width,ch/coverPhoto.height),iw=coverPhoto.width*z,ih=coverPhoto.height*z;c.globalAlpha=s.bgOpacity/100;c.drawImage(coverPhoto,cx+(coverW-iw)/2,cy+(ch-ih)*s.bgPosition/100,iw,ih);c.restore();b.rect(cx,header-rule,coverW,rule,accent)}
 let ix=pad,iw=0;const icon=basic&&s.iconMode!=='none'&&(s.iconMode==='upload'?!!photo:!!(s.iconChar||(charsOn&&s.main)));
 if(icon){iw=Math.round(Math.min(headH*.64,w*.12));const iy=headY+headH*.22;c.save();c.beginPath();if(s.shape==='round')c.arc(ix+iw/2,iy+iw/2,iw/2,0,Math.PI*2);else c.rect(ix,iy,iw,iw);c.clip();b.rect(ix,iy,iw,iw,p.panel);if((s.iconMode==='upload'||s.iconMode==='portrait')&&photo){const z=Math.max(iw/photo.width,iw/photo.height);c.drawImage(photo,ix+(iw-photo.width*z)/2,iy+(iw-photo.height*z)/2,photo.width*z,photo.height*z)}else txt(names[s.iconChar||(charsOn?s.main:'')]||'',ix+iw*.09,iy+iw*.08,iw*.82,iw*.84,{max:Math.round(iw*.31),min:9,lines:2,align:'center',weight:'700',field:'アイコン'});c.restore();ix+=iw+gap}
 const rankRight=!!rank&&!coverW,rankW=rankRight?Math.round(w*.29):0,hw=w-pad-coverW-ix-rankW,sub=s.badges.filter(Boolean).join('   /   ');if(rank&&!rankRight)charRows.unshift(['現在段位','',rank]);
 label('TEKKEN 8  /  PLAYER PROFILE',ix,headY,hw,headH*.19);
 txt(s.name.trim()||'名前を入力',ix,headY+headH*.19,hw,headH*(sub ? .45 : .66),{max:Math.round(Math.min(88,headH*.51)),min:14,weight:'700',field:'プレイヤー名'});
 if(sub)txt(sub,ix,headY+headH*.66,hw,headH*.27,{max:Math.round(33*f),min:12,color:keyColor,weight:'700',field:'段位・バッジ'});
 if(rankRight){const rx=w-pad-rankW+gap,rw=rankW-gap;label('現在段位',rx,headY,rw,headH*.26);_z12.row(b,txt,'',rank,rx,headY+headH*.26,rw,headH*.55,{max:Math.round(Math.min(64,headH*.37)),min:12,color:keyColor,weight:'700',field:'現在段位'});}
 lin(pad,header,w-pad*2);
 let qrSize=0;if(qrCanvas){const modules=qrCanvas.width/4,max=Math.min(w*.16,h*.27),factor=A.drawScale(s.size,s.scale),pixels=Math.floor(max*factor/modules);check(pixels>=2,'QRが長すぎます。大きいサイズ・高解像度・短い共有内容またはX QRを選択してください');qrSize=modules*pixels/factor}
 const contentW=w-pad*2-(qrSize?qrSize+gap:0),top=header+gap*1.25,commentH=comment?Math.min((end-top)*.28,Math.max(60,Math.round(h*.14))):0,bodyEnd=end-commentH-(comment?gap:0),bodyH=bodyEnd-top;
 // Keep metadata, character list and recruitment visible. Each nonempty section has its own row rhythm.
 const sections=[];if(charRows.length)sections.push({name:'使用キャラクター',rows:charRows});if(tags.length)sections.push({name:'プレイ・募集',tags});if(meta.length)sections.push({name:'活動・プロフィール',rows:meta});if(additional.length)sections.push({name:'追加プロフィール',rows:additional});
 const tagFont=Math.max(15,Math.round(17*f)),tagLine=Math.ceil(tagFont*1.43);
 const measure=sec=>sec.rows?sec.rows.length:sec.tags.reduce((n,t)=>n+Math.max(1,Math.ceil(t.values.join(' / ').length/20))+(t.off.length?Math.ceil(t.off.join(' / ').length/22):0),0);
 const dense=tags.some(t=>t.values.length>6||t.off.length>6);
 function section(sec,x,y,ww,hh){const titleH=Math.min(Math.max(18,Math.round(24*f)),hh*.18),body=hh-titleH-gap*.42;
  label(sec.name,x,y,ww,titleH);lin(x,y+titleH,ww);let yy=y+titleH+gap*.42;
  const capacity=Math.max(1,Math.floor(body/Math.max(17,Math.round(16*f))));if(sec.rows&&sec.rows.length>capacity){b.cut.push(...sec.rows.slice(capacity).map(([k])=>k));sec={...sec,rows:sec.rows.slice(0,capacity)}}
  const rowH=Math.min(body/Math.max(1,measure(sec)),Math.max(38,Math.round(71*f)));
  if(sec.rows){for(const [k,v,rank] of sec.rows){const lw=Math.min(ww*.29,Math.max(68,Math.round(126*f)));label(k,x,yy,lw-gap*.18,rowH);_z12.row(b,txt,v,rank,x+lw,yy,ww-lw,rowH,{max:Math.round(34*f),min:10,lines:Math.min(3,Math.max(1,Math.floor(rowH/15))),weight:k==='メイン'?'700':'400',field:k});yy+=rowH}}
  else for(const t of sec.tags){const limit=y+hh,lw=Math.min(ww*.29,Math.max(80,Math.round(140*f))),lines=_z11.lines(c,t.values,ww,tagFont,ww-lw),off=_z11.lines(c,t.off,ww,tagFont,ww-lw);
   const textOpts={max:tagFont,min:tagFont,lines:1,field:t.title},need=Math.max(1,lines.length)*tagLine;
   if(yy+need<=limit+.01){label(t.title,x,yy,lw-gap*.15,tagLine);if(!lines.length)yy+=tagLine;lines.forEach((lineText,i)=>{txt(lineText,i?x:x+lw,yy,i?ww:ww-lw,tagLine,textOpts);yy+=tagLine})}else{b.cut.push(t.title);continue}
   if(off.length){const total=off.length*tagLine;if(yy+total<=limit+.01){label('未選択',x,yy,lw-gap*.15,tagLine);off.forEach((lineText,i)=>{txt(lineText,i?x:x+lw,yy,i?ww:ww-lw,tagLine,{...textOpts,color:muted,field:t.title+' 未選択'});yy+=tagLine})}else b.cut.push(t.title+' 未選択')}
   yy+=Math.min(3,Math.max(0,limit-yy));
  }
 }
 if(dense&&sections.length>1){const tagSec=sections.find(g=>g.tags),others=sections.filter(g=>!g.tags),columnCount=(wide||s.size==='wide')&&others.length>1?3:2,cols=columnCount===3?[[others[0]],[tagSec],others.slice(1)]:[[tagSec],others],space=contentW-gap*(cols.length-1),tagWeight=columnCount===3?.44:.56;let xx=pad;
  for(const col of cols){const tagCol=col[0]===tagSec,cw=space*(tagCol?tagWeight:(1-tagWeight)/(cols.length-1)),available=bodyH-gap*(col.length-1),total=col.reduce((n,g)=>n+measure(g)+2,0);let yy=top;for(const g of col){const hh=available*(measure(g)+2)/total;section(g,xx,yy,cw,hh);yy+=hh+gap}xx+=cw+gap}
 }else if(additional.length&&sections.length>1){
  const count=Math.min((wide||s.size==='wide')?3:2,sections.length),cols=Array.from({length:count},()=>[]);
  // Keep related sections together and reserve a balanced column for added profile fields.
  if(sections.length===4&&count===3){cols[0].push(sections[0],sections[1]);cols[1].push(sections[2]);cols[2].push(sections[3]);}
  else if(count===2&&sections.length>2){let cut=1,best=Infinity;for(let k=1;k<sections.length;k++){const cost=Math.abs(sections.slice(0,k).reduce((n,g)=>n+measure(g)+1,0)-sections.slice(k).reduce((n,g)=>n+measure(g)+1,0));if(cost<best){best=cost;cut=k}}cols[0].push(...sections.slice(0,cut));cols[1].push(...sections.slice(cut));}
  else sections.forEach((g,i)=>cols[i].push(g));
  const cw=(contentW-gap*(count-1))/count;
  cols.forEach((groups,i)=>{const available=bodyH-gap*(groups.length-1),total=groups.reduce((n,g)=>n+measure(g)+2,0);let yy=top;groups.forEach(g=>{const hh=available*(measure(g)+2)/total;section(g,pad+i*(cw+gap),yy,cw,hh);yy+=hh+gap})});
 }else if(sections.length===1)section(sections[0],pad,top,contentW,bodyH);
 else if(sections.length>1){const cols=(wide||s.size==='wide')?sections.length:Math.min(2,sections.length),cw=(contentW-gap*(cols-1))/cols;
 if(sections.length===3&&cols===2){const left=sections[0],right=sections.slice(1);section(left,pad,top,cw,bodyH);const available=bodyH-gap,ratio=Math.min(.73,Math.max(.36,measure(right[0])/(measure(right[0])+measure(right[1]))));section(right[0],pad+cw+gap,top,cw,available*ratio);section(right[1],pad+cw+gap,top+available*ratio+gap,cw,available*(1-ratio))}
 else sections.forEach((sec,i)=>section(sec,pad+i*(cw+gap),top,cw,bodyH))}
 if(comment){const yy=bodyEnd+gap;lin(pad,yy,contentW);const lh=Math.min(24*f,commentH*.24);label('ひとこと',pad,yy+gap*.2,contentW,lh);txt(comment,pad,yy+lh+gap*.35,contentW,commentH-lh-gap*.35,{max:Math.round(29*f),min:12,lines:4,field:'コメント'})}
 if(qrCanvas){const qx=w-pad-qrSize,qy=end-qrSize;c.imageSmoothingEnabled=false;c.drawImage(qrCanvas,qx,qy,qrSize,qrSize);c.imageSmoothingEnabled=true}
 lin(pad,h-footer,w-pad*2);txt('PROJECT T  /  www.project-t-god.com',pad,h-footer+rule,w-pad*2,footer-rule,{max:Math.min(19,Math.round(15*f)),min:10,color:muted});
 return b.finish()
}
return {defaults,validate,migrate,example,visibleProfile,fieldGroups,newFields,extraRows,publicSettings,restorePacket,xURL,postText,groupData,qrText,render,choices,snsKeys,sections,KEY,PRE,SCHEMA};
})();

'use strict';
const _z14=Object.freeze(pt55Lazy({"kazuya":{"name":"紫電・一八","bg":"#0b0c15","ink":"#f7f4fa","key":"#d2bfff","line":"#7765a4","light":false,"src":"@A2afaaff88568efdcf143"},"salt":{"name":"宮殿・ソルト","bg":"#fff5e7","ink":"#3f2027","key":"#773449","line":"#a47c58","light":true,"src":"@A854f42e297bb1774f272"},"sugar":{"name":"ストリート・シュガー","bg":"#fff1dd","ink":"#261d1a","key":"#9b2928","line":"#a65946","light":true,"src":"@A49d4d11b9332cb791cf0"},"kunimitsu":{"name":"月夜・狐面","bg":"#1b1734","ink":"#fff3fb","key":"#f2c3dc","line":"#9472a0","light":false,"src":"@Aff72ebd3a981480b4945"},"coffee":{"name":"星空・ペルー珈琲","bg":"#101e48","ink":"#fff7e9","key":"#e8cb91","line":"#8390c0","light":false,"src":"@A70a9442d39563e069c78"}}));

'use strict';
// Approved 16:9 backgrounds; local-only, no dynamic URLs or network acquisition.
const _z15=(()=>{
const data=_z14,A=_z10,keys=['legacy',...Object.keys(data)];
const choices=[['legacy','従来デザイン（全サイズ）'],...Object.entries(data).map(([k,v])=>[k,v.name+'（16:9）'])];
function render(canvas,s,{scale=1,photo=null,designPhoto=null,qrCanvas=null,customDesign=false}={}){
 s=_z13.visibleProfile(s);
 if(!Object.hasOwn(data,s.design)||s.size!=='wide')throw Error('背景デザインまたはサイズ不正');
 if(!designPhoto||!designPhoto.width||!designPhoto.height)throw Error('背景画像を読み込んでいます');
 const p=data[s.design],b=A.begin(canvas,'wide',scale,s.theme,s.accent,s.style),{c,w,h}=b;
 if(customDesign)_z0.cover(c,designPhoto,0,0,w,h);else c.drawImage(designPhoto,0,0,w,h);
 // A flat ruled sheet in the supplied right-hand negative space.
 c.save();const shade=c.createLinearGradient(675,0,810,0);shade.addColorStop(0,'transparent');shade.addColorStop(1,p.bg+'ed');b.rect(675,0,925,h,shade);c.restore();
 const txt=(v,x,y,ww,hh,o={})=>b.text(v,x,y,ww,hh,{color:p.ink,weight:'400',...o});
 const key=(v,x,y,ww,hh,o={})=>txt(v,x,y,ww,hh,{color:p.key,weight:'700',max:19,min:12,...o});
 const line=(y)=>b.rect(770,y,785,1,p.line);
 // Dark local washes ensure a legible name and title without modifying the art.
 const top=c.createLinearGradient(0,0,0,125);top.addColorStop(0,'#080911d9');top.addColorStop(1,'#08091100');b.rect(0,0,740,125,top);
 const bottom=c.createLinearGradient(0,680,0,900);bottom.addColorStop(0,'#08091100');bottom.addColorStop(1,'#080911f5');b.rect(0,680,740,220,bottom);
 const left=(v,x,y,ww,hh,o={})=>b.text(v,x,y,ww,hh,{color:'#fff7ef',weight:'700',...o});
 left('鉄拳8 自己紹介カード',42,22,650,55,{max:37,min:22});left('PROJECT T',44,77,350,28,{max:22,color:'#e9d9ff'});
 const hasIcon=s.show.basic&&s.iconMode!=='none'&&(s.iconMode==='upload'?!!photo:!!(s.iconChar||(s.show.chars&&s.main)));
 const rank=s.show.chars&&s.rankShow?s.rank:'';
 left(s.name.trim()||'名前を入力',44,724,480,70,{max:59,min:19,field:'プレイヤー名'});
 if(s.show.basic&&s.title)left(s.title,46,797,475,32,{max:22,min:12,field:'称号'});
 if(rank){left('現在段位',46,837,102,34,{max:19,color:'#e9d9ff'});_z12.row(b,left,'',rank,156,830,360,48,{max:34,min:13,field:'現在段位'})}
 if(hasIcon){const x=595,y=790,d=88;c.save();c.beginPath();if(s.shape==='round')c.arc(x+d/2,y+d/2,d/2,0,2*Math.PI);else c.rect(x,y,d,d);c.clip();b.rect(x,y,d,d,'#181724');if((s.iconMode==='upload'||s.iconMode==='portrait')&&photo){const z=Math.max(d/photo.width,d/photo.height);c.drawImage(photo,x+(d-photo.width*z)/2,y+(d-photo.height*z)/2,photo.width*z,photo.height*z)}else left(PT.names[s.iconChar||(s.show.chars?s.main:'')]||'',x+5,y+5,d-10,d-10,{max:22,min:11,lines:2,align:'center',field:'アイコン'});c.restore()}
 if(qrCanvas){const modules=qrCanvas.width/4,factor=A.drawScale(s.size,s.scale),pixels=Math.floor(220*factor/modules);if(pixels<2)throw Error('QRが長すぎます。高解像度または短い共有内容を選択してください');const d=modules*pixels/factor;c.imageSmoothingEnabled=false;c.drawImage(qrCanvas,735-d,685-d,d,d);c.imageSmoothingEnabled=true}
 const groups=_z13.groupData(s,true).map(([name,rows])=>({name:name==='基本'?'基本プロフィール':name==='SNS・コメント'?'SNS・ひとこと':name,rows:rows.filter(([k])=>name==='追加プロフィール'||!['称号','現在段位','コメント'].includes(k)).map(([k,v,rank,tokens])=>[({MAIN:'メイン',SUB:'サブ',曜日:'活動曜日'})[k]||k,v,rank,tokens])})).filter(g=>g.rows.length);
 const comment=s.show.social?s.comment:'',badges=s.badges.join(' / ');
 const bottomY=badges?804:824,commentH=comment?108:0,groupEnd=bottomY-commentH;
 let y=20;
 const header=34,tagFont=18,tagLine=26,blocks=groups.map(g=>{const rows=[];let pair=[];const flush=()=>{if(pair.length){rows.push({pair});pair=[]}};
  for(const r of g.rows){if(r[3]){flush();rows.push({tag:r,lines:_z11.lines(c,r[3],658,tagFont)})}else{pair.push(r);if(pair.length===2)flush()}}flush();return {name:g.name,rows}});
 const available=groupEnd-y-blocks.length*(header+8),tagHeight=blocks.reduce((sum,g)=>sum+g.rows.reduce((n,r)=>n+(r.tag?Math.max(1,r.lines.length)*tagLine:0),0),0),normalCount=blocks.reduce((sum,g)=>sum+g.rows.filter(r=>r.pair).length,0);
 const normalH=normalCount?Math.max(22,Math.min(51,(available-tagHeight)/normalCount)):22;let ordinaryBudget=Math.max(0,Math.floor((available-tagHeight+0.01)/normalH));
 for(const group of blocks){const kept=[];for(const r of group.rows){if(r.pair&&ordinaryBudget<=0){b.cut.push(...r.pair.map(x=>x[0]));continue}if(r.pair)ordinaryBudget--;kept.push(r)}if(!kept.length)continue;
  if(y+header+8>=groupEnd){for(const r of kept)b.cut.push(...(r.tag?[r.tag[0]]:r.pair.map(x=>x[0])));continue}
  txt(group.name,770,y,785,header,{max:27,min:17,weight:'700'});y+=header;line(y);y+=5;
  for(const r of kept){const rh=r.tag?Math.max(1,r.lines.length)*tagLine:normalH;if(y+rh+3>groupEnd+.01){b.cut.push(...(r.tag?[r.tag[0]]:r.pair.map(x=>x[0])));continue}
   if(r.tag){const k=r.tag[0];key(k,770,y,105,tagLine,{max:17,min:13,field:k+' 見出し'});r.lines.forEach((v,i)=>txt(v,882,y+i*tagLine,673,tagLine,{max:tagFont,min:tagFont,lines:1,field:k}));}
   else r.pair.forEach(([k,v,rank],i)=>{const x=770+i*400;key(k,x,y,105,normalH,{max:17,min:12,field:k+' 見出し'});_z12.row(b,txt,v,rank,x+108,y,275,normalH,{max:23,min:14,lines:Math.max(1,Math.min(3,Math.floor(normalH/19))),field:k})});y+=rh;
  }y+=3;
 }

 if(comment){line(groupEnd);key('ひとこと',770,groupEnd+5,785,26,{max:21});const parts=comment.split(/\r?\n/).filter(Boolean);if(parts.length===2&&parts.every(v=>Array.from(v).length<=45)){parts.forEach((v,i)=>txt(v,770,groupEnd+33+i*35,785,35,{max:23,min:13,field:'コメント'}))}else txt(comment,770,groupEnd+33,785,commentH-36,{max:21,min:13,lines:3,field:'コメント'})}
 if(badges)key(badges,770,806,785,23,{field:'バッジ'});
 line(834);txt('project-t-god.com',770,840,320,40,{max:19,color:p.key});txt('#TEKKEN8_PlayerCard',1165,840,390,40,{max:19,color:p.key});
 return b.finish()
}
return {data,keys,choices,render};
})();

'use strict';
const _z16=(()=>{
const {el,btn,label,input,select,get,share,dec,clip,names,C,R,qr}=PT,U=_z13,A=_z10;
const CAP={basic:'基本',chars:'キャラ・段位',schedule:'活動・スタイル・募集',social:'SNS・コメント'},tagTitles={recruit:'募集',play:'プレイスタイル',attitude:'姿勢',mode:'モード'},sns=U.snsKeys,legacyKey='7';
const error=m=>{throw Error(m)},check=(v,m)=>{if(!v)error(m)},clone=x=>structuredClone(x),storageKey=k=>'pt-wave1-v1:'+k;
const set=(k,v)=>{try{localStorage.setItem(storageKey(k),JSON.stringify(v));return true}catch{return false}};
const BACKUP='pt-profile-private-backup/1',BACKUP_LIMIT=2000000;
const opts=(xs,empty='選択なし')=>[['',empty],...xs.map(v=>[v,v])],charOpts=[['','指定なし'],...C.map(c=>[c.id,c.name])],rankOpts=opts(['ランクなし',...R],'表示なし');
function imageLoad(src){return new Promise((resolve,reject)=>{
 if(src.startsWith('data:image/jpeg;base64,')){
  const bytes=Uint8Array.from(atob(src.slice(23)),ch=>ch.charCodeAt(0));
  if(_z3.photoInfo34(bytes,false,20000000,16384).mime!=='image/jpeg')throw Error('画像形式不一致');
 }
 const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('画像を読み込めません'));img.src=src})}
async function localImage(file,maxSide=512,maxData=450000){
 check(file&&['image/jpeg','image/png','image/webp'].includes(file.type)&&file.size<=8*1024*1024,'JPEG/PNG/WebP・8MB以内を選択してください');
 const info=_z3.photoInfo34(new Uint8Array(await file.arrayBuffer()),false,20000000,16384);
 if(info.mime!==file.type)throw Error('画像形式不一致');
 const url=URL.createObjectURL(file);try{const img=await imageLoad(url);check(img.width>0&&img.height>0&&img.width*img.height<=20000000,'画像は2000万画素以内');const z=Math.min(1,maxSide/Math.max(img.width,img.height)),can=el('canvas',{width:Math.max(1,Math.round(img.width*z)),height:Math.max(1,Math.round(img.height*z))}),c=can.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,can.width,can.height);c.drawImage(img,0,0,can.width,can.height);const data=can.toDataURL('image/jpeg',.85);check(data.length<=maxData,'画像容量上限');return data}finally{URL.revokeObjectURL(url)}
}
let cleanup=null;function dispose(){if(cleanup){cleanup();cleanup=null}}
function editor(root,incoming){dispose();
 let s,initialMsg='',loaded=null,old=get(legacyKey,null),rawState=null,readError=false;try{rawState=localStorage.getItem(storageKey(U.KEY))}catch{readError=true}if(rawState!==null)try{loaded=pt55JSON(rawState)}catch{}
 try{if(readError||rawState!==null&&!loaded)error('保存形式不正');s=loaded?U.validate(loaded):old?U.migrate(old):U.example();if(!loaded&&old)initialMsg='従来版から入力を移行しました。長い旧入力は新上限に収め、IDは非表示。旧原本は保護しています。';else if(!loaded)initialMsg='架空のサンプルを表示しています。名前を変更してお使いください。'}catch(e){s=U.defaults();initialMsg='保存内容の読込不可。原本を上書きしないまま空画面で開始しました。'}
 if(incoming)try{s=U.restorePacket(incoming,s.id);initialMsg='共有設定を表示。ID・SNS・画像は共有されません。'}catch(e){initialMsg='共有復元不可：'+e.message}
 const layout=el('div',{class:'pu-layout pu41-layout'}),form=el('div',{class:'pu-form'}),preview=el('div',{class:'pu-preview pu41-preview'}),can=el('canvas',{class:'pu-canvas',ariaLabel:'自己紹介カードライブプレビュー'}),status=el('div',{class:'output'}),saveStatus=el('small',{text:initialMsg}),photoStatus=el('small'),coverStatus=el('small'),privacy=el('div',{class:'notice'}),post=el('textarea',{rows:3,maxLength:500}),code=el('textarea',{rows:3,maxLength:12000}),qrStatus=el('small'),dimensions=el('strong'),cut=el('small');
 let sharedArt=null,sharedPicker=null,rankRequest='',rankGeneration=0,qrMemo=null;let setters=[],photo=null,photoData='',coverPhoto=null,coverData='',designPhoto=null,designKey='',designSeq=0,designError='',coverLoad=0,coverUpload=0,loadVersion=0,uploadVersion=0,busy=false,prepared=null,revision=0,valid=false,qrCan=null,renderTimer=null,postAuto=true,saveBlocked=initialMsg.startsWith('保存内容の読込不可');
 const controls=[];cleanup=()=>{portraitGeneration++;qrMemo=qrCan=null;revision++;rankGeneration++;designSeq++;loadVersion++;uploadVersion++;coverLoad++;coverUpload++;backupSeq++;prepared=null;sharedPicker?.ptBgReset();_z0.chosen.delete('profile39')};
 function saveDraft(){
  if(saveBlocked){saveStatus.textContent='破損原本の自動上書きを停止中。明示の新規作成・復元で解除します。';return false}
  try{check(localStorage.getItem(storageKey(U.KEY))===rawState&&!readError,'別タブで入力が更新されたため保存停止。編集中の内容は画面内に保持。バックアップ後に保存済み入力を再読込してください。');
   const next=JSON.stringify(s);if(next!==rawState){localStorage.setItem(storageKey(U.KEY),next);rawState=next}saveStatus.textContent='入力をこのブラウザに保存しました';return true
  }catch(e){saveStatus.textContent=e.message.startsWith('別タブ')?e.message:'端末保存不可（入力は画面内に保持）';return false}
 }
 function changed(){revision++;prepared=null;shareImage.disabled=true;code.value='';if(backupPlan){backupPlan=null;restoreBackup.disabled=true;privateConsent.checked=false;backupStatus.textContent='入力が変更されたため再検証してください'}refresh();saveDraft()}
 function resetShared(){sharedArt=null;sharedPicker?.ptBgReset();_z0.chosen.delete('profile39')}
 function replace(v,msg){s=U.validate(v);resetShared();saveBlocked=false;uploadVersion++;coverUpload++;postAuto=true;sync();changed();status.textContent=msg}
 function sync(){for(const f of setters)f();if(photoData!==s.avatar)loadPhoto();if(coverData!==s.cover)loadCover();if(designKey!==s.design)loadDesign();sharedPicker?.ptBgSync()}
 function value(key,caption,kind='text',values=[],max=80){
  const e=kind==='select'?select(values,s[key]):kind==='number'?el('input',{type:'text',inputMode:'numeric',value:s[key],maxLength:max}):kind==='color'?el('input',{type:'color',value:s[key]}):kind==='range'?el('input',{type:'range',min:0,max:100,value:s[key]}):kind==='area'?el('textarea',{rows:3,value:s[key],maxLength:max*2}):input(s[key],max*2);
  const count=key==='comment'||key==='name'?el('small'):null;const isRank=['mainRank','sub1Rank','sub2Rank','rank','highest','prTarget'].includes(key),rankImg=isRank?el('img',{class:'pt43-rank-image',alt:'',hidden:true}):null,rankEmpty=isRank?el('span',{class:'pt43-rank-empty',text:'—'}):null,rankSlot=isRank?el('span',{class:'pt43-rank-slot','aria-hidden':'true'},rankImg,rankEmpty):null;let rankThumb='';
  let optionsSize=s.size;const pull=()=>{if(key==='scale'&&optionsSize!==s.size){optionsSize=s.size;e.replaceChildren(...A.scaleChoices(s.size).map(([value,text])=>el('option',{value,text})))}e.value=String(s[key]);if(count)count.textContent=Array.from(s[key]).length+' / '+max+'字';if(isRank){const src=_z12.source(s[key]);if(src!==rankThumb){rankThumb=src;if(src)rankImg.src=src;else rankImg.removeAttribute('src')}rankImg.hidden=!src;rankEmpty.hidden=!!src;rankSlot.title=s[key]||'段位画像なし'}};setters.push(pull);pull();
  const change=()=>{const old=s[key];try{let v=kind==='range'?+e.value:kind==='select'&&key==='scale'?+e.value:e.value;if(kind==='text'||kind==='area'||kind==='number')v=Array.from(v).slice(0,max).join('');if(key==='theme'&&s.accent===A.themes[old].accent)s.accent=A.themes[v].accent;s[key]=v;if(key==='design'&&v!=='legacy')s.size='wide';if(key==='size'&&v!=='wide'){s.design='legacy';if(!A.scales(v).includes(s.scale))s.scale=1}s=U.validate(s);if(key==='design'||(key==='size'&&s.size!=='wide'))resetShared();if(['theme','design','size'].includes(key))sync();else pull();changed()}catch(err){s[key]=old;pull();status.textContent=err.message}};
  if(kind==='select')e.onchange=change;else e.oninput=change;
  const field=label(caption,e);if(isRank){field.classList.add('pt43-rank-field');field.append(rankSlot)}return el('div',{class:'pu-field'},field,...(count?[count]:[]))
 }
 function toggle(caption,read,write){const e=el('input',{type:'checkbox',checked:read()});setters.push(()=>e.checked=read());e.onchange=()=>{write(e.checked);changed()};return label(caption,e)}
 function chipList(key,title){const entries=U.choices[key],max=entries.length,box=el('div',{class:'pu-chips'}),counter=el('small'),buttons=[];
  function refreshChips(){counter.textContent=s[key].length+' / '+max;for(const [v,e]of buttons){e.checked=s[key].includes(v);e.disabled=!e.checked&&s[key].length>=max}}
  for(const v of entries){const e=el('input',{type:'checkbox',checked:s[key].includes(v)});buttons.push([v,e]);e.onchange=()=>{if(e.checked&&s[key].length<max&&!s[key].includes(v))s[key].push(v);else if(!e.checked)s[key]=s[key].filter(a=>a!==v);refreshChips();changed()};const chip=label(v,e);if(key==='series'&&v==='鉄拳REV')chip.title='鉄拳 REVOLUTION';box.append(chip)}
  setters.push(refreshChips);refreshChips();return el('div',{class:'pu-chipgroup'},el('strong',{text:title}),counter,box)
 }
 function extra(k,i){const e=input(s.extras[k][i],48);setters.push(()=>e.value=s.extras[k][i]);e.oninput=()=>{s.extras[k][i]=Array.from(e.value).slice(0,24).join('');e.value=s.extras[k][i];changed()};return label('その他 '+(i+1),e)}
 function snsInput(k){const e=input(s.sns[k],160);setters.push(()=>e.value=s.sns[k]);e.oninput=()=>{s.sns[k]=Array.from(e.value).slice(0,80).join('');e.value=s.sns[k];changed()};const show=toggle('表示',()=>s.snsShow[k],v=>s.snsShow[k]=v);show.title=k+'をカードに表示';show.querySelector('input').setAttribute('aria-label',show.title);return el('div',{class:'pu-sns'},label(k,e),show)}
 function section(key,...nodes){const d=el('details',{class:'pu-section',open:true},el('summary',{text:CAP[key]}));d.append(toggle(key==='basic'?'基本情報を表示（名前は必須表示）':'この分類をカードに表示',()=>s.show[key],v=>s.show[key]=v),...nodes);form.append(d)}
 function displayGroup(title,items){const box=el('div',{class:'pu41-fieldset'},el('strong',{text:title}));const grid=el('div',{class:'pu41-checks'});for(const [key,caption] of items)grid.append(toggle(caption,()=>s.visible[key],v=>s.visible[key]=v));box.append(grid);return box}
 const visibility=el('details',{class:'pu-section pu41-visibility',open:true},el('summary',{text:'カードに表示する項目'}),el('small',{text:'名前は常に表示します。チェックを外しても入力内容は端末内に残ります。SNSは各アカウントの公開設定で選べます。'}),...U.fieldGroups.map(([title,items])=>displayGroup(title,items)));
 form.append(visibility);
 const more=el('details',{class:'pu-section pu41-more'},el('summary',{text:'追加プロフィール項目（14項目）'}),el('small',{text:'必要な項目だけ選択してください。選択した項目の入力欄が表示されます。共有する内容に個人情報を含めないでください。'}));
 const optional=[];
 function updateOptional(){for(const [key,node] of optional)node.hidden=!s.visible[key]}
 for(const [key,caption,limit,choices] of U.newFields){const extra=el('div',{class:'pu41-extra'},toggle(caption,()=>s.visible[key],v=>{s.visible[key]=v;updateOptional()}));const controls=el('div',{class:'pu41-extra-input'},...(key.startsWith('prCustom')?[value('prCustomLabel'+key.slice(-1),'項目名','text',[],18)]:[]),choices==='ranks'?value(key,caption,'select',rankOpts):choices.length?value(key,caption,'select',opts(choices)):value(key,key.startsWith('prCustom')?'内容':caption,'text',[],limit));extra.append(controls);optional.push([key,controls]);more.append(extra)}
 setters.push(updateOptional);updateOptional();form.append(more);
 function loadPhoto(){photo=null;photoData=s.avatar;const n=++loadVersion;if(!s.avatar){photoStatus.textContent='プロフィール画像なし';return}photoStatus.textContent='画像を読込中';imageLoad(s.avatar).then(img=>{if(n!==loadVersion)return;photo=img;photoStatus.textContent='ブラウザ内のプロフィール画像を表示';refresh()}).catch(e=>{if(n===loadVersion){photoStatus.textContent=e.message;refresh()}})}
 const upload=el('input',{type:'file',accept:'image/jpeg,image/png,image/webp'});
 upload.onchange=async()=>{const n=++uploadVersion;const file=upload.files?.[0];if(!file)return;photoStatus.textContent='画像をブラウザ内で縮小中';try{const data=await localImage(file);if(n!==uploadVersion)return;s.avatar=data;s.iconMode='upload';sync();changed()}catch(e){if(n===uploadVersion)photoStatus.textContent=e.message}finally{if(n===uploadVersion)upload.value=''}};
 section('basic',value('name','プレイヤー名（必須・20字）','text',[],20),value('id','TEKKEN ID（任意・公開設定に注意）','text',[],48),value('idMode','IDの表示方法','select',[['hide','表示しない'],['dm','DMで教えます'],['show','表示する']]),value('title','称号','text',[],20),value('region','地域','text',[],48),chipList('platform','プラットフォーム'),chipList('device','入力デバイス'),value('iconMode','アイコン方式','select',[['char','キャラ名の文字アイコン'],['portrait','チェストアップ画像'],['upload','プロフィール画像'],['none','表示しない']]),value('iconChar','アイコンのキャラ','select',charOpts),value('shape','アイコン形状','select',[['round','丸'],['square','四角']]),label('プロフィール画像（端末内のみ・8MB以内）',upload),btn('プロフィール画像を削除',()=>{uploadVersion++;s.avatar='';s.iconMode='char';sync();changed()}),photoStatus);
 section('chars',value('main','メインキャラ','select',charOpts),value('mainRank','メイン段位','select',rankOpts),...['sub1','sub2'].flatMap((k,i)=>[value(k,'サブキャラ '+(i+1),'select',charOpts),value(k+'Rank','サブ段位 '+(i+1),'select',rankOpts)]),el('details',{},el('summary',{text:'お気に入り・得意・苦手キャラ（任意）'}),...Array.from({length:4},(_,i)=>value('pocket'+i,'お気に入り '+(i+1),'select',charOpts)),...Array.from({length:3},(_,i)=>value('good'+i,'得意 '+(i+1),'select',charOpts)),...Array.from({length:3},(_,i)=>value('bad'+i,'苦手 '+(i+1),'select',charOpts))),value('rank','現在段位','select',rankOpts),toggle('現在段位を表示',()=>s.rankShow,v=>s.rankShow=v),value('highest','最高段位','select',rankOpts),value('power','鉄拳力（整数）','number',[],12),chipList('series','シリーズ歴'),value('year','プレイ歴','select',opts(['1年未満','1〜3年','3〜5年','5〜10年','10年以上'])));
 function timePreset(k,caption){const p=select([['','時間帯の候補'],['午前','午前'],['午後','午後'],['18:00〜21:00','18:00〜21:00'],['21:00〜24:00','21:00〜24:00'],['22:00〜25:00','22:00〜25:00'],['深夜','深夜']],'');p.onchange=()=>{if(p.value){s[k]=p.value;sync();changed();p.value=''}};return label(caption+'の入力補助',p)}
 section('schedule',chipList('days','活動曜日'),value('weekday','平日の時間帯','text',[],60),timePreset('weekday','平日'),value('weekend','休日の時間帯','text',[],60),timePreset('weekend','休日'),...Object.keys(tagTitles).flatMap(k=>[chipList(k,tagTitles[k]),el('div',{class:'split'},extra(k,0),extra(k,1))]),toggle('選ばなかったタグも薄く表示',()=>s.showOff,v=>s.showOff=v));
 section('social',...sns.map(snsInput),toggle('DM開放中',()=>s.dm,v=>s.dm=v),value('comment','一言コメント（100字）','area',[],100),btn('コメント例を入力',()=>{const examples=['気軽に対戦しましょう！','初心者です。教えていただけると嬉しいです。','長セット歓迎！'];s.comment=examples[(examples.indexOf(s.comment)+1)%examples.length];sync();changed()}));
 function loadDesign(){designPhoto=null;designError='';designKey=s.design;const n=++designSeq;if(s.design==='legacy')return;imageLoad(_z15.data[s.design].src).then(img=>{if(n!==designSeq)return;designPhoto=img;refresh()}).catch(e=>{if(n===designSeq){designError=e.message;refresh()}})}
 function loadCover(){coverPhoto=null;coverData=s.cover;const n=++coverLoad;if(!s.cover){coverStatus.textContent='ヘッダー画像なし';return}coverStatus.textContent='画像を読込中';imageLoad(s.cover).then(img=>{if(n!==coverLoad)return;coverPhoto=img;coverStatus.textContent='ヘッダー画像を表示中';refresh()}).catch(e=>{if(n===coverLoad){coverStatus.textContent=e.message;refresh()}})}
 const coverInput=el('input',{type:'file',accept:'image/jpeg,image/png,image/webp'});
 coverInput.onchange=async()=>{const n=++coverUpload,file=coverInput.files?.[0];if(!file)return;coverStatus.textContent='画像を縮小中';try{const data=await localImage(file,1200,900000);if(n!==coverUpload)return;s.cover=data;s.bgOpacity=100;sync();changed()}catch(e){if(n===coverUpload)coverStatus.textContent=e.message}finally{if(n===coverUpload)coverInput.value=''}};
 const des=el('details',{class:'pu-section',open:true},el('summary',{text:'デザイン・出力設定'}),value('theme','テーマ','select',Object.entries(A.themes).map(([k,v])=>[k,v.name])),value('accent','カスタムアクセント','color'),btn('テーマ標準色を使用',()=>{s.accent=A.themes[s.theme].accent;sync();changed()}),btn('キャラ名連動カラーを使用（独自配色）',()=>{const key=s.main||s.iconChar;const n=C.findIndex(c=>c.id===key),palette=Object.values(PT.theme);s.accent=palette[Math.max(n,0)%palette.length];sync();changed()}),btn('ランダムテーマ',()=>{const keys=Object.keys(A.themes);s.theme=keys[Math.floor(Math.random()*keys.length)];s.accent=A.themes[s.theme].accent;sync();changed()}),label('ヘッダー画像（任意・端末内の画像）',coverInput),btn('ヘッダー画像を削除',()=>{coverUpload++;s.cover='';sync();changed()}),coverStatus,value('bgOpacity','画像の濃さ','range'),value('bgPosition','画像の縦位置','range'),value('style','文字スタイル','select',[['standard','標準'],['bold','太字強調'],['soft','やわらか細字']]),chipList('badges','バッジ'),value('size','サイズプリセット（基準）','select',Object.entries(A.sizes).map(([k,v])=>[k,v.join('×')+' px'])),value('scale','出力解像度','select',A.scaleChoices(s.size)),value('qrMode','カード内QR','select',[['off','非表示'],['x','表示中のXプロフィール'],['share','設定共有URL']]));
 form.append(des);
 // Output routines always use current validated data, not stale preview/cached canvas.
 let portraitId='',portraitPhoto=null,portraitPending=false,portraitGeneration=0;
 function resolvePortrait(v){const shown=U.visibleProfile(v),id=shown.show.basic&&shown.iconMode==='portrait'?(shown.iconChar||(shown.show.chars?shown.main:'')):'';if(id===portraitId)return;portraitId=id;portraitPhoto=null;portraitPending=!!id&&PT57Portrait.has(id);const token=++portraitGeneration;if(portraitPending)PT57Portrait.load(PT57Portrait.small(id)).then(im=>{if(token===portraitGeneration)portraitPhoto=im},()=>{}).finally(()=>{if(token===portraitGeneration&&root.isConnected){portraitPending=false;refresh()}})}
 function renderProfile(canvas,v,scale){
  const iconPhoto=v.iconMode==='portrait'?portraitPhoto:photo;
  if(!sharedArt)return U.render(canvas,v,{scale,photo:iconPhoto,coverPhoto,designPhoto,qrCanvas:qrCan});
  check(v.size==='wide','共通背景は16:9専用です');
  const key=v.design==='legacy'?'kazuya':v.design;
  return _z15.render(canvas,{...v,design:key},{scale,photo:iconPhoto,designPhoto:sharedArt.im,qrCanvas:qrCan,customDesign:true});
 }
 function currentCanvas(){check(valid&&!busy,'名前・画像・QRの状態を確認してください');const out=el('canvas');renderProfile(out,s,s.scale);return out}
 async function make(mime){const a=currentCanvas();busy=true;try{return await A.blob(a,mime)}finally{busy=false}}
 const png=btn('PNG保存',()=>saveImage('image/png'),'primary'),jpg=btn('JPEG保存',()=>saveImage('image/jpeg')),copyImage=btn('画像をコピー',async()=>{try{check(navigator.clipboard?.write&&typeof ClipboardItem==='function','画像コピー非対応。PNG保存をご利用ください');const n=revision,b=await make('image/png');check(n===revision,'入力が変更されました。再実行してください');await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);status.textContent='画像をコピーしました'}catch(e){status.textContent=e.message}}),
 prepare=btn('画像付き共有の準備',async()=>{try{check(typeof navigator.share==='function'&&typeof File==='function','画像共有非対応。PNG保存とX投稿画面をご利用ください');const n=revision,b=await make('image/png');check(n===revision,'入力が変更されました');const f=new File([b],'PROJECT_T_profile.png',{type:'image/png'});check(typeof navigator.canShare==='function'&&navigator.canShare({files:[f]}),'端末が画像付き共有に対応していません');prepared={f,n};shareImage.disabled=false;status.textContent='画像準備完了。共有を開くボタンを押してください'}catch(e){status.textContent=e.message}}),
 shareImage=btn('画像付き共有を開く',async()=>{try{check(prepared&&prepared.n===revision,'画像を準備してください');await navigator.share({files:[prepared.f],text:post.value});status.textContent='共有操作が戻りました。実投稿はご確認ください'}catch(e){status.textContent='共有未完了：'+e.message}});shareImage.disabled=true;controls.push(png,jpg,copyImage,prepare);
 async function saveImage(mime){try{const n=revision,b=await make(mime);check(n===revision,'入力が変更されました。再保存してください');const [w,h]=A.dimensions(s.size,s.scale);A.download(b,'PROJECT_T_profile_'+w+'x'+h+(mime==='image/png'?'.png':'.jpg'));status.textContent='ダウンロードを要求しました。端末の保存先を確認してください'}catch(e){status.textContent=e.message}}
 function refresh(){
  qrCan=null;valid=false;for(const b of controls)b.disabled=true;
  try{const v=U.validate(s),shown=U.visibleProfile(v);resolvePortrait(v);const actual=A.dimensions(v.size,v.scale),rankNames=_z12.needed(shown),rankWait=_z12.waiting(rankNames),rankKey=rankWait.join('|');if(rankKey!==rankRequest){rankRequest=rankKey;const token=++rankGeneration;if(rankWait.length)Promise.all(rankWait.map(_z12.load)).then(()=>{if(token===rankGeneration){rankRequest='';refresh()}})}dimensions.textContent='書出し '+actual.join(' × ')+' px';png.textContent='PNG保存 '+actual.join('×');jpg.textContent='JPEG保存 '+actual.join('×');if(postAuto)post.value=U.postText(v);privacy.textContent='画像の公開範囲：TEKKEN ID '+(shown.show.basic&&shown.idMode==='show'&&shown.id?'表示する':shown.show.basic&&shown.idMode==='dm'?'DM案内のみ':'非表示')+' / SNS '+(v.show.social?sns.filter(k=>v.snsShow[k]&&v.sns[k]).join('・')||'なし':'なし')+' / プロフィール画像 '+(shown.show.basic&&shown.iconMode==='upload'&&shown.avatar?'表示':'なし')+' / ヘッダー画像 '+(!sharedArt&&v.design==='legacy'&&shown.show.chars&&shown.cover?'表示':'なし')+'。共有設定にはID・SNS・画像を含めません。自由記述に個人情報を書かないでください。';
  let qError='';if(v.qrMode!=='off'){try{const txt=U.qrText(v);if(qrMemo&&qrMemo.txt===txt)qrCan=qrMemo.canvas;else{qrCan=el('canvas');qr(qrCan,txt);qrMemo={txt,canvas:qrCan}}qrStatus.textContent='QR表示中（実読取未受入）'}catch(e){qError=e.message;qrMemo=qrCan=null;qrStatus.textContent='QR生成不可：'+qError}}else{qrMemo=null;qrStatus.textContent='QR非表示'}
  if(!sharedArt&&v.design!=='legacy'&&!designPhoto){status.textContent=designError||'背景画像を読み込んでいます';cut.textContent='';can.width=1;can.height=1;return}const r=renderProfile(can,v,1);cut.textContent=r.truncated.length?'画像内省略：'+r.truncated.join('・')+'。全文は入力欄に保持。':'画像内の文字省略なし';
  valid=!!v.name.trim()&&!qError&&!portraitPending&&!rankWait.length&&!(shown.show.basic&&shown.iconMode==='upload'&&shown.avatar&&!photo)&&!(!sharedArt&&v.design==='legacy'&&shown.show.chars&&shown.cover&&!coverPhoto);for(const b of controls)b.disabled=!valid;status.textContent=valid?(rankNames.some(k=>_z12.failed.has(k))?'段位画像の一部を読み込めないため文字で表示しています':'プレビュー更新済み'):!v.name.trim()?'名前を入力してください':qError?'QR設定を修正するか非表示にしてください':rankWait.length?'段位画像を読み込んでいます':'画像の読み込み完了を待つか画像を削除してください';
  }catch(e){status.textContent='表示不可：'+e.message}
 }
 post.oninput=()=>{postAuto=false};const openX=btn('X投稿画面を開く（本文のみ）',()=>{try{check(s.name.trim(),'名前を入力してください');window.open('https://x.com/intent/post?text='+encodeURIComponent(post.value),'_blank','noopener,noreferrer');status.textContent='投稿画面を開く要求をしました。保存した画像は手動で添付してください'}catch(e){status.textContent=e.message}});
 function choosePreset(key){if(!_z15.keys.includes(key))throw Error('背景デザインが不明です');s.design=key;if(key!=='legacy')s.size='wide';resetShared();sync();changed()}
 const builtinBackgrounds=_z15.choices.map(([key,label])=>({preset:key,id:'preset:'+key,path:label,label:key==='legacy'?'標準デザイン（全サイズ）':label,category:'標準背景',src:_z15.data[key]?.src||''}));
 sharedPicker=_z0.picker('profile39',(v)=>{sharedArt=v;s.size='wide';sync();changed()},()=>{choosePreset('legacy')},{title:'共通背景ライブラリ・画像追加',max:3200,presets:builtinBackgrounds,activePreset:()=>s.design,onPreset:choosePreset,open:true});
 preview.append(el('div',{class:'pu-preview-head'},el('strong',{text:'ライブプレビュー'}),dimensions),can,el('div',{class:'pu41-preview-status'},cut,qrStatus,status));
 sharedPicker.classList.add('pu42-background');
 const bgPanel=el('div',{class:'pu42-background-wrap'},sharedPicker,el('small',{text:'標準デザインは全サイズ対応。既存背景5種類と追加画像は16:9専用です。追加画像は端末保存・本人用JSON・共有コードに含まれません。復元後に選び直してください。'}));
 form.prepend(bgPanel);const outputPanel=el('details',{class:'pu-section',open:true},el('summary',{text:'画像保存・投稿・共有'}),privacy,el('div',{class:'pu-actions'},png,jpg,copyImage,prepare,shareImage),el('small',{text:'PCは保存した画像をX投稿画面に手動添付します。対応端末のみOSの画像共有を使用します。'}),label('投稿文（編集可能）',post),el('div',{class:'buttons'},btn('投稿文を更新',()=>{postAuto=true;post.value=U.postText(s)}),btn('投稿文をコピー',()=>clip(post.value,status)),openX));form.append(outputPanel);
 const presetName=input('',40),presetPick=select([['','プリセットを選択']]),presetMsg=el('small');
 let presetRaw;
 function presets(requireSame=true){const raw=localStorage.getItem(storageKey(U.PRE));if(requireSame)check(raw===presetRaw,'別タブでプリセットが更新されました。再読込してください');let p;try{p=raw===null?{}:pt55JSON(raw)}catch{error('プリセット破損：上書き停止')}check(p&&Object.getPrototypeOf(p)===Object.prototype&&!Array.isArray(p)&&Object.keys(p).length<=8,'プリセットを読み込めません');for(const [k,v] of Object.entries(p)){check(k.trim()&&k.length<=40&&!['__proto__','constructor','prototype'].includes(k),'プリセット名不正');U.validate(v)}return {p,raw}}
 function refreshPresets(){try{const {p,raw}=presets(false);presetRaw=raw;presetPick.replaceChildren(el('option',{value:'',text:'プリセットを選択'}),...Object.keys(p).map(k=>el('option',{value:k,text:k})));presetPick.value=''}catch(e){presetMsg.textContent=e.message}}
 const shared=el('details',{},el('summary',{text:'プリセット・共有設定（任意）'}),el('small',{text:'プリセットは最大8個。このブラウザ内のみ。既存の同名プリセットは明示上書き。ID・SNS・画像は端末内プリセットに保存されます。'}),label('プリセット名',presetName),btn('プリセットを保存（同名は上書き）',()=>{try{const k=presetName.value.trim();check(k&&k.length<=40&&!['__proto__','constructor','prototype'].includes(k),'有効な名前を入力');const {p}=presets();check(own(p,k)||Object.keys(p).length<8,'最大8件');check(set(U.PRE,{...p,[k]:U.validate(s)}),'端末保存不可。旧プリセットを保持');refreshPresets();presetMsg.textContent='プリセット保存済み'}catch(e){presetMsg.textContent=e.message}}),label('保存済みプリセット',presetPick),btn('プリセット一覧を再読込',refreshPresets),el('div',{class:'buttons'},btn('プリセットを読み込む',()=>{try{const {p}=presets();check(own(p,presetPick.value),'プリセットを選択');replace(p[presetPick.value],'プリセットを読み込みました')}catch(e){presetMsg.textContent=e.message}}),btn('選択プリセット削除',()=>{try{const {p}=presets();check(own(p,presetPick.value),'プリセットを選択');delete p[presetPick.value];check(set(U.PRE,p),'保存不可');refreshPresets();presetMsg.textContent='選択プリセット削除済み'}catch(e){presetMsg.textContent=e.message}})),presetMsg,el('h2',{text:'設定共有・復元'}),el('small',{text:'共有先には表示対象の設定のみ。ID・SNS・画像は除外し、画像OGPは生成しません。file:版は共有コードをご利用ください。'}),el('div',{class:'buttons'},btn('共有コード生成',()=>generate(false)),btn('設定共有URL生成',()=>generate(true)),btn('共有内容コピー',()=>{if(code.value)clip(code.value,presetMsg)})),code,btn('貼付共有設定を復元',()=>{try{let v=code.value.trim();if(v.includes('#share='))v=v.split('#share=')[1];replace(U.restorePacket(dec(v),s.id),'共有設定を復元しました（既存IDは保持し非表示）')}catch(e){presetMsg.textContent='復元不可：'+e.message}}));
 function own(o,k){return Object.hasOwn(o,k)}
 function generate(url){try{check(s.name.trim(),'名前を入力してください');const p=share('7',U.publicSettings(s));check(p.code.length<=12000,'共有コード容量上限');if(url)check(['http:','https:'].includes(pt55Page.protocol),'ローカルファイルのURLは共有できません。共有コードを使用してください');code.value=url?p.url:p.code;presetMsg.textContent='設定のみ生成（ID・SNS・画像除外）'}catch(e){code.value='';presetMsg.textContent=e.message}}
 const backupStatus=el('small'),backupInput=el('input',{type:'file',accept:'.json,application/json'}),privateConsent=el('input',{type:'checkbox'}),reloadConsent=el('input',{type:'checkbox'});let backupSeq=0,backupPlan=null;
 const restoreBackup=btn('検証済みバックアップを復元',()=>{try{check(backupPlan&&privateConsent.checked,'バックアップ選択と復元確認が必要');check(backupPlan.rev===revision&&backupPlan.raw===rawState&&!readError&&localStorage.getItem(storageKey(U.KEY))===rawState,'入力または端末保存が変更されました。再検証してください');const v=backupPlan.value;backupPlan=null;restoreBackup.disabled=true;privateConsent.checked=false;replace(v,'本人用バックアップを画面に復元しました。端末保存の状態は下の表示を確認してください');backupStatus.textContent='復元操作完了（端末保存結果は別表示）'}catch(e){backupStatus.textContent=e.message}});restoreBackup.disabled=true;
 backupInput.onchange=async()=>{const n=++backupSeq;backupPlan=null;restoreBackup.disabled=true;privateConsent.checked=false;const f=backupInput.files?.[0];if(!f)return;try{check(f.size<=BACKUP_LIMIT,'バックアップ上限2MB');const start=revision,raw=rawState;const t=await f.text();if(n!==backupSeq)return;check(t.length<=BACKUP_LIMIT&&start===revision&&raw===rawState,'入力変更または容量超過。再選択してください');const o=pt55JSON(t);check(o?.schema===BACKUP&&Object.hasOwn(o,'profile'),'本人用バックアップ形式不正（共有コードは使用不可）');const value=U.validate(o.profile);backupPlan={value,rev:start,raw};backupStatus.textContent='形式検証済み：'+(value.name||'名前未入力')+'。復元前に確認してください';restoreBackup.disabled=!privateConsent.checked}catch(e){if(n===backupSeq)backupStatus.textContent='復元不可：'+e.message}};
 privateConsent.onchange=()=>restoreBackup.disabled=!(privateConsent.checked&&backupPlan);
 const backup=el('details',{class:'pu-section'},el('summary',{text:'本人用バックアップ・端末移行'}),el('small',{text:'共有用ではありません。TEKKEN ID・SNS・非公開項目・プロフィール画像・ヘッダー画像を含む平文JSONです。本人のみ安全に保管し、SNSへ投稿しないでください。プリセットは含みません。'}),btn('本人用JSONを保存',()=>{try{const t=JSON.stringify({schema:BACKUP,profile:U.validate(s)});check(t.length<=BACKUP_LIMIT,'バックアップ上限2MB');A.download(new Blob([t],{type:'application/json'}),'PROJECT_T_profile_private.json');backupStatus.textContent='本人用JSONのダウンロードを要求しました。私用保管してください'}catch(e){backupStatus.textContent=e.message}}),label('本人用JSONを選択（2MB以内）',backupInput),label('このバックアップの利用権限があり、現在の入力を置き換えることを確認しました',privateConsent),restoreBackup,backupStatus,el('small',{text:'別タブの変更を検知したときは、必要な編集中の入力を上のJSONに保存してから再読込してください。'}),label('編集中の内容を破棄して保存済み入力へ戻す',reloadConsent),btn('保存済み入力を再読込',()=>{try{check(reloadConsent.checked,'編集中の内容の破棄を確認してください');const raw=localStorage.getItem(storageKey(U.KEY));check(raw!==null,'保存済み入力がありません');const v=U.validate(pt55JSON(raw));rawState=raw;readError=false;saveBlocked=false;revision++;prepared=null;shareImage.disabled=true;code.value='';uploadVersion++;coverUpload++;backupSeq++;backupPlan=null;restoreBackup.disabled=true;privateConsent.checked=false;reloadConsent.checked=false;resetShared();s=v;postAuto=true;sync();refresh();saveStatus.textContent='保存済み入力を再読込しました（書込なし）'}catch(e){backupStatus.textContent='再読込不可：'+e.message}}));
 form.append(shared,backup,saveStatus);
 root.append(el('div',{class:'buttons'},btn('架空サンプルを入力',()=>replace(U.example(),'架空サンプルを入力しました')),btn('入力をクリア（新規）',()=>replace(U.defaults(),'入力をクリアしました。既存プリセットは保持。'))),layout);layout.append(preview,form);
 refreshPresets();sync();refresh()
}
return {editor,dispose,localImage,imageLoad};
})();
