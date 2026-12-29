/* PROJECT T 便利ツール：OBS 戦績表示のデータ部分（tools-obs01・03・05）
   ・キャラ番号・目元画像・段位は、サイトの既存の表（match-stats-eyes.js / js/26.js）と同じ内容を使う。新規画像なし。
   ・段位番号はサーバーの段位の対応表と同じ（0〜37 = 入門生〜破壊神∞）。
   ・実際の戦績は PROJECT T のサーバー（/api/v1/tools/obs/recent）から読む。サーバーが公開の対戦記録をまとめて読む。
   ・シーズン別・全期間の勝ち負けは、サーバーが記録の最初から数えた値（totals）を使う。数え終わるまでは「集計中」。 */
(function (G) {
  "use strict";
  const ROWS = [[0,"PAUL","PAUL","ポール","paul"],[1,"LAW","LAW","ロウ","law"],[2,"KING","KING","キング","king"],[3,"YOSHIMITSU","YOSHIMITSU","吉光","yoshimitsu"],[4,"HWOARANG","HWOARANG","ファラン","hwoarang"],[5,"XIAOYU","XIAOYU","シャオユウ","xiaoyu"],[6,"JIN","JIN","仁","jin"],[7,"BRYAN","BRYAN","ブライアン","bryan"],[8,"KAZUYA","KAZUYA","一八","kazuya"],[9,"STEVE","STEVE","スティーブ","steve"],[10,"JACK-8","JACK-8","ジャック8","jack8"],[11,"ASUKA","ASUKA","飛鳥","asuka"],[12,"DEVIL JIN","DEVIL JIN","デビル仁","devil-jin"],[13,"FENG","FENG","フェン","feng"],[14,"LILI","LILI","リリ","lili"],[15,"DRAGUNOV","DRAGUNOV","ドラグノフ","dragunov"],[16,"LEO","LEO","レオ","leo"],[17,"LARS","LARS","ラース","lars"],[18,"ALISA","ALISA","アリサ","alisa"],[19,"CLAUDIO","CLAUDIO","クラウディオ","claudio"],[20,"SHAHEEN","SHAHEEN","シャヒーン","shaheen"],[21,"NINA","NINA","ニーナ","nina"],[22,"LEE","LEE","リー","lee"],[23,"KUMA","KUMA","クマ","kuma"],[24,"PANDA","PANDA","パンダ","panda"],[28,"ZAFINA","ZAFINA","ザフィーナ","zafina"],[29,"LEROY","LEROY","リロイ","leroy"],[32,"JUN","JUN","準","jun"],[33,"REINA","REINA","麗奈","reina"],[34,"AZUCENA","AZUCENA","アズセナ","azucena"],[35,"VICTOR","VICTOR","ヴィクター","victor"],[36,"RAVEN","RAVEN","レイヴン","raven"],[38,"EDDY","EDDY","エディ","eddy"],[39,"LIDIA","LIDIA","リディア","lidia"],[40,"HEIHACHI","HEIHACHI","平八","heihachi"],[41,"CLIVE","CLIVE","クライヴ","clive"],[42,"ANNA","ANNA","アンナ","anna"],[43,"FAHKUMRAM","FAHKUMRAM","ファーカムラム","fahkumram"],[44,"ARMOR KING","ARMOR KING","アーマーキング","armorking"],[45,"MIARY ZO","MIARY","ミアリズ","miary"],[46,"KUNIMITSU","KUNIMITSU","州光","kunimitsu"],[47,"BOB","BOB","ボブ","bob"],[48,"ROGER JR.","ROGER JR.","ロジャーJr","roger-jr"]];
  const EYES = {"ALISA":"a/c522430a548b.webp","ANNA":"a/17ec05614faf.webp","ARMOR KING":"a/25d00573a602.webp","ASUKA":"a/c1789308fc4f.webp","AZUCENA":"a/ca21599093c2.webp","BOB":"a/13fec496d328.webp","BRYAN":"a/603b638756f3.webp","CLAUDIO":"a/21464b9e8af0.webp","CLIVE":"a/da99cdbe5a30.webp","DEVIL JIN":"a/11866de36308.webp","DRAGUNOV":"a/a8299e4f30dd.webp","EDDY":"a/c96b929e778a.webp","FAHKUMRAM":"a/2bc1476778e1.webp","FENG":"a/621a83314deb.webp","HEIHACHI":"a/419490c0ffbd.webp","HWOARANG":"a/62b35d4ffbdd.webp","JACK-8":"a/0e78975b0096.webp","JIN":"a/31eb20a75f8f.webp","JUN":"a/d0667e6bd87a.webp","KAZUYA":"a/9dc69bfc1a16.webp","KING":"a/9f0478149974.webp","KUMA":"a/f8245c0dd961.webp","KUNIMITSU":"a/68d13f2afe94.webp","LARS":"a/8b353b906353.webp","LAW":"a/149048be0d53.webp","LEE":"a/77f5633864bf.webp","LEO":"a/6e8182aac59c.webp","LEROY":"a/2906cf222d6d.webp","LIDIA":"a/a728a2cb4a7a.webp","LILI":"a/ec26e8c57ba0.webp","MIARY":"a/ed3b04c9f430.webp","NINA":"a/e3d6f036d697.webp","PANDA":"a/78859790ef26.webp","PAUL":"a/494261bda01c.webp","RAVEN":"a/d2a98c01a96d.webp","REINA":"a/91959f55eef9.webp","ROGER JR.":"a/2f9deb18943e.webp","SHAHEEN":"a/38bd24c018c6.webp","STEVE":"a/54987d1e8101.webp","VICTOR":"a/26d226528cc2.webp","XIAOYU":"a/d06e7b378d10.webp","YOSHIMITSU":"a/a8944e3e746d.webp","YUJIRO HANMA":"a/a087da8d1097.webp","ZAFINA":"a/e72d19fb7577.webp"};
  const RANKS = [["入門生",1,1,"a/128c80cee183.webp"],["初段",2,2,"a/941809ce5e19.webp"],["二段",3,3,"a/87aef5bd9578.webp"],["勇士",4,4,"a/bbad1c1c3c55.webp"],["策士",5,5,"a/3984d63cd338.webp"],["闘士",6,6,"a/541a6257eec9.webp"],["餓狼",7,7,"a/2558d7583962.webp"],["荒鷲",8,8,"a/3d3aadf3a610.webp"],["猛象",9,9,"a/4d5e025a0a54.webp"],["剛拳",10,10,"a/341c6fd646d6.webp"],["邪拳",11,11,"a/1d1032f3e818.webp"],["戒拳",12,12,"a/feada065b652.webp"],["修羅",13,13,"a/201f600b7594.webp"],["羅刹",14,14,"a/bbdbbc173879.webp"],["羅傑",15,15,"a/fdea1e61eb5a.webp"],["臥龍",16,16,"a/5c971ff0d379.webp"],["真龍",17,17,"a/e7c115c51fe5.webp"],["天龍",18,18,"a/acbb06b920d7.webp"],["拳帝",19,19,"a/de9ed1bf414f.webp"],["炎帝",20,20,"a/0b70d1dab0e7.webp"],["戦帝",21,21,"a/a16097c6199a.webp"],["風神",22,22,"a/3e44bdf66288.webp"],["雷神",23,23,"a/13d7b31bbfb0.webp"],["鬼神",24,24,"a/8f0aa003ddc8.webp"],["武神",25,25,"a/99e6bfb2ee18.webp"],["鉄拳王",26,26,"a/68b23440b8aa.webp"],["鉄拳覇王",27,27,"a/c4a606a6d842.webp"],["鉄拳神",28,28,"a/49dfc3b864bd.webp"],["鉄拳神極",29,29,"a/84358a57b697.webp"],["破壊神",30,100,"a/04b0cf844166.webp"],["破壊神壱",31,101,"a/0d3a6de3398a.webp"],["破壊神弐",32,102,"a/e71fca9aec08.webp"],["破壊神参",33,103,"a/bddbfc7b78ea.webp"],["破壊神肆",34,104,"a/49bf79fa1741.webp"],["破壊神伍",35,105,"a/3b941a535051.webp"],["破壊神陸",36,106,"a/b0f4c44a1ec2.webp"],["破壊神漆",37,107,"a/212f1d0253df.webp"],["破壊神∞",38,108,"a/c3fa8dd50a2c.webp"]];
  const by = new Map(ROWS.map(r => [r[0], { id: r[0], name: r[1], eyeKey: r[2], jp: r[3] }]));
  const chara = id => by.get(Number(id)) || null;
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
    for (const sea of Object.keys(c)) { const v = c[sea]; if (!v || typeof v !== "object") continue; o[sea] = {}; for (const ch of Object.keys(v)) { const p = pair(v[ch]); if (p) o[sea][ch] = p; } }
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

  // ---------- あなたの戦績（PROJECT T のサーバーがまとめて読んだ、公開の対戦記録） ----------
  const API = "https://api.project-t-god.com/api/v1/tools/obs/recent?id=";
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  const WHY = { bad_id: "TEKKEN IDの形式が正しくありません。入力内容をご確認ください。", busy: "現在アクセスが集中しています。自動で再試行します。", unavailable: "対戦記録を取得できませんでした。自動で再試行します。", limit: "本日の取得上限に達しました。新しい試合の表示は継続します。" };
  function live(id) {
    const st = { list: [], byc: {}, totals: null, error: null, scanning: true, last: 0 };
    async function load() {
      try {
        const res = await fetch(API + encodeURIComponent(id), { credentials: "omit", referrerPolicy: "no-referrer" });
        let j = null; try { j = await res.json(); } catch (_) {}
        if (!res.ok) { st.error = WHY[j && j.error] || (res.status === 429 || res.status === 503 ? WHY.busy : WHY.unavailable); if (res.status === 400) st.scanning = false; return; }
        if (!j || !Array.isArray(j.matches)) throw new Error("form");
        st.list = j.matches.filter(m => m && typeof m.t === "number").map(m => ({ t: m.t, win: !!m.win, my: m.my, opp: m.opp, rank: m.rank, power: m.power, name: m.name, oppName: m.oppName, rounds: Array.isArray(m.rounds) ? m.rounds : [] }));
        st.totals = cleanTotals(j.totals); st.byc = cleanByc(j.by_chara);
        st.scanning = !!j.scanning; st.error = j.error ? (WHY[j.error] || WHY.unavailable) : null;
      } catch (_) { st.error = WHY.unavailable; }
      finally { st.last = Date.now(); }
    }
    return {
      // 最初の読み込み：サーバーが直近の分をさかのぼり終えるまで、少しずつ様子を見る（最長 4 分）
      async start() { const end = Date.now() + 240000; do { await load(); if (!st.scanning || st.list.length === 0 && st.error) break; await sleep(5000); } while (Date.now() < end); st.scanning = false; },
      async tick() { await load(); },
      data() {
        const top = st.list[0];
        return { player: top ? { name: top.name, my: top.my, rank: top.rank, power: top.power } : null, matches: st.list, byc: st.byc, totals: st.totals, source: "live",
          error: st.error, scanning: st.scanning, last: st.last };
      }
    };
  }

  const PHASE1_API = "https://api.project-t-god.com/api/v1/tools/obs/phase1?id=";
  function livePhase1(id) {
    const st = { list: [], byc: {}, totals: null, error: null, scanning: true, last: 0, history: [], coverage: null, kind: null };
    async function load() {
      try {
        const res = await fetch(PHASE1_API + encodeURIComponent(id), { credentials: "omit", referrerPolicy: "no-referrer" });
        let j = null; try { j = await res.json(); } catch (_) {}
        if (!res.ok) { st.error = WHY[j && j.error] || (res.status === 429 || res.status === 503 ? WHY.busy : WHY.unavailable); st.scanning = false; return; }
        if (!j || !Array.isArray(j.matches)) throw new Error("form");
        st.list = j.matches.filter(m => m && typeof m.t === "number" && typeof m.win === "boolean");
        st.history = Array.isArray(j.history) ? j.history : st.list; st.coverage = {complete:false,from:null,through:null}; st.kind = j.kind || null;
        st.totals = cleanTotals(j.totals); st.byc = cleanByc(j.by_chara);
        st.last = Number(j.updated_at) > 0 ? Number(j.updated_at)*1000 : 0; st.scanning = !!j.scanning; st.error = j.error ? (WHY[j.error] || WHY.unavailable) : null;
      } catch (_) { st.error = WHY.unavailable; st.scanning=false; }

    }
    return {
      // 最初の読み込み：サーバーが直近の分をさかのぼり終えるまで、少しずつ様子を見る（最長 4 分）
      async start() { await load(); },
      async tick() { await load(); },
      data() {
        const top = st.list[0];
        return { player: top ? { name: top.name, my: top.my, rank: top.rank, power: top.power } : null, matches: st.list, byc: st.byc, totals: st.totals, source: "live",
          error: st.error, scanning: st.scanning, last: st.last, history: st.history, coverage: st.coverage, kind: st.kind };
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
    ["name", "プレイヤー名"], ["face", "使用キャラの目元画像"], ["rank", "段位"], ["power", "鉄拳力"], ["pdelta", "本日の鉄拳力増減"],
    ["wl", "勝敗数"], ["rate", "勝率"], ["games", "試合数"], ["c_today", "キャラ別戦績：本日"], ["c_stream", "キャラ別戦績：表示開始後"], ["c_last", "キャラ別戦績：直近の試合"], ["c_season", "キャラ別戦績：シーズン"], ["c_all", "キャラ別戦績：全期間"], ["streak", "連勝・連敗"], ["best", "本日の最多連勝"],
    ["recent", "直近の対戦履歴"], ["opp", "対戦相手キャラの表示"], ["matchup", "直近の相手キャラに対する勝率"], ["upd", "最終確認時刻"],
    ["x_opponent","直近の対戦相手情報"],["x_h2h","同一相手との通算成績"],["x_char","対キャラ勝率ランキング"],
    ["x_peak","最高到達段位（全期間・キャラ別）"],["x_best","歴代最多連勝"],["x_event","昇格・降格イベント"],["x_rankday","本日の段位変動"],
    ["x_rating","レーティング推移（Wavu）"],["x_stage","ステージ別勝率"],["x_rounds","ラウンド内容"],["x_pace","本日のプレイ時間・試合ペース（推定）"]
  ];
  const RANGES = [["today", "本日"], ["stream", "表示開始後"], ["last", "直近の試合"], ["season", "シーズン"], ["all", "全期間"]];
  // フォント：配信する PC に入っているものを使う（読み込みはしない）。「自分で入力」は名前だけを URL に入れる
  const FONTS = [["", "標準", ""], ["yugo", "游ゴシック", '"Yu Gothic","YuGothic"'], ["meiryo", "メイリオ", '"Meiryo"'], ["bizud", "BIZ UDPゴシック", '"BIZ UDPGothic"'],
    ["msgo", "ＭＳ ゴシック", '"MS Gothic"'], ["yumin", "游明朝", '"Yu Mincho","YuMincho"'], ["hira", "ヒラギノ角ゴシック（Mac）", '"Hiragino Sans","Hiragino Kaku Gothic ProN"'],
    ["noto", "Noto Sans JP", '"Noto Sans JP"'], ["arial", "Arial（英数字）", '"Arial"'], ["impact", "Impact（英数字）", '"Impact"'], ["custom", "フォント名を指定", ""]];
  const cleanFont = v => String(v || "").replace(/["'\\;:{}<>()\[\]@\/\u0000-\u001f]/g, "").trim().slice(0, 40);
  function fontStack(s) {
    const base = '"Yu Gothic UI","Meiryo","Hiragino Sans","Noto Sans JP",sans-serif';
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
      rng: o.rng.split(",").filter(x => RANGES.some(r => r[0] === x)), n: Math.min(30, Math.max(1, parseInt(o.n, 10) || 10)),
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

  G.PTObs = Object.freeze({ chara, charaJp, eyeUrl, rank, ROWS, LOOKS, COLORS, orderKeys, demo, live, livePhase1, dayStart, stats, streak, bestWin, ITEMS, RANGES, DEF, parse, build,
    SEASONS, seasonNow, pairStats, FONTS, fontStack, cleanFont });
})(window);
