'use strict';
/* 公開用のサイトを _site に作る（元のファイルは変えない）。
   - 公開に要らないもの（試験・道具・旧版の部品・作業メモ）を外す
   - JavaScript は、説明書きを消し、内部の変数名を短い名前に置き換える
   - CSS / HTML は、説明書きだけを消す
   - 画像・JSON・文字認識の部品（pt-ocr）は、1バイトも変えない
   使い方: node release/build_site.cjs [出力フォルダ] */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const { minify } = require('./terser.bundle.cjs');
const ROOT = path.resolve(__dirname, '..'), OUT = path.resolve(process.argv[2] || path.join(ROOT, '_site'));
const cfg = require('./release_config.json');
const fail = m => { throw new Error('RELEASE_STOP: ' + m); };
const tracked = cp.execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, maxBuffer: 1 << 28 }).toString().split('\0').filter(Boolean);
const drop = new Set(cfg.exclude_files), dropDir = cfg.exclude_dirs;
const keep = tracked.filter(f => !drop.has(f) && !dropDir.some(d => f.startsWith(d)));
for (const e of cfg.search_pages) for (const f of [e.pc, e.m]) if (f && !keep.includes(f)) fail('search page ' + f);
const verbatim = f => cfg.verbatim_files.includes(f) || cfg.verbatim_dirs.some(d => f.startsWith(d));

/* CSS の説明書きだけを消す（文字列の中は触らない） */
function stripCss(s) {
  let o = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '"' || c === "'") { let j = i + 1; while (j < s.length && s[j] !== c) j += s[j] === '\\' ? 2 : 1; o += s.slice(i, j + 1); i = j + 1; }
    else if (c === 'u' && /^url\(\s*[^"'\s]/i.test(s.slice(i, i + 12))) { const j = s.indexOf(')', i); if (j < 0) return s; o += s.slice(i, j + 1); i = j + 1; }
    else if (c === '/' && s[i + 1] === '*') { const j = s.indexOf('*/', i + 2); if (j < 0) return s; i = j + 2; if (/[\w-]$/.test(o) && /^[\w-]/.test(s.slice(i))) o += '/**/'; }
    else { o += c; i++; }
  }
  return o.replace(/^[ \t]+/gm, '').replace(/\n{2,}/g, '\n');
}
/* HTML の説明書きを消す（script・style・textarea・pre の中は触らない） */
function stripHtml(s) {
  return s.replace(/<(script|style|textarea|pre)\b[\s\S]*?<\/\1\s*>|<!--(?!\[if)[\s\S]*?-->/gi, (m, tag) => tag ? m : '');
}
const sha = b => crypto.createHash('sha256').update(b).digest('base64');
/* 中に直接書かれたスクリプトの指紋（CSP）が合っているか */
function checkCsp(f, s) {
  const m = /http-equiv="Content-Security-Policy"\s+content="([^"]*)"/i.exec(s); if (!m) return;
  const allowed = m[1]; if (/script-src[^;]*'unsafe-inline'/.test(allowed)) fail(f + ': unsafe-inline script');
  for (const x of s.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/type="(?!text\/javascript|module)[^"]*"/i.test(x[1])) continue;
    if (!allowed.includes("'sha256-" + sha(x[2]) + "'")) return { file: f, note: 'inline script without matching hash' };
  }
}
/* 来場者の数を数える部品（pt-visit01.js）を入れ、その送り先（自分の API）への通信だけを許す。元のページのファイルは変えない */
const API = 'https://api.project-t-god.com';
function addVisit(f, s) {
  if (f === 'index.html') {        // 入口は振り分けの前に、来た場所を覚えるだけ（通信はしない）
    const g = '<script src="pt-guard.js"></script>'; if (s.split(g).length !== 2) fail('index visit');
    return s.replace(g, () => g + '<script src="pt-visit01.js?v=3"></script>');
  }
  if (!cfg.visit_pages.includes(f)) return s;
  const re = /(<meta\b[^>]*\bcontent=")([^"]*\bdefault-src [^"]*)("[^>]*>)/i, m = re.exec(s);
  if (!m || !/http-equiv="Content-Security-Policy"/i.test(m[0]) || !/script-src 'self'[ ;]/.test(m[2])) fail(f + ': visit CSP');
  const c = /connect-src ([^;]*)/.exec(m[2]); if (!c) fail(f + ': connect-src');
  const src = c[1].trim().split(/\s+/).filter(x => x !== "'none'"); if (!src.includes(API)) src.push(API);
  s = s.replace(m[0], () => m[1] + m[2].replace(c[0], () => 'connect-src ' + src.join(' ')) + m[3]);
  const n = s.search(/<\/head>/i); if (n < 0) fail(f + ': visit head');
  return s.slice(0, n) + '<script src="pt-visit01.js?v=3" defer></script><script src="pt-fresh01.js?v=2" defer></script>' + s.slice(n);
}
/* 検索に出すページ（release_config.json の search_pages）だけ、noindex を外し、題名と説明を検索向けにする。
   PC版とスマホ版は、同じ内容の組として知らせる（正式なアドレスは PC版）。元のページのファイルは変えない */
