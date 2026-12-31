/* 「公開した内容」と「画面に出る内容」が同じかを、本物のブラウザで照らし合わせる見張り（2026-12-28 のプレイヤーページの不具合の再発防止）。
   使い方: node tests/content_watch.cjs            … 本番（https://www.project-t-god.com）を見る
           node tests/content_watch.cjs _site      … 組み立てたサイトを、本番の公開データと合わせて見る
   ログインはしない。来場者の数・閲覧の記録には数えない。書き込みは一切しない。 */
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const DIR = process.argv[2] ? path.resolve(process.argv[2]) : '', SITE = 'https://www.project-t-god.com/', API = 'https://api.project-t-god.com/api/v1/';
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2' };
let bad = 0;
const check = (name, ok, more) => { if (!ok) bad++; console.log((ok ? 'OK  ' : 'NG  ') + name + (ok || more === undefined ? '' : ' → ' + JSON.stringify(more).slice(0, 700))); if (!ok) console.log('::error::' + name); };
const get = async (url, n = 3) => { for (let i = 1; ; i++) try { const r = await fetch(url, { headers: { Origin: SITE.slice(0, -1), 'User-Agent': 'Mozilla/5.0 (PROJECT T content watch)' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.text(); } catch (e) { if (i >= n) throw new Error(url + ': ' + e.message); await new Promise(z => setTimeout(z, 5000 * i)); } };

(async () => {
  const pubText = await get(API + 'community/published'), pub = JSON.parse(pubText), data = pub.data, people = data.players.filter(p => !p.hidden);
  const sheet = JSON.parse(await get(API + 'checksheet/overrides')).characters, punish = JSON.parse(await get(API + 'net-published')).characters;
  const live = JSON.parse(await get(SITE + 'combos-live.json'));
  /* 古い下書き：公開データより人も大会も少ない、昔の状態をまねる */
  const oldDraft = JSON.stringify({ ...data, players: data.players.slice(0, 5), tournaments: [], events: [] });
  const oldCache = JSON.stringify({ version: 1, published_at: 0, etag: '', data: { ...data, players: data.players.slice(0, 7) } });
  const browser = await chromium.launch(process.env.PT_CHROME ? { executablePath: process.env.PT_CHROME } : {});
  const store = new Map();                                  // 同じファイルは 1 回だけ取りに行く（サーバーに負担をかけない）
  const open = async (width, leftovers) => {
    const c = await browser.newContext({ viewport: { width, height: 900 }, locale: 'ja-JP', timezoneId: 'Asia/Tokyo', serviceWorkers: 'block' });
    await c.route('**/*', async r => {
      const u = r.request().url();
      if (/\/api\/v1\/(visit|trail)/.test(u) || r.request().method() !== 'GET') return r.abort();
      if (u.startsWith(API + 'community/published')) return r.fulfill({ status: 200, headers: { 'content-type': 'application/json', 'access-control-allow-origin': SITE.slice(0, -1) }, body: pubText });
      if (DIR && u.startsWith(SITE)) { const f = path.join(DIR, decodeURIComponent(new URL(u).pathname)); if (f.startsWith(DIR) && fs.existsSync(f) && fs.statSync(f).isFile()) return r.fulfill({ status: 200, headers: { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' }, body: fs.readFileSync(f) }); }
      if (!u.startsWith(SITE) && !u.startsWith(API)) return r.abort();
      const key = u.split('#')[0];
      if (!store.has(key)) store.set(key, fetch(key, { headers: { Origin: SITE.slice(0, -1), 'User-Agent': 'Mozilla/5.0 (PROJECT T content watch)' } }).then(async x => ({ status: x.status, headers: { 'content-type': x.headers.get('content-type') || 'application/octet-stream', 'access-control-allow-origin': SITE.slice(0, -1) }, body: Buffer.from(await x.arrayBuffer()) })));
      try { return await r.fulfill(await store.get(key)); } catch (e) { store.delete(key); return r.abort().catch(() => {}); }
    });
    const page = await c.newPage(), errors = []; page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
    if (leftovers) {
      await page.goto(SITE + 'about.html', { waitUntil: 'domcontentloaded' });
      await page.evaluate(([d, k]) => { localStorage.setItem('PROJECT_T_ADMIN_COMMUNITY_DRAFT_V1', d); localStorage.setItem('PROJECT_T_COMMUNITY_PUBLISHED_V1', k); }, [oldDraft, oldCache]);
    }
    return { c, page, errors };
  };

  for (const [file, width] of [['pc.html', 1400], ['m.html', 390]]) for (const leftovers of [false, true]) {
    const tag = file + (leftovers ? '（古い下書きと控えが残ったブラウザ）' : '（はじめてのブラウザ）'), { c, page, errors } = await open(width, leftovers);
    /* プレイヤー：公開した人が全員、地域→国→区分をたどって出てくるか */
    await page.goto(SITE + file + '#players', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForSelector('#ptgPlayers .ptg-region', { state: 'attached', timeout: 90000 });
    await page.waitForFunction(v => window.PTCommunityPublished && window.PTCommunityPublished.version === v, pub.version, { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(3000);
    const seen = await page.evaluate(async () => {
      const wait = () => new Promise(z => setTimeout(z, 15)), q = s => [...document.querySelectorAll('#ptgPlayers ' + s)], out = new Set();
      for (const r of q('.ptg-region').map(e => e.dataset.region)) {
        q('.ptg-region').find(e => e.dataset.region === r).click(); await wait();
        for (const k of q('.ptg-country').map(e => e.dataset.country)) {
          q('.ptg-country').find(e => e.dataset.country === k).click(); await wait();
          for (const t of ['pro', 'highlevel', 'streamer']) { const b = q('[data-cat="' + t + '"]')[0]; if (b) { b.click(); await wait(); q('#ptgPlayerResults [data-player]').forEach(e => out.add(e.dataset.player)); } }
          q('.ptg-region').find(e => e.dataset.region === r).click(); await wait();
        }
      }
      return [...out];
    });
    const lost = people.filter(p => !seen.includes(p.id)).map(p => p.name);
    check(tag + ' プレイヤー ' + (people.length - lost.length) + '/' + people.length + '人が一覧から開ける', !lost.length, lost);
    /* 大会の予定：公開した予定が、その月の一覧に出るか */
    await page.evaluate(() => setPage('tournaments')); await page.waitForTimeout(6000);
    const events = data.events.filter(e => !e.hidden && /^\d{4}-\d{2}/.test(e.start_date || '')), months = [...new Set(events.map(e => e.start_date.slice(0, 7)))];
    const byMonth = await page.evaluate(async ms => {
      const out = {}, root = document.getElementById('ptgTournaments'), find = () => [...root.querySelectorAll('select')].find(s => [...s.options].some(o => /^\d{4}-\d{2}$/.test(o.value)));
      if (!find()) return { error: '月を選ぶ欄がありません' };
      for (const m of ms) { const sel = find(); sel.value = m; sel.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(z => setTimeout(z, 400)); out[m] = root.innerText; }
      return out;
    }, months);
    const norm = s => String(s).normalize('NFKC').toLowerCase().replace(/\s+/g, ' '), gone = events.filter(e => !norm(byMonth[e.start_date.slice(0, 7)] || '').includes(norm(e.name))).map(e => e.start_date + ' ' + e.name);
    check(tag + ' 大会の予定 ' + (events.length - gone.length) + '/' + events.length + '件が、その月に出る', !byMonth.error && !gone.length, byMonth.error || gone);
    /* 大会の結果：公開した大会が全部出るか */
    await page.locator('#ptgTournaments button', { hasText: '大会結果・戦績' }).first().click(); await page.waitForTimeout(2500);
    const text = await page.evaluate(async () => { const root = document.getElementById('ptgTournaments'); let t = root.innerText; for (let i = 0; i < 60; i++) { const b = [...root.querySelectorAll('button')].find(b => /^次|次へ|もっと/.test(b.textContent.trim()) && !b.disabled && b.getClientRects().length); if (!b) break; b.click(); await new Promise(z => setTimeout(z, 120)); t += '\n' + root.innerText; } return t; });
    const noResult = data.tournaments.filter(t => !t.hidden && !norm(text).includes(norm(t.name))).map(t => t.name);
    check(tag + ' 大会の結果 ' + (data.tournaments.length - noResult.length) + '/' + data.tournaments.length + '件が出る', !noResult.length, noResult);
    /* コンボ：公開したコンボの数と、画面の数 */
    await page.evaluate(() => setPage('combo')); await page.waitForTimeout(8000);
    const counts = await page.evaluate(async ids => { const out = {}; for (const id of ids) { current = id; renderChars(); onCharChanged(); await new Promise(z => setTimeout(z, 250)); const cb = document.getElementById('cbHost').shadowRoot, every = cb.querySelector('.strow[data-k="*"]'); if (every) every.click();   /* PC版は始動技ごとに出すので「すべて表示」にして数える */ out[id] = cb.querySelectorAll('.combo').length; } return out; }, Object.keys(live.combos));
    const wrong = Object.keys(live.combos).filter(id => counts[id] !== live.combos[id].filter(c => c.av === undefined).length).map(id => [id, counts[id], live.combos[id].filter(c => c.av === undefined).length]);
    check(tag + ' コンボ ' + Object.keys(live.combos).length + '人分の数が、公開した数と同じ', !wrong.length, wrong);
    if (!leftovers) {                // 古い下書きの影響を受けない機能なので、1 回だけ確かめる
    /* 技チェックシート：公開した技の名前・コマンド・発生が、公開した順番で全部出るか */
    await page.evaluate(() => setPage('sheet'));
    await page.waitForFunction(() => window.PTOVR && window.PTOVR.status === 'ok', null, { timeout: 60000 }).catch(() => {});
    const state = await page.evaluate(() => window.PTOVR ? window.PTOVR.status + ' ' + window.PTOVR.reason : 'なし');
    check(tag + ' 技チェックシートが公開データを受け取る', state.startsWith('ok'), state);
    const show = id => page.evaluate(async id => { current = id; renderChars(); onCharChanged(); }, id);
    const flat = x => String(x).normalize('NFKC').toLowerCase().replace(/\s+/g, '');
    const fits = (row, w) => !!row && flat(row[0]) === flat(w[0]) && (row[1] === null || flat(row[1]).includes(flat(w[1]))), same = (rows, want) => want.every((w, i) => fits(rows[i], w));
    const badSheet = [];
    let moves = 0;
    for (const id of Object.keys(sheet)) {
      const want = sheet[id].moves.map(m => [m.name, (m.a && m.a.command) || ""]); moves += want.length;
      await page.evaluate(id => { if (typeof selectChar === 'function') selectChar(id); else { current = id; renderChars(); renderTable(); } }, id);
      const read = () => page.evaluate(() => [...document.querySelectorAll('#body tr[data-k], #list article.card')].map(t => { const n = t.querySelector('.nt'); return [n ? n.textContent : '', t.dataset.q === undefined ? null : t.dataset.q]; }));
      let rows = await read();
      for (let i = 0; i < 200 && !(rows.length === want.length && same(rows, want)); i++) { await page.waitForTimeout(100); rows = await read(); }
      const miss = want.filter((w, i) => !fits(rows[i], w));
      if (rows.length !== want.length || miss.length) badSheet.push([id, '画面' + rows.length, '公開' + want.length, miss.slice(0, 3)]);
    }
    check(tag + ' 技チェックシート ' + Object.keys(sheet).length + '人・' + moves + '技が、公開した内容と同じ', !badSheet.length, badSheet);
    /* 答えの一時表示（スマホ＝長押し、PC＝右クリック）：作り直しで消えたことがあるので毎日確かめる */
    const answer = await page.evaluate(async () => {
      const wait = t => new Promise(ok => setTimeout(ok, t)), list = document.getElementById('t02List');
      let cell;
      if (list) {
        const card = list.querySelector('.move-card'); if (card && !card.classList.contains('open')) card.querySelector('.head').click(); await wait(600);
        cell = card && card.querySelector('.cell[data-col="startup"]:not(.na)');
      } else cell = document.querySelector('td.cell:not(.na)');
      if (!cell) return '項目なし';
      cell.scrollIntoView({ block: 'center' }); await wait(500);
      const b = cell.getBoundingClientRect(), at = { bubbles: true, cancelable: true, clientX: b.x + 20, clientY: b.y + 12, isPrimary: true, pointerId: 1 };
      if (list) { cell.dispatchEvent(new PointerEvent('pointerdown', { ...at, pointerType: 'touch' })); await wait(700); cell.dispatchEvent(new PointerEvent('pointerup', { ...at, pointerType: 'touch' })); }
      else { cell.dispatchEvent(new PointerEvent('contextmenu', { ...at, button: 2, pointerType: 'mouse' })); await wait(400); }
      const pop = document.getElementById('pop'); return pop && pop.classList.contains('show') && pop.innerText.includes('\n') ? 'ok' : '答えが出ない';
    });
    check(tag + ' 技チェックシートの答えの一時表示（長押し・右クリック）', answer === 'ok', answer);
    /* 確定反撃：管理者が決めた枠（出す技・出さない枠）のとおりに出るか */
    await page.evaluate(() => setPage('punish')); await page.waitForTimeout(5000);
    const badPunish = []; let slots = 0;
    for (const id of Object.keys(punish)) {
      await show(id); await page.waitForTimeout(150);
      for (const kind of ['stand', 'crouch']) {
        const mine = punish[id].ovr.filter(o => o.slot_id.startsWith(kind + ':') && o.mode !== 'auto'); if (!mine.length) continue;
        const got = await page.evaluate(async label => {
          const root = document.getElementById('pnHost').shadowRoot, b = [...root.querySelectorAll('button')].find(x => x.textContent.trim() === label); if (b) b.click(); await new Promise(z => setTimeout(z, 80));
          return Object.fromEntries([...root.querySelectorAll('#pn-body section.fr')].map(s => [parseInt(s.querySelector('h3 .n').textContent), [...s.querySelectorAll('.pc .nm')].map(e => e.textContent.trim())]));
        }, kind === 'stand' ? '立ち' : 'しゃがみ');
        for (const o of mine) {
          slots++; const f = Number(o.slot_id.split(':')[1]), names = got[f] || [], want = o.mode === 'manual' ? o.moves.filter(m => m.n).map(m => m.n) : [];
          if (o.mode === 'hidden' ? names.length : want.some(w => !names.includes(w)) || names.length !== o.moves.length) badPunish.push([id, o.slot_id, o.mode, '画面', names.slice(0, 6), '公開', want.slice(0, 6)]);
        }
      }
    }
    check(tag + ' 確定反撃 ' + Object.keys(punish).length + '人・' + slots + '枠が、公開した内容と同じ', !badPunish.length, badPunish);
    /* 確定反撃のコンボ始動技 → コンボ集の該当コンボが画面の中に出るか */
    const jump = await page.evaluate(async () => {
      const wait = t => new Promise(ok => setTimeout(ok, t)); let e = null;
      for (const c of CHARACTERS) { if (!c.n) continue; current = c.id; renderChars(); onCharChanged(); await wait(150); e = document.getElementById('pnHost').shadowRoot.querySelector('.jp .pn-summary, .pc.jp[data-jump]'); if (e) break; }
      if (!e) return 'リンクなし';
      e.focus(); e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true })); await wait(300); if (pageNow() !== 'combo') e.click(); await wait(2500);
      const card = document.getElementById('cbHost').shadowRoot.querySelector('.combo[data-id]'); if (pageNow() !== 'combo' || !card) return 'コンボ集に移らない';
      const top = card.getBoundingClientRect().top; return top > 0 && top < innerHeight * .7 ? 'ok' : '画面の外 ' + Math.round(top);
    });
    check(tag + ' 確定反撃から該当コンボへ移る', jump === 'ok', jump);
    }
    check(tag + ' エラーなし', !errors.length, errors); await c.close();
  }
  /* 解体新書：公開した記事が全部、一覧に出るか */
  const kaitai = JSON.parse(await get(API + 'kaitai')).items, k = await open(1400, true);
  await k.page.goto(SITE + 'kaitai.html', { waitUntil: 'domcontentloaded' }); await k.page.waitForTimeout(6000);
  const body = await k.page.evaluate(() => document.body.innerText), missing = kaitai.filter(a => !body.includes(a.title)).map(a => a.title);
  check('解体新書 ' + (kaitai.length - missing.length) + '/' + kaitai.length + '件が一覧に出る', !missing.length, missing);
  await browser.close();
  console.log(bad ? '食い違いが ' + bad + ' 件あります。' : '公開した内容と画面は一致しています。'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('::error::見張りを最後まで動かせませんでした'); console.error(e); process.exit(2); });
