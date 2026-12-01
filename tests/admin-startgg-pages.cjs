/* STARTGG_Code03: 複数ページの順次取得（模擬通信のみ。合成データ 1,355 人・22 ページ）。START.GG には接続しない */
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const KEY = "PROJECT_T_ADMIN_COMMUNITY_DRAFT_V1";
const URL_ = "https://www.start.gg/tournament/evo-2026/event/tekken-8";
const ID = "sgg-evo-2026-tekken-8";
const TOTAL = 1355, PAGES = 22;
const name = i => i === 1 ? "Alpha" : (i === 70 || i === 700) ? "Twin" : "P" + i;
function pageBody(p, over) {
  const rows = []; for (let i = (p - 1) * 64 + 1; i <= Math.min(p * 64, TOTAL); i++) rows.push({ placement: i, entrant: name(i), entrant_id: 5000 + i });
  return Object.assign({ ok: true, tournament: "Evo 2026", event: "TEKKEN 8", state: "COMPLETED", starts_at: "2026-06-26T00:00:00Z", country: "US", city: "Las Vegas",
    tournament_slug: "evo-2026", event_slug: "tekken-8", url: URL_, fetched_at: "2026-12-01T00:00:00Z", num_entrants: TOTAL,
    page: p, total_pages: PAGES, total_entrants: TOTAL, entrants: rows.map(r => ({ id: r.entrant_id, name: r.entrant })), standings: rows }, over || {});
}
const others = Array.from({ length: 63 }, (_, i) => ({ id: "t" + i, name: "Other " + i, date: "2025-01-01", placements: [{ rank: 1, playerName: "x" + i }] }));
const partial = { id: ID, name: "Evo 2026", date: "2026-06-26", source: URL_, placements: Array.from({ length: 64 }, (_, i) => i ? { rank: i + 1, playerName: "P" + (i + 1) } : { rank: 1, playerId: "alpha" }) };
const seed = { schema: 1, meta: {}, countries: { US: "米国" }, regions: [], calendar: { sources: [] }, events: [], players: [{ id: "alpha", name: "Alpha" }, { id: "twin", name: "Twin" }], tournaments: others.concat([partial]) };

