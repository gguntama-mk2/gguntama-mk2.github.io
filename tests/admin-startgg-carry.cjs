/* STARTGG_Code03 F2R: 既存の大会下書きを全件データで置き換えるとき、保存済みの選手の紐づけを守る（模擬通信・合成データのみ）。
   - 確実なもの（同じ順位で、名前か別名が完全一致する行が1つだけ）だけ自動で引き継ぐ
   - 確実でないもの（同順位に同名が複数・名前が違う手動の紐づけ）は自動で入れず、選択肢として出し、件数を警告する
   - 置き換え先の選択をやめたら、自動で入れた分を元に戻す */
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const KEY = "PROJECT_T_ADMIN_COMMUNITY_DRAFT_V1";
const URL_ = "https://www.start.gg/tournament/test-cup-2026/event/tekken-8";
const rows = [{ placement: 1, entrant: "TEAM | Alpha", entrant_id: 1 }, { placement: 2, entrant: "Bravo", entrant_id: 2 },
              { placement: 2, entrant: "Bravo", entrant_id: 3 }, { placement: 4, entrant: "Zulu", entrant_id: 4 }];
const look = { ok: true, tournament: "Test Cup 2026", event: "TEKKEN 8", state: "COMPLETED", starts_at: "2026-10-03T01:00:00Z", city: "Tokyo", country: "JP",
  tournament_slug: "test-cup-2026", event_slug: "tekken-8", url: URL_, fetched_at: "2026-12-01T00:00:00Z", num_entrants: 4, page: 1, total_pages: 1, total_entrants: 4, entrants: [], standings: rows };
const old = { id: "sgg-test-cup-2026-tekken-8", name: "Test Cup 2026", date: "2026-10-03", source: URL_, verification: "unverified",
  placements: [{ rank: 1, playerId: "alpha" }, { rank: 2, playerId: "bravo" }, { rank: 4, playerId: "zed" }] };
const other = { id: "keep-me", name: "Other", date: "2026-01-01", placements: [{ rank: 1, playerId: "alpha" }] };
const seedDraft = { schema: 1, meta: {}, countries: { JP: "日本" }, regions: [], calendar: { sources: [] }, events: [],
  players: [{ id: "alpha", name: "Alpha" }, { id: "bravo", name: "Bravo" }, { id: "zed", name: "Zed" }], tournaments: [old, other] };

const server = http.createServer(async (req, res) => {
  const p = new URL(req.url, "http://localhost").pathname;
  if (["/admin-startgg.html", "/admin-startgg.js", "/admin-community.js"].includes(p)) {
    res.writeHead(200, { "Content-Type": p.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8" });
    res.end(await fs.readFile(path.join(process.cwd(), p.slice(1))));
  } else if (p === "/community-seed.js") { res.writeHead(200, { "Content-Type": "text/javascript" }); res.end("window.PT_COMMUNITY_SEED=null;"); }
  else { res.writeHead(404); res.end(); }
});

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(), errors = [], calls = [];
    page.on("pageerror", e => errors.push(e.message)); page.on("dialog", d => d.accept());
    await page.addInitScript(([k, d]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(d)); }, [KEY, seedDraft]);
    await page.route(/\/api\/v1\//, route => {
      const u = new URL(route.request().url()); calls.push(route.request().method() + " " + u.pathname);
      const body = u.pathname.endsWith("/status") ? { enabled: true, external_requests: true, token_configured: true } : look;
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
    });
    await page.goto("http://127.0.0.1:" + server.address().port + "/admin-startgg.html");

    // 純粋な処理
    const r = await page.evaluate(([o, rw, pl]) => window.PTStartggImport._test.carryLinks(o, rw, pl), [old.placements, rows, seedDraft.players]);
    assert.deepEqual(r.auto, { 0: "alpha" }, "チーム名つきでも、同じ順位で完全一致が1行だけなら引き継ぐ");
    assert.deepEqual(r.hint, { 1: ["bravo"], 2: ["bravo"], 3: ["zed"] }, "確実でないものは選択肢として出すだけ");
    assert.deepEqual(r.miss.map(m => m.playerId), ["bravo", "zed"], "名前が違う手動の紐づけ（Zulu→Zed）は自動では入れない");
    assert.equal(r.total, 3);

    // 画面：置き換えを選ぶと確実な分だけ入る。やめると元に戻る
    await page.fill("#u", URL_); await page.click("#fetch"); await page.waitForSelector("#import:not([hidden])");
    await page.click("#import"); await page.waitForSelector("#dup .warn");
    const vals = () => page.$$eval("#imp tbody select", s => s.map(x => x.value));
    assert.deepEqual(await vals(), ["", "", ""], "置き換え先を選ぶまでは何も入らない（Zulu は候補なし）");
    await page.check("#dup input[value='replace:sgg-test-cup-2026-tekken-8']");
    assert.deepEqual(await vals(), ["alpha", "", "", ""], "Zulu の行に以前の紐づけの選択肢が出るが、選ばれてはいない");
    assert.match(await page.textContent("#carry"), /3 件のうち、1 件を引き継ぎました.*2 件は自動で入れていません/);
    assert.ok(await page.$("#imp tbody tr:nth-child(4) option[value='zed']"));
    await page.check("#dup input[value='add']");
    assert.deepEqual(await vals(), ["", "", ""], "置き換えをやめたら自動で入れた分と追加した選択肢を戻す");
    assert.equal(await page.textContent("#carry"), "");
    // 置き換えに戻し、確実でない Zed を管理者が手で選んで取り込む
    await page.check("#dup input[value='replace:sgg-test-cup-2026-tekken-8']");
    await page.selectOption("#imp tbody tr:nth-child(4) select", "zed");
    await page.check("#sure"); await page.click("#impgo");
    await page.waitForFunction(() => /取り込みました/.test(document.getElementById("impnote").textContent));
    const d = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
    assert.deepEqual(d.tournaments.find(t => t.id === old.id).placements,
      [{ rank: 1, playerId: "alpha" }, { rank: 2, playerName: "Bravo" }, { rank: 2, playerName: "Bravo" }, { rank: 4, playerId: "zed" }]);
    assert.deepEqual(d.tournaments.find(t => t.id === "keep-me"), other, "ほかの大会は変えない");
    assert.equal(calls.filter(c => !c.includes("/startgg/")).length, 0, "公開の経路は呼ばない");
    assert.deepEqual(errors, []);
    console.log("admin-startgg-carry: ok");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
