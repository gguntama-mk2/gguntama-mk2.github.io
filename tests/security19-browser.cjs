/* Real candidate HTML, local read-only server, no external application traffic. */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const root = process.cwd();
const loginOnly = process.argv.includes('--login-only');
const remainingOnly = process.argv.includes('--remaining-only');
const mobileSheetOnly = process.argv.includes('--mobile-sheet-only');
const iconsOnly = process.argv.includes('--icons-only');
const types = {'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg',
  '.webp':'image/webp','.woff2':'font/woff2','.woff':'font/woff','.avif':'image/avif'};
const server = http.createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.resolve(root, '.' + pathname);
    if (!file.startsWith(root + path.sep) || pathname.split('/').some(p=>p.startsWith('.'))) {
      res.writeHead(403); res.end(); return;
    }
    const body = await fs.readFile(file);
    res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream',
      'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch { res.writeHead(404); res.end(); }
});
async function check(browser, origin, file, width, skin) {
  const context = await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',
    isMobile:width < 500,hasTouch:width < 500});
  let mockAuth = false, authReplies = 0;
  // The only non-local response allowed is a synthetic 401, fulfilled inside the browser.
  await context.route('**/*', async route => {
    const req = route.request(), u = new URL(req.url());
    if (mockAuth && req.method() === 'GET' && u.pathname === '/api/v1/me' &&
        ['http://localhost:8000','https://api.project-t-god.com'].includes(u.origin)) {
      authReplies++;
      return route.fulfill({status:401,contentType:'application/json',
        headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Credentials':'true',
          'Cache-Control':'no-store'},body:'{"detail":"Synthetic signed-out session"}'});
    }
    if (u.origin !== origin || !['GET','HEAD'].includes(req.method())) return route.abort();
    return route.continue();
  });
  const page = await context.newPage();
  const seen = new Set();
  page.on('response', r => {
    const u = new URL(r.url());
    if (u.origin === origin && r.ok()) seen.add(u.pathname);
  });
  try {
    if (!loginOnly) {
    const response = await page.goto(origin+'/'+file+'#combo', {waitUntil:'domcontentloaded',timeout:30000});
    assert.equal(response.status(),200);
    await page.waitForFunction(({skin}) => {
      const host = document.getElementById('cbHost'), root = host?.shadowRoot;
      const link = root?.querySelector('link[rel="stylesheet"]');
      return document.documentElement.dataset.page === 'combo' &&
        !document.documentElement.hasAttribute('data-pt-m30-pending') &&
        link?.sheet && link.href.includes('pt-combo-security14-'+skin+'.css') &&
        root.querySelector('#cb-q') && typeof window.CB?.show === 'function';
    },{skin},{timeout:30000});
    assert.equal(new URL(page.url()).pathname,'/'+file);
    assert(seen.has('/pt-fixed-security15.css'),'fixed CSS HTTP response missing');
    assert(seen.has('/pt-combo-security14-'+skin+'.css'),'combo CSS HTTP response missing');
    const computed = await page.evaluate(() => {
      const root = document.getElementById('cbHost').shadowRoot;
      const q = root.querySelector('#cb-q');
      const html = document.documentElement;
      const old = html.getAttribute('data-cbdrag');
      html.setAttribute('data-cbdrag','');
      const anchor = getComputedStyle(html).overflowAnchor;
      if (old === null) html.removeAttribute('data-cbdrag'); else html.setAttribute('data-cbdrag',old);
      return {box:getComputedStyle(q).boxSizing,anchor,visible:q.getBoundingClientRect().width>0};
    });
    assert.equal(computed.box,'border-box');
    assert.equal(computed.anchor,'none');
    assert(computed.visible,'combo search is not visible');
    console.log('PASS '+file+' combo shadow CSS and drag rule');
    if (iconsOnly) {
      await page.waitForFunction(() => {
        const root=document.getElementById('cbHost')?.shadowRoot;
        return !!root?.querySelector('link[href*="pt-combo-icons-security25.css"]')?.sheet;
      },null,{timeout:15000});
      const icons=await page.evaluate(()=>{
        const root=document.getElementById('cbHost').shadowRoot;
        const sheet=root.querySelector('link[href*="pt-combo-icons-security25.css"]').sheet;
        const rules=Array.from(sheet.cssRules).filter(r=>/^\.ci-[a-z0-9]+$/.test(r.selectorText||'') && /^url\(/.test(r.style?.backgroundImage||''));
        const results=rules.map(rule=>{
          const sample=document.createElement('span');
          sample.className='ci '+rule.selectorText.slice(1);
          root.append(sample);
          const style=getComputedStyle(sample);
          const result={background:style.backgroundImage,display:style.display};
          sample.remove();
          return result;
        });
        return {count:rules.length,valid:results.filter(x=>x.background.includes('/a/')&&x.display==='inline-block').length};
      });
      assert.equal(icons.count,32);
      assert.equal(icons.valid,32);
      assert(seen.has('/pt-combo-icons-security25.css'));
      console.log('PASS '+file+' 32/32 external command icon CSS rules');
      return;
    }
    }
    await page.goto(origin+'/'+file+'?security19=login#login',{waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForFunction(() => {
      const root = document.getElementById('lgHost')?.shadowRoot;
      const link = root?.querySelector('link[rel="stylesheet"]');
      return document.documentElement.dataset.page==='login' &&
        !document.documentElement.hasAttribute('data-pt-m30-pending') &&
        link?.sheet && link.href.includes('pt-login-security13.css') &&
        root.querySelector('#login-discord');
    },null,{timeout:30000});
    assert.equal(new URL(page.url()).pathname,'/'+file);
    assert(seen.has('/pt-login-security13.css'),'login CSS HTTP response missing');
    const login = page.locator('#lgHost').locator('#login-discord');
    const retry = page.locator('#lgHost').locator('#lg-auth-retry');
    await retry.waitFor({state:'visible',timeout:15000});
    assert(!(await login.isVisible()),'login button must be hidden when API is unavailable');
    assert(await page.locator('#lgHost').locator('#lg-error').isVisible());
    console.log('PASS '+file+' login unavailable fails closed');
    mockAuth = true;
    await retry.click();
    await login.waitFor({state:'visible',timeout:15000});
    assert(authReplies>0,'synthetic 401 was not consumed');
    assert(!(await retry.isVisible()),'retry should hide after signed-out response');
    assert(await page.locator('#lgHost').locator('#login-google').isVisible());
    console.log('PASS '+file+' login shadow CSS and synthetic signed-out buttons');
  } finally { await context.close(); }
}
const routes = [
  ['home','hoHost','HO'],['sheet',null,null],['punish','pnHost','PN'],
  ['glossary','glHost','GL'],['update','updHost',null],
  ['players','ptgPlayers',null],['tournaments','ptgTournaments',null],
  ['stage','sgHost','SG'],['gallery','gaHost','GA'],['vs','vsHost','VS'],
  ['privacy','prHost','PR'],['price','pcHost','PC'],['download','dlHost','DL'],
  ['guide','gdHost','GD'],
];
async function remaining(browser, origin, file, width) {
  const context = await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',
    isMobile:width<500,hasTouch:width<500});
  await context.route('**/*', route => {
    const req=route.request(), u=new URL(req.url());
    return u.origin===origin && ['GET','HEAD'].includes(req.method()) ? route.continue() : route.abort();
  });
  let failed=0;
  try {
    for (const [route,host,mod] of (mobileSheetOnly ? routes.filter(r=>r[0]==='sheet') : routes)) {
      const page=await context.newPage();
      try {
        const response=await page.goto(origin+'/'+file+'#'+route,
          {waitUntil:'domcontentloaded',timeout:20000});
        assert.equal(response.status(),200);
        await page.waitForFunction(({route,host,mod})=>{
          const view=document.getElementById('view'+route[0].toUpperCase()+route.slice(1));
          if(typeof window.pageNow!=='function'||window.pageNow()!==route||
             document.documentElement.hasAttribute('data-pt-m30-pending')||
             !view||view.getBoundingClientRect().width<=0||getComputedStyle(view).display==='none') return false;
          if(route==='sheet'){
            if(!window.PTMoveMedia)return false;
            if(document.getElementById('charName'))return !!view.querySelector('input[type="search"]') &&
              !!document.getElementById('charName').textContent.trim();
            const list=view.querySelector('#t02List'),search=view.querySelector('#t02Search');
            const card=list?.querySelector('article.move-card[data-i]');
            return !!search && search.getBoundingClientRect().width>0 && !!card &&
              card.getBoundingClientRect().width>0 && !!card.querySelector('.nt')?.textContent.trim() &&
              !!card.querySelector('button.head');
          }
          const el=document.getElementById(host), content=el?.shadowRoot||el;
          if(!content||!content.textContent.trim()||!content.querySelector('button,a,input,h1,h2,h3,p,table,div'))return false;
          return !mod||typeof window[mod]?.show==='function';
        },{route,host,mod},{timeout:15000});
        assert.equal(new URL(page.url()).pathname,'/'+file);
        assert.equal(await page.locator('[data-pt-lazy-notice="1"]').count(),0);
        console.log('PASS '+file+' '+route+' isolated route render');
      } catch(err) {
        failed++;
        console.error('FAIL '+file+' '+route+' '+err.message.split('\n')[0]);
        if(route==='sheet'){
          try {
            const info=await page.evaluate(()=>{
              const v=document.getElementById('viewSheet');
              const inspect=sel=>{const e=document.querySelector(sel);return e?{count:document.querySelectorAll(sel).length,
                width:Math.round(e.getBoundingClientRect().width),display:getComputedStyle(e).display}:null;};
              return {page:window.pageNow?.(),pageAttr:document.documentElement.dataset.page,
                pending:document.documentElement.dataset.ptM30Pending||null,media:!!window.PTMoveMedia,
                view:v?.className||'',native:inspect('#list article.card[data-i]'),
                list:inspect('#t02List'),search:inspect('#t02Search'),card:inspect('#t02List article.move-card[data-i]'),
                alternate:inspect('#ptM22-pane details.ptM22-card[data-i]'),
                status:document.querySelector('#viewSheet .sp-status')?.textContent.slice(0,200)||null};
            });
            console.error('SHEET_DIAGNOSTIC '+file+' '+JSON.stringify(info));
          }catch(_){}
        }
      }
      finally {await page.close();}
    }
  } finally {await context.close();}
  return failed;
}

(async () => {
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  let failed=0;
  try {
    browser=await chromium.launch({headless:true});
    console.log('Chromium '+browser.version());
    const variants=[['pc.html',1366,'pc'],['m.html',390,'mobile'],['sp.html',390,'mobile']];
    if (remainingOnly || mobileSheetOnly) {
      const selected=mobileSheetOnly?variants.filter(([file])=>file!=='pc.html'):variants;
      const results=await Promise.all(selected.map(([file,width])=>remaining(browser,origin,file,width)));
      failed=results.reduce((a,b)=>a+b,0);
    } else for (const [file,width,skin] of variants) {
      try { await check(browser,origin,file,width,skin); }
      catch(err) { failed++; console.error('FAIL '+file+' '+err.message); }
    }
    assert.equal(failed,0,'Failed page variants');
  } finally { if(browser) await browser.close(); server.close(); }
})().catch(err=>{console.error(err.message);process.exitCode=1;});