const server = http.createServer(async (req, res) => {
  const p = new URL(req.url, "http://localhost").pathname;
  if (["/admin-startgg.html", "/admin-startgg.js", "/admin-community.js"].includes(p)) {
    res.writeHead(200, { "Content-Type": p.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8" });
    res.end(await fs.readFile(path.join(process.cwd(), p.slice(1))));
  } else if (p === "/community-seed.js") { res.writeHead(200, { "Content-Type": "text/javascript" }); res.end("window.PT_COMMUNITY_SEED=null;"); }
  else { res.writeHead(404); res.end(); }
});

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r)); const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(); const errors = [], calls = [], times = [], dialogs = []; let accept = true, hook = null;
    page.on("pageerror", e => errors.push(e.message)); page.on("dialog", d => { dialogs.push(d.message()); accept ? d.accept() : d.dismiss(); });
    await page.addInitScript(([k, d]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(d)); }, [KEY, seed]);
    await page.route(/\/api\/v1\//, async route => {
      const u = new URL(route.request().url()); calls.push(route.request().method() + " " + u.pathname + u.search);
      if (u.pathname.endsWith("/startgg/status")) return route.fulfill({ contentType: "application/json", body: JSON.stringify({ enabled: true, external_requests: true, token_configured: true }) });
      const n = Number(u.searchParams.get("page") || 1); times.push([n, Date.now()]);
      const r = (hook && hook(n)) || { status: 200, body: pageBody(n) };
      route.fulfill({ status: r.status, contentType: "application/json", body: JSON.stringify(r.body) });
    });
    const info = () => page.textContent("#info");
    const waitInfo = re => page.waitForFunction(s => new RegExp(s).test(document.getElementById("info").textContent), re.source, { timeout: 90000 });
    const idle = () => page.waitForSelector("#stop", { state: "hidden", timeout: 90000 });
    const raw = () => page.evaluate(k => localStorage.getItem(k), KEY);
    await page.goto(base + "/admin-startgg.html"); await page.fill("#u", URL_);
    await page.waitForFunction(() => /有効/.test(document.getElementById("status").textContent));
    const initial = await raw();
    await page.click("#fetch"); await waitInfo(/取得済み 1\/22/); await idle();
    assert.match(await info(), /残り 21.*順位 64件.*部分取得/);
    await page.waitForTimeout(2500); assert.equal(times.length, 1, "自動では次を取得しない");

    // 順次取得 → 中断。取得済みは残る
    await page.click("#all"); await waitInfo(/取得済み 3\/22/); await page.click("#stop"); await idle();
    assert.match(await info(), /中断しました.*取得済み 3\/22/); const n = times.length; await page.waitForTimeout(2500); assert.equal(times.length, n);
    // 部分取得：完全一致の一括入力。部分の結果は、順位が多い既存下書きを置き換えられる件数のときだけ。確認欄が必須
    await page.click("#import"); await page.waitForSelector("#partial");
    assert.match(await page.textContent("#impnote"), /重複の扱い/);
    await page.selectOption("#imp select >> nth=0", "alpha");

    // 利用制限エラー：止まり、取得済みは残る
    hook = p => p === 6 ? { status: 429, body: { detail: "START.GGの利用制限です。少し待ってください" } } : null;
    await page.click("#all"); await waitInfo(/利用制限/); await idle(); assert.match(await info(), /残しています.*取得済み 5\/22/);
    // 最初から取り直すのを失敗しても、取得済みは残る
    hook = p => p === 1 ? { status: 502, body: { detail: "接続できません" } } : null;
    await page.click("#fetch"); await waitInfo(/接続できません/); await idle(); assert.match(await info(), /取得済み 5\/22/);
    // 件数が途中で変わったら足さない
    // 再開して全件
    hook = null; const from = times.length; await page.click("#all"); await waitInfo(/全件取得/); await idle();
    assert.match(await info(), /取得済み 22\/22ページ（残り 0） ／ 順位 1355件 ／ 全件取得/);
    for (let i = from + 1; i < times.length; i++) assert.ok(times[i][1] - times[i - 1][1] >= 1900, "間隔");
    assert.equal(await page.isVisible("#all"), false); assert.equal(await raw(), initial, "取得だけでは下書きは変わらない");

    // 保存：紐づけは残る。同名は一括で入れない。重複の選択・確認欄・確認画面が必須
    await page.click("#import"); await page.waitForSelector("#impgo");
    assert.equal(await page.locator("#imp tbody tr").count(), TOTAL);
    assert.equal(await page.inputValue("#imp select >> nth=0"), "alpha", "取り直し前に選んだ紐づけが残る");
    await page.click("#bulk"); assert.equal(await page.$$eval("#imp select", s => s.filter(x => x.value === "twin").length), 0);
    assert.equal(await page.isDisabled("#impgo"), true);
    await page.check("#dup input[value='replace:" + ID + "']"); assert.equal(await page.isDisabled("#impgo"), true);
    await page.check("#sure"); assert.equal(await page.isDisabled("#impgo"), false);
    accept = false; await page.click("#impgo"); await page.waitForTimeout(300); assert.equal(await raw(), initial, "確認で取り消すと変わらない");
    assert.match(dialogs.at(-1), /全件取得 1355件.*既存の順位 64件/s);
    accept = true; await page.click("#impgo"); await page.waitForFunction(() => /取り込みました/.test(document.getElementById("impnote").textContent));
    let d = JSON.parse(await raw()); const t = d.tournaments.find(x => x.id === ID);
    assert.equal(d.tournaments.length, 64); assert.equal(t.placements.length, TOTAL); assert.equal(t.importCoverage, "full"); assert.equal(t.importPages, "22/22");
    assert.deepEqual(t.placements[0], { rank: 1, playerId: "alpha" });
    assert.deepEqual(d.tournaments.filter(x => x.id !== ID), JSON.parse(initial).tournaments.filter(x => x.id !== ID), "他大会は不変");
    assert.deepEqual(d.players, JSON.parse(initial).players);

    // 部分の結果では、順位が多い既存下書きを置き換えられない
    const saved = await raw(); accept = true;
    await page.click("#fetch"); await waitInfo(/取得済み 1\/22/); await idle();
    await page.click("#import"); await page.waitForSelector("#dup input"); await page.check("#dup input[value='replace:" + ID + "']"); await page.check("#sure");
    assert.equal(await page.isDisabled("#impgo"), true); assert.match(await page.textContent("#impnote"), /置き換えられません/);

    // 件数の変化・同じ参加者に違う結果
    hook = p => p === 2 ? { status: 200, body: pageBody(2, { total_entrants: TOTAL + 1 }) } : null;
    await page.click("#more"); await waitInfo(/変わりました/); await idle(); assert.match(await info(), /取得済み 1\/22/); assert.equal(await page.isVisible("#all"), false);
    hook = p => p === 2 ? { status: 200, body: pageBody(2, { standings: [{ placement: 99, entrant: "Alpha", entrant_id: 5001 }] }) } : null;
    await page.click("#fetch"); await idle(); await page.click("#more"); await waitInfo(/違う結果/); await idle();
    await page.click("#import"); await page.waitForSelector("#sure"); await page.check("#sure"); assert.equal(await page.isDisabled("#impgo"), true);
    assert.match(await page.textContent("#imp"), /取り込めません/);
    assert.equal(await raw(), saved);

    // 純粋な判定
    const r = await page.evaluate(([a, b]) => {
      const T = window.PTStartggImport._test;
      const one = body => { const run = T.newRun(body); T.addPage(run, body); return T.coverage(run); };
      const base = Object.assign({}, a, { total_pages: 1, total_entrants: 64, num_entrants: 64 });
      return [one(base), one(Object.assign({}, base, { standings: base.standings.concat([base.standings[0]]) })),
        one(Object.assign({}, base, { standings: base.standings.map(s => ({ placement: s.placement, entrant: s.entrant })) })),
        one(Object.assign({}, base, { state: "ACTIVE" })), one(Object.assign({}, base, { total_entrants: undefined })), T.addPage(T.newRun(a), b)];
    }, [pageBody(1), pageBody(3)]);
    assert.equal(r[0].full, true); for (const i of [1, 2, 3, 4]) assert.equal(r[i].full, false, String(i)); assert.match(r[5], /順番/);
    assert.equal(calls.filter(c => !c.startsWith("GET /api/v1/admin/startgg/")).length, 0);
    assert.deepEqual(errors, []);
    console.log("admin-startgg-pages: ok");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
