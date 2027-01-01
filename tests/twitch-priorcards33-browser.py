"""Actual Chromium with only the exact LIVE main fragment and existing CSS/JS.
All HTTP(S) is fulfilled from fixed checkout or synthetic fixtures, otherwise aborted.
No provider API, image fetch, storage mutation on production or external request.
"""
import json,re,sys,datetime,mimetypes
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect

ROOT=Path(sys.argv[1] if len(sys.argv)>1 else '.').resolve()
SITE='https://www.project-t-god.com'
API='https://api.project-t-god.com'
START=1798779642
FIXTIME=datetime.datetime.fromtimestamp(START,datetime.timezone(datetime.timedelta(hours=9)))
LABEL=f'{FIXTIME:%m/%d %H:%M:%S}'
LABELS_ONLY='--labels-only' in sys.argv
H={'access-control-allow-origin':'*','access-control-expose-headers':'X-PT-Live-State,Retry-After','cache-control':'no-store'}
JS={'/assets/pt-live/youtube02.js','/assets/pt-live/phase1.js'}

def document(layout):
    src=(ROOT/layout).read_text()
    main=re.search(r'<main\b[^>]*\bid="pt-live"[^>]*>[\s\S]*?</main>',src).group(0)
    # No unrelated scripts or remote assets from the page chrome.
    main=re.sub(r'<script\b[^>]*>[\s\S]*?</script>','',main,flags=re.I)
    head=re.search(r'<html\b[^>]*>',src,re.I).group(0)
    body=re.search(r'<body\b[^>]*>',src,re.I).group(0)
    styles=[x for x in re.findall(r'<link\b[^>]*>',src,re.I) if re.search(r'rel=["\']stylesheet["\']',x,re.I)]
    return '<!doctype html>'+head+'<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+''.join(styles)+'</head>'+body+main+'<script src="/assets/pt-live/youtube02.js"></script><script src="/assets/pt-live/phase1.js"></script></body></html>'

class Case:
    def __init__(self,browser,layout,width):
        self.layout=layout;self.width=width;self.age=0;self.mode='fresh';self.stamp=START
        self.calls=[];self.errors=[];self.blocked=[];self.css=set()
        self.ctx=browser.new_context(viewport={'width':width,'height':920},device_scale_factor=1,is_mobile=layout=='live-m.html',has_touch=layout=='live-m.html',service_workers='block')
        self.ctx.add_init_script("""(() => {
          window.__age=0;const start=1798779642000;
          Date.now=()=>start+window.__age*1000;
          Object.defineProperty(performance,'now',{value:()=>window.__age*1000});
          const interval=window.setInterval;
          window.setInterval=(f,d,...a)=>{if(d===1000){window.__tick=f;return 1;}return interval(f,d,...a);};
        })()""")
        self.ctx.route('**/*',self.route)
        self.page=self.ctx.new_page();self.page.on('pageerror',lambda e:self.errors.append(str(e)))
    def route(self,r):
        u=urlsplit(r.request.url)
        if u.netloc=='www.project-t-god.com':
            if u.path=='/'+self.layout:
                r.fulfill(content_type='text/html; charset=utf-8',body=document(self.layout));return
            if u.path in JS:
                r.fulfill(content_type='application/javascript',body=(ROOT/u.path[1:]).read_bytes());return
            if u.path.endswith('.css'):
                p=(ROOT/u.path[1:]).resolve()
                if p.is_relative_to(ROOT) and p.is_file():
                    self.css.add(u.path);r.fulfill(content_type='text/css',body=p.read_bytes());return
        if u.netloc=='api.project-t-god.com' and u.path in ('/api/live/v1/streams','/api/live/v2/youtube/streams'):
            self.calls.append((self.age,u.path,self.mode))
            t=START+self.age
            if u.path.endswith('/youtube/streams'):
                data={'schema':'pt-youtube-live-display/2','published':True,'checked_at':t,'observed_at':t,'items':[{'provider':'youtube','status':'LIVE','provider_stream_id':'ABCDEFGHIJK','official_url':'https://www.youtube.com/watch?v=ABCDEFGHIJK','checked_at':t,'display_name':'Gamma','title':'YouTube fixture','game_evidence':'registered_channel','viewer_count':30,'started_at':t-60,'language':'ja'}]}
            elif self.mode=='wait':
                r.fulfill(status=204,headers={**H,'X-PT-Live-State':'waiting','Retry-After':'60'});return
            else:
                items=[] if self.mode=='zero' else [{'provider':'twitch','status':'LIVE','provider_stream_id':str(i+1),'official_url':'https://www.twitch.tv/'+n.lower(),'checked_at':self.stamp,'display_name':n,'title':'格闘ゲーム配信 Fixture '+n,'viewer_count':100+i,'started_at':self.stamp-90,'language':'en' if i else 'ja'} for i,n in enumerate(['Alpha','Beta'])]
                data={'schema':'pt-live-display/1','published':True,'checked_at':t,'providers':[{'provider':'chzzk','status':'UNKNOWN'},{'provider':'twitch','status':'COMPLETE','checked_at':self.stamp}],'items':items}
            r.fulfill(status=200,headers=H,content_type='application/json',body=json.dumps(data));return
        self.blocked.append(r.request.url)
        r.abort()
    def tick(self,t,mode=None,stamp=None):
        if mode is not None:self.mode=mode
        if stamp is not None:self.stamp=stamp
        self.age=t
        self.page.evaluate('(t)=>{window.__age=t;window.__tick()}',t)
        self.page.wait_for_timeout(180)
    @property
    def prior(self):return self.page.locator('#live-streams > article[data-observation="previous"]')
    @property
    def live(self):return self.page.locator('#live-streams > article:not([data-observation="previous"])')
    def open(self):
        self.page.goto(SITE+'/'+self.layout)
        expect(self.live).to_have_count(3,timeout=8000)
        assert {'/assets/pt-live/phase1.css','/assets/pt-live/compact03.css'}<=self.css,self.css
    def wait(self):
        for t in (300,420,540,599):self.tick(t)
        expect(self.live).to_have_count(3)
        self.tick(600,'wait')
        expect(self.prior).to_have_count(2,timeout=8000)
        expect(self.live).to_have_count(1)
    def close(self):self.ctx.close()

