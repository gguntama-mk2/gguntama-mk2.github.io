'use strict';
const _z17=(()=>{
const {el,btn,label,input,num,select,character,names,clip,set,get}=PT;
const fold=v=>String(v??'').normalize('NFKC').trim().toLowerCase();
const match=(q,...xs)=>!fold(q)||xs.some(x=>fold(x).includes(fold(q)));
function metric(...items){return el('div',{class:'p05-metrics'},...items.map(([title,value])=>el('div',{class:'p05-metric'},el('small',{text:title}),el('strong',{text:String(value)}))))}
const notationIcons=Object.freeze(pt55Lazy({"b1":"@A31f9295125195469b052","b2":"@A533b21257e925ec7f177","b3":"@A1ddbbc250b446f447fe0","b4":"@A95745ffc85b3b69fd093","b12":"@Aca4b7da532b24bec05d7","b34":"@Aa3d0d4d0a0d14af71943","b13":"@A4bfce36c3a9d0744dafd","b24":"@A13b545d631a6df5c9115","b14":"@A63651ac50a5e4acd3f53","b23":"@A9d5b69748e220ed48919","b123":"@Abb0e33a6e637901c5067","b124":"@A48e7786b9fd7b1cfffb1","b134":"@Ac01f5cd44194ea6c6f31","b234":"@Af913fb302dd1dfb27c99","b1234":"@A614c1f29d1e260baa112","nn":"@Affaf80e1a9029ad68361","d1":"@Abc403b4f444383629ff9","h1":"@A72a57040e6af966a3360","d2":"@Ae46de95a1fd6a3c86628","h2":"@A16b9750ce4c3738e2934","d3":"@A868ce3c4e41891872a84","h3":"@A54659d1d5b727fcc78c1","d4":"@A34b4bf09de20d338fa24","h4":"@A9403b2ddb5e610f3785d","d6":"@A2036cbd3bcb0e9283f9c","h6":"@A54542a2b549b44649f45","d7":"@A285107f7960e25707bfb","h7":"@Ae7bf20087890d30f56e5","d8":"@Ae813ca4f8712ce85a69d","h8":"@A0aa8385a1cd42583cc3a","d9":"@A7df9b5bb366c47d98eb4","h9":"@Af1c037d83bed749eb32e"}));
function notation(root){
 const {modes,dirs,buttons,convert}=_z1,images=notationIcons;
 const s=get('41',{}),valid=k=>modes.some(x=>x[0]===k);
 const a=select(modes,valid(s?.a)?s.a:'tek'),b=select(modes,valid(s?.b)?s.b:'arrow');
 const v=el('textarea',{rows:3,maxLength:5000,value:typeof s?.v==='string'?s.v.slice(0,5000):'df+2, 66'});
 const o=el('div',{class:'p05-command pt41-text'}),m=el('div',{class:'muted'}),details=el('div');
 const icons=el('div',{class:'pt41-glyphs','aria-label':'コンボ集の表記',role:'group'});
 const card=el('div',{class:'output pt41-result'},icons,o);
 let result='';
 const copy=btn('コピー',()=>clip(result,m)),reverse=btn('変換結果を使って逆変換',()=>{const old=a.value;a.value=b.value;b.value=old;v.value=result;run()});
 const glyph=(key,alt)=>el('img',{class:'pt41-icon',src:images[key],alt,title:alt,'data-glyph':key,draggable:false});
 const buttonLabel=(k,col)=>[...k.slice(1)].map(x=>buttons[+x-1][col]).join('+');
 const dirKey=(n,h)=>+n===5?'nn':(h?'h':'d')+n;
 const dirLabel=(n,h)=>dirs[+n-1][5]+(h?' ホールド':'');
 function draw(segments){
  let count=0;
  const append=node=>{if(count++<220)icons.append(node)};
  const mark=(text,cls='pt41-sep')=>append(el('span',{class:cls,text}));
  for(const seg of segments){
   if(!seg.text)continue;
   if(count>220)break;
   if(seg.unknown){mark(seg.text,'danger');continue}
   if(/^[\s,;＞>]+$/.test(seg.text)){mark(seg.text);continue}
   const parts=seg.text.split('+');
   for(let i=0;i<parts.length&&count<=220;){
    if(i)mark('+');
    const ids=[];
    while(i<parts.length){
     const j=buttons.findIndex(x=>x[1]===parts[i])+1;
     if(!j||ids.includes(j))break;
     ids.push(j);i++;
    }
    if(ids.length){
     const key='b'+ids.sort().join('');
     append(glyph(key,buttonLabel(key,1)));continue
    }
    for(const [,n,h] of parts[i++].matchAll(/([1-9])(\^?)/g)){
     append(glyph(dirKey(n,h),dirLabel(n,h)));
     if(count>220)break
    }
   }
  }
  if(count>220)icons.append(el('small',{text:'図は先頭のみ表示。下の変換結果とコピーには全文が含まれます。'}));
 }
 function run(){
  result='';o.replaceChildren();icons.replaceChildren();card.hidden=true;details.replaceChildren();
  copy.disabled=reverse.disabled=true;
  try{
   if(v.value.length>5000)throw Error('入力は5000文字以内');
   const c=convert(v.value,a.value,b.value);
   result=c.result;
   draw(b.value==='num'?c.segments:convert(v.value,a.value,'num').segments);
   for(const seg of c.segments)o.append(seg.unknown?el('span',{class:'danger',text:seg.text,title:'未変換'}):seg.text);
   card.hidden=!result.trim();
   const unresolved=c.segments.filter(x=>x.unknown);
   if(unresolved.length)details.append(el('small',{text:'未変換箇所（原文保持、先頭20件）：'+unresolved.slice(0,20).map(x=>x.text).join(' / ')}));
   copy.disabled=!result.trim();reverse.disabled=!result.trim()||c.unknown>0;
   m.textContent=(c.unknown?'未変換 '+c.unknown+'件（原文保持）':result.trim()?'変換完了':'入力なし')+(set('41',{a:a.value,b:b.value,v:v.value})?'':' / 端末保存不可')
  }catch(e){m.textContent=e.message}
 }
 const body=el('tbody');
 function row(id,alt,cols){
  body.append(el('tr',{},el('th',{scope:'row'},glyph(id,alt)),...cols.map(text=>el('td',{text}))));
 }
 for(const d of dirs){
  row(dirKey(d[1],false),d[5],d);
  if(d[1]!=='5')row(dirKey(d[1],true),dirLabel(d[1],true),d.map(x=>x+'^'));
 }
 for(const id of Object.keys(images).filter(x=>x.startsWith('b')))row(id,buttonLabel(id,1),modes.map((_,i)=>buttonLabel(id,i)));
 const table=el('table',{class:'pt41-table'},el('thead',{},el('tr',{},...['図','鉄拳','テンキー','矢印','PS','Xbox','日本語'].map(text=>el('th',{text,scope:'col'})))),body);
 root.append(
  el('div',{class:'split'},label('入力形式',a),label('出力形式',b)),label('コマンド',v),
  el('div',{class:'muted pt41-help'},glyph('d6','前'),' 通常　',glyph('h6','前 ホールド'),' ホールドは方向の後ろに ^ を付けます（f^ または 6^）。',glyph('b12','LP+RP'),' 同時押しは + でつなぎます。'),
  el('div',{class:'buttons'},btn('変換',run,'primary'),btn('入力を消去',()=>{v.value='';run()}),reverse),
  card,details,el('div',{class:'buttons'},copy,m),
  el('p',{class:'muted',text:'コピー対象は変換後の文字列です。逆変換では表記の曖昧さから元の文字列に戻らない場合があります。未変換があるときは逆変換できません。'}),
  el('details',{},el('summary',{text:'変換表 / 方向・ボタン'}),el('p',{class:'muted',text:'鉄拳表記の単独の 1〜4 はボタン、66 などの複数桁は方向です。テンキーではコンボ集の 6^RP、WP、WK にも対応します。未対応の表記は原文のまま残ります。'}),el('div',{class:'pt41-scroll',tabIndex:0,role:'region','aria-label':'方向・ボタンの変換表'},table))
 );
 for(const f of [a,b,v]){f.oninput=run;f.onchange=run}run()
}

return {match,metric,notation,notationIcons};
})();
