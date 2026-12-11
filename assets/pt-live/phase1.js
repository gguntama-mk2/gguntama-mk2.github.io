'use strict';
(()=>{
 const $=id=>document.getElementById(id), root=$('pt-live');
 if(!root)return;
 const tabs=Array.from(root.querySelectorAll('[data-live-tab]'));
 const labels={LIVE:'配信中',UPCOMING:'配信予定',favorites:'お気に入り'};
 let tab='LIVE';
 function summary(){const label=id=>$(id).selectedOptions[0]?.textContent||'すべて';const q=$('live-search').value.trim();$('live-filter-summary').textContent=`選択条件：${label('live-provider')} / ${label('live-language')} / ${label('live-order')}${q?' / 検索：'+q:''}（取得準備中）`;}
 function render(){tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.liveTab===tab)));$('live-list-title').textContent=labels[tab];$('live-empty-title').textContent=tab==='favorites'?'お気に入り機能は準備中です':'配信情報の取得を準備しています';$('live-empty-detail').textContent=tab==='favorites'?'正式な登録機能の接続後に利用できます。':'配信サービスとの接続前です。現在配信中の人数・件数は未確認です。';summary();}
 for(const b of tabs)b.addEventListener('click',()=>{if(!Object.prototype.hasOwnProperty.call(labels,b.dataset.liveTab))return;tab=b.dataset.liveTab;$('live-order').value=tab==='UPCOMING'?'schedule':'viewers';render();});
 let composing=false;const search=$('live-search');search.addEventListener('compositionstart',()=>{composing=true;});search.addEventListener('compositionend',()=>{composing=false;summary();});search.addEventListener('input',e=>{if(!composing&&!e.isComposing)summary();});
 for(const id of ['live-provider','live-language','live-order'])$(id).addEventListener('change',summary);
 $('live-reset').addEventListener('click',()=>{search.value='';$('live-provider').value='';$('live-language').value='';$('live-order').value=tab==='UPCOMING'?'schedule':'viewers';render();});
 render();
})();
