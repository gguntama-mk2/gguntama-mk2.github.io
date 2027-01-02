"""Strict additive schema for compact aggregate publication, not arbitrary JSON.
No identity, text, URL, raw rows, new directories or symlinks are approved.
Content integrity is not source authenticity; trusted producer remains required.
"""
import datetime as dt
import calendar
import hashlib
import json
import re
import stat
from pathlib import Path

CHARACTERS = frozenset("ALISA|ANNA|ARMOR KING|ASUKA|AZUCENA|BOB|BRYAN|CLAUDIO|CLIVE|DEVIL JIN|DRAGUNOV|EDDY|FAHKUMRAM|FENG|HEIHACHI|HWOARANG|JACK-8|JIN|JUN|KAZUYA|KING|KUMA|KUNIMITSU|LARS|LAW|LEE|LEO|LEROY|LIDIA|LILI|MIARY ZO|NINA|PANDA|PAUL|RAVEN|REINA|ROGER JR.|SHAHEEN|STEVE|VICTOR|XIAOYU|YOSHIMITSU|ZAFINA".split("|"))
RANKS = frozenset("入門生 初段 二段 勇士 策士 闘士 餓狼 荒鷲 猛象 剛拳 邪拳 戒拳 修羅 羅刹 羅傑 臥龍 真龍 天龍 拳帝 炎帝 戦帝 風神 雷神 鬼神 武神 鉄拳王 鉄拳覇王 鉄拳神 鉄拳神極 破壊神 破壊神壱 破壊神弐 破壊神参 破壊神肆 破壊神伍 破壊神陸 破壊神漆 破壊神∞".split())
NOTE = "日別公開対象行のみ合算。未掲載行は0とみなさない。段位は日別観測人日の合計で、期間内のユニーク人数ではない。勝率は掲載済み行の勝敗母数で加重。"
PERIODS = {"day":1,"week":7,"month":30,"year":365}
DATE = r"[0-9]{4}-[0-9]{2}-[0-9]{2}"
HASH = r"[0-9a-f]{64}"
DAY = re.compile(r"wavu/history32/(?:backfill/)?days/("+DATE+r")\.json")
GEN = re.compile(r"(wavu/(?:periods|history32)|backfill-history/global-2026-12-06-bf28)/generations/("+HASH+r")/(day|week|month|year|manifest)\.json")
RANK_BLOCK=re.compile(r"wavu/rank-blocks/(day/"+DATE+r"|part/[0-9]{4}-[0-9]{2}-[123]|month/[0-9]{4}-[0-9]{2})\.json")
RANK_ORDER="入門生 初段 二段 勇士 策士 闘士 餓狼 荒鷲 猛象 剛拳 邪拳 戒拳 修羅 羅刹 羅傑 臥龍 真龍 天龍 拳帝 炎帝 戦帝 風神 雷神 鬼神 武神 鉄拳王 鉄拳覇王 鉄拳神 鉄拳神極 破壊神 破壊神壱 破壊神弐 破壊神参 破壊神肆 破壊神伍 破壊神陸 破壊神漆 破壊神∞".split()
LIMIT = 4*1024*1024

def need(ok):
    if not ok: raise ValueError("dynamic schema")
def integer(x,lo=0,hi=10**12):return type(x) is int and lo<=x<=hi
def exact(x,keys):need(type(x) is dict and set(x)==set(keys.split()))
def iso(x):
    need(type(x) is str and re.fullmatch(DATE,x) is not None)
    d=dt.date.fromisoformat(x);need(dt.date(2024,1,1)<=d<=dt.date(2100,12,31));return d
def digest(x):return type(x) is str and re.fullmatch(HASH,x) is not None
def dedup(pairs):
    out={}
    for k,v in pairs:
        need(k not in out);out[k]=v
    return out
def load(raw):
    need(len(raw)<=LIMIT)
    return json.loads(raw.decode("utf-8"),object_pairs_hook=dedup,parse_constant=lambda _:need(False))
def sha(raw):return hashlib.sha256(raw).hexdigest()

