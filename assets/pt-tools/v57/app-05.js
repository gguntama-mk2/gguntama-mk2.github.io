'use strict';
const _z3=(()=>{
const {el,btn,label,input,num,select,character,names,theme,card,fit,preview,get,set,share,dec,clip,qr}=PT;
const fail=(m)=>{throw Error(m)};
const str=(s,max=100)=>typeof s==='string'&&s.length<=max?s:fail('文字列形式・長さが不正です');
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b?n:fail('数値範囲が不正です');
const ch=s=>typeof s==='string'&&(s===''||Object.hasOwn(names,s))?s:fail('キャラIDが不正です');
const key=id=>'w3-'+id;
const save=(id,s)=>set(key(id),s);
function restore(raw,id,valid){const p=typeof raw==='string'?dec(raw.trim().includes('#share=')?raw.trim().split('#share=')[1]:raw.trim()):raw;if(!p||p.v!==1||p.id!==id)fail('共有版・ツールが異なります');return valid(p.o)}
function initial(id,def,valid,packet){try{if(packet)return restore(packet,id,valid)}catch{}try{return valid(get(key(id),def))}catch{return valid(def)}}
let clean=[];
function dispose(){for(const f of clean.splice(0))try{f()}catch{}}
function on(target,type,fn){target.addEventListener(type,fn);clean.push(()=>target.removeEventListener(type,fn))}
function overlayId(id){return 'overlay-'+id}
const overlaySizes={'6':'900 × 220'};
function overlayPanel(id,state){
 const out=el('textarea',{rows:2,readOnly:true,hidden:true}),msg=el('div',{class:'muted'});
 out.setAttribute('aria-label','この端末専用の表示URL');msg.setAttribute('role','status');
 const copy=btn('URLをコピー',()=>{if(out.value)clip(out.value,msg)});
 const tab=el('a',{text:'別タブで確認',target:'_blank',rel:'noopener noreferrer',class:'pt32-preview'});
 function settings(){return inputValid(state())}
 function overlayBlob(){return new Blob([window.PT55.overlay.replace('/*PT6_STATE*/null',()=>safeJSON34(settings()))],{type:'text/html;charset=utf-8'})}
 let tmp='';
 function cleanup(){if(tmp){URL.revokeObjectURL(tmp);tmp=''}}
 function reset(){
   cleanup();msg.textContent='';out.value='';out.hidden=true;copy.hidden=true;tab.removeAttribute('href');
   try{tmp=URL.createObjectURL(overlayBlob());tab.setAttribute('href',tmp);tab.hidden=false}catch{tab.hidden=true}
 }
 clean.push(cleanup);
 function download(){
   let a=null,u='';
   try{u=URL.createObjectURL(overlayBlob());a=el('a',{href:u,download:'PT_Input_Overlay.html'});
     document.body.append(a);a.click();msg.textContent='HTMLの保存を要求しました。OBSの「ブラウザ」で「ローカルファイル」を選んで読み込めます。';
   }catch{msg.textContent='保存を開始できません。「別タブで確認」をお試しください。'}
   finally{a?.remove();if(u)setTimeout(()=>URL.revokeObjectURL(u),30000)}
 }
 function make(){
   try{
     const u=new URL("input-overlay.html",location.href);
     if(u.origin!==location.origin||!/^https?:$/.test(u.protocol)||u.username||u.password)throw Error('無効な表示先');
     const s=settings();u.search='';
     if(s.art){out.value='';out.hidden=copy.hidden=true;msg.textContent='画像をURLに含めず保護します。「表示専用HTMLを保存」を使ってください。';return}
     const bytes=new TextEncoder().encode(safeJSON34(s));
     if(bytes.length>49152)throw Error('URL長超過');
     u.hash='pt6v3='+btoa(Array.from(bytes,x=>String.fromCharCode(x)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
     out.value=u.href;out.hidden=false;copy.hidden=false;msg.textContent='表示用URLを作成しました。画像は含みません。';
   }catch{out.hidden=true;copy.hidden=true;out.value='';msg.textContent='この開き方では表示URLを作れません。表示専用HTMLを保存してください。'}
 }
 const box=el('div',{class:'form share-box pt32-out'},el('h2',{text:'OBS・別画面で使う'}),
   el('small',{text:'OBSのブラウザソースにローカルファイルとして読み込めます。配色・割り当て・画像も含みます。キーボードは表示画面を選択している間だけ反応します。ゲームや別タブのキー入力は転送しません。ゲームパッドは表示先でも認識される必要があります。'}),
   el('div',{class:'buttons'},btn('表示専用HTMLを保存',download,'primary'),tab),
   el('details',{},el('summary',{text:'表示専用URL'}),el('small',{text:'画像を使用する場合は表示専用HTMLを保存してください。'}),el('div',{class:'buttons'},btn('表示専用URLを生成',make),copy),out),msg);
 reset();return {box,reset};
}
function sharePanel(id,state,apply){const out=el('textarea',{rows:3,maxLength:12000}),msg=el('div',{class:'muted'}),can=el('canvas',{class:'qr hidden'});function make(asQR){try{const s=share(id,state());if(s.code.length>12000)fail('共有コード容量超過');out.value=asQR&&(pt55Page.protocol!=='file:'&&pt55Page.protocol!=='about:')?s.url:s.code;can.className='qr hidden';if(asQR){try{qr(can,out.value);can.className='qr'}catch{msg.textContent='QR容量超過。コードをコピーしてください';return}}msg.textContent='生成しました'}catch(e){msg.textContent=e.message}}return el('div',{class:'form share-box'},el('h2',{text:'共有・復元'}),el('small',{text:'共有先は内容を閲覧できます。個人情報や秘密情報を含めないでください。'}),el('div',{class:'buttons'},btn('共有コード生成',()=>make(false)),btn('QR生成',()=>make(true)),btn('コピー',()=>clip(out.value,msg)),btn('貼り付けた内容を復元',()=>{try{apply(out.value);can.className='qr hidden';msg.textContent='復元しました'}catch(e){msg.textContent=e.message}})),out,msg,can)}
// Keyboard geometry uses key-centre coordinates in the SVG viewBox. Each record
// can be rebound, moved and resized independently, including the Japanese keys.
const keyLayouts34={
 jis:'日本語 109キー',us:'英語 104キー',tkl:'日本語 テンキーレス',tklus:'英語 テンキーレス',
 compact:'コンパクト 60%',ortho:'格子配列',split:'左右分割',game:'方向＋12ボタン',numpad:'テンキー'
};
const keyLegends34={
 Escape:'ESC',Backquote:'\x60',Minus:'-',Equal:'=',Backspace:'BACK',Tab:'TAB',
 BracketLeft:'[',BracketRight:']',Backslash:'\\',CapsLock:'CAPS',Semicolon:';',Quote:"'",
 Comma:',',Period:'.',Slash:'/',Enter:'ENTER',Space:'SPACE',ShiftLeft:'L SHIFT',ShiftRight:'R SHIFT',
 ControlLeft:'L CTRL',ControlRight:'R CTRL',AltLeft:'L ALT',AltRight:'R ALT',MetaLeft:'L WIN',MetaRight:'R WIN',ContextMenu:'MENU',
 PrintScreen:'PRT',ScrollLock:'SCR',Pause:'PAUSE',Insert:'INS',Delete:'DEL',Home:'HOME',End:'END',PageUp:'PGUP',PageDown:'PGDN',
 ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',
 IntlYen:'¥',IntlRo:'\\',IntlBackslash:'＜＞',NonConvert:'無変換',Convert:'変換',KanaMode:'かな',
 Lang1:'かな',Lang2:'英数',Lang3:'カナ',Lang4:'ひら',Lang5:'半/全',
 NumLock:'NUM',NumpadEnter:'ENTER',NumpadDecimal:'.',NumpadSubtract:'−',NumpadAdd:'+',NumpadDivide:'/',NumpadMultiply:'×',
 NumpadEqual:'=',NumpadComma:',',NumpadParenLeft:'(',NumpadParenRight:')',NumpadBackspace:'BS',
 AudioVolumeMute:'MUTE',AudioVolumeDown:'VOL−',AudioVolumeUp:'VOL+',MediaPlayPause:'PLAY',MediaStop:'STOP',MediaTrackNext:'NEXT',MediaTrackPrevious:'PREV',
 BrowserBack:'BACK',BrowserForward:'FWD',BrowserHome:'WEB',BrowserRefresh:'RLD',BrowserSearch:'FIND',BrowserFavorites:'FAV',BrowserStop:'STOP',
 Help:'HELP',Again:'AGAIN',Cut:'CUT',Copy:'COPY',Paste:'PASTE',Find:'FIND',Undo:'UNDO',Select:'SEL',Open:'OPEN',Props:'PROP',
 LaunchMail:'MAIL',LaunchApp1:'APP1',LaunchApp2:'APP2',MediaSelect:'MEDIA',Eject:'EJECT',Fn:'FN',FnLock:'FN LK',Hyper:'HYPER',Super:'SUPER'
};
const keyCodes34=[
 ...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',l=>'Key'+l),...Array.from('1234567890',l=>'Digit'+l),
 ...Array.from({length:24},(_,n)=>'F'+(n+1)),...Array.from('0123456789',l=>'Numpad'+l),...Object.keys(keyLegends34)
];
function keyName34(code){
 if(typeof code!=='string'||!code)return '—';
 return Object.hasOwn(keyLegends34,code)?keyLegends34[code]:code.replace(/^(Key|Digit|Numpad(?=[0-9]))/,'');
}
function keyboardSize34(layout='jis'){
 const [w,h]=({tkl:[18.5,6.5],tklus:[18.5,6.5],compact:[15,5],ortho:[12,5],split:[15,5.5],game:[8,3],numpad:[4,5]})[layout]||[22.75,6.5];
 return [w*60+40,h*60+40];
}
function keyboardParts34(layout='jis'){
 const keys=[],padCodes=['KeyZ','KeyX','KeyC','KeyV','KeyA','KeyS','KeyD','KeyF','','','','','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
 const jis=layout==='jis'||layout==='tkl';
 const jp={Backquote:'半/全',Equal:'^',BracketLeft:'@',BracketRight:'[',Quote:':',Backslash:']'};
 function place(k,x,y,w=1,h=1){
  const label=(jis&&jp[k])||keyName34(k);
  keys.push({x:20+Math.round(60*(x+w/2)),y:20+Math.round(60*(y+h/2)),w:Math.round(w*60)-4,h:Math.round(h*60)-4,key:k,pad:padCodes.indexOf(k),homeKey:k,homePad:padCodes.indexOf(k),label,color:'',hidden:false});
 }
 function row(y,items,x=0){
  for(const item of items){
   const [k,w=1,h=1]=Array.isArray(item)?item:[item];
   if(k)place(k,x,y,w,h);x+=w;
  }
 }
 const letters=s=>Array.from(s,l=>'Key'+l),digits=Array.from('1234567890',l=>'Digit'+l);
 function num(x,y){
  row(y,['NumLock','NumpadDivide','NumpadMultiply','NumpadSubtract'],x);
  row(y+1,['Numpad7','Numpad8','Numpad9',['NumpadAdd',1,2]],x);
  row(y+2,['Numpad4','Numpad5','Numpad6'],x);
  row(y+3,['Numpad1','Numpad2','Numpad3',['NumpadEnter',1,2]],x);
  row(y+4,[['Numpad0',2],'NumpadDecimal'],x);
 }
 if(layout==='numpad'){num(0,0);return keys}
 if(layout==='game'){
  row(0,['ArrowUp'],1);row(1,['ArrowLeft','ArrowDown','ArrowRight']);
  ['QWER','ASDF','ZXCV'].forEach((s,i)=>row(i,letters(s),4));return keys
 }
 if(layout==='ortho'||layout==='split'){
  const split=layout==='split',pairs=[
   ['Escape',...digits,'Backspace'],
   ['Tab',...letters('QWERTYUIOP'),'BracketLeft'],
   ['ControlLeft',...letters('ASDFGHJKL'),'Semicolon','Enter'],
   ['ShiftLeft',...letters('ZXCVBNM'),'Comma','Period','Slash','ShiftRight'],
   ['MetaLeft','AltLeft','NonConvert','CapsLock','Backquote','Space','Convert','AltRight','ArrowLeft','ArrowDown','ArrowUp','ArrowRight']
  ];
  pairs.forEach((list,y)=>{row(y,list.slice(0,6));row(y,list.slice(6),split?9:6)});
  if(split)for(const p of keys){
   const c=Math.round((p.x-50)/60);
   p.y+=[22,15,4,0,6,13,0,0,0,13,6,0,4,15,22][c];
   if(p.key==='Space'||p.key==='Convert')p.h+=18,p.y+=9;
  }
  return keys;
 }
 const compact=layout==='compact',t=compact?0:1.5;
 if(!compact){
  place('Escape',0,0);
  for(let j=0;j<12;j++)place('F'+(j+1),2+j+Math.floor(j/4)/2,0);
  row(0,['PrintScreen','ScrollLock','Pause'],15.5);
  row(t,['Insert','Home','PageUp'],15.5);
  row(t+1,['Delete','End','PageDown'],15.5);
  place('ArrowUp',16.5,t+3);
  row(t+4,['ArrowLeft','ArrowDown','ArrowRight'],15.5);
  if(layout==='jis'||layout==='us')num(18.75,t);
 }
 row(t,[compact?'Escape':'Backquote',...digits,'Minus','Equal',...(jis?['IntlYen','Backspace']:[['Backspace',2]])]);
 row(t+1,[['Tab',1.5],...letters('QWERTYUIOP'),'BracketLeft','BracketRight',...(jis?[[null,.25],['Enter',1.25,2]]:[['Backslash',1.5]])]);
 row(t+2,[['CapsLock',1.75],...letters('ASDFGHJKL'),'Semicolon','Quote',jis?'Backslash':['Enter',2.25]]);
 row(t+3,[['ShiftLeft',2.25],...letters('ZXCVBNM'),'Comma','Period','Slash',...(jis?['IntlRo',['ShiftRight',1.75]]:[['ShiftRight',2.75]])]);
 row(t+4,jis?[['ControlLeft',1.25],'MetaLeft',['AltLeft',1.25],['NonConvert',1.25],['Space',3.75],['Convert',1.25],'KanaMode','AltRight','MetaRight','ContextMenu',['ControlRight',1.25]]:
 [['ControlLeft',1.25],['MetaLeft',1.25],['AltLeft',1.25],['Space',6.25],['AltRight',1.25],['MetaRight',1.25],['ContextMenu',1.25],['ControlRight',1.25]]);
 return keys;
}
// Calculate pan from the actual free space, after scaling. The cached value
// contains only the last image's intrinsic aspect ratio and its data URL.
let artFrameCache35=null;
function artRatio35(src){
 if(artFrameCache35?.src===src)return artFrameCache35.ratio;
 const a=Uint8Array.from(atob(src.split(',')[1]),s=>s.charCodeAt(0));
 const {w,h}=photoInfo34(a,true);
 artFrameCache35={src,ratio:w/h};
 return w/h;
}
// Size the *uncut* original first. Only the deck's own path clips the picture.
// Offsets describe the visible rectangle within the original, from -100 to +100.
function coverFrame36(s,x,y,w,h){
 const r=artRatio35(s.art),z=s.artZoom/100;
 const width=Math.max(w,h*r)*z,height=Math.max(h,w/r)*z;
 const left=(width-w)*((100+s.artX)/200),top=(height-h)*((100+s.artY)/200);
 return {x:x-left,y:y-top,width,height,preserveAspectRatio:'xMidYMid meet'};
}
function artFrame35(s,id,x,y,w,h){
 const zoom=s.artZoom/100;
 if(s.artFit==='cover'||(s.artFit==='crop'&&!s.photo)){
  if(id==='keys')return coverFrame36(s,7,6,w-14,h-12);
  return coverFrame36(s,x,y,w,h);
 }
 if(s.artFit==='crop'){
  // Legacy device photo calibration is independent of a top-plate skin.
  return {x:x+w*((1-zoom)/2+s.artX/200),y:y+h*((1-zoom)/2+s.artY/200),width:w*zoom,height:h*zoom,preserveAspectRatio:'xMidYMid meet'};
 }
 const safe={
  deck:[26,20,928,393],
  keys:[14,13,w-28,h-26],
  shellCut:[121,117,658,259],
  padCut:[343,104,214,120]
 }[id];
 if(safe)[x,y,w,h]=safe;
 const r=artRatio35(s.art),k=Math.min(1,Math.max(.1,zoom));
 const width=Math.min(w,h*r)*k,height=Math.min(h,w/r)*k;
 const freeX=Math.max(0,w-width),freeY=Math.max(0,h-height);
 const u=v=>Math.min(1,Math.max(0,(v+100)/200));
 return {x:x+freeX*u(s.artX),y:y+freeY*u(s.artY),width,height,preserveAspectRatio:'xMidYMid meet'};
}

let pt34KeyboardSerial=0;
function drawKeyboard34(view,s){
 const uid='pt34kb'+(++pt34KeyboardSerial)+'_';
 const [W,H]=keyboardSize34(s.keyLayout), svgNS='http://www.w3.org/2000/svg';
 const base=s.board||'#24272c',cap=s.button||'#33363e',glow=s.glow||'#ffbc32';
 const make=(p,tag,attrs={},t)=>{
  const n=document.createElementNS?document.createElementNS(svgNS,tag):document.createElement(tag);
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));
  if(t!==undefined)n.textContent=t;
  if(p)p.append(n);return n;
 };
 const svg=make(null,'svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':keyLayouts34[s.keyLayout]||'キーボード','data-layout':'keys'});
 svg.classList.add('pt33-device');
 const defs=make(svg,'defs'),box=(p,x,y,w,h,r,f,c='none',sw=1)=>make(p,'rect',{x,y,width:w,height:h,rx:r,fill:f,stroke:c,'stroke-width':sw});
 const path=(p,d,stroke,opacity=1)=>make(p,'path',{d,stroke,fill:'none',opacity});
 const rgb=h=>[1,3,5].map(n=>parseInt(h.slice(n,n+2),16));
 const tone=(c,b)=>'#'+rgb(c).map(v=>Math.round(v+(b>0?255-v:v)*b).toString(16).padStart(2,'0')).join('');
 function ink(c){
  const [r,g,b]=rgb(c).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b>.18?'#0b0c10':'#fafbff'
 }
 function grad(id,c,stops){
  const node=make(defs,'linearGradient',{id:uid+id,x1:0,x2:0,y1:0,y2:1});
  for(const [offset,f]of stops)make(node,'stop',{offset,'stop-color':tone(c,f)});
  return 'url(#'+uid+id+')'
 }
 const bezel=grad('rim',base,[[0,.78],[.025,.14],[.27,-.42],[.85,-.72],[1,.44]]);
 const metal=grad('shell',base,[[0,.28],[.18,.08],[.45,-.16],[.84,.04],[1,-.24]]);
 box(svg,1,2,W-2,H-3,13,'#101216','#16171a',2);
 box(svg,2,1,W-4,H-6,13,bezel,'#12141a',2);
 box(svg,6,5,W-12,H-10,10,s.finish==='metal'?metal:base,'#101117',1.5);
 if(s.finish==='carbon'){
  const pattern=make(defs,'pattern',{id:uid+'Carbon',width:12,height:12,patternUnits:'userSpaceOnUse',patternTransform:'rotate(38)'});
  for(const [x,y] of [[0,0],[6,6]]){
   box(pattern,x,y,6,6,0,tone(base,-.34));
   path(pattern,'M'+x+' '+(y+1)+'h5m-5 2h5',tone(base,.3),.72);
  }
  box(svg,6,5,W-12,H-10,10,'url(#'+uid+'Carbon)');
 }
 if(s.art){
  const clip=make(defs,'clipPath',{id:uid+'Mask'});box(clip,7,6,W-14,H-12,10,'#ffffff');
  const p=make(svg,'g',{'clip-path':'url(#'+uid+'Mask)',opacity:(s.artAlpha??100)/100});
  make(p,'image',{href:s.art,...artFrame35(s,'keys',0,0,W,H),'pointer-events':'none'});
 }
 for(const cx of [14,W-14])for(const cy of [14,H-15]){
  make(svg,'circle',{cx,cy,r:3.6,fill:'#13141a',stroke:'#a7aab2','stroke-width':.75});
  path(svg,'M'+(cx-1.8)+' '+(cy+1.8)+'l3.6 -3.6','#91979f');
 }
 const faceCache=new Map(),keys=[];
 function surface(c){
  if(s.finish==='matte')return c;
  if(!faceCache.has(c))faceCache.set(c,grad('cap'+faceCache.size,c,[[0,.22],[.12,.07],[.6,0],[1,-.2]]));
  return faceCache.get(c);
 }
 const font="'Corporate Logo Rounded ver3 Bold','Corporate Logo Rounded ver3','Corporate Logo Rounded','コーポレート・ロゴ（ラウンド）ver3','Yu Gothic UI','Meiryo','Noto Sans CJK JP',sans-serif";
 if(!s.art&&(s.keyLayout==='jis'||s.keyLayout==='us')){
  const plate=make(svg,'g',{'pointer-events':'none',opacity:.84});
  box(plate,W-260,30,238,40,5,tone(base,-.16),tone(base,.28),1.3);
  make(plate,'text',{x:W-141,y:57,'font-size':18,'font-weight':700,'font-family':font,'text-anchor':'middle','letter-spacing':3,fill:ink(base)},'PROJECT T');
 }
 s.parts.forEach((o,i)=>{
  if(o.hidden)return;
  const w=o.w,h=o.h,c=o.color||cap,r=Math.min(6,w/5,h/5);
  const k=make(svg,'g',{transform:'translate('+(o.x-w/2)+' '+(o.y-h/2)+')','data-key33':i,'aria-label':o.label+' '+o.key});
  box(k,0,0,w,h,r,tone(c,-.66),tone(c,-.75),1.6);
  const face=box(k,2,1,Math.max(1,w-4),Math.max(1,h-6),r,surface(c),tone(c,.36),1.2);
  face.classList.add('keycap34');
  const title=o.label||keyName34(o.key),tWidth=Array.from(title).reduce((a,v)=>a+(/[^\x00-\x7F]/.test(v)?1:/[MW]/.test(v)?1.05:/[I1]/.test(v)? .54 : .82),0);
  const size=Math.max(.5,Math.min(28,h*.5,(w-10)/Math.max(tWidth,.72)));
  const legend=make(k,'text',{x:w/2,y:h*.5+size*.35-2,'font-size':size,'font-family':font,'text-anchor':'middle','font-weight':700,fill:ink(c)},title);
  if((o.key==='KeyF'||o.key==='KeyJ')&&w>=30)path(k,'M'+(w/2-6)+' '+(h-10)+'h12',ink(c),.5);
  keys.push({i,k,face,c,legend,down:false});
 });
 view.replaceChildren(svg);
 return function light(pressed){
  for(const item of keys){
   const {i,k,face,c,legend}=item,down=!!pressed[i];if(down===item.down)continue;
   item.down=down;k.classList.toggle('pressed',down);
   face.setAttribute('fill',down?glow:surface(c));
   face.setAttribute('stroke',down?tone(glow,.75):tone(c,.36));
   face.setAttribute('stroke-width',down?2.2:1.2);
   legend.setAttribute('fill',ink(down?glow:c));
  }
 };
}

function deviceSize34(layout){
 if(layout==='ps'||layout==='xbox')return [900,540];
 if(layout==='strip')return [1536,82];
 if(layout==='grid')return [1152,158];
 return [980,468];
}
function deviceParts34(layout,count=16){
 const move=(x,y,w,h=w)=>({x,y,w,h}),pad=layout==='ps'||layout==='xbox',ps=layout==='ps',a=[];
 if(layout==='grid'||layout==='strip'){
  const n=layout==='strip'?count:Math.ceil(count/2),w=deviceSize34(layout)[0]/n;
  for(let i=0;i<count;i++)a.push(move(Math.round(w*(i%n+.5)),(i<n?41:117),Math.floor(w)-7,66));
 }else if(pad){
  const x=ps?173:322,y=ps?220:334;
  a.push(move(x,y-51,45,50),move(x,y+51,45,50),move(x-51,y,50,45),move(x+51,y,50,45));
  const u=ps?725:712,v=ps?216:213;
  a.push(move(u,v+67,64),move(u+67,v,64),move(u-67,v,64),move(u,v-67,64));
  a.push(move(187,74,126,38),move(713,74,126,38),move(187,29,108,38),move(713,29,108,38));
  a.push(move(ps?268:365,ps?148:221,ps?42:58,44),move(ps?632:535,ps?148:221,ps?42:58,44));
  a.push(move(ps?304:176,ps?334:200,72),move(596,334,72),move(450,ps?308:138,60),move(450,ps?168:257,66,40));
  a.push(move(110,350,70,44),move(790,350,70,44),move(92,417,70,44),move(808,417,70,44));
  for(let i=0;i<10;i++)a.push(move(302+(i%5)*74,437+Math.floor(i/5)*60,66,42));
 }else{
  if(layout==='leverless')a.push(move(312,311,101),move(228,169,79),move(144,205,79),move(317,159,79));
  else if(layout==='mix')a.push(move(212,153,72),move(212,233,72),move(132,233,72),move(292,233,72));
  else a.push(move(208,93,50,38),move(208,341,50,38),move(84,217,38,50),move(332,217,38,50));
  const xs=[472,584,696,808],ys=[168,133,142,167];
  [6,7,9,11,4,5,8,10].forEach((k,j)=>{const q=j%4;a[k]=move(xs[q]-(j>3?16:0),ys[q]+(j>3?104:0),87)});
  const extra=layout==='leverless'?[[200,328,65],[424,367,68],[546,365,68],[64,222,57],[385,100,51],[891,213,58],[136,362,53],[76,355,50]]:[[391,358,67],[556,347,69],[701,354,66],[853,368,63],[382,120,57],[891,213,58],[136,362,53],[76,355,50]];
  for(const [x,y,r] of extra)a.push(move(x,y,r));
  for(let i=0;i<10;i++)a.push(move(886-i*69,49,56,30));
  a.push(move(62,112,50),move(135,109,52));
 }
 return a.slice(0,count);
}
let pt34DeviceSerial=0;
function drawDevice34(view,s){
 const k=s.layout,ps=k==='ps',pad=ps||k==='xbox',rows=k==='grid'||k==='strip';
 const [W,H]=deviceSize34(k),ns='http://www.w3.org/2000/svg',uid='pt34d'+(++pt34DeviceSerial)+'_';
 const add=(p,t,attrs={},str)=>{
  const n=document.createElementNS(ns,t);
  for(const [a,b] of Object.entries(attrs))if(a==='class')n.classList.add(b);else n.setAttribute(a,b);
  if(str!=null)n.textContent=str;
  if(p)p.append(n);return n;
 };
 const svg=add(null,'svg',{class:'pt33-device',viewBox:'0 0 '+W+' '+H,role:'img','aria-label':({ps:'PSコントローラー',xbox:'Xbox コントローラー',leverless:'レバーレス',stick:'アーケードコントローラー',mix:'MIXBOX',grid:'2段グリッド',strip:'横一列'})[k],'data-layout':k});
 const defs=add(svg,'defs'),ref=name=>'url(#'+uid+name+')';
 const g=(p,x=0,y=0)=>add(p,'g',{transform:'translate('+x+' '+y+')'});
 const rect=(p,x,y,width,height,rx,fill,stroke='none',sw=1)=>add(p,'rect',{x,y,width,height,rx,fill,stroke,'stroke-width':sw});
 const dot=(p,cx,cy,r,fill,stroke='none',sw=1)=>add(p,'circle',{cx,cy,r,fill,stroke,'stroke-width':sw});
 const path=(p,d,fill='none',stroke='none',sw=1)=>add(p,'path',{d,fill,stroke,'stroke-width':sw,'stroke-linecap':'round','stroke-linejoin':'round'});
 const text=(p,x,y,str,size=17,color='#e9ebef',wt=700)=>add(p,'text',{x,y:y+size*.33,'text-anchor':'middle','font-family':'"Corporate Logo Rounded ver3 Bold","Corporate Logo Rounded ver3","Corporate Logo Rounded","コーポレート・ロゴ（ラウンド）ver3","Yu Gothic UI","Meiryo","Noto Sans CJK JP",sans-serif','font-size':size,'font-weight':wt,fill:color},str);
 const mix=(hex,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-t)+b*t).toString(16).padStart(2,'0')).join('');
 const ink=hex=>[1,3,5].reduce((v,j,i)=>v+parseInt(hex.slice(j,j+2),16)*[.25,.61,.14][i],0)>148?'#11151b':'#f4f6f9';
 const gradient=(id,cols,rad=false)=>{
  const gr=add(defs,rad?'radialGradient':'linearGradient',rad?{id:uid+id,cx:'.30',cy:'.20',r:'.91'}:{id:uid+id,x2:'.07',y2:1});
  cols.forEach(([offset,c,alpha])=>add(gr,'stop',{offset,'stop-color':c,'stop-opacity':alpha??1}));return ref(id);
 };
 const deck=s.board,base=s.button,shine=s.glow;
 const edge=gradient('edge',[[0,'#f8faff'],[.1,'#838993'],[.43,'#353942'],[.74,'#8d929d'],[1,'#e7eaf0']]);
 const dark=gradient('dark',[[0,'#444851'],[.4,'#20242a'],[.85,'#12141a'],[1,'#0a0d14']]);
 const steel=gradient('steel',[[0,'#161b22'],[.25,'#8b93a4'],[.49,'#dfe9f3'],[.58,'#fbfbfd'],[.7,'#858b9c'],[1,'#090d11']]);
 const reflection=gradient('air',[[0,'#ffffff',.27],[.22,'#ffffff',.01],[.76,'#10121b',.07],[1,'#080b0d',.35]]);
 const board=s.finish==='matte'?deck:gradient('shell',[[0,mix(deck,255,.21)],[.3,deck],[.77,mix(deck,0,.11)],[1,mix(deck,0,.36)]]);
 const carbon=add(defs,'pattern',{width:12,height:12,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)',id:uid+'carbon'});
 rect(carbon,0,0,6,6,0,'#ffffff').setAttribute('opacity',.061);
 rect(carbon,6,6,6,6,0,'#000000').setAttribute('opacity',.16);
 const metal=add(defs,'pattern',{width:35,height:6,patternUnits:'userSpaceOnUse',id:uid+'brush'});
 path(metal,'M0 0.5 H35 M0 4 H35','none','#fff',.54).setAttribute('opacity',.09);
 const lightInk=ink(shine),muted=ink(deck);
 function skin(id,x,y,w,h,shape){
  const clip=add(defs,'clipPath',{id:uid+id});shape(clip,'#fff');
  const mask=add(svg,'g',{'clip-path':ref(id)});
  rect(mask,x,y,w,h,0,board);
  if(s.finish!=='matte')rect(mask,x,y,w,h,0,ref(s.finish==='carbon'?'carbon':'brush'));
  if(s.art){
   add(mask,'image',{href:s.art,...artFrame35(s,id,x,y,w,h),opacity:(s.artAlpha??100)/100,'pointer-events':'none'});
  }
  if(s.finish!=='matte')rect(mask,x,y,w,h,0,reflection);
 }
 const stickMotions=[];let stickDX,stickDY;
 if(pad){
  const shell=ps?'M175 92 Q450 76 725 92 C808 93 831 177 868 321 Q916 505 855 522 C804 537 743 395 653 382 Q607 381 545 380 L355 380 Q293 381 247 382 C157 395 96 537 45 522 Q-16 505 32 321 C69 177 92 93 175 92Z':'M176 93 Q450 77 724 93 C812 93 830 162 854 255 C911 470 876 528 821 518 Q787 511 715 428 C697 407 667 399 626 400 H274 C233 399 203 407 185 428 Q113 511 79 518 C24 528 -11 470 46 255 C70 162 88 93 176 93Z';
  path(g(svg,0,5),shell,'#08090d','#0c0f15',6);
  path(svg,shell,board,'#11141b',4);
  skin('shellCut',0,76,900,455,(p,f)=>path(p,shell,f));
  path(svg,'M70 203 Q109 97 181 96 Q450 81 719 96 Q791 97 830 203','none','#fff',3).setAttribute('opacity',.28);
  if(ps){
   path(svg,'M122 444 Q185 307 228 288 Q261 272 284 93 L616 93 Q639 272 672 288 Q715 307 778 444 Q702 365 638 390 Q602 405 559 386 H341 Q298 405 262 390 Q198 365 122 444Z',dark,'#11131c',2);
   path(svg,'M279 101 L308 216 Q318 242 349 242 H551 Q582 242 592 216 L621 101','#5590f7','#222e4b',2);
   const touch='M290 97 Q450 86 610 97 L584 208 Q578 231 552 232 H348 Q322 231 316 208Z';
   path(svg,touch,'#222','#121922',7);
   skin('padCut',290,90,320,145,(p,f)=>path(p,touch,f));
   path(svg,touch,'none',edge,2);
   for(let j=0;j<3;j++)for(let n=j-5;n<=5-j;n++)dot(svg,450+n*10,251+j*8,2.3,'#080a0e');
   rect(svg,430,353,40,7,4,'#888d98');rect(svg,437,364,26,2,1,'#6c9eed');
  }else{
   path(svg,'M332 90 Q450 66 568 90 Q532 185 450 185 Q368 185 332 90',dark,'#090b11',2);
   path(svg,'M357 96 Q450 88 543 96','none','#f2f5fa',1.8).setAttribute('opacity',.27);
   path(svg,'M57 245 Q82 304 154 329 Q194 345 201 395 L107 490 Q11 567 57 245 M843 245 Q818 304 746 329 Q706 345 699 395 L793 490 Q889 567 843 245','#02050c').setAttribute('opacity',.18);
  }
  if(s.parts.length<17)text(svg,450,ps?309:137,'PT',26,'#eceff5',800);
  if(s.parts.length>22)rect(svg,255,405,390,s.parts.length>27?124:65,19,dark,'#646b78',2);
  for(const [x,y,left]of [[ps?304:176,ps?334:200,true],[596,334,false]]){
   dot(svg,x,y,61,'#22252c','#676b77',2);dot(svg,x,y,54,'#080a0f','#13171d',3);
   const u=g(svg);if(left)stickMotions.push([u,10]);
   dot(u,x,y,42,dark,'#050609',3);dot(u,x,y,34,'#15181e','#70757e',1.6);dot(u,x,y,30,dark,'#06080b');
  }
  const x=ps?173:322,y=ps?220:334;
  if(ps)dot(svg,x,y,82,mix(deck,0,.18),mix(deck,255,.4),2);
  else {dot(svg,x,y,86,dark,'#101216',4);dot(svg,x,y,80,'#0f1219',edge,2)}
 }else if(!rows){
  rect(svg,9,21,962,437,30,'#080b11','#040407',4);
  rect(svg,8,11,964,433,27,dark,edge,2);
  rect(svg,11,6,958,422,24,edge,'#25282e',2);
  rect(svg,18,12,944,409,18,'#101115','#131720',3);
  skin('deck',19,13,942,407,(p,f)=>rect(p,19,13,942,407,17,f));
  for(const x of [40,940])for(const y of [34,401]){
   dot(svg,x,y,8,'#111319','#a8aeb6',1.1);dot(svg,x,y,6,edge);
   path(svg,'M'+(x-3.4)+' '+(y+3.4)+'l6.8 -6.8','none','#2a303a',2);
  }
  text(svg,128,49,'PROJECT T',18,muted,850).setAttribute('opacity',.82);
  if(k==='stick'){
   dot(svg,208,217,92,'#11131a',edge,2);dot(svg,208,217,85,dark,'#020307',3);
   dot(svg,208,217,70,'#161921','#363b44',2);dot(svg,208,217,54,dark,'#090a0e',2);
   dot(svg,208,217,36,'#090b10','#555d65',2);
   const lever=g(svg);stickMotions.push([lever,25]);
   rect(lever,193,157,30,74,13,steel,'#050608',2);
   const ball=g(lever,208,181);
   dot(ball,4,9,61,'#05060b').setAttribute('opacity',.55);
   if(s.wood){
    const wood=s.ball;
    dot(ball,0,0,61,wood,mix(wood,0,.7),3);
    dot(add(defs,'clipPath',{id:uid+'wood'}),0,0,60,'#fff');
    const grain=add(ball,'g',{'clip-path':ref('wood')});
    const veins=add(grain,'g',{transform:'rotate(-16)'});
    const layers=[mix(wood,255,.11),mix(wood,0,.27),mix(wood,255,.28),mix(wood,0,.5),mix(wood,255,.07),mix(wood,255,.36),mix(wood,0,.32),wood];
    for(let j=0;j<33;j++){
     const y=-71*Math.cos(j*Math.PI/32),dy=(i)=>-71*Math.cos(i*Math.PI/32)-y;
     const span=dy(j+1),bend=16+y*.08;
     const d='M-72 '+y+'Q-16 '+(y+bend*1.74)+' 72 '+y;
     path(veins,d+'v'+span+'Q-16 '+(y+span+bend*1.74)+' -72 '+(y+span)+'Z',layers[j%8],layers[j%8],.85);
     path(veins,d,'none',mix(wood,0,.58),j%3===0?1.1:.57);
     path(veins,'M-72 '+(y+span*.4)+' Q-16 '+(y+span*.55+bend*1.74)+' 72 '+(y+span*.36),'none',mix(wood,255,.62),.52);
    }
    dot(ball,0,0,61,gradient('varnish',[[0,'#fff6cf',.59],[.36,'#fff2d7',.01],[.69,'#2c1307',.2],[.9,'#2a1107',.78],[1,'#472511',.5]],true),mix(wood,0,.6),1.8);
   }else dot(ball,0,0,61,gradient('sphere',[[0,mix(s.ball,255,.79)],[.15,mix(s.ball,255,.41)],[.38,s.ball],[.79,mix(s.ball,0,.56)],[.97,mix(s.ball,0,.81)],[1,s.ball]],true),mix(s.ball,0,.67),2);
   add(ball,'ellipse',{cx:-22,cy:-36,rx:17,ry:8,fill:'#fff',opacity:'.53',transform:'rotate(-23 -22 -36)'});
   path(ball,'M26 49 Q51 36 54 9','none','#fff',2).setAttribute('opacity',.31);
  }
 }
 if(rows&&s.art){
  const clip=add(defs,'clipPath',{id:uid+'rows36'});rect(clip,0,0,W,H,0,'#fff');
  const background=add(svg,'g',{'clip-path':ref('rows36')});
  add(background,'image',{href:s.art,...artFrame35(s,'rows',0,0,W,H),opacity:s.artAlpha/100,'pointer-events':'none'});
 }
 const parts=[],gradients=new Map();
 const cap=color=>{
  if(s.finish==='matte')return color;
  if(!gradients.has(color))gradients.set(color,gradient('btn'+gradients.size,[
   [0,mix(color,255,.26)],[.24,mix(color,255,.07)],[.73,color],[1,mix(color,0,.38)]
  ]));return gradients.get(color);
 };
 const glyphs={'×':'M-11 -11L11 11M11 -11L-11 11','○':'M-14 0a14 14 0 1 0 28 0a14 14 0 1 0 -28 0','□':'M-12 -12H12V12H-12Z','△':'M0 -15L15 11H-15Z'};
 const legends={'×':'#8bc9ff','○':'#ff8c87','□':'#ffadd5','△':'#79eaca',A:'#91e850',B:'#ff6357',X:'#6dbbff',Y:'#f8dd47'};
 s.parts.forEach(({x,y,w,h,label,color,hidden},i)=>{
  if(hidden)return;
  const part=g(svg,x,y),m=Math.min(w,h),r=m/2,t=String(label??''),dir=i<4&&['↑','↓','←','→'].includes(t);
  const c=color||base,fg=ink(c),outline=ink(c)==='#11151b'?mix(c,0,.4):mix(c,255,.48);
  part.setAttribute('data-key33',String(i));part.setAttribute('aria-label',t);
  part.classList.add('pt34-part');
  if(pad&&i===14)stickMotions.push([part,10,x,y]);
  const colors=[];
  function active(node,attr,on){
   colors.push([node,attr,on,node.getAttribute(attr)]);
  }
  let face;
  if(k==='stick'&&i<4){
   const rot=add(part,'g',{transform:'rotate('+[0,180,270,90][i]+') scale('+((i<2?w:h)/50)+' '+((i<2?h:w)/38)+')'});
   const hit=rect(rot,-24,-19,48,38,1,'none');hit.setAttribute('pointer-events','all');
   face=path(rot,'M-19 12L0 -13L19 12Z',color||mix(c,255,.3),'#10141c',1.75);
   if(!dir)active(text(part,0,3,t,12,ink(color||mix(c,255,.3))),'fill',lightInk);
  }else if(pad&&i<4){
   const rot=add(part,'g',{transform:'rotate('+[0,180,270,90][i]+') scale('+((i<2?w:h)/45)+' '+((i<2?h:w)/50)+')'});
   const shape=ps?'M-16 -24Q-22 -24 -22 -18 V6 L0 26 L22 6 V-18Q22 -24 16 -24Z':'M-23 -22H23V25L0 40L-23 25Z';
   path(rot,shape,'#10131a','#0b0d10',4.6);
   face=path(rot,shape,cap(c),outline,1.5);
   path(rot,'M-13 -21H13','none','#fff',1.7).setAttribute('opacity',.23);
  }else if((k==='mix'&&i<4)||rows||(pad&&i>=8&&i!==14&&i!==15&&i!==16)||w!==h){
   const rad=rows?6:pad&&i>=8?Math.min(16,r-1):8;
   rect(part,-w/2-1,-h/2-1,w+2,h+4,rad+1,'#0c1018','#565965',1.5);
   face=rect(part,-w/2+1,-h/2+1,w-2,h-3,rad,cap(c),outline,1.4);
   path(part,'M'+(-w*.3)+' '+(3-h/2)+'h'+(w*.6),'none','#ffffff',1.4).setAttribute('opacity',.25);
  }else{
   dot(part,0,1,r+4,edge,'#0d1017',1.2);dot(part,0,1,r+2,'#070a0d');
   face=dot(part,0,0,r,cap(c),outline,1.5);
   if(s.finish!=='matte')path(part,'M'+(-r*.63)+' '+(-r*.65)+' Q0 '+(-r*1.1)+' '+(r*.63)+' '+(-r*.65),'none','#ffffff',1.7).setAttribute('opacity',.31);
  }
  face.classList.add('face34');
  active(face,'fill',shine);active(face,'stroke',mix(shine,255,.64));active(face,'stroke-width','3.2');
  if(k!=='stick'||i>=4){
   const sym=pad&&i>=4&&i<=7;
   const accent=sym&&Object.hasOwn(legends,t)&&fg==='#f4f6f9'&&s.platform!=='nintendo'?legends[t]:fg;
   if(dir){
    const arrow=add(part,'g',{transform:'rotate('+[0,180,270,90][i]+') scale('+(m/65)+')'});
    if(pad)active(path(arrow,'M-14 3L0 -14L14 3Z',accent),'fill',lightInk);
    else active(path(arrow,'M-13 0L0 -14L13 0M0 -13V15','none',accent,4.2),'stroke',lightInk);
   }else if(ps&&i===12&&t==='Create'){
    const icon=path(part,'M-8 -1L-12 -6 M0 -4V-10 M8 -1L12 -6 M-10 6Q0 4 10 6','none',fg,3.5);icon.setAttribute('transform','scale('+(m/42)+')');active(icon,'stroke',lightInk);
   }else if(ps&&i===13&&t==='Options'){
    const icon=path(part,'M-10 -6H10M-10 0H10M-10 6H10','none',fg,3.15);icon.setAttribute('transform','scale('+(m/42)+')');active(icon,'stroke',lightInk);
   }else if(Object.hasOwn(glyphs,t)){
    const icon=path(part,glyphs[t],'none',accent,3.8);icon.setAttribute('transform','scale('+(m/65)+')');active(icon,'stroke',lightInk);
   }else {
    const units=Array.from(t).reduce((v,a)=>v+(a.charCodeAt(0)>255?1:.68),0);
    const fontSize=Math.min(sym?34:i<12?25:19,m*.49,w*.81/Math.max(1,units));
    active(text(part,0,-1,t,fontSize,accent,sym?900:700),'fill',lightInk);
   }
  }
  parts.push({part,colors,i,last:false});
 });
 view.replaceChildren(svg);
 return function light(values){
  for(const entry of parts){
   const on=!!values[entry.i];if(entry.last===on)continue;
   entry.last=on;entry.part.classList.toggle('pressed',on);
   for(const [node,attr,active,normal] of entry.colors)node.setAttribute(attr,on?active:normal);
  }
  const dx=Number(!!values[3])-Number(!!values[2]),dy=Number(!!values[1])-Number(!!values[0]);
  if(dx===stickDX&&dy===stickDY)return;
  stickDX=dx;stickDY=dy;
  for(const [node,z,x=0,y=0] of stickMotions)node.setAttribute('transform','translate('+(x+dx*z)+' '+(y+dy*z)+')');
 };
}

const devices34={ps:'PSコントローラー',xbox:'Xboxコントローラー',leverless:'レバーレス',stick:'アーケードコントローラー',mix:'MIXBOX',keys:'キーボード',grid:'2段グリッド',strip:'横一列'};
const platforms34={ps:'PlayStation',nintendo:'任天堂',xbox:'Xbox'};
const legacyKeys34=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyZ','KeyX','KeyC','KeyV','KeyA','KeyS','KeyD','KeyF','KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU','KeyI','KeyO','KeyP','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0'];
const padMap34=[12,13,14,15,0,1,2,3,4,5,6,7,8,9,10,11,...Array.from({length:16},(_,i)=>16+i)];
const letters34={
 ps:['×','○','□','△','L1','R1','L2','R2','Create','Options','L3','R3','PS','Touch','P1','P2','P3','P4'],
 xbox:['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS','Xbox','Share','P1','P2','P3','P4'],
 nintendo:['B','A','Y','X','L','R','ZL','ZR','−','＋','LS','RS','Home','Capture','GL','GR','P3','P4']
};
const name34=(platform,i)=>i<4?['↑','↓','←','→'][i]:(letters34[platform][i-4]||'P'+(i-17));
const limit34=(n,a,b)=>Math.max(a,Math.min(b,n));
const size34=s=>s.layout==='keys'?keyboardSize34(s.keyLayout):deviceSize34(s.layout);
function constrain34(part,dims){
 const [W,H]=dims, w=limit34(Math.round(part.w),12,W),h=limit34(Math.round(part.h),12,H);
 return {...part,w,h,x:limit34(Math.round(part.x),Math.ceil(w/2),Math.floor(W-w/2)),y:limit34(Math.round(part.y),Math.ceil(h/2),Math.floor(H-h/2))};
}
const pieces34=(l,n,p,k)=>l==='keys'?keyboardParts34(k).map(x=>({...x})) :deviceParts34(l,n).map((r,i)=>({
 x:r.x,y:r.y,w:r.w,h:r.h,label:name34(p,i),key:legacyKeys34[i]||'',pad:padMap34[i],color:'',hidden:false}));
function fresh34(layout='ps',mode='keyboard',count,keyLayout='jis'){
 const platform=layout==='ps'?'ps':'xbox';
 const board=layout==='ps'?'#dfe3ec':layout==='xbox'?'#363a42':'#393d45';
 const n=count??(['ps','xbox'].includes(layout)?20:['strip','grid'].includes(layout)?12:16);
 return {v:3,layout,mode,platform,deviceIndex:-1,axes:true,keyLayout,board,button:'#343842',glow:'#ffbc32',ball:'#cf3027',finish:'metal',wood:false,
 art:'',artFit:'cover',artAltZoom:90,artX:0,artY:0,artZoom:100,artAlpha:100,photo:false,parts:pieces34(layout,n,platform,keyLayout)};
}
function platform34(s,p){
 // Keep user labels and hardware assignments when changing the legend family.
 return {...s,platform:p,parts:s.parts.map((r,i)=>s.layout==='keys'||r.label!==name34(s.platform,i)?r:{...r,label:name34(p,i)})};
}
function validateArt34(s){
 if(s==='')return '';
 if(typeof s!=='string'||s.length>580000||!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(s))throw Error('画像形式が不正です');
 const [prefix,body]=s.split(','),bytes=atob(body.slice(0,32));
 if((prefix.includes('png')&&!bytes.startsWith('\x89PNG\r\n\x1a\n'))||(prefix.includes('jpeg')&&!bytes.startsWith('\xff\xd8\xff'))||(prefix.includes('webp')&&!(bytes.startsWith('RIFF')&&bytes.slice(8,12)==='WEBP')))throw Error('画像と形式が一致しません');
 return s;
}
function inputValid(o){
 const require34=(cond,msg='設定値を確認してください')=>{if(!cond)throw Error(msg)};
 const opt=(x,d)=>{require34(typeof x==='string'&&Object.hasOwn(d,x));return x};
 const rgb=x=>{require34(typeof x==='string'&&/^#[0-9a-fA-F]{6}$/.test(x));return x};
 const bool=x=>{require34(typeof x==='boolean');return x};
 const number=(x,l,h)=>{require34(Number.isFinite(x)&&x>=l&&x<=h);return x};
 const integer=(x,l,h)=>{require34(Number.isInteger(x));return number(x,l,h)};
 const kc=x=>{require34(typeof x==='string'&&(x===''||/^[A-Za-z][A-Za-z0-9]{0,39}$/.test(x))&&x!=='Unidentified','使用できないキーです');return x};
 require34(o&&typeof o==='object'&&!Array.isArray(o)&&['keyboard','gamepad'].includes(o.mode));
 const layout=opt(o.layout===undefined?'grid':o.layout,devices34);
 if(o.v===undefined&&!o.parts){
  const r=fresh34(layout,o.mode,12);
  if(o.axes===false)r.axes=false;
  for(const k of ['keys','pad'])if(o[k]!==undefined){
   const a=o[k];require34(Array.isArray(a)&&a.length===12&&new Set(a).size===12);
   a.forEach(v=>k==='keys'?kc(v):integer(v,0,31));
  }
  if(layout==='keys'){
   const keys=o.keys||legacyKeys34.slice(0,12);
   for(const p of r.parts){const i=keys.indexOf(p.key);p.pad=i<0?-1:(o.pad||padMap34)[i]}
  }else r.parts.forEach((p,i)=>{if(o.pad)p.pad=o.pad[i];if(o.keys)p.key=o.keys[i]});
  return r;
 }
 require34(o.v===3&&['metal','matte','carbon'].includes(o.finish)&&Array.isArray(o.parts));
 // The old crop moved a pre-clipped image. Reopen skins with the full source.
 const legacyFit=o.artFit===undefined;
 const requested=legacyFit?(o.photo?'crop':'cover'):opt(o.artFit,{fit:true,crop:true,cover:true});
 const artFit=requested==='fit'?'fit':o.photo?'crop':'cover';
 const zoomFit=artFit==='fit';
 const artZoom=integer(o.artZoom,zoomFit?10:100,zoomFit?100:300);
 const artAltZoom=integer(o.artAltZoom??(zoomFit?100:90),zoomFit?100:10,zoomFit?300:100);
 const s={v:3,layout,mode:o.mode,keyLayout:opt(o.keyLayout,keyLayouts34),platform:opt(o.platform,platforms34),deviceIndex:integer(o.deviceIndex,-1,15),axes:bool(o.axes),
  board:rgb(o.board),button:rgb(o.button),glow:rgb(o.glow),ball:rgb(o.ball),finish:o.finish,wood:bool(o.wood),art:validateArt34(o.art),
  artX:integer(o.artX,-100,100),artY:integer(o.artY,-100,100),artFit,artZoom,artAltZoom,artAlpha:integer(o.artAlpha,0,100),photo:bool(o.photo)&&!!o.art};
 if(s.art)artRatio35(s.art);
 const [W,H]=size34(s);
 integer(o.parts.length,layout==='keys'?1:12,layout==='keys'?180:32);
 s.parts=o.parts.map(p=>{
  require34(p&&typeof p.label==='string'&&p.label.length<=24&&!/[<>\u0000-\u001f\u007f]/.test(p.label));
  return {x:number(p.x,0,W),y:number(p.y,0,H),w:number(p.w,4,W),h:number(p.h,4,H),label:p.label,hidden:bool(p.hidden),color:p.color===''?'':rgb(p.color),...(layout==='keys'?{homeKey:kc(p.homeKey??p.key),homePad:integer(p.homePad??p.pad,-1,127)}:{}),key:kc(p.key),pad:integer(p.pad,-1,127)}
 });
 require34(s.parts.some(p=>!p.hidden),'少なくとも1個のボタンを表示してください');
 return s;
}
function safeJSON34(o){return JSON.stringify(o).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')}
function drawPhoto34(view,s){
 const [w,h]=size34(s);
 const add=(p,tag,props)=>{const a=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(props))a.setAttribute(k,String(v));if(p)p.append(a);return a};
 const svg=add(null,'svg',{viewBox:'0 0 '+w+' '+h,'data-layout':s.layout,'aria-label':devices34[s.layout],role:'img',overflow:'hidden'});svg.classList.add('pt33-device');
 add(svg,'image',{...artFrame35(s,'photo',0,0,w,h),href:s.art,opacity:s.artAlpha/100});
 const group=s.parts.map((p,i)=>{
  if(p.hidden)return;
  const g=add(svg,'g',{'data-key33':i,'aria-label':p.label,'pointer-events':'all'});
  const k=add(g,'rect',{x:p.x-p.w/2,y:p.y-p.h/2,width:p.w,height:p.h,rx:s.layout==='keys'?6:Math.min(p.w,p.h)/2,fill:p.color||s.glow,stroke:'#fff','stroke-width':2,opacity:0});k.classList.add('pt34-hit');
  return {k,g,down:false};
 });
 view.replaceChildren(svg);
 return a=>group.forEach((v,i)=>{
  if(!v||v.down===!!a[i])return;
  v.down=!!a[i];v.g.classList.toggle('pressed',v.down);
  v.k.setAttribute('opacity',v.down?'0.89':'0');
 });
}

// USB vendor identifiers help describe an attached device, never override a user's mapping.
function detectPad34(id){
 const s=String(id||'').toLowerCase();
 const vendor=(v)=>new RegExp('(?:vendor(?:id)?[ :=]+(?:0x)?|vid[_:= ]+|^|[^a-z0-9])'+v+'(?:$|[^a-z0-9])').test(s);
 if(vendor('054c')||/dual[ -]?(?:shock|sense)|playstation|sony interactive|sony computer entertainment|\bps[345]\b/.test(s))return 'ps';
 if(vendor('057e')||/nintendo|joy[- ]?con|switch (?:2 )?pro|^pro controller\b/.test(s))return 'nintendo';
 if(vendor('045e')||/x[- ]?box|xinput standard gamepad/.test(s))return 'xbox';
 return '';
}
function padDown34(b){
 return b===true||b?.pressed===true||Number(typeof b==='number'?b:b?.value)>.5;
}
function gamepadState(p,cfg={}){
 const b=p?.connected===false?[]:p?.buttons||[],axes=p?.connected===false?[]:p?.axes||[];
 const direction=cfg.axes!==false?[axes[1]<-.5,axes[1]>.5,axes[0]<-.5,axes[0]>.5]:[];
 const parts=cfg.parts||(cfg.pad||[12,13,14,15,0,1,2,3,4,5,6,7]).map(pad=>({pad}));
 return parts.map((part,i)=>{
  if(part.hidden)return false;
  if(part.pad>=0&&padDown34(b[part.pad]))return true;
  const d=cfg.layout==='keys'?['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(part.key):i;
  return direction[d]===true;
 });
}
function inputMonitor(view,status,cfg,auto=false,readout=null){
 let active=!!auto,editing=false,disposed=false,focused=true,learned=null,state=cfg;
 let last=null,demo=null,timer=null,light,deviceLabel='',lastId=null;
 let listeners='';
 const held=new Set(),fingers=new Map(),bound=[];
 const blank=()=>Array(state.parts.length).fill(false);
 function clear(){held.clear();fingers.clear();demo=null}
 function draw(){
  light=(state.photo&&state.art?drawPhoto34:state.layout==='keys'?drawKeyboard34:drawDevice34)(view,state);last=null;
 }
 function paint(values,message){
  if(disposed)return;
  if(!document.hidden&&(demo||fingers.size)){
   values=values.slice();
   const hit=i=>{if(Number.isInteger(i)&&state.parts[i]&&!state.parts[i].hidden)values[i]=true};
   for(const i of fingers.values())hit(i);
   if(demo)for(const i of demo)hit(i);
  }
  if(!last||last.length!==values.length||values.some((v,i)=>v!==last[i])){
   light(values);last=values;
   if(readout)readout.textContent=values.map((on,i)=>on?(state.parts[i].label||state.parts[i].key||'B'+(i+1)):'').filter(Boolean).join(' + ')||'—';
  }
  if(status&&status.textContent!==message)status.textContent=message;
 }
 function pad(){
  const list=navigator.getGamepads();
  const index=state.deviceIndex??-1;
  for(let i=0;i<list.length;i++){
   const p=list[i];
   if(p&&p.connected!==false&&(index<0||(p.index??i)===index))return p;
  }
  return null;
 }
 function describe(p){
  if(lastId!==p.id){
   lastId=p.id;
   deviceLabel=({ps:'PlayStation',xbox:'Xbox',nintendo:'Nintendo'})[detectPad34(lastId)]||'ゲームパッド';
  }
  return deviceLabel+' #'+((p.index??0)+1)+'　'+(p.buttons?.length||0)+'ボタン'+(p.mapping!=='standard'?'　配列を要確認':'');
 }
 function learnPad(p){
  const current=learned,prev=current.buttons;
  if(!p){current.buttons=null;return}
  const key=(p.index??0)+'|'+p.id;
  const next=Array.from(p.buttons||[]).slice(0,128).map(padDown34);
  current.buttons=next;
  if(prev&&key===current.device){
   const n=next.findIndex((v,i)=>v&&!prev[i]);
   if(n>=0)return finish(n);
  }
  current.device=key;
 }
 function tick(){
  if(disposed)return;
  if(document.hidden){paint(blank(),'非表示のため停止中');return}
  if(learned?.kind==='keyboard'){paint(blank(),'割り当てるキーを押してください');return}
  if(!active&&!learned){paint(blank(),'入力監視停止');return}
  if(!learned&&state.mode==='keyboard'){
   paint(state.parts.map(p=>!!(focused&&!p.hidden&&p.key&&held.has(p.key))),focused?'キーボード受付中':'画面を選択してください');return;
  }
  let p;
  try{p=pad()}catch{
   if(learned)finish(null);
   paint(blank(),'この環境ではゲームパッドを読み取れません');return;
  }
  const noPad='接続後、ゲームパッドのボタンを押してください';
  if(learned){
   paint(blank(),p?describe(p)+'　割り当てるボタンを押してください':noPad);
   learnPad(p);return;
  }
  paint(p?gamepadState(p,state):blank(),p?'接続中　'+describe(p):noPad);
 }
 function keyboard(e){
  if(!focused||document.hidden||(!active&&!learned)||e.repeat||e.defaultPrevented||e.isComposing||!e.code||e.code==='Unidentified')return;
  const t=e.target;
  if(t?.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(t?.tagName))return;
  const mod=/^(?:Control|Meta|Alt|Shift)(?:Right|Left)$/.test(e.code);
  const chord=!!(e.metaKey||e.ctrlKey||e.altKey);
  if(!mod&&chord&&learned)return;
  const actionable=['BUTTON','A','SUMMARY'].includes(t?.tagName);
  if(learned){
   if(learned.kind==='keyboard'){
    if(!mod)e.preventDefault();
    finish(e.code);
   }
   return;
  }
  if(state.mode!=='keyboard'||(actionable&&['Space','Enter','NumpadEnter'].includes(e.code)))return;
  if(state.parts.some(p=>!p.hidden&&p.key===e.code)){
   // Keep browser/OS shortcuts and keyboard focus navigation available.
   if(!mod&&!chord&&/^(Arrow(Up|Down|Left|Right)|Space|Home|End|PageUp|PageDown|Backspace)$/.test(e.code))e.preventDefault();
   held.add(e.code);tick();
  }
 }
 function keyup(e){if(held.delete(e.code))tick()}
 function release(e){if(fingers.delete(e.pointerId)){sync();tick()}}
 function bind(target,type,fn){target.addEventListener(type,fn);bound.push(()=>target.removeEventListener(type,fn))}
 function unbind(){
  if(timer!==null){clearInterval(timer);timer=null}
  for(const off of bound.splice(0))off();
 }
 function blur(){focused=false;reset()}
 function focus(){focused=true;reset()}
 function hide(){if(document.hidden){clear();if(learned)return finish(null)}sync();tick()}
 function disconnected(e){
  if((state.deviceIndex??-1)>=0&&e.gamepad&&e.gamepad.index!==state.deviceIndex)return;
  if(learned?.kind==='gamepad'){learned.buttons=null;return}
  if(state.mode==='gamepad'&&!learned)paint(blank(),'ゲームパッド切断');
 }
 function sync(){
  const needed=disposed||(!active&&!learned&&!fingers.size&&!demo)?'':
   [active||learned?(learned?.kind||state.mode):'preview',!!fingers.size,!!document.hidden].join('/');
  if(listeners===needed)return;
  listeners=needed;unbind();if(!needed)return;
  bind(window,'blur',blur);bind(window,'focus',focus);bind(document,'visibilitychange',hide);
  if(fingers.size)for(const type of ['pointerup','pointercancel','lostpointercapture'])bind(window,type,release);
  if(active||learned){
   if((learned?.kind||state.mode)==='gamepad'){
    bind(window,'gamepaddisconnected',disconnected);
    if(!document.hidden)timer=setInterval(tick,16);
   }else{
    bind(window,'keydown',keyboard);bind(window,'keyup',keyup);
    bind(document,'focusin',()=>{held.clear();tick()});
   }
  }
 }
 function finish(value){
  if(!learned)return;
  const cb=learned.callback;learned=null;clear();sync();tick();
  cb(value);
 }
 function reset(){if(learned)return finish(null);clear();sync();tick()}
 function stop(){active=false;reset()}
 function start(){if(!disposed){active=true;focused=true;reset()}}
 function learn(kind,callback){
  if(disposed||!['keyboard','gamepad'].includes(kind)||typeof callback!=='function')return;
  if(learned)finish(null);
  clear();focused=true;learned={kind,callback};sync();tick();
 }
 if(readout){
  on(view,'pointerdown',e=>{
   if(editing||disposed||learned||e.button!==0||document.hidden)return;
   for(let t=e.target;t&&t!==view;t=t.parentNode){
    const index=t.getAttribute?.('data-key33');
    if(index!=null&&state.parts[Number(index)]&&!state.parts[Number(index)].hidden){
     e.preventDefault();try{view.setPointerCapture(e.pointerId)}catch{}
     fingers.set(e.pointerId,Number(index));sync();tick();break;
    }
   }
  });
 }
 clean.push(()=>{disposed=true;active=false;learned=null;clear();unbind()});
 draw();sync();tick();
 return {start,stop,active:()=>active,reset,learn,cancelLearn:()=>finish(null),
  edit(flag){editing=!!flag;fingers.clear();sync();tick()},
  tryKeys(indices){demo=indices;sync();tick()},
  change(next){if(disposed)return;if(learned)finish(null);state=next;draw();reset()}
 };
}

// Inspect image dimensions before asking the browser to allocate a pixel buffer.
function photoInfo34(a,restoring=false,maxPixels=32000000,maxSide=8192){
 const d=new DataView(a.buffer,a.byteOffset,a.byteLength),end=a.length;
 const code=(i,n)=>String.fromCharCode(...a.subarray(i,i+n));
 const invalid=()=>{throw Error('画像が壊れているか、形式を判別できません。')};
 const still=()=>{throw Error('アニメーション画像は静止画にしてから選んでください。')};
 let mime,w=0,h=0;
 if(end<24)invalid();
 if(code(0,8)==='\x89PNG\r\n\x1a\n'){
  mime='image/png';
  if(d.getUint32(8)!==13||code(12,4)!=='IHDR')invalid();
  w=d.getUint32(16);h=d.getUint32(20);
  let data=false,done=false;
  for(let i=8;i+12<=end;){
   const tag=code(i+4,4),next=i+12+d.getUint32(i);
   if(next>end||(tag==='IHDR'&&i!==8))invalid();
   if(tag==='acTL'||tag==='fcTL'||tag==='fdAT')still();
   if(tag==='IDAT')data=true;
   if(tag==='IEND'){done=next===end&&next===i+12;break}
   i=next;
  }
  if(!data||!done)invalid();
 }else if(code(0,3)==='\xff\xd8\xff'){
  mime='image/jpeg';
  if(d.getUint16(end-2)!==0xffd9)invalid();
  let scan=false;
  for(let i=2;i<end-2;){
   if(a[i]!==255)invalid();
   while(i<end&&a[i]===255)i++;
   const tag=a[i++];
   if(i+2>end)invalid();
   const len=d.getUint16(i);
   if(len<2||i+len>end-2)invalid();
   if(tag===0xda){scan=true;break}
   if(tag>=0xc0&&tag<=0xcf&&![0xc4,0xc8,0xcc].includes(tag)){
    if(w||h||len<8)invalid();h=d.getUint16(i+3);w=d.getUint16(i+5);
   }
   i+=len;
  }
  if(!scan)invalid();
 }else if(code(0,4)==='RIFF'&&code(8,4)==='WEBP'){
  mime='image/webp';
  if(d.getUint32(4,true)!==end-8)invalid();
  let cw=0,ch=0,i=12;
  while(i+8<=end){
   const tag=code(i,4),n=d.getUint32(i+4,true),p=i+8;
   if(p+n>end)invalid();
   if(tag==='ANIM'||tag==='ANMF')still();
   if(tag==='VP8X'){
    if(n!==10||i!==12)invalid();
    if(a[p]&2)still();
    cw=1+a[p+4]+256*a[p+5]+65536*a[p+6];ch=1+a[p+7]+256*a[p+8]+65536*a[p+9];
   }
   if(tag==='VP8 '){
    if(w||n<10||code(p+3,3)!=='\x9d\x01\x2a')invalid();
    w=d.getUint16(p+6,true)&16383;h=d.getUint16(p+8,true)&16383;
   }
   if(tag==='VP8L'){
    if(w||n<5||a[p]!==47)invalid();const bits=d.getUint32(p+1,true);
    w=1+(bits&16383);h=1+((bits>>>14)&16383);
   }
   i=p+n+(n&1);
  }
  if(i!==end||(cw&&(w!==cw||h!==ch)))invalid();
 }else throw Error('PNG・JPEG・WebP の静止画を選んでください。');
 if(!w||!h)invalid();
 if(w>maxSide||h>maxSide||w*h>maxPixels)throw Error('長辺'+maxSide+'px以内、'+(maxPixels/10000)+'万画素以内の画像を選んでください。');
 if(restoring&&Math.max(w,h)>1920)throw Error('設定内の画像が大きすぎます。画像ファイルから選び直してください。');
 return {mime,w,h};
}
async function decodePhoto34(a,restoring=false){
 const {mime,w,h}=photoInfo34(a,restoring),blob=new Blob([a],{type:mime});
 let image;
 try{
  if(typeof createImageBitmap==='function')image=await createImageBitmap(blob);
  else{
   const u=URL.createObjectURL(blob);
   try{
    image=await new Promise((resolve,reject)=>{
     const el=new Image();el.onload=()=>resolve(el);el.onerror=reject;el.src=u;
    });
   }finally{URL.revokeObjectURL(u)}
  }
  if(!((image.width===w&&image.height===h)||(image.width===h&&image.height===w)))throw Error();
  return image;
 }catch{
  image?.close?.();throw Error('画像を読み込めません。別のPNG・JPEG・WebPを選んでください。');
 }
}
async function upload34(file){
 if(!file||!Number.isInteger(file.size)||file.size<24||typeof file.arrayBuffer!=='function')throw Error('画像ファイルを選んでください。');
 if(file.size>12*1024*1024)throw Error('12MB以下の画像を選んでください。');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(bytes.length!==file.size)throw Error('ファイルを最後まで読み込めませんでした。');
 const image=await decodePhoto34(bytes);
 let canvas;
 try{
  canvas=document.createElement('canvas');
  let scale=Math.min(1,1920/Math.max(image.width,image.height));
  for(let i=0;i<8;i++){
   canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
   const ctx=canvas.getContext('2d');
   if(!ctx)throw Error('この端末では画像を加工できません。');
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   ctx.drawImage(image,0,0,canvas.width,canvas.height);
   // Browsers without WebP encoding default to transparent PNG.
   const out=canvas.toDataURL('image/webp',i===0 ? .93 : i===1 ? .85 : .80);
   if(out.length<=570000&&out.startsWith('data:image/'))return validateArt34(out);
   scale*=Math.min(.86,Math.max(.50,Math.sqrt(550000/out.length)));
  }
  throw Error('画像を保存サイズに変換できませんでした。小さい画像でお試しください。');
 }finally{image.close?.();if(canvas)canvas.width=canvas.height=1}
}
async function checkPhoto34(dataUrl){
 if(dataUrl==='')return '';
 if(typeof dataUrl!=='string'||dataUrl.length>570000)throw Error('設定内の画像データが大きすぎます。');
 const checked=validateArt34(dataUrl);
 let bytes;
 try{bytes=Uint8Array.from(atob(checked.split(',')[1]),s=>s.charCodeAt(0))}
 catch{throw Error('設定内の画像データが壊れています。')}
 const image=await decodePhoto34(bytes,true);
 image.close?.();
 return checked;
}

function inputTool(root,packet){
 const tag='input34-',cache=new Map(),stamp=new Map(),undo=[],redo=[];
 let disposed=false,editing=false,tab='配置・入力',index=4,drag=null,touchHold=null,playing=null,learning=false,request=0,busy=false;
 const local=k=>'pt-tools17-inspect26:'+tag+k;
 function saved(l){
  if(cache.has(l))return cache.get(l);
  let next=null;
  try{const str=localStorage.getItem(local(l));stamp.set(l,str);if(str){const v=inputValid(pt55JSON(str));if(v.layout===l)next=v}}
  catch{stamp.set(l,'!blocked')}
  return next;
 }
 function init(){
  try{if(packet)return restore(packet,'6',inputValid)}catch{}
  const l=get(tag+'last','');
  if(typeof l==='string'&&Object.hasOwn(devices34,l))return saved(l)||fresh34(l);
  try{const x=get(key('6'),null);if(x)return inputValid(x)}catch{}
  return fresh34();
 }
 let s=init();index=Math.min(index,s.parts.length-1);
 if(!stamp.has(s.layout))saved(s.layout);
 const tagEl=(t,c,...kids)=>el(t,{class:c},...kids),box=(c,...kids)=>tagEl('div',c,...kids);
 const txt=(str,cls='')=>el('small',{class:cls,text:str});
 function mark(n,title){n.setAttribute('aria-label',title);return n}
 const field=(name,node)=>label(name,mark(node,name));
 const button=(name,fn,cls='')=>btn(name,fn,cls);
 const option=(a,v,fn)=>{const o=select(a,String(v));o.onchange=()=>fn(o.value);return o};
 const stage=box('pt33-stage pt34-stage');stage.tabIndex=0;mark(stage,'入力表示。配置編集ではボタンをドラッグできます');
 const message=el('div',{role:'status',class:'pt34-note'}),status=txt('','pt33-msg'),out=el('strong',{class:'pt33-readout'});
 const monitor=inputMonitor(stage,status,s,false,out),panel=overlayPanel('6',()=>s);
 const note=t=>{message.textContent=t};
 const focus=()=>stage.focus?.({preventScroll:true});
 function saveLocal(){
  cache.set(s.layout,s);
  try{
   const k=local(s.layout);
   if(stamp.get(s.layout)!==localStorage.getItem(k)){note('別のタブで更新されたか、保存内容を読み取れません。端末への上書きを止めました。設定を保存してください。');return}
   const str=JSON.stringify(s);localStorage.setItem(k,str);stamp.set(s.layout,str);
   if(!set(tag+'last',s.layout))throw Error();
  }catch{note('この端末には保存できません。下の「設定を保存」でファイルに残せます。')}
 }
 function stopDemo(){
  if(playing!==null)clearInterval(playing);
  playing=null;monitor.tryKeys(null);demo.textContent='点灯テスト';
 }
 const layout=option(Object.entries(devices34),s.layout,l=>{
  const cached=saved(l),d=cached||fresh34(l,s.mode);
  if(!cached&&l!=='ps'&&l!=='xbox')Object.assign(d,platform34(d,s.platform));
  change({...d,mode:s.mode,deviceIndex:s.deviceIndex},'機器ごとに配色・配置・画像を保持します。',Math.min(4,d.parts.length-1));
 });
 const source=option([['keyboard','キーボード'],['gamepad','ゲームパッド']],s.mode,mode=>change({...s,mode}));
 const family=option(Object.entries(platforms34),s.platform,p=>change(platform34(s,p),'ボタンの表記を変更しました。独自の割り当ては維持されます。'));
 const toggle=button('入力監視開始',()=>{
  stopDemo();monitor.cancelLearn();
  if(monitor.active())monitor.stop();
  else{setEdit(false);monitor.start();focus()}
  toggle.textContent=monitor.active()?'入力監視停止':'入力監視開始';
  toggle.setAttribute('aria-pressed',String(monitor.active()));
 },'primary');
 const demo=button('点灯テスト',()=>{
  if(playing!==null){stopDemo();return}
  monitor.cancelLearn();setEdit(false);
  const list=s.parts.map((p,i)=>p.hidden?-1:i).filter(i=>i>=0), frames=[];
  const each=Math.ceil(list.length/24);
  for(let i=0;i<list.length;i+=each)frames.push(list.slice(i,i+each));
  frames.push(list.slice(0,2).concat(list.slice(-2)));
  let k=0;const go=()=>k>=frames.length?stopDemo():monitor.tryKeys(frames[k++]);
  demo.textContent='テスト停止';playing=setInterval(go,206);go();
 });
 const edit=button('配置を編集',()=>{stopDemo();monitor.cancelLearn();setEdit(!editing);if(editing)showTab('配置・入力')});
 const back=button('元に戻す',()=>history(false)),forward=button('やり直す',()=>history(true));
 const count=el('strong',{class:'pt34-counter'});
 const hint=txt('','pt34-hint');
 const legend=box('pt34-keymap');
 const overview=el('details',{class:'pt34-map'},el('summary',{text:'割り当て一覧'}),legend);
 const tName=p=>s.mode==='keyboard'?(p.key?keyName34(p.key):'未設定'):(p.pad<0?'未設定':'Pad '+p.pad);
 function legend34(){
   if(!overview.open)return;
   legend.replaceChildren(...s.parts.map((p,i)=>{
    const b=button('',()=>{stopDemo();setEdit(true);tab='配置・入力';setSelected(i);if(typeof stage.scrollIntoView==='function')stage.scrollIntoView({block:'nearest'})});
    b.append(el('b',{text:(p.label||'無印')+(p.hidden?'（非表示）':'')}),el('span',{text:tName(p)}));
    b.setAttribute('title',p.key+' / '+(p.pad<0?'未設定':'Pad '+p.pad));
    return b
   }))
 }
 overview.ontoggle=legend34;
 const tools=box('pt34-tools'),tabs=box('pt34-tabs'),controls=box('pt34-controls');
 const mediaJob=txt('','pt34-busy');
 function setEdit(onEdit){
  cancelGesture(true);editing=onEdit;monitor.edit(editing);stage.classList.toggle('pt34-edit',editing);
  edit.textContent=editing?'編集を終了':'配置を編集';edit.setAttribute('aria-pressed',String(editing));
  hint.textContent=editing?'マウスはドラッグ、タッチはボタンを長押しして移動。数値でも調整できます。図の外側でスクロールできます。':'図を押して点灯確認。位置の変更は「配置を編集」から。';
  highlight();
 }
 function highlight(){
  const walk=n=>{
   if(!n||typeof n.getAttribute!=='function')return;
   const i=n.getAttribute('data-key33');
   if(i!=null)n.classList.toggle('pt34-chosen',editing&&Number(i)===index);
   else if(n.children)for(const child of n.children)walk(child);
  };walk(stage);
 }
 function current(){return {state:s,index}}
 function history(next){
  const take=next?redo:undo,target=next?undo:redo;
  if(!take.length)return;
  const prev=take.pop();target.push(current());apply(prev.state,prev.index,next?'変更をやり直しました。':'変更を戻しました。');
 }
 function apply(n,i,t){
  request++;busy=false;mediaJob.textContent='';cancelGesture(false);
  pan36=null;stage.classList.remove('pt36-panning');
  if(!stamp.has(n.layout))saved(n.layout);
  stopDemo();monitor.cancelLearn();s=n;index=limit34(i,0,s.parts.length-1);
  monitor.change(s);note(t||'');saveLocal();panel.reset();paint();highlight();
 }
 function change(raw,t='',i=index){
  try{const n=inputValid(raw);undo.push(current());if(undo.length>28)undo.shift();redo.length=0;apply(n,i,t)}
  catch(e){note('反映できません。'+e.message);paint()}
 }
 function patch(p,t){change({...s,...p},t)}
 function replace(n,i,p){const a=n.parts.slice();a[i]={...a[i],...p};return {...n,parts:a}}
 function part(p,t){change(replace(s,index,p),t)}
 // Preserve field focus and the button under the pointer when committing on blur.
 function inlinePart(p){
   cancelGesture(true);
   try{
    const n=inputValid(replace(s,index,p));undo.push(current());if(undo.length>28)undo.shift();redo.length=0;
    request++;busy=false;mediaJob.textContent='';stopDemo();s=n;monitor.change(s);note('');saveLocal();panel.reset();
    back.disabled=false;forward.disabled=true;highlight();legend34();
   }catch(e){note(e.message);renderOptions()}
 }
 function checkBox(title,checked,fn){
  const n=el('input',{type:'checkbox',checked});n.onchange=()=>fn(n.checked);
  return el('label',{class:'pt34-check'},mark(n,title),title)
 }
 function chooseBinding(kind,val){
  const field=kind==='gamepad'?'pad':'key',v=field==='pad'?Number(val):val;
  const old=s.parts[index][field];
  if(old===v){note('設定済みの入力です。');return}
  const j=(v===''||v===-1)?-1:s.parts.findIndex((p,i)=>i!==index&&p[field]===v);
  let next=replace(s,index,{[field]:v});
  if(j>=0)next=replace(next,j,{[field]:old});
  change(next,j<0?'割り当てました。':'「'+s.parts[j].label+'」と入力を入れ替えました。');
 }
 function setSelected(i){monitor.cancelLearn();index=limit34(i,0,s.parts.length-1);highlight();renderOptions()}
 function editColor(label,key,v,specific=false){
  const f=el('input',{type:'color',value:v}),sw=el('span',{class:'pt34-hex',text:v.toUpperCase()});
  function model(){return specific?replace(s,index,{color:f.value}):{...s,[key]:f.value}}
  f.oninput=()=>{sw.textContent=f.value.toUpperCase();transient(model())};
  f.onchange=()=>change(model());
  f.onblur=()=>{if(f.value.toLowerCase()===v.toLowerCase()){monitor.change(s);highlight()}};
  return el('label',{class:'pt34-color'},mark(f,label),box('pt34-tint',label,sw))
 }
 function transient(n){
  if(playing!==null)stopDemo();monitor.change(n);highlight()
 }
 function range(title,key,a,b){
  const r=el('input',{type:'range',min:a,max:b,step:1,value:s[key]}),val=el('span',{text:s[key]+'%'});
  r.oninput=()=>{val.textContent=r.value+'%';transient({...s,[key]:Number(r.value)})};
  r.onchange=()=>patch({[key]:Number(r.value)});
  return el('label',{class:'pt34-range'},title,mark(r,title),val)
 }
 function add(){
  const i=s.parts.length,keyboard=s.layout==='keys',max=keyboard?180:32;
  if(i>=max)return note('配置できる上限です。');
  let parts=s.parts.slice();
  if(keyboard){
   const [w,h]=size34(s),key=keyCodes34.find(k=>!parts.some(p=>p.key===k))||'';
   let pos={x:Math.floor(w/2),y:Math.floor(h/2)};
   free:for(let y=36;y<=h-34;y+=14)for(let x=w-36;x>=34;x-=16)if(parts.every(p=>p.hidden||Math.abs(p.x-x)>=p.w/2+24||Math.abs(p.y-y)>=p.h/2+24)){pos={x,y};break free}
   parts.push({...pos,w:44,h:44,key,pad:-1,label:key?keyName34(key):'NEW',hidden:false,color:''});
  }else{
   const geometry=pieces34(s.layout,i+1,s.platform,s.keyLayout);
   if(['strip','grid'].includes(s.layout))parts=parts.map((p,j)=>({...p,...deviceParts34(s.layout,i+1)[j]}));
   const last=geometry[i];
   for(const k of ['key','pad'])if(parts.some(p=>p[k]===last[k]))last[k]=k==='key'?'':-1;
   parts.push(last);
  }
  setEdit(true);tab='配置・入力';change({...s,parts},'追加した位置をドラッグして、入力を割り当てます。',i);
 }
 function removePart(){
  if(s.layout!=='keys'&&(index<12||index<s.parts.length-1)){part({hidden:!s.parts[index].hidden});return}
  const n=s.parts.filter((_,i)=>i!==index);if(n.length===0)return note('1つ以上残してください。');
  const parts=['strip','grid'].includes(s.layout)?n.map((p,i)=>({...p,...deviceParts34(s.layout,n.length)[i]})):n;
  change({...s,parts},'ボタンを取り除きました。',Math.min(n.length-1,index));
 }
 function toCount(n){
  let a=pieces34(s.layout,n,s.platform,s.keyLayout);
  const g=['strip','grid'].includes(s.layout);
  const parts=a.map((p,i)=>s.parts[i]?(g?{...s.parts[i],...deviceParts34(s.layout,n)[i]}:s.parts[i]):p);
  for(let i=s.parts.length;i<parts.length;i++)for(const k of ['key','pad'])if(parts.slice(0,i).some(p=>p[k]===parts[i][k]))parts[i][k]=k==='key'?'':-1;
  change({...s,parts},'配置を変更しました。「元に戻す」で直前の状態に戻せます。',Math.min(n-1,index));
 }
 function partOptions(){
  const p=s.parts[index],kb=s.layout==='keys',[w,h]=size34(s);
  const chooser=option(s.parts.map((v,i)=>[String(i),(i+1)+'　'+(v.label||'無印')+(v.hidden?'（非表示）':'')]),index,i=>setSelected(+i));
  const title=input(p.label,16);title.onchange=()=>{const v=title.value.trim().slice(0,16);inlinePart({label:v});if(chooser.children[index])chooser.children[index].textContent=(index+1)+'　'+(s.parts[index].label||'無印')+(s.parts[index].hidden?'（非表示）':'')};
  const learn=button(learning?'割り当て中止':'押して割り当て',()=>{
   if(learning){monitor.cancelLearn();return}
   stopDemo();focus();learning=true;learn.textContent='割り当て中止';
   const kind=s.mode;
   monitor.learn(kind,v=>{
    learning=false;learn.textContent='押して割り当て';
    if(v!==null)chooseBinding(kind,v)
   })
  },'primary');
  const keySet=Array.from(new Set([...keyCodes34,...(p.key?[p.key]:[])]));
  const choices=s.mode==='keyboard'?[['','未割り当て'],...keySet.map(k=>[k,keyName34(k)+'　'+k])]:
    [['-1','未割り当て'],...Array.from({length:128},(_,i)=>{const j=padMap34.indexOf(i);return [String(i),'Pad '+i+(j<0?'':'　'+name34(s.platform,j))]})];
  const mapping=option(choices,s.mode==='keyboard'?p.key:p.pad,v=>chooseBinding(s.mode,v));
  const boxes={};const dim=(name,k,a,b)=>{
   const f=boxes[k]=num(Math.round(p[k]),a,b);
   f.onchange=()=>{if(!f.value||!Number.isFinite(+f.value)){f.value=Math.round(s.parts[index][k]);return}
    inlinePart(constrain34({...s.parts[index],[k]:limit34(+f.value,a,b)},[w,h]));for(const [name,field] of Object.entries(boxes))field.value=Math.round(s.parts[index][name])};
   return field(name,f);
  };
  const center=button('位置を戻す',()=>{
   const preset=pieces34(s.layout,s.parts.length,s.platform,s.keyLayout);
   const o=kb?preset.find(x=>x.key===(s.parts[index].homeKey??s.parts[index].key)):preset[index];
   if(o)part({x:o.x,y:o.y,w:o.w,h:o.h});else note('追加したキーは位置を直接指定してください。')
  });
  const mini=box('pt34-mini',
    field('選択中',chooser),field('表示名',title));
  const binds=box('pt34-mini',field(s.mode==='keyboard'?'キー':'ボタン番号',mapping),learn);
  const pt=box('pt34-quad',dim('横位置','x',0,w),dim('縦位置','y',0,h),dim('幅','w',12,w),dim('高さ','h',12,h));
  const color=box('pt34-mini',editColor('個別の色','',p.color||s.button,true),button('共通色に戻す',()=>part({color:''})));
  const modes=box('pt34-mini',center,button(p.hidden?'再表示':!kb&&(index<12||index<s.parts.length-1)?'非表示':'取り除く',removePart));
  const reset=button('割り当てを初期化',()=>{
   const orig=pieces34(s.layout,s.parts.length,s.platform,s.keyLayout);
   const taken=new Set(),assigned=new Set();
   const parts=s.parts.map((r,i)=>{
    let key=kb?(r.homeKey??r.key):(orig[i]?.key||''),pad=kb?(r.homePad??r.pad):(orig[i]?.pad??-1);
    if(taken.has(key))key='';if(assigned.has(pad))pad=-1;taken.add(key);assigned.add(pad);return {...r,key,pad}
   });patch({parts},'配色と位置を残して入力を戻しました。')
  });
  return [mini,binds,pt,color,modes,el('details',{},el('summary',{text:'割り当てについて'}),txt('入力元を切り替えると、キーとパッドを別々に設定できます。同じ入力は元の位置と入れ替えます。増設・背面ボタンが機器側で既存ボタンの複製になっていると個別に検出できません。'),reset)];
 }
 function colors(){
  const t=field('仕上げ',option([['metal','ヘアラインメタル'],['matte','マット'],['carbon','カーボン']],s.finish,finish=>patch({finish})));
  const choices=[['黒鉄','#343841','#292d34','#ffc453'],['白磁','#e6e9ee','#f0f2f7','#5786ff'],['緋色','#561522','#b22737','#ffbb60'],['深海','#1c3c53','#183243','#48e7eb']];
  const swatches=box('pt34-swatches',...choices.map(([v,board,buttonColor,glow])=>{
   const b=button(v,()=>patch({board,button:buttonColor,glow}));b.style.setProperty('--plate',board);b.style.setProperty('--light',glow);return b
  }));
  const list=[t,swatches,box('pt34-mini',editColor('天板・本体','board',s.board),editColor('ボタン','button',s.button)),box('pt34-mini',editColor('点灯色','glow',s.glow),button('個別色を解除',()=>patch({parts:s.parts.map(p=>({...p,color:''}))})))];
  if(s.layout==='stick'){
   const mat=option([['solid','単色・光沢'],['wood','ウッド・積層木目']],s.wood?'wood':'solid',v=>patch({wood:v==='wood',ball:v==='wood'?'#ba803e':'#cf3027'}));
   const setBall=(title,v)=>{const b=button(title,()=>patch({wood:true,ball:v}));b.style.setProperty('--plate',v);return b};
   list.push(el('h3',{text:'レバーボール'}),box('pt34-mini',field('素材',mat),editColor(s.wood?'木の色':'ボールの色','ball',s.ball)),
     box('pt34-swatches pt34-wood',setBall('白木','#edc790'),setBall('ケヤキ','#bd6b39'),setBall('ウォルナット','#865030')));
  }
  list.push(txt('1個ずつ色を決める場合は「配置・入力」で対象を選んでください。'));return list
 }
 function filePick(type,accept,cb){
  const f=el('input',{type:'file',accept,class:'pt34-file'});
  mark(f,type);
  f.onchange=()=>{const file=f.files?.[0];f.value='';if(file)cb(file)};
  return f
 }
 async function runJob(msg,run,done){
  const ticket=++request;busy=true;mediaJob.textContent=msg;
  try{const v=await run();if(!disposed&&ticket===request)done(v)}
  catch(e){if(!disposed&&ticket===request)note('読み込めません。'+e.message)}
  finally{if(!disposed&&ticket===request){busy=false;mediaJob.textContent=''}}
 }
 // One transform is shared by the mini-map, the stage and the exported overlay.
 let artView36=null,pan36=null;
 function surface36(state){
  const [w,h]=size34(state);
  if(state.layout==='keys')return [7,6,w-14,h-12];
  if(['xbox','ps'].includes(state.layout))return [0,76,900,455];
  if(['grid','strip'].includes(state.layout))return [0,0,w,h];
  return [19,13,942,407];
 }
 function focus36(state){
  const [x,y,w,h]=surface36(state),img=coverFrame36(state,x,y,w,h);
  return {img,fw:w/img.width,fh:h/img.height,dx:img.width-w,dy:img.height-h,
    left:(x-img.x)/img.width,top:(y-img.y)/img.height};
 }
 function markArea36(state){
  if(!artView36)return;
  const {area,help,sliders}=artView36,m=focus36(state);
  Object.assign(area.style,{width:m.fw*100+'%',height:m.fh*100+'%',left:m.left*100+'%',top:m.top*100+'%'});
  sliders.artX.disabled=m.dx<1e-6;sliders.artY.disabled=m.dy<1e-6;
  for(const k of ['artX','artY','artZoom','artAlpha']){
   const r=sliders[k],z=state[k];
   if(+r.value!==z)r.value=z;
   const label=r.parentNode||r.parent;
   if(label)label.children[label.children.length-1].textContent=(r.disabled?'固定':z+'%');
  }
  help.textContent=(m.dx<1e-6||m.dy<1e-6)?'固定の方向は、サイズを上げると動かせます。':'枠の外も元画像に残ります。';
 }
 function preview36(state){
  const m=focus36(state);
  const images=stage.querySelectorAll('image');
  for(let i=0;i<images.length;i++){
   const frame=i===1&&state.layout==='ps'?coverFrame36(state,290,90,320,145):m.img;
   for(const k of ['x','y','width','height'])images[i].setAttribute(k,frame[k]);
  }
  markArea36(state)
 }
 function resetPan36(){
  if(!pan36)return;
  pan36=null;stage.classList.remove('pt36-panning');
  if(artView36)preview36(s)
 }
 function down36(e,map){
  if(drag||touchHold||pan36||e.button!==0||e.isPrimary===false||busy||!artView36||s.photo||s.artFit!=='cover')return;
  if(!map&&pointerPart(e.target)>=0)return;
  const m=focus36(s),node=map?artView36.map:stage;
  if(m.dx<1e-6&&m.dy<1e-6)return;
  const rect=map?node.getBoundingClientRect():stage.querySelector('svg')?.getBoundingClientRect();
  if(!rect||!(rect.width>0&&rect.height>0))return;
  const [w,h]=size34(s),scale=Math.min(rect.width/w,rect.height/h);
  e.preventDefault();
  const jump=map&&e.target!==artView36.area;
  pan36={base:s,pointer:e.pointerId,map,jump,rect,m,scale,x:e.clientX,y:e.clientY,next:null};
  try{node.setPointerCapture(e.pointerId)}catch{}
  stage.classList.add('pt36-panning');
  if(jump)move36(e)
 }
 function move36(e){
  const d=pan36;
  if(!d||d.pointer!==e.pointerId||!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return;
  if(d.base!==s||!artView36){resetPan36();return}
  const {m,rect:r}=d;
  const calc=(v,delta,axis,len,dist,visual)=>{
   if(dist<1e-6)return v;
   const next=d.jump?(axis/len-.5)*200/(1-visual):
    d.map?v+delta*200/(len*(1-visual)):v-delta*200/(dist*d.scale);
   return limit34(Math.round(next),-100,100)
  };
  const artX=calc(s.artX,e.clientX-d.x,e.clientX-r.left,r.width,m.dx,m.fw);
  const artY=calc(s.artY,e.clientY-d.y,e.clientY-r.top,r.height,m.dy,m.fh);
  d.next={artX,artY};preview36({...s,artX,artY})
 }
 function up36(e){
  if(!pan36||e.pointerId!==pan36.pointer)return;
  if(e.type!=='pointerup'){resetPan36();return}
  move36(e);if(!pan36)return;
  const n=pan36.next;pan36=null;stage.classList.remove('pt36-panning');
  if(n&&(s.artX!==n.artX||s.artY!==n.artY))patch(n)
 }
 on(stage,'pointerdown',e=>down36(e,false));
 on(window,'pointermove',move36);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])on(window,event,up36);
 on(window,'blur',resetPan36);on(document,'visibilitychange',resetPan36);
 function framing36(){
  const r=artRatio35(s.art);
  const img=el('img',{src:s.art,draggable:false,alt:'アップロード画像の全体'});
  const area=box('pt36-window'),map=box('pt36-map',img,area);
  map.style.width=Math.min(290,r*122)+'px';map.style.aspectRatio=String(r);
  map.addEventListener('pointerdown',e=>down36(e,true));
  map.setAttribute('aria-label','天板に表示する範囲。下のスライダーでも変更できます');
  const help=txt(''),sliders={};
  const section=box('pt36-position',map,box('pt36-guide',el('strong',{text:'表示する範囲'}),txt('枠か天板の背景をドラッグ'),help));
  const knobs=[['サイズ','artZoom',100,300],['左右','artX',-100,100],['上下','artY',-100,100],['濃さ','artAlpha',0,100]].map(([name,key,min,max])=>{
    const row=range(name,key,min,max),control=row.querySelector('input');sliders[key]=control;
    if(key!=='artAlpha')control.oninput=()=>preview36({...s,[key]:Number(control.value)});
    return row
  });
  artView36={map,area,sliders,help};markArea36(s);
  return [section,...knobs]
 }
 function mode36(){
  const fit=s.artFit==='fit';
  const toggle=(name,value)=>{
   const b=button(name,()=>{
    if(s.artFit!==value)patch({artFit:value,artZoom:s.artAltZoom,artAltZoom:s.artZoom});
   });
   b.setAttribute('aria-pressed',String(value===s.artFit));return b
  };
  const row=box('pt36-modes',toggle(s.photo?'写真を拡大':'天板全面',s.photo?'crop':'cover'),toggle('画像全体を表示','fit'));
  row.setAttribute('role','group');row.setAttribute('aria-label','画像の収め方');
  if(!fit&&!s.photo)return [row,...framing36()];
  return [row,txt(fit?'縦横比を保ち、余白の範囲で動かせます。':'画面に合わせて写真の位置と大きさを調整します。'),
   range('サイズ','artZoom',fit?10:100,fit?100:300),range('左右','artX',-100,100),range('上下','artY',-100,100),range('濃さ','artAlpha',0,100)]
 }

 function picture(file){
  runJob('画像を調整中…',()=>upload34(file),art=>patch({art,artFit:s.photo?'fit':'cover',artAltZoom:s.photo?100:90,artX:0,artY:0,artZoom:100,artAlpha:100},s.photo?'実機写真を読み込みました。':'天板全面に配置しました。画像の表示範囲を調整できます。'))
 }
 function images(){
  const file=filePick('画像を選択','image/png,image/jpeg,image/webp',picture);
  const info=txt('PNG・JPEG・WebP、12MBまで。端末内で縮小し、設定と表示専用HTMLに含めます。外部には送信しません。');
  if(_z0.current('controller')?.src!==s.art)_z0.chosen.delete('controller');
  const picker=_z0.picker('controller',v=>{
   if(disposed)throw Error('画面を閉じました');
   patch({art:v.src,artFit:s.photo?'fit':'cover',artAltZoom:s.photo?100:90,artX:0,artY:0,artZoom:100,artAlpha:100},'共通背景を天板に配置しました');
  },()=>patch({art:'',photo:false}),{prepare:async blob=>({src:await upload34(blob)})});
  const a=[el('label',{},'本体・天板に使う画像',file),info,picker];
  if(s.art){
   a.push(field('画像の使い方',option([['skin','本体・天板に貼る'],['photo','実機写真に点灯を重ねる']],s.photo?'photo':'skin',v=>{
     if((v==='photo')===s.photo)return;
     const photo=v==='photo',flip=(s.artFit==='fit')!==photo;
     patch({photo,artFit:photo?'fit':'cover',...(flip?{artZoom:s.artAltZoom,artAltZoom:s.artZoom}:{})});
     if(photo)setEdit(true)
   })),...mode36(),
    box('pt34-mini',button('画像位置を戻す',()=>patch({artX:0,artY:0,artZoom:100,artAlpha:100})),button('画像を外す',()=>patch({art:'',photo:false}))));
   if(s.photo)a.push(txt('「配置を編集」で輪郭を写真に合わせて移動します。編集を終えると、入力中だけボタンが見えます。'))
  }else a.push(txt('自分のコントローラーを正面から撮った写真に、点灯位置を重ねることもできます。'));
  return a;
 }
 function hardware(){
  const list=()=>{try{return Array.from(navigator.getGamepads()||[]).filter(p=>p&&p.connected!==false)}catch{return []}};
  const pads=list(),devices=[['-1','最初の接続機器']];
  for(let i=0;i<16;i++){
   const p=pads.find(v=>v.index===i);if(i>=4&&!p&&s.deviceIndex!==i)continue;
   devices.push([String(i),'機器 '+(i+1)+(p?' ・ '+(platforms34[detectPad34(p.id)]||'Pad')+' '+p.buttons.length+'個':'')])
  }
  function detect(){
   const p=list().find(p=>s.deviceIndex<0||p.index===s.deviceIndex);
   if(!p){note('接続後にパッドのボタンを押して再検出してください。');return}
   const pf=detectPad34(p.id);
   if(!pf){note('機種名を識別できません。ボタン表記を選び、入力を割り当ててください。');renderOptions();return}
   change({...platform34(s,pf),mode:'gamepad',deviceIndex:limit34(p.index,0,15)},platforms34[pf]+' を検出。'+(p.mapping==='standard'?'標準配置です。':'非標準のためボタンを押して割り当ててください。'));
  }
  return [field('ゲームパッド',option(devices,s.deviceIndex,v=>patch({deviceIndex:+v}))),button('接続機器から表記を検出',detect),
   checkBox('左スティックも方向入力に使う',s.axes,v=>patch({axes:v})),
   txt('PS・任天堂・Xboxの機種名を参照します。表記は選択した形状のまま切り替えられます。位置が合わない場合は「配置・入力」で「押して割り当て」を使ってください。'),
   txt('ゲームパッドは対応ブラウザで接続後にボタンを押してください。キーボードはこの画面にフォーカスがあるときだけ反応します。OS予約キーやFnなど、ブラウザに届かない信号は読み取れません。')];
 }
 function showTab(name){
  cancelGesture(true);monitor.cancelLearn();tab=name;renderOptions()
 }
 function renderOptions(){
  resetPan36();artView36=null;
  const hasCover=!!(s.art&&s.artFit==='cover'&&tab==='画像'&&!s.photo);
  stage.classList.toggle('pt36-canpan',hasCover);
  controls.classList.toggle('pt36-art',tab==='画像');
  if(hasCover)hint.textContent='天板の背景をドラッグして画像を移動。ボタンの位置は変わりません。';
  else hint.textContent=editing?'マウスはドラッグ、タッチはボタンを長押しして移動。数値でも調整できます。図の外側でスクロールできます。':'図を押して点灯確認。位置の変更は「配置を編集」から。';

  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.textContent===tab));
  controls.replaceChildren(...(tab==='配置・入力'?partOptions():tab==='配色'?colors():tab==='画像'?images():hardware()));
 }
 for(const name of ['配置・入力','配色','画像','接続'])tabs.append(button(name,()=>showTab(name)));
 function paint(){
  layout.value=s.layout;family.value=s.platform;source.value=s.mode;
  back.disabled=!undo.length;forward.disabled=!redo.length;
  const kb=s.layout==='keys',n=s.parts.length;
  const qty=kb?option(Object.entries(keyLayouts34),s.keyLayout,keyLayout=>{
   change({...s,keyLayout,parts:keyboardParts34(keyLayout)},'配列を切り替えました。元の配置は「元に戻す」で復元できます。',0)
  }):option(Array.from({length:21},(_,i)=>[String(12+i),(12+i)+' 入力'+(s.layout==='stick'?'（'+(8+i)+'ボタン＋4方向）':'')]),n,v=>toCount(+v));
  const grow=button(kb?'＋ キー追加':'＋ ボタン追加',add);
  grow.disabled=n>=(kb?180:32);
  legend34();count.textContent=s.parts.filter(p=>!p.hidden).length+(kb?' キー':' 入力');
  tools.replaceChildren(mark(qty,kb?'キーボード配列':'方向4つを含む入力数'),grow,edit,back,forward);
  renderOptions();
 }
 function restoreProfile(file){
  runJob('設定を検証中…',async()=>{
   if(file.size>750000)throw Error('設定ファイルの容量が大きすぎます。');
   const data=pt55JSON((await file.text()).replace(/^\uFEFF/,''));
   if(data.type!=='PT-Input34'||data.data?.v!==3)throw Error('専用の設定JSONを選択してください。');
   const v=inputValid(data.data);if(v.art)await checkPhoto34(v.art);return v
  },v=>change(v,'設定を復元しました。',0))
 }
 function backup(){
  let url;
  try{url=URL.createObjectURL(new Blob([safeJSON34({type:'PT-Input34',data:s})],{type:'application/json'}));
   const a=el('a',{href:url,download:'PT37-'+s.layout+'.json'});document.body.append(a);a.click();a.remove();note('保存を要求しました。設定には取り込んだ画像も含まれます。')
  }catch{note('保存できませんでした。')}finally{if(url)setTimeout(()=>URL.revokeObjectURL(url),30000)}
 }
 const load=filePick('設定JSONを読み込む','application/json,.json',restoreProfile);
 const info=box('pt34-save',button('設定を保存',backup),el('label',{},'設定を復元',load),button('この機器を初期化',()=>{
  if(confirm('選択中の機器の設定を元に戻し、取り込んだ画像を外しますか？'))change(fresh34(s.layout,s.mode),'選択中の機器を初期化しました。',4)
 }));
 const top=box('pt34-head',field('表示機器',layout),field('入力元',source),field('ボタン表記',family),box('pt34-inline',toggle,demo));
 const read=box('pt34-line',count,status,out);
 const screen34=box('pt34-preview',tools,stage,read,hint,mediaJob,message,overview);
 const outer=box('pt34-main',screen34,box('pt34-side',tabs,controls));
 const deck=tagEl('section','pt33-inputpanel pt34',top,outer,info,panel.box);
 root.append(deck);
 function pointerPart(t){
  for(;t&&t!==stage;t=t.parentNode){const k=t.getAttribute?.('data-key33');if(k!=null&&s.parts[k])return +k}
  return -1;
 }
 function transform(){
  const svg=stage.querySelector('svg');if(!svg)return;
  const [w,h]=size34(s),rect=svg.getBoundingClientRect();
  const scale=Math.min(rect.width/w,rect.height/h);
  if(scale<=0)return;
  const x0=rect.left+(rect.width-w*scale)/2,y0=rect.top+(rect.height-h*scale)/2;
  return e=>[(e.clientX-x0)/scale,(e.clientY-y0)/scale]
 }
 // Long press on the diagram is an editor gesture, not browser selection or a page pan.
 const holdMs49=350,holdSlop49=9;
 function release49(pointer){try{if(stage.hasPointerCapture?.(pointer))stage.releasePointerCapture(pointer)}catch{}}
 function clearHold49(release=true){
  const h=touchHold;if(!h)return;touchHold=null;clearTimeout(h.timer);
  if(release)release49(h.pointer)
 }
 function cancelGesture(restore){
  clearHold49();
  const d=drag;drag=null;stage.classList.remove('pt49-grabbing');
  if(d){release49(d.pointer);if(restore&&d.next)transient(s);if(restore&&d.touch)note('')}
 }
 function beginDrag49(e,i,node,isTouch){
  if(disposed||!editing||busy||pan36||drag||!node?.isConnected||!s.parts[i]||s.parts[i].hidden)return false;
  const position=transform();if(!position)return false;
  stopDemo();setSelected(i);if(!node.isConnected)return false;
  const [x,y]=position(e);
  drag={pointer:e.pointerId,position,x,y,i,part:s.parts[i],state:s,next:null,node,base:node.getAttribute('transform')||'',touch:isTouch};
  try{stage.setPointerCapture(e.pointerId)}catch{}
  if(isTouch){stage.classList.add('pt49-grabbing');note('選択しました。指を離さずにドラッグしてください。')}
  return true
 }
 on(stage,'pointerdown',e=>{
  if(!editing||disposed||e.isPrimary===false||(e.pointerType!=='touch'&&e.button!==0)||drag||touchHold||pan36||busy)return;
  const i=pointerPart(e.target);if(i<0||s.parts[i].hidden)return;
  let node=e.target;while(node&&node!==stage&&node.getAttribute?.('data-key33')==null)node=node.parentNode;
  if(!node||node===stage||!transform())return;
  if(e.cancelable)e.preventDefault();
  if(e.pointerType!=='touch'){beginDrag49(e,i,node,false);return}
  const h={pointer:e.pointerId,i,node,state:s,startX:e.clientX,startY:e.clientY,clientX:e.clientX,clientY:e.clientY,timer:null};
  touchHold=h;
  try{stage.setPointerCapture(e.pointerId)}catch{}
  h.timer=setTimeout(()=>{
   if(touchHold!==h)return;
   clearHold49(false);
   if(h.state!==s||!beginDrag49({pointerId:h.pointer,clientX:h.clientX,clientY:h.clientY},h.i,h.node,true))release49(h.pointer)
  },holdMs49)
 });
 function move(e){
  if(touchHold&&e.pointerId===touchHold.pointer){
   const h=touchHold;
   if(!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY)||Math.hypot(e.clientX-h.startX,e.clientY-h.startY)>holdSlop49){clearHold49();return}
   h.clientX=e.clientX;h.clientY=e.clientY;
   if(e.cancelable)e.preventDefault();return
  }
  if(!drag||e.pointerId!==drag.pointer)return;
  if(drag.state!==s||!drag.node.isConnected){cancelGesture(true);return}
  if(!Number.isFinite(e.clientX)||!Number.isFinite(e.clientY))return;
  if(drag.touch&&e.cancelable)e.preventDefault();
  const d=drag,[x,y]=d.position(e),p=d.part;
  if(!d.next&&Math.abs(x-d.x)+Math.abs(y-d.y)<2)return;
  const next=constrain34({...p,x:p.x+x-d.x,y:p.y+y-d.y},size34(s));
  if(d.next?.x===next.x&&d.next?.y===next.y)return;
  d.next=next;d.node.setAttribute('transform','translate('+(next.x-p.x)+' '+(next.y-p.y)+') '+d.base);
 }
 function finishDrag(e){
  if(e.type==='lostpointercapture'&&e.target!==stage)return;
  if(touchHold&&e.pointerId===touchHold.pointer){clearHold49();return}
  if(!drag||e.pointerId!==drag.pointer)return;
  if(e.type==='pointerup'&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY))move(e);
  if(!drag)return;
  const d=drag;drag=null;stage.classList.remove('pt49-grabbing');release49(d.pointer);
  if(d.next&&e.type==='pointerup'&&d.state===s&&(d.next.x!==d.part.x||d.next.y!==d.part.y))change(replace(s,d.i,d.next),'配置を変更しました。',d.i);
  else {if(d.next)transient(s);if(d.touch)note('')}
 }
 on(window,'pointermove',move);
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(window,ev,finishDrag);
 on(window,'pointerdown',e=>{const p=touchHold?.pointer??(drag?.touch?drag.pointer:null);if(p!==null&&e.pointerType==='touch'&&e.pointerId!==p)cancelGesture(true)});
 on(stage,'contextmenu',e=>{if(editing&&(touchHold||drag?.touch||e.pointerType==='touch'||window.matchMedia?.('(pointer: coarse)').matches))e.preventDefault()});
 function stopAll(){cancelGesture(true);stopDemo()}
 on(window,'blur',stopAll);on(document,'visibilitychange',stopAll);
 clean.push(()=>{disposed=true;request++;cancelGesture(false);if(playing!==null)clearInterval(playing)});
 paint();setEdit(false);
}

