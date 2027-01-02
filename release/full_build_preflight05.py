"""Read-only complete source snapshot preflight for an offline private release build.

Use a separately extracted source-only directory (no .git metadata). The trusted
ledger is obtained via the source repository API and must be pinned by SHA256.
No clone, download, execution of build scripts, deployment or file changes.
"""
import argparse,hashlib,json,os,pathlib,re,stat,unicodedata

def safe(path):
    return (type(path) is str and bool(path) and '\\' not in path and
            all(p not in ('','.','..','.git') and ':' not in p and not any(ord(c)<32 for c in p)
                for p in path.split('/')))
def read_ledger(path,digest):
    raw=pathlib.Path(path).read_bytes()
    if not re.fullmatch('[0-9a-f]{64}',digest) or hashlib.sha256(raw).hexdigest()!=digest:
        raise ValueError('ledger integrity')
    obj=json.loads(raw)
    expected={};fold=set()
    if type(obj) is not list or not obj:raise ValueError('ledger shape')
    for row in obj:
        if type(row) is not list or len(row)!=4:raise ValueError('ledger entry')
        p,h,n,m=row
        if not safe(p) or not isinstance(h,str) or not re.fullmatch('[0-9a-f]{40}',h) or type(n) is not int or n<0 or m not in ('100644','100755'):
            raise ValueError('ledger entry')
        key=unicodedata.normalize('NFC',p).casefold()
        if key in fold:raise ValueError('ledger ambiguous path')
        fold.add(key);expected[p]=(h,n,m)
    return expected

def verify(root,ledger,ledger_sha256):
    root=pathlib.Path(root)
    if root.is_symlink() or not root.is_dir():raise ValueError('source-only directory')
    expected=read_ledger(ledger,ledger_sha256);found=set();bad={}
    # Do not output sensitive paths or file content.
    def mark(reason):bad[reason]=bad.get(reason,0)+1
    def on_error(_):mark('READ_ERROR')
    for directory,dirs,files in os.walk(root,followlinks=False,onerror=on_error):
        for d in dirs[:]:
            p=pathlib.Path(directory)/d;rel=p.relative_to(root).as_posix()
            if p.is_symlink() or not safe(rel):
                mark('UNSAFE_DIRECTORY');dirs.remove(d)
        for f in files:
            p=pathlib.Path(directory)/f;rel=p.relative_to(root).as_posix()
            try:
                st=p.lstat()
                if not safe(rel) or not stat.S_ISREG(st.st_mode) or st.st_nlink!=1:
                    mark('UNSAFE_FILE');continue
                if rel not in expected:mark('EXTRA_FILE');continue
                found.add(rel);h,n,m=expected[rel]
                if st.st_size!=n or (os.name!='nt' and (bool(st.st_mode&0o111)!=(m=='100755'))):
                    mark('SIZE_OR_MODE');continue
                dig=hashlib.sha1(b'blob '+str(n).encode()+b'\0')
                with p.open('rb') as stream:
                    before=os.fstat(stream.fileno())
                    if (before.st_dev,before.st_ino)!=(st.st_dev,st.st_ino):mark('CHANGED');continue
                    for data in iter(lambda:stream.read(1024*1024),b''):dig.update(data)
                    after=os.fstat(stream.fileno())
                end=p.lstat()
                def identity(s):return (s.st_dev,s.st_ino,s.st_size,s.st_mtime_ns,s.st_ctime_ns)
                if identity(st)!=identity(after) or identity(after)!=identity(end):mark('CHANGED')
                elif dig.hexdigest()!=h:mark('BLOB_MISMATCH')
            except OSError:mark('READ_ERROR')
    missing=len(set(expected)-found)
    if missing:bad['MISSING']=missing
    return {'status':'HOLD' if bad else 'PASS','scope':'SOURCE_SNAPSHOT_ONLY','expected':len(expected),'present':len(found),'issues':bad,'whole_build':False,'windows_mode_check':os.name!='nt'}

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('root');p.add_argument('ledger');p.add_argument('sha256');a=p.parse_args()
    try:r=verify(a.root,a.ledger,a.sha256)
    except (OSError,ValueError,TypeError):r={'status':'HOLD','reason':'INVALID_INPUT','whole_build':False}
    print(json.dumps(r,sort_keys=True));return 0 if r['status']=='PASS' else 1
if __name__=='__main__':raise SystemExit(main())
