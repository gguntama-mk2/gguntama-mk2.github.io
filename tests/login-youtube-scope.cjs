// ログインページ：YouTube の「動画のアップロード」の許可が外れているときの案内（通信はすべて差し替え）
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.resolve(process.env.SITE_ROOT || path.join(__dirname, '..'));
const T = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml' };
(async () => {
  const base = 'https://www.project-t-god.com'; const b = await chromium.launch();   // 本番と同じ住所のつもりで、手元のファイルを返す
  const file = u => { const f = path.join(root, decodeURIComponent(u.pathname)); return f.startsWith(root) && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? { body: fs.readFileSync(f), contentType: T[f.split('.').pop()] || 'application/octet-stream' } : { status: 404, body: '' }; };
  const run = async (page, query, youtube) => {
    const c = await b.newContext({ viewport: page === 'pc.html' ? { width: 1280, height: 900 } : { width: 390, height: 844 } }); const p = await c.newPage();
    await p.route('**/*', r => r.request().url().startsWith(base + '/') ? r.fulfill(file(new URL(r.request().url()))) : r.request().url().includes('/api/v1/me') && /\/api\/v1\/me($|\?)/.test(r.request().url())
      ? r.fulfill({ json: { project_t_id: 'PT-1', display_name: 'tester', primary_email: null, links: { discord: null, google: { username: 'g', email: 'g@example.com' }, youtube }, device_count: 0, csrf_token: 'x', is_admin: false, roles: [] }, headers: { 'access-control-allow-origin': base, 'access-control-allow-credentials': 'true' } })
      : r.abort());
    await p.goto(base + '/' + page + query + '#login', { waitUntil: 'domcontentloaded' });
    const deep = id => p.evaluate(id => { const f = n => { for (const e of n.querySelectorAll('*')) { if (e.id === id) return e; if (e.shadowRoot) { const x = f(e.shadowRoot); if (x) return x; } } }; const e = f(document); return e ? { text: e.textContent, hidden: e.hidden } : null; }, id);
    const all = () => p.evaluate(() => { let t = ''; const f = n => n.querySelectorAll('*').forEach(e => { if (e.shadowRoot) { t += e.shadowRoot.textContent; f(e.shadowRoot); } }); f(document); return t; });
    for (let i = 0; i < 60; i++) { const e = await deep('youtube-info'); if (e && !/ログイン後|状態未確認|公開後/.test(e.text) && (await deep('google-info')).text.includes('g@example')) break; await p.waitForTimeout(250); }
    const out = { info: await deep('youtube-info'), connect: await deep('youtube-connect'), off: await deep('youtube-disconnect'), text: await all() };
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/${page}-${query ? 'error' : youtube && youtube.can_upload === false ? 'old' : 'ok'}.png` });
    await c.close(); return out; };
  for (const page of ['pc.html', 'm.html']) {
    const e = await run(page, '?pt_error=youtube_upload_missing&pt_provider=youtube', null);
    assert(e.text.includes('「動画のアップロード」の許可が外れていました'), page + ' error text'); assert.equal(e.connect.hidden, false); assert.equal(e.info.text, '未連携');
    const o = await run(page, '', { channel_id: 'UC1', channel_title: 'ch', can_upload: false }); assert(o.info.text.includes('動画の投稿の許可がありません')); assert.equal(o.off.hidden, false);
    for (const v of [true, null, undefined]) assert.equal((await run(page, '', { channel_id: 'UC1', channel_title: 'ch', can_upload: v })).info.text, 'ch / UC1');
    console.log('PASS', page);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
