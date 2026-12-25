#!/usr/bin/env python3
"""段位ごとの集計を、日・約10日・月のまとまりにした公開用ファイルを作る。外部との通信はしない。
rank_blocks.py update            wavu/rank-history の新しい日を追加し、まとまりと一覧を作り直す
rank_blocks.py import FILE.xz    保存済みの日別内訳から日ファイルを作る（公開済みの日別集計と一致した日だけ）"""
import datetime as dt,hashlib,json,lzma,pathlib,sys
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'wavu/rank-blocks';SCHEMA='project-t-rank-block/1'
GROUPS=[('入門生','初段','二段','勇士','策士','闘士','餓狼','荒鷲','猛象','剛拳','邪拳','戒拳','修羅','羅刹','羅傑','臥龍','真龍','天龍'),('拳帝','炎帝','戦帝','風神','雷神','鬼神','武神'),('鉄拳王','鉄拳覇王','鉄拳神','鉄拳神極'),('破壊神','破壊神壱','破壊神弐'),('破壊神参',),('破壊神肆',),('破壊神伍',),('破壊神陸',),('破壊神漆',),('破壊神∞',)]
RANKS=[r for g in GROUPS for r in g];RI={r:i for i,r in enumerate(RANKS)};GI=[i for i,g in enumerate(GROUPS) for _ in g]
def check(ok,m):
    if not ok:raise RuntimeError(m)
