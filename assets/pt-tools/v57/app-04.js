'use strict';
const _z2=(()=>{
const {C,names,theme,el,btn,label,input,num,select,character,get,set,clip,share,dec,qr,card,fit,preview}=PT;
const own=(x)=>typeof x==='string'&&Object.hasOwn(names,x);
const text=(v,max)=>{if(typeof v!=='string'||v.length>max)throw Error('入力形式または文字数が不正です');return v};
const chars=v=>{if(v!==''&&!own(v))throw Error('キャラ指定が不正です');return v};
const integer=(v,min,max)=>{if(!Number.isInteger(v)||v<min||v>max)throw Error('数値範囲が不正です');return v};
const ta=(v='',max=500,rows=3)=>el('textarea',{value:v,maxLength:max,rows});
const storage=(id,def)=>get('w2-'+id,def);
const save=(id,v)=>set('w2-'+id,v);
function packet(raw,id,validate){let v=raw;if(typeof raw==='string'){let s=raw.trim();if(s.includes('#share='))s=s.split('#share=')[1];v=dec(s)}if(!v||v.v!==1||v.id!==id)throw Error('共有コードの種類または版が異なります');return validate(v.o)}
function sharing(id,state,restore){const out=ta('',12000,3),q=el('canvas',{class:'qr hidden'}),msg=el('div',{class:'muted'});function make(codeOnly){try{const s=share(id,state());if(s.code.length>12000)throw Error('共有容量を超えています。入力を短くしてください');out.value=codeOnly||(pt55Page.protocol==='file:'||pt55Page.protocol==='about:')?s.code:s.url;q.className='qr hidden';msg.textContent='共有内容を生成しました';if(!codeOnly){try{qr(q,out.value);q.className='qr'}catch{msg.textContent='QR容量超過。共有コードをコピーしてください'}}}catch(e){msg.textContent=e.message}}return el('div',{class:'form share-box'},el('h2',{text:'共有・復元'}),el('small',{text:'共有した入力やメモは相手が閲覧できます。個人情報・秘密情報を入れないでください。ローカル版はコードを貼り付けて復元します。'}),el('div',{class:'buttons'},btn('共有URL / QR生成',()=>make(false)),btn('共有コード生成',()=>make(true)),btn('コピー',()=>clip(out.value,msg)),btn('貼り付けた内容を復元',()=>{try{restore(out.value);msg.textContent='復元しました';q.className='qr hidden'}catch(e){msg.textContent='復元不可: '+e.message}})),out,msg,q)}
function initial(id,def,validate,incoming){try{if(incoming)return packet(incoming,id,validate)}catch{}try{return validate(storage(id,def))}catch{return structuredClone(def)}}
const ratingLabels={'':'未評価','-2':'大きく不利','-1':'やや不利','0':'互角','1':'やや有利','2':'大きく有利'};
function matchupValid(o){if(!o||!Array.isArray(o.rows)||o.rows.length>44)throw Error('相性表形式が不正です');const self=chars(o.self),seen=new Set();return {self,rows:o.rows.map(r=>{if(!r||!own(r.id)||seen.has(r.id)||typeof r.rating!=='string'||!Object.hasOwn(ratingLabels,r.rating))throw Error('相性行が不正です');seen.add(r.id);return {id:r.id,rating:r.rating,note:text(r.note,40)}})}}
const matchupKey='pt-tools17-inspect26:w2-10-book';
const matchupLegacy='pt-tools17-inspect26:w2-10';
function matchupBookValid(o){if(!o||o.schema!=='pt-matchup-book/1'||!Array.isArray(o.tables)||o.tables.length>C.length+1)throw Error('相性表の保存形式が不正です');const active=chars(o.active),seen=new Set();const tables=o.tables.map(raw=>{const t=matchupValid(raw);if(seen.has(t.self))throw Error('自キャラの重複');seen.add(t.self);return t});return {schema:'pt-matchup-book/1',active,tables}}
function matchupBookLoad(){let stamp=null,legacy=null;try{stamp=localStorage.getItem(matchupKey);legacy=localStorage.getItem(matchupLegacy);const book=stamp!==null?matchupBookValid(pt55JSON(stamp)):matchupBookValid({schema:'pt-matchup-book/1',active:'',tables:legacy===null?[]:[matchupValid(pt55JSON(legacy))]});if(stamp===null&&book.tables.length)book.active=book.tables[0].self;return {book,stamp,legacy,blocked:false}}catch{return {book:{schema:'pt-matchup-book/1',active:'',tables:[]},stamp,legacy,blocked:true}}}
function matchupBookPut(book,table){const t=matchupValid(table);return matchupBookValid({...book,active:t.self,tables:[...book.tables.filter(x=>x.self!==t.self),t]})}
function matchEye(c,selectEl,memo){
 const key='pt33-match-'+c.id;
 selectEl.id=key;
 selectEl.setAttribute('aria-label',c.name+'の相性');
 memo.setAttribute('aria-label',c.name+'の対戦メモ');
 memo.placeholder='メモ（任意）';
 const cell=el('label',{class:'pt33-eye',title:c.name,for:key});
 function fallback(){cell.replaceChildren(el('span',{text:c.name}))}
 // M uses only text for opponent rows; the self-character picker still uses eyes.
 if(document.documentElement.dataset.ptVariant==='m'){cell.classList.add('pt48-match-name');fallback();return cell}
 const src=window.PTStats33?.obs?.eyeForSlug?.(c.id);
 // Use only the local, adopted PROJECT T WebP. Never ask a remote host for a missing eye.
 if(typeof src==='string'&&src.startsWith('data:image/webp;base64,')){
   const image=el('img',{alt:c.name,draggable:false,width:480,height:120,decoding:'async',onerror:fallback});
   cell.append(image);image.src=src;
 }else fallback();
 return cell;
}

function matchup(root,incoming){let loaded=matchupBookLoad(),book=loaded.book,st=structuredClone(book.tables.find(t=>t.self===book.active)||{self:book.active,rows:[]}),pending=false;
try{if(incoming){st=packet(incoming,'10',matchupValid);pending=true}}catch{}
const me=character(st.self),list=el('div',{class:'match-list pt33-match','aria-label':'対戦相手別の相性',role:'group'}),query=input('',100),filter=select([['all','すべて'],...Object.entries(ratingLabels)],'all'),info=el('div'),msg=el('small');const p=preview(1920,1080,'PT_matchup.png',can=>_z6.match(can,st,ratingLabels));
const pickButton=btn('',()=>{picker.hidden=!picker.hidden;pickButton.setAttribute('aria-expanded',String(!picker.hidden))},'eye35-toggle');
const picker=el('div',{class:'eye35-grid',role:'group',id:'pick35','aria-label':'自キャラを目元から選ぶ'});
picker.hidden=true;
pickButton.setAttribute('aria-label','目元で自キャラを選ぶ');pickButton.setAttribute('aria-controls','pick35');pickButton.setAttribute('aria-expanded','false');
function closePicker(){
 picker.hidden=true;pickButton.setAttribute('aria-expanded','false')
}
for(const c of C){
 const b=btn('',()=>{me.value=c.id;closePicker();me.onchange();pickButton.focus()},'eye35-choice');
 b.append(el('img',{src:_z6.eye(c.id),alt:'',draggable:false,width:160,height:40}),el('span',{text:c.name}));
 b.dataset.char=c.id;b.title=c.name;picker.append(b)
}
picker.addEventListener('keydown',e=>{if(e.key==='Escape'){closePicker();pickButton.focus()}});
me.id='self35';me.setAttribute('aria-label','自キャラ');
query.placeholder='キャラ名・メモ';query.setAttribute('aria-label','キャラ・メモ検索');
filter.setAttribute('aria-label','評価で絞り込み');
filter.options[0].textContent='全評価';
function reflect(){
 if(pickButton.dataset.current!==st.self){
  pickButton.dataset.current=st.self;
  const src=_z6.eye(st.self);
  pickButton.replaceChildren(src?el('img',{src,alt:names[st.self],draggable:false,width:176,height:44}):el('span',{text:'目元から選ぶ'}));
  pickButton.title=src?names[st.self]+'　目元一覧を開く':'目元一覧を開く';
  for(const b of picker.children)b.setAttribute('aria-pressed',String(b.dataset.char===st.self));
 }
 me.disabled=pickButton.disabled=pending;if(pending)closePicker();
}
function stats(){const n=st.rows.filter(r=>r.rating!=='').length;info.replaceChildren(_z17.metric(['評価済み',n+'/'+C.length],['未評価',C.length-n],['表示中',list.children.length]))}
const commit=btn('この自キャラの相性表に上書き保存',()=>{pending=false;persist();draw()}),cancel=btn('保存済み表に戻る',()=>{pending=false;msg.textContent='端末の表に戻りました';st=structuredClone(book.tables.find(t=>t.self===book.active)||{self:book.active,rows:[]});me.value=st.self;draw();view()});
function view(){reflect();commit.hidden=cancel.hidden=commit.disabled=cancel.disabled=!pending; if(pending)msg.textContent='共有表をプレビュー中。既存の自キャラ別保存表は変更していません。';else if(loaded.blocked)msg.textContent='保存データが破損または読込不可です。原本保護のため保存停止（共有コードで保全可能）';p.refresh();stats()}
function persist(){if(pending){view();return}book=matchupBookPut(book,st);if(!loaded.blocked)try{if(localStorage.getItem(matchupKey)!==loaded.stamp||(loaded.stamp===null&&localStorage.getItem(matchupLegacy)!==loaded.legacy))throw Error('別タブで保存が変更されました。再表示する前に共有コードで保全してください');const raw=JSON.stringify(book);localStorage.setItem(matchupKey,raw);loaded.stamp=raw;msg.textContent='自キャラ別に端末保存済み'}catch(e){msg.textContent='端末保存不可：'+e.message+'（画面のみ反映）'}view()}
function draw(){list.replaceChildren();C.forEach(c=>{const r=st.rows.find(x=>x.id===c.id)||{id:c.id,rating:'',note:''};if(!_z17.match(query.value,c.name,c.id,r.note)||(filter.value!=='all'&&filter.value!==r.rating))return;const a=select(Object.entries(ratingLabels).sort((a,b)=>['','-2','-1','0','1','2'].indexOf(a[0])-['','-2','-1','0','1','2'].indexOf(b[0])),r.rating),n=input(r.note,40);function update(){st.rows=st.rows.filter(x=>x.id!==c.id);if(a.value!==''||n.value)st.rows.push({id:c.id,rating:a.value,note:n.value.slice(0,40)});persist()}a.onchange=()=>{update();if(filter.value!=='all')draw()};n.oninput=update;const who=matchEye(c,a,n);list.append(el('div',{class:'match-row'},who,a,n))});stats()}
me.onchange=()=>{closePicker();if(pending){me.value=st.self;msg.textContent='共有プレビューの保存または取消後に自キャラを切り替えてください';return}st=structuredClone(book.tables.find(t=>t.self===me.value)||{self:me.value,rows:[]});draw();persist()};query.oninput=filter.onchange=draw;
const left=el('div',{class:'pt35-input'},
 el('div',{class:'pt35-self'},el('label',{for:'self35',text:'自キャラ'}),pickButton,me),
 picker,el('div',{class:'buttons pt35-shared'},commit,cancel),
 el('div',{class:'pt35-filters'},query,filter),info,msg,list);
const right=el('div',{class:'pt35-result'},p.box,
 el('small',{text:'全44キャラをA–Z順で保存します。絞り込みは編集欄のみ。長いメモは画像内で末尾を省略します。'}),
 sharing('10',()=>matchupValid(st),v=>{st=packet(v,'10',matchupValid);pending=true;me.value=st.self;draw();view()}));
root.append(el('div',{class:'pt35-duo pt35-match'},left,right),
 el('small',{class:'pt35-foot',text:'自キャラ別に端末に保存する自己評価です。公式の相性・統計とは異なります。未評価と互角は区別されます。'}));
draw();view()}

return {matchup,matchupBookValid,matchupBookLoad,matchupBookPut,matchupValid};
})();