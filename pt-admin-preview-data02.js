/* Security02: fixed read-only preview exports; no eval, no network, no private data. */
(()=>{'use strict';
function makePreviewBridge(read){
  const clone=x=>JSON.parse(JSON.stringify(x));
  return Object.freeze({
    ready(){try{const x=read.meta();return Array.isArray(x.cols)&&Array.isArray(x.tags)&&Array.isArray(x.characters)&&x.characters.length>0&&x.moveInfo===true;}catch(_){return false;}},
    metadata(){const x=read.meta();if(!Array.isArray(x.cols)||!Array.isArray(x.tags)||!Array.isArray(x.characters)||!x.characters.length||x.moveInfo!==true)throw Error("Preview metadata unavailable");
      return clone({cols:x.cols.map(c=>({id:c.id,label:c.label})),tags:x.tags.map(t=>({id:t.id,label:t.label,full:t.full})),characters:x.characters.map(c=>({id:c.id,en:c.en,name:c.name,n:c.n}))});},
    combos(){const x=read.combo();if(!x||!x.combos||typeof x.combos!=="object")return null;return clone({combos:x.combos,rev:typeof x.rev==="number"?x.rev:0});}
  });
}
function bootPreview(w,read){
  try{
    if(w.parent===w||w.parent.location.origin!==w.location.origin||!w.parent.location.pathname.endsWith("/admin.html")||!/(?:^\?|&)ptpreview=1(?:&|$)/.test(w.location.search)||!/(?:^\?|&)ptadminload=[^&]+/.test(w.location.search))return false;
    Object.defineProperty(w,"PTAdminPreviewData",{value:makePreviewBridge(read),writable:false,configurable:false});
    return true;
  }catch(_){return false;}
}
bootPreview(window,{meta:()=>({cols:COLS,tags:INFO_TAGS,characters:CHARACTERS,moveInfo:typeof moveInfo==='function'}),combo:()=>typeof COMBOS==='undefined'?null:{combos:COMBOS,rev:typeof COMBOS_REV==='number'?COMBOS_REV:0}});
})();
