(function(G){
'use strict';
const g={};
(function (G) {
  "use strict";
  const ROWS = [[0,"PAUL","PAUL","ポール","paul"],[1,"LAW","LAW","ロウ","law"],[2,"KING","KING","キング","king"],[3,"YOSHIMITSU","YOSHIMITSU","吉光","yoshimitsu"],[4,"HWOARANG","HWOARANG","ファラン","hwoarang"],[5,"XIAOYU","XIAOYU","シャオユウ","xiaoyu"],[6,"JIN","JIN","仁","jin"],[7,"BRYAN","BRYAN","ブライアン","bryan"],[8,"KAZUYA","KAZUYA","一八","kazuya"],[9,"STEVE","STEVE","スティーブ","steve"],[10,"JACK-8","JACK-8","ジャック8","jack8"],[11,"ASUKA","ASUKA","飛鳥","asuka"],[12,"DEVIL JIN","DEVIL JIN","デビル仁","devil-jin"],[13,"FENG","FENG","フェン","feng"],[14,"LILI","LILI","リリ","lili"],[15,"DRAGUNOV","DRAGUNOV","ドラグノフ","dragunov"],[16,"LEO","LEO","レオ","leo"],[17,"LARS","LARS","ラース","lars"],[18,"ALISA","ALISA","アリサ","alisa"],[19,"CLAUDIO","CLAUDIO","クラウディオ","claudio"],[20,"SHAHEEN","SHAHEEN","シャヒーン","shaheen"],[21,"NINA","NINA","ニーナ","nina"],[22,"LEE","LEE","リー","lee"],[23,"KUMA","KUMA","クマ","kuma"],[24,"PANDA","PANDA","パンダ","panda"],[28,"ZAFINA","ZAFINA","ザフィーナ","zafina"],[29,"LEROY","LEROY","リロイ","leroy"],[32,"JUN","JUN","準","jun"],[33,"REINA","REINA","麗奈","reina"],[34,"AZUCENA","AZUCENA","アズセナ","azucena"],[35,"VICTOR","VICTOR","ヴィクター","victor"],[36,"RAVEN","RAVEN","レイヴン","raven"],[38,"EDDY","EDDY","エディ","eddy"],[39,"LIDIA","LIDIA","リディア","lidia"],[40,"HEIHACHI","HEIHACHI","平八","heihachi"],[41,"CLIVE","CLIVE","クライヴ","clive"],[42,"ANNA","ANNA","アンナ","anna"],[43,"FAHKUMRAM","FAHKUMRAM","ファーカムラム","fahkumram"],[44,"ARMOR KING","ARMOR KING","アーマーキング","armorking"],[45,"MIARY ZO","MIARY","ミアリズ","miary"],[46,"KUNIMITSU","KUNIMITSU","州光","kunimitsu"],[47,"BOB","BOB","ボブ","bob"],[48,"ROGER JR.","ROGER JR.","ロジャーJr","roger-jr"]];
  const EYES = pt55Lazy({"ALISA":"@Ab8ba48f9f63e7ddac1f7","ANNA":"@A55499d170d2824b40c98","ARMOR KING":"@A785c6da2eaf1615578d9","ASUKA":"@Acf31dfa3ee8dc594b43e","AZUCENA":"@A86fe40eff3be382b3b17","BOB":"@A025aa4f91146d8aa74fb","BRYAN":"@Aad4fd4a5e21dca96be04","CLAUDIO":"@A083c58925681651443ef","CLIVE":"@Afa20cd89cca1e4be7c80","DEVIL JIN":"@A5e4c22e4c973c0446251","DRAGUNOV":"@A38845c15170608c9c26a","EDDY":"@A182978410483f730947a","FAHKUMRAM":"@A2535c491bbef761b0b58","FENG":"@A97a42ada5decdc53df75","HEIHACHI":"@Ab6aa0ae25c1145f0af0e","HWOARANG":"@Acb3572c27f7fe4464abb","JACK-8":"@A5eb16c69a19c6e04e6a9","JIN":"@Acea2a717aaf7f176d5ad","JUN":"@A93ab90cb4f8bf8d93fde","KAZUYA":"@A78b004d486deea9514bd","KING":"@A3c219afc96008de8cd90","KUMA":"@A3345af82faeff4538ae5","KUNIMITSU":"@Af2a7102074e91dc6d9ad","LARS":"@A99e85aae436aea8da007","LAW":"@Ac5ba616d45f065f234fc","LEE":"@A2c3ebdfbec7c7d5b02fc","LEO":"@A7761bc440719347f2cfb","LEROY":"@Ab3ebcb8edc87e9044c37","LIDIA":"@A627cdbfe7b68d6a844a8","LILI":"@A634da1c1cb5d079d42b9","MIARY":"@A164a42ffbeda2cf7bdc4","NINA":"@A84a90e2c75592032f419","PANDA":"@A5c6a657f95b6d92ca190","PAUL":"@A26e662f3ba210cb80703","RAVEN":"@A3ad08db408461b8e23bd","REINA":"@A2780836ebc7d4212c966","ROGER JR.":"@Ae440d0ea806546dfd95e","SHAHEEN":"@A5aae437563de6ab817e6","STEVE":"@Aa0daf447aeb79c4f1903","VICTOR":"@Acd5677ebca919d11827a","XIAOYU":"@A8eecfb1214037c2cdfb8","YOSHIMITSU":"@Aac0e595a0f957874d6eb","YUJIRO HANMA":"@Ad5fd59cc7e4cb9ff24fa","ZAFINA":"@Afcf8ed52858571395c2c"});
  const RANKS = pt55Lazy([["入門生",1,1,"@Aa8e1ddd50b5b93c4853e"],["初段",2,2,"@Adb041c5dbd005e23e428"],["二段",3,3,"@Ab0e4705c323a9f85c324"],["勇士",4,4,"@A0fedada9c7d9cc284382"],["策士",5,5,"@A19ccf769b6c05a4cc8cd"],["闘士",6,6,"@A0e6a796aa29ddce192a3"],["餓狼",7,7,"@A83093d27e73b75b9d1e8"],["荒鷲",8,8,"@Ac307c1c71b8820c7ec32"],["猛象",9,9,"@A7eba35c996a77879c47e"],["剛拳",10,10,"@A3711ea5d87920f996129"],["邪拳",11,11,"@A7a781dcf34bccfafef0e"],["戒拳",12,12,"@Ab4eed409b5f41c16b59e"],["修羅",13,13,"@A2b686242045e2ad68323"],["羅刹",14,14,"@Acfa5fcd1341bb3bc3d49"],["羅傑",15,15,"@Ae3c53c4e45c2b7396a25"],["臥龍",16,16,"@A9f57e50bb04b0d660d0b"],["真龍",17,17,"@Af6c9d1ab60eed637fe88"],["天龍",18,18,"@Aac5b818ef98ff364b901"],["拳帝",19,19,"@A368fe392c5b386009e85"],["炎帝",20,20,"@Ad589a4314c0d926cf9b9"],["戦帝",21,21,"@Aa3d1ea8ef2748716e9f6"],["風神",22,22,"@A8d50b6a40f2053ccec69"],["雷神",23,23,"@A74164e772a38239b0810"],["鬼神",24,24,"@A4478ccf324f3627178f0"],["武神",25,25,"@Ab22fbce674a4a55f1d1a"],["鉄拳王",26,26,"@A298823ec033177d62c94"],["鉄拳覇王",27,27,"@A2a82ce1cea0b4b1c6b26"],["鉄拳神",28,28,"@A38351338979727985537"],["鉄拳神極",29,29,"@Ad02f34b9221c81be78dd"],["破壊神",30,100,"@A56584122c90a36fbd256"],["破壊神壱",31,101,"@A95a52b5998d632b40b92"],["破壊神弐",32,102,"@Ab11ba7e9b652b7c10d9a"],["破壊神参",33,103,"@Aad5733bd5c770cb40449"],["破壊神肆",34,104,"@Aa437c0c692b4ea4d4eb4"],["破壊神伍",35,105,"@A8a82985d162840812610"],["破壊神陸",36,106,"@A233c3ea09c7f4a3a5493"],["破壊神漆",37,107,"@A90ebe894a575fc133509"],["破壊神∞",38,108,"@A4ba6cf2e21af61f30861"]]);
  const by = new Map(ROWS.map(r => [r[0], { id: r[0], name: r[1], eyeKey: r[2], jp: r[3], slug:r[4] }]));
  const chara = id => id==null||id===""?null:by.get(Number(id)) || null;
  const charaJp = id => { const c = chara(id); return c ? c.jp : "不明"; };
  const eyeUrl = id => { const c = chara(id); return c && EYES[c.eyeKey] ? EYES[c.eyeKey] : ""; };
  // 並び順：保存された順（ord）にある項目を先に、残りは標準の順のまま後ろへ
  function orderKeys(keys, ord) {
    const o = Array.isArray(ord) ? ord : [], first = o.filter(k => keys.includes(k)).filter((k, i, a) => a.indexOf(k) === i);
    return first.concat(keys.filter(k => !first.includes(k)));
  }
  const rank = id => { if (id == null) return null; const n = Number(id); return Number.isInteger(n) && RANKS[n] ? { name: RANKS[n][0], img: RANKS[n][3] } : null; };

  // ---------- 見本の数字（通信しないで見た目を確かめられる） ----------
  function rnd(seed) { let s = seed >>> 0 || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
  function hash(str) { let h = 2166136261; for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
  function demo(id) {
    const r = rnd(hash(id || "demo")), now = Math.floor(Date.now() / 1000), my = 8;
    const opps = [0, 1, 2, 6, 11, 14, 15, 21, 22, 32, 33, 34, 40, 44, 47];
    const matches = []; let power = 560800, t = now - 150;
    for (let i = 0; i < 400; i++) {
      const win = r() < 0.56, opp = opps[Math.floor(r() * opps.length)];
      matches.push({ t, win, my, opp, rank: 34, power, oppName: "OPPONENT", rounds: [win ? 3 : Math.floor(r() * 3), win ? Math.floor(r() * 3) : 3] });
      power -= win ? 540 : -180; t -= 240 + Math.floor(r() * 600); if (i === 30 || i === 120) t -= 3600 * 9;
    }
    const seasons = { "1": [210, 231], "2": [540, 501], "3": [312, 268] };
    const totals = { ready: true, progress: 1, seasons, all: [1062, 1000], ready_seasons: ["1", "2", "3"], current_season: seasonNow(),
      chara: { "1": { [my]: [120, 130] }, "2": { [my]: [300, 280] }, "3": { [my]: [180, 150] } } };
    const byc = { [my]: { t: matches[0].t, rank: 34, power: matches[0].power }, "33": { t: now - 86400, rank: 31, power: 560100 }, "1": { t: now - 3 * 86400, rank: 36, power: 559000 } };
    return { player: { name: "PLAYER_NAME", my, rank: 34, power: matches[0].power }, matches, byc, totals, source: "demo", error: null };
  }

  // ---------- シーズン（公式の発表。日本時間 0 時で区切る。新しいシーズンの前に 1 行足す） ----------
  const SEASONS = [["1", "2024-01-26", "2025-03-31"], ["2", "2025-04-01", "2026-03-16"], ["3", "2026-03-17", ""]];
  const seasonStart = n => Date.parse(SEASONS.find(x => x[0] === String(n))[1] + "T00:00:00+09:00") / 1000;
  function seasonNow() { const now = Date.now() / 1000; let c = SEASONS[0][0]; for (const x of SEASONS) if (now >= seasonStart(x[0])) c = x[0]; return Number(c); }
  const pair = v => Array.isArray(v) && v.length === 2 && v.every(x => Number.isInteger(x) && x >= 0) ? [v[0], v[1]] : null;
  // キャラ別：{ シーズン: { キャラ番号: [勝, 負] } }
  function cleanByc(b) {   // キャラごとの最後の試合の段位と鉄拳力（サーバーが登録済みの ID に添える）
    const o = {}; if (!b || typeof b !== "object") return o;
    for (const k of Object.keys(b)) { const v = b[k]; if (/^\d{1,3}$/.test(k) && v && typeof v.t === "number") o[k] = { t: v.t, rank: Number.isInteger(v.rank) ? v.rank : null, power: Number.isFinite(v.power) ? v.power : null }; }
    return o;
  }
  function cleanChara(c) {
    const o = {}; if (!c || typeof c !== "object") return o;
    for (const sea of Object.keys(c)) { const v = c[sea]; if (!/^\d{1,4}$/.test(sea) || !v || typeof v !== "object") continue; o[sea] = {}; for (const ch of Object.keys(v)) { if (!/^\d{1,4}$/.test(ch)) continue; const p = pair(v[ch]); if (p) o[sea][ch] = p; } }
    return o;
  }
  function cleanTotals(t) {
    if (!t || typeof t !== "object") return null;
    const seasons = {}; for (const x of SEASONS) seasons[x[0]] = pair(t.seasons && t.seasons[x[0]]) || [0, 0];
    // partial：全員ぶんの集計が終わる前に、登録された ID だけサーバーが添える「登録後の試合」から数えた値（なければ null）
    let partial = null;
    if (t.partial && typeof t.partial === "object" && pair(t.partial.all)) {
      const ps = {}; for (const x of SEASONS) ps[x[0]] = pair(t.partial.seasons && t.partial.seasons[x[0]]) || [0, 0];
      partial = { seasons: ps, all: pair(t.partial.all), since: Number(t.partial.since) || 0, chara: cleanChara(t.partial.chara) };
    }
    return { ready: !!t.ready, progress: Math.max(0, Math.min(1, Number(t.progress) || 0)), seasons, all: pair(t.all) || [0, 0],
      ready_seasons: Array.isArray(t.ready_seasons) ? t.ready_seasons.map(String) : [], current_season: Number(t.current_season) || seasonNow(), partial, chara: cleanChara(t.chara), season_progress: t.season_progress && typeof t.season_progress === "object" ? t.season_progress : null };
  }
  const pairStats = p => { const w = p[0], l = p[1], n = w + l; return { w, l, n, rate: n ? w * 100 / n : null }; };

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
    ["name", "プレイヤー名"], ["face", "使用キャラの目元画像"], ["rank", "段位"], ["power", "鉄拳力"], ["pdelta", "本日の鉄拳力増減"],
    ["wl", "勝敗数"], ["rate", "勝率"], ["games", "試合数"], ["c_today", "キャラ別戦績：本日"], ["c_stream", "キャラ別戦績：表示開始後"], ["c_last", "キャラ別戦績：直近の試合"], ["c_season", "キャラ別戦績：シーズン"], ["c_all", "キャラ別戦績：全期間"], ["streak", "連勝・連敗"], ["best", "本日の最多連勝"],
    ["recent", "直近の対戦履歴"], ["opp", "対戦相手キャラの表示"], ["matchup", "直近の相手キャラに対する勝率"], ["upd", "最終確認時刻"],
    ["x_opponent","直近の対戦相手情報"],["x_h2h","同一相手との通算成績"],["x_char","対キャラ勝率ランキング"],
    ["x_peak","最高到達段位（全期間・キャラ別）"],["x_best","歴代最多連勝"],["x_event","昇格・降格イベント"],["x_rankday","本日の段位変動"],
    ["x_rating","レーティング推移（Wavu）"],["x_stage","ステージ別勝率"],["x_rounds","ラウンド内容"],["x_pace","本日のプレイ時間・試合ペース（推定）"]
  ];
  const RANGES = [["today", "本日"], ["stream", "表示開始後"], ["last", "直近の試合"], ["season", "シーズン"], ["all", "全期間"]];
  // フォント：配信する PC に入っているものを使う（読み込みはしない）。「自分で入力」は名前だけを URL に入れる
  const FONTS = [["", "標準（Recorder書体）", ""], ["yugo", "游ゴシック", '"Yu Gothic","YuGothic"'], ["meiryo", "メイリオ", '"Meiryo"'], ["bizud", "BIZ UDPゴシック", '"BIZ UDPGothic"'],
    ["msgo", "ＭＳ ゴシック", '"MS Gothic"'], ["yumin", "游明朝", '"Yu Mincho","YuMincho"'], ["hira", "ヒラギノ角ゴシック（Mac）", '"Hiragino Sans","Hiragino Kaku Gothic ProN"'],
    ["noto", "Noto Sans JP", '"Noto Sans JP"'], ["arial", "Arial（英数字）", '"Arial"'], ["impact", "Impact（英数字）", '"Impact"'], ["custom", "フォント名を指定", ""]];
  const cleanFont = v => String(v || "").replace(/["'\\;:{}<>()\[\]@\/\u0000-\u001f]/g, "").trim().slice(0, 40);
  function fontStack(s) {
    const base = "\"Corporate Logo Rounded ver3 Bold\",\"Corporate Logo Rounded ver3\",\"Corporate Logo Rounded\",\"コーポレート・ロゴ（ラウンド）ver3\",\"Yu Gothic UI\",\"Meiryo\",\"Noto Sans CJK JP\",sans-serif";
    if (s.ff === "custom") return s.fn ? '"' + s.fn + '",' + base : base;
    const f = FONTS.find(x => x[0] === s.ff); return f && f[2] ? f[2] + "," + base : base;
  }
  // 表示スタイル：枠あり（戦績表示の枠つき）と、枠なし（枠・背景をなくして文字だけ）。先頭の「n」が枠なし
  const LOOKS = [["std", "標準", 1], ["outline", "縁取り文字", 1], ["shadow", "影つき文字", 1], ["mini", "ミニ", 1], ["big", "数値を大きく表示", 1], ["glass", "ガラス風", 1],
    ["nstd", "枠なし標準", 0], ["noutline", "枠なし縁取り文字", 0], ["nshadow", "枠なし影つき文字", 0], ["nmini", "枠なしミニ", 0], ["nbig", "枠なし数値を大きく表示", 0]];
  const DEF = { id: "", src: "live", f: "wide", look: "std", rng: "today,season", n: "10", items: "name,face,rank,power,pdelta,wl,rate,streak,recent,upd",
    br: "pdelta,streak", fs: "20", bg: "dark", tr: "1", col: "1", day: "0", sea: "cur", ff: "", fn: "", start: "", ch: "", ord: "", al: "l", tc: "", sc: "", bc: "", lc: "", wc: "", xc: "", oc: "", bo: "", minmatch: "5", h2hr: "all" };
  // 項目の一覧。以前の URL にある「chara」（キャラ別戦績）は、選ばれていた集計期間ぶんの「キャラ別戦績：◯◯」に置き換える
  function itemList(raw, rng) {
    const l = String(raw).split(","), rs = String(rng).split(",");
    if (l.includes("chara")) for (const r of RANGES) if (rs.includes(r[0]) && !l.includes("c_" + r[0])) l.push("c_" + r[0]);
    return ITEMS.map(i => i[0]).filter(x => l.includes(x));
  }
  // 色の設定（URL には「#」なしの 6 桁で入れる）。空＝標準の色
  const COLORS = [["tc", "文字の色", "#eef0f2"], ["sc", "項目名など小さい文字の色", "#a3a7ad"], ["bc", "背景の色", "#121214"], ["lc", "枠線・区切り線の色", "#7c8086"],
    ["wc", "勝ちの色", "#3478e6"], ["xc", "負けの色", "#d73737"], ["oc", "縁取り文字の縁の色", "#000000"]];
  const cleanColor = v => { const m = /^#?([0-9a-fA-F]{6})$/.exec(String(v || "").trim()); return m ? m[1].toLowerCase() : ""; };
  function parse(search) {
    const p = new URLSearchParams(search), o = {};
    for (const k of Object.keys(DEF)) o[k] = p.has(k) ? p.get(k) : DEF[k];
    const one = (v, list, d) => list.includes(v) ? v : d;
    return {
      id: String(o.id).trim().slice(0, 40), src: one(o.src, ["live", "demo"], "live"), f: one(o.f, ["wide", "tall", "bar", "text"], "wide"),
      look: one(o.look, LOOKS.map(x => x[0]), "std"),
      rng: [...new Set(o.rng.split(",").filter(x => RANGES.some(r => r[0] === x)))], n: Math.min(30, Math.max(1, parseInt(o.n, 10) || 10)),
      items: itemList(o.items, o.rng), br: o.br.split(",").filter(Boolean).slice(0, itemList(o.items,o.rng).some(k=>k.startsWith("x_")) ? 40 : 20),
      fs: Math.min(60, Math.max(10, parseInt(o.fs, 10) || 20)), bg: one(o.bg, ["dark", "light", "none"], "dark"), tr: o.tr !== "0", col: o.col !== "0",
      day: o.day === "5" ? 5 : 0, sea: one(o.sea, ["cur"].concat(SEASONS.map(x => x[0])), "cur"),
      ff: one(o.ff, FONTS.map(x => x[0]), ""), fn: cleanFont(o.fn), start: parseInt(o.start, 10) || 0,
      tc: cleanColor(o.tc), sc: cleanColor(o.sc), bc: cleanColor(o.bc), lc: cleanColor(o.lc), wc: cleanColor(o.wc), xc: cleanColor(o.xc), oc: cleanColor(o.oc),
      bo: o.bo === "" || o.bo == null || isNaN(parseInt(o.bo, 10)) ? "" : Math.min(100, Math.max(0, parseInt(o.bo, 10))),
      ord: o.ord.split(",").filter(x => /^[a-z]{1,10}(_[a-z]{1,10})?$/.test(x)).slice(0, 40), al: one(o.al, ["l", "c", "r"], "l"),
      minmatch: Math.min(100, Math.max(1, parseInt(o.minmatch, 10) || 5)), h2hr: one(o.h2hr, ["all","selected"], "all"),
      ch: one(String(o.ch), ROWS.map(r => String(r[0])), "")   // 使用キャラの手動設定（空＝自動：直近の試合のキャラ）
    };
  }
  function build(s) {
    const p = new URLSearchParams();
    p.set("id", s.id); p.set("src", s.src); p.set("f", s.f); p.set("look", s.look); p.set("rng", s.rng.join(",")); p.set("n", String(s.n));
    p.set("items", s.items.join(",")); p.set("br", s.br.join(",")); p.set("fs", String(s.fs)); p.set("bg", s.bg); p.set("tr", s.tr ? "1" : "0");
    p.set("col", s.col ? "1" : "0"); p.set("day", String(s.day)); p.set("sea", s.sea);
    if (s.ch !== "" && s.ch != null) p.set("ch", String(s.ch)); if (s.ord && s.ord.length) p.set("ord", s.ord.join(","));
    for (const c of COLORS) if (s[c[0]]) p.set(c[0], s[c[0]]); if (s.bo !== "" && s.bo != null) p.set("bo", String(s.bo)); if (s.al && s.al !== "l") p.set("al", s.al); if (s.ff) p.set("ff", s.ff); if (s.ff === "custom" && s.fn) p.set("fn", s.fn); if (s.start) p.set("start", String(s.start));
    if (s.minmatch !== 5 && s.minmatch != null) p.set("minmatch", String(s.minmatch));
    if (s.h2hr === "selected") p.set("h2hr", "selected");
    return p.toString();
  }

  function eyeForSlug(id) {
    const k=id==='yujiro-hanma'?'YUJIRO HANMA':ROWS.find(r=>r[4]===id)?.[2];
    return k&&Object.hasOwn(EYES,k)?EYES[k]:'';
  }
  G.PTObs = Object.freeze({ chara, charaJp, eyeUrl, rank, ROWS, LOOKS, COLORS, orderKeys, demo, cleanByc, cleanTotals, eyeForSlug, dayStart, stats, streak, bestWin, ITEMS, RANGES, DEF, parse, build,
    SEASONS, seasonNow, pairStats, FONTS, fontStack, cleanFont });
})(g);

G.PTStats33={obs:g.PTObs};
})(window);
window.PTObs=window.PTStats33.obs;
