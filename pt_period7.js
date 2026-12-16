/* PROJECT T: isolated seven-period calendar planner. No network or production writes. */
'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PT_PERIOD7=api;})(typeof globalThis==='object'?globalThis:this,function(){
const PERIODS=Object.freeze(['day','week','month','year','last7','last30','last365','range']);
function parseDate(s){if(typeof s!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s))throw Error('INVALID_DATE');const d=new Date(s+'T00:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==s)throw Error('INVALID_DATE');return d;}
function iso(d){return d.toISOString().slice(0,10)}
function shift(s,n){const d=parseDate(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)}
function daysBetween(a,b){return Math.round((parseDate(b)-parseDate(a))/86400000)+1}
function plan(kind,{latest,day,month,year,week,from,to}={}){
 if(!PERIODS.includes(kind))throw Error('INVALID_PERIOD');parseDate(latest);
 let start,end;
 if(kind==='day'){start=end=day||latest;parseDate(start)}
 else if(kind==='range'){start=from;end=to;parseDate(start);parseDate(end);if(start>end)throw Error('REVERSED_RANGE');if(end>latest)throw Error('FUTURE_RANGE');if(daysBetween(start,end)>3660)throw Error('RANGE_LIMIT_3660');}
 else if(kind==='week'){const m=month||latest.slice(0,7);if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(m))throw Error('INVALID_MONTH');const w=Number(week||1);if(!Number.isInteger(w)||w<1||w>5)throw Error('INVALID_WEEK');start=m+'-'+String((w-1)*7+1).padStart(2,'0');const monthLast=iso(new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)));if(start>monthLast)throw Error('WEEK_OUT_OF_MONTH');end=shift(start,6);if(end>monthLast)end=monthLast;}
 else if(kind==='month'){const m=month||latest.slice(0,7);if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(m))throw Error('INVALID_MONTH');start=m+'-01';end=iso(new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)));}
 else if(kind==='year'){const y=year===undefined?+latest.slice(0,4):Number(year);if(!Number.isInteger(y)||y<2000||y>9999)throw Error('INVALID_YEAR');start=y+'-01-01';end=y+'-12-31';}
 else{const n={last7:7,last30:30,last365:365}[kind];end=latest;start=shift(latest,1-n);}
 if(start>latest)throw Error('FUTURE_PERIOD');const effectiveEnd=end>latest?latest:end;
 return Object.freeze({kind,start,end,effectiveEnd,requestedDays:daysBetween(start,end),elapsedDays:daysBetween(start,effectiveEnd),partial:end>latest});
}
function coverage(period,availableDates){const unique=new Set(availableDates);for(const d of unique)parseDate(d);const present=[],missing=[];for(let d=period.start;d<=period.effectiveEnd;d=shift(d,1))(unique.has(d)?present:missing).push(d);return {availableDays:present.length,missingDays:missing,availableDates:present,elapsedDays:period.elapsedDays,complete:missing.length===0&&!period.partial};}
return Object.freeze({PERIODS,plan,coverage,shift});
});
