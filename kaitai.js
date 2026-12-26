/* PROJECT T 解体新書：公開ページ（記事の一覧と、記事の表示）。読むだけ。保存や編集の機能はここにはない */
(function () {
  "use strict";
  var Core = window.PTKaitaiCore, API = Core.API;
  var NAMES = {"jin": "仁", "kazuya": "一八", "jun": "準", "paul": "ポール", "law": "ロウ", "king": "キング", "lars": "ラース", "xiaoyu": "シャオユウ", "jack8": "ジャック8", "nina": "ニーナ", "asuka": "飛鳥", "leroy": "リロイ", "lili": "リリ", "hwoarang": "ファラン", "bryan": "ブライアン", "claudio": "クラウディオ", "azucena": "アズセナ", "raven": "レイヴン", "yoshimitsu": "吉光", "steve": "スティーブ", "dragunov": "ドラグノフ", "leo": "レオ", "shaheen": "シャヒーン", "kuma": "クマ", "feng": "フェン", "panda": "パンダ", "zafina": "ザフィーナ", "lee": "リー", "alisa": "アリサ", "devil-jin": "デビル仁", "victor": "ヴィクター", "reina": "麗奈", "eddy": "エディ", "lidia": "リディア", "heihachi": "平八", "clive": "クライヴ", "anna": "アンナ", "fahkumram": "ファーカムラム", "armorking": "アーマーキング", "miary": "ミアリズ", "kunimitsu": "州光", "bob": "ボブ", "roger-jr": "ロジャーjr", "yujiro-hanma": "範馬勇次郎"};
  var main = document.getElementById("ktMain");
  var make = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  function charName(id) { return id ? (NAMES[id] || id) : "全般"; }
  function dateJa(ts) { if (!ts) return ""; try { return new Date(ts * 1000).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric" }); } catch (_) { return ""; } }
  async function get(path) {
    var r = await fetch(API + path, { credentials: "omit", cache: "no-cache" });
    if (!r.ok) { var e = new Error("HTTP " + r.status); e.status = r.status; throw e; }
    return r.json();
  }
  function fail(msg) { main.replaceChildren(make("div", "kt-err", msg)); }

  async function showList() {
    document.title = "解体新書 | PROJECT T";
    var data; try { data = await get("/api/v1/kaitai"); } catch (e) { return fail("記事の一覧を読み込めませんでした。しばらくしてから、もう一度開いてください。"); }
    var items = data.items || [];
    var hero = make("div", "kt-hero"); hero.append(make("h1", "", "解体新書"), make("p", "", "キャラクターの攻略を、文章と動画で解説します。"));
    var bar = make("div", "kt-filters"), sel = make("select"), q = make("input"), grid = make("div", "kt-grid");
    sel.setAttribute("aria-label", "キャラクターで絞る"); q.type = "search"; q.placeholder = "タイトル・タグで探す"; q.setAttribute("aria-label", "記事を探す");
    var chars = {}; items.forEach(function (a) { chars[a.character_id || ""] = 1; });
    sel.append(new Option("すべてのキャラクター", "__all"));
    Object.keys(chars).sort(function (a, b) { return charName(a).localeCompare(charName(b), "ja"); }).forEach(function (c) { sel.append(new Option(charName(c), c)); });
    bar.append(sel, q);
    var cards = new Map();
    function draw() {
      var cv = sel.value, kw = q.value.trim().toLowerCase();
      var rows = items.filter(function (a) {
        if (cv !== "__all" && (a.character_id || "") !== cv) return false;
        return !kw || (a.title + " " + (a.summary || "") + " " + (a.tags || []).join(" ")).toLowerCase().indexOf(kw) >= 0;
      });
      if (!rows.length) {
        grid.className = "kt-empty";
        grid.textContent = items.length ? "条件に合う記事がありません。" : "まだ記事がありません。";
        return;
      }
      grid.className = "kt-grid";
      var fragment = document.createDocumentFragment();
      rows.forEach(function (a) {
        if (cards.has(a)) {
          fragment.append(cards.get(a));
          return;
        }
        var c = make("a", "kt-card"); c.href = "kaitai.html?a=" + encodeURIComponent(a.id);
        var cv2 = make("div", "kt-cv");
        if (a.cover && /^[0-9a-f]{64}$/.test(a.cover)) { var im = make("img"); im.src = API + "/api/v1/kaitai/file/" + a.cover; im.alt = ""; im.loading = "lazy"; im.decoding = "async"; im.referrerPolicy = "no-referrer"; cv2.append(im); } else cv2.textContent = "📖";
        var b = make("div", "kt-cb"), meta = make("div", "kt-meta");
        meta.append(make("span", "kt-tag", charName(a.character_id)));
        (a.tags || []).slice(0, 3).forEach(function (t) { meta.append(make("span", "kt-tag", t)); });
        b.append(meta, make("h3", "", a.title)); if (a.summary) b.append(make("p", "", a.summary));
        b.append(make("div", "kt-meta", "更新 " + dateJa(a.updated_at)));
        c.append(cv2, b);
        cards.set(a, c);
        fragment.append(c);
      });
      grid.replaceChildren(fragment);
    }
    main.replaceChildren(hero, bar, grid); draw(); sel.addEventListener("change", draw); q.addEventListener("input", draw);
  }

  async function showArticle(id) {
    var data; try { data = await get("/api/v1/kaitai/article/" + encodeURIComponent(id)); }
    catch (e) { return fail(e.status === 404 ? "この記事は見つかりませんでした（公開されていない、または削除されました）。" : "記事を読み込めませんでした。しばらくしてから、もう一度開いてください。"); }
    var a = data.article; document.title = a.title + " | 解体新書 | PROJECT T";
    var back = make("a", "kt-back", "← 解体新書の一覧へ"); back.href = "kaitai.html";
    var layout = make("div", "kt-art"), card = make("article", "kt-art-main"), toc = make("nav", "kt-toc");
    toc.setAttribute("aria-label", "目次");
    var meta = make("div", "kt-meta"); meta.append(make("span", "kt-tag", charName(a.character_id)));
    (a.tags || []).forEach(function (t) { meta.append(make("span", "kt-tag", t)); }); meta.append(make("span", "", "更新 " + dateJa(a.updated_at)));
    var h1 = make("h1", "", a.title), body = make("div");
    card.append(h1, meta);
    if (a.cover && /^[0-9a-f]{64}$/.test(a.cover)) { var cf = make("figure", "kt-fig"), ci = make("img"); ci.src = API + "/api/v1/kaitai/file/" + a.cover; ci.alt = ""; ci.referrerPolicy = "no-referrer"; cf.append(ci); card.append(cf); }
    card.append(body); layout.append(card);
    var hs = Core.render(body, a.body);
    if (hs.length >= 2) {
      var tbtn = make("button", "kt-toc-btn"), tnow = make("span", "", "目次を開く"), tlist = make("div", "kt-toc-list"), links = [];
      tbtn.type = "button"; tbtn.setAttribute("aria-expanded", "false"); tbtn.append(make("b", "", "目次"), tnow);
      tbtn.addEventListener("click", function () { var o = toc.classList.toggle("kt-open"); tbtn.setAttribute("aria-expanded", String(o)); });
      toc.append(make("b", "", "目次"), tbtn);
      hs.forEach(function (h) { var l = make("a", h.level === 3 ? "kt-h3" : "", h.text); l.href = "#" + h.id; l.addEventListener("click", function () { toc.classList.remove("kt-open"); tbtn.setAttribute("aria-expanded", "false"); }); tlist.append(l); links.push({ a: l, id: h.id }); });
      toc.append(tlist);
      layout.append(toc);
      /* いま読んでいる見出しを目次で光らせる */
      var spyTick = 0;
      function spy() {
        spyTick = 0; var cur = null, line = Math.min(160, window.innerHeight * 0.3);
        links.forEach(function (x) { var e = document.getElementById(x.id); if (e && e.getBoundingClientRect().top <= line) cur = x; });
        links.forEach(function (x) { x.a.classList.toggle("kt-on", x === cur); });
        tnow.textContent = cur ? cur.a.textContent : "目次を開く";
        if (cur && !toc.classList.contains("kt-open") && tlist.offsetParent && tlist.scrollHeight > tlist.clientHeight) { var top = cur.a.offsetTop - tlist.clientHeight / 2; tlist.scrollTop = Math.max(0, top); }
        if (cur && getComputedStyle(toc).position === "sticky" && toc.scrollHeight > toc.clientHeight && window.innerWidth > 900) toc.scrollTop = Math.max(0, cur.a.offsetTop - toc.clientHeight / 2);
      }
      window.addEventListener("scroll", function () { if (!spyTick) spyTick = requestAnimationFrame(spy); }, { passive: true });
      window.addEventListener("resize", spy); setTimeout(spy, 50);
    } else layout.style.gridTemplateColumns = "minmax(0,1fr)";
    main.replaceChildren(back, layout);
    if (location.hash.length > 1) { var t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView(); }
  }

  var id = new URLSearchParams(location.search).get("a");
  if (id && /^a[0-9a-f]{8}$/.test(id)) showArticle(id); else showList();
})();
