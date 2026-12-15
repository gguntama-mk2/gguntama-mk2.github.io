const PTAnalyticsRankModel43=(()=>{
'use strict';
const rankMetric=(rows,sample_count,status='NOT_PROVIDED')=>({
    rows,sample_count,status:rows.length?'AVAILABLE_AGGREGATE':status,
  });
  
function rankAggregate(scope,source,extension,ranks,minimum,unavailable='NOT_PROVIDED',includeMatchup=true){
    const selected=new Set(ranks),raw=scope.metrics;
    // Player counts are last-observed ranks, separate from the rank at each match.
    const distribution=rankMetric(raw.rank.rows.filter(row=>selected.has(row.id)),raw.rank.sample_count);
    const empty=status=>({metrics:{rank:distribution,usage:rankMetric([],0,status),win:rankMetric([],0,status),
      matchup:rankMetric([],0,status)},denominator:null,extension:null});
    if(!extension)return empty(source?.character_detail?'UNVERIFIED':unavailable);
    if(!['AVAILABLE','MATCHUP_LIMIT_REACHED','MATCHUP_SIZE_LIMIT'].includes(extension.status))return empty('NOT_PROVIDED');

    const {rt,rankSum,byChar,byRankPair,totals}=extension;
    const recordedSides=[...rt.values()].reduce((sum,count)=>sum+count,0);
    const allRanksKnown=recordedSides===source.metrics.usage.sample_count;
    const denominator=ranks.every(rank=>rt.has(rank)||allRanksKnown)?
      ranks.reduce((sum,rank)=>sum+(rt.get(rank)||0),0):null;
    const usage=[],win=[],matchup=[];
    for(const [id,allRows] of byChar){
      const indexed=new Map(allRows.map(([rank,wins,losses])=>[rank,[wins,losses]]));
      const rows=allRows.filter(([rank])=>selected.has(rank));
      if(!rows.length)continue;
      const wins=rows.reduce((sum,row)=>sum+row[1],0);
      const losses=rows.reduce((sum,row)=>sum+row[2],0);
      const count=wins+losses;
      const characterComplete=allRows.reduce((sum,row)=>sum+row[1]+row[2],0)===totals.get(id).reduce((a,b)=>a+b);
      const partial=!characterComplete&&ranks.some(rank=>
        !indexed.has(rank)&&!(rt.has(rank)?(rankSum.get(rank)||0)===rt.get(rank):allRanksKnown));
      if(count>=minimum){
        if(denominator!==null&&denominator>=minimum)usage.push({id,count,share:count/denominator,partial});
        win.push({id,denominator:count,wins,losses,win_rate:wins/count,partial});
      }
      if(!includeMatchup||extension.status!=='AVAILABLE')continue;
      const opponents=new Map(),residualRanks=new Set();
      for(const [rank,w,l] of rows){
        const matches=byRankPair.get(JSON.stringify([id,rank]))||[];
        if(matches.reduce((sum,row)=>sum+row[1]+row[2],0)<w+l)residualRanks.add(rank);
        for(const [opponent,won,lost] of matches){
          if(!opponents.has(opponent))opponents.set(opponent,{wins:0,losses:0,ranks:new Set()});
          const item=opponents.get(opponent);
          item.wins+=won;item.losses+=lost;item.ranks.add(rank);
        }
      }
      for(const [opponent,item] of opponents){
        const n=item.wins+item.losses;
        if(n<minimum)continue;
        const incomplete=partial||[...residualRanks].some(rank=>!item.ranks.has(rank));
        matchup.push({id:[id,opponent],denominator:n,wins:item.wins,losses:item.losses,
          win_rate:item.wins/n,partial:incomplete});
      }
    }
    const maximumPossible=ranks.reduce((total,rank)=>total+(rt.get(rank)||0),0)+source.metrics.usage.sample_count-recordedSides;
    const status=denominator===null&&maximumPossible>=minimum?'NOT_PROVIDED':'INSUFFICIENT_SAMPLE';
    return {denominator,extension,metrics:{rank:distribution,usage:rankMetric(usage,denominator,status),
      win:rankMetric(win,denominator,status),matchup:rankMetric(matchup,denominator,
        extension.status==='AVAILABLE'?status:'NOT_PROVIDED')}};
  }

  
function rankPeriodMatches(scope,sources){
  const days=scope.periodDays;
  if(!Array.isArray(days)||!days.length||new Set(days).size!==days.length||sources.length!==days.length)return false;
  const seen=new Set();
  for(const {day,source} of sources){
    if(!days.includes(day)||seen.has(day)||!source||!['patch','region','rank_scope'].every(k=>source.scope[k]===scope.scope[k])||source.scope.period_end!==day+'T13:20:00Z')return false;
    seen.add(day);
  }
  for(const key of ['rank','usage','win','matchup']){
    const target=scope.metrics[key],dist=key==='rank'||key==='usage',counts=new Map();let sample=0;
    if(!target)return false;
    for(const {source} of sources){
      const metric=source.metrics[key];if(!metric||!Number.isSafeInteger(metric.sample_count))return false;sample+=metric.sample_count;
      for(const row of metric.rows){const id=JSON.stringify(row.id),n=dist?row.count:row.denominator,w=dist?0:Math.round(n*row.win_rate);if(!Number.isSafeInteger(n)||n<0||(!dist&&(!Number.isFinite(row.win_rate)||Math.abs(w/n-row.win_rate)>1e-8)))return false;const a=counts.get(id)||[0,0];a[0]+=n;a[1]+=w;counts.set(id,a);}
    }
    if(sample!==target.sample_count||counts.size!==target.rows.length)return false;
    const targetSeen=new Set();
    for(const row of target.rows){const id=JSON.stringify(row.id),n=dist?row.count:row.denominator,v=counts.get(id);if(targetSeen.has(id)||!v||v[0]!==n||(!dist&&Math.abs(v[1]/n-row.win_rate)>1e-8))return false;targetSeen.add(id);}
  }
  return true;
}
  function rankPeriodMerge(scope,views,ranks,minimum){
  const metric=(rows,sample_count,status='NOT_PROVIDED')=>({rows,sample_count,status:rows.length?'AVAILABLE_AGGREGATE':status});
  const distribution=metric(scope.metrics.rank.rows.filter(row=>ranks.includes(row.id)),scope.metrics.rank.sample_count);
  if(!views.length||views.some(v=>!v?.extension))return {denominator:null,extension:null,metrics:{rank:distribution,usage:metric([],0),win:metric([],0),matchup:metric([],0)}};
  const known=views.every(v=>Number.isSafeInteger(v.denominator)&&v.denominator>=0),denominator=known?views.reduce((sum,v)=>sum+v.denominator,0):null;
  function collect(key){
    const rows=new Map();for(const view of views)for(const r of view.metrics[key].rows){const k=JSON.stringify(r.id),v=rows.get(k)||{id:r.id,n:0,wins:0,losses:0,days:0,partial:false};v.n+=key==='usage'?r.count:r.denominator;v.wins+=r.wins||0;v.losses+=r.losses||0;v.days++;v.partial=v.partial||!!r.partial;rows.set(k,v);}
    return [...rows.values()].filter(v=>v.n>=minimum).map(v=>key==='usage'?{id:v.id,count:v.n,share:v.n/denominator,partial:v.partial||v.days!==views.length}:{id:v.id,denominator:v.n,wins:v.wins,losses:v.losses,win_rate:v.wins/v.n,partial:v.partial||v.days!==views.length});
  }
  const matchupReady=views.every(v=>v.extension.status==='AVAILABLE');
  const usage=known&&denominator>=minimum?collect('usage'):[],win=collect('win'),matchup=matchupReady?collect('matchup'):[];
  const status=known&&denominator<minimum?'INSUFFICIENT_SAMPLE':'NOT_PROVIDED';
  return {denominator,extension:{status:matchupReady?'AVAILABLE':'MATCHUP_LIMIT_REACHED'},metrics:{rank:distribution,usage:metric(usage,denominator,status),win:metric(win,denominator,status),matchup:metric(matchup,denominator,matchupReady?status:'NOT_PROVIDED')}};
}
  // Incremental mobile merge: keep one day's result at a time, not a year's matchup arrays.
  function rankPeriodMergeStreaming(scope,views,ranks,minimum){
    const metric=(rows,sample_count,status='NOT_PROVIDED')=>({rows,sample_count,status:rows.length?'AVAILABLE_AGGREGATE':status});
    const distribution=metric(scope.metrics.rank.rows.filter(row=>ranks.includes(row.id)),scope.metrics.rank.sample_count);
    const empty=()=>({denominator:null,extension:null,metrics:{rank:distribution,usage:metric([],0),win:metric([],0),matchup:metric([],0)}});
    const keys=['usage','win','matchup'],maps=Object.fromEntries(keys.map(k=>[k,new Map()]));
    let count=0,denominator=0,known=true,matchupReady=true;
    for(const view of views){
      if(!view?.extension)return empty();
      count++;
      if(!Number.isSafeInteger(view.denominator)||view.denominator<0)known=false;else denominator+=view.denominator;
      if(view.extension.status!=='AVAILABLE'){matchupReady=false;maps.matchup.clear();}
      for(const key of keys){
        if(key==='matchup'&&!matchupReady)continue;
        for(const r of view.metrics[key].rows){const k=JSON.stringify(r.id),v=maps[key].get(k)||{id:r.id,n:0,wins:0,losses:0,days:0,partial:false};v.n+=key==='usage'?r.count:r.denominator;v.wins+=r.wins||0;v.losses+=r.losses||0;v.days++;v.partial=v.partial||!!r.partial;maps[key].set(k,v);}
      }
    }
    if(!count)return empty();
    if(!known)denominator=null;
    const collect=key=>[...maps[key].values()].filter(v=>v.n>=minimum).map(v=>key==='usage'?{id:v.id,count:v.n,share:v.n/denominator,partial:v.partial||v.days!==count}:{id:v.id,denominator:v.n,wins:v.wins,losses:v.losses,win_rate:v.wins/v.n,partial:v.partial||v.days!==count});
    const usage=known&&denominator>=minimum?collect('usage'):[],win=collect('win'),matchup=matchupReady?collect('matchup'):[];
    const status=known&&denominator<minimum?'INSUFFICIENT_SAMPLE':'NOT_PROVIDED';
    return {denominator,extension:{status:matchupReady?'AVAILABLE':'MATCHUP_LIMIT_REACHED'},metrics:{rank:distribution,usage:metric(usage,denominator,status),win:metric(win,denominator,status),matchup:metric(matchup,denominator,matchupReady?status:'NOT_PROVIDED')}};
  }
  
return Object.freeze({rankMetric,rankAggregate,rankPeriodMatches,rankPeriodMerge,rankPeriodMergeStreaming});
})();
