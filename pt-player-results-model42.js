const PTPlayerResults42=(()=>{
'use strict';
function safeEventIdentity(url){
  try{
    const u=new URL(url);
    if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
    const host=u.hostname.replace(/^www\./,'');
    const path=u.pathname.toLowerCase().replace(/\/$/,'');
    if(host==='start.gg'){const event=path.match(/^\/tournament\/[^/]+\/event\/[^/]+(?=\/|$)/);return event?host+event[0]:'';}
    if(host==='esportsearnings.com')return path.match(/^\/tournaments\/\d+/)?.[0]||'';
    if(host==='challonge.com'&&/^\/[^/]+(?:\/standings)?$/.test(path))return host+path.replace(/\/standings$/,'');
  }catch(_){}
  return '';
}
function buildResultIndex(groups,linkedPlayer,byId){
  const trimmed=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const index=new Map();
  for(const [kind,list] of groups){
    for(const t of list){
      const ranked=new Map();
      for(const row of t.placements||[]){
        const pid=linkedPlayer(kind,t,row);
        if(!pid||!byId.has(pid))continue;
        const rank=row.rank, end=row.rankEnd??rank;
        const previous=ranked.get(pid);
        const valid=Number.isSafeInteger(rank)&&rank>=1&&Number.isSafeInteger(end)&&end>=rank;
        if(!valid||previous===null||(previous&&(previous.rank!==rank||previous.end!==end)))ranked.set(pid,null);
        else if(!previous)ranked.set(pid,{rank,end});
      }
      if(!ranked.size)continue;
      const when=typeof t.date==='string'?t.date:'', label=trimmed(t.name);
      const dateName=when&&label?label+'|'+when:'';
      const keys=[t.identity,t.source,...(t.sources||[])].map(safeEventIdentity).filter(Boolean);
      for(const [pid,rankedRow] of ranked){
        if(!rankedRow)continue;
        if(!index.has(pid))index.set(pid,{ids:new Set(),names:new Set(),results:[]});
        const seen=index.get(pid);
        if(keys.some(key=>seen.ids.has(key))||(dateName&&seen.names.has(dateName)))continue;
        keys.forEach(key=>seen.ids.add(key));
        if(dateName)seen.names.add(dateName);
        seen.results.push({t,r:rankedRow.rank,end:rankedRow.end,kind,when});
      }
    }
  }
  for(const [id,state] of index)index.set(id,state.results.sort((a,b)=>b.when.localeCompare(a.when)||a.t.name.localeCompare(b.t.name,'ja')));
  return index;
}
return Object.freeze({safeEventIdentity,buildResultIndex});
})();
