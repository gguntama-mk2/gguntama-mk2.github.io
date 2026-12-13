const PTCalendarModel40=(()=>{
'use strict';
const safeUrl=s=>{try{const u=new URL(s);return u.protocol==='https:'?u.href:null;}catch(_){return null;}};
function validDate(s){if(typeof s!=='string'||!/^20\d\d-\d\d-\d\d$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;}
function valid(e){if(!e||typeof e.name!=='string'||!validDate(e.start_date))return false;const end=e.end_date==null||e.end_date===''?e.start_date:e.end_date;return validDate(end)&&end>=e.start_date;}
function ptAutoKey(v){try{const u=new URL(v);return u.protocol==='https:'&&['start.gg','www.start.gg'].includes(u.hostname)&&!u.port&&!u.username&&!u.password?u.pathname.replace(/^\/+|\/+$/g,'').toLowerCase():'';}catch(_){return '';}}
function ptAutoNorm(v){return typeof v==='string'?v.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase():'';}
function ptAutoMerge(manual,auto){
  const ids=new Set(),eventIds=new Set(),tournamentIds=new Set(),urls=new Set(),names=new Set(),out=manual.slice();
  for(const m of manual){ids.add(String(m.id));if(m.startgg_event_id)eventIds.add(String(m.startgg_event_id));if(m.startgg_tournament_id)tournamentIds.add(String(m.startgg_tournament_id));const u=ptAutoKey(m.source_url||m.source);if(u)urls.add(u);const n=ptAutoNorm(m.name);if(n)names.add(n);}
  for(const e of auto){
    if(e?.source_kind==='published_history'){
      if(e.status!=='completed'||e.game!=='TEKKEN 8'||!valid(e)||!/^hist-[a-f0-9]{24}$/.test(e.id)||!safeUrl(e.source_url)||ids.has(e.id)||names.has(ptAutoNorm(e.name)))continue;
      ids.add(e.id);out.push(e);continue;
    }
    if(!e||e.source_kind!=='startgg_auto'||!['scheduled','completed'].includes(e.status)||e.game!=='TEKKEN 8'||!valid(e)||!/^sgg-auto-[1-9][0-9]{0,19}$/.test(e.id)||String(e.id)!=='sgg-auto-'+String(e.startgg_event_id)||!/^tournament\/[a-z0-9][a-z0-9-]{0,99}\/event\/[a-z0-9][a-z0-9-]{0,99}$/.test(ptAutoKey(e.source_url))||ids.has(e.id))continue;const ep=ptAutoKey(e.source_url),tp=ep.split('/event/')[0];if(eventIds.has(String(e.startgg_event_id))||tournamentIds.has(String(e.startgg_tournament_id))||urls.has(ep)||urls.has(tp)||names.has(ptAutoNorm(e.name))||names.has(ptAutoNorm(e.name.split(' / ')[0])))continue;ids.add(e.id);eventIds.add(String(e.startgg_event_id));urls.add(ep);out.push(e);}return out;
}
function overlap(e,d){return e.start_date<=d&&(e.end_date||e.start_date)>=d;}
function ptStartggEventUrl(v){try{const u=new URL(v);if(u.protocol!=='https:'||!['start.gg','www.start.gg'].includes(u.hostname)||u.port||u.username||u.password)return null;const p=u.pathname.replace(/\/$/,'');if(!/^\/tournament\/[a-z0-9][a-z0-9-]{0,99}\/event\/[a-z0-9][a-z0-9-]{0,99}$/i.test(p))return null;return 'https://www.start.gg'+p;}catch(_){return null;}}
function ptInMonth(e,prefix){return e.start_date.slice(0,7)<=prefix&&(e.end_date||e.start_date).slice(0,7)>=prefix;}
return Object.freeze({safeUrl,valid,ptAutoKey,ptAutoNorm,ptAutoMerge,overlap,ptStartggEventUrl,ptInMonth});
})();