def compact(raw,kind,anchor):
    doc=load(raw)
    exact(doc,"available_days coverage_complete day_boundary_jst first_day_jst last_day_jst match_count missing_days note period requested_days schema scopes")
    n=PERIODS[kind]
    need(doc["schema"]=="project-t-period-compact/1" and doc["period"]==kind and doc["day_boundary_jst"]=="22:20" and doc["note"]==NOTE)
    end=iso(doc["last_day_jst"]);need(end==iso(anchor) and iso(doc["first_day_jst"])==end-dt.timedelta(days=n-1))
    all_days={(end-dt.timedelta(days=i)).isoformat() for i in range(n)}
    need(integer(doc["requested_days"],n,n) and integer(doc["available_days"],1,n) and type(doc["coverage_complete"]) is bool and doc["coverage_complete"]==(doc["available_days"]==n))
    missing=doc["missing_days"];need(type(missing) is list and all(type(v) is str and v in all_days for v in missing) and len(set(missing))==len(missing)==n-doc["available_days"])
    need(integer(doc["match_count"],1) and type(doc["scopes"]) is list and 1<=len(doc["scopes"])<=64)
    covered=set();patches=set()
    for s in doc["scopes"]:
        exact(s,"days metrics patch")
        patch=s["patch"];need(type(patch) is str and re.fullmatch(r"game_version [0-9]{5,6}",patch) is not None and patch not in patches);patches.add(patch)
        days=s["days"];need(type(days) is list and 1<=len(days)<=n and all(type(x) is str and x in all_days and x not in missing for x in days) and len(days)==len(set(days)))
        covered.update(days)
        exact(s["metrics"],"rank usage win matchup")
        for key,metric in s["metrics"].items():
            exact(metric,"rows sample_count");need(integer(metric["sample_count"],1))
            rows=metric["rows"];need(type(rows) is list and 1<=len(rows)<=(len(CHARACTERS)**2 if key=="matchup" else len(RANKS) if key=="rank" else len(CHARACTERS)))
            keys=set()
            for row in rows:
                need(type(row) is list and len(row)==(3 if key in ("rank","usage") else 4))
                name=row[0]
                if key=="matchup":
                    need(type(name) is list and len(name)==2 and all(type(x) is str and x in CHARACTERS for x in name));name=tuple(name)
                else:need(type(name) is str and name in (RANKS if key=="rank" else CHARACTERS))
                need(name not in keys);keys.add(name)
                need(integer(row[1],1,len(days)) and integer(row[2],0,metric["sample_count"]))
                if len(row)==4:need(integer(row[3],0,row[2]))
    need(covered==all_days-set(missing))
    return True

def regular(root,rel):
    p=Path(root)
    for part in rel.split("/"):
        p=p/part;st=p.lstat();need(not stat.S_ISLNK(st.st_mode))
    need(stat.S_ISREG(st.st_mode) and st.st_nlink==1 and st.st_size<=LIMIT)
    return p.read_bytes()

def generation(root,base,gen):
    prefix=f"{base}/generations/{gen}/"
    raw=regular(root,prefix+"manifest.json");need(sha(raw)==gen)
    m=load(raw);exact(m,"as_of files schema")
    need(m["schema"]=="project-t-period-generation/1");iso(m["as_of"])
    files=m["files"];need(type(files) is dict and set(files) in ({"day.json"}, {k+".json" for k in PERIODS}))
    index=load(regular(root,base+"/index.json"));exact(index,"entries latest schema")
    need(index["schema"]=="project-t-period-index/1" and type(index["entries"]) is dict and 1<=len(index["entries"])<=3000)
    for day,h in index["entries"].items():iso(day);need(digest(h))
    need(index["latest"]==max(index["entries"]) and index["entries"].get(m["as_of"])==gen)
    for name,meta in files.items():
        exact(meta,"bytes sha256");need(integer(meta["bytes"],1,LIMIT) and digest(meta["sha256"]))
        body=regular(root,prefix+name);need(len(body)==meta["bytes"] and sha(body)==meta["sha256"])
        compact(body,name[:-5],m["as_of"])
    return set(files)

def rank_window(key):
    kind,term=key.split("/")
    if kind=="day":return iso(term),iso(term)
    base=iso(term[:7]+"-01");last=base.replace(day=calendar.monthrange(base.year,base.month)[1])
    if kind=="month":return base,last
    i=int(term[-1]);return base.replace(day=(i-1)*10+1),base.replace(day=i*10) if i<3 else last

