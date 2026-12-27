'use strict';
/* 便利ツールの大きい部品（release/pt57/pack-*.bin）が、manifest.json のとおりにそろっているかを確かめる。
   毎回の公開で約 480MB を GitHub から取り込むと遅いので、公開の手順では取り込みから外し、前回の控え（cache）を使う。
   控えがない・壊れているときは、正しくない部品だけを、このリポジトリの同じ版から取り出す。最後にもう一度全部を確かめる。
   使い方: node release/pt57_packs.cjs */
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), cp = require('node:child_process');
const ROOT = path.resolve(__dirname, '..'), DIR = 'release/pt57/';
const packs = JSON.parse(fs.readFileSync(path.join(ROOT, DIR, 'manifest.json'), 'utf8')).packs;
if (!Array.isArray(packs) || !packs.length || packs.some(p => !/^pack-\d{3}\.bin$/.test(p.name) || !/^[0-9a-f]{64}$/.test(p.sha256))) throw new Error('PT57 packs: manifest');
const good = p => {
  const f = path.join(ROOT, DIR, p.name), s = fs.lstatSync(f, { throwIfNoEntry: false });
  return !!s && s.isFile() && s.size === p.bytes && crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') === p.sha256;
};
const bad = packs.filter(p => !good(p)).map(p => DIR + p.name);
if (bad.length) {
  for (const f of bad) fs.rmSync(path.join(ROOT, f), { recursive: true, force: true });
  cp.execFileSync('git', ['checkout', '--ignore-skip-worktree-bits', 'HEAD', '--', ...bad], { cwd: ROOT, stdio: 'inherit' });
}
if (!packs.every(good)) throw new Error('PT57 packs: checksum');
console.log('PT57 packs OK: ' + packs.length + ' files, ' + (bad.length ? bad.length + ' fetched from git' : 'all from cache'));
