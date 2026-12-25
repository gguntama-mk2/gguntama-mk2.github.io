/* Standalone browser test: the TEKKEN ID block list shows how many times a blocked ID was entered, the last time, and the history. Synthetic data only. */
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const blocks = [
  { tekken_id: "Blocked123456", note: "memo-a", created_at: "2026-12-01T00:00:00+00:00", attempt_count: 2, last_attempt_at: "2026-12-25T03:04:05+00:00",
    attempts: [{ at: "2026-12-25T03:04:05+00:00", via: "Recorder", project_t_id: "00000000-0000-4000-8000-000000000002", display_name: "Bravo" },
               { at: "2026-12-24T01:02:03+00:00", via: "サイト", project_t_id: "00000000-0000-4000-8000-000000000001", display_name: "" }] },
  { tekken_id: "Quiet1234567", note: "", created_at: "2026-12-02T00:00:00+00:00", attempt_count: 0, last_attempt_at: null, attempts: [] },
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
        else if (u.pathname === "/api/v1/admin/users") data = { admins: 1, total: 0, users: [], status_counts: { active: 0, recent: 0, dormant: 0, unknown: 0, unknown_used: 0, unknown_never: 0, contact: 0 } };
        else if (u.pathname === "/api/v1/admin/users/stats") data = { days: [], registered: [], registered_total: [], active: [], active_since: "2026-11-02", users_total: 0 };
        else { await route.fulfill({ status: 404 }); return; }
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(data) });
      });
      await page.goto("http://127.0.0.1:" + server.address().port + "/admin.html");
      await page.locator("#tabs:not([hidden])").waitFor();
      await page.locator('button[data-tab="users"]').click();
      await page.locator("summary", { hasText: "TEKKEN ID登録ブロック" }).click();
      const a = page.locator('[data-pt-block-attempts="Blocked123456"]');
      await a.waitFor();
      const t = await a.innerText();
      assert.match(t, /入力された回数：2回/); assert.match(t, /2026\/12\/25 12:04:05/, "last time shown in Japan time: " + t);   // 03:04:05 UTC = 12:04:05 JST
      assert.match(await page.locator('[data-pt-block-attempts="Quiet1234567"]').innerText(), /まだありません/);
      await page.locator("summary", { hasText: "入力の日時" }).click();
      const hist = await page.locator("details:has(> summary:text('入力の日時')) li").allInnerTexts();
      assert.equal(hist.length, 2);
      assert(/Recorder/.test(hist[0]) && /Bravo/.test(hist[0]) && /サイト/.test(hist[1]) && /000000000001/.test(hist[1]), hist.join("|"));
      assert.deepEqual(errors, [], errors.join("\n"));
      await page.close();
    }
    console.log("PASS admin-tekken-block-log");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