const SITE = 'https://www.project-t-god.com/';
const attr = t => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
function addSearch(f, s) {
  const e = cfg.search_pages.find(x => x.pc === f || x.m === f); if (!e) return s;
  const one = (re, what) => { const m = s.match(re) || []; if (m.length !== 1) fail(f + ': ' + what + ' ' + m.length); return m[0]; };
  const robots = /<meta\b[^>]*\bname="robots"[^>]*>/gi, n = (s.match(robots) || []).length;
  if (n > 1) fail(f + ': robots');
  s = s.replace(robots, '');
  s = s.replace(one(/<title>[^<]*<\/title>/gi, 'title'), () => '<title>' + attr(e.title) + '</title>');
  s = s.replace(one(/<meta\b[^>]*\bname="description"[^>]*>/gi, 'description'), () => '<meta name="description" content="' + attr(e.description) + '">');
  let add = '<meta name="robots" content="index,follow">';
  if (/rel="?canonical/i.test(s)) { if (!s.includes('href="' + SITE + e.pc + '"')) fail(f + ': canonical'); }
  else add += '<link rel="canonical" href="' + SITE + e.pc + '">';
  if (f === e.pc && e.m) add += '<link rel="alternate" media="only screen and (max-width: 640px)" href="' + SITE + e.m + '">';
  const h = s.search(/<\/head>/i); if (h < 0) fail(f + ': search head');
  return s.slice(0, h) + add + s.slice(h);
}
function sitemap(raw) {
  const have = raw.match(/<loc>[^<]*<\/loc>/g) || [], add = cfg.search_pages.filter(e => !have.includes('<loc>' + SITE + e.pc + '</loc>'));
  if (!raw.includes('</urlset>')) fail('sitemap');
  return raw.replace('</urlset>', () => add.map(e => '  <url><loc>' + SITE + e.pc + '</loc></url>\n').join('') + '</urlset>');
}
function guardHtml(f, s) {
  s = s.replace(/(http-equiv="Content-Security-Policy"\s+content=")([^"]*)"/i, (m, a, b) => a + b.replace(/ http:\/\/localhost:8000/g, '') + '"');
  if (cfg.no_guard.includes(f) || !/<head[^>]*>/i.test(s)) return s;
  const depth = '../'.repeat(f.split('/').length - 1);
  const at = /<meta[^>]*http-equiv="Content-Security-Policy"[^>]*>/i.exec(s) || /<meta[^>]*charset[^>]*>/i.exec(s); if (!at) fail(f + ': head');
  const p = at.index + at[0].length;
  return s.slice(0, p) + '<script src="' + depth + 'pt-guard.js"></script>' + s.slice(p);
}
/* ブラウザに残った管理者の下書きを、公開した内容より優先して出す作りを、公開前に止める（2026-12-28 のプレイヤーページの不具合の再発防止）。
   管理者の下書き（PROJECT_T_ADMIN_…）を読むファイルは、確認用の表示（?ptpreview=1）かどうかを先に確かめていること */
function draftGuard() {
  for (const f of keep) {
    if (!/\.(m?js|html)$/.test(f) || f.startsWith('assets/pt-tools/v57/') || f.startsWith('pt-ocr/')) continue;
    const s = fs.readFileSync(path.join(OUT, f), 'utf8');
    for (let i = s.indexOf('PROJECT_T_ADMIN_'); i >= 0; i = s.indexOf('PROJECT_T_ADMIN_', i + 1))
      if (!/get\(\s*['"`]ptpreview['"`]\s*\)\s*!==?\s*['"`]1['"`]\s*\)\s*return null/.test(s.slice(Math.max(0, i - 400), i)))
        fail(f + ': 管理者の下書きを、ふだんの表示で使っています（?ptpreview=1 のときだけにしてください）');
  }
}
(async () => {
  if (!OUT.startsWith(ROOT + path.sep) && !OUT.startsWith('/tmp/')) fail('output path');
  fs.rmSync(OUT, { recursive: true, force: true });
  const stat = { files: 0, js: [0, 0, 0], css: [0, 0, 0], html: [0, 0, 0], notes: [] };
  const cacheDir = process.env.PT_MIN_CACHE; if (cacheDir) fs.mkdirSync(cacheDir, { recursive: true });
  const optTag = crypto.createHash('sha256').update(fs.readFileSync(__filename)).update(fs.readFileSync(path.join(__dirname, 'terser.bundle.cjs'))).digest('hex').slice(0, 16);
  for (const f of keep) {
    const src = path.join(ROOT, f), dst = path.join(OUT, f); fs.mkdirSync(path.dirname(dst), { recursive: true });
    if (fs.lstatSync(src).isSymbolicLink()) fail('symlink ' + f);
    stat.files++;
    if (f === 'sitemap.xml') { fs.writeFileSync(dst, sitemap(fs.readFileSync(src, 'utf8'))); continue; }
    if (verbatim(f) || !/\.(m?js|css|html)$/.test(f)) { fs.copyFileSync(src, dst); continue; }
    const raw = fs.readFileSync(src, 'utf8'); let out, k;
    if (/\.m?js$/.test(f)) {
      k = 'js'; const mod = f.endsWith('.mjs') || cfg.module_files.includes(f);
      const key = cacheDir && path.join(cacheDir, crypto.createHash('sha256').update(optTag + mod + raw).digest('hex'));
      if (key && fs.existsSync(key)) out = fs.readFileSync(key, 'utf8');
      else {
        /* 部品どうしで共有する一番外側の名前と、項目名は変えない。計算の順序を変える最適化もしない */
        const r = await minify({ [f]: raw }, { module: mod, ecma: 2020, toplevel: false, compress: { defaults: false, dead_code: true, sequences: false, evaluate: false }, mangle: { toplevel: false, keep_fnames: false, properties: false }, format: { comments: false, ascii_only: false } });
        out = r.code; if (!out && raw.trim()) fail('empty ' + f); if (key) fs.writeFileSync(key, out);
      }
      /* ここまでで残る日本語の説明書きは、文字列の中に書いた CSS のものだけなので、消してよい */
      out = out.replace(/\/\*(?!!)[^*`"'\\$]*[ぁ-んァ-ヶ一-龠][^*`"'\\$]*\*\//g, '');
      out = cfg.notice_js + out;
    } else if (f.endsWith('.css')) { k = 'css'; out = stripCss(raw); }
    else { k = 'html'; out = addSearch(f, addVisit(f, guardHtml(f, stripHtml(raw)))); const n = checkCsp(f, out); if (n) stat.notes.push(n); }
    if (Buffer.byteLength(out) > Buffer.byteLength(raw) + 400) out = k === 'html' ? out : raw;
    fs.writeFileSync(dst, out); stat[k][0]++; stat[k][1] += Buffer.byteLength(raw); stat[k][2] += Buffer.byteLength(out);
  }
  const pt57 = require('./pt57_assets.cjs');
  stat.pt57 = {assets: pt57.expand(ROOT, OUT)};
  try { stat.pt57.statistics = pt57.statistics(ROOT, OUT); }
  catch (e) {
    // Previously accepted, explicitly dated snapshot; future statistics problems must not block unrelated site releases.
    const f = fs.readFileSync(path.join(ROOT, 'release/pt57/stats-fallback.js'));
    if (crypto.createHash('sha256').update(f).digest('hex') !== '8bee381dcacb3b955c7ad83ef5231238a57c22f9ecd2df453cdf1a500f3e6720') fail('PT57 fallback checksum');
    fs.writeFileSync(path.join(OUT, 'assets/pt-tools/v57/stats-current.js'), f);
    stat.pt57.statistics = {state:'fallback', asOf:'2026-12-25', reason:String(e.message).slice(0,180)};
    console.log('::warning::便利ツールのキャラ使用率・勝率が、2026-12-25 の控えのままです（' + String(e.message).slice(0, 120) + '）');
  }
  draftGuard();
  for (const f of cfg.must_exist) if (!fs.existsSync(path.join(OUT, f))) fail('missing ' + f);
  for (const f of cfg.exclude_files) if (!tracked.includes(f)) stat.notes.push({ file: f, note: 'exclude entry no longer exists' });
  console.log(JSON.stringify(stat, null, 1));
})().catch(e => { console.error(String(e && e.stack || e)); process.exit(1); });