def rank_block(raw,key):
    d=load(raw);exact(d,"schema first last scopes");first,last=rank_window(key)
    need(d["schema"]=="project-t-rank-block/1" and iso(d["first"])==first and iso(d["last"])==last)
    n=(last-first).days+1
    need(type(d["scopes"]) is list and 1<=len(d["scopes"])<=64)
    patches=set()
    for s in d["scopes"]:
        exact(s,"patch days sides chars ranks short rows pairs")
        patch=s["patch"];need(type(patch) is str and re.fullmatch(r"game_version [0-9]{5,6}",patch) is not None and patch not in patches);patches.add(patch)
        days=s["days"];need(type(days) is list and 1<=len(days)<=n and all(first<=iso(day)<=last for day in days) and len(set(days))==len(days))
        sides=s["sides"];need(integer(sides,1))
        chars=s["chars"];need(type(chars) is list and 1<=len(chars)<=len(CHARACTERS) and all(type(c) is str and c in CHARACTERS for c in chars) and chars==sorted(set(chars)))
        ranks=s["ranks"];short=s["short"];need(type(ranks) is list and len(ranks)==len(RANK_ORDER) and all(integer(x,0,sides) and (x==0 or x>=30) for x in ranks) and sum(ranks)<=sides)
        need(type(short) is list and len(short)==len(ranks) and all(integer(x,0,len(days)) for x in short))
        rows=s["rows"];need(type(rows) is list and len(rows)%4==0 and len(rows)<=4*len(ranks)*len(chars))
        seen=set();by={}
        for i in range(0,len(rows),4):
            a,b,w,l=rows[i:i+4];need(integer(a,0,len(ranks)-1) and integer(b,0,len(chars)-1) and integer(w,0,sides) and integer(l,0,sides) and 30<=w+l<=sides and (a,b) not in seen)
            seen.add((a,b));by[a]=by.get(a,0)+w+l
        need(all(v<=ranks[k] for k,v in by.items()))
        pairs=s["pairs"];need(type(pairs) is list and len(pairs)==10)
        for p in pairs:
            need(type(p) is list and len(p)%3==0 and len(p)<=3*len(chars)**2)
            index=0
            for i in range(0,len(p),3):
                delta,w,l=p[i:i+3];need(integer(delta,0 if i==0 else 1,len(chars)**2-1) and integer(w,0,sides) and integer(l,0,sides) and 30<=w+l<=sides)
                index+=delta;need(index<len(chars)**2)
    return True

def rank_index(root,key,raw):
    idx=load(regular(root,"wavu/rank-blocks/index.json"));exact(idx,"schema ranks days files")
    need(idx["schema"]=="project-t-rank-blocks/1" and idx["ranks"]==RANK_ORDER and type(idx["days"]) is list and len(idx["days"])<=3000 and type(idx["files"]) is dict and len(idx["files"])<=4000)
    need(all(iso(day) for day in idx["days"]) and len(set(idx["days"]))==len(idx["days"]))
    for k,entry in idx["files"].items():
        need(type(k) is str and RANK_BLOCK.fullmatch("wavu/rank-blocks/"+k+".json") is not None)
        start,end=rank_window(k)
        need(type(entry) is list and len(entry)==(4 if k.startswith("day/") else 5) and iso(entry[0])==start and iso(entry[1])==end and integer(entry[2],1,LIMIT) and digest(entry[3]))
        if len(entry)==5:need(digest(entry[4]))
    entry=idx["files"][key];first,last=rank_window(key)
    need(type(entry) is list and len(entry)==(4 if key.startswith("day/") else 5) and iso(entry[0])==first and iso(entry[1])==last and integer(entry[2],1,LIMIT) and entry[2]==len(raw) and entry[3]==sha(raw))
    if len(entry)==5:need(digest(entry[4]))
    return rank_block(raw,key)

def validate(root,rel,raw,cache):
    """Returns False for any unrecognized or invalid input (including missing index)."""
    try:
        if m:=DAY.fullmatch(rel):
            return compact(raw,"day",m[1])
        if m:=RANK_BLOCK.fullmatch(rel):
            return rank_index(root,m[1],raw)
        if m:=GEN.fullmatch(rel):
            base,gen,kind=m.groups();key=(base,gen)
            if key not in cache:cache[key]=generation(root,base,gen)
            return kind=="manifest" or kind+".json" in cache[key]
    except (OSError,ValueError,TypeError,KeyError,RecursionError,OverflowError):return False
    return False