const ranks=[1,2,3,4,5,5,7,7];
const topDefault={title:'',date:'',layout:'classic',eventInfo:'',entrantCount:'',rows:ranks.map(()=>({name:'',char:''}))};
function dateValid(d){str(d,10);if(d==='')return d;if(!/^\d{4}-\d{2}-\d{2}$/.test(d))fail('日付形式不正');const x=new Date(d+'T00:00:00Z');if(!Number.isFinite(x.valueOf())||x.toISOString().slice(0,10)!==d)fail('日付不正');return d}
function topValid(o){
 if(!o||!Array.isArray(o.rows)||o.rows.length!==8)fail('Top8形式不正');
 const fonts=_z9.fontOptions(),ff=typeof o.ff==='string'&&fonts.some(x=>x[0]===o.ff)?o.ff:'',fn=window.PTStats33.obs.cleanFont(o.fn||''),theme=Object.hasOwn(PT.theme,o.theme)?o.theme:'steel';
 const layout=['classic','champion','arena'].includes(o.layout)?o.layout:'classic';
 const eventInfo=str(o.eventInfo??'',100),entrantCount=str(o.entrantCount??'',6);
 if(entrantCount&&!/^[1-9][0-9]{0,5}$/.test(entrantCount))fail('参加者数は1～999999の整数で入力してください');
 return {title:str(o.title),date:dateValid(o.date),ff,fn,theme,layout,eventInfo,entrantCount,rows:o.rows.map(r=>({name:str(r.name,80),char:ch(r.char)}))}
}
function pt57Date(initial){
 const group=el('div',{class:'pt57-date',role:'group','aria-label':'開催日（任意）'});
 const parts=['年','月','日'].map((name,i)=>el('input',{type:'text',inputMode:'numeric',maxLength:i===0?4:2,placeholder:name,'aria-label':name,autocomplete:'off'}));
 const native=el('input',{type:'date',class:'pt57-date-native','aria-label':'カレンダーから開催日を選択',tabIndex:-1});
 const set=v=>{const a=/^\d{4}-\d{2}-\d{2}$/.test(v)?v.split('-'):['','',''];parts.forEach((e,i)=>e.value=a[i]);native.value=a[0]?v:''};
 const get=()=>{const a=parts.map(e=>e.value);if(a.every(v=>!v))return '';if(!/^\d{4}$/.test(a[0])||!/^\d{1,2}$/.test(a[1])||!/^\d{1,2}$/.test(a[2]))return 'invalid';return a[0]+'-'+a[1].padStart(2,'0')+'-'+a[2].padStart(2,'0')};
 Object.defineProperty(group,'value',{get,set});
 const update=()=>{const v=get();try{native.value=dateValid(v)}catch{native.value=''};group.onchange?.()};
 parts.forEach((e,i)=>{e.addEventListener('input',()=>{e.value=e.value.normalize('NFKC').replace(/\D/g,'').slice(0,i===0?4:2);update()});e.addEventListener('blur',()=>{if(i>0&&e.value)e.value=e.value.padStart(2,'0')})});
 native.addEventListener('change',()=>{set(native.value);group.onchange?.()});
 const calendar=btn('▦',()=>{if(typeof native.showPicker==='function'){try{native.showPicker();return}catch{}}native.classList.add('pt57-date-native-open');native.tabIndex=0;native.focus()});
 calendar.setAttribute('aria-label','カレンダーを開く');calendar.title='カレンダーを開く';calendar.className='pt57-date-calendar';
 group.append(parts[0],el('span',{text:'/', 'aria-hidden':'true'}),parts[1],el('span',{text:'/', 'aria-hidden':'true'}),parts[2],calendar,native);set(initial);return group
}