def check(label,fn):
    fn();print('PASS '+label,flush=True)

def cards(c):
    expect(c.prior).to_have_count(2)
    assert set(c.prior.locator('.ptl-row-name').all_text_contents())=={'Alpha','Beta'}
    expect(c.live).to_have_count(1)
    expect(c.page.locator('#live-count')).to_have_text('件数：1')
    expect(c.page.locator('#live-filter-summary')).to_contain_text('Twitch 前回確認 2件（現在未確認）')
def labels(c):
    for n in c.prior.all():
        expect(n.locator('.ptl-prior-badge')).to_be_visible()
        expect(n.locator('.ptl-prior-badge')).to_have_text('確認待ち')
        expect(n.locator('.ptl-row-elapsed')).to_be_visible()
        expect(n.locator('.ptl-row-elapsed')).to_have_text('現在未確認')
        expect(n.locator('.ptl-row-foot small')).to_be_visible()
        expect(n.locator('.ptl-row-foot small')).to_have_text('最終確認 '+LABEL)
        assert n.locator('img').count()==0 and '100人' not in n.inner_text() and '101人' not in n.inner_text()
        assert n.locator('.ptl-row-name').get_attribute('href').startswith('https://www.twitch.tv/')
def geometry(c):
    # New card itself, visible labels and clock must fit the existing list at each width.
    # Native browser geometry + computed CSS; not a DOM mock.
    g=c.prior.evaluate_all("""xs=>xs.map(n=>{
      const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height}};
      const style=getComputedStyle(n);
      return {card:rect(n),list:rect(n.parentElement),parts:[...n.querySelectorAll('.ptl-prior-badge,.ptl-row-elapsed,.ptl-row-foot small')].map(e=>({r:rect(e),text:e.textContent,scroll:e.scrollWidth,client:e.clientWidth})),border:style.borderLeftStyle,display:style.display};
    })""")
    for d in g:
        a,b=d['card'],d['list']
        assert d['border']=='dashed' and d['display']=='grid',d
        assert a['x']>=b['x']-1 and a['right']<=b['right']+1 and a['right']<=c.width+1,d
        for p in d['parts']:
            r=p['r']
            assert r['w']>0 and r['h']>0 and r['x']>=a['x']-1 and r['right']<=a['right']+1 and r['y']>=a['y']-1 and r['bottom']<=a['bottom']+1 and p['scroll']<=p['client']+2,(c.width,d,p)
def zero(c):
    c.tick(660,'zero',START+660)
    expect(c.prior).to_have_count(0,timeout=8000)
    expect(c.live).to_have_count(1)
    expect(c.page.locator('#live-streams')).not_to_contain_text('Alpha')
    expect(c.page.locator('#live-filter-summary')).not_to_contain_text('前回確認')
    expect(c.page.locator('#live-count')).to_have_text('件数：1')
    assert c.calls[-1][0]==660,c.calls
    assert not c.errors,c.errors
def outcome(c):
    # No additional provider reads or image requests caused by the prior-card render.
    tw=[a for a,p,m in c.calls if p=='/api/live/v1/streams']
    yt=[a for a,p,m in c.calls if p=='/api/live/v2/youtube/streams']
    assert tw==[0,300,420,540,600,660],tw
    assert yt==[0,300,600],yt
    assert not any('jtvnw.net' in u or 'ytimg.com' in u for u in c.blocked),c.blocked
    print('MOCK_REQUESTS',json.dumps({'twitch_times':tw,'youtube_times':yt,'blocked':len(c.blocked),'provider_network':0}),flush=True)

n=0;failed=[]
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-component-update','--disable-sync'])
    print('BROWSER Chromium '+browser.version,flush=True)
    for layout,width in [('live.html',1280),('live-m.html',390),('live-m.html',320)]:
        c=Case(browser,layout,width);prefix=f'{layout} {width}px'
        try:
            c.open();c.wait()
            for name,f in ([('visible_labels_fixed_time_no_live_metadata',labels)] if LABELS_ONLY else [('retain_ordinary_rows_count',cards),('visible_labels_fixed_time_no_live_metadata',labels),('computed_style_geometry',geometry),('confirmed_zero_remove',zero),('request_schedule_unchanged',outcome)]):
                try:check(prefix+' '+name,lambda f=f:f(c));n+=1
                except Exception as e:failed.append(prefix+' '+name);print('FAIL '+prefix+' '+name+' '+str(e)[:2500],flush=True)
        except Exception as e:failed.append(prefix+' setup');print('FAIL '+prefix+' setup '+str(e)[:2500],flush=True)
        finally:c.close()
    browser.close()
total=3 if LABELS_ONLY else 15
print(f'RESULT {n}/{total} PASS failures={len(failed)}',flush=True)
sys.exit(n!=total or bool(failed))
