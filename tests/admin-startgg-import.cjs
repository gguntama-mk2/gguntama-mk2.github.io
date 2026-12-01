/* STARTGG_Code01: START.GG 取得結果を大会管理の下書きに取り込む（模擬通信のみ。合成データ）。
   - 取り込みは localStorage の下書きだけを変え、公開の経路（/api/v1/admin/community/*）を呼ばない
   - 選手は自動で確定しない（選んだ行だけ playerId）。重複は選ぶまで取り込めない。同じ選手の2重選択は止める
   - START.GG の経路は、押したときだけ呼ぶ。401/403 では取り込みボタンが出ない */
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const KEY = "PROJECT_T_ADMIN_COMMUNITY_DRAFT_V1";
const EV_URL = "https://www.start.gg/tournament/test-cup-2026/event/tekken-8";
const T_URL = "https://www.start.gg/tournament/test-cup-2026";
const page1 = { ok: true, tournament: "Test Cup 2026", event: "TEKKEN 8", state: "COMPLETED", starts_at: "2026-10-03T01:00:00Z", tournament_starts_at: "2026-10-03T01:00:00Z", tournament_ends_at: "2026-10-04T10:00:00Z",
  city: "Tokyo", country: "JP", tournament_slug: "test-cup-2026", event_slug: "tekken-8", url: EV_URL, fetched_at: "2026-11-30T00:00:00Z",
  num_entrants: 3, page: 1, total_pages: 2, entrants: [], standings: [{ placement: 1, entrant: "TEAM | Alpha" }, { placement: 2, entrant: "Bravo" }] };
const page2 = Object.assign({}, page1, { page: 2, standings: [{ placement: 3, entrant: "Charlie" }] });
const tour = { ok: true, tournament: "Test Cup 2026", starts_at: "2026-10-03T01:00:00Z", ends_at: "2026-10-04T10:00:00Z", city: "Tokyo", country: "JP",
  tournament_slug: "test-cup-2026", event_slug: null, url: T_URL, fetched_at: "2026-11-30T00:00:00Z", events: [{ id: 1, name: "TEKKEN 8", num_entrants: 3 }] };
const seedDraft = { schema: 1, meta: {}, countries: { JP: "日本" }, regions: [], calendar: { sources: [] }, events: [],
  players: [{ id: "alpha", name: "Alpha", country: "JP" }, { id: "bravo", name: "Bravo", aliases: ["ブラボー"] }, { id: "charlie_b", name: "Charlie Bravo" }], tournaments: [] };

