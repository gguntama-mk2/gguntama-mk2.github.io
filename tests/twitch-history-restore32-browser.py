"""Isolated Chromium (real DOM/storage), fixed PC/M history sections, all HTTP intercepted.
Usage: python test_history_restore.py BASE_DIR CANDIDATE_DIR [--red].
No external network, provider traffic, or production writes.
"""
import json, re, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlsplit, parse_qs
BASE=Path(sys.argv[1]); SRC=Path(sys.argv[2])
RED='--red' in sys.argv
NOW=int(time.time()); ORIGIN='https://www.project-t-god.com'; API='https://api.project-t-god.com'
def row(p='twitch',login='alpha',name='Alpha',age=600):
    if p=='youtube': login='UC'+'A'*22
    x=dict(provider=p,login=login,name=name,start=NOW-age-100,last_seen=NOW-age,end=NOW-age,seconds=100,titles=['Fixture '+name],
        url=('https://www.twitch.tv/'+login if p=='twitch' else 'https://www.youtube.com/channel/'+login),
        archive=('https://www.twitch.tv/'+login+'/videos?filter=archives&sort=time' if p=='twitch' else 'https://www.youtube.com/watch?v=ABCDEFGHIJK'))
    return x
def result(rows,*,avail=None,page=1,pages=1,channels=None):
    av=avail or {'twitch':True,'youtube':True,'chzzk':False}
    if channels is None:channels=[dict(provider=x['provider'],login=x['provider']+':'+x['login'],name=x['name'],streams=1,seconds=100) for x in rows]
    return dict(schema='pt-live-history/2',page=page,pages=pages,items=rows,channels=channels,summary=dict(streams=len(rows),seconds=100*len(rows),channels=len(rows)),observed_at=max((x['last_seen'] for x in rows),default=None),available=av)
def legacy(rows,*,page=1,pages=1,channels=None):
    x=result(rows,page=page,pages=pages,channels=channels);x['schema']='pt-live-history/1'
    x['channels']=[dict(y,login=y['login'].split(':')[1]) for y in x['channels']]
    return x
T=row(); Y=row('youtube',name='Bravo')
class Case:
    def __init__(self,browser,layout):
        self.ctx=browser.new_context(viewport={'width':390 if layout=='live-m.html' else 1280,'height':850},service_workers='block')
        self.page=self.ctx.new_page();self.layout=layout;self.mode='full';self.calls=[];self.offset=0
        self.ctx.add_init_script("""(() => {
          const s=window.setTimeout;window.setTimeout=(f,d,...a)=>s(f,d>=1500&&d<=3000?20:d,...a);
          const original=Date.now;Date.now=()=>original()+Number(sessionStorage.getItem('fixture-clock-offset')||0);
          window.emitted=[];document.addEventListener('pt-live-recent-history',e=>window.emitted.push(e.detail.service));
        })()""")
        self.ctx.route('**/*',self.route)
    def route(self,r):
        u=urlsplit(r.request.url)
        if u.netloc=='www.project-t-god.com' and u.path=='/'+self.layout:
            original=(BASE/self.layout).read_text()
            match=re.search(r'<section\b[^>]*\bid="live-past"[^>]*>.*?</section>',original,re.S)
            if not match:raise AssertionError('history section not found')
            r.fulfill(content_type='text/html',body='<!doctype html><meta charset=utf-8>'+match.group(0)+'<script src="/assets/pt-live/history01.js"></script>')
        elif u.netloc=='www.project-t-god.com' and u.path=='/assets/pt-live/history01.js':
            r.fulfill(content_type='application/javascript',body=(SRC/'assets/pt-live/history01.js').read_text())
        elif u.netloc=='api.project-t-god.com' and u.path in ('/api/live/v1/history','/api/live/v2/history'):
            self.calls.append((u.path,u.query))
            h={'Access-Control-Allow-Origin':'*','Access-Control-Expose-Headers':'X-PT-Live-State,Retry-After','Cache-Control':'no-store'}
            if self.mode=='fail' or (self.mode=='partial-v1-fail' and u.path=='/api/live/v1/history'):r.fulfill(status=503,headers=h,body='');return
            if self.mode=='deny':r.fulfill(status=403,headers=h,body='');return
            if self.mode=='wait' and u.path=='/api/live/v1/history':
                r.fulfill(status=204,headers=dict(h,**{'X-PT-Live-State':'waiting','Retry-After':'60'}));return
            if self.mode in ('partial','partial-v1-fail') and u.path=='/api/live/v2/history':
                x=result([Y],avail={'twitch':False,'youtube':True,'chzzk':False})
            elif u.path=='/api/live/v1/history':
                x=legacy([] if self.mode=='zero' else [T])
            else:
                p=parse_qs(u.query).get('provider',['all'])[0]
                x=result([] if self.mode=='zero' else [Y] if p=='youtube' else [T,Y])
            r.fulfill(status=200,headers=h,content_type='application/json',body=json.dumps(x))
        else:r.abort()
    def open(self):
        self.page.goto(ORIGIN+'/'+self.layout);self.page.wait_for_timeout(70)
    def done(self):
        expect(self.page.locator('#live-past')).not_to_have_attribute('aria-busy','true',timeout=5000)
    def show(self,name):
        expect(self.page.locator('#live-past-rows')).to_contain_text(name,timeout=3000)
    def status(self,word):
        expect(self.page.locator('#live-past-status')).to_contain_text(word,timeout=3000)
    def tab(self,p):
        self.page.locator('[data-history-provider="'+p+'"]').click(force=True);self.done()
    def error_reload(self,mode='fail'):
        self.mode=mode;self.calls.clear();self.open();self.done()
    def close(self):self.ctx.close()

