/* PROJECT T 管理者ページ：プレイヤー管理／トーナメント管理（大会結果・イベントカレンダー）。ローカル保存のみ。
   - データの形は、公開テスト版（PROJECT_T_PC_PLAYERS_GEMINI_IMPORT_TEST）の DATA / SEED と同じ。読めない項目も、消さずにそのまま持ち回る
   - 下書きは localStorage「PROJECT_T_ADMIN_COMMUNITY_DRAFT_V1」。保存の前に検証し、保存に失敗したら変更を取り消す（保存できたように見せない）
   - 本番のサーバー・公開サイトには、いっさい接続しない（サーバー連携は別段階） */
(function () {
  "use strict";
  var KEY = "PROJECT_T_ADMIN_COMMUNITY_DRAFT_V1", BKEY = KEY + "_BACKUP", CKEY = KEY + "_CHANGES";   // CKEY：最後の書き出し・公開からの変更回数と日時
  var HIST_DB = "PROJECT_T_ADMIN_COMMUNITY_HISTORY", HIST_KEEP = 20;   // 下書きの履歴（IndexedDB。localStorage は容量が小さいので別に持つ）
  var CC_RE = /^[A-Z]{2}$/, ID_RE = /^[a-z0-9][a-z0-9_-]{0,47}$/, VERIF = ["unverified", "partial", "verified"];
  var VLABEL = { unverified: "未確認", partial: "一部確認", verified: "確認済み" };
  var PCATS = ["pro", "highlevel", "streamer"], PCLABEL = { pro: "PRO", highlevel: "HIGH LEVEL", streamer: "STREAMER" };   // 公開ページの PRO / HIGH LEVEL / STREAMER 区分
  /* SNS・配信サイト：決まった種類（1種類につき1件までは socials の中に、同じ種類の2件目以降と「その他」は socials.others に入れる） */
  var SOC = [["x", "X"], ["youtube", "YouTube"], ["twitch", "Twitch"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["niconico", "ニコニコ"], ["bluesky", "Bluesky"], ["facebook", "Facebook"], ["discord", "Discord"], ["kick", "Kick"], ["website", "ホームページ・ブログ"]];
  var SOC_MAX = 20, SOC_LABEL_MAX = 24;
  function socName(k) { for (var i = 0; i < SOC.length; i++) if (SOC[i][0] === k) return SOC[i][1]; return ""; }
  /* 保存形式（socials）→ 編集画面の行 */
  function socRows(socials) {
    var so = socials || {}, rows = [];
    SOC.forEach(function (s) { if (so[s[0]]) rows.push({ k: s[0], label: so[s[0] + "_label"] || "", url: so[s[0]], ver: so[s[0] + "_verification"] === "verified" ? "verified" : "" }); });
    (Array.isArray(so.others) ? so.others : []).forEach(function (o) { if (o && o.url) rows.push({ k: socName(o.platform) ? o.platform : "other", label: o.label || "", url: o.url, ver: o.verification === "verified" ? "verified" : "" }); });
    return rows;
  }
  /* 編集画面の行 → 保存形式。入力のないSNSは消える。元の socials にある、このSNS欄以外の項目はそのまま残す */
  function socPack(rows, old) {
    var out = Object.assign({}, old || {}); delete out.others;
    SOC.forEach(function (s) { delete out[s[0]]; delete out[s[0] + "_verification"]; delete out[s[0] + "_label"]; });
    var others = [];
    rows.forEach(function (r) {
      var u = String(r.url || "").trim(), lab = String(r.label || "").trim(), ver = r.ver === "verified" ? "verified" : "source-unverified"; if (!u) return;
      if (r.k !== "other" && socName(r.k) && !out[r.k]) { out[r.k] = u; out[r.k + "_verification"] = ver; if (lab) out[r.k + "_label"] = lab; }
      else others.push({ platform: socName(r.k) ? r.k : "other", label: lab, url: u, verification: ver });
    });
    if (others.length) out.others = others;
    return out;
  }
  var ST = null, savedRaw = null, ctx = { characters: function () { return []; } }, loadNote = "", ui = {};

  /* ---------- 小道具 ---------- */
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, ""); else if (v !== false && v != null) e.setAttribute(k, v);
    });
    [].concat(kids == null ? [] : kids).forEach(function (c) { if (c != null) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function btn(t, fn, cls) { var action = !cls || cls === "primary" ? (t === "保存" ? "save" : t === "編集" ? "edit" : ["新規登録","大会を登録","イベントを追加"].includes(t) ? "add" : t === "キャンセル" ? "cancel" : ["直前に戻す","この版に戻す","この状態に戻す"].includes(t) ? "undo" : t === "この下書きを公開する" ? "publish" : t === "読み直す" ? "refresh" : null) : cls === "danger" && ["削除","画像を削除"].includes(t) ? "delete" : null; return h("button", { type: "button", class: "btn" + (cls ? " " + cls : ""), "data-pt-action": action || null, onclick: fn, text: t }); }
  function lines(s) { return String(s || "").split(/\r?\n|,|、/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function nowIso() { return new Date().toISOString(); }
  function isDate(s, loose) {
    var m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(String(s || "")); if (!m) return false;
    if (!loose && !m[3]) return false;
    var mo = m[2] ? +m[2] : 1, d = m[3] ? +m[3] : 1; if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
    var t = new Date(Date.UTC(+m[1], mo - 1, d)); return t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
  }
  function safeUrl(u) { try { return new URL(u).protocol === "https:"; } catch (e) { return false; } }
  function download(name, obj) {
    var a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" })), download: name });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function badge(v) { return h("span", { class: "pt-cm-badge v-" + (VERIF.indexOf(v) >= 0 ? v : "unverified"), text: VLABEL[v] || "未確認" }); }

  /* ---------- データの形 ---------- */
  /* ---------- サムネイル（公開ページの選手一覧に出る四角い画像。画像が無いときは文字） ---------- */
  var THUMB_RE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/=]+$/, THUMB_MAX = 120000;
  function initials(p) { var t = String(p.thumbText == null ? "" : p.thumbText).trim(); return t || String(p.name || "").slice(0, 2).toUpperCase(); }
  function thumbEl(p, big) {
    var e = h("span", { class: "pt-cm-thumb" + (big ? " big" : ""), "aria-hidden": "true" });
    if (p.thumbnail && THUMB_RE.test(p.thumbnail)) { e.classList.add("has-img"); e.appendChild(h("img", { src: p.thumbnail, alt: "" })); } else e.textContent = initials(p);
    return e;
  }
  function emptyState() { return { schema: 1, meta: {}, countries: {}, regions: [], players: [], tournaments: [], events: [], calendar: { sources: [] } }; }
  function playerCat(p) { return PCATS.indexOf(p.category) >= 0 ? p.category : "streamer"; }
  function playerVerif(p) { return VERIF.indexOf(p.verification) >= 0 ? p.verification : (p.sourceUnverified === false ? "verified" : "unverified"); }
  function effEvent(e) { return Object.assign({}, e, e.override || {}); }
  function refsOf(pid) {
    return ST.tournaments.filter(function (t) { return (t.placements || []).some(function (x) { return x.playerId === pid; }); });
  }

  /* ---------- 検証（読込・保存の前に必ず通す） ---------- */
  function validate(S) {
    var er = [], ids = {};
    function dup(kind, list) { var seen = {}; list.forEach(function (x, i) { var id = x && x.id; if (!ID_RE.test(String(id))) er.push(kind + (i + 1) + "番目：IDが不正です（半角の英小文字・数字・-_、48文字まで）：" + id); else if (seen[id]) er.push(kind + "のIDが重複しています：" + id); seen[id] = 1; }); return seen; }
    if (!S || typeof S !== "object" || !Array.isArray(S.players) || !Array.isArray(S.tournaments) || !Array.isArray(S.events)) return ["データ形式が正しくありません。選手・大会・イベントの配列（players / tournaments / events）が必要です。"];
    var pids = dup("プレイヤー", S.players); var tids = dup("大会", S.tournaments); dup("イベント", S.events);
    var cc = S.countries || {};
    S.players.forEach(function (p) {
      var n = "プレイヤー「" + p.id + "」";
      if (!p.name || typeof p.name !== "string") er.push(n + "：登録名がありません");
      if (p.country && !CC_RE.test(p.country)) er.push(n + "：国コードが不正です（英大文字2文字）：" + p.country);
      if (p.characters != null && !Array.isArray(p.characters)) er.push(n + "：使用キャラクターが配列ではありません");
      if (p.sources != null && !Array.isArray(p.sources)) er.push(n + "：情報源の一覧（配列）の形式が正しくありません");
      (p.sources || []).forEach(function (u) { if (!safeUrl(u)) er.push(n + "：情報源のURLが https ではありません：" + u); });
      if (p.verification != null && VERIF.indexOf(p.verification) < 0) er.push(n + "：情報確認状態が不正です：" + p.verification);
      if (p.category != null && PCATS.indexOf(p.category) < 0) er.push(n + "：カテゴリが不正です（pro・highlevel・streamer のどれか）：" + p.category);
      if (p.categoryBasis != null && (typeof p.categoryBasis !== "string" || p.categoryBasis.length > 200)) er.push(n + "：カテゴリの根拠メモは200文字までです");
      if (p.verification === "verified" && !(p.sources || []).length) er.push(n + "：「確認済み」にするには、情報源が1件以上必要です");
      if (p.thumbnail != null && p.thumbnail !== "" && (typeof p.thumbnail !== "string" || !THUMB_RE.test(p.thumbnail) || p.thumbnail.length > THUMB_MAX)) er.push(n + "：サムネイル画像の形式が正しくありません（webp / jpeg / png、約90KBまで）");
      if (p.thumbText != null && (typeof p.thumbText !== "string" || p.thumbText.length > 4)) er.push(n + "：サムネイルの表示文字は4文字までです");
      SOC.forEach(function (s) { var u = p.socials && p.socials[s[0]]; if (u && !safeUrl(u)) er.push(n + "：" + s[1] + "のURLが https ではありません"); if (p.socials && p.socials[s[0] + "_verification"] === "verified" && !u) er.push(n + "：" + s[1] + "が「確認済み」ですがURLがありません"); });
      if (p.socials && p.socials.others != null) {
        if (!Array.isArray(p.socials.others)) er.push(n + "：SNSの追加分（others）が配列ではありません");
        else {
          if (p.socials.others.length + SOC.filter(function (s) { return p.socials[s[0]]; }).length > SOC_MAX) er.push(n + "：SNSは" + SOC_MAX + "件までです");
          p.socials.others.forEach(function (o, i) {
            var m = n + "：追加したSNS " + (i + 1) + "件目";
            if (!o || typeof o !== "object") { er.push(m + "の形が正しくありません"); return; }
            if (!o.url || !safeUrl(o.url)) er.push(m + "のURLが https ではありません");
            if ((o.platform === "other" || !socName(o.platform)) && !String(o.label || "").trim()) er.push(m + "（その他）には表示名が必要です");
            if (o.label != null && String(o.label).length > SOC_LABEL_MAX) er.push(m + "の表示名は" + SOC_LABEL_MAX + "文字までです");
          });
        }
      }
      SOC.forEach(function (s) { if (p.socials && p.socials[s[0] + "_label"] != null && String(p.socials[s[0] + "_label"]).length > SOC_LABEL_MAX) er.push(n + "：" + s[1] + "の表示名は" + SOC_LABEL_MAX + "文字までです"); });
    });
    S.tournaments.forEach(function (t) {
      var n = "大会「" + t.id + "」", seen = {}, tie = {};
      if (!t.name) er.push(n + "：大会名がありません");
      if (!isDate(t.date, true)) er.push(n + "：開催日が不正です（YYYY / YYYY-MM / YYYY-MM-DD）：" + t.date);
      if (t.country && !CC_RE.test(t.country)) er.push(n + "：国コードが不正です（英大文字2文字）：" + t.country);
      if (t.source && !safeUrl(t.source)) er.push(n + "：公式結果URLが https ではありません");
      if (!Array.isArray(t.placements)) { er.push(n + "：placements が配列ではありません"); return; }
      t.placements.forEach(function (x, i) {
        if (!(Number.isInteger(x.rank) && x.rank >= 1)) er.push(n + "：" + (i + 1) + "行目の順位が不正です");
        if (x.playerId) { if (!pids[x.playerId]) er.push(n + "：登録されていない選手IDです：" + x.playerId); if (seen[x.playerId]) er.push(n + "：同じ選手が2回入っています：" + x.playerId); seen[x.playerId] = 1; }
        else if (!x.playerName) er.push(n + "：" + (i + 1) + "行目に選手がありません");
      });
    });
    S.events.forEach(function (e0) {
      var e = effEvent(e0), n = "イベント「" + e0.id + "」";
      [e0, e0.override || {}].forEach(function(row) { if (row.tournamentId != null && row.tournamentId !== "" && (typeof row.tournamentId !== "string" || !Object.prototype.hasOwnProperty.call(tids, row.tournamentId))) er.push(n + "：関連する大会IDが存在しません：" + row.tournamentId); });
      if (!e.name) er.push(n + "：イベント名がありません");
      if (!isDate(e.start_date)) er.push(n + "：開始日が不正です（YYYY-MM-DD）：" + e.start_date);
      if (e.end_date && (!isDate(e.end_date) || e.end_date < e.start_date)) er.push(n + "：終了日が不正です");
      if (e.start_time_jst && !/^([01]\d|2[0-3]):[0-5]\d$/.test(e.start_time_jst)) er.push(n + "：開始時刻が不正です（HH:MM）");
      if (e.source_url && !safeUrl(e.source_url)) er.push(n + "：公式ページURLが https ではありません");
      if (e.country && !CC_RE.test(e.country)) er.push(n + "：国コードが不正です（英大文字2文字）：" + e.country);
    });
    return er;
  }

  /* ---------- 下書きの履歴（直近 HIST_KEEP 回の変更前の状態を IndexedDB に残す） ---------- */
  function histOpen() {
    return new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error("この環境では履歴を保存できません"));
      var r = indexedDB.open(HIST_DB, 1);
      r.onupgradeneeded = function () { var db = r.result; if (!db.objectStoreNames.contains("snap")) db.createObjectStore("snap", { keyPath: "id", autoIncrement: true }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error || new Error("履歴を開けませんでした")); };
    });
  }
  function histTx(mode, fn) {
    return histOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction("snap", mode), st = tx.objectStore("snap"), out = fn(st);
        tx.oncomplete = function () { db.close(); res(out && out.result !== undefined ? out.result : out); };
        tx.onerror = function () { db.close(); rej(tx.error || new Error("履歴の読み書きに失敗しました")); };
        tx.onabort = tx.onerror;
      });
    });
  }
  function histAdd(raw, label) {      // raw：変更前の下書き（文字列）。label：そのあと行った変更
    if (!raw) return Promise.resolve();
    var j; try { j = JSON.parse(raw); } catch (e) { return Promise.resolve(); }
    var rec = { at: nowIso(), label: String(label || "変更").slice(0, 120), size: raw.length, counts: { players: (j.players || []).length, tournaments: (j.tournaments || []).length, events: (j.events || []).length }, raw: raw };
    return histTx("readwrite", function (st) { st.add(rec); }).then(function () {
      return histTx("readwrite", function (st) {
        var req = st.getAllKeys(); req.onsuccess = function () { var keys = req.result || []; keys.slice(0, Math.max(0, keys.length - HIST_KEEP)).forEach(function (k) { st.delete(k); }); };
      });
    }).catch(function () {});
  }
  function histList() {
    return histTx("readonly", function (st) { return st.getAll(); }).then(function (rows) { return (rows || []).map(function (r) { return { id: r.id, at: r.at, label: r.label, size: r.size, counts: r.counts }; }).reverse(); }).catch(function () { return []; });
  }
  function histGet(id) { return histTx("readonly", function (st) { return st.get(id); }).then(function (r) { return r && r.raw; }); }
  function changes() { try { return JSON.parse(localStorage.getItem(CKEY) || "null") || { n: 0, since: null, lastExport: null }; } catch (e) { return { n: 0, since: null, lastExport: null }; } }
  function bumpChanges() { var c = changes(); c.n += 1; if (!c.since) c.since = nowIso(); try { localStorage.setItem(CKEY, JSON.stringify(c)); } catch (e) {} }
  function markSaved(kind) { var c = changes(); c.n = 0; c.since = null; c.lastExport = nowIso(); c.lastKind = kind || "export"; try { localStorage.setItem(CKEY, JSON.stringify(c)); } catch (e) {} }
  /* ---------- 保存（下書き） ---------- */
  function readRaw() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function persist(S) {
    var raw = JSON.stringify(Object.assign({}, S, { savedAt: nowIso() }));
    try {
      var previous = localStorage.getItem(KEY);
      if (previous !== savedRaw) return "別のタブで先に保存されました。この画面の入力は保持しています。内容を控えてから、最新の下書きを開いてください。";
      if (previous) localStorage.setItem(BKEY, previous);
      localStorage.setItem(KEY, raw);
      if (localStorage.getItem(KEY) !== raw) return "別タブで保存されたため、反映を確認できません。";
      savedRaw = raw;
      return null;
    } catch (e) { return e && e.message ? e.message : String(e); }
  }
  function sameStorage() {
    try { return localStorage.getItem(KEY) === savedRaw; } catch (_) { return false; }
  }
  /* 下書きが PRO / HIGH LEVEL / STREAMER の区分を持たない古い形のとき、保存済みの登録内容（seed）の区分をこの画面の中だけで補う（保存は次に変更したとき） */
  function fillCats(S) {
    var seed = window.PT_COMMUNITY_SEED; if (!seed || !Array.isArray(seed.players) || !S || !Array.isArray(S.players)) return;
    var m = {}; seed.players.forEach(function (p) { if (p && PCATS.indexOf(p.category) >= 0) m[p.id] = p; });
    S.players.forEach(function (p) { if (p && PCATS.indexOf(p.category) < 0 && m[p.id]) { p.category = m[p.id].category; if (m[p.id].categoryBasis && !p.categoryBasis) p.categoryBasis = m[p.id].categoryBasis; } });
  }
  function boot() {
    var raw = readRaw(), seed = window.PT_COMMUNITY_SEED; savedRaw = raw;
    if (raw) {
      try { var j = JSON.parse(raw), er = validate(j); if (!er.length) { ST = j; fillCats(ST); loadNote = "端末内の下書きを読み込みました。"; return; } loadNote = "下書きに問題があるため、保存済みの登録内容で開きました（" + er[0] + "）。「直前に戻す」で直前の下書きを復元できます。"; }
      catch (e) { loadNote = "下書きを読めなかったため、保存済みの登録内容で開きました。「直前に戻す」で直前の下書きを復元できます。"; }
    }
    ST = seed ? clone(seed) : emptyState();
    if (!raw) loadNote = seed ? "登録内容を読み込みました。" : "登録データがありません。JSONを読み込んでください。";
  }
  // Community_EditGuard01: every local draft writer must use the same Web Lock.
  // No unsafe localStorage-only fallback on unsupported browsers.
  var draftBusy = false;
  async function withDraftLock(action) {
    if (draftBusy) throw new Error("別の保存・公開操作が実行中です。入力は保持しています。");
    if (!navigator.locks || typeof navigator.locks.request !== "function") throw new Error("このブラウザでは安全な同時編集制御が使えません。対応ブラウザで開いてください。");
    draftBusy = true;
    try {
      return await navigator.locks.request("PROJECT_T_ADMIN_COMMUNITY_DRAFT_V1:write", {mode:"exclusive", ifAvailable:true}, function (lock) {
        if (!lock) throw new Error("別タブで保存・公開中です。入力は保持しています。");
        return action();
      });
    } finally { draftBusy = false; }
  }
  function boundCommit() {
    var expected = ST;
    return function (fn, ok) { return commit(fn, ok, expected); };
  }
  async function commit(fn, ok, expected) {
    if (arguments.length < 3) expected = ST;
    var expectedRaw = savedRaw;
    try {
      if (expected !== ST || !sameStorage()) throw new Error("下書きが更新されました。入力は保持しています。内容を控え、最新の画面を開き直してください。");
      var next = clone(ST);
      // Capture form values before yielding to the lock request.
      fn(next);
      var er = validate(next);
      if (er.length) throw new Error("保存できません：" + er.slice(0, 5).join(" / ") + (er.length > 5 ? " ほか" + (er.length - 5) + "件" : ""));
      return await withDraftLock(function () {
        if (expected !== ST || expectedRaw !== savedRaw || !sameStorage()) throw new Error("先に別の編集が保存されました。入力は保持しています。");
        var before = savedRaw || JSON.stringify(Object.assign({ savedAt: nowIso() }, ST)), pe = persist(next);
        if (pe) throw new Error("下書きを保存できませんでした：" + pe);
        ST = next; bumpChanges(); histAdd(before, ok || "変更"); say(ok || "保存しました（この端末の下書き）。", "ok"); return true;
      });
    } catch (e) { say(String(e.message || e), "error"); return false; }
  }
  function say(t, state) { Object.keys(ui).forEach(function (k) { if (ui[k] && ui[k].note) { ui[k].note.textContent = t; ui[k].note.dataset.state = state || "neutral"; } }); }

  /* ---------- JSON の読込（構造・ID・参照を検証してから反映） ---------- */
  function normalizeImport(j, kind) {
    var out = {};
    if (Array.isArray(j)) out[kind] = j;
    else if (j && typeof j === "object") {
      ["players", "tournaments", "events"].forEach(function (k) { if (Array.isArray(j[k])) out[k] = j[k]; });
      ["countries", "regions"].forEach(function (k) { if (j[k]) out[k] = j[k]; });
      if (j.calendar) out.calendar = j.calendar;
      if (kind === "events" && j.sources && !j.calendar) out.calendar = { sources: j.sources };
      if (!out[kind] && Array.isArray(j.items)) out[kind] = j.items;
    }
    return out;
  }
  function importFile(kind, file, after) {
    var commit = boundCommit();
    var fr = new FileReader();
    fr.onerror = function () { say("ファイルを読めませんでした。", "error"); };
    fr.onload = async function () {
      var j; try { j = JSON.parse(String(fr.result)); } catch (e) { say("読み込めません：JSONとして正しくありません（" + e.message + "）。データは変わっていません。", "error"); return; }
      var inc = normalizeImport(j, kind);
      if (!inc[kind]) { say("読み込めません：" + kind + " の配列が見つかりません。データは変わっていません。", "error"); return; }
      var next = clone(ST); ["players", "tournaments", "events"].forEach(function (k) { if (inc[k]) next[k] = inc[k]; });
      if (inc.countries && typeof inc.countries === "object") next.countries = Object.assign({}, next.countries, inc.countries);
      if (inc.regions) next.regions = inc.regions; if (inc.calendar) next.calendar = Object.assign({}, next.calendar, inc.calendar);
      var er = validate(next);
      if (er.length) { say("読み込めません（" + er.length + "件の問題。データは変わっていません）：" + er.slice(0, 4).join(" / "), "error"); return; }
      var msg = "「" + file.name + "」を読み込みます。\n" + Object.keys(inc).filter(function (k) { return Array.isArray(inc[k]); }).map(function (k) { return k + "：" + ST[k].length + " → " + inc[k].length + " 件"; }).join("\n") + "\n\n現在の内容は置き換わります（直前の状態は「直前に戻す」で復元できます）。よろしいですか？";
      if (!confirm(msg)) return;
      if (await commit(function (n) { Object.keys(next).forEach(function (k) { n[k] = next[k]; }); }, "読み込みました。")) after();
    };
    fr.readAsText(file);
  }
  function filePick(text, kind, after) {
    var inp = h("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: function () { var f = inp.files && inp.files[0]; inp.value = ""; if (f) importFile(kind, f, after); } });
    return h("label", { class: "btn" }, [h("span", { text: text }), inp]);
  }
  function restoreBtn(after) {
    return btn("戻す…", function () { restorePanel(after); });
  }
  /* 直近の変更前の状態を選んで戻す（IndexedDB の履歴。無ければ localStorage の1世代） */
  function restorePanel(after) {
    var commit = boundCommit();
    var note = (ui.p && ui.p.note) || (ui.t && ui.t.note), host = note && note.parentElement; if (!host) return;
    var old = host.querySelector(".pt-cm-restore"); if (old) old.remove();
    var box = h("div", { class: "pt-cm-restore card" }, h("h3", { text: "下書きを以前の状態に戻す" })); host.insertBefore(box, note);
    box.appendChild(h("p", { class: "pt-cm-sub", text: "直近 " + HIST_KEEP + " 回分の「変更する前の状態」です。選ぶと、いまの下書きはその状態に置き換わります（置き換える前の状態も履歴に残ります）。" }));
    var list = h("div", { class: "pt-cm-hlist" }); box.appendChild(list); box.appendChild(h("div", { class: "pt-cm-bar" }, btn("閉じる", function () { box.remove(); })));
    async function restoreRaw(raw, label) {
      var j; try { j = JSON.parse(raw); } catch (e) { say("履歴を読めませんでした。", "error"); return; }
      var er = validate(j); if (er.length) { say("その履歴に問題があり、戻せません：" + er[0], "error"); return; }
      if (!confirm(label + " に戻します。いまの内容は置き換わります。よろしいですか？")) return;
      if (await commit(function (n) { Object.keys(n).forEach(function (k) { delete n[k]; }); Object.keys(j).forEach(function (k) { if (k !== "savedAt") n[k] = j[k]; }); }, label + " に戻しました。")) { box.remove(); after(); }
    }
    histList().then(function (rows) {
      if (!rows.length) {
        var b; try { b = localStorage.getItem(BKEY); } catch (e) { b = null; }
        if (!b) { list.appendChild(h("p", { text: "戻せる履歴がありません。" })); return; }
        list.appendChild(h("div", { class: "pt-cm-hrow" }, [h("span", { text: "直前の状態" }), btn("この状態に戻す", function () { restoreRaw(b, "直前の状態"); })]));
        return;
      }
      rows.forEach(function (r) {
        var when = (function (iso) { try { return new Date(iso).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", hour12: false }); } catch (e) { return iso; } })(r.at);
        list.appendChild(h("div", { class: "pt-cm-hrow" }, [
          h("span", {}, [h("strong", { text: when }), h("small", { text: "　この後の変更：" + r.label + "　（P " + r.counts.players + " / T " + r.counts.tournaments + " / E " + r.counts.events + "）" })]),
          btn("この状態に戻す", function () { histGet(r.id).then(function (raw) { if (!raw) { say("履歴を読めませんでした。", "error"); return; } restoreRaw(raw, when + " の状態"); }); })]));
      });
    });
  }
  function restoreBtnLegacy(after) {
    var commit = boundCommit();
    return btn("直前に戻す", async function () {
      var b; try { b = localStorage.getItem(BKEY); } catch (e) { b = null; }
      if (!b) { say("戻せる下書きがありません。", "error"); return; }
      var j; try { j = JSON.parse(b); } catch (e) { say("直前の下書きを読めませんでした。", "error"); return; }
      var er = validate(j); if (er.length) { say("直前の下書きに問題があり、戻せません：" + er[0], "error"); return; }
      if (!confirm("直前の下書きに戻します。いまの内容は置き換わります。よろしいですか？")) return;
      if (await commit(function (n) { Object.keys(j).forEach(function (k) { if (k !== "savedAt") n[k] = j[k]; }); }, "直前の下書きに戻しました。")) after();
    });
  }
  function exportSet(after) {
    var wrap = h("span", { class: "pt-cm-exp" });
    wrap.append(
      btn("players.json", function () { download("players.json", { schema: 1, players: ST.players, countries: ST.countries, regions: ST.regions, meta: ST.meta }); }),
      btn("tournaments.json", function () { download("tournaments.json", { schema: 1, tournaments: ST.tournaments }); }),
      btn("calendar-events.json", function () { download("calendar-events.json", Object.assign({ schema: 1 }, ST.calendar, { events: ST.events })); }),
      btn("全部まとめて", async function () { try { await withDraftLock(function () { if (!sameStorage()) throw Error("最新の下書きを開き直してください。"); download("community-all.json", Object.assign({ savedAt: nowIso() }, ST)); markSaved("export"); drawBackupNote(); }); } catch (e) { say(e.message, "error"); } }));
    return wrap;
  }

  /* ---------- バックアップの促し（書き出し・公開からの変更回数と経過日数で判断） ---------- */
  var BACKUP_AFTER_CHANGES = 10, BACKUP_AFTER_DAYS = 7;
  function backupNeeded() {
    var c = changes(); if (!c.n) return "";
    var days = c.since ? (Date.now() - Date.parse(c.since)) / 86400000 : 0;
    if (c.n >= BACKUP_AFTER_CHANGES) return "最後の書き出し・公開から " + c.n + " 回変更しています。";
    if (days >= BACKUP_AFTER_DAYS) return "書き出していない変更が " + Math.floor(days) + " 日分あります。";
    return "";
  }
  function backupNote() {
    var why = backupNeeded(), box = h("div", { class: "pt-cm-backup", hidden: !why });
    if (why) box.append(h("strong", { text: "バックアップをおすすめします：" }), h("span", { text: why + " 下書きはこのブラウザの中にしかないため、ブラウザのデータを消すと失われます。「全部まとめて」で書き出すか、「公開」タブから公開してください。" }));
    return box;
  }
  function drawBackupNote() { document.querySelectorAll(".pt-cm-backup").forEach(function (b) { var n = backupNote(); b.replaceWith(n); }); }
  /* ---------- 一覧の共通部品 ---------- */
  function sel(options, value, onchange, allLabel) {
    var s = h("select", { onchange: onchange });
    if (allLabel) s.appendChild(h("option", { value: "", text: allLabel }));
    options.forEach(function (o) { s.appendChild(h("option", { value: o[0], text: o[1] })); });
    s.value = value || ""; return s;
  }
  function allCountries() {
    var set = Object.assign({}, ST.countries); ST.players.concat(ST.tournaments, ST.events.map(effEvent)).forEach(function (x) { if (x.country && CC_RE.test(x.country)) set[x.country] = set[x.country] || x.country; });
    return Object.keys(set).sort().map(function (c) { return [c, cname(c)]; });
  }
  function cname(c) { return (ST.countries[c] || c || "未登録") + (c ? "（" + c + "）" : ""); }
  function field(label, input, hint) { return h("label", { class: "pt-cm-f" }, [h("span", { text: label }), input, hint ? h("small", { text: hint }) : null]); }
  function inp(v, o) { var e = h("input", Object.assign({ type: "text", value: v == null ? "" : v }, o || {})); return e; }
  function rowsEditor(items, make, add, addLabel) {   // 行を足す・消す形の入力欄
    var box = h("div", { class: "pt-cm-rows" });
    function draw() {
      box.replaceChildren();
      items.forEach(function (it, i) { var r = h("div", { class: "pt-cm-row" }, make(it, i)); r.appendChild(btn("削除", function () { items.splice(i, 1); draw(); }, "danger")); box.appendChild(r); });
      box.appendChild(btn(addLabel, function () { items.push(add()); draw(); }));
    }
    draw(); return box;
  }

  /* ================= プレイヤー管理 ================= */
  var PF = { q: "", country: "", team: "", verif: "", cat: "", hidden: false, flash: "", only: null };
  function mountPlayers(el, context) {
    ctx = context || ctx; if (!ST) boot(); var U = ui.p = { root: el, note: h("p", { role: "status", "aria-live": "polite", text: loadNote }) }; drawPlayers();
  }
  function drawPlayers() {
    var commit = boundCommit();
    var el = ui.p.root, list = ST.players; el.replaceChildren();
    var flash = PF.flash || ""; PF.flash = "";
    var card = h("section", { class: "card" }); card.appendChild(h("h2", { text: "プレイヤー管理" }));
    card.appendChild(h("p", { class: "pt-cm-sub", text: "変更はこの端末の下書きに保存されます。公開サイトに載せるには「公開」タブから公開してください。" }));
    card.appendChild(backupNote());
    card.appendChild(h("p", { class: "pt-cm-sub", text: "区分（PRO / HIGH LEVEL / STREAMER）と確認状態は、一覧の「区分」欄でそのまま切り替えられます。下のボタンで区分ごとに絞り込めます。" }));
    var catTabs = h("div", { class: "pt-cm-tabs", role: "group", "aria-label": "区分で絞り込み" });
    card.appendChild(catTabs);
    var bar = h("div", { class: "pt-cm-bar" });
    var q = h("input", { type: "search", placeholder: "名前・IDで検索", value: PF.q, oninput: function () { PF.q = q.value; refilter(); } });
    var teams = Array.from(new Set(list.map(function (p) { return p.teamFromSource; }).filter(Boolean))).sort().map(function (t) { return [t, t]; });
    var cs = Array.from(new Set(list.map(function (p) { return p.country; }).filter(Boolean))).sort().map(function (c) { return [c, cname(c)]; });
    bar.append(q, sel(cs, PF.country, function (e) { PF.country = e.target.value; refilter(); }, "すべての国・地域"), sel(teams, PF.team, function (e) { PF.team = e.target.value; refilter(); }, "すべての所属"),
      sel(VERIF.map(function (v) { return [v, VLABEL[v]]; }), PF.verif, function (e) { PF.verif = e.target.value; refilter(); }, "すべての確認状態"),
      h("label", { class: "pt-cm-chk" }, [h("input", { type: "checkbox", checked: PF.hidden, onchange: function (e) { PF.hidden = e.target.checked; refilter(); } }), " 非表示も表示"]));
    card.appendChild(bar);
    var bar2 = h("div", { class: "pt-cm-bar" }); bar2.append(btn("新規登録", function () { editPlayer(null); }, "primary"), btn("データ点検", function () { checkPanel(card, count); }), btn("並び順を入れ替える", function () { reorderPlayers(PF.country || ""); }), filePick("JSON読込", "players", drawPlayers), restoreBtn(drawPlayers), exportSet());
    card.appendChild(bar2);
    var bulk = sel(PCATS.map(function (c) { return [c, PCLABEL[c]]; }), "", function () {}, "区分を選ぶ"); bulk.setAttribute("aria-label", "まとめて変更する区分");
    var bar3 = h("div", { class: "pt-cm-bar" });
    bar3.append(h("span", { class: "pt-cm-sub", text: "いま表示している選手を、まとめて：" }), bulk, btn("この区分にする", function () {
      var v = bulk.value; if (!v) { count.textContent = "変更先の区分を選んでください。"; return; }
      var vis = list.filter(pass), diff = vis.filter(function (p) { return playerCat(p) !== v; });
      if (!vis.length) { count.textContent = "表示中の選手がいません。"; return; }
      if (!diff.length) { count.textContent = "表示中の " + vis.length + " 名は、すべてすでに " + PCLABEL[v] + " です。"; return; }
      if (!confirm("表示中の " + vis.length + " 名のうち " + diff.length + " 名を「" + PCLABEL[v] + "」に変更します。よろしいですか？（直前の状態は「直前に戻す」で復元できます）")) return;
      setCat(diff.map(function (p) { return p.id; }), v);
    }));
    card.appendChild(bar3);
    if (PF.only) card.appendChild(h("div", { class: "pt-cm-bar" }, btn("絞り込みを解除（データ点検）", function () { PF.only = null; PF.flash = ""; drawPlayers(); })));
    var count = h("p", { class: "pt-cm-count" }), tbl = h("table", { class: "pt-cm-tbl" }); var body = h("tbody");
    tbl.appendChild(h("thead", {}, h("tr", {}, ["名前", "国・地域", "区分", "所属", "使用キャラクター", "確認状態", ""].map(function (t) { return h("th", { text: t }); })))); tbl.appendChild(body);
    function pass(p) {
      var qq = PF.q.trim().toLowerCase();
      if (PF.only && PF.only.indexOf(p.id) < 0) return false;
      if (p.hidden && !PF.hidden) return false; if (PF.country && p.country !== PF.country) return false; if (PF.team && p.teamFromSource !== PF.team) return false;
      if (PF.verif && playerVerif(p) !== PF.verif) return false; if (PF.cat && playerCat(p) !== PF.cat) return false;
      if (qq && ![p.id, p.name].concat(p.aliases || []).join(" ").toLowerCase().includes(qq)) return false; return true;
    }
    function refilter() { flash = ""; PF.only = null; drawRows(); }
    async function setCat(ids, v, label) {      // 区分を変更して保存（1名でも複数名でも同じ）。保存後は一覧を描き直す
      var set = {}; ids.forEach(function (id) { set[id] = 1; });
      var what = (ids.length === 1 && label ? label : ids.length + " 名") + " を " + PCLABEL[v] + " にしました";
      var ok = await commit(function (S) { S.players.forEach(function (x) { if (set[x.id] && x.category !== v) { x.category = v; x.updatedAt = nowIso(); } }); }, what + "（この端末の下書き）。");
      if (ok) { PF.flash = what + "（この端末の下書きに保存済み）"; drawPlayers(); }
    }
    function verifSel(p) {
      var v = playerVerif(p), s2 = sel(VERIF.map(function (k) { return [k, VLABEL[k]]; }), v, async function (e) {
        var nv = e.target.value, ok = await commit(function (S) { S.players.forEach(function (x) { if (x.id === p.id) { x.verification = nv; x.updatedAt = nowIso(); } }); }, p.name + " を「" + VLABEL[nv] + "」にしました（この端末の下書き）。");
        if (ok) { PF.flash = p.name + " を " + VLABEL[nv] + " にしました"; drawPlayers(); } else e.target.value = v;
      });
      s2.className = "pt-cm-verifsel v-" + v; s2.setAttribute("aria-label", p.name + " の確認状態"); return s2;
    }
    function catSel(p) {
      var c = playerCat(p), s2 = sel(PCATS.map(function (k) { return [k, PCLABEL[k]]; }), c, function (e) { setCat([p.id], e.target.value, p.name); });
      s2.className = "pt-cm-catsel cat-" + c; s2.setAttribute("aria-label", p.name + " の区分"); return s2;
    }
    function drawCatTabs() {
      catTabs.replaceChildren();
      [["", "すべて"]].concat(PCATS.map(function (c) { return [c, PCLABEL[c]]; })).forEach(function (t) {
        var n = list.filter(function (p) { return !t[0] || playerCat(p) === t[0]; }).length;
        var b2 = btn(t[1] + "　" + n + "名", function () { PF.cat = t[0]; drawCatTabs(); refilter(); }); b2.setAttribute("aria-pressed", PF.cat === t[0] ? "true" : "false"); catTabs.appendChild(b2);
      });
    }
    function drawRows() {
      body.replaceChildren(); var n = 0;
      list.forEach(function (p) {
        if (!pass(p)) return; n++;
        var chars = (p.characters || []).map(function (c) { return h("span", { class: "pt-cm-chip" + (c.verification === "unverified" || !c.verification ? " unv" : ""), text: c.name }); });
        body.appendChild(h("tr", { class: p.hidden ? "is-hidden" : "" }, [
          h("td", {}, [h("div", { class: "pt-cm-namecell" }, [thumbEl(p), h("span", {}, [h("strong", { text: p.name }), h("small", { text: " " + p.id })])])]), h("td", { text: cname(p.country) }), h("td", {}, catSel(p)), h("td", { text: p.teamFromSource || "—" }),
          h("td", {}, chars.length ? chars : [h("small", { text: "未登録" })]), h("td", {}, verifSel(p)),
          h("td", { class: "pt-cm-act" }, [btn("編集", function () { editPlayer(p.id); }), btn(p.hidden ? "再表示" : "非表示", async function () { if (await commit(function (S) { S.players.forEach(function (x) { if (x.id === p.id) { x.hidden = !p.hidden; x.updatedAt = nowIso(); } }); })) drawPlayers(); }), btn("削除", function () { delPlayer(p, commit); }, "danger")])]));
      });
      count.textContent = n + " 名を表示（登録 " + list.length + " 名）" + (flash ? "　／　" + flash : "");
    }
    card.append(count, tbl, ui.p.note); el.appendChild(card); drawCatTabs(); drawRows();
  }
  /* ---------- データ点検（同じXアカウント・サムネイル未設定・所属の表記ゆれ・未設定の区分や確認状態） ---------- */
  function xHandle(u) { var m = /(?:x|twitter)\.com\/@?([A-Za-z0-9_]{1,15})(?:[\/?#]|$)/i.exec(String(u || "")); return m ? m[1].toLowerCase() : ""; }
  function teamKey(t) { return String(t || "").replace(/（[^）]*）|\([^)]*\)/g, "").replace(/\s+/g, " ").trim().toLowerCase(); }
  function dataChecks() {
    var out = [], P = ST.players.filter(function (p) { return !p.hidden; });
    var byX = {}; P.forEach(function (p) { var hx = xHandle(p.socials && p.socials.x); if (hx) (byX[hx] = byX[hx] || []).push(p); });
    var dupX = Object.keys(byX).filter(function (k) { return byX[k].length > 1; });
    out.push({ key: "dupx", label: "同じ X アカウントが複数の選手に登録", items: dupX.map(function (k) { return { text: "@" + k + "：" + byX[k].map(function (p) { return p.name; }).join("、"), ids: byX[k].map(function (p) { return p.id; }) }; }) });
    out.push({ key: "thumb", label: "サムネイルが未設定", items: P.filter(function (p) { return !p.thumbnail; }).map(function (p) { return { text: p.name, ids: [p.id] }; }) });
    var teams = {}; P.forEach(function (p) { var t = p.teamFromSource; if (!t) return; var k = teamKey(t); (teams[k] = teams[k] || {})[t] = (teams[k][t] || []).concat([p]); });
    var vari = Object.keys(teams).filter(function (k) { return Object.keys(teams[k]).length > 1; }).map(function (k) { var vs = Object.keys(teams[k]); return { text: vs.map(function (v) { return "「" + v + "」（" + teams[k][v].length + "名）"; }).join(" ／ "), ids: vs.reduce(function (a, v) { return a.concat(teams[k][v].map(function (p) { return p.id; })); }, []) }; });
    // 所属の出典の日付は「（2026年2月時点）」の書き方に固定。それ以外の書き方（「時点の記事」「記事時点」など）を拾う
    var noted = P.filter(function (p) { var t = String(p.teamFromSource || ""); return /（20\d\d年[^）]*）|記事|時点/.test(t) && (!/（20\d\d年\d{1,2}月時点）$/.test(t) || /記事/.test(t)); });
    out.push({ key: "team", label: "所属の表記ゆれ（同じチームを違う書き方で登録）", items: vari });
    out.push({ key: "teamnote", label: "所属の日付の注記が「（20xx年x月時点）」の書き方になっていない", items: noted.map(function (p) { return { text: p.name + "：" + p.teamFromSource, ids: [p.id] }; }) });
    out.push({ key: "cat", label: "区分（PRO / HIGH LEVEL / STREAMER）が未設定", items: P.filter(function (p) { return PCATS.indexOf(p.category) < 0; }).map(function (p) { return { text: p.name, ids: [p.id] }; }) });
    out.push({ key: "verif", label: "確認状態が未確認のまま", items: P.filter(function (p) { return playerVerif(p) === "unverified"; }).map(function (p) { return { text: p.name, ids: [p.id] }; }) });
    out.push({ key: "country", label: "国・地域が未登録", items: P.filter(function (p) { return !p.country; }).map(function (p) { return { text: p.name, ids: [p.id] }; }) });
    out.push({ key: "chars", label: "使用キャラクターが未登録", items: P.filter(function (p) { return !(p.characters || []).length; }).map(function (p) { return { text: p.name, ids: [p.id] }; }) });
    var known = {}; ctx.characters().forEach(function (c) { if (c && c.name) known[c.name] = 1; });
    if (Object.keys(known).length) out.push({ key: "charname", label: "使用キャラクターの名前が、標準の日本語名と違う（英語表記・表記ゆれ）", items: P.map(function (p) { var bad = (p.characters || []).map(function (c) { return c && c.name; }).filter(function (n) { return n && !known[n]; }); return bad.length ? { text: p.name + "：" + bad.join("、"), ids: [p.id] } : null; }).filter(Boolean) });
    out.push({ key: "nosrc", label: "情報源（URL）がない", items: P.filter(function (p) { return !(p.sources || []).length; }).map(function (p) { return { text: p.name, ids: [p.id] }; }) });
    var pid = {}; ST.players.forEach(function (p) { pid[p.id] = 1; });
    out.push({ key: "tref", label: "大会結果に、登録されていない選手名（IDなし）が入っている", items: ST.tournaments.map(function (t) { var n = (t.placements || []).filter(function (x) { return !x.playerId; }).length; return n ? { text: t.name + "：" + n + "件", ids: [] } : null; }).filter(Boolean) });
    return out;
  }
  function checkPanel(card, count) {
    var old = card.querySelector(".pt-cm-check"); if (old) { old.remove(); return; }
    var res = dataChecks(), box = h("section", { class: "pt-cm-check card" }, h("h3", { text: "データ点検（非表示の選手は除く）" }));
    var total = res.reduce(function (a, r) { return a + r.items.length; }, 0);
    box.appendChild(h("p", { class: "pt-cm-sub", text: total ? "気になる点が " + total + " 件あります。項目を開くと該当する選手が出ます。「この一覧だけ表示」で、下の一覧をその選手に絞り込めます。" : "問題は見つかりませんでした。" }));
    res.forEach(function (r) {
      var d = h("details", { class: "pt-cm-memo" }, h("summary", { text: r.label + "：" + r.items.length + "件" })); if (!r.items.length) d.classList.add("is-empty");
      var inner = h("div");
      if (r.items.length) {
        var ids = r.items.reduce(function (a, i) { return a.concat(i.ids); }, []);
        if (ids.length) inner.appendChild(h("div", { class: "pt-cm-bar" }, btn("この一覧だけ表示", function () { PF.only = ids; PF.q = ""; PF.country = ""; PF.team = ""; PF.verif = ""; PF.cat = ""; PF.flash = r.label + "：" + ids.length + " 名に絞り込み中"; drawPlayers(); })));
        r.items.slice(0, 200).forEach(function (i) { inner.appendChild(h("div", { class: "pt-cm-hrow" }, [h("span", { text: i.text }), i.ids.length === 1 ? btn("編集", function () { editPlayer(i.ids[0]); }) : ""])); });
        if (r.items.length > 200) inner.appendChild(h("p", { text: "ほか " + (r.items.length - 200) + " 件" }));
      }
      d.appendChild(inner); box.appendChild(d);
    });
    box.appendChild(h("div", { class: "pt-cm-bar" }, btn("閉じる", function () { box.remove(); })));
    card.insertBefore(box, count);
  }
  /* ---------- 並び順の入れ替え（国ごと／全体） ---------- */
  var RC = { country: "" };
  function subsetIds(country) { return ST.players.filter(function (p) { return !country || p.country === country; }).map(function (p) { return p.id; }); }
  function applyOrder(S, country, ids) {   // 選んだ国の選手だけを新しい順に並べ直す。ほかの国の選手の位置は動かさない
    var slots = [], byId = {};
    S.players.forEach(function (p, i) { byId[p.id] = p; if (!country || p.country === country) slots.push(i); });
    if (slots.length !== ids.length || ids.some(function (id, k) { return !byId[id] || (country && byId[id].country !== country) || ids.indexOf(id) !== k; })) throw new Error("並び順を更新できませんでした（選手の一覧が変わっています）。画面を開き直してください。");
    slots.forEach(function (pos, k) { S.players[pos] = byId[ids[k]]; });
  }
  function reorderPlayers(country, focus) {
    var commit = boundCommit();
    RC.country = country || "";
    var el = ui.p.root, drag = null; el.replaceChildren();
    var card = h("section", { class: "card pt-cm-order" }); card.appendChild(h("h2", { text: "プレイヤーの並び順を入れ替える" }));
    card.appendChild(h("p", { class: "pt-cm-sub", text: "国を選ぶと、その国のプレイヤーだけが並びます。「↑」「↓」ボタン、または左の「⋮⋮」をつかんでドラッグすると順番が変わります。押した時点で保存され、公開ページの国別一覧にもこの順番で表示されます（この端末の下書き）。" }));
    var cs = Array.from(new Set(ST.players.map(function (p) { return p.country; }).filter(Boolean))).sort().map(function (c) { return [c, cname(c) + "　" + ST.players.filter(function (p) { return p.country === c; }).length + "名"]; });
    var pick = sel(cs, RC.country, function (e) { reorderPlayers(e.target.value); }, "すべての国（全体の順番）");
    var list = h("ol", { class: "pt-cm-olist" }), count = h("p", { class: "pt-cm-count" });
    async function save(ids, msg, f) { if (await commit(function (S) { applyOrder(S, RC.country, ids); }, msg || "並び順を保存しました。")) reorderPlayers(RC.country, f); }
    function moveTo(id, targetId, before) {
      var ids = subsetIds(RC.country).filter(function (x) { return x !== id; }), at = ids.indexOf(targetId);
      if (at < 0) return; ids.splice(before ? at : at + 1, 0, id); save(ids, null, { id: id, act: "drag" });
    }
    function shift(id, delta) { var ids = subsetIds(RC.country), i = ids.indexOf(id), j = i + delta; if (i < 0 || j < 0 || j >= ids.length) return; ids.splice(i, 1); ids.splice(j, 0, id); save(ids, null, { id: id, act: delta < 0 ? "up" : "down" }); }
    function edge(id, last) { var ids = subsetIds(RC.country).filter(function (x) { return x !== id; }); if (last) ids.push(id); else ids.unshift(id); save(ids, null, { id: id, act: last ? "last" : "first" }); }
    function clearMarks() { list.querySelectorAll(".drop-before,.drop-after,.dragging").forEach(function (x) { x.classList.remove("drop-before", "drop-after", "dragging"); }); }
    var ids = subsetIds(RC.country), n = ids.length;
    ids.forEach(function (id, i) {
      var p = ST.players.filter(function (x) { return x.id === id; })[0];
      var li = h("li", { class: "pt-cm-orow" + (p.hidden ? " is-hidden" : ""), "data-id": id });
      var handle = h("span", { class: "pt-cm-handle", draggable: "true", title: "つかんでドラッグ", "aria-hidden": "true", text: "⋮⋮" });
      handle.addEventListener("dragstart", function (e) { drag = id; li.classList.add("dragging"); try { e.dataTransfer.setData("text/plain", id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setDragImage(li, 14, 14); } catch (x) {} });
      handle.addEventListener("dragend", function () { drag = null; clearMarks(); });
      li.addEventListener("dragover", function (e) { if (!drag || drag === id) return; e.preventDefault(); var r = li.getBoundingClientRect(), before = e.clientY < r.top + r.height / 2; li.classList.toggle("drop-before", before); li.classList.toggle("drop-after", !before); });
      li.addEventListener("dragleave", function () { li.classList.remove("drop-before", "drop-after"); });
      li.addEventListener("drop", function (e) { e.preventDefault(); if (!drag || drag === id) return; var r = li.getBoundingClientRect(), before = e.clientY < r.top + r.height / 2, from = drag; drag = null; clearMarks(); moveTo(from, id, before); });
      function ab(t, act, fn, dis, title) { var b = btn(t, fn); b.dataset.act = act; b.disabled = !!dis; b.title = title || t; b.setAttribute("aria-label", p.name + "：" + (title || t)); return b; }
      li.append(h("span", { class: "pt-cm-no", text: String(i + 1) }), handle, thumbEl(p),
        h("span", { class: "pt-cm-oname" }, [h("strong", { text: p.name }), h("small", { text: " " + p.id + (p.hidden ? "（非表示）" : "") + (RC.country ? "" : " · " + cname(p.country)) })]),
        h("span", { class: "pt-cm-oact" }, [ab("先頭へ", "first", function () { edge(id, false); }, i === 0, "先頭へ"), ab("↑", "up", function () { shift(id, -1); }, i === 0, "1つ上へ"), ab("↓", "down", function () { shift(id, 1); }, i === n - 1, "1つ下へ"), ab("最後へ", "last", function () { edge(id, true); }, i === n - 1, "最後へ"), ab("編集", "edit", function () { editPlayer(id); }, false, "編集（サムネイルの設定もここ）")]));
      list.appendChild(li);
    });
    count.textContent = n + " 名" + (RC.country ? "（" + cname(RC.country) + "）" : "（すべての国。国ごとの順番は、全体の順番の中の相対的な並びが使われます）");
    var bar = h("div", { class: "pt-cm-bar" }, [h("label", { class: "pt-cm-f inline" }, [h("span", { text: "国・地域" }), pick]),
      btn("名前順（A→Z）に並べる", function () {
        if (n < 2) return; if (!confirm((RC.country ? cname(RC.country) : "すべての国") + "の " + n + " 名を、名前順（A→Z）に並べ替えます。よろしいですか？（「直前に戻す」で1回分は元に戻せます）")) return;
        var sorted = subsetIds(RC.country).map(function (x) { return ST.players.filter(function (p) { return p.id === x; })[0]; }).sort(function (a, b) { return String(a.name).toLowerCase().localeCompare(String(b.name).toLowerCase(), "ja"); }).map(function (p) { return p.id; });
        save(sorted, "名前順に並べ替えました。");
      }), restoreBtn(function () { reorderPlayers(RC.country); }), btn("プレイヤー一覧へ戻る", drawPlayers, "primary")]);
    card.append(bar, count, list, ui.p.note); el.appendChild(card);
    if (focus) { var r = list.querySelector('[data-id="' + focus.id + '"]'); if (r) { var b = r.querySelector('[data-act="' + focus.act + '"]:not([disabled])') || r.querySelector("button:not([disabled])"); if (b) b.focus({ preventScroll: false }); r.scrollIntoView({ block: "nearest" }); } }
  }
  async function delPlayer(p, commit) {
    var r = refsOf(p.id);
    if (r.length) { say("「" + p.name + "」は大会戦績に使われているため削除できません（" + r.map(function (t) { return t.name; }).join("、") + "）。非表示にするか、先に大会側の順位から外してください。", "error"); return; }
    if (!confirm("「" + p.name + "」を削除します。この下書きから消え、元に戻せません（直前に戻すで1回分は復元できます）。よろしいですか？")) return;
    if (await commit(function (S) { S.players = S.players.filter(function (x) { return x.id !== p.id; }); }, "削除しました。")) drawPlayers();
  }
  function editPlayer(id) {
    var commit = boundCommit();
    if (id && !ST.players.some(function(x) { return x.id === id; })) { say("対象が削除・変更されています。最新一覧を確認してください。", "error"); return; }
    var isNew = !id, src = isNew ? { id: "", name: "", country: "", category: "streamer", characters: [], socials: {}, sources: [], verification: "unverified" } : clone(ST.players.filter(function (p) { return p.id === id; })[0]);
    var p = src; p.socials = p.socials || {}; p.characters = p.characters || []; var srcs = (p.sources || []).slice();
    var el = ui.p.root; el.replaceChildren(); var card = h("section", { class: "card" }); card.appendChild(h("h2", { text: isNew ? "プレイヤーの新規登録" : "プレイヤーの編集：" + p.name }));
    var fId = inp(p.id, { placeholder: "例：nobi（半角の英小文字・数字・-_）" });
    var fName = inp(p.name), fAlias = h("textarea", { rows: 2, placeholder: "別名・日本語名（改行かカンマ区切り）" }); fAlias.value = (p.aliases || []).join("\n");
    var fCountry = sel(allCountries(), p.country, function () {}, "未登録");
    var fTeam = inp(p.teamFromSource || "", { placeholder: "未確認なら空欄" });
    var fCat = sel(PCATS.map(function (c) { return [c, { pro: "PRO（プロゲーマー）", highlevel: "HIGH LEVEL（上級者・大会上位）", streamer: "STREAMER（配信者・コミュニティ）" }[c]]; }), playerCat(p), function () {});
    var fCatBasis = inp(p.categoryBasis || "", { placeholder: "例：所属：Team Falcons（区分の根拠メモ。公開ページには出ません）", maxlength: 200 });
    var fDesc = h("textarea", { rows: 3 }); fDesc.value = p.sourceSummary || "";
    // 資料の原文メモ（公開ページには出ない。すべて編集できる）
    var MEMO = [["sourceCharactersOriginal", "提出資料の元の記載（キャラクター）", "元の表記のメモです。ここから使用キャラクターへ自動変換はしません。"], ["sourceNameOriginal", "資料上の名前"], ["sourceCountryOriginal", "資料上の国・活動拠点"], ["sourceXHandle", "資料上のXユーザー名（@なし）"], ["sourceStreaming", "資料上の配信サービス"], ["sourceUnclearCharacters", "表記不明のキャラクター（カンマ区切り）"], ["importedFrom", "取り込み元の資料名"], ["importedDate", "取り込み日", "例：2026-11-08"]];
    var memoIn = {}; MEMO.forEach(function (m) { var v = p[m[0]]; memoIn[m[0]] = inp(Array.isArray(v) ? v.join("、") : (v == null ? "" : v)); });
    var memoBox = h("details", { class: "pt-cm-memo", open: MEMO.some(function (m) { return p[m[0]] != null && p[m[0]] !== "" && !(Array.isArray(p[m[0]]) && !p[m[0]].length); }) }, [h("summary", { text: "資料の原文メモ（公開ページには表示されません）" }), h("div", {}, MEMO.map(function (m) { return field(m[1], memoIn[m[0]], m[2]); }))]);
    var chars = p.characters.map(function (c) { return { name: c.name || "", context: c.context || "", verification: c.verification || "unverified" }; });
    var known = ctx.characters().map(function (c) { return c.name; }), dl = h("datalist", { id: "ptCmChars" }); known.forEach(function (n) { dl.appendChild(h("option", { value: n })); });
    var cEd = rowsEditor(chars, function (c) {
      var n = inp(c.name, { list: "ptCmChars", placeholder: "キャラクター名", oninput: function () { c.name = n.value; hint.textContent = known.length && n.value && known.indexOf(n.value) < 0 ? "鉄拳8の登録キャラと一致しません" : ""; } }), hint = h("small", { class: "pt-cm-warn" });
      return [n, inp(c.context, { placeholder: "根拠・出典", oninput: function (e) { c.context = e.target.value; } }), sel([["unverified", "未確認"], ["confirmed", "確認済み"]], c.verification, function (e) { c.verification = e.target.value; }), hint];
    }, function () { return { name: "", context: "", verification: "unverified" }; }, "キャラクターを追加");
    var socItems = socRows(p.socials);
    var socOpts = SOC.map(function (s) { return [s[0], s[1]]; }).concat([["other", "その他（名称を入力）"]]);
    var sBox = h("div", { class: "pt-cm-soc" }, [rowsEditor(socItems, function (it) {
      var lab = inp(it.label, { placeholder: it.k === "other" ? "表示名（必須）" : "表示名（任意）", maxlength: String(SOC_LABEL_MAX), "aria-label": "SNSの表示名", oninput: function (e) { it.label = e.target.value; } });
      var kSel = sel(socOpts, it.k, function (e) { it.k = e.target.value; lab.placeholder = it.k === "other" ? "表示名（必須）" : "表示名（任意）"; }); kSel.setAttribute("aria-label", "SNSの種類");
      var url = inp(it.url, { placeholder: "https://…", "aria-label": "SNSのURL", oninput: function (e) { it.url = e.target.value; } });
      var ver = sel([["", "未確認"], ["verified", "本人確認済み"]], it.ver, function (e) { it.ver = e.target.value; }); ver.setAttribute("aria-label", "確認状態");
      return [kSel, lab, url, ver];
    }, function () {
      var used = {}; socItems.forEach(function (x) { used[x.k] = 1; });
      var free = SOC.filter(function (s) { return !used[s[0]]; })[0];
      return { k: free ? free[0] : "other", label: "", url: "", ver: "" };
    }, "SNSを追加")]);
    var fVer = sel(VERIF.map(function (v) { return [v, VLABEL[v]]; }), playerVerif(p), function () {});
    /* サムネイル：画像（正方形に切り抜いて小さくする）か、文字。画像があれば画像が優先 */
    var tm = { img: (p.thumbnail && THUMB_RE.test(p.thumbnail)) ? p.thumbnail : "" }, crop = { img: null, zoom: 1, x: 0, y: 0 };
    var tText = inp(p.thumbText || "", { maxlength: "4", placeholder: "例：NO（空欄なら名前の先頭2文字）", oninput: function () { drawThumb(); } });
    var tPrev = h("div", { class: "pt-cm-thumbprev" }), tHint = h("small", { class: "pt-cm-warn" });
    function drawThumb() { tPrev.replaceChildren(thumbEl({ name: fName.value, thumbnail: tm.img, thumbText: tText.value }, true)); }
    var cv = h("canvas", { width: "200", height: "200", class: "pt-cm-cv", "aria-label": "切り抜きのプレビュー" });
    function paintCrop(c, S, bg) {
      var g = c.getContext("2d"), im = crop.img; g.clearRect(0, 0, S, S); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, S, S); }
      var base = Math.max(S / im.naturalWidth, S / im.naturalHeight) * crop.zoom, dw = im.naturalWidth * base, dh = im.naturalHeight * base, mx = Math.max(0, (dw - S) / 2), my = Math.max(0, (dh - S) / 2);
      g.drawImage(im, (S - dw) / 2 - crop.x / 100 * mx, (S - dh) / 2 - crop.y / 100 * my, dw, dh);
    }
    function slider(label, min, max, step, key) { var r = h("input", { type: "range", min: String(min), max: String(max), step: String(step), value: String(crop[key]), "aria-label": label, oninput: function () { crop[key] = parseFloat(r.value); if (crop.img) paintCrop(cv, 200, "#0b1d33"); } }); return h("label", { class: "pt-cm-sl" }, [h("span", { text: label }), r]); }
    var cropBox = h("div", { class: "pt-cm-crop", hidden: true }, [cv, h("div", { class: "pt-cm-crop-ctl" }, [slider("拡大", 1, 4, 0.05, "zoom"), slider("左右の位置", -100, 100, 1, "x"), slider("上下の位置", -100, 100, 1, "y"),
      h("div", { class: "pt-cm-bar" }, [btn("この範囲を使う", function () {
        if (!crop.img) return;
        var out = "", S = 160;
        for (var k = 0; k < 3 && (!out || out.length > 90000); k++) {
          var c = document.createElement("canvas"); c.width = c.height = S; paintCrop(c, S, null);
          out = c.toDataURL("image/webp", k === 0 ? 0.86 : 0.7);
          if (out.indexOf("data:image/webp") !== 0) { paintCrop(c, S, "#ffffff"); out = c.toDataURL("image/jpeg", k === 0 ? 0.86 : 0.7); }
          S = S === 160 ? 128 : 96;
        }
        if (!THUMB_RE.test(out) || out.length > THUMB_MAX) { tHint.textContent = "画像を小さくできませんでした。別の画像でお試しください。"; return; }
        tm.img = out; tHint.textContent = ""; cropBox.hidden = true; crop.img = null; drawThumb();
      }, "primary"), btn("やめる", function () { cropBox.hidden = true; crop.img = null; })])])]);
    var tFile = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif", hidden: true, onchange: function () {
      var file = tFile.files && tFile.files[0]; tFile.value = ""; if (!file) return;
      if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) { tHint.textContent = "画像は png / jpeg / webp / gif を選んでください。"; return; }
      if (file.size > 12 * 1024 * 1024) { tHint.textContent = "画像が大きすぎます（12MBまで）。"; return; }
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(url); if (!im.naturalWidth || !im.naturalHeight) { tHint.textContent = "画像を読み込めませんでした。"; return; } crop.img = im; crop.zoom = 1; crop.x = 0; crop.y = 0; cropBox.querySelectorAll("input[type=range]").forEach(function (r, i) { r.value = i === 0 ? "1" : "0"; }); tHint.textContent = ""; cropBox.hidden = false; paintCrop(cv, 200, "#0b1d33"); };
      im.onerror = function () { URL.revokeObjectURL(url); tHint.textContent = "画像を読み込めませんでした。"; };
      im.src = url;
    } });
    var thumbBox = h("div", { class: "pt-cm-thumbbox" }, [h("div", { class: "pt-cm-bar" }, [tPrev, btn("画像を選ぶ", function () { tFile.click(); }), btn("画像を削除", function () { tm.img = ""; tHint.textContent = ""; drawThumb(); }), tFile]), cropBox, field("表示する文字（画像が無いときに表示）", tText, "画像を設定すると、画像が優先して表示されます。"), tHint]);
    fName.addEventListener("input", drawThumb); drawThumb();
    var srcModel = srcs.map(function (u) { return { u: u }; });
    var sEd2 = rowsEditor(srcModel, function (o) { return [inp(o.u, { placeholder: "https://…", oninput: function (e) { o.u = e.target.value; } })]; }, function () { return { u: "" }; }, "情報源を追加");
    var form = h("div", { class: "pt-cm-form" }, [field("ID", fId, "大会戦績との紐付けに使います。変更すると、大会側の選手IDも一緒に更新します。"), field("登録名", fName), field("別名・日本語名", fAlias), field("国・地域", fCountry), field("区分（PRO / HIGH LEVEL / STREAMER）", fCat, "公開ページで、国を選んだあとに出る「PRO」「HIGH LEVEL」「STREAMER」のどれに載せるかを決めます。"), field("区分の根拠メモ", fCatBasis, "なぜその区分にしたかのメモです（任意・公開ページには出ません）。"), h("div", { class: "pt-cm-f" }, [h("span", { text: "サムネイル（選手一覧の四角い画像）" }), thumbBox]), field("所属チーム", fTeam),
      h("div", { class: "pt-cm-f" }, [h("span", { text: "使用キャラクター" }), cEd, dl]), h("div", { class: "pt-cm-f" }, [h("span", { text: "SNS・配信サイト（確認できたものだけ入力。「SNSを追加」で何件でも追加できます）" }), sBox]),
      field("紹介文", fDesc), h("div", { class: "pt-cm-f" }, [h("span", { text: "情報源（https）" }), sEd2]), field("情報確認状態", fVer, "「確認済み」には情報源が必要です。"), memoBox]);
    var save = btn("保存", async function () {
      var np = clone(src); np.id = fId.value.trim(); np.name = fName.value.trim(); np.aliases = lines(fAlias.value); np.country = fCountry.value; np.category = PCATS.indexOf(fCat.value) >= 0 ? fCat.value : "streamer"; if (fCatBasis.value.trim()) np.categoryBasis = fCatBasis.value.trim(); else delete np.categoryBasis;
      if (fTeam.value.trim()) np.teamFromSource = fTeam.value.trim(); else delete np.teamFromSource;
      np.characters = chars.filter(function (c) { return c.name.trim(); }).map(function (c) { return { name: c.name.trim(), context: c.context.trim(), verification: c.verification }; });
      np.socials = socPack(socItems, src.socials);
      if (fDesc.value.trim()) np.sourceSummary = fDesc.value.trim(); else delete np.sourceSummary;
      if (tm.img) np.thumbnail = tm.img; else delete np.thumbnail;
      if (tText.value.trim()) np.thumbText = tText.value.trim(); else delete np.thumbText;
      MEMO.forEach(function (m) { var v = memoIn[m[0]].value.trim(); if (!v) delete np[m[0]]; else if (m[0] === "sourceUnclearCharacters") np[m[0]] = v.split(/[、,，\n]+/).map(function (x) { return x.trim(); }).filter(Boolean); else np[m[0]] = v; });
      np.sources = srcModel.map(function (o) { return o.u.trim(); }).filter(Boolean); np.verification = fVer.value; np.sourceUnverified = fVer.value !== "verified"; np.updatedAt = nowIso();
      if (await commit(function (S) {
        if (isNew) { if (S.players.some(function (x) { return x.id === np.id; })) throw new Error("そのIDは既に使われています：" + np.id); S.players.push(np); return; }
        var i = S.players.findIndex(function (x) { return x.id === src.id; });
        if (i < 0) throw new Error("対象は既に削除されています");
        if (np.id !== src.id) {          // IDを変えたら、大会戦績の選手IDも一緒に直す（紐付けが切れないように）
          if (S.players.some(function (x) { return x.id === np.id; })) throw new Error("そのIDは既に使われています：" + np.id);
          S.tournaments.forEach(function (t) { (t.placements || []).forEach(function (x) { if (x.playerId === src.id) x.playerId = np.id; }); });
        }
        S.players[i] = np;
      }, np.id !== src.id && !isNew ? "保存しました（IDを変えたので、大会戦績の選手IDも更新しました）。" : "保存しました（この端末の下書き）。")) drawPlayers();
    }, "primary");
    card.append(form, h("div", { class: "pt-cm-bar" }, [save, btn("キャンセル", drawPlayers)]), ui.p.note); el.appendChild(card);
  }

  /* ================= トーナメント管理 ================= */
  var TF = { tab: "results", q: "", year: "", country: "", cat: "", eq: "", month: "", day: "", mode: "", hidden: false };
  function mountTournaments(el, context) {
    ctx = context || ctx; if (!ST) boot(); ui.t = { root: el, note: h("p", { role: "status", "aria-live": "polite", text: loadNote }) }; drawT();
  }
  // Root01: fixed codes from the read-only administrator API. Never infer a
  // public listing from eligibility, or a verified result from a stored state.
  function startggResultReason(code){
    var labels={identity_quarantined:'URL照合保留（個別隔離）',state_not_completed:'終了未確認',
      start_time_missing:'開始日時未確認',future_completed:'未来開催日の終了判定（隔離）',
      excluded_name:'テスト・中止などの名称除外条件',entrant_count_unconfirmed:'参加人数未確認',
      results_not_verified:'順位データ未検証',conditions_met:'結果の検証条件適合'};
    return Object.prototype.hasOwnProperty.call(labels,code)?labels[code]:'未確認';
  }
  function startggPublicationText(v){return v===true?'自動掲載中':v===false?'自動掲載なし':'掲載状態未確認';}
  // Calendar_Auto02: independent server policy, no local draft writes.
  async function calendarAutoSettings(){
    var el=ui.t.root, card=h('section',{class:'card'}), output=h('div',{}), note=h('p',{role:'status','aria-live':'polite'});
    el.replaceChildren(card);card.append(h('h2',{text:'カレンダー自動掲載設定'}),btn('戻る',drawT),h('p',{text:'条件を満たした開催予定と公開可能な開催済み大会を掲載します。除外と停止は公開画面に反映されます。'}),output,note);
    var busy=false,keys=['allow_tournament_ids','allow_event_ids','exclude_tournament_ids','exclude_event_ids'],labels=['旧許可 大会ID（記録用）','旧許可 イベントID（記録用）','掲載除外 大会ID','掲載除外 イベントID'];
    async function load(){if(busy)return;busy=true;output.replaceChildren();note.textContent='読み込み中';try{var d=await ctx.api('/api/v1/admin/startgg-calendar',{fresh:true});if(!el.contains(card))return;if(!d||d.schema!==1||!d.policy||!Array.isArray(d.candidates))throw Error('応答形式が不正です');
      var sw=h('input',{type:'checkbox','aria-label':'自動掲載ON/OFF'});sw.checked=d.policy.enabled===true;
      output.append(h('p',{text:'サーバー許可：'+(d.server_enabled?'ON':'OFF')+' ／ 実効状態：'+(d.effective_enabled?'ON':'OFF')+' ／ 掲載件数：'+d.published_count+'件'}),h('p',{text:'最終生成日時：'+(d.generated_at?new Date(d.generated_at*1000).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+' JST':'未生成')}),h('label',{},[sw,' 自動掲載を有効にする']));
      // STARTGG_Manage02: persisted daily report, not a live request counter.
      function dailyProgressText(p){
        if(!p||typeof p!=='object')return '日次取得記録：未確認';
        var names={not_attempted:'取得記録なし',running_record:'処理中の記録あり（現在の稼働は未確認）',old_running_record:'過去の処理中記録（終了未確認）',ok:'正常終了',hold:'保留',unknown:'未確認'};
        var label=Object.prototype.hasOwnProperty.call(names,p.status)?names[p.status]:'未確認';
        var day=typeof p.date_jst==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(p.date_jst)?p.date_jst:'未確認';
        var valid=Number.isInteger(p.limit)&&p.limit>0&&Number.isInteger(p.calls)&&p.calls>=0&&p.calls<=p.limit&&(p.status==='ok'||p.status==='hold');
        var unused=valid&&p.date_jst===p.today&&Number.isInteger(p.unused_daily_slots)&&p.unused_daily_slots===p.limit-p.calls;
        var parts=['日次取得記録：'+day+' ／ '+label,'日次取得設定：'+(p.worker_enabled===true?'ON':'OFF')];
        parts.push('記録上の通信回数：'+(valid?p.calls+' / '+p.limit+'回':'未確認（実行中の回数は未記録）'));
        parts.push('当日の未使用日次枠：'+(unused?p.unused_daily_slots+'回':'未確認')+'（再実行可能回数・共通通信枠残数ではありません）');
        if(Number.isInteger(p.events)&&p.events>=0)parts.push('報告時点の候補：'+p.events+'件');
        if(Number.isInteger(p.hold_missing_entrants)&&p.hold_missing_entrants>=0)parts.push('参加人数未確認：'+p.hold_missing_entrants+'件');
        return parts.join(' ／ ');
      }
      function scheduleObservationText(o){
        if(!o||typeof o!=='object')return '開催情報：確認記録なし';
        function jst(n){return Number.isInteger(n)&&n>0&&n<=4102444800?new Date(n*1000).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+' JST':'未確認';}
        var cancellation=o.cancellation==='state'?'中止状態の記録あり':o.cancellation==='name_marker'?'名称に中止表記あり（中止確定ではない）':'中止状態未確認';
        return 'イベント開始：'+jst(o.event_start_at)+' ／ 状態確認：'+jst(o.observed_at)+' ／ 大会全体確認：'+jst(o.full_observed_at)+' ／ '+cancellation;
      }
      output.append(h('p',{text:dailyProgressText(d.daily_progress)}));
      if(Array.isArray(d.schedule_history)){
        var labelsByChange={rescheduled:'開始日時変更',cancelled:'中止',reinstated:'中止解除'};
        var jst=n=>Number.isInteger(n)?new Date(n*1000).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'})+' JST':'未確認';
        var timeline=h('details',{},[h('summary',{text:'開催日時変更・中止履歴（最新 '+d.schedule_history.length+'件）'})]);
        var historyRows=d.schedule_history.map(item=>h('li',{text:jst(item.at)+' ｜ '+labelsByChange[item.kind]+' ｜ '+item.title+
          (item.kind==='rescheduled'?' ｜ '+jst(item.before)+' → '+jst(item.after):'')}));
        timeline.append(historyRows.length?h('ul',{},historyRows):h('p',{text:'変更・中止の確認記録はまだありません。'}));
        output.append(timeline);
      }
      var diagnostics=d.generation_check;
      if(diagnostics && typeof diagnostics==='object'){
        var why={disabled:'自動掲載が停止中',worker_disabled:'日次取得が停止中',storage_not_ready:'保存先または取得ファイル未準備',generated_today:'本日生成済み',source_unavailable:'取得記録未確認',waiting_daily:'本日の取得待ち',source_running:'取得処理中',source_not_ok:'当日の取得結果が正常条件を満たしていません',calendar_ready_missing:'取得記録にカレンダー生成許可がありません。次回正常な日次取得を待ってください',calendar_ready_false:'取得記録がカレンダー生成を許可していません',gate_ok_pending:'取得条件成立・生成完了は未確認'};
        output.append(h('p',{text:'現在の生成条件：'+(why[diagnostics.code]||'未確認')+'（最後の処理結果そのものではありません）'}));
        if(diagnostics.batch==='hold')output.append(h('p',{text:'掲載候補全体の検査：保留。自動掲載の安全条件は変更していません。'}));
        if(diagnostics.batch==='ok')output.append(h('p',{text:'現在の候補検査：'+String(diagnostics.eligible_count)+'件が開催予定の自動掲載条件を満たしています（生成完了とは別）'}));
        if(diagnostics.public_check==='error')output.append(h('p',{text:'公開データを確認できません。掲載件数0は空の結果とは限りません。'}));
      }
      var eligibilityLabels={eligible:'掲載条件適合',ineligible:'開催状態・日時・鮮度など条件外',manual_conflict:'既存登録との重複',not_allowed:'掲載許可なし・除外対象',invalid_data:'取得内容の検証保留',batch_hold:'全体検査保留'};
      var calendarReasonLabels={"identity_quarantined":"URL照合保留（個別隔離）","state_not_upcoming":"開催状態が予定（CREATED）ではない","entrant_count_unconfirmed":"参加人数が未確認または不正","event_start_unconfirmed":"イベント固有の開始日時が未確認（確認記録なしを含む）","start_time_missing":"開始日時の記録なし","observation_missing":"状態確認日時の記録なし","full_observation_missing":"大会全体の確認日時の記録なし","full_observation_out_of_range":"大会全体の確認日時が鮮度条件外（30日以内は3日、30日超は14日）","excluded_name":"テスト・中止などの名称除外条件","start_year_out_of_range":"開催年が許容範囲外","observation_out_of_range":"状態確認日時が鮮度条件外（30日以内は3日、30日超は14日）","start_passed":"開始日時を経過","explicitly_excluded":"掲載除外IDに一致","permission_missing":"掲載許可IDなし","conditions_met":"個別掲載条件適合（生成とは別）","manual_conflict":"既存登録との重複","invalid_data":"取得内容の検証保留","batch_hold":"候補全体の検査保留","diagnostic_unavailable":"詳細理由を確認できません","unclassified":"詳細理由未特定"};
      var fields={};keys.forEach(function(k,i){var t=h('textarea',{rows:3,'aria-label':labels[i],placeholder:'IDを改行または空白で区切る'});t.value=(d.policy[k]||[]).join('\n');fields[k]=t;output.append(h('p',{text:labels[i]}),t);});
      var choices=h('details',{},[h('summary',{text:'取得候補のIDを確認・選択（'+d.candidates.length+'/'+(d.candidate_total==null?'未確認':d.candidate_total)+'件）'})]);
      // STARTGG_Manage01: selection and filters operate only on the local draft.
      // The existing revision-checked, confirmed save is the sole write path.
      var search=h('input',{type:'search','aria-label':'大会・イベント検索',placeholder:'大会名・イベント名・ID'});
      var policyFilter=h('select',{'aria-label':'掲載設定で絞り込み'},[['all','掲載設定：すべて'],['allowed','許可済み（下書き）'],['excluded','除外済み（下書き）'],['unset','許可・除外未設定']].map(function(o){return h('option',{value:o[0],text:o[1]});}));
      var conditionFilter=h('select',{'aria-label':'掲載条件で絞り込み'},[['all','掲載条件：すべて'],['eligible','掲載条件適合（取得時点）'],['ineligible','開催条件外'],['not_allowed','許可なし・除外対象（取得時点）'],['manual_conflict','既存登録と重複'],['hold','検証保留・未確認']].map(function(o){return h('option',{value:o[0],text:o[1]});}));
      var publicationFilter=h('select',{'aria-label':'現在の自動掲載状態で絞り込み'},[['all','現在の自動掲載：すべて'],['published','自動掲載中'],['missing','自動掲載なし'],['unknown','掲載状態未確認']].map(function(o){return h('option',{value:o[0],text:o[1]});}));
      var count=h('p',{role:'status','aria-live':'polite'}), feedback=h('p',{role:'status','aria-live':'polite'}), list=h('div',{}), items=[], selected=new Set();
      function tokens(k){return fields[k].value.trim().split(/[\s,]+/).filter(Boolean);}
      function policySets(){var p={};keys.forEach(function(k){p[k]=new Set(tokens(k));});return p;}
      function policyState(c,p){if(p.exclude_event_ids.has(c.event_id)||p.exclude_tournament_ids.has(c.tournament_id))return 'excluded';if(p.allow_event_ids.has(c.event_id)||p.allow_tournament_ids.has(c.tournament_id))return 'allowed';return 'unset';}
      function validID(x){return typeof x==='string'&&/^[1-9][0-9]{0,19}$/.test(x);}
      function canEdit(){return !busy&&el.contains(card);}
      function fold(x){return String(x==null?'':x).normalize('NFKC').toLowerCase();}
      function matchesCondition(c,f){if(f==='all')return true;var known=['eligible','ineligible','not_allowed','manual_conflict'];return f==='hold'?!known.includes(c.calendar_eligibility):c.calendar_eligibility===f;}
      function updateSelection(){var n=0;items.forEach(function(x){x.check.checked=selected.has(x.c.event_id);if(!x.row.hidden)n++;});count.textContent='表示 '+n+' / '+items.length+'件 ／ 選択 '+selected.size+'件';selectVisible.disabled=!n||busy;clearSelection.disabled=!selected.size||busy;bulkButtons.forEach(function(b){b.disabled=!selected.size||busy;});}
      function refreshChoices(){var p=policySets(),q=fold(search.value).trim(),pf=policyFilter.value,cf=conditionFilter.value,pub=publicationFilter.value;items.forEach(function(x){var state=policyState(x.c,p);x.state.textContent='掲載設定（下書き）：'+({allowed:'許可済み',excluded:'除外済み',unset:'未設定'}[state]);var show=(!q||x.searchText.includes(q))&&(pf==='all'||pf===state)&&matchesCondition(x.c,cf)&&(pub==='all'||pub==='published'&&x.c.currently_published===true||pub==='missing'&&x.c.currently_published===false||pub==='unknown'&&typeof x.c.currently_published!=='boolean');x.row.hidden=!show;x.row.style.display=show?'':'none';if(!show)selected.delete(x.c.event_id);});updateSelection();}
      function addIDs(k,ids){if(!canEdit())return false;var v=tokens(k);if(v.length>10000||v.some(function(x){return !validID(x);})||ids.some(function(x){return !validID(x);})){feedback.textContent='ID形式または件数が不正です。入力を確認してください。';return false;}var next=Array.from(new Set(v.concat(ids)));if(next.length>10000){feedback.textContent='ID上限10,000件を超えるため変更していません。';return false;}fields[k].value=next.join('\n');feedback.textContent=(next.length-new Set(v).size)+'件のIDを下書きに追加しました。まだ保存されていません。除外は許可より優先します。';refreshChoices();return true;}
      function bulk(k,kind,label){if(!canEdit())return;var chosen=items.filter(function(x){return !x.row.hidden&&selected.has(x.c.event_id);});var ids=Array.from(new Set(chosen.map(function(x){return x.c[kind];})));if(!ids.length)return;if(!window.confirm(label+'：選択イベント '+chosen.length+'件、対象ID '+ids.length+'件を下書きに追加します。'+(kind==='tournament_id'?'大会全体が対象になります。':'')+' 保存は別操作です。除外は許可より優先します。よろしいですか？'))return;if(addIDs(k,ids)){selected.clear();updateSelection();}}
      var selectVisible=btn('表示中を全選択',function(){if(!canEdit())return;items.forEach(function(x){if(!x.row.hidden)selected.add(x.c.event_id);});updateSelection();});
      var clearSelection=btn('選択解除',function(){if(!canEdit())return;selected.clear();updateSelection();});
      var bulkButtons=[['allow_event_ids','event_id','選択イベントを旧許可欄に記録'],['exclude_event_ids','event_id','選択イベントを除外'],['allow_tournament_ids','tournament_id','選択大会を旧許可欄に記録'],['exclude_tournament_ids','tournament_id','選択大会を除外']].map(function(x){return btn(x[2],function(){bulk(x[0],x[1],x[2]);});});
      choices.append(h('p',{text:'検索・絞り込み後、表示中の候補だけを選択できます。表示対象外になった選択は解除します。掲載設定は未保存の入力内容、掲載条件は読み込み時のサーバー判定です。旧許可IDは記録用です。自動掲載に個別許可は不要です。'}),h('div',{class:'pt-cm-bar'},[search,policyFilter,conditionFilter,publicationFilter]),h('div',{class:'pt-cm-bar'},[selectVisible,clearSelection]),count,h('div',{class:'pt-cm-bar'},bulkButtons),feedback,list);
      var seenIds=new Set();
      d.candidates.forEach(function(c){if(!c||!validID(c.event_id)||!validID(c.tournament_id)||seenIds.has(c.event_id))return;seenIds.add(c.event_id);var check=h('input',{type:'checkbox','aria-label':'イベント '+c.event_id+' を選択'}),state=h('span',{}),reason=c.calendar_reason&&Object.prototype.hasOwnProperty.call(calendarReasonLabels,c.calendar_reason)?calendarReasonLabels[c.calendar_reason]:'',description=c.name+' ｜ '+c.status+(c.calendar_eligibility?' ｜ '+(eligibilityLabels[c.calendar_eligibility]||'掲載条件未確認')+(reason?'（'+reason+'）':''):'')+' ｜ '+startggPublicationText(c.currently_published)+' ｜ 結果：'+(c.result_reason===null?'結果取得条件適合（順位検証とは別）':startggResultReason(c.result_reason))+' ｜ 大会 '+c.tournament_id+' / イベント '+c.event_id;var item=h('div',{class:'pt-cm-bar'},[h('label',{},[check,h('bdi',{dir:'auto',style:'font-family:system-ui,sans-serif',text:c.name}),h('span',{text:description.slice(String(c.name).length)})]),state,h('span',{text:scheduleObservationText(c.schedule_observation)})]);var x={c:c,row:item,check:check,state:state,searchText:fold(description)};items.push(x);check.addEventListener('change',function(){if(!canEdit()||item.hidden){check.checked=selected.has(c.event_id);return;}if(check.checked)selected.add(c.event_id);else selected.delete(c.event_id);updateSelection();});[['allow_tournament_ids','大会IDを旧許可欄に記録',c.tournament_id],['allow_event_ids','イベントIDを旧許可欄に記録',c.event_id],['exclude_tournament_ids','大会を除外',c.tournament_id],['exclude_event_ids','イベントを除外',c.event_id]].forEach(function(o){item.append(btn(o[1],function(){addIDs(o[0],[o[2]]);}));});list.append(item);});
      if(items.length!==d.candidates.length)choices.append(h('p',{text:'不正・重複IDの候補を操作対象から除外しました。'}));
      search.addEventListener('input',refreshChoices);policyFilter.addEventListener('change',refreshChoices);conditionFilter.addEventListener('change',refreshChoices);publicationFilter.addEventListener('change',refreshChoices);keys.forEach(function(k){fields[k].addEventListener('input',refreshChoices);});
      output.append(choices);refreshChoices();
      var save=btn('設定を保存',async function(){if(busy||!el.contains(card))return;var p={schema:1,enabled:sw.checked};for(var k of keys){var v=fields[k].value.trim().split(/[\s,]+/).filter(Boolean);if(v.length>10000||v.some(function(x){return !/^[1-9][0-9]{0,19}$/.test(x);})){note.textContent='ID形式または件数が不正です';return;}p[k]=Array.from(new Set(v));}if(!window.confirm('カレンダーの自動掲載設定だけを変更します。よろしいですか？'))return;busy=true;save.disabled=true;note.textContent='保存中';try{await ctx.api('/api/v1/admin/startgg-calendar',{method:'POST',body:{expected_revision:d.revision,policy:p}});if(el.contains(card)){busy=false;await load();}}catch(e){if(el.contains(card))note.textContent='保存結果を確認してください。再送せず「読み直す」を押してください。 '+String(e.message||'');}finally{busy=false;}} ,'primary');
      output.append(h('div',{class:'pt-cm-bar'},[save,btn('読み直す',load)]));note.textContent='取得済みの条件適合大会は自動掲載します。除外設定が優先されます。'+(Array.isArray(d.warnings)&&d.warnings.length?' 注意：'+d.warnings.join(' ／ '):'');
    }catch(e){if(el.contains(card)){note.textContent='読み込み失敗：'+String(e.message||'');output.append(btn('読み直す',load));}}finally{busy=false;}}
    await load();
  }
  function drawT() {
    var el = ui.t.root; el.replaceChildren(); var card = h("section", { class: "card" }); card.appendChild(h("h2", { text: "トーナメント管理" }));
    card.appendChild(h("p", { class: "pt-cm-sub", text: "「大会結果」（確定した戦績）と「イベントカレンダー」（開催予定）は別のデータです。変更は端末の下書きに保存されます。" }));
    var tabs = h("div", { class: "pt-cm-tabs", role: "tablist" });
    [["results", "大会結果管理"], ["calendar", "イベントカレンダー管理"]].forEach(function (t) { tabs.appendChild(h("button", { type: "button", role: "tab", class: "btn", "aria-pressed": String(TF.tab === t[0]), onclick: function () { TF.tab = t[0]; drawT(); }, text: t[1] })); });
    card.appendChild(tabs); card.appendChild(btn("カレンダー自動掲載設定",calendarAutoSettings)); el.appendChild(card);
    if (TF.tab === "results") drawResults(card); else drawCalendar(card);
  }
  // Auto03: explicit review, exact identity only for updates; no publication or server writes.
  function sgUrl(v) {
    try { var u=new URL(v); return u.protocol==='https:' && ['start.gg','www.start.gg'].includes(u.hostname) && !u.port && !u.username && !u.password ? u.pathname.toLowerCase().replace(/\/$/,'') : ''; } catch(_) { return ''; }
  }
  function sgIdentity(x,m,kind) {
    var k=sgUrl(kind==='result'?x.source:x.source_url), id=x.startgg_event_id == null ? '' : String(x.startgg_event_id), key=sgUrl(m.url);
    if (id && id!==m.event_id && k && k===key) return 'conflict';
    if (id===m.event_id && k && k!==key) return 'conflict';
    return id===m.event_id || (key && k===key) ? 'exact' : '';
  }
  function sgMatches(list,m,dd,kind) {
    var names=[m.tournament,m.tournament+' / '+m.event].map(function(x){return x.trim().toLowerCase();});
    return list.map(function(x){
      var variants=kind==='schedule' && x.override ? [x,Object.assign({},x,x.override)] : [x];
      var states=variants.map(function(y){return sgIdentity(y,m,kind);});
      var nameDate=variants.some(function(y){var date=String((kind==='result'?y.date:y.start_date)||'');return names.includes(String(y.name||'').trim().toLowerCase()) && date && (dd.startsWith(date)||date.startsWith(dd));});
      var mode=states.includes('conflict')?'conflict':states.includes('exact')?'exact':x.id==='sgg-'+m.event_id||nameDate?'ambiguous':'';
      return {id:x.id,mode:mode};
    }).filter(function(x){return x.mode;});
  }
  function sgRows(v) {
    if (!v.result_eligible || !Array.isArray(v.rows) || !v.rows.length || v.rows.length!==v.valid || v.valid!==v.meta.num_entrants || v.unverified!==0) throw Error('完全な順位候補ではありません');
    var seen=new Set();return v.rows.map(function(r){
      if (!r || typeof r.entrant_id!=='string' || !/^[1-9][0-9]{0,19}$/.test(r.entrant_id)||seen.has(r.entrant_id)||!Number.isInteger(r.rank)||r.rank<1||typeof r.playerName!=='string'||!r.playerName.trim()) throw Error('順位候補が不正です');
      seen.add(r.entrant_id);return {rank:r.rank,playerName:r.playerName,startgg_entrant_id:r.entrant_id};
    });
  }
  function sgPlan(S,v,dd,kind,targetId,links) {
    var m=v.meta;
    if(!m||typeof m.event_id!=='string'||!/^[1-9][0-9]{0,19}$/.test(m.event_id)||!sgUrl(m.url)||!isDate(dd)) throw Error('候補または開催地の日付が不正です');
    if(kind!=='result'&&kind!=='schedule')throw Error('対象外');
    if(kind==='schedule'&&!v.schedule_eligible)throw Error('開催予定候補ではありません');
    var list=kind==='result'?S.tournaments:S.events, matches=sgMatches(list,m,dd,kind), published=kind==='result'?v.matches:v.schedule_matches;
    if(!Array.isArray(published))throw Error('公開台帳の照合結果なし');
    if(targetId){
      if(matches.length!==1||matches[0].id!==targetId||matches[0].mode!=='exact'||published.some(function(x){return x.id!==targetId||x.kind!=='source_match';}))throw Error('既存大会の同一性が確定できません。手動確認してください');
    }else if(matches.length||published.length)throw Error('既存候補があります。新規登録を停止しました');
    var old=targetId?list.find(function(x){return x.id===targetId;}):null;
    var country=typeof m.country==='string'&&CC_RE.test(m.country)?m.country:null;
    var city=typeof m.city==='string'&&m.city.trim()?m.city:null;
    var out=old?clone(old):{id:'sgg-'+m.event_id,name:m.tournament+' / '+m.event};
    out.startgg_event_id=m.event_id;
    if(kind==='result'){
      var rows=sgRows(v), oldRows=old?old.placements:[], assigned=new Set();
      if(!Array.isArray(oldRows))throw Error('既存順位が不正です');
      oldRows.forEach(function(r,i){
        // Preserve all row metadata except imported name/rank. Never guess a player link.
        var extra=Object.keys(r).filter(function(k){return !['rank','playerName','startgg_entrant_id'].includes(k);});
        if(!extra.length)return;
        var explicit=links&&links[String(i)], eid=r.startgg_entrant_id||explicit;
        if(!eid)throw Error('既存選手紐付け・付帯情報の対応先を明示してください：'+(i+1));
        if(r.startgg_entrant_id&&explicit&&explicit!==r.startgg_entrant_id)throw Error('既存参加者IDは変更できません');
        var row=rows.find(function(x){return x.startgg_entrant_id===eid;});
        if(!row||assigned.has(eid))throw Error('既存選手紐付け・付帯情報を安全に維持できません');
        assigned.add(eid);extra.forEach(function(k){Object.defineProperty(row,k,{value:clone(r[k]),enumerable:true,writable:true,configurable:true});});
      });
      out.placements=rows;out.date=dd;out.source=m.url;
      // Preserve old human labels when unchanged. Changed date requires explicit review; never leave an old label.
      if(old&&old.date!==dd&&old.dateLabel)delete out.dateLabel;
      if(country)out.country=country;if(city)out.place=city;
    }else{
      if(old&&old.end_date&&dd!==old.start_date)throw Error('終了日を持つ予定の日付変更は手動編集してください');
      out.start_date=dd;out.source_url=m.url;if(country)out.country=country;if(city)out.location=city;
      if(!old)Object.assign(out,{game:'TEKKEN 8',mode:'未確認',status:'scheduled',source_kind:'manual',source_name:'START.GG（管理者確認）'});
      // Do not overwrite local overrides, links, hidden flags, status or administrator metadata.
    }
    return out;
  }
  async function autoStartggPanel() {
    var commit=boundCommit(), el=ui.t.root, card=h('section',{class:'card'});
    el.replaceChildren(card);card.append(h('h2',{text:'START.GG 自動取得候補'}),btn('戻る',drawT),h('p',{text:'取得・公開は実行しません。更新は固有IDまたは公式イベントURLが一致する1件だけ。'}));
    var result=h('div',{});card.append(result,ui.t.note);
    try{
      if(typeof ctx.api!=='function')throw Error('自動取得機能は未接続です');
      var data=await ctx.api('/api/v1/admin/startgg-auto/list',{fresh:true});if(!el.contains(card))return;
      result.append(h('p',{text:'取得候補：'+data.items.length+'件'}),h('p',{text:JSON.stringify(data.report||{})}));
      data.items.forEach(function(item){
        var m=item.meta,d=h('details',{}),content=h('div',{}),opened=false;
        d.append(h('summary',{text:m.tournament+' / '+m.event+' ｜ '+item.status+' ｜ '+item.valid+'件 ｜ 結果：'+startggResultReason(item.result_reason)}),content);result.append(d);
        d.addEventListener('toggle',async function(){
          if(!d.open||opened)return;opened=true;
          try{
            var path='/api/v1/admin/startgg-auto/event/'+encodeURIComponent(m.event_id),pagePath=path+'?rank_page=1',v=await ctx.api(pagePath,{fresh:true});if(!el.contains(card))return;
            var revision=0, mm=v.meta, date=h('input',{type:'date','aria-label':'開催地の日付'}), forms=h('div',{});
            content.append(h('p',{text:'公式URL：'+mm.url+' ／ 未確認：'+v.unverified+'件 ／ 公開一致候補：'+JSON.stringify(v.matches)+' ／ 予定一致候補：'+JSON.stringify(v.schedule_matches)}),h('p',{text:'開始UTC：'+(mm.start_at?new Date(mm.start_at*1000).toISOString():'未確認')+'。開催地の日付を確認して入力してください。'}),date,forms);
            var serverPages=Number.isInteger(v.row_count), rowCount=serverPages?v.row_count:v.rows.length;
            if(rowCount){
              var pager=h('details',{},[h('summary',{text:'取得順位（'+rowCount+'件）'})]);
              var list=h('ol',{}), label=h('span',{role:'status'}), page=1, max=Math.ceil(rowCount/64), paging=false;
              function drawRows(doc){
                list.replaceChildren(...doc.rows.map(row=>h('li',{text:row.rank+'位 '+row.playerName+' ['+row.entrant_id+']'})));
                label.textContent=page+' / '+max+'ページ';
              }
              async function go(next){
                if(paging||next<1||next>max)return;
                paging=true;back.disabled=forward.disabled=true;
                try{
                  var doc=serverPages?await ctx.api(path+'?rank_page='+next,{fresh:true}):{rows:v.rows.slice((next-1)*64,next*64)};
                  if(doc.rank_revision!==v.rank_revision)throw Error('順位が更新されました。候補を読み直してください。');
                  page=next;drawRows(doc);
                }catch(e){label.textContent=String(e.message||e);}
                finally{paging=false;back.disabled=page===1;forward.disabled=page>=max;}
              }
              var back=btn('前の順位ページ',()=>go(page-1)),forward=btn('次の順位ページ',()=>go(page+1));
              pager.append(h('div',{class:'pt-cm-bar'},[back,label,forward]),list);
              content.append(pager);drawRows(serverPages?v:{rows:v.rows.slice(0,64)});back.disabled=true;forward.disabled=max<=1;
            }
            function review(kind, detail, detailPath){
              revision++; var current=revision;
              var dd=date.value;if(!isDate(dd)){say('開催地の日付を入力してください','error');return;}
              var list=kind==='result'?ST.tournaments:ST.events, found=sgMatches(list,mm,dd,kind),target=found.length===1&&found[0].mode==='exact'?found[0].id:null, old=target?list.find(function(x){return x.id===target;}):null;
              forms.replaceChildren();var fields={},preview=h('div',{});forms.append(h('p',{text:old?'更新対象：'+old.name+' ['+old.id+']':'新規候補'}));
              if(kind==='result'&&old){(old.placements||[]).forEach(function(r,i){
                if(r.startgg_entrant_id||!Object.keys(r).some(function(k){return !['rank','playerName','startgg_entrant_id'].includes(k);}))return;
                var inp=h('input',{type:'text',inputmode:'numeric','aria-label':'既存行 '+(i+1)+' の対応参加者ID',placeholder:'取得順位の参加者IDを入力'});fields[String(i)]=inp;
                forms.append(h('p',{text:'既存 '+r.rank+'位 '+(r.playerName||r.playerId||'')+'：既存紐付けの対応先を明示してください'}),inp);
              });}
              forms.append(btn('変更内容を確認',function(){
                try{
                  var links={};Object.keys(fields).forEach(function(k){links[k]=fields[k].value.trim();});
                  var plan=sgPlan(ST,detail,dd,kind,target,links), before=old?clone(old):null;
                  preview.replaceChildren(h('p',{text:kind==='result'?'順位 '+(before?before.placements.length:0)+' → '+plan.placements.length+'件。既存選手IDは維持。':'開催予定の変更（管理者修正は維持）'}));
                  var diff=h('details',{},[h('summary',{text:'変更前・変更後の全内容'}),h('pre',{text:JSON.stringify(before,null,2)}),h('pre',{text:JSON.stringify(plan,null,2)})]);preview.append(diff);
                  var busy=false;preview.append(btn('承認して下書きに保存（未公開）',async function(){
                    if(busy)return;busy=true;
                    try{
                      var fresh=await ctx.api(detailPath,{fresh:true});if(!el.contains(card)||current!==revision||JSON.stringify(fresh)!==JSON.stringify(detail)||date.value!==dd||Object.keys(fields).some(function(k){return fields[k].value.trim()!==links[k];}))throw Error('確認内容が変更されました。やり直してください');
                      if(!confirm((target?'既存大会・予定の更新':'新規追加')+'を下書きに保存します。一般公開しません。よろしいですか？'))return;
                      if(await commit(function(S){var next=sgPlan(S,fresh,dd,kind,target,links);if(JSON.stringify(next)!==JSON.stringify(plan))throw Error('確認後の変更を検出しました');var ls=kind==='result'?S.tournaments:S.events;if(target){var i=ls.findIndex(function(x){return x.id===target;});if(i<0||JSON.stringify(ls[i])!==JSON.stringify(before))throw Error('既存データが変更されました');ls[i]=next;}else ls.push(next);},'承認内容をこの端末の下書きに保存しました。未公開です。'))drawT();
                    }catch(e){say(String(e.message||e),'error');}finally{busy=false;}
                  },'primary'));
                }catch(e){preview.replaceChildren(h('p',{text:String(e.message||e)}));}
              }),preview);
            }
            if(v.result_eligible)content.append(btn('順位の追加・訂正を確認',async function(event){
              var button=event.currentTarget;button.disabled=true;
              try{var full=await ctx.api(path,{fresh:true});if(el.contains(card))review('result',full,path);}
              catch(e){say(String(e.message||e),'error');}finally{button.disabled=false;}
            },'primary'));
            if(v.schedule_eligible)content.append(btn('開催予定の追加・訂正を確認',function(){review('schedule',v,pagePath);},'primary'));
            if(!v.result_eligible&&!v.schedule_eligible)content.append(h('p',{text:'取り込み保留（不完全・未確認）'}));
          }catch(e){content.append(h('p',{text:String(e.message||e)}));opened=false;}
        });
      });
    }catch(e){result.append(h('p',{text:String(e.message||e)}));}
  }

