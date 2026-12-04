// Explicit future mount only: never auto-initialize or attach to GLOBAL.
// Caller must provide independently accepted UI, taxonomy, selection and receipt provider.
import {createReader} from './legion-reader04.mjs';
import {createView,createBinding} from './legion-view04.mjs';
export function prepareLegionMount(root,{enabled=false,uiAccepted=false,releaseApproved=false,approvals,characters,labels={},clock=Date.now}={}) {
 if(enabled!==true||uiAccepted!==true||releaseApproved!==true||typeof approvals!=='function')return Object.freeze({status:'HOLD',activate:async()=> 'HOLD',deactivate:()=>{}});
 if(!root||root.id!=='region-box'||!Array.isArray(characters)||!characters.length||characters.length>64)throw Error('LEGION_MOUNT_HOLD');
 const reader=createReader({enabled:true,approvals,characters,clock});
 const view=createView(root,{labels,clock});const binding=createBinding(reader,view,{clock});
 // React only to region-box visibility; no GLOBAL requests, no event binding outside root.
 const observer=new MutationObserver(()=>{if(root.hidden)binding.deactivate();});observer.observe(root,{attributes:true,attributeFilter:['hidden']});
 return Object.freeze({status:'READY_REVIEW_ONLY',async activate(selection,opts={}){
   if(root.hidden||selection?.axis!=='game_region'){binding.deactivate();return 'HOLD';}
   return binding.activate(selection,{visible:true,refresh:opts.refresh===true,matchPage:opts.matchPage});
 },deactivate(){binding.deactivate();},dispose(){observer.disconnect();binding.deactivate();}});
}
