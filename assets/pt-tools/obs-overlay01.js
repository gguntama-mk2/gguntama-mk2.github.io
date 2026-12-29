/* PROJECT T OBS 戦績表示：URL の設定を読んで表示する（tools-obs01・03・05） */
(function () {
  "use strict";
  const T = window.PTObs, S = T.parse(location.search), root = document.getElementById("ptObs");
  if (!S.start) S.start = Math.floor(Date.now() / 1000); // 「この配信」はこのページを開いた時から
  const has = k => S.items.includes(k);
  document.documentElement.style.setProperty("--fs", S.fs + "px");
  document.documentElement.style.setProperty("--ff", T.fontStack(S));
  document.body.className = ["f-" + S.f, "look-" + S.look.replace(/^n/, ""), S.look[0] === "n" ? "nf" : "", "bg-" + S.bg, S.tr ? "tr" : "", S.col ? "" : "nocol", "al-" + S.al].join(" ").trim();
  // 色の設定：色を決めた項目だけ、標準の色の代わりに使う（body に直接指定するので、ダーク／ライトの標準の色より優先される）
  (function () {
    const bs = document.body && document.body.style; if (!bs) return;
    const cv = (k, v) => { if (v) bs.setProperty(k, "#" + v); };
    cv("--txt", S.tc); cv("--sub", S.sc); cv("--line", S.lc); cv("--stroke", S.oc); cv("--bg", S.bc);
    if (S.col) { cv("--win", S.wc); cv("--lose", S.xc); }
    // 背景の色・透明度：背景があるスタイルのときだけ使う（枠なし・テキストのみ・ガラス風は背景を出さない）
    if (S.bc || S.bo !== "") {
      const c = S.bc || (S.bg === "light" ? "eceef1" : "121214"), a = S.bo !== "" ? S.bo / 100 : (S.tr ? 0.74 : 1);
      const r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
      const st = document.createElement("style");
      st.textContent = `body:not(.nf):not(.f-text):not(.bg-none):not(.look-glass) .p{background:rgba(${r},${g},${b},${a})!important}`;
      document.head.appendChild(st);
    }
  })();
  // カスタム CSS は作成画面のプレビューからだけ受け取る（OBS ではソースの「カスタム CSS」に貼る）
  window.addEventListener("message", e => {
    if (e.source !== window.parent || e.origin !== location.origin || !e.data || e.data.type !== "ptobs-css") return;
    document.getElementById("ptObsUser").textContent = String(e.data.css || "").slice(0, 20000);
  });
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = v => v == null || isNaN(v) ? "—" : Number(v).toLocaleString("ja-JP");
  const pct = v => v == null ? "—" : v.toFixed(1) + "%";
  function eye(id, cls) {
    const u = T.eyeUrl(id), jp = T.charaJp(id);
    return u ? `<span class="eye ${cls || ""}" title="${esc(jp)}"><img src="${esc(u)}" alt="${esc(jp)}"></span>` : `<span class="eye x ${cls || ""}">${esc(jp.slice(0, 3))}</span>`;
  }
  const blk = (k, v, extra) => `<div class="b ${extra || ""}"><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`;
  const wl = st => `<span class="w">${num(st.w)}<span class="u">勝</span></span> <span class="l">${num(st.l)}<span class="u">敗</span></span>`;
  let data = null, lastMarkup = null;
  // Keep rendered nodes (including images) when the visible output is unchanged.
  function paint(markup) {
    if (markup === lastMarkup) return;
    root.innerHTML = markup;
    lastMarkup = markup;
  }
  const P=window.PTPhase1, extended=S.items.some(k=>k.startsWith("x_")), tracker=P?.makeTracker(); let expire=0;

  function blocks(d) {
    const now = Math.floor(Date.now() / 1000), m = d.matches, pl = d.player || {}, tot = d.totals;
    const sea = S.sea === "cur" ? String(tot ? tot.current_season : T.seasonNow()) : S.sea;
    // シーズン・全期間：記録の最初から数えた値。数え終わっていなければ null（「集計中」と出す）
    // 数え終わる前でも、登録された ID は「保存済み分」の値（tot.partial）を出す。表示には「保存済み・集計中」などの注記を付けない（文字が多くなるため）。
    // 集計中の割合は、シーズンごと（tot.season_progress）。全期間は全体の割合（tot.progress）。
    const pg = k => Math.floor(100 * ((k === "all" || !tot.season_progress || tot.season_progress[sea] == null) ? tot.progress : tot.season_progress[sea]));
    const whole = k => {
      if (!tot) return null;
      const p = tot.partial;
      if (k === "all") { if (tot.ready) return T.pairStats(tot.all); return p ? T.pairStats(p.all) : null; }
      if (tot.ready || tot.ready_seasons.includes(sea)) return T.pairStats(tot.seasons[sea] || [0, 0]);
      return p ? T.pairStats(p.seasons[sea] || [0, 0]) : null;
    };
    const myCh = S.ch !== "" ? Number(S.ch) : pl.my;   // 表示中の使用キャラ（手動設定があればそれ、なければ直近の試合のキャラ）
    // キャラ別のシーズン・全期間：サーバーの集計（tot.chara）。数え終わる前は「保存済み分」（tot.partial.chara）。なければ null（集計中）
    const wholeC = k => {
      if (!tot || myCh == null) return null;
      const ch = String(myCh), pick = (src, sea2) => (src && src[sea2] && src[sea2][ch]) || [0, 0];
      const sum = src => { let w = 0, l = 0; for (const x of Object.keys(src || {})) { const p = (src[x] || {})[ch]; if (p) { w += p[0]; l += p[1]; } } return [w, l]; };
      const pc = tot.partial && tot.partial.chara;
      if (k === "all") return tot.ready ? T.pairStats(sum(tot.chara)) : (pc ? T.pairStats(sum(pc)) : null);
      if (tot.ready || tot.ready_seasons.includes(sea)) return T.pairStats(pick(tot.chara, sea));
      return pc ? T.pairStats(pick(pc, sea)) : null;
    };
    const R = {
      today: ["本日", m.filter(x => x.t >= T.dayStart(now, S.day))], stream: ["表示開始後", m.filter(x => x.t >= S.start)],
      last: ["直近" + S.n + "戦", m.slice(0, S.n)], season: ["シーズン" + sea, null], all: ["全期間", null]
    };
    const out = [];
    if (has("name") || has("face")) out.push(["name", `<div class="r">${has("face") ? eye(myCh, "me") : ""}${has("name") ? `<span class="nm">${esc(pl.name || "—")}</span>` : ""}</div>`]);
    // 表示中のキャラの段位：そのキャラの最後のランクマッチ（直近の試合と、サーバーが DB から調べた値のうち、新しい方）。
    // 手動で別のキャラを選んだときは、そのキャラの段位に変わる。見つからないキャラは「—」。
    // 鉄拳力は全キャラ合計の値なので、キャラを変えても変わらない。
    const cr = (() => {
      if (myCh == null) return { rank: pl.rank };
      const a = m.find(x => x.my === myCh), b = d.byc && d.byc[String(myCh)];
      let c = a && (!b || a.t >= b.t) ? a : b;
      if (c) return { rank: c.rank };
      return S.ch === "" || myCh === pl.my ? { rank: pl.rank } : { rank: null };
    })();
    if (has("rank")) { const r = T.rank(cr.rank); out.push(["rank", blk("段位", r ? `<span class="rk"><img src="${esc(r.img)}" alt="">${esc(r.name)}</span>` : "—")]); }
    if (has("power")) out.push(["power", blk("鉄拳力", num(pl.power))]);
    if (has("pdelta")) {
      const td = R.today[1]; let v = null;
      if (td.length && td[0].power != null && td[td.length - 1].power != null) v = td[0].power - td[td.length - 1].power;
      out.push(["pdelta", blk("本日の鉄拳力増減", v == null ? "—" : `<span class="${v >= 0 ? "w" : "l"}">${v >= 0 ? "+" : ""}${num(v)}</span>`)]);
    }
    if (has("wl") || has("rate") || has("games")) for (const k of S.rng) {
      const st = R[k][1] ? T.stats(R[k][1]) : whole(k), parts = [];
      if (!st) { const p = tot ? pg(k) : null; out.push(["r_" + k, blk(R[k][0], `<span class="s">集計中${p != null ? " " + p + "%" : ""}</span>`)]); continue; }
      if (has("wl")) parts.push(wl(st)); if (has("rate")) parts.push(`<span>${pct(st.rate)}</span>`); if (has("games")) parts.push(`<span class="ng">${num(st.n)}戦</span>`);
      if (st.lab) parts.push('<span class="s">' + st.lab + "</span>");
      out.push(["r_" + k, blk(R[k][0], parts.join(" "))]);
    }
    // キャラ別戦績：表示中のキャラだけの勝ち負け。シーズン・全期間の戦績（上）とは別の項目として、単体で出せる
    if (myCh != null) for (const [k] of T.RANGES) {
      if (!has("c_" + k)) continue;
      const nm = T.charaJp(myCh), st = R[k][1] ? T.stats(k === "last" ? m.filter(x => x.my === myCh).slice(0, S.n) : R[k][1].filter(x => x.my === myCh)) : wholeC(k), lab = nm + "　" + R[k][0];
      if (!st) { const p = tot ? pg(k) : null; out.push(["c_" + k, blk(lab, `<span class="s">集計中${p != null ? " " + p + "%" : ""}</span>`)]); continue; }
      const parts = [wl(st), `<span>${pct(st.rate)}</span>`, `<span class="ng">${num(st.n)}戦</span>`];
      if (st.lab) parts.push('<span class="s">' + st.lab + "</span>");
      out.push(["c_" + k, blk(lab, parts.join(" "))]);
    }
    if (has("streak")) { const s = T.streak(m); out.push(["streak", blk("連勝・連敗", s.kind ? `<span class="${s.kind === "win" ? "w" : "l"}">${s.n}${s.kind === "win" ? "連勝中" : "連敗中"}</span>` : "—")]); }
    if (has("best")) out.push(["best", blk("本日の最多連勝", `<span class="w">${T.bestWin(R.today[1])}</span>`)]);
    if (has("matchup") && m[0]) { const o = m[0].opp, st = T.stats(m.filter(x => x.opp === o)); out.push(["matchup", blk("対" + T.charaJp(o), `${pct(st.rate)} <span class="ng">${num(st.n)}戦</span>`)]); }
    if (has("recent")) {
      const r = m.slice(0, S.n).map(x => `<span class="m">${eye(x.my, x.win ? "w" : "l")}${has("opp") ? `<span class="op">${eye(x.opp)}</span>` : ""}<span class="tg ${x.win ? "w" : "l"}">${x.win ? "勝" : "負"}</span></span>`).join("");
      out.push(["recent", `<div class="b recb"><span class="k">直近${S.n}試合（左から新しい順）</span><div class="rec">${r || (d.scanning ? '<span class="s">戦績を取得中（初回は数分かかる場合があります）</span>' : '<span class="s">取得済みのランクマッチ記録がありません</span>')}</div></div>`]);
    }
    if (has("upd")) {
      let t = "サンプル表示";
      if (d.source === "live") { const a = Math.round((Date.now() - (d.last || Date.now())) / 60000); t = (d.scanning ? "読み込み中…" : extended && !d.last ? "最終確認：—" : "最終確認：" + (a > 0 ? a + "分前" : "たった今")) + "（反映まで数分かかる場合があります）"; }
      out.push(["upd", `<span class="note">${esc(t)}</span>`]);
    }
    if(extended&&P){const ev=tracker.update(d,Date.now());out.push(...P.render(d,S,now,ev));if(ev&&!expire){expire=setTimeout(()=>{expire=0;render();},8100);}}
    const ord = T.orderKeys(out.map(x => x[0]), S.ord), pos = new Map(ord.map((k, i) => [k, i]));
    return out.slice().sort((x, y) => pos.get(x[0]) - pos.get(y[0]));   // 並び順の設定（ord）があれば、その順に並べ替える
  }
  function render() {
    if (!data) { paint('<div class="p"><span class="note">読み込み中…</span></div>'); return; }
    const b = blocks(data); let h;
    if (S.f === "tall") h = b.map(x => x[1]).join('<div class="hr"></div>');
    else if (S.f === "bar") h = `<div class="r">${b.map(x => x[1]).join('<span class="sep"></span>')}</div>`;
    else {
      const rows = [[]]; for (const x of b) { rows[rows.length - 1].push(x); if (S.br.includes(x[0])) rows.push([]); }
      const sep = S.f === "text" ? "" : '<span class="sep"></span>';
      h = rows.filter(r => r.length).map(r => `<div class="r">${r.map(x => x[1]).join(sep)}</div>`).join(S.f === "text" ? "" : '<div class="hr"></div>');
    }
    if (data.error) h += `<span class="err">${esc(data.error)}</span>`;
    paint(`<div class="p">${h}</div>`);
  }
  async function boot() {
    if (extended && (!P || typeof T.livePhase1 !== "function")) { root.textContent = "戦績表示を更新してください。"; return; }
    if (S.src === "live" && S.id) {
      const w = extended ? T.livePhase1(S.id) : T.live(S.id);
      const first = w.start(); // 読み込み中も途中の結果を出す
      const pump = () => { data = w.data(); render(); if (data.scanning) setTimeout(pump, 3000); }; pump();
      await first; data = w.data(); render();
      let busy = false;
      setInterval(async () => { if (busy || document.hidden) return; busy = true; await w.tick(); data = w.data(); render(); busy = false; }, 60000);
    } else { data = T.demo(S.id); if(extended)data=P.demo(data,Math.floor(Date.now()/1000)); render(); }
    setInterval(render, 30000);
  }
  // 作成画面のプレビューに入っているときは、表示の大きさが変わるたびに、親の画面へ知らせる（プレビューの枠を、スクロールなしで収まる大きさにするため）
  if (window.parent !== window && typeof ResizeObserver === "function") {
    let last = "";
    new ResizeObserver(() => {
      const w = Math.ceil(root.offsetWidth) + 8, h = Math.ceil(root.offsetHeight) + 8, k = w + "x" + h;
      if (k !== last && w > 8 && h > 8) { last = k; try { window.parent.postMessage({ type: "ptobs-size", w, h }, location.origin); } catch (_) {} }
    }).observe(root);
  }
  boot();
})();
