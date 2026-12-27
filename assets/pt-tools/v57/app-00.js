function pt55JSON(text){
 if(typeof text!=='string'||text.length>6291456)throw Error('読み込むデータのサイズを確認してください');
 const doc=JSON.parse(text),stack=[doc],depth=[0];let nodes=0;
 while(stack.length){
  const x=stack.pop(),d=depth.pop();
  if(!x||typeof x!=='object')continue;
  if(d>36)throw Error('データの階層が深すぎます');
  for(const key of Object.keys(x)){
   if(++nodes>350000||key==='__proto__'||key==='constructor'||key==='prototype')throw Error('データの形式を確認してください');
   const v=x[key];if(v&&typeof v==='object'){stack.push(v);depth.push(d+1)}
  }
 }
 return doc
}
function pt55Lazy(data){
 for(const k of Object.keys(data)){
  const ref=data[k];
  if(ref&&typeof ref==='object'){pt55Lazy(ref);continue}
  if(typeof ref!=='string'||!/^@A[0-9a-f]{20}$/.test(ref))continue;
  let value;
  Object.defineProperty(data,k,{enumerable:true,get(){return value??=window.PT55.media(ref.slice(2))}});
 }
 return data
}
window.PT_DATA={"characters":[{"id":"jin","name":"仁"},{"id":"kazuya","name":"一八"},{"id":"jun","name":"準"},{"id":"paul","name":"ポール"},{"id":"law","name":"ロウ"},{"id":"king","name":"キング"},{"id":"lars","name":"ラース"},{"id":"xiaoyu","name":"シャオユウ"},{"id":"jack8","name":"ジャック8"},{"id":"nina","name":"ニーナ"},{"id":"asuka","name":"飛鳥"},{"id":"leroy","name":"リロイ"},{"id":"lili","name":"リリ"},{"id":"hwoarang","name":"ファラン"},{"id":"bryan","name":"ブライアン"},{"id":"claudio","name":"クラウディオ"},{"id":"azucena","name":"アズセナ"},{"id":"raven","name":"レイヴン"},{"id":"yoshimitsu","name":"吉光"},{"id":"steve","name":"スティーブ"},{"id":"dragunov","name":"ドラグノフ"},{"id":"leo","name":"レオ"},{"id":"shaheen","name":"シャヒーン"},{"id":"kuma","name":"クマ"},{"id":"feng","name":"フェン"},{"id":"panda","name":"パンダ"},{"id":"zafina","name":"ザフィーナ"},{"id":"lee","name":"リー"},{"id":"alisa","name":"アリサ"},{"id":"devil-jin","name":"デビル仁"},{"id":"victor","name":"ヴィクター"},{"id":"reina","name":"麗奈"},{"id":"eddy","name":"エディ"},{"id":"lidia","name":"リディア"},{"id":"heihachi","name":"平八"},{"id":"clive","name":"クライヴ"},{"id":"anna","name":"アンナ"},{"id":"fahkumram","name":"ファーカムラム"},{"id":"armorking","name":"アーマーキング"},{"id":"miary","name":"ミアリズ"},{"id":"kunimitsu","name":"州光"},{"id":"bob","name":"ボブ"},{"id":"roger-jr","name":"ロジャーjr"},{"id":"yujiro-hanma","name":"範馬勇次郎"}],"stages":[{"id":"arena","en":"ARENA","ja":"アリーナ","soon":false},{"id":"arena-ug","en":"ARENA (UNDERGROUND)","ja":"アリーナ（地下）","soon":false},{"id":"urban","en":"URBAN SQUARE (EVENING)","ja":"アーバンスクエア（夕方）","soon":false},{"id":"yakushima","en":"YAKUSHIMA","ja":"ヤクシマ（屋久島）","soon":false},{"id":"coliseum","en":"COLISEUM OF FATE","ja":"コロシアム・オブ・フェイト","soon":false},{"id":"hangar","en":"REBEL HANGAR","ja":"レベルハンガー","soon":false},{"id":"fallen","en":"FALLEN DESTINY","ja":"フォールンデスティニー","soon":false},{"id":"descent","en":"DESCENT INTO SUBCONSCIOUS","ja":"ディセント・イントゥ・サブコンシャス","soon":false},{"id":"sanctum","en":"SANCTUM","ja":"サンクタム","soon":false},{"id":"strato","en":"INTO THE STRATOSPHERE","ja":"イントゥ・ザ・ストラトスフィア","soon":false},{"id":"ortiz","en":"ORTIZ FARM","ja":"オルティスファーム","soon":false},{"id":"seine","en":"CELEBRATION ON THE SEINE","ja":"セレブレーション・オン・ザ・セーヌ","soon":false},{"id":"secluded","en":"SECLUDED TRAINING GROUND","ja":"シクルーデッド・トレーニング・グラウンド","soon":false},{"id":"elegant","en":"ELEGANT PALACE","ja":"エレガントパレス","soon":false},{"id":"midnight","en":"MIDNIGHT SIEGE","ja":"ミッドナイトシージ","soon":false},{"id":"seaside","en":"SEASIDE RESORT","ja":"シーサイドリゾート","soon":false},{"id":"genmaji","en":"GENMAJI TEMPLE","ja":"ゲンマジ・テンプル","soon":false},{"id":"phoenix","en":"PHOENIX GATE","ja":"フェニックスゲート","soon":false},{"id":"pac","en":"PAC-PIXELS","ja":"パックピクセルズ","soon":false},{"id":"baobab","en":"BAOBAB HORIZON","ja":"バオバブ・ホライゾン","soon":false},{"id":"subsea","en":"SUBSEA LOCKDOWN","ja":"サブシー・ロックダウン","soon":true}],"ranks":["入門生","初段","二段","勇士","策士","闘士","餓狼","荒鷲","猛象","剛拳","邪拳","戒拳","修羅","羅刹","羅傑","臥龍","真龍","天龍","拳帝","炎帝","戦帝","風神","雷神","鬼神","武神","鉄拳王","鉄拳覇王","鉄拳神","鉄拳神極","破壊神","破壊神壱","破壊神弐","破壊神参","破壊神肆","破壊神伍","破壊神陸","破壊神漆","破壊神∞"],"source":"gguntama-mk2/gguntama-mk2.github.io@d56a6815ccb35ab40964acd0840431686b2e8d30"};

const pt55Page=(()=>{try{
 const p=parent.location;
 if(p&&/^https?:$/.test(p.protocol)&&p.origin===window.origin&&!p.username&&!p.password)return p;
}catch{}return location})();
