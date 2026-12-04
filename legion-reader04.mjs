// NORUN: no automatic mount, fetch, localStorage, or publication.
// Only an independently approved PUBLIC projection may be accepted. Never pass private archives.
const MAX = 1024 * 1024, DAY = 86400000, CACHE_LIMIT = 3, TTL = 60000;
const AXES = new Set(['game_region','wavu_region','verified_country']);
const HOLD = () => { throw new Error('LEGION_INPUT_HOLD'); };
const need = x => { if (!x) HOLD(); };
const exact = (x, ks) => need(x !== null && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).length === ks.length && ks.every(k=>Object.prototype.hasOwnProperty.call(x,k)));
const count = (x, min=0, max=180000000) => need(Number.isSafeInteger(x) && x>=min && x<=max);
const token = x => need(typeof x==='string' && /^[A-Za-z0-9_-]{1,64}$/.test(x));
const sha = x => need(typeof x==='string' && /^[a-f0-9]{64}$/.test(x));
const instant = x => {need(typeof x==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(x));const n=Date.parse(x);need(Number.isFinite(n)&&new Date(n).toISOString().replace('.000Z','Z')===x);return n;};
const key = s => {exact(s,['axis','scope','days','patch','end']);need(AXES.has(s.axis));token(s.scope);need(typeof s.patch==='string' && /^[A-Za-z0-9_.-]{1,64}$/.test(s.patch));need([1,7,30,90].includes(s.days));instant(s.end);return JSON.stringify([s.axis,s.scope,s.days,s.patch,s.end]);};
const freeze = x => {if(x && typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
const toHex = b => Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
// Receipt is an external trust boundary, not a signature or evidence of permission by itself.
function receipt(r,s,now) {
 exact(r,['selection','path','sha256','approved_until','definition_sha256','release']);
 need(key(r.selection)===key(s));sha(r.sha256);sha(r.definition_sha256);token(r.release);
 need(r.path===`/data/legion-approved/${r.sha256}.json`);need(instant(r.approved_until)>now);
 return r;
}
export async function validatePublic(bytes,r,s,characters,now=Date.now(),cryptoProvider=globalThis.crypto){
 receipt(r,s,now);need(bytes instanceof Uint8Array && bytes.byteLength>0 && bytes.byteLength<=MAX);need(cryptoProvider?.subtle);
 // Copy before awaiting digest: caller-owned buffers/receipts cannot change the verified input.
 r=JSON.parse(JSON.stringify(r));s=JSON.parse(JSON.stringify(s));receipt(r,s,now);
 bytes=new Uint8Array(bytes);
 need(characters instanceof Set && characters.size<=64);characters=new Set(characters);
 need(toHex(await cryptoProvider.subtle.digest('SHA-256',bytes))===r.sha256);
 const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 // Strict allowlist rejects all Data05/Advance01/Advance03 private schemas, unknown fields, and individual rows.
 exact(p,['schema','publication','selection','definition_sha256','status','windows','minimum','total','characters','matchups']);
 need(p.schema==='pt-legion-public-online/1' && p.publication==='APPROVED' && key(p.selection)===key(s) && p.definition_sha256===r.definition_sha256);
 count(p.windows,0,s.days);count(p.minimum,30,10000);
 need(['OBSERVED','PARTIAL','UNMEASURED','NO_OBSERVATION'].includes(p.status));
 need(Array.isArray(p.characters)&&p.characters.length<=64&&Array.isArray(p.matchups)&&p.matchups.length<=4096);
 if(p.status!=='OBSERVED'){
   need(p.total===null&&p.characters.length===0&&p.matchups.length===0);
   need(p.status==='UNMEASURED'?p.windows===0:p.status==='PARTIAL'?p.windows>0&&p.windows<s.days:p.windows===s.days);
   return freeze(p);
 }
 need(p.windows===s.days);exact(p.total,['wins','losses']);count(p.total.wins);count(p.total.losses);const total=p.total.wins+p.total.losses;count(total,1);
 // Whole aggregate is withheld if any displayed nonzero cell is below the approved minimum.
 // The producer must separately review disclosure risks; threshold alone is not permission.
 const byChar=new Map(), sum=new Map(), pairs=new Map(); let w=0,l=0;
 need(characters instanceof Set && characters.size<=64);
 for(const c of p.characters){exact(c,['id','wins','losses']);need(characters.has(c.id)&&!byChar.has(c.id));count(c.wins);count(c.losses);count(c.wins+c.losses,p.minimum);byChar.set(c.id,c);sum.set(c.id,[0,0]);w+=c.wins;l+=c.losses;}
 need(w===p.total.wins&&l===p.total.losses);
 for(const m of p.matchups){exact(m,['own','opponent','wins','losses']);need(byChar.has(m.own)&&characters.has(m.opponent));const k=JSON.stringify([m.own,m.opponent]);need(!pairs.has(k));pairs.set(k,true);count(m.wins);count(m.losses);count(m.wins+m.losses,p.minimum);const a=sum.get(m.own);a[0]+=m.wins;a[1]+=m.losses;}
 for(const [id,c] of byChar){const a=sum.get(id);need(a[0]===c.wins&&a[1]===c.losses);}
 return freeze(p);
}
// Explicit future same-origin reader; no call unless caller enables the approved reader.
export async function readSameOrigin(path,signal){
 need(/^\/data\/legion-approved\/[a-f0-9]{64}\.json$/.test(path));
 const origin=globalThis.location?.origin;need(typeof origin==='string'&&origin.startsWith('https://'));
 const url=new URL(path,origin);const response=await fetch(url,{signal,credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'});
 need(response.ok&&response.url===url.href&&/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||''));
 const len=response.headers.get('content-length');if(len!==null)need(/^\d+$/.test(len)&&Number(len)<=MAX);
 need(response.body?.getReader);const rd=response.body.getReader();const chunks=[];let size=0;
 try{while(true){const {value,done}=await rd.read();if(done)break;size+=value.byteLength;need(size<=MAX);chunks.push(value);}}finally{await rd.cancel().catch(()=>{});rd.releaseLock();}
 const out=new Uint8Array(size);let pos=0;for(const c of chunks){out.set(c,pos);pos+=c.byteLength;}return out;
}
// No global state, no persistent cache. Cache only matching approved digest and selection.
export function createReader({enabled=false, approvals=()=>null, read=readSameOrigin, characters=[], clock=Date.now, cryptoProvider=globalThis.crypto}={}){
 const known=new Set(characters);const cache=new Map();let epoch=0, controller=null;
 function close(){epoch++;controller?.abort();controller=null;cache.clear();}
 function cancel(){epoch++;controller?.abort();controller=null;}
 async function select(selection,{visible=false,refresh=false}={}){
   cancel();const mine=epoch;let prior=null,r,s,k;
   if(!enabled||!visible)return {status:'HOLD',data:null};
   try{s=JSON.parse(JSON.stringify(selection));k=key(s);const now=clock();r=receipt(approvals(s),s,now);r=JSON.parse(JSON.stringify(r));
     const cacheKey=JSON.stringify([k,r.sha256,r.definition_sha256,r.release,r.approved_until]);
     prior=cache.get(cacheKey)||null;
     if(prior&&now<prior.until&&!refresh)return {status:'CACHED',data:prior.data,validUntil:prior.until};
     const c=new AbortController();controller=c;let timer, onAbort;
     // Race the full read+validation, even if a custom reader never honors abort.
     const interrupted=new Promise((_,reject)=>{onAbort=()=>reject(new Error('LEGION_ABORTED'));c.signal.addEventListener('abort',onAbort,{once:true});timer=setTimeout(()=>c.abort(),8000);});
     try{const data=await Promise.race([interrupted,(async()=>{const b=await read(r.path,c.signal);need(!c.signal.aborted);return validatePublic(b,r,s,known,clock(),cryptoProvider);})()]);
       need(!c.signal.aborted);if(mine!==epoch)return {status:'CANCELLED',data:null};
       const current=receipt(approvals(s),s,clock());need(JSON.stringify(current)===JSON.stringify(r));
       const until=Math.min(clock()+TTL,instant(r.approved_until));cache.set(cacheKey,{data,until});while(cache.size>CACHE_LIMIT)cache.delete(cache.keys().next().value);
       return {status:data.status,data,validUntil:until};
     }finally{clearTimeout(timer);c.signal.removeEventListener('abort',onAbort);if(controller===c)controller=null;}
   }catch{
     if(mine!==epoch)return {status:'CANCELLED',data:null};
     // Only retain a previously validated same-selection, same-release value while approval AND cache TTL are valid.
     try{if(prior&&clock()<prior.until&&JSON.stringify(receipt(approvals(s),s,clock()))===JSON.stringify(r))return {status:'RETAINED_ERROR',data:prior.data,validUntil:prior.until};}catch{}
     return {status:'HOLD',data:null};
   }
 }
 return Object.freeze({select,cancel,close});
}
