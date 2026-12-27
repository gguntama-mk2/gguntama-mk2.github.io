'use strict';
const _z1=(()=>{const modes=[['tek','鉄拳表記（df+2 / 66）'],['num','テンキー（3+RP / 66）'],['arrow','矢印'],['ps','PSボタン'],['xbox','Xboxボタン'],['ja','日本語読み']];const dirs=[['db','1','↙','↙','↙','後下'],['d','2','↓','↓','↓','下'],['df','3','↘','↘','↘','前下'],['b','4','←','←','←','後'],['n','5','●','●','●','ニュートラル'],['f','6','→','→','→','前'],['ub','7','↖','↖','↖','後上'],['u','8','↑','↑','↑','上'],['uf','9','↗','↗','↗','前上']];const buttons=[['1','LP','LP','□','X','左パンチ'],['2','RP','RP','△','Y','右パンチ'],['3','LK','LK','×','A','左キック'],['4','RK','RK','○','B','右キック']];function convert(value,from,to){const ai=modes.findIndex(x=>x[0]===from),bi=modes.findIndex(x=>x[0]===to);if(ai<0||bi<0||typeof value!=='string')throw Error('表記形式が不正です');let result='',segments=[];let chunks=value.split(/([\s,;＞>]+)/),unknown=0;result='';for(const t of chunks){if(!t||/^[\s,;＞>]+$/.test(t)){segments.push({text:t,unknown:false});result+=t;continue}// コンボ集の 6^RP、3LP、WP、WK にもテンキー入力で対応
const raw=ai===1?t.replace(/^((?:[1-9]\^?)+)(?=(?:LP|RP|LK|RK|WP|WK)(?:\+|$))/,'$1+'):t;
const parts=raw.split('+').flatMap(x=>ai===1&&x==='WP'?['LP','RP']:ai===1&&x==='WK'?['LK','RK']:[x]);
let mapped=[],valid=true;for(let k=0;k<parts.length;k++){const p=parts[k];let d=dirs.find(x=>x[ai]===p),bt=buttons.find(x=>x[ai]===p);if(ai===0&&/^[1-4]$/.test(p))d=null;if(k>0&&bt)d=null;if(d)mapped.push(d[bi]);else if(bt)mapped.push(bt[bi]);else if(/^[1-9]{2,}$/.test(p)&&(ai===0||ai===1)){mapped.push([...p].map(x=>dirs.find(row=>row[1]===x)[bi]).join(''))}else{let rest=p,seq=[];
const fmt=ai===0&&/^(?:[1-9]\^?)+$/.test(p)&&p.includes('^')?1:ai;
const ordered=dirs.slice().sort((x,y)=>y[fmt].length-x[fmt].length);
while(rest){
 const dir=ordered.find(x=>rest.startsWith(x[fmt]));if(!dir)break;
 rest=rest.slice(dir[fmt].length);const held=rest.startsWith('^');
 if(held){if(dir[1]==='5')break;rest=rest.slice(1)}
 seq.push(dir[bi]+(held?'^':''));
}
if(!rest&&(seq.length>1||p.includes('^')))mapped.push(seq.join(''));else valid=false}}if(valid){const z=mapped.join('+');segments.push({text:z,unknown:false});result+=z}else{segments.push({text:t,unknown:true});result+=t;unknown++}}return {result,segments,unknown}}return {modes,dirs,buttons,convert};})();
