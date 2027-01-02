"""Create a new private artifact-only directory. No upload, git, or network.
Run only on a quiescent staged _site and trusted owner-only destination parent.
"""
import argparse,hashlib,json,os,pathlib,shutil,stat,sys
from security_gate01 import check,safe_rel

def export(source,inventory,destination):
    source=pathlib.Path(source).absolute();destination=pathlib.Path(destination).absolute()
    # Require a real local private parent; do not publish into a live directory.
    parent=destination.parent
    if not parent.is_dir() or parent.resolve()!=parent or stat.S_IMODE(parent.stat().st_mode)&0o077 or parent.stat().st_uid!=os.geteuid():
        raise ValueError("owner-only destination parent required")
    if source.resolve()!=source or source==parent or source in parent.parents or destination==source or destination in source.parents:
        raise ValueError("separate staging and destination required")
    if os.path.lexists(destination):raise FileExistsError("destination exists")
    baseline=check(source,inventory,require_static_pins=True)
    if baseline["status"]!="PASS":return {"status":"HOLD","reason":"SOURCE_GATE","findings":baseline["finding_count"]}
    destination.mkdir(mode=0o700)
    try:
        receipt={}
        for current,dirs,names in os.walk(source,followlinks=False):
            for d in dirs:
                p=pathlib.Path(current)/d
                if p.is_symlink() or not safe_rel(p.relative_to(source).as_posix()):raise ValueError("unsafe source directory")
            for name in names:
                p=pathlib.Path(current)/name;rel=p.relative_to(source).as_posix()
                if not safe_rel(rel):raise ValueError("unsafe source file")
                out=destination/rel;out.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
                fd=os.open(p,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
                with os.fdopen(fd,"rb") as f, out.open("xb") as g:
                    before=os.fstat(f.fileno())
                    if not stat.S_ISREG(before.st_mode) or before.st_nlink!=1:raise ValueError("unsafe source file")
                    h=hashlib.sha256();size=0
                    for chunk in iter(lambda:f.read(1024*1024),b""):
                        h.update(chunk);size+=len(chunk);g.write(chunk)
                    after=os.fstat(f.fileno())
                    if (before.st_size,before.st_mtime_ns,before.st_ino)!=(after.st_size,after.st_mtime_ns,after.st_ino) or size!=after.st_size:
                        raise ValueError("source changed during copy")
                    receipt[rel]=(size,h.hexdigest())
        result=check(destination,inventory,require_static_pins=True)
        if result["status"]!="PASS" or result["scanned_files"]!=baseline["scanned_files"] or len(receipt)!=result["scanned_files"]:
            raise ValueError("destination gate")
        for rel,(size,digest) in receipt.items():
            out=destination/rel;h=hashlib.sha256()
            with out.open("rb") as f:
                for chunk in iter(lambda:f.read(1024*1024),b""):h.update(chunk)
            if out.stat().st_size!=size or h.hexdigest()!=digest:raise ValueError("copy mismatch")
        packed=json.dumps(receipt,sort_keys=True,separators=(",",":")).encode()
        return {"status":"PASS","files_copied":len(receipt),"inventory_sha256":hashlib.sha256(packed).hexdigest(),"scope":"PRIVATE_STAGING_ONLY"}
    except BaseException:
        # Remove exclusively created staging directory only; never source.
        shutil.rmtree(destination)
        raise

def main():
    p=argparse.ArgumentParser();p.add_argument("source");p.add_argument("inventory");p.add_argument("destination");a=p.parse_args()
    try:result=export(a.source,a.inventory,a.destination)
    except Exception:result={"status":"HOLD","reason":"UNSAFE_OR_FAILED_EXPORT"}
    print(json.dumps(result));return 0 if result["status"]=="PASS" else 2
if __name__=="__main__":sys.exit(main())