function topTool(root,packet){
 let s=initial('11',topDefault,topValid,null),firstRender=true,importInvalid=false;
 if(packet)try{s=restore(packet,'11',topValid)}catch{importInvalid=true}
 const title=input(s.title),date=pt57Date(s.date),list=el('div',{class:'form pt38-toprows'}),msg=el('div',{class:'muted'});
 const ff=select(_z9.fontOptions().map(x=>[x[0],x[1]]),s.ff||''),fn=input(s.fn||'',40),tone=PT.palette(s.theme||'steel');
 const layout=select([['classic','ポディウム'],['champion','チャンピオンフォーカス'],['arena','アリーナポスター']],s.layout||'classic');
 const eventInfo=input(s.eventInfo||'',100),entrantCount=el('input',{type:'text',inputMode:'numeric',value:s.entrantCount||'',maxLength:6,placeholder:'例：128'});
 const meta=el('div',{class:'form pt38-2col'},label('大会情報（任意：主催名・URLなど）',eventInfo),label('参加者数（任意）',entrantCount));
 const fields=()=>({...s,title:title.value,date:date.value,ff:ff.value,fn:fn.value,theme:tone.value,layout:layout.value,eventInfo:eventInfo.value,entrantCount:entrantCount.value});
 const p=_z7.smartPreview(3840,2160,'PT_top8.png' ,can=>_z7.top(can,s,ranks));
 const artStatus=el('small',{role:'status'}),artRequests=new Map();
 const lib=_z0.picker('top',()=>{queueMicrotask(()=>p.refresh())},()=>p.refresh());
 function persist(){meta.style.display=layout.value==='classic'?'none':'';if(layout.value==='classic'&&entrantCount.value&&!/^[1-9][0-9]{0,5}$/.test(entrantCount.value))entrantCount.value=s.entrantCount||'';try{s=topValid(fields());fn.parentElement.hidden=ff.value!=='custom';const didSave=firstRender||save('11',s);p.refresh();p.save.disabled=!s.title.trim()||!s.rows.some(r=>r.name.trim());msg.textContent=!didSave?'端末に保存できません。入力内容は画面に残っています。':firstRender&&importInvalid?'共有データを読み込めません。保存済みの入力は変更していません。':firstRender&&packet?'共有内容を確認してください。編集するとこの端末に保存されます。':'入力内容を反映しました'}catch(e){msg.textContent=e.message;p.save.disabled=true}}
 function draw(){
  title.value=s.title;date.value=s.date;ff.value=s.ff||'';fn.value=s.fn||'';tone.value=s.theme||'steel';layout.value=s.layout||'classic';eventInfo.value=s.eventInfo||'';entrantCount.value=s.entrantCount||'';
  list.replaceChildren(...s.rows.map((r,i)=>{
   const n=input(r.name,80),c=character(r.char),f=el('input',{type:'file',accept:'image/png,image/jpeg,image/webp'}),note=el('small'),clear=btn('追加画像を外す',()=>{if(c.value){artRequests.delete(c.value);_z9.overrides.delete(c.value)}info();p.refresh()});
   n.placeholder='選手名';const info=()=>{const v=_z9.overrides.get(c.value);note.textContent=v?'追加素材 '+v.im.width+'×'+v.im.height:!c.value?'キャラ未選択':PT57Portrait.has(c.value)?(PT57Portrait.web()?'4K素材（読み込めない場合は軽量素材）':'4K由来の軽量素材'):'従来の透過素材';f.disabled=clear.disabled=!c.value};
   n.oninput=()=>{s.rows[i].name=n.value.slice(0,80);persist()};let rowRequest;c.onchange=()=>{rowRequest=null;s.rows[i].char=c.value;info();persist()};
   f.onchange=async()=>{const file=f.files?.[0],id=c.value;f.value='';if(!file||!id)return;const rev=rowRequest=Symbol();artRequests.set(id,rev);const active=()=>rowRequest===rev&&artRequests.get(id)===rev&&root.isConnected&&f.isConnected&&c.value===id;try{
    const v=await _z0.normalize(file,3840);if(!active())return;
    // Crop a tall user-supplied standing portrait to its upper body (no generated character detail).
    if(v.im.height>v.im.width*1.35){const cv=document.createElement('canvas');cv.width=v.im.width;cv.height=Math.round(v.im.height*.62);cv.getContext('2d').drawImage(v.im,0,0);const src=cv.toDataURL('image/webp',.94),im=new Image();im.src=src;await im.decode();if(!active())return;v.src=src;v.im=im}
    if(!_z9.overrides.has(id)&&_z9.overrides.size>=8)_z9.overrides.delete(_z9.overrides.keys().next().value);_z9.overrides.set(id,v);info();p.refresh();artStatus.textContent='追加画像を使用しています（端末内・共有コードには含めません）'
   }catch(e){if(active())artStatus.textContent='画像追加不可：'+e.message}finally{if(artRequests.get(id)===rev)artRequests.delete(id)}};
   info();return el('div',{class:'pt38-toprow'},el('strong',{text:ranks[i]+'位'}),n,c,el('details',{},el('summary',{text:'画像を差し替え'}),f,note,clear))
  }));
  persist();firstRender=false
 }
 title.oninput=persist;date.onchange=persist;ff.onchange=persist;fn.oninput=persist;tone.onchange=persist;layout.onchange=persist;eventInfo.oninput=persist;entrantCount.oninput=persist;
 root.append(label('画像デザイン',layout),label('大会名',title),el('div',{class:'pt57-date-field'},el('span',{text:'開催日（任意）'}),date),el('div',{class:'form pt38-2col'},label('フォント',ff),label('フォント名（指定時）',fn),label('色調',tone)),meta,lib,list,artStatus,el('small',{text:'4K（3840×2160）出力。チェストアップ素材 '+PT57Portrait.count+' / 44キャラ。未収録キャラは従来素材を使用します。4K原本はWeb版のみ。追加画像を優先します。'}),msg,p.box,sharePanel('11',()=>topValid(fields()),v=>{s=restore(v,'11',topValid);draw()}));draw()
}
const validators={'6':inputValid};
function validOverlay(id,o){if(!o||typeof o.channel!=='string'||!/^[a-z0-9]{8,64}$/.test(o.channel)||!validators[id])fail('表示データ不正');return {channel:o.channel,state:validators[id](o.state)}}
function showOverlay(root,packet){if(packet?.id!=='overlay-6')return false;dispose();document.body.className='overlay-mode';root.replaceChildren();try{const o=restore(packet,'overlay-6',v=>validOverlay('6',v)),s=o.state,view=el('div',{class:'obs-display'}),msg=el('div',{class:'muted pt03-input-status'});root.append(view,msg);inputMonitor(view,msg,s,true);return true}catch(e){root.append(el('p',{class:'notice',text:'表示URLが不正です：'+e.message}));return true}}
return {photoInfo34,dispose,inputTool,topTool,showOverlay,inputValid,gamepadState};
})();
