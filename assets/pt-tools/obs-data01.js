/* PROJECT T 便利ツール：OBS 戦績表示のデータ部分（tools-obs01）
   ・キャラ番号・目元画像・段位は、サイトの既存の表（match-stats-eyes.js / js/26.js）と同じ内容を使う。新規画像なし。
   ・段位番号はサーバーの wavu_mappings.py と同じ（0〜37 = 入門生〜破壊神∞）。
   ・Wavu の公開記録（/api/replays、700 秒ずつ）を、同時に 1 つずつ、間を空けて読む。 */
(function (G) {
  "use strict";
  const ROWS = [[0,"PAUL","PAUL","ポール","paul"],[1,"LAW","LAW","ロウ","law"],[2,"KING","KING","キング","king"],[3,"YOSHIMITSU","YOSHIMITSU","吉光","yoshimitsu"],[4,"HWOARANG","HWOARANG","ファラン","hwoarang"],[5,"XIAOYU","XIAOYU","シャオユウ","xiaoyu"],[6,"JIN","JIN","仁","jin"],[7,"BRYAN","BRYAN","ブライアン","bryan"],[8,"KAZUYA","KAZUYA","一八","kazuya"],[9,"STEVE","STEVE","スティーブ","steve"],[10,"JACK-8","JACK-8","ジャック8","jack8"],[11,"ASUKA","ASUKA","飛鳥","asuka"],[12,"DEVIL JIN","DEVIL JIN","デビル仁","devil-jin"],[13,"FENG","FENG","フェン","feng"],[14,"LILI","LILI","リリ","lili"],[15,"DRAGUNOV","DRAGUNOV","ドラグノフ","dragunov"],[16,"LEO","LEO","レオ","leo"],[17,"LARS","LARS","ラース","lars"],[18,"ALISA","ALISA","アリサ","alisa"],[19,"CLAUDIO","CLAUDIO","クラウディオ","claudio"],[20,"SHAHEEN","SHAHEEN","シャヒーン","shaheen"],[21,"NINA","NINA","ニーナ","nina"],[22,"LEE","LEE","リー","lee"],[23,"KUMA","KUMA","クマ","kuma"],[24,"PANDA","PANDA","パンダ","panda"],[28,"ZAFINA","ZAFINA","ザフィーナ","zafina"],[29,"LEROY","LEROY","リロイ","leroy"],[32,"JUN","JUN","準","jun"],[33,"REINA","REINA","麗奈","reina"],[34,"AZUCENA","AZUCENA","アズセナ","azucena"],[35,"VICTOR","VICTOR","ヴィクター","victor"],[36,"RAVEN","RAVEN","レイヴン","raven"],[38,"EDDY","EDDY","エディ","eddy"],[39,"LIDIA","LIDIA","リディア","lidia"],[40,"HEIHACHI","HEIHACHI","平八","heihachi"],[41,"CLIVE","CLIVE","クライヴ","clive"],[42,"ANNA","ANNA","アンナ","anna"],[43,"FAHKUMRAM","FAHKUMRAM","ファーカムラム","fahkumram"],[44,"ARMOR KING","ARMOR KING","アーマーキング","armorking"],[45,"MIARY ZO","MIARY","ミアリズ","miary"],[46,"KUNIMITSU","KUNIMITSU","州光","kunimitsu"],[47,"BOB","BOB","ボブ","bob"],[48,"ROGER JR.","ROGER JR.","ロジャーjr","roger-jr"]];
  const EYES = {"ALISA":"a/c522430a548b.webp","ANNA":"a/17ec05614faf.webp","ARMOR KING":"a/25d00573a602.webp","ASUKA":"a/c1789308fc4f.webp","AZUCENA":"a/ca21599093c2.webp","BOB":"a/13fec496d328.webp","BRYAN":"a/603b638756f3.webp","CLAUDIO":"a/21464b9e8af0.webp","CLIVE":"a/da99cdbe5a30.webp","DEVIL JIN":"a/11866de36308.webp","DRAGUNOV":"a/a8299e4f30dd.webp","EDDY":"a/c96b929e778a.webp","FAHKUMRAM":"a/2bc1476778e1.webp","FENG":"a/621a83314deb.webp","HEIHACHI":"a/419490c0ffbd.webp","HWOARANG":"a/62b35d4ffbdd.webp","JACK-8":"a/0e78975b0096.webp","JIN":"a/31eb20a75f8f.webp","JUN":"a/d0667e6bd87a.webp","KAZUYA":"a/9dc69bfc1a16.webp","KING":"a/9f0478149974.webp","KUMA":"a/f8245c0dd961.webp","KUNIMITSU":"a/68d13f2afe94.webp","LARS":"a/8b353b906353.webp","LAW":"a/149048be0d53.webp","LEE":"a/77f5633864bf.webp","LEO":"a/6e8182aac59c.webp","LEROY":"a/2906cf222d6d.webp","LIDIA":"a/a728a2cb4a7a.webp","LILI":"a/ec26e8c57ba0.webp","MIARY":"a/ed3b04c9f430.webp","NINA":"a/e3d6f036d697.webp","PANDA":"a/78859790ef26.webp","PAUL":"a/494261bda01c.webp","RAVEN":"a/d2a98c01a96d.webp","REINA":"a/91959f55eef9.webp","ROGER JR.":"a/2f9deb18943e.webp","SHAHEEN":"a/38bd24c018c6.webp","STEVE":"a/54987d1e8101.webp","VICTOR":"a/26d226528cc2.webp","XIAOYU":"a/d06e7b378d10.webp","YOSHIMITSU":"a/a8944e3e746d.webp","YUJIRO HANMA":"a/a087da8d1097.webp","ZAFINA":"a/e72d19fb7577.webp"};
  const RANKS = [["入門生",1,1,"a/128c80cee183.webp"],["初段",2,2,"a/941809ce5e19.webp"],["二段",3,3,"a/87aef5bd9578.webp"],["勇士",4,4,"a/bbad1c1c3c55.webp"],["策士",5,5,"a/3984d63cd338.webp"],["闘士",6,6,"a/541a6257eec9.webp"],["餓狼",7,7,"a/2558d7583962.webp"],["荒鷲",8,8,"a/3d3aadf3a610.webp"],["猛象",9,9,"a/4d5e025a0a54.webp"],["剛拳",10,10,"a/341c6fd646d6.webp"],["邪拳",11,11,"a/1d1032f3e818.webp"],["戒拳",12,12,"a/feada065b652.webp"],["修羅",13,13,"a/201f600b7594.webp"],["羅刹",14,14,"a/bbdbbc173879.webp"],["羅傑",15,15,"a/fdea1e61eb5a.webp"],["臥龍",16,16,"a/5c971ff0d379.webp"],["真龍",17,17,"a/e7c115c51fe5.webp"],["天龍",18,18,"a/acbb06b920d7.webp"],["拳帝",19,19,"a/de9ed1bf414f.webp"],["炎帝",20,20,"a/0b70d1dab0e7.webp"],["戦帝",21,21,"a/a16097c6199a.webp"],["風神",22,22,"a/3e44bdf66288.webp"],["雷神",23,23,"a/13d7b31bbfb0.webp"],["鬼神",24,24,"a/8f0aa003ddc8.webp"],["武神",25,25,"a/99e6bfb2ee18.webp"],["鉄拳王",26,26,"a/68b23440b8aa.webp"],["鉄拳覇王",27,27,"a/c4a606a6d842.webp"],["鉄拳神",28,28,"a/49dfc3b864bd.webp"],["鉄拳神極",29,29,"a/84358a57b697.webp"],["破壊神",30,100,"a/04b0cf844166.webp"],["破壊神壱",31,101,"a/0d3a6de3398a.webp"],["破壊神弐",32,102,"a/e71fca9aec08.webp"],["破壊神参",33,103,"a/bddbfc7b78ea.webp"],["破壊神肆",34,104,"a/49bf79fa1741.webp"],["破壊神伍",35,105,"a/3b941a535051.webp"],["破壊神陸",36,106,"a/b0f4c44a1ec2.webp"],["破壊神漆",37,107,"a/212f1d0253df.webp"],["破壊神∞",38,108,"a/c3fa8dd50a2c.webp"]];
  const by = new Map(ROWS.map(r => [r[0], { id: r[0], name: r[1], eyeKey: r[2], jp: r[3] }]));
  const chara = id => by.get(Number(id)) || null;
  const charaJp = id => { const c = chara(id); return c ? c.jp : "不明"; };
  const eyeUrl = id => { const c = chara(id); return c && EYES[c.eyeKey] ? EYES[c.eyeKey] : ""; };
  const rank = id => { const n = Number(id); return Number.isInteger(n) && RANKS[n] ? { name: RANKS[n][0], img: RANKS[n][3] } : null; };

  // ---------- 見本の数字（Wavu につながなくても見た目を確かめられる） ----------
  function rnd(seed) { let s = seed >>> 0 || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
  function hash(str) { let h = 2166136261; for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
  function demo(id) {
    const r = rnd(hash(id || "demo")), now = Math.floor(Date.now() / 1000), my = 8;
    const opps = [0, 1, 2, 6, 11, 14, 15, 21, 22, 32, 33, 34, 40, 44, 47];
    const matches = []; let power = 152340, t = now - 150;
    for (let i = 0; i < 400; i++) {
      const win = r() < 0.56, opp = opps[Math.floor(r() * opps.length)];
      matches.push({ t, win, my, opp, rank: 25, power, oppName: "OPPONENT", rounds: [win ? 3 : Math.floor(r() * 3), win ? Math.floor(r() * 3) : 3] });
      power -= win ? 540 : -180; t -= 240 + Math.floor(r() * 600); if (i === 30 || i === 120) t -= 3600 * 9;
    }
    return { player: { name: "PLAYER_NAME", my, rank: 25, power: matches[0].power }, matches, source: "demo", error: null };
  }

  // ---------- Wavu（公開記録） ----------
  const WAVU = "https://wank.wavu.wiki/api/replays";
  const RANKED = 2;
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  function pick(rep, id) {
    let me;
    if (rep.p1_polaris_id === id) me = 1; else if (rep.p2_polaris_id === id) me = 2; else return null;
    if (rep.battle_type != null && Number(rep.battle_type) !== RANKED) return null;
    const o = me === 1 ? 2 : 1, P = k => rep["p" + me + "_" + k], Q = k => rep["p" + o + "_" + k];
    return { t: Number(rep.battle_at), win: Number(rep.winner) === me, my: P("chara_id"), opp: Q("chara_id"), rank: P("rank"),
      power: P("power"), name: P("name"), oppName: Q("name"), rounds: [P("rounds"), Q("rounds")], key: rep.battle_id || (rep.battle_at + ":" + Q("polaris_id")) };
  }
  async function windowAt(before) {
    const res = await fetch(WAVU + "?before=" + Math.floor(before), { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const j = await res.json(); if (!Array.isArray(j)) throw new Error("形式が違います"); return j;
  }
  function wavu(id, backHours) {
    const st = { list: [], seen: new Set(), error: null, scanning: false, scannedFrom: null, last: 0 };
    const add = arr => { for (const rep of arr) { const m = pick(rep, id); if (!m || st.seen.has(m.key)) continue; st.seen.add(m.key); st.list.push(m); } st.list.sort((a, b) => b.t - a.t); };
    return {
      // 最初の読み込み：必要な件数か、日の区切りまでさかのぼる（上限 backHours 時間）
      async start(need, since) {
        st.scanning = true; let before = Date.now() / 1000; const stop = before - backHours * 3600;
        try {
          while (before > stop) {
            add(await windowAt(before)); before -= 700; st.scannedFrom = before;
            if (st.list.length >= need && before <= since) break;
            await sleep(1100);
          }
          st.error = null;
        } catch (e) { st.error = String(e && e.message || e); }
        st.scanning = false; st.last = Date.now();
      },
      async tick() { try { add(await windowAt(Date.now() / 1000)); st.error = null; } catch (e) { st.error = String(e && e.message || e); } st.last = Date.now(); },
      data() {
        const top = st.list[0];
        return { player: top ? { name: top.name, my: top.my, rank: top.rank, power: top.power } : null, matches: st.list, source: "wavu",
          error: st.error, scanning: st.scanning, scannedFrom: st.scannedFrom, last: st.last };
      }
    };
  }

  // ---------- 集計 ----------
  function dayStart(nowSec, hour) { // 日本時間で区切る
    const j = new Date((nowSec + 9 * 3600) * 1000);
    let b = Date.UTC(j.getUTCFullYear(), j.getUTCMonth(), j.getUTCDate(), hour) / 1000 - 9 * 3600;
    if (b > nowSec) b -= 86400; return b;
  }
  const stats = l => { const w = l.filter(m => m.win).length; return { w, l: l.length - w, n: l.length, rate: l.length ? w * 100 / l.length : null }; };
  const streak = l => { if (!l.length) return { kind: null, n: 0 }; const k = l[0].win; let n = 0; for (const m of l) { if (m.win !== k) break; n++; } return { kind: k ? "win" : "lose", n }; };
  const bestWin = l => { let b = 0, c = 0; for (let i = l.length - 1; i >= 0; i--) { c = l[i].win ? c + 1 : 0; if (c > b) b = c; } return b; };

  // ---------- URL の設定（作成画面と表示ページで共通） ----------
  const ITEMS = [
    ["name", "名前"], ["face", "使用キャラの顔"], ["rank", "段位"], ["power", "鉄拳力"], ["pdelta", "鉄拳力の今日の増減"],
    ["wl", "戦績（勝ち・負け）"], ["rate", "勝率"], ["games", "試合数"], ["streak", "連勝・連敗"], ["best", "今日の最大連勝"],
    ["recent", "直近の試合"], ["opp", "直近に相手キャラも出す"], ["matchup", "今の相手キャラとの通算勝率"], ["upd", "更新時刻"]
  ];
  const RANGES = [["today", "今日"], ["stream", "この配信"], ["last", "直近N戦"], ["season", "シーズン"], ["all", "全期間"]];
  const DEF = { id: "", src: "wavu", f: "wide", look: "std", rng: "today,season", n: "10", items: "name,face,rank,power,pdelta,wl,rate,streak,recent,upd",
    br: "pdelta,streak", fs: "20", bg: "dark", tr: "1", col: "1", day: "0", ss: "2025-04-01", start: "" };
  function parse(search) {
    const p = new URLSearchParams(search), o = {};
    for (const k of Object.keys(DEF)) o[k] = p.has(k) ? p.get(k) : DEF[k];
    const one = (v, list, d) => list.includes(v) ? v : d;
    return {
      id: String(o.id).trim().slice(0, 40), src: one(o.src, ["wavu", "demo"], "wavu"), f: one(o.f, ["wide", "tall", "bar", "text"], "wide"),
      look: one(o.look, ["std", "outline", "mini", "big"], "std"),
      rng: o.rng.split(",").filter(x => RANGES.some(r => r[0] === x)), n: Math.min(30, Math.max(1, parseInt(o.n, 10) || 10)),
      items: o.items.split(",").filter(x => ITEMS.some(i => i[0] === x)), br: o.br.split(",").filter(Boolean).slice(0, 20),
      fs: Math.min(60, Math.max(10, parseInt(o.fs, 10) || 20)), bg: one(o.bg, ["dark", "light", "none"], "dark"), tr: o.tr !== "0", col: o.col !== "0",
      day: o.day === "5" ? 5 : 0, ss: /^\d{4}-\d{2}-\d{2}$/.test(o.ss) ? o.ss : DEF.ss, start: parseInt(o.start, 10) || 0
    };
  }
  function build(s) {
    const p = new URLSearchParams();
    p.set("id", s.id); p.set("src", s.src); p.set("f", s.f); p.set("look", s.look); p.set("rng", s.rng.join(",")); p.set("n", String(s.n));
    p.set("items", s.items.join(",")); p.set("br", s.br.join(",")); p.set("fs", String(s.fs)); p.set("bg", s.bg); p.set("tr", s.tr ? "1" : "0");
    p.set("col", s.col ? "1" : "0"); p.set("day", String(s.day)); p.set("ss", s.ss); if (s.start) p.set("start", String(s.start));
    return p.toString();
  }

  G.PTObs = Object.freeze({ chara, charaJp, eyeUrl, rank, ROWS, demo, wavu, dayStart, stats, streak, bestWin, ITEMS, RANGES, DEF, parse, build });
})(window);
