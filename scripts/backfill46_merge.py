#!/usr/bin/env python3
"""Merge published daily compact periods into immutable historical generations.
No Wavu API calls. Intended to run after normal period publishing.
"""
import datetime as dt, hashlib, json, pathlib, sys, zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
H=ROOT/'wavu/history32'; LIVE=ROOT/'wavu/periods'; SEED=H/'source-days.zip'
BF=H/'backfill'; BF_MANIFEST_SHA='69a2d1326e9863dd4f3515eca07a2cb46b6698e5be69f13e6229f288340bad90'
KINDS={'day':1,'week':7,'month':30,'year':365}
NOTE='日別公開対象行のみ合算。未掲載行は0とみなさない。段位は日別観測人日の合計で、期間内のユニーク人数ではない。勝率は掲載済み行の勝敗母数で加重。'
def enc(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'))+'\n').encode()
def sha(x):return hashlib.sha256(x).hexdigest()
def check(ok,msg):
 if not ok:raise RuntimeError(msg)
def load(p):return json.loads(p.read_bytes())
def validate_day(doc,day):
 check(doc.get('schema')=='project-t-period-compact/1' and doc.get('period')=='day' and doc.get('last_day_jst')==day and doc.get('first_day_jst')==day and doc.get('available_days')==1 and doc.get('requested_days')==1 and doc.get('match_count',0)>0,'INVALID_DAY_'+day)
 check(len(doc['scopes'])>0 and len(doc['scopes'])<=8,'INVALID_SCOPES_'+day)
 for s in doc['scopes']:
  check(s['days']==[day] and set(s['metrics'])=={'rank','usage','win','matchup'},'INVALID_METRICS_'+day)
  for k,m in s['metrics'].items():
   check(m['sample_count']>0 and len(m['rows'])>0,'EMPTY_METRIC_'+day+'_'+k)
   for row in m['rows']:
    check(len(row)==(3 if k in ('rank','usage') else 4) and row[1]==1 and row[2]>=0 and (len(row)==3 or 0<=row[3]<=row[2]),'INVALID_ROW_'+day)
def aggregate(daydocs,anchor,kind,n):
 first=dt.date.fromisoformat(anchor)-dt.timedelta(days=n-1)
 cal=[(first+dt.timedelta(days=i)).isoformat() for i in range(n)]
 present=[d for d in cal if d in daydocs]; groups={}
 for day in present:
  for s in daydocs[day]['scopes']:
   p=s['patch'];g=groups.setdefault(p,{'days':[],'metrics':{k:{'sample_count':0,'rows':{}} for k in ('rank','usage','win','matchup')}})
   g['days'].append(day)
   for k,m in s['metrics'].items():
    q=g['metrics'][k];q['sample_count']+=m['sample_count']
    for r in m['rows']:
     key=json.dumps(r[0],ensure_ascii=False,separators=(',',':'))
     a=q['rows'].setdefault(key,[r[0],0,0] if len(r)==3 else [r[0],0,0,0]);a[1]+=r[1];a[2]+=r[2]
     if len(r)==4:a[3]+=r[3]
 scopes=[]
 for p,g in sorted(groups.items()):
  metrics={}
  for k,q in g['metrics'].items():
   metrics[k]={'sample_count':q['sample_count'],'rows':[q['rows'][key] for key in sorted(q['rows'])]}
  scopes.append({'days':g['days'],'metrics':metrics,'patch':p})
 return {'available_days':len(present),'coverage_complete':len(present)==n,'day_boundary_jst':'22:20','first_day_jst':first.isoformat(),'last_day_jst':anchor,'match_count':sum(daydocs[d]['match_count'] for d in present),'missing_days':[d for d in cal if d not in daydocs],'note':NOTE,'period':kind,'requested_days':n,'schema':'project-t-period-compact/1','scopes':scopes}
def verify_generation04(docs,anchor,gen):
 check(isinstance(gen,str) and len(gen)==64 and all(x in '0123456789abcdef' for x in gen),'BASE_GENERATION_ID')
 folder=H/'generations'/gen;mp=folder/'manifest.json';raw=mp.read_bytes()
 check(sha(raw)==gen,'BASE_MANIFEST_HASH');m=json.loads(raw)
 check(m.get('schema')=='project-t-period-generation/1' and m.get('as_of')==anchor and set(m.get('files',{}))=={k+'.json' for k in KINDS},'BASE_MANIFEST_SCOPE')
 for k,n in KINDS.items():
  name=k+'.json';b=(folder/name).read_bytes()
  check(m['files'][name]=={'bytes':len(b),'sha256':sha(b)},'BASE_FILE_HASH')
  check(enc(aggregate(docs,anchor,k,n))==b,'BASE_REBUILD_MISMATCH')
def load_backfill(base):
 """Windows Backfill05 completed days (independently verified). Exact manifest pin; no raw replays.
 Returns batches (list of {day:doc}); every file is hash-pinned, validated, and disjoint from base days."""
 mp=BF/'manifest.json'
 if not mp.exists():return []
 raw=mp.read_bytes();check(sha(raw)==BF_MANIFEST_SHA,'BACKFILL_MANIFEST_PIN');m=json.loads(raw)
 check(m.get('schema')=='project-t-backfill-manifest/1' and isinstance(m.get('batches'),list) and m['batches'],'BACKFILL_MANIFEST_SCHEMA')
 batches=[];seen=set();listed=set()
 for i,bt in enumerate(m['batches'],1):
  check(bt.get('id')==i and isinstance(bt.get('days'),list) and bt['days'],'BACKFILL_BATCH_ID');docs={}
  for row in bt['days']:
   day=row['day'];check(day not in base and day not in seen,'BACKFILL_DUPLICATE_DAY_'+day);seen.add(day)
   check(row.get('windows')==124 and row.get('requests')==124 and len(row.get('source_aggregate_sha256',''))==64,'BACKFILL_SOURCE_EVIDENCE_'+day)
   fp=BF/'days'/(day+'.json');b=fp.read_bytes();check(sha(b)==row['compact_sha256'],'BACKFILL_DAY_HASH_'+day)
   doc=json.loads(b);validate_day(doc,day);check(enc(doc)==b and doc['match_count']==row['match_count'],'BACKFILL_DAY_CONTENT_'+day);docs[day]=doc;listed.add(day+'.json')
  batches.append(docs)
 check({q.name for q in (BF/'days').iterdir()}==listed,'BACKFILL_STRAY_FILES')
 return batches
def gen_blobs(docs,anchor):
 blobs={k+'.json':enc(aggregate(docs,anchor,k,n)) for k,n in KINDS.items()}
 manifest={'as_of':anchor,'files':{name:{'bytes':len(b),'sha256':sha(b)} for name,b in blobs.items()},'schema':'project-t-period-generation/1'}
 return blobs,enc(manifest)
def write_gen(blobs,mb):
 gen=sha(mb);folder=H/'generations'/gen;folder.mkdir(parents=True,exist_ok=True)
 for name,b in blobs.items():
  q=folder/name
  if q.exists():check(q.read_bytes()==b,'GENERATION_COLLISION_'+name)
  else:q.write_bytes(b)
 (folder/'manifest.json').write_bytes(mb);return gen
def level_of(base,batches,anchor,gen):
 """Highest backfill level whose rebuild reproduces this exact published generation (0 = original)."""
 for k in range(len(batches),-1,-1):
  d=dict(base)
  for bt in batches[:k]:d.update(bt)
  try:verify_generation04(d,anchor,gen);return k
  except RuntimeError:pass
 raise RuntimeError('HISTORY_GENERATION_UNVERIFIED_'+anchor)
def publish_recovered_index(docs,live):
 """Expose verified day-only generations not covered by normal or legacy indexes.
 Keep already-published recovered days immutable. No collection or network access."""
 legacy=load(ROOT/'backfill-history/global-2026-12-06-bf28/index.json')
 check(legacy.get('schema')=='project-t-period-index/1' and isinstance(legacy.get('entries'),dict),'RECOVERED_LEGACY_SCHEMA')
 primary=set(live['entries'])|set(legacy['entries'])
 target=H/'recovered-index.json'
 old=load(target) if target.exists() else {'schema':'project-t-period-index/1','entries':{}}
 check(old.get('schema')=='project-t-period-index/1' and isinstance(old.get('entries'),dict),'RECOVERED_INDEX_SCHEMA')
 prior=old['entries']
 check(not prior or old.get('latest')==max(prior),'RECOVERED_INDEX_LATEST')
 check(set(prior)<=set(docs),'RECOVERED_INDEX_REGRESSION')
 wanted=(set(docs)-primary)|set(prior)
 if not wanted:return
 entries={};planned=[]
 for day in sorted(wanted):
  doc=docs[day];validate_day(doc,day);b=enc(doc)
  mb=enc({'as_of':day,'files':{'day.json':{'bytes':len(b),'sha256':sha(b)}},'schema':'project-t-period-generation/1'})
  gen=sha(mb);check(day not in prior or prior[day]==gen,'RECOVERED_DAY_CHANGED_'+day)
  folder=H/'generations'/gen
  for name,raw in [('day.json',b),('manifest.json',mb)]:
   p=folder/name
   if p.exists():check(p.read_bytes()==raw,'RECOVERED_COLLISION_'+day)
   else:planned.append((p,raw))
  entries[day]=gen
 for p,raw in planned:
  p.parent.mkdir(parents=True,exist_ok=True)
  with p.open('xb') as f:f.write(raw)
 payload=enc({'entries':entries,'latest':max(entries),'schema':'project-t-period-index/1'})
 if not target.exists() or target.read_bytes()!=payload:
  import os,tempfile
  fd,name=tempfile.mkstemp(prefix='.recovered-index-',dir=H)
  try:
   with os.fdopen(fd,'wb') as f:f.write(payload);f.flush();os.fsync(f.fileno())
   os.replace(name,target)
  finally:
   if os.path.exists(name):os.unlink(name)
 print('RECOVERED_UI_DAYS='+str(len(entries)))
def main():
 check(SEED.is_file(),'SEED_ARCHIVE_NOT_INSTALLED')
 docs={}
 with zipfile.ZipFile(SEED) as z:
  names=[n for n in z.namelist() if n.startswith('source-days/') and n.endswith('.json')]
  check(len(names)==32,'SEED_NOT_32')
  for name in names:
   day=pathlib.PurePosixPath(name).stem;doc=json.loads(z.read(name));validate_day(doc,day);check(day not in docs,'DUPLICATE_SEED');docs[day]=doc
 check(sum(x['match_count'] for x in docs.values())==17994055 and max(docs)=='2026-12-07','SEED_BASELINE_MISMATCH')
 verify_generation04(docs,'2026-12-07','bb7950217db48338cc7b968cba9bbe3b77cea3e85cca43ac701231e3d316e27d')
 # Previously merged future days and verified historical additions survive normal index retention.
 for path in sorted((H/'days').glob('*.json')) if (H/'days').exists() else []:
  day=path.stem;doc=load(path);validate_day(doc,day);check(day not in docs,'DUPLICATE_ARCHIVE_DAY');docs[day]=doc
 live=load(LIVE/'index.json');idx=load(H/'index.json');check(live['schema']==idx['schema']=='project-t-period-index/1','INDEX_SCHEMA')
 base=dict(docs);batches=load_backfill(base);levels={a:level_of(base,batches,a,g) for a,g in idx['entries'].items()}
 for bt in batches:docs.update(bt)
 regenerated=[]
 if batches and idx['entries']:
  last=max(idx['entries'])
  if levels[last]<len(batches):
   oldb=H/'generations'/idx['entries'][last];blobs,mb=gen_blobs(docs,last);gen=write_gen(blobs,mb)
   check(all(k in blobs for k in ('day.json','week.json','month.json','year.json')),'REGEN_FILES')
   idx['entries'][last]=gen;regenerated.append(last+':'+gen)
   (H/'index.json').write_bytes(enc(dict(idx,entries=dict(sorted(idx['entries'].items())),latest=max(idx['entries']))))
 # Preserve existing history and load normal published daily documents, not the Wavu API.
 newdays=[]
 for day,gen in sorted(live['entries'].items()):
  if day<='2026-12-07':continue
  mp=LIVE/'generations'/gen/'manifest.json';check(mp.is_file() and sha(mp.read_bytes())==gen,'LIVE_MANIFEST_MISMATCH_'+day)
  m=load(mp);check(m['as_of']==day,'LIVE_MANIFEST_DAY_'+day)
  dp=mp.parent/'day.json';b=dp.read_bytes();check(len(b)==m['files']['day.json']['bytes'] and sha(b)==m['files']['day.json']['sha256'],'LIVE_DAY_HASH_'+day)
  doc=json.loads(b);validate_day(doc,day)
  if day in docs:check(enc(docs[day])==enc(doc),'ARCHIVE_LIVE_CONFLICT_'+day)
  else:docs[day]=doc
  if day not in idx['entries']:newdays.append(day)
 if regenerated:print('BACKFILL47_REGENERATED='+','.join(regenerated))
 if not newdays:
  publish_recovered_index(docs,live)
  print('BACKFILL46_NO_NEW_DAYS');return
 # Guard against gaps in the existing published history index; all previously published days must remain present.
 for day in idx['entries']:
  check(day in docs,'HISTORY_DAY_MISSING_'+day)
 for day in newdays:
  saved=H/'days'/ (day+'.json');saved.parent.mkdir(parents=True,exist_ok=True)
  if saved.exists():check(saved.read_bytes()==enc(docs[day]),'ARCHIVE_DAY_COLLISION')
  else:saved.write_bytes(enc(docs[day]))
  blobs={k+'.json':enc(aggregate(docs,day,k,n)) for k,n in KINDS.items()}
  manifest={'as_of':day,'files':{name:{'bytes':len(b),'sha256':sha(b)} for name,b in blobs.items()},'schema':'project-t-period-generation/1'}
  mb=enc(manifest);gen=sha(mb);folder=H/'generations'/gen;folder.mkdir(parents=True,exist_ok=True)
  for name,b in blobs.items():
   p=folder/name
   if p.exists():check(p.read_bytes()==b,'GENERATION_COLLISION_'+name)
   else:p.write_bytes(b)
  (folder/'manifest.json').write_bytes(mb)
  idx['entries'][day]=gen
 idx['entries']=dict(sorted(idx['entries'].items()));idx['latest']=max(idx['entries'])
 (H/'index.json').write_bytes(enc(idx))
 publish_recovered_index(docs,live)
 print('BACKFILL46_MERGED_DAYS='+','.join(newdays))
 print('BACKFILL46_LATEST='+idx['latest'])
 print('BACKFILL46_LIVE_INDEX_UNMODIFIED=YES')
if __name__=='__main__':
 try:main()
 except Exception as e:print('BACKFILL46_HOLD: '+str(e),file=sys.stderr);sys.exit(1)
