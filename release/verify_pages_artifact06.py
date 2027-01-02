"""Gate a pre-existing GitHub Pages artifact offline; no fetch, build or deploy.
Bind the exact Actions artifact digest and reviewed publication inventory first.
Never extract an archive into a checkout, webroot or production filesystem.
"""
import argparse,hashlib,json,os,pathlib,re,stat,tarfile,tempfile,unicodedata,zipfile
from security_gate01 import check,safe_rel
MAX_ARCHIVE=2*1024**3
MAX_TOTAL=3*1024**3
MAX_MEMBER=512*1024**2
MAX_MEMBERS=30000

def sha_file(path,limit):
    path=pathlib.Path(path);st=path.lstat()
    if not stat.S_ISREG(st.st_mode) or st.st_size>limit:raise ValueError('FILE_TYPE_OR_SIZE')
    h=hashlib.sha256()
    with path.open('rb') as f:
        for part in iter(lambda:f.read(1024**2),b''):h.update(part)
    return h.hexdigest()
def pin(path,expected,limit):
    if not isinstance(expected,str) or not re.fullmatch('[0-9a-f]{64}',expected) or sha_file(path,limit)!=expected:
        raise ValueError('DIGEST_MISMATCH')
def normalized(name,is_dir):
    if name in ('.','./') and is_dir:return None
    if name.startswith('./'):name=name[2:]
    if is_dir:name=name.rstrip('/')
    if (not safe_rel(name) or any(':' in x or x.endswith(('.', ' ')) for x in name.split('/'))
        or any(len(x.encode('utf-8'))>255 for x in name.split('/')) or len(name)>2048):
        raise ValueError('UNSAFE_PATH')
    return name

def verify(archive,archive_sha,inventory,inventory_sha,*,temp_parent=None):
    try:
        pin(archive,archive_sha,MAX_ARCHIVE);pin(inventory,inventory_sha,64*1024**2)
        # Use a fresh private, disposable directory; never accept an output path.
        with tempfile.TemporaryDirectory(prefix='pt-pages-audit-',dir=temp_parent) as tmp:
            root=pathlib.Path(tmp)/'staged';root.mkdir(mode=0o700)
            seen=set();kinds={};total=files=members=0
            with zipfile.ZipFile(archive) as z:
                entries=z.infolist()
                if len(entries)!=1:raise ValueError('ZIP_LAYOUT')
                info=entries[0];mode=(info.external_attr>>16)&0o170000
                if info.filename!='artifact.tar' or info.is_dir() or mode not in (0,stat.S_IFREG) or info.flag_bits&1 or info.file_size>MAX_TOTAL+64*1024**2:
                    raise ValueError('ZIP_LAYOUT')
                with z.open(info) as data,tarfile.open(fileobj=data,mode='r|') as t:
                    for m in t:
                        members+=1
                        if members>MAX_MEMBERS:raise ValueError('MEMBER_LIMIT')
                        if not (m.isdir() or m.isfile()) or m.issparse() or m.linkname or m.size<0:
                            raise ValueError('UNSAFE_MEMBER')
                        if m.isdir() and m.size!=0:raise ValueError('UNSAFE_MEMBER')
                        name=normalized(m.name,m.isdir())
                        if name is None:continue
                        parts=name.split('/');keys=[unicodedata.normalize('NFC','/'.join(parts[:i+1])).casefold() for i in range(len(parts))]
                        key=keys[-1]
                        if key in seen:raise ValueError('DUPLICATE_MEMBER')
                        seen.add(key)
                        # Every parent has exactly one spelling and must remain a directory.
                        for i,k in enumerate(keys):
                            spelling='/'.join(parts[:i+1]);kind='directory' if i<len(keys)-1 or m.isdir() else 'file'
                            if k in kinds and kinds[k]!=(spelling,kind):raise ValueError('PATH_COLLISION')
                            kinds[k]=(spelling,kind)
                        target=root/name
                        if m.isdir():target.mkdir(parents=True,exist_ok=True,mode=0o700);continue
                        total+=m.size;files+=1
                        if total>MAX_TOTAL or m.size>MAX_MEMBER:raise ValueError('SIZE_LIMIT')
                        target.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
                        src=t.extractfile(m)
                        if src is None:raise ValueError('READ_FAILURE')
                        with src, target.open('xb') as out:
                            remaining=m.size
                            while remaining:
                                buf=src.read(min(1024**2,remaining))
                                if not buf:raise ValueError('TRUNCATED_MEMBER')
                                out.write(buf);remaining-=len(buf)
                # Recheck the archive identity after extraction; a matching digest
                # is still not proof of private source or a clean historical repo.
            pin(archive,archive_sha,MAX_ARCHIVE);pin(inventory,inventory_sha,64*1024**2)
            result=check(root,inventory,require_static_pins=True)
            return {'status':result['status'],'scope':'PAGES_ARTIFACT_BYTES_AND_PUBLICATION_GATE',
                    'extracted_files':files,'extracted_bytes':total,'gate':result,
                    'deployed':False,'source_history_verified':False}
    except (OSError,ValueError,TypeError,KeyError,RuntimeError,zipfile.BadZipFile,tarfile.TarError,EOFError,UnicodeError):
        # Do not emit input names, secret text or arbitrary exception messages.
        return {'status':'HOLD','scope':'PAGES_ARTIFACT_BYTES_AND_PUBLICATION_GATE','reason':'INVALID_OR_UNVERIFIED_ARCHIVE','deployed':False}
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('archive');p.add_argument('archive_sha256');p.add_argument('inventory');p.add_argument('inventory_sha256')
    a=p.parse_args();r=verify(a.archive,a.archive_sha256,a.inventory,a.inventory_sha256);print(json.dumps(r,ensure_ascii=False,sort_keys=True));return 0 if r['status']=='PASS' else 2
if __name__=='__main__':raise SystemExit(main())
