"""Offline fail-closed publication guard; never logs matching secret values.
Inventory is a proposed path baseline, not a statement of content approval.
Run against a private staged _site, never against the repository root.
"""
import argparse, hashlib, json, math, os, pathlib, re, stat, sys
from dynamic_public02 import validate as validate_dynamic
from dynamic_public03 import validate as validate_dynamic03, mutable as validate_mutable03

TEXT_EXT={".html",".js",".mjs",".css",".json",".xml",".txt",".md",".svg"}
BIN_EXT={".webp",".png",".woff",".woff2",".jpg",".jpeg",".gif",".ico",".wasm"}
SENSITIVE_KEYS={"primary_email","email_address","oauth_subject","access_token","refresh_token","id_token","session_secret","session_token","device_token","client_secret","private_key","password","token_encryption_key","ip_address","browser_session","user_public_id","telegram_bot_token","discord_bot_token","github_token","api_secret"}
# High confidence patterns. Do not output matched values or lines.
PATTERNS={
 "PRIVATE_KEY":re.compile(rb"-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----"),
 "GITHUB_TOKEN":re.compile(rb"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})\b"),
 "AWS_ACCESS_KEY":re.compile(rb"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b"),
 "STRIPE_SECRET":re.compile(rb"\bsk_live_[A-Za-z0-9]{16,}\b"),
 "SECRET_ASSIGNMENT":re.compile(rb"(?i)[\"']?(?:refresh_token|client_secret|session_secret|token_encryption_key|discord_bot_token|device_token|api_secret)[\"']?\s*[:=]\s*[\"'][A-Za-z0-9_./+=:-]{16,}[\"']"),
}
MAX_TEXT=48*1024*1024
SENSITIVE_CANONICAL_KEYS={re.sub(r"[_-]", "", k).casefold() for k in SENSITIVE_KEYS}

def strict_json(raw):
    def pairs(items):
        obj={}
        for k,v in items:
            if k in obj:raise ValueError("duplicate JSON key")
            obj[k]=v
        return obj
    def constant(_):
        raise ValueError("non-finite JSON")
    def finite_float(s):
        v=float(s)
        if not math.isfinite(v):raise ValueError("non-finite JSON")
        return v
    return json.loads(raw,object_pairs_hook=pairs,parse_constant=constant,parse_float=finite_float)
def binary_magic(ext,b):
    if ext==".webp":return b[:4]==b"RIFF" and b[8:12]==b"WEBP"
    if ext==".png":return b.startswith(b"\x89PNG\r\n\x1a\n")
    if ext in (".jpg",".jpeg"):return b.startswith(b"\xff\xd8\xff")
    if ext==".gif":return b.startswith((b"GIF87a",b"GIF89a"))
    if ext==".ico":return b.startswith(b"\x00\x00\x01\x00")
    if ext==".woff":return b.startswith(b"wOFF")
    if ext==".woff2":return b.startswith(b"wOF2")
    if ext==".wasm":return b.startswith(b"\x00asm\x01\x00\x00\x00")
    return False
def safe_rel(s):
    return (isinstance(s,str) and s and not s.startswith(("/","\\")) and "\\" not in s and
            all(p not in ("",".","..") and not p.startswith(".") and not any(ord(c)<32 for c in p) for p in s.split("/")))
def label(path):
    return hashlib.sha256(path.encode("utf-8","surrogatepass")).hexdigest()[:16]
def scan_json(obj):
    pending=[obj]
    while pending:
        x=pending.pop()
        if isinstance(x,dict):
            for k,v in x.items():
                if re.sub(r"[_-]", "", k).casefold() in SENSITIVE_CANONICAL_KEYS and v not in (None,"",False,[],{}):return True
                if isinstance(v,(dict,list)):pending.append(v)
        elif isinstance(x,list):pending.extend(v for v in x if isinstance(v,(dict,list)))
    return False
def hashes(p):
    h=hashlib.sha256()
    g=hashlib.sha1();g.update(("blob "+str(p.stat().st_size)+"\0").encode())
    with p.open("rb") as f:
        for b in iter(lambda:f.read(1024*1024),b""):h.update(b);g.update(b)
    return h.hexdigest(),g.hexdigest()