const server = http.createServer(async (req, res) => {
  const p = new URL(req.url, "http://localhost").pathname;
  if (["/admin-startgg.html", "/admin-startgg.js", "/admin-community.js"].includes(p)) {
    res.writeHead(200, { "Content-Type": p.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8" });
    res.end(await fs.readFile(path.join(process.cwd(), p.slice(1))));
  } else if (p === "/community-seed.js") { res.writeHead(200, { "Content-Type": "text/javascript" }); res.end("window.PT_COMMUNITY_SEED=null;"); }
  else { res.writeHead(404); res.end(); }
});

async function open(browser, role, calls) {
  const page = await browser.newPage();
  const errors = []; page.on("pageerror", e => errors.push(e.message)); page.on("dialog", d => d.accept());
  await page.addInitScript(([k, d]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(d)); }, [KEY, seedDraft]);
  await page.route(/\/api\/v1\//, async route => {
    const u = new URL(route.request().url()); calls.push(route.request().method() + " " + u.pathname + u.search);
    if (role !== "admin") return route.fulfill({ status: role === "anon" ? 401 : 403, contentType: "application/json", body: "{}" });
    let body = { detail: "not found" }, status = 404;
    if (u.pathname.endsWith("/startgg/status")) { status = 200; body = { enabled: true, read_only: true, external_requests: true, token_configured: true }; }
    if (u.pathname.endsWith("/startgg/lookup")) { status = 200; const target = u.searchParams.get("url"); body = target === T_URL ? tour : (u.searchParams.get("page") === "2" ? page2 : page1); }
    route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  });
  await page.goto(server.url + "/admin-startgg.html");
  return { page, errors };
}
const draft = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r)); server.url = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch();
  try {
    // 未ログイン・一般利用者：取得できず、取り込みボタンも出ない。下書きは変わらない
    for (const role of ["anon", "user"]) {
      const calls = [], { page, errors } = await open(browser, role, calls);
      await page.fill("#u", EV_URL); await page.click("#fetch");
      await page.waitForFunction(() => /ログイン|管理者のみ/.test(document.getElementById("info").textContent));
      assert.equal(await page.isVisible("#import"), false);
      assert.deepEqual((await draft(page)).tournaments, []);
      assert.deepEqual(errors, []); await page.close();
    }

    const calls = [], { page, errors } = await open(browser, "admin", calls);
    await page.waitForFunction(() => /有効/.test(document.getElementById("status").textContent));
    assert.deepEqual(calls, ["GET /api/v1/admin/startgg/status"], "読み込み時に START.GG を取得しない");
    await page.fill("#u", EV_URL); await page.click("#fetch"); await page.waitForSelector("#more:not([hidden])");
    await page.click("#more"); await page.waitForSelector("#more[hidden]", { state: "attached" });
    assert.equal(calls.filter(c => c.includes("/lookup")).length, 2, "取得は押した回数だけ");
    await page.click("#import"); await page.waitForSelector("#impgo");
    assert.equal(await page.inputValue("#imp input >> nth=0"), "sgg-test-cup-2026-tekken-8");
    assert.equal(await page.locator("#imp tbody tr").count(), 3);
    // 自動では確定しない：最初はすべて「名前だけ」
    assert.deepEqual(await page.$$eval("#imp select", s => s.map(x => x.value)), ["", "", ""]);
    // 完全一致の候補を入れる（Alpha はチーム名つきでも一致。Bravo は完全一致1件）→ 2重選択を作ると止まる
    await page.click("#bulk");
    assert.deepEqual(await page.$$eval("#imp select", s => s.map(x => x.value)), ["alpha", "bravo", ""], "部分一致は入れない");
    await page.selectOption("#imp select >> nth=1", "charlie_b"); await page.selectOption("#imp select >> nth=2", "charlie_b");
    assert.equal(await page.isDisabled("#impgo"), true);
    assert.match(await page.textContent("#impnote"), /同じ選手/);
    await page.selectOption("#imp select >> nth=1", "");      // Bravo は名前だけで入れる
    assert.equal(await page.isDisabled("#impgo"), true, "確認欄が必要");
    await page.check("#sure"); assert.equal(await page.isDisabled("#impgo"), false);
    await page.click("#impgo"); await page.waitForFunction(() => /取り込みました/.test(document.getElementById("impnote").textContent));
    let d = await draft(page);
    assert.equal(d.tournaments.length, 1);
    const t = d.tournaments[0];
    assert.equal(t.id, "sgg-test-cup-2026-tekken-8"); assert.equal(t.date, "2026-10-03"); assert.equal(t.country, "JP"); assert.equal(t.place, "Tokyo");
    assert.equal(t.source, EV_URL); assert.equal(t.fetched_at, "2026-11-30T00:00:00Z"); assert.equal(t.importedFrom, "START.GG");
    assert.deepEqual(t.placements, [{ rank: 1, playerId: "alpha" }, { rank: 2, playerName: "Bravo" }, { rank: 3, playerId: "charlie_b" }]);
    assert.equal(d.players.length, 3, "選手は増やさない");
    // 同じ大会をもう一度：重複の警告。選ぶまで取り込めない。置き換えを選ぶと、同じIDのまま1件
    await page.click("#import"); await page.waitForSelector("#dup .warn");
    assert.equal(await page.isDisabled("#impgo"), true);
    await page.check("#dup input[value='replace:sgg-test-cup-2026-tekken-8']"); await page.check("#sure");
    await page.click("#impgo"); await page.waitForFunction(() => /取り込みました/.test(document.getElementById("impnote").textContent));
    d = await draft(page);
    assert.equal(d.tournaments.length, 1); assert.equal(d.tournaments[0].placements[0].playerId, "alpha", "同じ取得内の紐づけは残る");
    // 大会URL → カレンダーのイベント（手動追加と同じ扱い）
    await page.fill("#u", T_URL); await page.click("#fetch"); await page.waitForSelector("#import:not([hidden])");
    await page.click("#import"); await page.waitForSelector("#impgo:not([disabled])");
    await page.click("#impgo"); await page.waitForFunction(() => /取り込みました/.test(document.getElementById("impnote").textContent));
    d = await draft(page);
    assert.deepEqual(d.events.map(e => [e.id, e.start_date, e.end_date, e.country, e.location, e.source_kind, e.source_url, e.source_name]),
      [["sgg-test-cup-2026", "2026-10-03", "2026-10-04", "JP", "Tokyo", "manual", T_URL, "START.GG"]]);
    // 公開・大会管理のサーバー経路は一度も呼ばない
    assert.equal(calls.filter(c => !c.includes("/startgg/")).length, 0, calls.join("\n"));
    assert.equal(calls.filter(c => !c.startsWith("GET ")).length, 0);
    assert.deepEqual(errors, []);
    console.log("admin-startgg-import: ok");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
