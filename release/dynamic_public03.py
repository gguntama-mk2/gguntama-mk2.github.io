"""Strict additional aggregate-only formats established from existing public
Github files. No Wavu access. Exact shape, paths, references, hashes and bounds.
"""
import datetime as dt,re,math
from dynamic_public02 import (need,exact,integer,iso,digest,sha,load,regular,DATE,HASH,
                             CHARACTERS,RANKS,PERIODS,LIMIT,generation,rank_window,RANK_BLOCK,RANK_ORDER,rank_index)
TREND=re.compile(r"(wavu/(?:periods|history32)|backfill-history/global-2026-12-06-bf28)/trends/("+HASH+r")/(?:index\.json|("+HASH+r")/(manifest|day|week|month|year)\.json)")
RANKHIST=re.compile(r"wavu/rank-history/("+DATE+r")\.json")
PATCH=re.compile(r"game_version [0-9]{5,6}")
NOTE="24時間内のWavu公開リプレイのランクマッチ観測値。地域情報なし。全世界の全プレイヤー人口を表すものではありません。"
DEFINITIONS={
 "matchup":("自キャラ側の相手キャラ別勝率。両側それぞれの視点を数えます。","対戦参加側"),
 "rank":("期間内に登場した各プレイヤーの最後に観測できた段位。全プレイヤー人口ではありません。","期間内に対戦した識別可能なプレイヤー"),
 "usage":("ランクマッチの2人を各1件として数えたキャラクター使用割合。プレイヤーのメイン率ではありません。","対戦参加側"),
 "win":("キャラクターの勝利試合参加数÷勝敗確定済み試合参加数。","対戦参加側")}
def patch(x):return type(x) is str and PATCH.fullmatch(x) is not None
def enum(x,s):return type(x) is str and x in s
def period_window(x,start,end):
    exact(x,"days first last patches")
    need(iso(x["first"])==start and iso(x["last"])==end)
    n=(end-start).days+1;days=x["days"]
    need(integer(days,0,n) and type(x["patches"]) is dict and len(x["patches"])<=64)
    need((days==0)==(len(x["patches"])==0))
    for k,p in x["patches"].items():
        need(patch(k));exact(p,"days rows sides")
        need(integer(p["days"],1,days) and integer(p["sides"],1) and type(p["rows"]) is list and 1<=len(p["rows"])<=len(CHARACTERS))
        seen=set();total=0
        for row in p["rows"]:
            need(type(row) is list and len(row)==4 and enum(row[0],CHARACTERS) and row[0] not in seen)
            seen.add(row[0]);need(integer(row[1],1,p["sides"]) and integer(row[2],0,row[1]) and integer(row[3],1,p["days"]))
            total+=row[1]
        need(total<=p["sides"])
def trend_doc(raw,kind,anchor,basegen):
    d=load(raw);exact(d,"as_of base_generation current period points previous schema")
    need(d["schema"]=="project-t-period-trend/1" and d["period"]==kind and d["as_of"]==anchor and d["base_generation"]==basegen)
    end=iso(anchor);n=PERIODS[kind];start=end-dt.timedelta(days=n-1)
    period_window(d["current"],start,end);period_window(d["previous"],start-dt.timedelta(days=n),start-dt.timedelta(days=1))
    points=d["points"];need(type(points) is list and 1<=len(points)<=n)
    cursor=start;total=0;merged={}
    for w in points:
        need(type(w) is dict and "last" in w)
        last=iso(w["last"]);need(cursor<=last<=end and (last-cursor).days<(7 if kind=="year" else 1))
        period_window(w,cursor,last);total+=w["days"];cursor=last+dt.timedelta(days=1)
        for key,v in w["patches"].items():
            g=merged.setdefault(key,{"days":0,"sides":0,"rows":{}})
            g["days"]+=v["days"];g["sides"]+=v["sides"]
            for char,count,wins,days in v["rows"]:
                row=g["rows"].setdefault(char,[0,0,0])
                for i,a in enumerate((count,wins,days)):row[i]+=a
    need(cursor==end+dt.timedelta(days=1) and total==d["current"]["days"])
    need(set(merged)==set(d["current"]["patches"]))
    for k,v in merged.items():
        p=d["current"]["patches"][k]
        need(v["days"]==p["days"] and v["sides"]==p["sides"] and v["rows"]=={r[0]:r[1:] for r in p["rows"]})
    return True