def check(root,manifest,*,show_paths=False,require_static_pins=False):
    root=pathlib.Path(root)
    if root.is_symlink() or not root.is_dir():raise ValueError("private staged artifact directory required")
    if (root/".git").exists() or (root/".github").exists():raise ValueError("not a staged artifact directory")
    cfg=strict_json(pathlib.Path(manifest).read_text("utf-8"))
    if cfg.get("schema")!=1 or not isinstance(cfg.get("files"),list):raise ValueError("invalid inventory")
    allowed={}
    for v in cfg["files"]:
        if not isinstance(v,dict) or not safe_rel(v.get("path")) or v["path"] in allowed:raise ValueError("invalid inventory")
        allowed[v["path"]]=v
    findings=[];seen=set();total=0; dynamic_cache={}; dynamic_count=0
    def mark(p,code):findings.append({"path":p if show_paths else label(p),"reason":code})
    def onerror(_):mark("directory-read-error","READ_ERROR")
    for dirpath,dirs,files in os.walk(root,followlinks=False,onerror=onerror):
        for d in dirs[:]:
            p=pathlib.Path(dirpath)/d
            if p.is_symlink() or not safe_rel(p.relative_to(root).as_posix()):
                mark(p.relative_to(root).as_posix(),"UNSAFE_DIRECTORY");dirs.remove(d)
        for name in files:
            p=pathlib.Path(dirpath)/name;rel=p.relative_to(root).as_posix();total+=1
            seen.add(rel)
            try:
                st=p.lstat()
                if not stat.S_ISREG(st.st_mode) or st.st_nlink!=1 or not safe_rel(rel):
                    mark(rel,"UNSAFE_FILE");continue
                meta=allowed.get(rel);dynamic_validated=False
                if meta is None:
                    if p.suffix==".json" and st.st_size<=4*1024*1024 and (validate_dynamic(root,rel,p.read_bytes(),dynamic_cache) or validate_dynamic03(root,rel,p.read_bytes(),dynamic_cache)):
                        meta={};dynamic_count+=1;dynamic_validated=True
                    else:mark(rel,"NOT_IN_INVENTORY");continue
                ext=p.suffix.lower()
                if require_static_pins and not dynamic_validated and not ("sha256" in meta or "git_blob_sha1" in meta):
                    # A path-only allowlist is insufficient for sign-off on
                    # separation: transformed output needs reviewed byte pins.
                    # Mutable files remain eligible only under their strict
                    # existing schema/reference validator.
                    if not (ext==".json" and meta.get("mutable03") is True):
                        mark(rel,"STATIC_CONTENT_UNPINNED");continue
                if "size" in meta and st.st_size!=meta["size"]:mark(rel,"SIZE_MISMATCH");continue
                if "sha256" in meta or "git_blob_sha1" in meta:
                    sh,g=hashes(p)
                    if ("sha256" in meta and sh!=meta["sha256"]) or ("git_blob_sha1" in meta and g!=meta["git_blob_sha1"]):
                        mark(rel,"PIN_MISMATCH");continue
                with p.open("rb") as f:magic=f.read(32)
                if magic.startswith(b"SQLite format 3\0"):mark(rel,"DATABASE_MAGIC");continue
                if ext in (".zip",".gz"):
                    if not ("sha256" in meta or "git_blob_sha1" in meta):mark(rel,"ARCHIVE_UNREVIEWED")
                    continue
                if magic.startswith((b"PK\x03\x04",b"\x1f\x8b")):mark(rel,"UNEXPECTED_ARCHIVE");continue
                if ext in BIN_EXT:
                    # Existing bytes are pinned in 03 inventory. Magic checks add
                    # defense against mislabeled text or unsupported containers.
                    if not binary_magic(ext,magic):mark(rel,"BINARY_MAGIC_MISMATCH")
                    continue
                if ext not in TEXT_EXT and rel not in ("CNAME",):
                    mark(rel,"UNSUPPORTED_TYPE");continue
                if st.st_size>MAX_TEXT:mark(rel,"TEXT_LIMIT");continue
                raw=p.read_bytes()
                if meta.get("mutable03") is True:
                    if not validate_mutable03(root,rel,raw,dynamic_cache,meta.get("required_entries",[])):
                        mark(rel,"MUTABLE_SCHEMA_HOLD")
                if any(pattern.search(raw) for pattern in PATTERNS.values()):
                    for code,pattern in PATTERNS.items():
                        if pattern.search(raw):mark(rel,code)
                if ext==".json":
                    try:
                        if scan_json(strict_json(raw)):mark(rel,"SENSITIVE_JSON_FIELD")
                    except (ValueError,UnicodeError,RecursionError):mark(rel,"INVALID_JSON")
            except (OSError,ValueError):mark(rel,"READ_ERROR")
    missing=set(allowed)-seen
    for rel in sorted(missing):mark(rel,"EXPECTED_FILE_MISSING")
    return {"status":"HOLD" if findings else "PASS","scanned_files":total,"dynamic_validated":dynamic_count,"inventory_entries":len(allowed),"unseen_inventory_entries":len(missing),"finding_count":len(findings),"findings":findings[:200]}
def main():
    p=argparse.ArgumentParser();p.add_argument("artifact");p.add_argument("--manifest",default=str(pathlib.Path(__file__).with_name("public_inventory01.json")));p.add_argument("--show-paths",action="store_true",help="private terminal only")
    a=p.parse_args()
    try:out=check(a.artifact,a.manifest,show_paths=a.show_paths)
    except Exception:print('{"status":"HOLD","reason":"INVALID_ARTIFACT_OR_INVENTORY"}');return 2
    print(json.dumps(out,ensure_ascii=False));return 0 if out["status"]=="PASS" else 2
if __name__=="__main__":sys.exit(main())