/* Local quarantine viewer. No fetch, storage, draft mutation, publish or network links. */
function mountHistoryQuarantine(root, h, btn, readDraft, officialUrl) {
  'use strict';
  const MAX=8*1024*1024, SHA='1a6ecdb12c87ffa460355cf35c74b8ed3d77303bc60e54ade5e182f44f6c5de5';
  let data=null, page=0, revision=0;
  const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  function urlId(v){try{let u=new URL(v),p=u.pathname.toLowerCase().replace(/\/$/,'');if(u.protocol!=='https:'||u.port||u.username||u.password)return '';if(['start.gg','www.start.gg'].includes(u.hostname)&&/^\/tournament\/[^/]+\/event\/[^/]+(?:\/(?:standings|overview|brackets))?$/.test(p)){let k=officialUrl?officialUrl(v):p;return k?'start.gg'+k.replace(/\/(standings|overview|brackets)$/,''):'';}if(['challonge.com','www.challonge.com'].includes(u.hostname)&&/^\/[^/]+(?:\/standings)?$/.test(p))return 'challonge.com'+p.replace(/\/standings$/,'');}catch(_){}return '';}
  // Manage03: verified fixed archive snapshot, not current public rendering or permission.
  const publicSnapshotBlob='84f1b0d94f4e73bc5b65bb1a4fb77af9c7b06964';
  const publicSnapshot=[{"key":"prefetch-ect2024","id":"hist-0c280392ecc372db9d25acdd","name":"ECT 2024","date":"2024-10-11","sources":["https://www.esportsearnings.com/games/856-tekken-8/events","https://www.esportsearnings.com/tournaments/70295-east-coast-throwdown-2024-t8"]},{"key":"prefetch-national2024","id":"hist-5200b932852d645b082f84f3","name":"Tekken National Championship 2024","date":"2024-10-13","sources":["https://www.esportsearnings.com/games/856-tekken-8/events"]},{"key":"prefetch-atlanta2024","id":"hist-128b6d7ba013a7004b87ae13","name":"DreamHack Atlanta 2024","date":"2024-10-04","sources":["https://www.esportsearnings.com/games/856-tekken-8/events","https://www.esportsearnings.com/tournaments/70171-dreamhack-atlanta-2024-t8"]},{"key":"prefetch-tgu2024","id":"hist-4a6a2524378f1ae25733ea25","name":"Thaiger Uppercut 2024","date":"2024-10-05","sources":["https://www.esportsearnings.com/games/856-tekken-8/events","https://www.esportsearnings.com/tournaments/70314-thaiger-uppercut-2024-t8"]},{"key":"prefetch-punishment2024","id":"hist-258716eedb29a1a5d38f2fc3","name":"Punishment 3","date":"2024-09-07","sources":["https://www.esportsearnings.com/games/856-tekken-8/events","https://www.esportsearnings.com/tournaments/69981-punishment-3"]},{"key":"prefetch-paxwest2024","id":"hist-785907e5bb5281d731d63397","name":"PAX West 2024","date":"2024-08-31","sources":["https://www.esportsearnings.com/games/856-tekken-8/events"]},{"key":"prefetch-emirates2024","id":"hist-6feae1307224a6e2f7f63f2c","name":"Emirates Showdown 2024","date":"2024-08-31","sources":["https://www.esportsearnings.com/games/856-tekken-8/events","https://www.esportsearnings.com/tournaments/69973-emirates-showdown-2024-t8"]},{"key":"prefetch-cne2024","id":"hist-5d8edb307f6895f88e39c1fb","name":"CNE Master Clash Finals","date":"2024-08-25","sources":["https://www.esportsearnings.com/games/856-tekken-8/events"]},{"key":"prefetch-creamcity2024","id":"hist-fd8fbf0b81cbca6162de5ddf","name":"Cream City Convergence 2024","date":"2024-08-24","sources":["https://www.esportsearnings.com/games/856-tekken-8/events"]},{"key":"prefetch-vsf2024","id":"hist-62427cb54272c4d9f7796abe","name":"VSFighting XII","date":"2024-08-16","sources":["https://www.esportsearnings.com/games/856-tekken-8/events","https://www.esportsearnings.com/tournaments/69711-vsfighting-xii-t8"]},{"key":"prefetch-otb2024","id":"hist-a0e5494ed57f0b24af5da178","name":"Only The Best 2024","date":"2024-06-22","sources":["https://www.esportsearnings.com/games/856-tekken-8/events","https://www.esportsearnings.com/tournaments/68734-only-the-best-2024-t8-twt-challenger"]},{"key":"prefetch-dhsummer2024","id":"hist-1a318551bba78b532efda8d8","name":"DreamHack Summer 2024","date":"2024-06-15","sources":["https://www.esportsearnings.com/games/856-tekken-8/events","https://www.esportsearnings.com/tournaments/68987-dreamhack-summer-2024-t8"]},{"key":"prefetch-super2024","id":"hist-30ba41626804102c95596d29","name":"AfreecaTV Super Tournament 2024","date":"2024-06-08","sources":["https://www.esportsearnings.com/games/856-tekken-8/events"]},{"key":"prefetch-bam2024","id":"hist-9b892a607a13eaeb97ba2cdc","name":"BAM 14","date":"2024-06-01","sources":["https://www.esportsearnings.com/games/856-tekken-8/events","https://www.esportsearnings.com/tournaments/68989-battle-arena-melbourne-14-t8"]},{"key":"prefetch-soopautumn2024","id":"hist-6a1830736914f862ba251b82","name":"SOOP TEKKEN League 2024: Autumn Super Tournament","date":"2024-09-07","sources":["https://www.esportsearnings.com/tournaments/69982-soop-tekken-league-2024-autumn-super-tournament"]},{"key":"prefetch-soopchampions2024","id":"hist-bc4e0de6543de2400c3f85f2","name":"SOOP TEKKEN League 2024: Champions","date":"2025-01-05","sources":["https://www.esportsearnings.com/tournaments/71666-soop-tekken-league-2024-champions"]}];
  function archiveKey(v){try{const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password||u.port)return '';const p=u.pathname.toLowerCase().replace(/\/$/,'');if(['esportsearnings.com','www.esportsearnings.com'].includes(u.hostname)&&/^\/tournaments\/\d+(?:-[^/]+)?$/.test(p))return 'esportsearnings.com/tournaments/'+p.match(/\d+/)[0];return urlId(v);}catch(_){return '';}}
  function historySources(r){return [r.startgg_url,r.source_result_url,r.official_bracket_url,r.source,...(Array.isArray(r.sources)?r.sources.map(x=>x&&x.url):[])].filter(x=>typeof x==='string');}
  function archiveStatus(r){const urls=new Set(historySources(r));const exact=publicSnapshot.find(p=>p.key===r.candidate_key&&p.name===r.name&&p.date===r.start_date&&p.sources.every(u=>urls.has(u)));if(exact)return {code:'included',id:exact.id};const keys=new Set([...urls].map(archiveKey).filter(Boolean));if(publicSnapshot.some(p=>p.key===r.candidate_key||norm(p.name)===norm(r.name)||p.sources.some(u=>{const k=archiveKey(u);return k&&keys.has(k);})))return {code:'review'};return {code:'not_listed'};}
  function archiveLabel(a){return ({included:'公開資料収録済み（固定版）',review:'公開資料と重複確認・HOLD',not_listed:'固定公開資料に未収録・HOLD',ref:'既存保存参照・公開状態未確認'})[a.code]||'未確認';}
  function historySort(rows,mode,ref){const date=x=>String((ref?x.r.date:x.r.start_date)||'');const known=v=>/^\d{4}-\d{2}(?:-\d{2})?$/.test(v);const tie=(a,b)=>String(a.r.name).localeCompare(String(b.r.name),'ja')||String(a.r.candidate_key||a.r.id).localeCompare(String(b.r.candidate_key||b.r.id));return rows.slice().sort((a,b)=>{if(mode==='name')return tie(a,b);if(mode==='ranks')return b.r.placements.length-a.r.placements.length||tie(a,b);const x=date(a),y=date(b);if(known(x)!==known(y))return known(x)?-1:1;return (mode==='oldest'?x.localeCompare(y):y.localeCompare(x))||tie(a,b);});}
  const title=h('h2',{text:'大会履歴（非公開・確認用）'}), note=h('p',{role:'status','aria-live':'polite',text:'専用の review_data.json を選択してください。既存下書き・公開データは変更しません。'});
  const file=h('input',{type:'file',accept:'.json,application/json','aria-label':'履歴データ'}), q=h('input',{type:'search',placeholder:'大会名・選手名・IDを検索','aria-label':'大会名・選手名・ID'}), year=h('select',{'aria-label':'開催年'}), mode=h('select',{'aria-label':'収集状態'}), section=h('select',{'aria-label':'資料区分'});
  function option(v,t){return h('option',{value:v,text:t});}
  year.append(option('','全年度'),option('2024','2024'),option('2025','2025'),option('2026','2026'),option('?','開催年未確認'));
  mode.append(option('','すべて'),option('rank','順位あり'),option('none','順位なし'),option('conflict','重複確認候補'));
  section.append(option('public','公開資料候補（未確認）'),option('ref','既存保存参照（別枠）'));
  const archive=h('select',{'aria-label':'公開資料収録状態'}), order=h('select',{'aria-label':'並べ替え'});
  archive.append(option('','全収録状態'),option('included','公開資料収録済み'),option('not_listed','固定公開資料に未収録'),option('review','重複確認候補'),option('ref','既存保存参照'));
  order.append(option('newest','開催日 新しい順'),option('oldest','開催日 古い順'),option('name','大会名順'),option('ranks','順位行数 多い順'));
  const archiveNote=h('p',{text:'公開資料の照合基準：2026-12-02確認版（16大会・104順位行、'+publicSnapshotBlob.slice(0,8)+'）。固定版への収録状況であり、実配信・表示・公開許可を保証しません。公開資料の更新時は照合台帳の更新が必要です。'});
  const table=h('div',{}), detail=h('div',{'aria-live':'polite'}), nav=h('div',{class:'pt-cm-bar'}), stat=h('span',{});
  const prev=btn('前の50件',()=>{page--;render();}),next=btn('次の50件',()=>{page++;render();});nav.append(prev,stat,next);
  const rightsBox=h('details',{},h('summary',{text:'出典別の公開確認'}));
  const rightsSummary=h('p',{'aria-live':'polite'});
  const rightsTable=h('div',{class:'tw'});
  const rightsExport=btn('出典確認台帳を書き出す',()=>download('history-source-review.json',{
    schema:'pt-history-source-review-v1', publication_allowed:false, sources:rightsRows
  }));
  rightsExport.disabled=true;
  rightsBox.append(h('p',{text:'出典ごとの大会数と順位行数を確認できます。台帳には選手名・順位・下書きを含めません。'}),rightsSummary,rightsExport,rightsTable);
  let rightsRows=[];
  function rightsSources(records) {
    const grouped=new Map();
    for (const {record:r} of records) {
      if (archiveStatus(r).code==='included') continue;
      const urls=new Set();
      function add(raw,rank) {
        try {
          const u=new URL(raw);
          if(u.protocol!=='https:'||u.port||u.username||u.password)return;
          u.hash='';
          if(!grouped.has(u.href))grouped.set(u.href,{url:u.href,host:u.hostname,tournaments:0,rank_rows:0,status:'要権利・重複確認'});
          if(rank)grouped.get(u.href).rank_rows++;
          urls.add(u.href);
        } catch (_) {}
      }
      historySources(r).forEach(url=>add(url,false));
      r.placements.forEach(p=>{if(p.source_url)add(p.source_url,true);});
      urls.forEach(url=>grouped.get(url).tournaments++);
    }
    return [...grouped.values()].sort((a,b)=>b.rank_rows-a.rank_rows||a.url.localeCompare(b.url));
  }
  function drawRights() {
    rightsTable.replaceChildren();
    rightsExport.disabled=!rightsRows.length;
    rightsSummary.textContent=!data?'専用の履歴JSONを読み込むと表示されます。':rightsRows.length+'出典。大会数は出典間で重複し、出典を特定できない順位行は集計しません。';
    if(!rightsRows.length||!rightsBox.open)return;
    const table=h('table',{class:'pt-cm-tbl'});
    table.append(h('thead',{},h('tr',{},['出典URL','関連大会','順位行','公開条件'].map(s=>h('th',{text:s})))));
    table.append(h('tbody',{},rightsRows.map(r=>h('tr',{},[r.url,r.tournaments,r.rank_rows,r.status].map(v=>h('td',{text:String(v)}))))));
    rightsTable.append(table);
  }
  rightsBox.addEventListener('toggle',drawRights);
  root.append(title,note,archiveNote,file,h('div',{class:'pt-cm-bar'},[q,year,mode,section,archive,order]),rightsBox,table,nav,detail);
  drawRights();
  function valid(d){if(!d||d.schema!=='pt-history-quarantine-v1'||d.source_sha256!==SHA||d.publication_allowed!==false||!Array.isArray(d.records)||!Array.isArray(d.existing_reference)||d.records.length!==728||d.existing_reference.length!==7)throw Error('専用履歴形式ではありません');let keys=new Set(),total=0,refTotal=0;for(let x of d.records){let r=x.record;if(!r||typeof r.candidate_key!=='string'||keys.has(r.candidate_key)||typeof r.name!=='string'||r.import_allowed!==false||!Array.isArray(r.placements)||!Array.isArray(x.conflicts))throw Error('大会データが不正です');keys.add(r.candidate_key);for(let p of r.placements){if(!p||!Number.isInteger(p.rank)||p.rank<1||typeof p.player_name!=='string'||(p.rank_end!=null&&(!Number.isInteger(p.rank_end)||p.rank_end<p.rank)))throw Error('順位データが不正です');total++;}}let refKeys=new Set();for(let r of d.existing_reference){if(!r||typeof r.id!=='string'||refKeys.has(r.id)||typeof r.name!=='string'||!Array.isArray(r.placements))throw Error('既存参照が不正です');refKeys.add(r.id);refTotal+=r.placements.length;}if(total!==5082||refTotal!==1371)throw Error('件数が一致しません');}
  file.addEventListener('change',async()=>{let ticket=++revision;let f=file.files[0];data=null;rightsRows=[];drawRights();table.replaceChildren();detail.replaceChildren();stat.textContent='';prev.disabled=next.disabled=true;if(!f)return;try{if(f.size>MAX)throw Error('ファイルが大きすぎます');let d=JSON.parse(await f.text());if(ticket!==revision)return;valid(d);data=d;rightsRows=rightsSources(d.records);drawRights();page=0;note.textContent='728大会・公開順位5,082行／既存参照1,371行。未確認・公開禁止。';render();}catch(e){if(ticket===revision)note.textContent='読み込み停止：'+String(e.message||e);}});
  function liveMatches(r,st){if(!st||!Array.isArray(st.tournaments))return [];let ids=new Set([r.startgg_url,r.source_result_url,r.official_bracket_url].map(urlId).filter(Boolean));return st.tournaments.filter(t=>norm(t.name)===norm(r.name)||(urlId(t.source)&&ids.has(urlId(t.source)))).map(t=>String(t.id));}
  function show(r,ref,conflicts,a){detail.replaceChildren(h('h3',{text:r.name}),h('p',{text:ref?'既存保存参照（現在の下書きとは限りません）':'未確認・正式取込不可｜'+String(r.coverage||'')+'｜'+String(r.start_date||'開催日未確認')}));detail.append(h('p',{text:archiveLabel(a)+(a.id?' ｜ 公開資料ID '+a.id:'')+'。正式取込・公開の許可ではありません。'}));if(conflicts.length)detail.append(h('p',{text:'重複確認候補：'+conflicts.join(' / ')}));let src=ref?[r.source]:(r.sources||[]).map(s=>s.url);for(let u of src.filter(x=>typeof x==='string'))detail.append(h('p',{text:'出典：'+u}));let tbl=h('table',{class:'pt-cm-tbl'});tbl.append(h('thead',{},h('tr',{},['順位','選手名／既存ID','出典（行）'].map(t=>h('th',{text:t})))));let body=h('tbody',{});for(let p of r.placements){let end=p.rank_end,rank=String(p.rank)+(end!=null&&end!==p.rank?'～'+end:''),name=ref?(p.playerName||p.playerId||'名前未確認'):p.player_name;body.append(h('tr',{},[h('td',{text:rank}),h('td',{text:name}),h('td',{text:p.source_url||'大会資料参照'})]));}tbl.append(body);detail.append(h('p',{text:r.placements.length+'順位行（同順位の上限がない場合は推測しません）'}),tbl);}
  function render(){if(!data){prev.disabled=next.disabled=true;return;}let ref=section.value==='ref',term=norm(q.value),y=year.value,st=readDraft?readDraft():null;let rows=(ref?data.existing_reference.map(record=>({record,conflicts:[]})):data.records).map(x=>({r:x.record,a:ref?{code:'ref'}:archiveStatus(x.record),c:ref?[]:[...x.conflicts,...liveMatches(x.record,st).map(v=>'画面内の下書き:'+v)]})).filter(x=>{let r=x.r,dy=String(ref?r.date:r.start_date||r.season||'').slice(0,4);return (!archive.value||archive.value===x.a.code)&&(!term||norm(r.name).includes(term)||[r.candidate_key,r.id,r.startgg_event_id,r.startgg_tournament_id,x.a.id].some(v=>norm(v).includes(term))||r.placements.some(p=>norm(p.player_name||p.playerName||p.playerId).includes(term)))&&(!y||(y==='?'?!/^20\d\d$/.test(dy):dy===y))&&(!mode.value||(mode.value==='rank'?r.placements.length>0:mode.value==='none'?!r.placements.length:(x.c.length>0||x.a.code==='review')));});rows=historySort(rows,order.value,ref);page=Math.max(0,Math.min(page,Math.max(0,Math.ceil(rows.length/50)-1)));table.replaceChildren();detail.replaceChildren();let tbl=h('table',{class:'pt-cm-tbl'}),body=h('tbody',{});tbl.append(h('thead',{},h('tr',{},['大会名','開催日','順位行','状態','公開資料収録'].map(t=>h('th',{text:t})))));for(let x of rows.slice(page*50,page*50+50)){let r=x.r;body.append(h('tr',{},[h('td',{},btn(r.name,()=>show(r,ref,x.c,x.a))),h('td',{text:(ref?r.date:r.start_date)||'未確認'}),h('td',{text:String(r.placements.length)}),h('td',{text:ref?'既存参照':(x.c.length?'重複確認・HOLD':r.placements.length?'順位あり・HOLD':'順位なし・HOLD')}),h('td',{text:archiveLabel(x.a)})]));}tbl.append(body);table.append(tbl);stat.textContent=rows.length+'件中 '+(rows.length?page*50+1:0)+'～'+Math.min(rows.length,(page+1)*50)+'件';prev.disabled=page===0;next.disabled=(page+1)*50>=rows.length;}
  for(let e of [q,year,mode,section,archive,order])e.addEventListener(e===q?'input':'change',()=>{page=0;render();});prev.disabled=next.disabled=true;
}

  function tournamentLinkPanel() {
    const root=ui.t.root, card=h('section',{class:'card'}), path='/api/v1/admin/community/tournament-links';
    const status=h('p',{role:'status','aria-live':'polite',text:'読み込み中'});
    const selection=h('select',{'aria-label':'公開大会'}), rank=h('select',{'aria-label':'公開順位'});
    const player=h('select',{'aria-label':'紐付ける公開選手'}), registered=h('select',{'aria-label':'登録済みSTART.GG選手ID'});
    const account=h('input',{type:'text',inputmode:'numeric',maxlength:20,'aria-label':'START.GG選手ID'});
    const evidence=h('input',{type:'url',maxlength:1500,'aria-label':'本人確認の根拠URL',placeholder:'https://…'});
    const mode=h('select',{'aria-label':'紐付け方式'},[h('option',{value:'rows',text:'公開順位の確認済み別名'}),h('option',{value:'startgg',text:'START.GG選手ID'})]);
    const source=h('p',{});
    const label=(text,input)=>h('label',{},[h('span',{text}),input]);
    const rowControls=h('div',{class:'pt-cm-bar'},[label('公開大会',selection),label('公開順位',rank)]);
    const idControls=h('div',{class:'pt-cm-bar',hidden:true},[label('登録済みID',registered),label('START.GG選手ID',account)]);
    let data=null, rows=[], revision='', busy=false, currentEvent=null;
    function option(value,text){return h('option',{value,text});}
    function setBusy(value){
      busy=value;
      for(const control of [mode,selection,rank,player,registered,account,evidence,save,unlink])control.disabled=value;
    }
    function showRow(){
      const current=rows.find(row=>row.token===rank.value);
      const value=mode.value==='rows'?current?.player:data?.startgg[account.value.trim()]?.player;
      player.value=value||'';
      evidence.value=mode.value==='startgg'?(data?.startgg[account.value.trim()]?.evidence||''):'';
      source.textContent=mode.value==='rows'?(current?.source?'順位の出典 '+current.source:''):'';
      const valid=mode.value==='rows'?current&&!current.registered:/^[1-9][0-9]{0,19}$/.test(account.value.trim());
      save.disabled=unlink.disabled=busy||!data||!valid;
    }
    function showMode(){
      rowControls.hidden=mode.value!=='rows'; idControls.hidden=mode.value!=='startgg'; showRow();
    }
    async function loadRows(){
      if(busy)return;
      currentEvent=selection.value===''?null:data.events[Number(selection.value)];
      rows=[]; rank.replaceChildren(option('','順位を選択'));
      if(!currentEvent){showRow();return;}
      setBusy(true);showRow();
      try{
        const query=new URLSearchParams({kind:currentEvent.kind,event:currentEvent.id});
        const detail=await ctx.api(path+'?'+query,{fresh:true});
        rows=detail.rows;revision=detail.revision;
        rows.forEach(row=>{
          const entry=option(row.token,row.rank+'位　'+row.name+(row.registered?'（既存の選手ID）':row.player?'（紐付け済み）':''));
          entry.disabled=Boolean(row.registered);rank.append(entry);
        });
        status.textContent=rows.length+'順位行を読み込みました。';
      }catch(e){status.textContent='順位を読み込めませんでした。'+(e.message||'');}
      finally{setBusy(false);showRow();}
    }
    async function load(selected=''){
      if(busy)return;
      setBusy(true);showRow();
      try{
        data=await ctx.api(path,{fresh:true});
        revision=data.revision;
        selection.replaceChildren(option('','大会を選択'));
        data.events.forEach((event,i)=>selection.append(option(String(i),event.name+' ｜ '+(event.date||'日付未確認'))));
        selection.value=selected;
        player.replaceChildren(option('','選手を選択'));
        Object.entries(data.players).sort((a,b)=>a[1].localeCompare(b[1],'ja')).forEach(([id,name])=>player.append(option(id,name+' ｜ '+id)));
        registered.replaceChildren(option('','IDを選択'));
        Object.entries(data.startgg).forEach(([id,link])=>registered.append(option(id,id+' ｜ '+link.name)));
        status.textContent=data.events.length+'公開大会を読み込みました。';
      }catch(e){data=null;status.textContent='読み込みに失敗しました。'+(e.message||'');}
      finally{setBusy(false);showMode();}
      if(data&&selected)await loadRows();
    }
    async function update(remove){
      if(busy||!data)return;
      const method=mode.value, row=rows.find(x=>x.token===rank.value);
      if(method==='rows'&&(!row||row.registered||!currentEvent))return;
      if(!remove&&(!player.value||!evidence.value.trim()||!evidence.reportValidity())){
        status.textContent='公開選手と本人確認の根拠URLを入力してください。';return;
      }
      const target=method==='rows'?row.token:account.value.trim();
      if(!target)return;
      const next={revision,mode:method,kind:currentEvent?.kind||'',event:currentEvent?.id||'',
        target,player:remove?'':player.value,evidence:remove?'':evidence.value.trim()};
      setBusy(true);
      try{
        await ctx.api(path,{method:'POST',body:next});
        setBusy(false);await load(selection.value);
        if(method==='rows')rank.value=target;
        showRow();
        status.textContent=remove?'紐付けを解除しました。':'紐付けを保存しました。';
      }catch(e){setBusy(false);showRow();status.textContent='更新結果を確認してください。'+(e.message||'');}
    }
    const save=btn('紐付けを保存',()=>update(false),'primary'), unlink=btn('紐付けを解除',()=>update(true));
    selection.addEventListener('change',loadRows);rank.addEventListener('change',showRow);
    mode.addEventListener('change',showMode);
    registered.addEventListener('change',()=>{account.value=registered.value;showRow();});
    account.addEventListener('input',showRow);
    root.replaceChildren(card);
    card.append(btn('戻る',drawT),h('h2',{text:'大会順位と選手の紐付け'}),status,
      h('p',{text:'本人確認が済んだ公開順位の別名を、大会内の順位行に紐付けます。START.GG選手IDは公開順位に同じ選手IDがある場合に反映されます。'}),
      label('紐付け方式',mode),rowControls,idControls,source,
      h('div',{class:'pt-cm-bar'},[label('紐付ける公開選手',player),label('本人確認の根拠URL',evidence),save,unlink,btn('読み直す',()=>load())]));
    void load();
  }
  function historyPanel() { var el=ui.t.root, card=h('section',{class:'card'}); el.replaceChildren(card); card.append(btn('戻る',drawT)); mountHistoryQuarantine(card,h,btn,function(){return clone(ST);},sgUrl); }
  function historyPublicationPanel() {
    var el=ui.t.root, card=h('section',{class:'card'});
    var status=h('p',{role:'status','aria-live':'polite'}), body=h('div',{});
    var path='/api/v1/admin/history/publication', busy=false, current=null;
    el.replaceChildren(card);
    card.append(btn('戻る',drawT),h('h2',{text:'大会履歴の公開承認'}),status,body);
    var rightsLabels={notice:'権利表示',credit:'クレジット',license:'ライセンス名',license_url:'ライセンスURL',terms_url:'利用条件URL',changes:'加工内容',evidence_url:'再公開許諾の根拠URL'};
    var scopeOn=h('input',{type:'checkbox'}), fields={};
    var scope=h('fieldset',{},[h('legend',{text:'START.GG APIの検証済み順位を期間単位で承認'}),h('label',{},[scopeOn,h('span',{text:'この利用許諾の範囲で自動掲載する'})])]);
    function field(parent,key,label,type,target=fields) {
      var attrs={type:type,required:true};
      if(type==='text')attrs.maxlength=500;
      target[key]=h('input',attrs);
      parent.append(h('label',{},[h('span',{text:label}),target[key]]));
    }
    field(scope,'from','対象の開催日（開始）','date');
    field(scope,'through','対象の開催日（終了）','date');
    field(scope,'expires','掲載停止日（UTC 0時から有効）','date');
    Object.keys(rightsLabels).forEach(function(k){field(scope,k,rightsLabels[k],k.endsWith('_url')?'url':'text');});
    function syncScope(){Object.values(fields).forEach(function(input){input.disabled=!scopeOn.checked;});}
    scopeOn.addEventListener('change',syncScope);
    var rules=Object.create(null), ruleFields={};
    var ruleSelect=h('select',{'aria-label':'登録した公開出典'});
    var source=h('details',{},[h('summary',{text:'出典ごとの自動掲載条件'}),
      h('p',{text:'同じホストと指定したパス配下にだけ条件を適用します。すべての順位・出典が再公開できる大会が対象です。'})]);
    var editor=h('fieldset',{},[h('legend',{text:'出典の利用条件'})]);
    field(editor,'url','対象のHTTPS URL（配下を含む）','url',ruleFields);
    field(editor,'from','対象の開催日（開始）','date',ruleFields);
    field(editor,'through','対象の開催日（終了）','date',ruleFields);
    field(editor,'expires','掲載停止日（UTC）','date',ruleFields);
    Object.keys(rightsLabels).forEach(function(k){field(editor,k,rightsLabels[k],k.endsWith('_url')?'url':'text',ruleFields);});
    function showRules(key='') {
      ruleSelect.replaceChildren(h('option',{value:'',text:'新しい出典'}));
      Object.keys(rules).sort().forEach(function(url){ruleSelect.append(h('option',{value:url,text:url}));});
      ruleSelect.value=key;
      var rule=rules[key];
      ruleFields.url.value=key;
      ['from','through','expires'].forEach(function(k){ruleFields[k].value=rule?rule[k]:'';});
      Object.keys(rightsLabels).forEach(function(k){ruleFields[k].value=rule?rule.rights[k]:'';});
    }
    ruleSelect.addEventListener('change',function(){showRules(ruleSelect.value);});
    var ruleNote=h('p',{role:'status'});
    source.append(ruleSelect,editor,h('div',{class:'pt-cm-bar'},[
      btn('出典の条件を一覧に反映',function(){
        if(busy||!current||!Object.values(ruleFields).every(function(i){return i.reportValidity();}))return;
        var url=ruleFields.url.value.trim(), rights={};
        Object.keys(rightsLabels).forEach(function(k){rights[k]=ruleFields[k].value.trim();});
        if(ruleSelect.value&&ruleSelect.value!==url)delete rules[ruleSelect.value];
        rules[url]={from:ruleFields.from.value,through:ruleFields.through.value,expires:ruleFields.expires.value,rights:rights};
        showRules(url);ruleNote.textContent='一覧を更新しました。「公開承認を保存」で本番に反映します。';
      }),
      btn('選択した出典を一覧から外す',function(){
        if(busy||!current||!ruleSelect.value)return;
        delete rules[ruleSelect.value];showRules();ruleNote.textContent='一覧から外しました。「公開承認を保存」で本番に反映します。';
      })]),ruleNote);
    var explicit=h('textarea',{'aria-label':'個別の大会・出典承認JSON',rows:10,spellcheck:'false'});
    var advanced=h('details',{},[h('summary',{text:'個別の大会・出典承認（JSON）'}),h('p',{text:'records に大会のSHA256・固有URL・同一性の根拠、sources に原資料URLと利用条件を記録できます。excluded の大会キーは公開対象から除外します。'}),explicit]);
    var file=h('input',{type:'file',accept:'.json,application/json','aria-label':'照合用 review_data.json'});
    var progressLine=h('p',{}), catalogLine=h('p',{}), links=h('details',{}), summary=h('summary',{text:'照合済みの候補'}), list=h('ul',{});
    links.append(summary,list);
    async function load() {
      if(busy)return;
      busy=true; status.textContent='読み込み中';
      try{
        current=await ctx.api(path,{fresh:true});
        var s=current.policy.startgg_scope;
        scopeOn.checked=Boolean(s);
        ['from','through','expires'].forEach(function(k){fields[k].value=s?s[k]:'';});
        Object.keys(rightsLabels).forEach(function(k){fields[k].value=s?s.rights[k]:'';});
        rules=Object.assign(Object.create(null),current.policy.source_rules||{});
        showRules();ruleNote.textContent='';
        explicit.value=JSON.stringify({records:current.policy.records,sources:current.policy.sources,excluded:current.policy.excluded||[]},null,2);
        catalogLine.textContent='非公開台帳 '+current.catalog+'件（公開済み以外 '+current.pending_catalog+'件） ／ 検証済み取得 '+current.archive+'件 ／ 大会ID・URLと開催日の照合済み '+current.matched.length+'件';
        var p=current.progress;
        progressLine.textContent=p?'収集待ち・途中 '+p.waiting+'件 ／ 検証済み '+p.verified+'件（非公開 '+p.verified_private+'件） ／ 検証保留 '+p.validation_hold+'件 ／ 追加公開 '+p.published+'大会・'+p.published_rows+'順位行':'';
        list.replaceChildren();
        current.matched.forEach(function(m){list.append(h('li',{text:m.key+' ｜ '+m.url}));});
        syncScope(); save.disabled=false; status.textContent='承認内容を読み込みました。';
      }catch(e){current=null;save.disabled=true;status.textContent='読み込み失敗：'+String(e.message||'');}
      finally{busy=false;}
    }
    var save=btn('公開承認を保存',async function(){
      if(busy||!current)return;
      try{
        var policy=JSON.parse(explicit.value);
        policy.schema=current.policy.schema;
        policy.source_rules=rules;
        if(scopeOn.checked){
          if(!Object.values(fields).every(function(input){return input.reportValidity();}))return;
          var rights={};
          Object.keys(rightsLabels).forEach(function(k){rights[k]=fields[k].value.trim();});
          policy.startgg_scope={from:fields.from.value,through:fields.through.value,expires:fields.expires.value,rights:rights};
        }else delete policy.startgg_scope;
        busy=true;
        var r=await ctx.api(path,{method:'POST',body:{expected_revision:current.revision,policy:policy}});
        busy=false; await load();
        if(current)status.textContent=r.published===null?'承認を保存しました。公開一覧の更新は保留中です。':'承認を保存しました。公開追加分 '+r.published+'大会。';
      }catch(e){status.textContent='保存結果を確認してください。'+String(e.message||'');}
      finally{busy=false;}
    },'primary');
    save.disabled=true;
    var upload=btn('照合用の原本を非公開で保存',async function(){
      if(busy||!file.files.length)return;
      var f=file.files[0];
      if(f.size>8*1024*1024){status.textContent='履歴JSONが大きすぎます。';return;}
      busy=true;
      try{
        await ctx.api(path+'/catalog',{method:'POST',body:{content:await f.text()}});
        file.value='';busy=false;await load();
      }catch(e){status.textContent='原本を保存できませんでした。'+String(e.message||'');}
      finally{busy=false;}
    });
    body.append(progressLine,h('p',{text:'出典の利用条件が許可する範囲を入力してください。順位と大会照合を通過した範囲だけを公開します。'}),scope,source,advanced,
      h('div',{class:'pt-cm-bar'},[save,btn('読み直す',load)]),catalogLine,links,
      h('div',{class:'pt-cm-bar'},[file,upload]));
    syncScope();void load();
  }
  function drawResults(card) {
    var commit = boundCommit();
    var list = ST.tournaments, bar = h("div", { class: "pt-cm-bar" });
    var years = Array.from(new Set(list.map(function (t) { return String(t.date).slice(0, 4); }))).sort().map(function (y) { return [y, y + "年"]; });
    var cs = Array.from(new Set(list.map(function (t) { return t.country; }).filter(Boolean))).sort().map(function (c) { return [c, cname(c)]; });
    var cats = Array.from(new Set(list.map(function (t) { return t.category; }).filter(Boolean))).sort().map(function (c) { return [c, c]; });
    var q = h("input", { type: "search", placeholder: "大会名で検索", value: TF.q, oninput: function () { TF.q = q.value; rows(); } });
    bar.append(q, sel(years, TF.year, function (e) { TF.year = e.target.value; rows(); }, "開催年"), sel(cs, TF.country, function (e) { TF.country = e.target.value; rows(); }, "国"), sel(cats, TF.cat, function (e) { TF.cat = e.target.value; rows(); }, "大会区分"));
    var bar2 = h("div", { class: "pt-cm-bar" }); bar2.append(btn("大会を登録", function () { editTournament(null); }, "primary"), filePick("JSON読込", "tournaments", drawT), restoreBtn(drawT), exportSet(), btn("START.GG 自動取得候補", autoStartggPanel), btn("大会履歴（非公開）", historyPanel), btn("大会順位と選手の紐付け", tournamentLinkPanel), btn("大会履歴の公開承認", historyPublicationPanel));
    var count = h("p", { class: "pt-cm-count" }), body = h("tbody"), tbl = h("table", { class: "pt-cm-tbl" });
    tbl.appendChild(h("thead", {}, h("tr", {}, ["大会名", "開催", "国", "区分", "上位", ""].map(function (t) { return h("th", { text: t }); })))); tbl.appendChild(body);
    function rows() {
      body.replaceChildren(); var n = 0, qq = TF.q.trim().toLowerCase();
      list.forEach(function (t) {
        if (qq && !(t.name + " " + t.id).toLowerCase().includes(qq)) return; if (TF.year && String(t.date).slice(0, 4) !== TF.year) return; if (TF.country && t.country !== TF.country) return; if (TF.cat && t.category !== TF.cat) return; n++;
        var top = (t.placements || []).slice().sort(function (a, b) { return a.rank - b.rank; }).slice(0, 3).map(function (x) { return x.rank + "位 " + pname(x); }).join(" / ");
        body.appendChild(h("tr", {}, [h("td", {}, [h("strong", { text: t.name }), h("small", { text: " " + t.id })]), h("td", { text: t.dateLabel || t.date }), h("td", { text: cname(t.country) }), h("td", { text: t.category || "—" }), h("td", { text: top || "—" }),
          h("td", { class: "pt-cm-act" }, [btn("編集", function () { editTournament(t.id); }), btn("削除", async function () { if (confirm("大会「" + t.name + "」を削除します。戦績も消えます（直前に戻すで1回分は復元できます）。よろしいですか？")) { if (await commit(function (S) { S.tournaments = S.tournaments.filter(function (x) { return x.id !== t.id; }); }, "削除しました。")) drawT(); } }, "danger")])]));
      });
      count.textContent = n + " 件を表示（登録 " + list.length + " 件）";
    }
    card.append(bar, bar2, count, tbl, ui.t.note); rows();
  }
  function pname(x) { var p = x.playerId && ST.players.filter(function (q) { return q.id === x.playerId; })[0]; return p ? p.name : (x.playerName || "（未登録）"); }
  function editTournament(id) {
    var commit = boundCommit();
    if (id && !ST.tournaments.some(function(x) { return x.id === id; })) { say("対象が削除・変更されています。最新一覧を確認してください。", "error"); return; }
    var isNew = !id, t = isNew ? { id: "", name: "", date: "", country: "", category: "", placements: [], source: "", verification: "unverified" } : clone(ST.tournaments.filter(function (x) { return x.id === id; })[0]);
    var el = ui.t.root; el.replaceChildren(); var card = h("section", { class: "card" }); card.appendChild(h("h2", { text: isNew ? "大会の登録" : "大会の編集：" + t.name }));
    var fId = inp(t.id, { placeholder: "例：example2026（半角の英小文字・数字・-_）" }), fName = inp(t.name), fDate = inp(t.date, { placeholder: "2026-07-18 または 2026-07" }), fLabel = inp(t.dateLabel || "", { placeholder: "表示用（任意）例：2026年7月" });
    var fCountry = sel(allCountries(), t.country, function () {}, "未登録"), fCat = inp(t.category || "", { placeholder: "例：TWT 2026 Master" }), fPlace = inp(t.place || ""), fSrc = inp(t.source || "", { placeholder: "https://…（公式結果）" });
    var fVer = sel(VERIF.map(function (v) { return [v, VLABEL[v]]; }), VERIF.indexOf(t.verification) >= 0 ? t.verification : "unverified", function () {});
    var pl = (t.placements || []).map(function (x) { return { rank: x.rank, playerId: x.playerId || "", playerName: x.playerName || "" }; });
    var opts = ST.players.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (p) { return [p.id, p.name + "（" + p.id + "）"]; });
    var pEd = rowsEditor(pl, function (x) {
      var r = inp(x.rank, { type: "number", min: 1, class: "pt-cm-rank", oninput: function (e) { x.rank = parseInt(e.target.value, 10); } }); r.type = "number";
      var s = sel(opts, x.playerId, function (e) { x.playerId = e.target.value; }, x.playerName ? "（未登録）" + x.playerName : "選手を選ぶ");
      return [r, s];
    }, function () { var m = pl.reduce(function (a, b) { return Math.max(a, b.rank || 0); }, 0); return { rank: m + 1, playerId: "", playerName: "" }; }, "順位を追加");
    var form = h("div", { class: "pt-cm-form" }, [field("大会ID", fId, "選手の戦績・イベントとの紐付けに使います。変更すると、関連づけも一緒に更新します。"), field("大会名", fName), field("開催日", fDate, "YYYY-MM-DD（月だけ分かる場合は YYYY-MM）"), field("表示用の日付", fLabel), field("国", fCountry), field("開催地の表示", fPlace), field("大会区分", fCat), field("公式結果URL", fSrc), field("情報確認状態", fVer),
      h("div", { class: "pt-cm-f" }, [h("span", { text: "順位と選手（同順位は同じ番号）" }), pEd])]);
    var save = btn("保存", async function () {
      var nt = clone(t); nt.id = fId.value.trim(); nt.name = fName.value.trim(); nt.date = fDate.value.trim(); ["dateLabel", "place", "category", "source"].forEach(function (k) { delete nt[k]; });
      if (fLabel.value.trim()) nt.dateLabel = fLabel.value.trim(); if (fPlace.value.trim()) nt.place = fPlace.value.trim(); if (fCat.value.trim()) nt.category = fCat.value.trim(); if (fSrc.value.trim()) nt.source = fSrc.value.trim();
      if (fCountry.value) nt.country = fCountry.value; else delete nt.country; nt.verification = fVer.value; nt.updatedAt = nowIso();
      nt.placements = pl.filter(function (x) { return x.playerId || x.playerName; }).map(function (x) { var o = { rank: x.rank }; if (x.playerId) o.playerId = x.playerId; else o.playerName = x.playerName; return o; }).sort(function (a, b) { return a.rank - b.rank; });
      if (await commit(function (S) {
        if (isNew) { if (S.tournaments.some(function (x) { return x.id === nt.id; })) throw new Error("その大会IDは既に使われています：" + nt.id); S.tournaments.push(nt); return; }
        var i = S.tournaments.findIndex(function (x) { return x.id === t.id; });
        if (i < 0) throw new Error("対象は既に削除されています");
        if (nt.id !== t.id) {            // IDを変えたら、イベントの「関連する大会結果」も一緒に直す
          if (S.tournaments.some(function (x) { return x.id === nt.id; })) throw new Error("その大会IDは既に使われています：" + nt.id);
          S.events.forEach(function (e) { if (e.tournamentId === t.id) e.tournamentId = nt.id; if (e.override && e.override.tournamentId === t.id) e.override.tournamentId = nt.id; });
        }
        S.tournaments[i] = nt;
      }, nt.id !== t.id && !isNew ? "保存しました（IDを変えたので、関連づけも更新しました）。" : "保存しました（この端末の下書き）。")) drawT();
    }, "primary");
    card.append(form, h("div", { class: "pt-cm-bar" }, [save, btn("キャンセル", drawT)]), ui.t.note); el.appendChild(card);
  }

  /* ---------- イベントカレンダー ---------- */
  function isManual(e) { return e.source_kind === "manual"; }
  function drawCalendar(card) {
    var commit = boundCommit();
    var list = ST.events, bar = h("div", { class: "pt-cm-bar" });
    var q = h("input", { type: "search", placeholder: "イベント名で検索", value: TF.eq, oninput: function () { TF.eq = q.value; rows(); } });
    var m = h("input", { type: "month", value: TF.month, onchange: function () { TF.month = m.value; rows(); }, "aria-label": "月" }), d = h("input", { type: "date", value: TF.day, onchange: function () { TF.day = d.value; rows(); }, "aria-label": "日" });
    var modes = Array.from(new Set(list.map(function (e) { return effEvent(e).mode; }).filter(Boolean))).map(function (x) { return [x, x]; });
    bar.append(q, m, d, sel(modes, TF.mode, function (e) { TF.mode = e.target.value; rows(); }, "開催形態"), h("label", { class: "pt-cm-chk" }, [h("input", { type: "checkbox", checked: TF.hidden, onchange: function (e) { TF.hidden = e.target.checked; rows(); } }), " 非表示も表示"]));
    var bar2 = h("div", { class: "pt-cm-bar" }); bar2.append(btn("イベントを追加", function () { editEvent(null); }, "primary"), btn("取得元の管理", srcPanel), filePick("JSON読込", "events", drawT), restoreBtn(drawT), exportSet());
    var count = h("p", { class: "pt-cm-count" }), body = h("tbody"), tbl = h("table", { class: "pt-cm-tbl" });
    tbl.appendChild(h("thead", {}, h("tr", {}, ["イベント", "開催日・開始時刻", "開催地・形態", "取得元", ""].map(function (t) { return h("th", { text: t }); })))); tbl.appendChild(body);
    function rows() {
      body.replaceChildren(); var n = 0, qq = TF.eq.trim().toLowerCase();
      list.slice().sort(function (a, b) { return effEvent(a).start_date < effEvent(b).start_date ? -1 : 1; }).forEach(function (e0) {
        var e = effEvent(e0); if (e0.hidden && !TF.hidden) return; if (qq && !(e.name + " " + e0.id).toLowerCase().includes(qq)) return;
        if (TF.month && String(e.start_date).slice(0, 7) !== TF.month) return; if (TF.day && !(e.start_date <= TF.day && TF.day <= (e.end_date || e.start_date))) return; if (TF.mode && e.mode !== TF.mode) return; n++;
        var edited = e0.override && Object.keys(e0.override).length;
        body.appendChild(h("tr", { class: e0.hidden ? "is-hidden" : "" }, [h("td", {}, [h("strong", { text: e.name }), e0.hidden ? h("small", { text: " （非表示）" }) : null, edited ? h("small", { class: "pt-cm-warn", text: " 管理者が修正済み" }) : null]),
          h("td", { text: e.start_date + (e.end_date && e.end_date !== e.start_date ? " 〜 " + e.end_date : "") + "　" + (e.start_time_jst ? e.start_time_jst + "（JST）" : "開始時刻：未確認") }), h("td", { text: (e.location || "—") + " / " + (e.mode || "—") }),
          h("td", {}, [h("span", { text: isManual(e0) ? "手動追加" : (e0.source_kind === "seed" ? "登録済み" : "自動取得") }), h("small", { text: " " + (e.source_name || "") + (e0.fetched_at ? "（取得 " + e0.fetched_at + "）" : "") })]),
          h("td", { class: "pt-cm-act" }, [btn("編集", function () { editEvent(e0.id); }), btn(e0.hidden ? "再表示" : "非表示", async function () { if (await commit(function (S) { S.events.forEach(function (x) { if (x.id === e0.id) x.hidden = !e0.hidden; }); })) drawT(); }),
            edited ? btn("取得値に戻す", async function () { if (confirm("管理者の修正を取り消して、取得した元の値に戻します。よろしいですか？")) { if (await commit(function (S) { S.events.forEach(function (x) { if (x.id === e0.id) delete x.override; }); }, "取得した値に戻しました。")) drawT(); } }) : null,
            isManual(e0) ? btn("削除", async function () { if (confirm("イベント「" + e.name + "」を削除します。よろしいですか？")) { if (await commit(function (S) { S.events = S.events.filter(function (x) { return x.id !== e0.id; }); }, "削除しました。")) drawT(); } }, "danger") : null])]));
      });
      count.textContent = n + " 件を表示（登録 " + list.length + " 件）";
    }
    card.append(bar, bar2, count, tbl, ui.t.note); rows();
  }
  function editEvent(id) {
    var commit = boundCommit();
    if (id && !ST.events.some(function(x) { return x.id === id; })) { say("対象が削除・変更されています。最新一覧を確認してください。", "error"); return; }
    var isNew = !id, e0 = isNew ? { id: "", source_kind: "manual", status: "scheduled", game: "TEKKEN 8", mode: "オフライン" } : clone(ST.events.filter(function (x) { return x.id === id; })[0]);
    var manual = isManual(e0), e = isNew ? e0 : effEvent(e0), el = ui.t.root; el.replaceChildren(); var card = h("section", { class: "card" });
    card.appendChild(h("h2", { text: isNew ? "イベントの追加" : "イベントの編集：" + e.name }));
    if (!manual) card.appendChild(h("p", { class: "pt-cm-sub", text: "自動取得・登録済みのイベントです。修正は「管理者の修正」として別に保存され、取得した元の値は残ります。次回の自動取得でも、管理者の修正は上書きされません。" }));
    var f = {}; f.id = inp(e0.id, { placeholder: "例：manual-example-2026（半角の英小文字・数字・-_）" }); f.name = inp(e.name || ""); f.start_date = inp(e.start_date || "", { type: "date" }); f.end_date = inp(e.end_date || "", { type: "date" });
    f.start_time_jst = inp(e.start_time_jst || "", { type: "time" }); f.location = inp(e.location || "", { placeholder: "例：東京・日本" }); f.country = sel(allCountries(), e.country, function () {}, "未登録");
    f.mode = sel([["オフライン", "オフライン"], ["オンライン", "オンライン"], ["ハイブリッド", "ハイブリッド"], ["未確認", "未確認"]], e.mode || "未確認", function () {}); f.category = inp(e.category || ""); f.source_url = inp(e.source_url || "", { placeholder: "https://…（公式ページ）" }); f.source_name = inp(e.source_name || "", { placeholder: "取得元の名前" }); f.description = h("textarea", { rows: 2 }); f.description.value = e.description || "";
    var tOpts = ST.tournaments.map(function (t) { return [t.id, t.name]; }); f.tournamentId = sel(tOpts, e0.tournamentId || "", function () {}, "（関連づけなし）");
    var form = h("div", { class: "pt-cm-form" }, [field("イベントID", f.id, manual || isNew ? "変更できます。" : "変更できます。ただし自動取得のイベントは、次回の自動取得で別のイベントとして追加されることがあります。"), field("イベント名", f.name), field("開始日", f.start_date, "開催地の日付です。日本時間の日付と違うことがあります。"), field("終了日", f.end_date), field("開始時刻（日本時間）", f.start_time_jst, "未確認なら空欄のままにします（推測で入れません）。"),
      field("開催地", f.location), field("国", f.country), field("開催形態", f.mode), field("大会区分", f.category), field("公式ページURL", f.source_url), field("取得元の名前", f.source_name), field("メモ", f.description), field("関連する大会結果", f.tournamentId, "大会が終わったあとで、結果と関連づけます（結果は自動では作りません）。")]);
    var save = btn("保存", async function () {
      function vals() { var o = {}; ["name", "start_date", "end_date", "start_time_jst", "location", "country", "mode", "category", "source_url", "source_name", "description"].forEach(function (k) { var v = String(f[k].value || "").trim(); o[k] = v || null; }); return o; }
      var v = vals();
      if (await commit(function (S) {
        if (isNew) { var nid = f.id.value.trim(); if (S.events.some(function (x) { return x.id === nid; })) throw new Error("そのイベントIDは既に使われています：" + nid); var ne = Object.assign({ id: nid, source_kind: "manual", status: "scheduled", game: "TEKKEN 8", updatedAt: nowIso() }, v); if (!ne.source_name) ne.source_name = "管理者の手動追加"; if (f.tournamentId.value) ne.tournamentId = f.tournamentId.value; Object.keys(ne).forEach(function (k) { if (ne[k] == null) delete ne[k]; }); S.events.push(ne); return; }
        var t = S.events.filter(function (x) { return x.id === e0.id; })[0];
        if (!t) throw new Error("イベントは既に削除されています");
        var nid2 = f.id.value.trim(); if (nid2 !== e0.id) { if (S.events.some(function (x) { return x.id === nid2; })) throw new Error("そのイベントIDは既に使われています：" + nid2); t.id = nid2; }
        if (manual) { Object.keys(v).forEach(function (k) { if (v[k] == null) delete t[k]; else t[k] = v[k]; }); t.updatedAt = nowIso(); }
        else { var ov = {}; Object.keys(v).forEach(function (k) { if ((v[k] == null ? null : v[k]) !== (t[k] == null ? null : t[k])) ov[k] = v[k]; }); if (Object.keys(ov).length) { t.override = ov; t.override_updatedAt = nowIso(); } else delete t.override; }
        if (f.tournamentId.value) t.tournamentId = f.tournamentId.value; else delete t.tournamentId;
      }, "保存しました（この端末の下書き）。")) drawT();
    }, "primary");
    card.append(form, h("div", { class: "pt-cm-bar" }, [save, btn("キャンセル", drawT)]), ui.t.note); el.appendChild(card);
  }
  function srcPanel() {
    var commit = boundCommit();
    var el = ui.t.root; el.replaceChildren(); var card = h("section", { class: "card" }); card.appendChild(h("h2", { text: "自動取得の対象（取得元）" }));
    card.appendChild(h("p", { class: "pt-cm-sub", text: "自動取得の対象にするページの一覧です。公式の情報を優先してください。通信に失敗しても、登録済みのイベントは消しません。取得そのものは、この画面からは実行しません（サーバー連携は別段階）。" }));
    var srcs = clone(ST.calendar.sources || []).map(function (s) { return { name: s.name || "", url: s.url || "", enabled: s.enabled !== false, extra: s }; });
    var ed = rowsEditor(srcs, function (s) { return [inp(s.name, { placeholder: "名前", oninput: function (e) { s.name = e.target.value; } }), inp(s.url, { placeholder: "https://…", oninput: function (e) { s.url = e.target.value; } }), h("label", { class: "pt-cm-chk" }, [h("input", { type: "checkbox", checked: s.enabled, onchange: function (e) { s.enabled = e.target.checked; } }), " 取得する"])]; }, function () { return { name: "", url: "", enabled: true, extra: {} }; }, "取得元を追加");
    card.append(ed, h("div", { class: "pt-cm-bar" }, [btn("保存", async function () {
      var out = srcs.filter(function (s) { return s.name || s.url; }).map(function (s) { return Object.assign({}, s.extra, { name: s.name.trim(), url: s.url.trim(), enabled: s.enabled }); });
      if (out.some(function (s) { return !s.name || !safeUrl(s.url); })) { say("取得元は、名前と https のURLが必要です。", "error"); return; }
      if (await commit(function (S) { S.calendar = Object.assign({}, S.calendar, { sources: out }); }, "保存しました。")) drawT();
    }, "primary"), btn("戻る", drawT)]), ui.t.note); el.appendChild(card);
  }

  /* 「公開」画面（admin-community-publish.js）から使う：いまの下書き、下書きの置き換え（検証→保存）、画面の描き直し */
  function getState() { if (!ST) boot(); return clone(ST); }
  function replaceState(next, okMsg) {
    if (!ST) boot();
    return commit(function (S) { Object.keys(S).forEach(function (k) { delete S[k]; }); Object.assign(S, clone(next)); if (!S.schema) S.schema = 1; }, okMsg);
  }
  // Called only by the confirmed publish flow while holding the existing draft lock.
  function adoptPublishedMerge(next) {
    if(!draftBusy||!sameStorage()||validate(next).length)return false;
    var before=savedRaw||JSON.stringify(Object.assign({savedAt:nowIso()},ST)), candidate=clone(next);
    if(persist(candidate))return false;
    ST=candidate;histAdd(before,"公開競合の統合前");markSaved("publish");drawBackupNote();redraw();return true;
  }
  function redraw() { if (ui.p && ui.p.root && ui.p.root.isConnected) drawPlayers(); if (ui.t && ui.t.root && ui.t.root.isConnected) drawT(); }
  window.PTAdminCommunity = Object.freeze({
    mountPlayers: mountPlayers, mountTournaments: mountTournaments, onCharacters: function () {},
    getState: getState, sameStorage: sameStorage, withDraftLock: withDraftLock, replaceState: replaceState, adoptPublishedMerge: adoptPublishedMerge, redraw: redraw, markSaved: function () { markSaved("publish"); drawBackupNote(); }, validate: function (S) { return validate(S); }, ui: { h: h, btn: btn, sel: sel },
    labels: { cat: PCLABEL, verif: VLABEL },
    _test: { validate: validate, socRows: socRows, socPack: socPack, SOC: SOC, get state() { return clone(ST); }, KEY: KEY, BKEY: BKEY, THUMB_RE: THUMB_RE }
  });
})();
