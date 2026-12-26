'use strict';
/* Read-only public snapshot; independent from Twitch polling and history. */
(()=>{
 const TTL=600,INTERVAL=300000,MAX=512*1024,ENDPOINT='https://api.project-t-god.com/api/live/v2/youtube/streams';
 const validTime=x=>Number.isSafeInteger(x)&&x>=0;
 function parse(d,now){
  if(!d||d.schema!=='pt-youtube-live-display/2'||d.published!==true||!validTime(d.checked_at)||!validTime(d.observed_at)||Math.abs(now-d.checked_at)>TTL||d.observed_at>d.checked_at||d.checked_at-d.observed_at>=TTL||!Array.isArray(d.items)||d.items.length>150)throw Error('snapshot');
  const seen=new Set();
  const rows=d.items.map(r=>{
   if(!r||r.provider!=='youtube'||r.status!=='LIVE'||typeof r.provider_stream_id!=='string'||!/^[A-Za-z0-9_-]{11}$/.test(r.provider_stream_id)||seen.has(r.provider_stream_id)||r.official_url!=='https://www.youtube.com/watch?v='+r.provider_stream_id||r.checked_at!==d.observed_at||!['reviewed_video','title_match_unverified'].includes(r.game_evidence)||typeof r.display_name!=='string'||r.display_name.length>200||typeof r.title!=='string'||r.title.length>1000||!(r.viewer_count===null||validTime(r.viewer_count))||!(r.started_at===null||(validTime(r.started_at)&&r.started_at<=r.checked_at))||!(r.language===null||(typeof r.language==='string'&&r.language.length<=20)))throw Error('row');
   seen.add(r.provider_stream_id);
   return {...r,thumbnail_url:thumbnail(r.thumbnail_url)};
  });
  return {stamp:d.observed_at,served:d.checked_at,rows};
 }
 function thumbnail(u){
  if(typeof u!=='string'||u.length>2000||/[\s\\]/.test(u))return null;
  try{const p=new URL(u);return p.protocol==='https:'&&['i.ytimg.com','img.youtube.com'].includes(p.hostname)&&!p.port&&!p.username&&!p.password&&!p.hash?u:null;}catch(_){return null;}
 }
 async function bounded(response){
  if(response.status!==200||!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||'')||!response.body)throw Error('response');
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let bytes=0,body='';
  try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX)throw Error('capacity');body+=decoder.decode(value,{stream:true});}return JSON.parse(body+decoder.decode());}
  finally{try{await reader.cancel();}catch(_){}reader.releaseLock();}
 }
 function create({enabled,onChange,fetcher=fetch,mono=()=>performance.now(),wall=()=>Date.now(),hidden=()=>document.hidden}){
  let data=null,origin=0,loading=false,next=0,highestStamp=-1,lastServed=-1,version=0,lastWall=wall(),lastMono=mono(),retired=false,membership=null;
  const fresh=()=>!!data&&mono()-origin<TTL*1000;
  function clear(){if(data){data=null;version++;onChange();}}
  function checkClock(){const w=wall(),m=mono();if(w-lastWall-(m-lastMono)>2000||w<lastWall){retired=true;clear();}lastWall=w;lastMono=m;}
  function canRefresh(){return enabled&&!hidden()&&!loading&&mono()>=next;}
  async function load(){
   checkClock();if(!canRefresh())return;
   const started=mono(),startedWall=wall();next=started+INTERVAL;loading=true;
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
   try{
    const response=await fetcher(ENDPOINT,{method:'GET',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});
    const p=parse(await bounded(response),Math.floor(wall()/1000));
    if(controller.signal.aborted||wall()-startedWall-(mono()-started)>2000)throw Error('resume');
    const key=JSON.stringify(p.rows.map(r=>[r.provider_stream_id,r.game_evidence]).sort());
    if(p.stamp<highestStamp||p.served<lastServed||p.stamp===highestStamp&&(retired||key!==membership))throw Error('replay');
    const candidate=started-(p.served-p.stamp)*1000;
    if(p.stamp===highestStamp)origin=Math.min(origin,candidate);else origin=candidate;
    if(mono()-origin>=TTL*1000)throw Error('expired');
    highestStamp=p.stamp;lastServed=p.served;membership=key;retired=false;data=p;version++;
   }catch(_){data=null;version++;}
   finally{clearTimeout(timer);loading=false;onChange();}
  }
  function tick(active){checkClock();if(data&&!fresh()){retired=true;clear();}if(active)void load();}
  return {enabled,load,tick,canRefresh,available:fresh,rows:()=>fresh()?data.rows:[],stamp:()=>fresh()?data.stamp:null,generation:()=>version};
 }
 const api={parse,thumbnail,bounded,create};
 if(typeof module==='object'&&module.exports)module.exports=api;
 else window.PTYoutubeLive02=api;
})();