def enc(x):return (json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n').encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):return json.loads(p.read_bytes())
def scope(patch,days,sides,rt,rr,mm):
    """rt {段位:n} rr {(キャラ,段位):[勝,敗]} mm {(段位帯,キャラ,相手):[勝,敗]}"""
    C=sorted({c for c,_ in rr}|{x for _,a,b in mm for x in (a,b)});ci={c:i for i,c in enumerate(C)};R=[];M=[[] for _ in GROUPS]
    for c,r in sorted(rr,key=lambda k:(k[1],ci[k[0]])):R+=[r,ci[c],*rr[c,r]]
    last=[0]*len(GROUPS)
    for g,a,b in sorted(mm,key=lambda k:(k[0],ci[k[1]],ci[k[2]])):
        k=ci[a]*len(C)+ci[b];M[g]+=[k-last[g],*mm[g,a,b]];last[g]=k
    return {'patch':patch,'days':sorted(days),'sides':sides,'chars':C,'ranks':[rt.get(i,0) for i in range(len(RANKS))],'short':[],'rows':R,'pairs':M}
def day_scope(patch,day,sides,totals,rank_totals,rank_rows,matchup_rows):
    check(all(r in RI for r,_ in rank_totals),'UNKNOWN_RANK');rt={RI[r]:n for r,n in rank_totals};rr={(c,RI[r]):[w,l] for c,r,w,l in rank_rows};mm={}
    check(sum(rt.values())<=sides and all(n>=30 for n in rt.values()),'RANK_TOTAL_'+day);by={}
    for (c,r),(w,l) in rr.items():check(w+l>=30,'ROW');by[r]=by.get(r,0)+w+l
    check(all(n<=rt.get(r,0) for r,n in by.items()),'RANK_SUM_'+day);t={c:(w,l) for c,w,l in totals};s={}
    for (c,_),(w,l) in rr.items():v=s.setdefault(c,[0,0]);v[0]+=w;v[1]+=l
    check(all(v[0]<=t[c][0] and v[1]<=t[c][1] for c,v in s.items()),'CHAR_SUM_'+day)
    for a,r,b,w,l in matchup_rows:v=mm.setdefault((GI[RI[r]],a,b),[0,0]);v[0]+=w;v[1]+=l
    x=scope(patch,[day],sides,rt,rr,mm);x['short']=[1 if i not in rt else 0 for i in range(len(RANKS))];return x
def unpack(s):
    C=s['chars'];R=s['rows'];rr={(C[R[i+1]],R[i]):[R[i+2],R[i+3]] for i in range(0,len(R),4)};mm={}
    for g,m in enumerate(s['pairs']):
        k=0
        for i in range(0,len(m),3):k+=m[i];mm[g,C[k//len(C)],C[k%len(C)]]=[m[i+1],m[i+2]]
    return rr,mm
def merge(docs):
    by={}
    for d in docs:
        for s in d['scopes']:by.setdefault(s['patch'],[]).append(s)
    out=[]
    for p,ss in sorted(by.items(),key=lambda x:min(d for s in x[1] for d in s['days'])):
        rt,rr,mm={},{},{};days=[d for s in ss for d in s['days']];check(len(set(days))==len(days),'DUP_DAY')
        for s in ss:
            for i,n in enumerate(s['ranks']):rt[i]=rt.get(i,0)+n
            a,b=unpack(s)
            for src,dst in ((a,rr),(b,mm)):
                for k,(w,l) in src.items():v=dst.setdefault(k,[0,0]);v[0]+=w;v[1]+=l
        x=scope(p,days,sum(s['sides'] for s in ss),rt,rr,mm);x['short']=[sum(s['short'][i] for s in ss) for i in range(len(RANKS))];out.append(x)
    return out
def doc(first,last,scopes):return {'schema':SCHEMA,'first':first,'last':last,'scopes':scopes}
def public_days():
    n=load(ROOT/'wavu/periods/index.json')['entries'];A=ROOT/'backfill-history/global-2026-12-06-bf28';a=load(A/'index.json')['entries']
    return {d:(ROOT/'wavu/periods' if d in n else A)/'generations'/{**a,**n}[d]/'day.json' for d in {**a,**n}}
def verify(day,scopes,path):
    """公開済みの日別集計と、キャラごとの勝敗・母数が完全に一致すること。"""
    q=load(path);check(q['first_day_jst']==q['last_day_jst']==day and len(q['scopes'])==len(scopes),'PUBLIC_DAY_'+day)
    for s in scopes:
        t=[x for x in q['scopes'] if x['patch']==s['patch']];check(len(t)==1 and t[0]['metrics']['usage']['sample_count']==s['sides'],'PUBLIC_SIDES_'+day)
        check({r[0]:(r[3],r[2]-r[3]) for r in t[0]['metrics']['win']['rows']}=={c:(w,l) for c,w,l in s['totals']},'PUBLIC_ROWS_'+day)
def put(name,b):
    p=OUT/name;p.parent.mkdir(parents=True,exist_ok=True)
    if not p.exists() or p.read_bytes()!=b:p.write_bytes(b)
def write_day(day,scopes,public):
    if day not in public:return False
    verify(day,scopes,public[day]);b=enc(doc(day,day,[day_scope(s['patch'],day,s['sides'],s['totals'],s['rank_totals'],s['rank_rows'],s['matchup_rows']) for s in scopes]));p=OUT/('day/'+day+'.json')
    check(not p.exists() or p.read_bytes()==b,'DAY_CHANGED_'+day);put('day/'+day+'.json',b);return True
def month_end(d):n=(d.replace(day=28)+dt.timedelta(days=4)).replace(day=1);return n-dt.timedelta(days=1)
def rebuild():
    days=sorted(p.stem for p in (OUT/'day').glob('*.json'));old=load(OUT/'index.json')['files'] if (OUT/'index.json').exists() else {};files={}
    for d in days:b=(OUT/'day'/(d+'.json')).read_bytes();files['day/'+d]=[d,d,len(b),sha(b)]
    want={}
    for d in days:
        x=dt.date.fromisoformat(d);t=min((x.day-1)//10,2);e=month_end(x)
        want.setdefault('part/%s-%d'%(d[:7],t+1),[x.replace(day=t*10+1),e if t==2 else x.replace(day=t*10+10),[]])[2].append(d)
        want.setdefault('month/'+d[:7],[x.replace(day=1),e,[]])[2].append(d)
    for name,(f,l,ds) in want.items():
        p=OUT/(name+'.json');src=sha(enc([files['day/'+d][3] for d in ds]))
        if name in old and p.exists() and len(old[name])==5 and old[name][4]==src and sha(p.read_bytes())==old[name][3]:files[name]=old[name];continue
        b=enc(doc(f.isoformat(),l.isoformat(),merge([load(OUT/'day'/(d+'.json')) for d in ds])));put(name+'.json',b);files[name]=[f.isoformat(),l.isoformat(),len(b),sha(b),src]
    put('index.json',enc({'schema':'project-t-rank-blocks/1','ranks':RANKS,'days':days,'files':dict(sorted(files.items()))}));print('days',len(days),'files',len(files))
def main():
    public=public_days();n=0
    if sys.argv[1]=='import':
        for line in lzma.open(sys.argv[2],'rt'):
            d=json.loads(line);check(d['min']==30,'MINIMUM');sc=[]
            for s in d['s']:
                C,K=s['C'],s['R'];check(s['st']=='AVAILABLE','STATUS');sc.append({'patch':s['p'],'sides':s['n'],'totals':[(C[a],w,l) for a,w,l in s['t']],'rank_totals':list(zip(K,s['rt'])),'rank_rows':[(C[a],K[b],w,l) for a,b,w,l in zip(*s['rr'])],'matchup_rows':[(C[a],K[b],C[e],w,l) for a,b,e,w,l in zip(*s['mm'])]})
            n+=write_day(d['d'],sc,public)
    else:check(sys.argv[1]=='update','MODE')
    H=ROOT/'wavu/rank-history'
    for day,e in sorted(load(H/'index.json')['entries'].items()):
        if (OUT/'day'/(day+'.json')).exists() or day not in public:continue
        b=(H/(day+'.json')).read_bytes();check(len(b)==e['bytes'] and sha(b)==e['sha256'],'HISTORY_'+day);d=json.loads(b);check(d['minimum_count']==30,'MINIMUM');sc=[]
        if not all((s.get('character_detail') or {}).get('rank_status')=='AVAILABLE' for s in d['scopes']):print('NO_DETAIL',day);continue
        for s in d['scopes']:c=s['character_detail'];sc.append({'patch':s['scope']['patch'],'sides':s['metrics']['usage']['sample_count'],**{k:c[k] for k in ('totals','rank_totals','rank_rows','matchup_rows')}})
        n+=write_day(day,sc,public)
    print('added',n);rebuild()
if __name__=='__main__':main()