def trend(root,base,bgen,claimed,cache):
    p=f"{base}/trends/{bgen}/"
    idx=load(regular(root,p+"index.json"));exact(idx,"as_of base_generation manifest_sha256 schema")
    need(idx["schema"]=="project-t-period-trend-index/1" and idx["base_generation"]==bgen and digest(idx["manifest_sha256"]))
    tgen=idx["manifest_sha256"];need(claimed is None or claimed==tgen)
    anchor=idx["as_of"];iso(anchor)
    key=("trend",base,bgen,tgen)
    if key in cache:return True
    # Bind to the actual generation index and verified base manifest.
    bkey=(base,bgen)
    if bkey not in cache:cache[bkey]=generation(root,base,bgen)
    baseidx=load(regular(root,base+"/index.json"));need(baseidx["entries"].get(anchor)==bgen)
    folder=p+tgen+"/";raw=regular(root,folder+"manifest.json");need(sha(raw)==tgen)
    m=load(raw);exact(m,"as_of base_generation files schema")
    need(m["schema"]=="project-t-period-trend-manifest/1" and m["as_of"]==anchor and m["base_generation"]==bgen)
    need(type(m["files"]) is dict and set(m["files"])=={x+".json" for x in PERIODS})
    for name,meta in m["files"].items():
        exact(meta,"bytes sha256");need(integer(meta["bytes"],1,LIMIT) and digest(meta["sha256"]))
        data=regular(root,folder+name);need(len(data)==meta["bytes"] and sha(data)==meta["sha256"]);trend_doc(data,name[:-5],anchor,bgen)
        # Compare the current chart rows against the verified compact generation.
        compact=load(regular(root,f"{base}/generations/{bgen}/{name}"))
        expected={}
        for scope in compact["scopes"]:
            usage=scope["metrics"]["usage"];wins={r[0]:r for r in scope["metrics"]["win"]["rows"]}
            rows={}
            for char,days,count in usage["rows"]:
                need(char in wins and wins[char][1:3]==[days,count])
                rows[char]=[count,wins[char][3],days]
            expected[scope["patch"]]={"days":len(scope["days"]),"sides":usage["sample_count"],"rows":rows}
        chart=load(data)["current"]
        actual={k:{"days":v["days"],"sides":v["sides"],"rows":{r[0]:r[1:] for r in v["rows"]}} for k,v in chart["patches"].items()}
        need(chart["days"]==compact["available_days"] and expected==actual)
    cache[key]=True;return True

def utc(x):
    need(type(x) is str and re.fullmatch(DATE+r"T[0-9]{2}:[0-9]{2}:[0-9]{2}Z",x) is not None)
    iso(x[:10]);return dt.datetime.fromisoformat(x.replace("Z","+00:00"))
def ratio(v):
    return type(v) in (int,float) and math.isfinite(v) and 0<=v<=1
def rankhist_doc(raw,day):
    d=load(raw);exact(d,"expires history match_count minimum_count observed publication requests schema scope_note scopes source source_url")
    need(d["schema"]=="project-t-wavu-public/1" and d["publication"]=="PUBLIC_AGGREGATE" and d["source"]=="Wavu Wank (PROJECT T独自集計)" and d["source_url"]=="https://wank.wavu.wiki/api" and d["scope_note"]==NOTE and d["history"]==[])
    observed=utc(d["observed"]);expires=utc(d["expires"])
    need(observed.date()==iso(day) and expires-observed==dt.timedelta(hours=48) and integer(d["minimum_count"],30,30) and integer(d["requests"],1,124) and integer(d["match_count"],1))
    need(type(d["scopes"]) is list and 1<=len(d["scopes"])<=8)
    seen=set()
    for s in d["scopes"]:
        exact(s,"character_detail metrics scope");scope=s["scope"];exact(scope,"patch period_end period_start rank_scope region")
        need(patch(scope["patch"]) and scope["patch"] not in seen);seen.add(scope["patch"])
        start,end=utc(scope["period_start"]),utc(scope["period_end"])
        need(end-start==dt.timedelta(days=1) and end.date()==iso(day) and end.time()==dt.time(13,20) and scope["rank_scope"]=="全段位（期間内試合）" and scope["region"]=="地域情報なし（全件）")
        exact(s["metrics"],"matchup rank usage win")
        for k,m in s["metrics"].items():
            exact(m,"definition rows sample_count sample_unit status")
            need((m["definition"],m["sample_unit"])==DEFINITIONS[k] and m["status"]=="AVAILABLE_AGGREGATE" and integer(m["sample_count"],1,2*d["match_count"]))
            rows=m["rows"];need(type(rows) is list and 1<=len(rows)<=(len(CHARACTERS)**2 if k=="matchup" else len(RANKS) if k=="rank" else len(CHARACTERS)))
            keys=set();total=0
            for row in rows:
                exact(row,"id count share" if k in ("rank","usage") else "id denominator win_rate")
                name=row["id"]
                if k=="matchup":
                    need(type(name) is list and len(name)==2 and all(enum(v,CHARACTERS) for v in name));name=tuple(name)
                else:need(enum(name,RANKS if k=="rank" else CHARACTERS))
                need(name not in keys);keys.add(name)
                n=row["count" if k in ("rank","usage") else "denominator"];v=row["share" if k in ("rank","usage") else "win_rate"]
                need(integer(n,30,m["sample_count"]) and ratio(v));total+=n
                if k in ("rank","usage"):need(abs(v-n/m["sample_count"])<=1e-10)
                else:need(abs(v*n-round(v*n))<=1e-6)
            need(total<=m["sample_count"])
        q=s["character_detail"];exact(q,"matchup_rows rank_rows rank_status rank_totals schema totals")
        need(q["schema"]=="character-detail/1" and q["rank_status"]=="AVAILABLE")
        for name,n,limit in (("totals",3,len(CHARACTERS)),("rank_totals",2,len(RANKS)),("rank_rows",4,len(CHARACTERS)*len(RANKS)),("matchup_rows",5,len(CHARACTERS)**2*len(RANKS))):
            rows=q[name];need(type(rows) is list and 1<=len(rows)<=limit);keys=set()
            for row in rows:
                need(type(row) is list and len(row)==n)
                labels=1 if name in ("totals","rank_totals") else 2 if name=="rank_rows" else 3
                for i,v in enumerate(row[:labels]):
                    need(enum(v,RANKS if name=="rank_totals" or i==1 else CHARACTERS))
                key=tuple(row[:labels]);need(key not in keys);keys.add(key)
                counts=row[labels:];need(all(integer(v,0,2*d["match_count"]) for v in counts) and 30<=sum(counts)<=2*d["match_count"])
    return True