def restore_reload(c):
    c.open();c.show('Alpha');c.show('Bravo')
    c.error_reload()
    c.show('Alpha');c.show('Bravo');c.status('保存済み')
    assert len(c.calls)==3,c.calls # original 2 v2 attempts + v1 fallback, no additional fetch
    assert c.page.evaluate('window.emitted')==[], 'cached data must not announce a new observation'

def partial_reload(c):
    c.open();c.show('Alpha');c.error_reload('partial')
    c.show('Alpha');c.show('Bravo');c.status('保存済み')
    assert len(c.calls)==1,c.calls

def exact_twitch(c):
    c.open();c.show('Alpha');c.tab('twitch');c.show('Alpha')
    c.error_reload();c.tab('twitch')
    c.show('Alpha');c.status('保存済み')
    expect(c.page.locator('#live-past-rows')).not_to_contain_text('Bravo')
    expect(c.page.locator('[data-history-provider=twitch]')).to_have_attribute('aria-pressed','true')

def planned_wait(c):
    c.open();c.show('Alpha');c.tab('twitch');c.show('Alpha')
    c.mode='full';c.open();c.show('Bravo');c.mode='wait';c.calls.clear();c.tab('twitch')
    c.show('Alpha');c.status('保存済み')
    assert len(c.calls)==1,c.calls

def zero_replaces(c):
    c.open();c.show('Alpha')
    c.mode='zero';c.open();c.done()
    expect(c.page.locator('#live-past-empty')).to_be_visible()
    c.error_reload()
    expect(c.page.locator('#live-past-rows')).not_to_contain_text('Alpha')
    expect(c.page.locator('#live-past-status')).not_to_contain_text('保存済み')
def expired(c):
    c.open();c.show('Alpha')
    c.page.evaluate("sessionStorage.setItem('fixture-clock-offset', String(25*3600000))")
    c.error_reload()
    expect(c.page.locator('#live-past-rows')).not_to_contain_text('Alpha')
    expect(c.page.locator('#live-past-status')).not_to_contain_text('保存済み')
def no_cross_scope(c):
    c.open();c.show('Bravo')
    c.mode='fail';c.tab('twitch')
    expect(c.page.locator('[data-history-provider=all]')).to_have_attribute('aria-pressed','true')
    c.show('Bravo')
def storage_disabled(c):
    c.ctx.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('disabled')}})")
    c.open();c.show('Alpha');c.error_reload()
    expect(c.page.locator('#live-past-rows')).not_to_contain_text('Alpha')
def no_deny_replay(c):
    c.open();c.show('Alpha');c.error_reload('deny')
    expect(c.page.locator('#live-past-rows')).not_to_contain_text('Alpha')
    expect(c.page.locator('#live-past-status')).not_to_contain_text('保存済み')
def tab_cached_from_partial(c):
    # A confirmed Twitch-only response should still be restorable after a reload
    # when the unified endpoint is unavailable. Save exact Twitch scope first.
    c.open();c.show('Alpha');c.tab('twitch');c.show('Alpha')
    c.error_reload('partial-v1-fail');c.tab('twitch');c.show('Alpha');c.status('保存済み')

tests=[tab_cached_from_partial] if '--limited' in sys.argv else [restore_reload] if RED else [restore_reload,partial_reload,exact_twitch,planned_wait,zero_replaces,expired,no_cross_scope,storage_disabled,no_deny_replay,tab_cached_from_partial]
fail=[];n=0
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage'])
    for layout in (['live.html'] if RED else ['live.html','live-m.html']):
        for test in tests:
            c=Case(browser,layout)
            try:test(c);print('PASS',layout,test.__name__,flush=True);n+=1
            except Exception as e:
                print('FAIL',layout,test.__name__,str(e)[:1800],flush=True);fail.append((layout,test.__name__))
            finally:c.close()
    browser.close()
print(f'RESULT {n}/{n+len(fail)} PASS',flush=True)
sys.exit(bool(fail))
