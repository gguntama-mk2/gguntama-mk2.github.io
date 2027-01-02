"""Offline clean-public-tree verification. No git push or repository mutation.
An exact tree match is not proof that past public history was never exposed.
"""
import hashlib,json,os,pathlib,stat,unicodedata,re
from security_gate01 import check,safe_rel

def manifest(staged,inventory):
    root=pathlib.Path(staged)
    result=check(root,inventory,require_static_pins=True)
    if result["status"]!="PASS":raise ValueError("staged publication HOLD")
    files={};folded=set()
    for p in sorted(root.rglob("*")):
        if p.is_dir() and not p.is_symlink():continue
        rel=p.relative_to(root).as_posix()
        key=unicodedata.normalize("NFC",rel).casefold()
        st=p.lstat()
        if key in folded or not safe_rel(rel) or not stat.S_ISREG(st.st_mode) or st.st_nlink!=1:
            raise ValueError("unsafe artifact path")
        folded.add(key)
        h=hashlib.sha1(("blob "+str(st.st_size)+"\0").encode())
        sh=hashlib.sha256();n=0
        with p.open("rb") as f:
            for b in iter(lambda:f.read(1024*1024),b""):
                h.update(b);sh.update(b);n+=len(b)
        if n!=st.st_size or p.stat().st_mtime_ns!=st.st_mtime_ns:raise ValueError("source changed")
        files[rel]={"sha":h.hexdigest(),"sha256":sh.hexdigest(),"size":n,"mode":"100644"}
    if len(files)!=result["scanned_files"]:raise ValueError("source changed")
    return files

def compare(expected,tree,commit):
    """Compare metadata from a *local* new root commit and complete recursive tree.
    No assumption that a passed local tree is the live repo or the full history.
    """
    if type(tree) is not dict or tree.get("truncated") is not False or type(tree.get("tree")) is not list:
        return {"status":"HOLD","reason":"INCOMPLETE_TREE"}
    if type(commit) is not dict or commit.get("parents")!=[] or type(commit.get("tree")) is not dict or commit["tree"].get("sha")!=tree.get("sha") or not re.fullmatch("[0-9a-f]{40}",str(tree.get("sha"))):
        return {"status":"HOLD","reason":"NOT_NEW_ROOT"}
    actual={};dirs=set();folded=set()
    for x in tree["tree"]:
        if type(x) is not dict or not safe_rel(x.get("path")):
            return {"status":"HOLD","reason":"UNSAFE_TREE"}
        p=x["path"];key=unicodedata.normalize("NFC",p).casefold()
        if key in folded:return {"status":"HOLD","reason":"DUPLICATE_TREE_PATH"}
        folded.add(key)
        if x.get("type")=="tree" and x.get("mode")=="040000":
            dirs.add(p);continue
        if (x.get("type")!="blob" or x.get("mode")!="100644" or type(x.get("size")) is not int or not re.fullmatch("[0-9a-f]{40}",str(x.get("sha")))):
            return {"status":"HOLD","reason":"UNSAFE_TREE_OBJECT"}
        actual[p]={k:x[k] for k in ("sha","size","mode")}
    expected_dirs={str(d) for p in expected for d in pathlib.PurePosixPath(p).parents if str(d)!="."}
    exp={p:{k:v[k] for k in ("sha","size","mode")} for p,v in expected.items()}
    if actual!=exp or dirs!=expected_dirs:
        return {"status":"HOLD","reason":"ARTIFACT_TREE_MISMATCH","expected":len(exp),"actual":len(actual)}
    return {"status":"PASS","scope":"NEW_ROOT_TREE_ONLY","matched":len(exp)}