def rankhist_entries(raw):
    idx=load(raw);exact(idx,"entries schema")
    need(idx["schema"]=="project-t-rank-history/1" and type(idx["entries"]) is dict and 1<=len(idx["entries"])<=4096)
    for k,v in idx["entries"].items():
        iso(k);exact(v,"bytes sha256");need(integer(v["bytes"],1,LIMIT) and digest(v["sha256"]))
    return idx["entries"]
def rankhist(root,day,raw):
    idx=rankhist_entries(regular(root,"wavu/rank-history/index.json"))
    m=idx[day];need(len(raw)==m["bytes"] and sha(raw)==m["sha256"])
    return rankhist_doc(raw,day)

PERIOD_INDEX=re.compile(r"(wavu/(?:periods|history32)|backfill-history/global-2026-12-06-bf28)/index\.json")
def mutable(root,rel,raw,cache,required):
    try:
        if PERIOD_INDEX.fullmatch(rel):
            idx=load(raw);exact(idx,"entries latest schema")
            entries=idx["entries"];need(idx["schema"]=="project-t-period-index/1" and type(entries) is dict and 1<=len(entries)<=3660)
            need(all(iso(d) and digest(h) for d,h in entries.items()) and idx["latest"]==max(entries) and set(required)<=set(entries))
            base=rel[:-len("/index.json")]
            for day,h in entries.items():
                blob=regular(root,f"{base}/generations/{h}/manifest.json")
                doc=load(blob);need(type(doc) is dict and sha(blob)==h and doc.get("as_of")==day)
            return True
        if rel=="wavu/rank-history/index.json":
            entries=rankhist_entries(raw);need(set(required)<=set(entries))
            for day,m in entries.items():
                b=regular(root,f"wavu/rank-history/{day}.json");need(len(b)==m["bytes"] and sha(b)==m["sha256"])
            return True
        if rel=="wavu/stats-snapshot.json":
            entries=rankhist_entries(regular(root,"wavu/rank-history/index.json"));day=max(entries)
            return rankhist(root,day,raw)
        if rel=="wavu/rank-blocks/index.json":
            idx=load(raw);exact(idx,"schema ranks days files")
            need(idx["schema"]=="project-t-rank-blocks/1" and idx["ranks"]==RANK_ORDER and type(idx["days"]) is list and len(idx["days"])<=3660 and type(idx["files"]) is dict and 1<=len(idx["files"])<=5000)
            need(all(iso(d) for d in idx["days"]) and len(idx["days"])==len(set(idx["days"])) and set(required)<=set(idx["files"]))
            for k,v in idx["files"].items():
                need(type(k) is str and RANK_BLOCK.fullmatch("wavu/rank-blocks/"+k+".json") is not None)
                start,end=rank_window(k);need(type(v) is list and len(v)==(4 if k.startswith("day/") else 5) and iso(v[0])==start and iso(v[1])==end and integer(v[2],1,LIMIT) and digest(v[3]))
                if len(v)==5:need(digest(v[4]))
                b=regular(root,"wavu/rank-blocks/"+k+".json");need(len(b)==v[2] and sha(b)==v[3])
            need(set(idx["days"])=={k[4:] for k in idx["files"] if k.startswith("day/")})
            return True
        if m:=RANK_BLOCK.fullmatch(rel):return rank_index(root,m[1],raw)
    except (OSError,ValueError,TypeError,KeyError,RecursionError,OverflowError):return False
    return False

def validate(root,rel,raw,cache):
    try:
        if m:=TREND.fullmatch(rel):return trend(root,m[1],m[2],m[3],cache)
        if m:=RANKHIST.fullmatch(rel):return rankhist(root,m[1],raw)
    except (OSError,ValueError,TypeError,KeyError,RecursionError,OverflowError):return False
    return False
