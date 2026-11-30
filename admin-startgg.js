(function () {
  "use strict";
  var API = location.hostname === "www.project-t-god.com" ? "https://api.project-t-god.com" : "";
  function el(id) { return document.getElementById(id); }
  function get(path) {
    return fetch(API + path, { credentials: "include", headers: { Accept: "application/json" } }).then(function (r) {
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

  /* ---------- 画面 ---------- */
  var L = null, acc = [];        // L：最後の取得結果。acc：取得済みの順位（ページをまたいでためる）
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
  function show(b) {
    var list = el("list"); clear(list);
    say(el("info"), "大会: " + (b.tournament || "-") + (b.event ? " ／ イベント: " + b.event : "") + " ／ 開催: " + (b.starts_at || "-") + (b.num_entrants != null ? " ／ 参加者数: " + b.num_entrants : "") + (b.event_slug && b.total_pages > 1 ? " ／ 取得済み " + b.page + "/" + b.total_pages + "ページ" : ""), false);
    (b.events || []).forEach(function (e) { list.appendChild(li("イベント: " + e.name + "（参加者 " + (e.num_entrants == null ? "-" : e.num_entrants) + "）")); });
    acc.forEach(function (s) { list.appendChild(li(s.placement + "位 " + s.entrant)); });
    if (!acc.length) (b.entrants || []).forEach(function (e) { list.appendChild(li(e.name)); });
    el("more").hidden = !(b.event_slug && b.total_pages && b.page < b.total_pages);
    el("import").hidden = false;
  }
  function lookup(page) {
    var url = page > 1 && L ? L.url : el("u").value.trim();
    if (page === 1) { L = null; acc = []; clear(el("list")); el("more").hidden = true; el("import").hidden = true; clear(el("imp")); }
    say(el("info"), "取得中…", false);
    get("/api/v1/admin/startgg/lookup?url=" + encodeURIComponent(url) + (page > 1 ? "&page=" + page : "")).then(function (r) {
      var b = r.body;
      if (r.status !== 200) { say(el("info"), typeof b.detail === "string" ? b.detail : msg(r), true); return; }
      if (page > 1 && (!L || b.url !== L.url)) { say(el("info"), "取得中に対象が変わりました。最初から取得し直してください。", true); return; }
      acc = acc.concat(b.standings || []); L = b; clear(el("imp")); show(b);
    }).catch(function () { say(el("info"), "サーバーに接続できません。", true); });
  }
  el("fetch").addEventListener("click", function () { lookup(1); });
  el("more").addEventListener("click", function () { if (L) lookup(L.page + 1); });
  el("import").addEventListener("click", function () { openImport(); });

  function field(label, input) { return mk("label", { class: "f" }, [mk("span", { text: label }), input]); }
  function openImport() {
    var box = el("imp"); clear(box);
    var C = window.PTAdminCommunity;
    if (!C || !L) { box.appendChild(mk("p", { class: "err", text: "大会管理の下書きを開けません。" })); return; }
    var draft = C.getState(), isEvent = !!L.event_slug, b = L, rows = acc.slice();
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
    var picks = {}, selects = [];
    if (isEvent) {
      box.appendChild(mk("h3", { text: "順位と選手（" + rows.length + "件" + (b.total_pages > b.page ? "。まだ " + (b.total_pages - b.page) + " ページ分を取得していません" : "") + "）" }));
      if (!rows.length) box.appendChild(mk("p", { class: "warn", text: "順位がまだありません（大会が終わっていない可能性があります）。順位なしで取り込みます。" }));
      else {
        box.appendChild(mk("p", { class: "sub", text: "選手は自動では決めません。登録済みの選手と同じ人なら、候補から選んでください。選ばない行は「名前だけ（未登録）」で入ります。" }));
        var bulk = mk("button", { type: "button", id: "bulk", text: "完全一致の候補を選択欄に入れる（入れたあと必ず確認してください）" });
        box.appendChild(bulk);
        var tb = mk("tbody");
        rows.forEach(function (s, i) {
          var cands = candidates(s.entrant, draft.players);
          var sel = mk("select", { "aria-label": s.placement + "位 " + s.entrant + " の選手", onchange: function () { picks[i] = sel.value; check(); } },
            [mk("option", { value: "", text: "名前だけ（未登録）" })].concat(cands.map(function (c) { return mk("option", { value: c.id, text: (c.exact ? "一致：" : "似ている：") + c.name + "（" + c.id + "）" }); })));
          sel.dataset.exact = cands.filter(function (c) { return c.exact; }).length === 1 ? cands[0].id : "";
          selects[i] = sel;
          tb.appendChild(mk("tr", {}, [mk("td", { text: String(s.placement) }), mk("td", { text: s.entrant }), mk("td", {}, cands.length ? sel : mk("span", { class: "sub", text: "候補なし（名前だけで入ります）" }))]));
        });
        bulk.addEventListener("click", function () { selects.forEach(function (sel, i) { if (sel && !sel.value && sel.dataset.exact) { sel.value = sel.dataset.exact; picks[i] = sel.value; } }); check(); });
        box.appendChild(mk("table", {}, [mk("thead", {}, mk("tr", {}, [mk("th", { text: "順位" }), mk("th", { text: "START.GGの名前" }), mk("th", { text: "登録済みの選手" })])), tb]));
      }
    }
    var note = mk("p", { id: "impnote", role: "status", "aria-live": "polite" });
    var go = mk("button", { type: "button", id: "impgo", class: "primary", text: "下書きに取り込む（公開はしません）" });
    box.appendChild(go); box.appendChild(note);
    function form() { return { id: fId.value.trim(), name: fName.value.trim(), date: fDate.value.trim() }; }
    function check() {
      var errs = [], f = form();
      if (!f.name) errs.push("名前を入れてください");
      if (!/^\d{4}-\d\d-\d\d$/.test(f.date)) errs.push("日付は YYYY-MM-DD で入れてください");
      if (choice.mode === "add" && !ID_RE.test(f.id)) errs.push("IDは半角の英小文字・数字・-_ で48文字までです");
      if (choice.mode === "add" && draft[kind].some(function (x) { return x.id === f.id; })) errs.push("そのIDは既に使われています");
      if (!choice.mode) errs.push("重複の扱いを選んでください");
      var seen = {}, twice = [];
      Object.keys(picks).forEach(function (i) { var v = picks[i]; if (!v) return; if (seen[v]) twice.push(v); seen[v] = 1; });
      if (twice.length) errs.push("同じ選手を2つの行で選んでいます：" + twice.join("、"));
      go.disabled = errs.length > 0; say(note, errs.join(" ／ "), errs.length > 0);
      return errs;
    }
    [fId, fName, fDate].forEach(function (f) { f.addEventListener("input", function () { drawDup(); check(); }); });
    go.addEventListener("click", async function () {
      if (check().length) return;
      if (!C.sameStorage()) { say(note, "別のタブで下書きが変わりました。このページを開き直してください。", true); return; }
      var f = form(), row = isEvent ? toTournament(b, rows, picks, f) : toEvent(b, f), next = C.getState();
      if (JSON.stringify(next) !== JSON.stringify(draft)) { say(note, "下書きが変わりました。このページを開き直してください。", true); return; }
      var what = choice.mode === "replace" ? "既存の「" + choice.target + "」を置き換えます" : "新しく追加します";
      if (!confirm((isEvent ? "大会結果" : "イベント") + "「" + row.name + "」を下書きに取り込みます（" + what + "）。\n公開はしません。よろしいですか？")) return;
      go.disabled = true;
      try {
        var id = apply(next, kind, row, choice.mode, choice.target);
        var ok = await C.replaceState(next, "START.GGから取り込みました：" + row.name);
        if (!ok) { say(note, "下書きに保存できませんでした（内容に問題があるか、別の操作と重なりました）。下書きは変わっていません。", true); go.disabled = false; return; }
        draft = C.getState(); choice.explicit = false; drawDup(); check();
        say(note, "下書きに取り込みました（" + id + "）。管理者ページの「トーナメント管理」で確認し、「公開」から公開してください。", false);
      } catch (e) { say(note, String(e && e.message || e), true); go.disabled = false; }
    });
    drawDup(); check();
  }
  window.PTStartggImport = Object.freeze({ _test: { makeId: makeId, candidates: candidates, toTournament: toTournament, toEvent: toEvent, apply: apply, dupTournaments: dupTournaments, dupEvents: dupEvents } });
})();
