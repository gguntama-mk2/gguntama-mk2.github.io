/* Standalone browser test: the TEKKEN ID block list shows how many times a blocked ID was entered, the last time, and the history. Synthetic data only. */
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const detailCalls = [];
const blocks = [
  { tekken_id: "Blocked123456", note: "memo-a", created_at: "2026-12-01T00:00:00+00:00", attempt_count: 2, last_attempt_at: "2026-12-25T03:04:05+00:00",
    people: [{ project_t_id: "00000000-0000-4000-8000-000000000002", display_name: "Bravo", exists: true, last_at: "2026-12-25T03:04:05+00:00",
               accounts: [{ kind: "Google", name: "Bravo G" }, { kind: "Discord", name: "bravo#1" }, { kind: "YouTube", name: "Bravo Channel" }] },
             { project_t_id: "00000000-0000-4000-8000-000000000001", display_name: "", exists: true, last_at: "2026-12-24T01:02:03+00:00", accounts: [] },
             { project_t_id: "00000000-0000-4000-8000-000000000009", display_name: "", exists: false, last_at: "2026-12-23T01:02:03+00:00",
               accounts: [{ kind: "Google", name: "Gone G" }] }],
    attempts: [{ at: "2026-12-25T03:04:05+00:00", via: "Recorder", project_t_id: "00000000-0000-4000-8000-000000000002", display_name: "Bravo" },
               { at: "2026-12-24T01:02:03+00:00", via: "サイト", project_t_id: "00000000-0000-4000-8000-000000000001", display_name: "" }] },
  { tekken_id: "Quiet1234567", note: "", created_at: "2026-12-02T00:00:00+00:00", attempt_count: 0, last_attempt_at: null, people: [], attempts: [] },
];
const server = http.createServer(async (req, res) => {
  const p = new URL(req.url, "http://localhost").pathname;
  if (p === "/admin.html" || p === "/admin.js") {
    res.writeHead(200, { "Content-Type": p.endsWith(".html") ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8" });
    res.end(await fs.readFile(path.join(process.cwd(), p.slice(1))));
  } else if (p.endsWith(".js")) { res.writeHead(200, { "Content-Type": "text/javascript" }); res.end(""); }
  else { res.writeHead(404); res.end(); }
});

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch({ headless: true });
  try {
    for (const width of [390, 1366]) {
      const page = await browser.newPage({ viewport: { width, height: 850 }, timezoneId: "Asia/Tokyo" });
      const errors = []; page.on("pageerror", e => errors.push(e.message));
      await page.addInitScript(() => {
        const stub = new Proxy({}, { get: () => () => {} });
        window.PTAdminMoveMedia = stub; window.PTAdminMoveIcons = stub; window.PTAdminCloudAnalysis = stub;
        window.PTAdminCommunityPublish = stub; window.PTAdminComboVideos = stub; window.PTAdminPxImages = stub; window.PTAdminCommunity = stub; window.PTAdminKaitai = stub; window.PTAdminLive = stub;
      });
      await page.route(/\/api\/v1\//, async route => {
        const u = new URL(route.request().url()); let data;
        if (u.pathname === "/api/v1/me") data = { is_admin: true, display_name: "Alpha", project_t_id: "00000000-0000-4000-8000-000000000001", csrf_token: "t" };
        else if (u.pathname === "/api/v1/admin/tekken-blocks") data = { blocks };
        else if (/^\/api\/v1\/admin\/users\/[^/]+\/detail$/.test(u.pathname)) { detailCalls.push(decodeURIComponent(u.pathname.split("/")[5])); await route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ detail: "x" }) }); return; }
        else if (u.pathname === "/api/v1/admin/users") data = { admins: 1, total: 0, users: [], status_counts: { active: 0, recent: 0, dormant: 0, unknown: 0, unknown_used: 0, unknown_never: 0, contact: 0 } };
        else if (u.pathname === "/api/v1/admin/users/stats") data = { days: [], registered: [], registered_total: [], active: [], active_since: "2026-11-02", users_total: 0 };
        else { await route.fulfill({ status: 404 }); return; }
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(data) });
      });
      await page.goto("http://127.0.0.1:" + server.address().port + "/admin.html");
      await page.locator("#tabs:not([hidden])").waitFor();
      await page.locator('button[data-tab="users"]').click();
      await page.locator("summary", { hasText: "TEKKEN ID登録ブロック" }).click();
      const tbl = page.locator("table[data-pt-block-table]");
      await tbl.waitFor();
      const heads = await tbl.locator("thead th").allInnerTexts();
      assert.deepEqual(heads, ["TEKKEN ID", "名前（メモ）", "ブロックした日", "入力回数", "連携しようとしたアカウント", "入力日時①", "入力日時②", ""], heads.join("|"));
      const rows = tbl.locator("tbody tr");
      assert.equal(await rows.count(), 2);
      const r0 = await rows.nth(0).locator("td").allInnerTexts();   // 入力のあるIDが上
      assert.equal(r0[0], "Blocked123456"); assert.equal(r0[1], "memo-a"); assert.equal(r0[3], "2");
      assert.match(r0[2], /2026\/12\/1 9:00:00/, "registered time in Japan time: " + r0[2]);
      assert.match(r0[5], /2026\/12\/25 12:04:05/, "latest first, Japan time: " + r0[5]); assert(/Recorder/.test(r0[5]) && /Bravo/.test(r0[5]), r0[5]);
      assert.match(r0[6], /2026\/12\/24 10:02:03/); assert(/サイト/.test(r0[6]), r0[6]);
      const r1 = await rows.nth(1).locator("td").allInnerTexts();
      assert.equal(r1[0], "Quiet1234567"); assert.equal(r1[3], "0"); assert.equal(r1[5], ""); assert.equal(r1[6], "");
      assert.equal(await rows.nth(0).locator("button", { hasText: "解除" }).count(), 1);
      assert.match(await rows.nth(0).locator("td").nth(5).getAttribute("title"), /000000000002/);
      // 連携しようとしたアカウント：種類と名前。押すと、その人の詳細（PROJECT T ID 登録先）へ。削除済みの人はリンクにしない
      const acc = rows.nth(0).locator("td[data-pt-block-accounts]");
      assert.deepEqual(await acc.locator("a").allInnerTexts(), ["Google：Bravo G", "Discord：bravo#1", "YouTube：Bravo Channel", "連携なし"], "links");
      assert.equal(await acc.locator("a").first().getAttribute("href"), "#user=00000000-0000-4000-8000-000000000002");
      assert.match(await acc.innerText(), /Google：Gone G（ユーザー削除済み）/);
      assert.equal(await acc.locator("a", { hasText: "Gone G" }).count(), 0);
      assert.equal((await rows.nth(1).locator("td[data-pt-block-accounts]").innerText()).trim(), "—");
      detailCalls.length = 0;
      await acc.locator("a").nth(1).click();
      await page.waitForFunction(() => document.getElementById("ptUserDetail") && document.getElementById("ptUserDetail").open);
      assert.deepEqual(detailCalls, ["00000000-0000-4000-8000-000000000002"], "detail requested for the clicked account's PROJECT T ID");
      assert.equal(await page.evaluate(() => location.hash), "#user=00000000-0000-4000-8000-000000000002");
      await page.evaluate(() => document.getElementById("ptUserDetail").close());
      // 直接のリンク（#user=…）でも、ユーザー管理の詳細が開く
      detailCalls.length = 0;
      await page.goto("http://127.0.0.1:" + server.address().port + "/admin.html#user=00000000-0000-4000-8000-000000000001");
      await page.waitForFunction(() => document.getElementById("ptUserDetail") && document.getElementById("ptUserDetail").open);
      assert.deepEqual(detailCalls, ["00000000-0000-4000-8000-000000000001"]);
      assert.deepEqual(errors, [], errors.join("\n"));
      await page.close();
    }
    console.log("PASS admin-tekken-block-log");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
