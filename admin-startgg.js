(function () {
  "use strict";
  var API = location.hostname === "www.project-t-god.com" ? "https://api.project-t-god.com" : "";
  function el(id) { return document.getElementById(id); }
  function get(path, signal) {
    return fetch(API + path, { credentials: "include", headers: { Accept: "application/json" }, signal: signal || undefined }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; });
    });
  }
  function say(node, text, bad) { node.textContent = text; node.className = bad ? "err" : ""; }
  function msg(r) { return r.status === 401 ? "ログインしてください。" : r.status === 403 ? "管理者のみ使えます。" : r.status === 404 ? "この機能は現在、無効です。" : "確認できませんでした。"; }
  function mk(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { var v = attrs[k]; if (k === "text") n.textContent = v; else if (k === "class") n.className = v; else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v); else if (v === true) n.setAttribute(k, ""); else if (v != null && v !== false) n.setAttribute(k, v); });
    [].concat(kids == null ? [] : kids).forEach(function (c) { if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }

  /* ---------- START.GG の取得結果 → 大会管理（community）の形（純粋な変換。通信も保存もしない） ---------- */
  var ID_RE = /^[a-z0-9][a-z0-9_-]{0,47}$/, CC_RE = /^[A-Z]{2}$/;
  function makeId(parts) { var s = ("sgg-" + parts.filter(Boolean).join("-")).toLowerCase().replace(/[^a-z0-9_-]+/g, "-").slice(0, 48).replace(/-+$/, ""); return ID_RE.test(s) ? s : ""; }
  function day(iso) { return typeof iso === "string" && /^\d{4}-\d\d-\d\dT/.test(iso) ? iso.slice(0, 10) : ""; }   // START.GG の開始時刻（UTC）の日付
  function cc(v) { return typeof v === "string" && CC_RE.test(v) ? v : ""; }
  function norm(s) { return String(s || "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim(); }
  function bare(s) { var n = norm(s), i = n.lastIndexOf("|"); return i >= 0 ? n.slice(i + 1).trim() : n; }   // 「チーム名 | 選手名」→ 選手名
  /* 選手名の候補（自動では確定しない。管理者が選ぶための一覧） */
  function candidates(name, players) {
    var a = norm(name), b = bare(name), exact = [], part = [];
    (players || []).forEach(function (p) {
      var names = [p.name].concat(Array.isArray(p.aliases) ? p.aliases : []).map(norm).filter(Boolean);
      if (names.some(function (n) { return n === a || n === b; })) exact.push({ id: p.id, name: p.name, exact: true });
      else if (b.length >= 3 && names.some(function (n) { return n.length >= 3 && (n.indexOf(b) >= 0 || b.indexOf(n) >= 0); })) part.push({ id: p.id, name: p.name, exact: false });
    });
    return exact.concat(part).slice(0, 6);
  }
  function exactFor(name, p) { var a = norm(name), b = bare(name); return [p.name].concat(Array.isArray(p.aliases) ? p.aliases : []).map(norm).filter(Boolean).some(function (n) { return n === a || n === b; }); }
  /* 置き換えのとき、既存の下書きに保存済みの選手の紐づけを引き継ぐ（純粋な処理）。
     auto：同じ順位の行のうち、その選手の名前か別名と完全に一致する行がちょうど1つだけ → その行に入れる
     hint：同じ順位の行はあるが確実に決められない → その行に選択肢として出すだけ（自動では入れない）
     miss：引き継げなかった紐づけ（hint のものを含む） */
  function carryLinks(oldPlacements, rows, players) {
    var byId = {}, out = { auto: {}, hint: {}, miss: [], total: 0 };
    (players || []).forEach(function (p) { if (p && p.id) byId[p.id] = p; });
    (oldPlacements || []).forEach(function (x) {
      if (!x || !x.playerId) return;
      out.total++;
      var p = byId[x.playerId], same = [];
      rows.forEach(function (s, i) { if (s.placement === x.rank) same.push(i); });
      var hits = p ? same.filter(function (i) { return exactFor(rows[i].entrant, p); }) : [];
      if (hits.length === 1 && !out.auto[hits[0]]) { out.auto[hits[0]] = p.id; return; }
      if (p) same.forEach(function (i) { (out.hint[i] = out.hint[i] || []).push(p.id); });
      out.miss.push({ rank: x.rank, playerId: x.playerId, name: p ? p.name : x.playerId });
    });
    return out;
  }
  function sameText(a, b) { return !!a && norm(a) === norm(b); }
  /* 同じ大会・イベントがすでに下書きにあるか（ID・START.GGのURL・名前＋日付） */
  function dupTournaments(draft, t) {
    return draft.tournaments.filter(function (x) { return x.id === t.id || (t.source && x.source === t.source) || (sameText(x.name, t.name) && x.date && x.date === t.date); });
  }
  function dupEvents(draft, e) {
    return draft.events.filter(function (x) { var v = Object.assign({}, x, x.override || {}); return x.id === e.id || (e.source_url && v.source_url === e.source_url) || (sameText(v.name, e.name) && v.start_date === e.start_date); });
  }
  /* イベントURLの取得結果 → 大会結果（tournaments の1件）。順位の選手は picks（行番号→選手ID）で管理者が選んだものだけ紐づける */
  function toTournament(b, standings, picks, form) {
    var t = { id: form.id, name: form.name, date: form.date, placements: [], source: b.url, verification: "unverified",
              importedFrom: "START.GG", importedDate: day(b.fetched_at), fetched_at: b.fetched_at, updatedAt: new Date().toISOString() };
    if (cc(b.country)) t.country = b.country;
    if (b.city) t.place = String(b.city).slice(0, 120);
    standings.forEach(function (s, i) {
      if (!(Number.isInteger(s.placement) && s.placement >= 1) || !s.entrant) return;
      var o = { rank: s.placement }; if (picks[i]) o.playerId = picks[i]; else o.playerName = String(s.entrant).slice(0, 120);
      t.placements.push(o);
    });
    t.placements.sort(function (x, y) { return x.rank - y.rank; });
    return t;
  }
  /* 大会URLの取得結果 → カレンダーのイベント（events の1件）。手動追加と同じ扱い（編集・削除できる） */
  function toEvent(b, form) {
    var end = day(b.ends_at), e = { id: form.id, name: form.name, start_date: form.date, source_kind: "manual", status: "scheduled", game: "TEKKEN 8", mode: "未確認",
              source_name: "START.GG", source_url: b.url, fetched_at: b.fetched_at, updatedAt: new Date().toISOString() };
    if (end && end >= form.date) e.end_date = end;
    if (cc(b.country)) e.country = b.country;
    if (b.city) e.location = String(b.city).slice(0, 120);
    return e;
  }
  /* 下書きに入れる。mode：add（新しく追加）／replace（選んだ既存の1件を置き換える。IDは既存のまま） */
  function apply(draft, kind, row, mode, targetId) {
    var list = draft[kind];
    if (mode === "replace") {
      // Release04: 既存Evo 2026の64件は部分・全件のどちらでも上書き不可。
      if (kind === "tournaments" && targetId === "sgg-evo-2026-tekken-8")
        throw new Error("HOLD: 既存Evo 2026の64件は保護対象です");
      var i = list.findIndex(function (x) { return x.id === targetId; });
      if (i < 0) throw new Error("置き換える対象が見つかりません");
      var keep = list[i], next = Object.assign({}, keep, row, { id: keep.id });
      if (kind === "events") delete next.override;
      list[i] = next; return next.id;
    }
    if (mode !== "add") throw new Error("重複の扱いを選んでください");
    if (list.some(function (x) { return x.id === row.id; })) throw new Error("そのIDは既に使われています：" + row.id);
    list.push(row); return row.id;
  }

  /* ---------- 複数ページの積み上げ（純粋な処理。同じ参加者は自動でまとめない） ---------- */
  var MAX_PAGE = 200, DELAY_MS = 2000;
  // Row-index links without a provider entrant ID are valid only for the current retrieval.
  function retainEntrantLinks(previous, sameEvent) {
    var kept = {}; if (!sameEvent) return kept;
    Object.keys(previous).forEach(function (k) { if (k.charAt(0) === "e") kept[k] = previous[k]; });
    return kept;
  }
  function newRun(b) { return { url: b.url, totalPages: b.total_pages, totalEntrants: b.total_entrants, state: b.state, pages: 0, rows: [], seen: {}, entrants: {}, same: 0, conflicts: [], entrantDup: 0, noId: 0, invalid: 0, changed: false }; }
  /* 次の1ページを足す。受け付けないときは理由を返し、取得済みの内容は変えない */
  function addPage(run, b) {
    if (b.url !== run.url) return "取得中に対象が変わりました。最初から取得し直してください。";
    if (b.page !== run.pages + 1) return "取得したページの順序が一致しません。最初のページから取得し直してください。";
    if (b.total_pages !== run.totalPages || b.total_entrants !== run.totalEntrants) { run.changed = true; return "取得中に参加者数またはページ数が変わりました。最初から取得し直してください。"; }
    if (!Array.isArray(b.standings) || !Array.isArray(b.entrants)) return "順位または参加者一覧の応答形式が不正です。取得済みの結果は残しています。";
    if (run.pages > 0 && b.state !== run.state) { run.changed = true; return "取得中に大会の終了状態が変わりました。最初から取得し直してください。"; }
    b.standings.forEach(function (s) {
      if (!s || typeof s !== "object" || !(Number.isInteger(s.placement) && s.placement >= 1) || typeof s.entrant !== "string" || !s.entrant.trim()) { run.invalid++; return; }
      if (s.entrant_id == null) run.noId++;
      else {
        var k = "e" + s.entrant_id, old = run.seen[k];
        if (old) { if (old.placement === s.placement && old.entrant === s.entrant) run.same++; else run.conflicts.push(s.entrant + "（" + old.placement + "位と" + s.placement + "位）"); return; }
        run.seen[k] = s;
      }
      run.rows.push(s);
    });
    b.entrants.forEach(function (e) { if (!e || typeof e !== "object" || e.id == null) { run.invalid++; return; } var k = "e" + e.id; if (run.entrants[k]) run.entrantDup++; run.entrants[k] = 1; });
    run.pages = b.page; run.state = b.state;
    return "";
  }
  /* 全件か部分か。理由が1つでもあれば「部分」 */
  function coverage(run) {
    var why = [];
    if (!(run.totalPages >= 1)) why.push("総ページ数が分かりません");
    else if (run.pages < run.totalPages) why.push("未取得 " + (run.totalPages - run.pages) + " ページ");
    if (run.changed) why.push("取得中に件数または終了状態が変わりました");
    if (!run.state) why.push("大会の終了状態が確認できません");
    else if (run.state !== "COMPLETED") why.push("大会が終了していません");
    if (run.conflicts.length) why.push("同じ参加者に違う結果 " + run.conflicts.length + " 件");
    if (run.same) why.push("同じ順位行の重複 " + run.same + " 件");
    if (run.entrantDup) why.push("参加者の重複 " + run.entrantDup + " 件");
    if (run.noId) why.push("参加者番号がないため、重複を確認できないデータ " + run.noId + " 件");
    if (run.invalid) why.push("順位または参加者名がないデータ " + run.invalid + " 件");
    if (!Number.isInteger(run.totalEntrants)) why.push("参加者総数が分かりません");
    else if (run.rows.length !== run.totalEntrants) why.push("順位 " + run.rows.length + " 件／参加者 " + run.totalEntrants + " 件");
    return { full: why.length === 0, why: why, blocked: run.conflicts.length > 0 };
  }

  /* ---------- 画面 ---------- */
  var L = null, run = null;                     // L：最後に受け付けた取得結果。run：取得済みの順位（ページをまたいでためる）
  var busy = false, stopped = false, ctrl = null, wake = null, links = {};   // links：手で選んだ紐づけ（参加者番号ごと。取り直しても残す）
  get("/api/v1/admin/startgg/status").then(function (r) {
    if (r.status !== 200) { say(el("status"), msg(r), true); return; }
    say(el("status"), "状態: 有効（読み取り専用）／START.GGからの取得: " + (r.body.external_requests ? "有効" : "無効") + "／APIトークン設定: " + (r.body.token_configured ? "あり" : "なし"), false);
  }).catch(function () { say(el("status"), "サーバーに接続できません。", true); });
  el("go").addEventListener("click", function () {
    get("/api/v1/admin/startgg/parse?url=" + encodeURIComponent(el("u").value.trim())).then(function (r) {
      if (r.status === 200) say(el("out"), "大会: " + r.body.tournament_slug + " ／ イベント: " + (r.body.event_slug || "（指定なし）"), false);
      else say(el("out"), r.status === 422 && typeof r.body.detail === "string" ? r.body.detail : msg(r), true);
    }).catch(function () { say(el("out"), "サーバーに接続できません。", true); });
  });
  function li(text) { var n = document.createElement("li"); n.textContent = text; return n; }
  function progress() {
    if (!L || !L.event_slug || !run) return "";
    var c = coverage(run), rest = run.totalPages >= 1 ? Math.max(run.totalPages - run.pages, 0) : "-";
    return " ／ 取得済み " + run.pages + "/" + (run.totalPages || "-") + "ページ（残り " + rest + "） ／ 順位 " + run.rows.length + "件 ／ " + (c.full ? "全件取得" : "部分取得：" + c.why.join("、"));
  }
  function show(note, bad) {
    var list = el("list"); clear(list);
    var b = L;
    if (!b) { say(el("info"), note || "", bad); return buttons(); }
    say(el("info"), (note ? note + " ／ " : "") + "大会: " + (b.tournament || "-") + (b.event ? " ／ イベント: " + b.event : "") + " ／ 開催: " + (b.starts_at || "-") + (b.num_entrants != null ? " ／ 参加者数: " + b.num_entrants : "") + progress(), bad);
    (b.events || []).forEach(function (e) { list.appendChild(li("イベント: " + e.name + "（参加者 " + (e.num_entrants == null ? "-" : e.num_entrants) + "）")); });
    var rows = run ? run.rows : [];
    rows.forEach(function (s) { list.appendChild(li(s.placement + "位 " + s.entrant)); });
    if (!rows.length) (b.entrants || []).forEach(function (e) { list.appendChild(li(e.name)); });
    buttons();
  }
  function hasNext() { return !!(L && L.event_slug && run && !run.changed && run.pages < run.totalPages && run.pages < MAX_PAGE); }
  function buttons() {
    el("fetch").disabled = busy;
    el("more").hidden = !hasNext(); el("more").disabled = busy;
    el("all").hidden = !hasNext(); el("all").disabled = busy;
    el("stop").hidden = !busy;
    el("import").hidden = !L || busy;
  }
  /* 1回の押下で START.GG に送るのは1ページ分だけ。成功したときだけ取得済みの内容を変える。戻り値：続けてよいか */
  function request(page) {
    var url = page > 1 && L ? L.url : el("u").value.trim();
    ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var mine = ctrl, timer = setTimeout(function () { if (mine) mine.abort(); }, 60000);
    return get("/api/v1/admin/startgg/lookup?url=" + encodeURIComponent(url) + (page > 1 ? "&page=" + page : ""), mine && mine.signal).then(function (r) {
      var b = r.body;
      if (stopped) return false;
      if (r.status !== 200) { show((typeof b.detail === "string" ? b.detail : msg(r)) + (L ? "（取得済みの結果は残しています）" : ""), true); return false; }
      var next = page > 1 ? run : (b.event_slug ? newRun(b) : null);
      if (page > 1 && (!run || !L)) return false;
      var err = next ? addPage(next, b) : "";
      if (err) { show(err, true); return false; }
      if (page === 1) links = retainEntrantLinks(links, !!L && L.url === b.url);
      run = next; L = b; clear(el("imp")); show("", false); return true;
    }).catch(function () {
      if (!stopped) show("サーバーから返事がありません。" + (L ? "取得済みの結果は残しています。" : ""), true);
      return false;
    }).then(function (ok) { clearTimeout(timer); return ok; });
  }
  function pause(ms) { return new Promise(function (res) { var t = setTimeout(done, ms); function done() { clearTimeout(t); wake = null; res(); } wake = done; }); }
  async function work(all, page) {
    if (busy) return;
    busy = true; stopped = false; clear(el("imp")); buttons(); say(el("info"), "取得中…" + (page > 1 ? progress() : ""), false);
    var ok = true;
    try {
      if (!all) ok = await request(page);
      else while (ok && !stopped && hasNext()) {
        await pause(DELAY_MS);                  // START.GG の利用制限を守るため、1ページごとに間を空ける
        if (stopped) break;
        ok = await request(run.pages + 1);
        if (ok && hasNext()) say(el("info"), "順次取得中…" + progress(), false);
      }
    } finally {
      busy = false;
      if (stopped) show("中断しました。取得済みの結果は残しています。", false); else buttons();
    }
  }
  el("fetch").addEventListener("click", function () {
    if (run && run.pages > 1 && !confirm("取得済みの " + run.pages + " ページ分は、最初のページの取得に成功すると置き換わります。最初から取得し直しますか？")) return;
    work(false, 1);
  });
  el("more").addEventListener("click", function () { if (hasNext()) work(false, run.pages + 1); });
  el("all").addEventListener("click", function () { if (hasNext() && confirm("残り " + (run.totalPages - run.pages) + " ページを順に取得します（途中で中断できます）。")) work(true, 0); });
  el("stop").addEventListener("click", function () { stopped = true; if (ctrl) ctrl.abort(); if (wake) wake(); });
  el("import").addEventListener("click", function () { openImport(); });

  function field(label, input) { return mk("label", { class: "f" }, [mk("span", { text: label }), input]); }
  function openImport() {
    var box = el("imp"); clear(box);
    var C = window.PTAdminCommunity;
    if (!C || !L || busy) { box.appendChild(mk("p", { class: "err", text: "大会管理の下書きを開けません。" })); return; }
    var draft = C.getState(), isEvent = !!L.event_slug, b = L, rows = run ? run.rows.slice() : [];
    var cov = isEvent && run ? coverage(run) : null;
    var kind = isEvent ? "tournaments" : "events";
    var defName = isEvent ? (/tekken/i.test(b.event || "") ? b.tournament : (b.tournament || "") + " " + (b.event || "")) : b.tournament;
    var fId = mk("input", { type: "text", maxlength: "48", value: makeId(isEvent ? [b.tournament_slug, b.event_slug] : [b.tournament_slug]) });
    var fName = mk("input", { type: "text", maxlength: "120", value: String(defName || "").trim() });
    var fDate = mk("input", { type: "text", maxlength: "10", placeholder: "YYYY-MM-DD", value: day(isEvent ? (b.starts_at || b.tournament_starts_at) : b.starts_at) });
    box.appendChild(mk("h2", { text: isEvent ? "大会結果として下書きに取り込む" : "イベントカレンダーに下書きとして取り込む" }));
    box.appendChild(mk("p", { text: "取り込むのは、この端末の大会管理の下書きだけです。公開はしません。取り込んだあと、管理者ページの「トーナメント管理」で確認し、「公開」から公開してください。開催日はSTART.GGの開始時刻（世界標準時）の日付です。違っていれば直してください。" }));
    box.appendChild(mk("div", { class: "form" }, [field(isEvent ? "大会ID" : "イベントID", fId), field(isEvent ? "大会名" : "イベント名", fName), field(isEvent ? "開催日" : "開始日", fDate),
      mk("p", { class: "sub", text: "開催地: " + (b.city || "—") + " ／ 国: " + (cc(b.country) || "—") + " ／ 取り込み元: " + b.url + "（取得 " + b.fetched_at + "）" })]));
    // 重複の確認（黙って上書きしない。重複があれば、管理者が選ぶまで取り込めない）
    var dupBox = mk("div", { id: "dup" }), choice = { mode: "add", target: "", explicit: false };
    box.appendChild(dupBox);
    function drawDup() {
      clear(dupBox);
      var probe = { id: fId.value.trim(), name: fName.value.trim(), date: fDate.value.trim(), start_date: fDate.value.trim(), source: b.url, source_url: b.url };
      var dups = isEvent ? dupTournaments(draft, probe) : dupEvents(draft, probe);
      if (!dups.length) { choice.mode = "add"; choice.target = ""; choice.explicit = false; return; }
      if (!choice.explicit || (choice.mode === "replace" && !dups.some(function (d) { return d.id === choice.target; }))) { choice.mode = ""; choice.target = ""; choice.explicit = false; }
      dupBox.appendChild(mk("p", { class: "warn", text: "下書きに、同じと思われる" + (isEvent ? "大会" : "イベント") + "があります。どうするか選んでください。" }));
      function opt(val, text) {
        var r = mk("input", { type: "radio", name: "dup", value: val, onchange: function () { var p = val.split(":"); choice.mode = p[0]; choice.target = p.slice(1).join(":"); choice.explicit = true; check(); } });
        if (choice.explicit && val === choice.mode + (choice.target ? ":" + choice.target : "")) r.checked = true;
        return mk("label", { class: "opt" }, [r, " " + text]);
      }
      dups.forEach(function (d) { var v = Object.assign({}, d, d.override || {}); dupBox.appendChild(opt("replace:" + d.id, "既存の「" + v.name + "」（" + d.id + "・" + (v.date || v.start_date || "日付なし") + "）を置き換える" + (isEvent ? "（順位も置き換わります）" : ""))); });
      dupBox.appendChild(opt("add", "別の" + (isEvent ? "大会" : "イベント") + "として追加する（IDは上の欄。既存と同じIDは使えません）"));
    }
    // 順位と選手の紐づけ（自動では確定しない）
    var picks = {}, selects = [], sure = null, cells = [], carryBox = mk("div", { id: "carry" }), carried = { target: "", auto: {}, added: [], miss: [] };
    function linkKey(s, i) { return s.entrant_id != null ? "e" + s.entrant_id : "i" + i + ":" + s.entrant; }
    var nameCount = {}; rows.forEach(function (s) { var n = "n" + norm(s.entrant); nameCount[n] = (nameCount[n] || 0) + 1; });
    if (isEvent) {
      box.appendChild(mk("h3", { text: "順位と選手（" + rows.length + "件・" + (cov.full ? "全件取得" : "部分取得") + "）" }));
      if (!cov.full) box.appendChild(mk("p", { class: "warn", id: "partial", text: "全件ではありません：" + cov.why.join("、") }));
      // 不完全行は勝手に補完しない。取得ページが全ページでも部分結果として扱う。
      if (run.invalid > 0) box.appendChild(mk("p", { class: "warn", id: "unverified-rows", text: "未確認の順位行 " + run.invalid + " 件（順位または名前が未取得）。有効な順位 " + rows.length + " 件のみを部分結果として扱います。欠けた順位・選手名は推測しません。" }));
      if (run.conflicts.length) box.appendChild(mk("p", { class: "err", text: "取り込めません。同じ参加者に違う結果があります：" + run.conflicts.slice(0, 10).join("、") + "。最初から取得し直してください。" }));
      if (!rows.length) box.appendChild(mk("p", { class: "warn", text: "順位がまだありません（大会が終わっていない可能性があります）。順位なしで取り込みます。" }));
      else {
        box.appendChild(mk("p", { class: "sub", text: "選手は自動では決めません。登録済みの選手と同じ人なら、候補から選んでください。選ばない行は「名前だけ（未登録）」で入ります。" }));
        var bulk = mk("button", { type: "button", id: "bulk", text: "完全一致の候補を選択欄に入れる（入れたあと必ず確認してください）" });
        box.appendChild(bulk); box.appendChild(carryBox);
        var tb = mk("tbody");
        rows.forEach(function (s, i) {
          var cands = candidates(s.entrant, draft.players);
          var key = linkKey(s, i), twin = nameCount["n" + norm(s.entrant)] > 1;
          var sel = mk("select", { "aria-label": s.placement + "位 " + s.entrant + " の選手", onchange: function () { picks[i] = sel.value; links[key] = sel.value; check(); } },
            [mk("option", { value: "", text: "名前だけ（未登録）" })].concat(cands.map(function (c) { return mk("option", { value: c.id, text: (c.exact ? "一致：" : "似ている：") + c.name + "（" + c.id + "）" }); })));
          sel.dataset.exact = !twin && cands.filter(function (c) { return c.exact; }).length === 1 ? cands[0].id : "";   // 同じ名前が複数あるときは一括で入れない
          if (links[key] && cands.some(function (c) { return c.id === links[key]; })) { sel.value = links[key]; picks[i] = links[key]; }
          sel.dataset.key = key; selects[i] = sel;
          var none = cands.length ? null : mk("span", { class: "sub", text: "候補なし（名前だけで入ります）" }), cell = mk("td", {}, none || sel);
          cells[i] = { td: cell, none: none };
          tb.appendChild(mk("tr", {}, [mk("td", { text: String(s.placement) }), mk("td", { text: s.entrant + (twin ? "（同じ名前が複数）" : "") }), cell]));
        });
        bulk.addEventListener("click", function () { selects.forEach(function (sel, i) { if (sel && !sel.value && sel.dataset.exact) { sel.value = sel.dataset.exact; picks[i] = sel.value; links[sel.dataset.key] = sel.value; } }); check(); });
        box.appendChild(mk("p", { class: "sub pt-startgg-results-scroll-note", text: "表が画面に収まらない場合は、左右にスクロールして確認できます。" }));
        box.appendChild(mk("div", { class: "pt-startgg-results-scroll", role: "region", "aria-label": "順位と登録済み選手の対応表", tabindex: "0" }, [mk("table", {}, [mk("thead", {}, mk("tr", {}, [mk("th", { scope: "col", text: "順位" }), mk("th", { scope: "col", text: "START.GGの名前" }), mk("th", { scope: "col", text: "登録済みの選手" })])), tb])]));
      }
    }
    var note = mk("p", { id: "impnote", role: "status", "aria-live": "polite" });
    var go = mk("button", { type: "button", id: "impgo", class: "primary", text: "下書きに取り込む（公開はしません）" });
    if (isEvent) {
      sure = mk("input", { type: "checkbox", id: "sure", onchange: function () { check(); } });
      box.appendChild(mk("label", { class: "opt" }, [sure, " " + (cov.full ? "全件取得（" + rows.length + "件）の内容を確認しました" : "部分取得（" + rows.length + "件）であることを確認しました")]));
    }
    box.appendChild(go); box.appendChild(note);
    function form() { return { id: fId.value.trim(), name: fName.value.trim(), date: fDate.value.trim() }; }
    /* 置き換え先を選んだときだけ、保存済みの紐づけを引き継ぐ。置き換え先を変えたら、自動で入れた分と追加した選択肢を元に戻す */
    function carry() {
      var target = isEvent && rows.length && choice.mode === "replace" ? choice.target : "";
      if (target === carried.target) return;
      Object.keys(carried.auto).forEach(function (i) { var sel = selects[i]; if (sel && sel.value === carried.auto[i]) { sel.value = ""; picks[i] = ""; delete links[sel.dataset.key]; } });
      carried.added.forEach(function (o) {
        var sel = o.parentNode; if (!sel) return;
        if (sel.value === o.value) { sel.value = ""; picks[o.dataset.row] = ""; delete links[sel.dataset.key]; }
        sel.removeChild(o);
        var c = cells[o.dataset.row]; if (c && c.none && sel.options.length === 1) c.td.replaceChildren(c.none);
      });
      carried = { target: target, auto: {}, added: [], miss: [] }; clear(carryBox);
      var old = target && draft.tournaments.filter(function (x) { return x.id === target; })[0];
      if (!old) return;
      var res = carryLinks(old.placements, rows, draft.players), name = {};
      draft.players.forEach(function (p) { name[p.id] = p.name; });
      function option(i, pid, label) {
        var sel = selects[i];
        if (!Array.prototype.some.call(sel.options, function (o) { return o.value === pid; })) {
          var o = mk("option", { value: pid, text: label + name[pid] + "（" + pid + "）" }); o.dataset.row = String(i);
          sel.appendChild(o); carried.added.push(o);
          var c = cells[i]; if (c && c.none && !sel.isConnected) c.td.replaceChildren(sel);
        }
      }
      Object.keys(res.hint).forEach(function (i) { res.hint[i].forEach(function (pid) { option(+i, pid, "以前の紐づけ（確認してください）："); }); });
      var kept = 0;
      Object.keys(res.auto).forEach(function (i) {
        var pid = res.auto[i], sel = selects[i];
        if (picks[i] && picks[i] !== pid) { res.miss.push({ rank: rows[i].placement, playerId: pid, name: name[pid] }); return; }   // 管理者が選んだものは変えない
        option(+i, pid, "以前の紐づけ：");
        sel.value = pid; picks[i] = pid; links[sel.dataset.key] = pid; carried.auto[i] = pid; kept++;
      });
      carried.miss = res.miss;
      if (!res.total) return;
      carryBox.appendChild(mk("p", { class: res.miss.length ? "warn" : "sub", text: "既存の下書きの紐づけ " + res.total + " 件のうち、" + kept + " 件を引き継ぎました（同じ順位で、名前か別名が完全に一致する行が1つだけのもの）。" +
        (res.miss.length ? "確実に判断できない " + res.miss.length + " 件は自動で入れていません：" + res.miss.slice(0, 20).map(function (m) { return m.rank + "位 " + m.name; }).join("、") + (res.miss.length > 20 ? " ほか" : "") + "。同じ順位の行がある場合は「以前の紐づけ（確認してください）」として選択肢に出しています。" : "") }));
    }
    function check() {
      carry();
      var errs = [], f = form();
      if (!f.name) errs.push("名前を入れてください");
      if (!/^\d{4}-\d\d-\d\d$/.test(f.date)) errs.push("日付は YYYY-MM-DD で入れてください");
      if (choice.mode === "add" && !ID_RE.test(f.id)) errs.push("IDは半角の英小文字・数字・-_ で48文字までです");
      if (choice.mode === "add" && draft[kind].some(function (x) { return x.id === f.id; })) errs.push("そのIDは既に使われています");
      if (!choice.mode) errs.push("重複の扱いを選んでください");
      var seen = {}, twice = [];
      Object.keys(picks).forEach(function (i) { var v = picks[i]; if (!v) return; if (seen[v]) twice.push(v); seen[v] = 1; });
      if (twice.length) errs.push("同じ選手を2つの行で選んでいます：" + twice.join("、"));
      if (cov && cov.blocked) errs.push("同じ参加者に違う結果があるため取り込めません");
      // Release04: この正式保存済み下書きは管理者の追加承認なしに置き換えない。
      if (isEvent && choice.mode === "replace" && choice.target === "sgg-evo-2026-tekken-8")
        errs.push("既存Evo 2026の64件は保護対象です。『別の大会として追加する』を選んでください");
      if (cov && !cov.full && choice.mode === "replace") {
        var old = draft[kind].filter(function (x) { return x.id === choice.target; })[0];
        if (old && (old.placements || []).length > rows.length) errs.push("部分取得の結果で、順位が多い既存の下書きは置き換えられません");
      }
      if (sure && !sure.checked) errs.push("内容の確認欄にチェックを入れてください");
      go.disabled = errs.length > 0; say(note, errs.join(" ／ "), errs.length > 0);
      return errs;
    }
    [fId, fName, fDate].forEach(function (f) { f.addEventListener("input", function () { drawDup(); check(); }); });
    go.addEventListener("click", async function () {
      if (check().length) return;
      if (!C.sameStorage()) { say(note, "別のタブで下書きが変わりました。このページを開き直してください。", true); return; }
      if (busy || b !== L) { say(note, "取得内容が変わりました。もう一度「大会管理へ取り込む」を押してください。", true); return; }
      var f = form(), row = isEvent ? toTournament(b, rows, picks, f) : toEvent(b, f), next = C.getState();
      if (cov) {
        row.importCoverage = cov.full ? "full" : "partial";
        row.importPages = run.pages + "/" + run.totalPages;
        if (Number.isInteger(run.totalEntrants)) row.importEntrants = run.totalEntrants;
        // 追加の下書きメタデータ。公開確定を意味せず、参加者数と有効順位数を混同しない。
        row.importValidPlacements = rows.length;
        row.importUnverifiedRows = run.invalid;
      }
      if (JSON.stringify(next) !== JSON.stringify(draft)) { say(note, "下書きが変わりました。このページを開き直してください。", true); return; }
      var what = choice.mode === "replace" ? "既存の「" + choice.target + "」を置き換えます" : "新しく追加します";
      if (cov) {
        var prev = choice.mode === "replace" ? next.tournaments.filter(function (x) { return x.id === choice.target; })[0] : null;
        what += "／" + (cov.full ? "全件取得" : "部分取得") + " " + row.placements.length + "件";
        if (prev && carried.miss.length) what += "／以前の紐づけのうち " + carried.miss.length + " 件は引き継がれていません";
        if (prev) what += "／既存の順位 " + (prev.placements || []).length + "件（紐づけ " + (prev.placements || []).filter(function (x) { return x.playerId; }).length + "件）は、今回の内容（紐づけ " + row.placements.filter(function (x) { return x.playerId; }).length + "件）に置き換わります";
      }
      if (!confirm((isEvent ? "大会結果" : "イベント") + "「" + row.name + "」を下書きに取り込みます（" + what + "）。\n公開はしません。よろしいですか？")) return;
      go.disabled = true;
      try {
        var id = apply(next, kind, row, choice.mode, choice.target);
        var ok = await C.replaceState(next, "START.GGから取り込みました：" + row.name);
        if (!ok) { say(note, "下書きに保存できませんでした（内容に問題があるか、別の操作と重なりました）。下書きは変わっていません。", true); go.disabled = false; return; }
        draft = C.getState(); choice.explicit = false; if (sure) sure.checked = false; drawDup(); check();
        say(note, "下書きに取り込みました（" + id + "）。管理者ページの「トーナメント管理」で確認し、「公開」から公開してください。", false);
      } catch (e) { say(note, String(e && e.message || e), true); go.disabled = false; }
    });
    drawDup(); check();
  }
  window.PTStartggImport = Object.freeze({ _test: { carryLinks: carryLinks, newRun: newRun, addPage: addPage, coverage: coverage, makeId: makeId, candidates: candidates, toTournament: toTournament, toEvent: toEvent, apply: apply, dupTournaments: dupTournaments, dupEvents: dupEvents } });
})();
