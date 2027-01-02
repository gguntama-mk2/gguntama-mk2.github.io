/* PROJECT T 解体新書：記事の本文を安全に表示するための共通部分（公開ページ・管理者ページのプレビューで共用）。
   - 本文はサーバーでも無害化して保存している。ここでは念のため、同じ許可リストでもう一度通してから表示する
   - 許可したタグ・属性・見た目（style）だけを残す。スクリプト・外部の画像・外の枠（iframe）は表示しない
   - 動画は <div class="kt-video" data-yt="動画ID" data-start="秒">。押したときだけ YouTube（youtube-nocookie）の枠を作る */
(function () {
  "use strict";
  var API = location.hostname === "www.project-t-god.com" ? "https://api.project-t-god.com" : (location.hostname === "localhost" || location.hostname === "127.0.0.1" ? (window.PT_KAITAI_API || "") : "");
  var TAGS = "p div span br hr h2 h3 h4 strong b em i u s mark small sub sup blockquote ul ol li a img figure figcaption table thead tbody tr th td details summary code pre".split(" ");
  var VOID = { br: 1, hr: 1, img: 1 };
  var TAG_ATTRS = { a: ["href", "title"], img: ["src", "alt", "title", "width", "height"], td: ["colspan", "rowspan"], th: ["colspan", "rowspan"], ol: ["start"], details: ["open"] };
  var CLASS_RE = /^(?:(?:kt|ci|hb|hd|ra|kk)(?:-[a-z0-9]+)*|[a-z]{1,3})$/;
  var STYLE_PROPS = "color background-color border-color font-size font-weight font-style text-align vertical-align text-decoration line-height letter-spacing width max-width min-width height max-height min-height top left right bottom gap row-gap column-gap margin padding margin-top margin-bottom margin-left margin-right padding-top padding-bottom padding-left padding-right border border-top border-bottom border-left border-right border-radius float clear display position z-index opacity aspect-ratio object-fit object-position flex flex-wrap flex-direction justify-content align-items grid-template-columns transform overflow box-shadow filter mix-blend-mode".split(" ");
  var STYLE_SET = {}; STYLE_PROPS.forEach(function (p) { STYLE_SET[p] = 1; });
  var BAD_STYLE = /url\s*\(|expression|javascript|@|\\|var\s*\(|\/\*|<|>|!important/i;
  var DROP = { script: 1, style: 1, iframe: 1, object: 1, embed: 1, noscript: 1, template: 1, textarea: 1, select: 1, svg: 1, math: 1, title: 1, head: 1 };
  var OK = { display: /^(block|inline-block|inline|flex|grid)$/, position: /^(relative|absolute)$/, "z-index": /^\d{1,2}$/, overflow: /^(hidden|visible|auto)$/, float: /^(left|right|none)$/ };
  var FILE_RE = /^(?:https:\/\/[A-Za-z0-9.-]+)?\/api\/v1\/kaitai\/(?:file|file-v14)\/([0-9a-f]{64})$/;
  var IMAGE_LINK_RE = /^(?:https:\/\/(?:api|www)\.project-t-god\.com)?\/api\/v1\/kaitai\/(?:file|file-v14)\/([0-9a-f]{64})$/;
  var PRIVATE_FILE = "/api/v1/admin/kaitai/file/";
  var HREF_RE = /^(?:https?:\/\/[^\s"'<>]{1,500}|\/[A-Za-z0-9_.\/?=&%#~+-]{0,300}|#[A-Za-z0-9_-]{1,60}|[a-z0-9_-]{1,40}\.html(?:[?#][A-Za-z0-9_=&%.-]{0,120})?)$/;
  var YT_ID = /^[A-Za-z0-9_-]{11}$/;

  function cleanStyle(v) {
    if (typeof v !== "string" || v.length > 1200) return "";
    var out = [];
    v.split(";").forEach(function (d) {
      var i = d.indexOf(":"); if (i < 0 || BAD_STYLE.test(d)) return;
      var n = d.slice(0, i).trim().toLowerCase(), val = d.slice(i + 1).trim().replace(/\s+/g, " ");
      if (!STYLE_SET[n] || !val || val.length > 120) return;
      if (OK[n] && !OK[n].test(val)) return;
      if (!/^[#%\w .,()\/+-]+$/.test(val)) return;
      out.push(n + ":" + val);
    });
    return out.join(";");
  }
  function privateSha(v) {
    var raw = String(v || "").trim();
    if (API && raw.indexOf(API + PRIVATE_FILE) === 0) raw = raw.slice(API.length);
    if (raw.indexOf(PRIVATE_FILE) !== 0) return "";
    var sha = raw.slice(PRIVATE_FILE.length);
    return /^[0-9a-f]{64}$/.test(sha) ? sha : "";
  }
  function fileSrc(v, allowPrivate) {
    var m = FILE_RE.exec(String(v || "").trim()), sha = m ? m[1] : allowPrivate ? privateSha(v) : "";
    return sha ? "/api/v1/kaitai/file/" + sha : "";
  }
  function imageSrc(sha, mode) {
    if (!/^[0-9a-f]{64}$/.test(String(sha || ""))) return "";
    if (mode === "private") return API + PRIVATE_FILE + sha;
    if (mode === "public") return API + "/api/v1/kaitai/file-v14/" + sha;
    return "/api/v1/kaitai/file/" + sha;
  }
  function imageLink(v, mode) {
    var m = IMAGE_LINK_RE.exec(String(v || "").trim());
    var sha = m ? m[1] : (mode === "private" || mode === "save") ? privateSha(v) : "";
    return sha ? imageSrc(sha, mode) : v;
  }
  function fullSrc(path) { return API + path; }

  /* 文字列の HTML → 無害化した DocumentFragment */
  function sanitize(html, doc, mode) {
    doc = doc || document;
    // Template contents are inert: untrusted or old image URLs are never
    // requested before the allowlist and the selected delivery path are applied.
    var parsed = doc.createElement("template");
    parsed.innerHTML = String(html || "");
    var frag = doc.createDocumentFragment();
    (function walk(src, dst, depth) {
      for (var n = src.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3) { dst.appendChild(doc.createTextNode(n.nodeValue)); continue; }
        if (n.nodeType !== 1) continue;
        var tag = n.tagName.toLowerCase();
        if (DROP[tag]) continue;
        if (TAGS.indexOf(tag) < 0 || depth > 60) { walk(n, dst, depth + 1); continue; }
        var el = doc.createElement(tag), keep = true;
        var allowed = TAG_ATTRS[tag] || [];
        for (var i = 0; i < n.attributes.length; i++) {
          var a = n.attributes[i], name = a.name.toLowerCase(), val = a.value;
          if (name === "class") { var c = val.split(/\s+/).filter(function (t) { return CLASS_RE.test(t); }).slice(0, 8).join(" "); if (c) el.setAttribute("class", c); }
          else if (name === "style") { var s = cleanStyle(val); if (s) el.setAttribute("style", s); }
          else if (/^data-kt-[a-z0-9-]{1,24}$/.test(name)) { if (/^[A-Za-z0-9 _.:%,#-]{0,80}$/.test(val)) el.setAttribute(name, val); }
          else if (name === "data-yt") { if (YT_ID.test(val)) el.setAttribute(name, val); }
          else if (name === "data-start") { if (/^\d{1,5}$/.test(val)) el.setAttribute(name, String(+val)); }
          else if (name === "id") { if (/^kt-[a-z0-9-]{1,40}$/.test(val)) el.setAttribute(name, val); }
          else if (allowed.indexOf(name) >= 0) {
            if (name === "href") { if (HREF_RE.test(val.trim())) { el.setAttribute("href", imageLink(val.trim(), mode)); if (/^https?:/i.test(val.trim())) { el.setAttribute("target", "_blank"); el.setAttribute("rel", "noopener noreferrer nofollow"); } } }
            else if (name === "src") { var f = fileSrc(val, mode === "private" || mode === "save"); if (f) el.setAttribute("src", imageSrc(f.slice(-64), mode)); }
            else if (/^(width|height|colspan|rowspan|start)$/.test(name)) { if (/^\d{1,4}$/.test(val)) el.setAttribute(name, String(+val)); }
            else if (name === "open") el.setAttribute("open", "");
            else el.setAttribute(name, val.slice(0, 200));
          }
        }
        if (tag === "img" && !el.getAttribute("src")) keep = false;
        if (tag === "div" && /(^|\s)kt-video(\s|$)/.test(el.getAttribute("class") || "") && !el.getAttribute("data-yt")) keep = false;
        if (!keep) continue;
        dst.appendChild(el);
        if (!VOID[tag]) walk(n, el, depth + 1);
      }
    })(parsed.content, frag, 0);
    return frag;
  }

  /* 画像の置き場所を、API の場所に直す（保存されているのは /api/v1/kaitai/file/指紋 だけ） */
  function fixImages(root, mode) {
    root.querySelectorAll("img").forEach(function (im) {
      var s = im.getAttribute("src") || "", f = fileSrc(s, mode === "private");
      if (f) {
        var next = imageSrc(f.slice(-64), mode || "public");
        if (next !== s) im.setAttribute("src", next);
      }
      if (!im.getAttribute("loading")) im.setAttribute("loading", "lazy");
      im.setAttribute("decoding", "async");
      im.setAttribute("referrerpolicy", "no-referrer");
    });
  }
  function ytUrl(id, start) { return "https://www.youtube-nocookie.com/embed/" + id + "?rel=0&modestbranding=1&autoplay=1" + (start ? "&start=" + start : ""); }
  function playVideo(box) {
    if (box.classList.contains("kt-playing")) return;
    var id = box.getAttribute("data-yt"); if (!YT_ID.test(id || "")) return;
    var f = document.createElement("iframe");
    f.src = ytUrl(id, +box.getAttribute("data-start") || 0);
    f.setAttribute("allow", "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen");
    f.setAttribute("allowfullscreen", ""); f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    f.title = box.textContent.trim() || "YouTube 動画";
    box.textContent = ""; box.appendChild(f); box.classList.add("kt-playing");
  }
  function wireVideos(root) {
    root.querySelectorAll(".kt-video").forEach(function (v) {
      if (v.__kt) return; v.__kt = 1;
      var cap = v.textContent.trim();
      v.setAttribute("role", "button"); v.setAttribute("tabindex", "0"); v.setAttribute("aria-label", (cap || "YouTube 動画") + "を再生");
      if (cap) { var c = document.createElement("div"); c.className = "kt-video-cap"; c.textContent = cap; v.textContent = ""; v.parentNode.insertBefore(c, v.nextSibling); }
      v.addEventListener("click", function () { playVideo(v); });
      v.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); playVideo(v); } });
    });
  }
  /* 見出しに目次用の id を付け、目次の項目を返す */
  function headings(root) {
    var out = [];
    root.querySelectorAll("h2,h3").forEach(function (h, i) {
      var id = h.id || "kt-h" + (i + 1); h.id = id;
      out.push({ id: id, level: h.tagName === "H2" ? 2 : 3, text: h.textContent.trim() });
    });
    return out.filter(function (x) { return x.text; });
  }
  /* 記事の本文を root に表示する */
  function render(root, html, opts) {
    opts = opts || {};
    root.textContent = "";
    root.classList.add("kt-body");
    var mode = opts.privateImages ? "private" : "public";
    root.appendChild(sanitize(html, document, mode));
    fixImages(root, mode);
    if (!opts.editing) { wireVideos(root); glossary(root); }
    return headings(root);
  }

  /* ---------- コマンドのアイコン（コンボ集と同じ画像・同じ作り） ----------
     方向キー（白＝タップ・黒＝ホールド）とボタン 15 種は、サイトの a フォルダの画像を使います。
     カプセル（強k・T・前ダッシュ・HB・立ち途中・ジャスト・ホールド・横移動など）は、色つきの文字です。
     どれも <span> に入れ、元の表記を文字として残します（画像・svg・外部の読み込みは使いません） */
  function escHtml(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function ciHtml(cls, label, extra) { return '<span class="ci ci-' + cls + '"' + (extra || "") + '>' + escHtml(label) + '</span>'; }
  var CAPS = {                     /* 名前 → [クラス, 表示, 説明] */
    "強k": ["kk", "強k", "強きりもみ"], "(T)": ["tor", "T", "トルネード誘発"], "前ダッシュ": ["dsh", "前ダッシュ", "前ダッシュ"],
    "HB": ["hb", "HB", "ヒートバースト"], "HBC": ["hb", "HBC", "ヒートバーストキャンセル"], "立ち途中": ["tch", "立ち途中", "立ち途中"],
    "ジャスト": ["jst", "ジャスト", "ジャスト"], "ホールド": ["hld", "ホールド", "ホールド（方向を長押しする 6^ とは別）"],
    "(ディレイ)": ["dly", "ディレイ", "ディレイ"], "左横移動": ["lm", "左横移動", ""], "右横移動": ["rm", "右横移動", ""], "左横歩き": ["lw", "左横歩き", ""],
    "右横歩き": ["rw", "右横歩き", ""], "微歩き": ["mw", "微歩き", ""], "バックステップ": ["bs", "バックステップ", ""]
  };
  function capHtml(key) { var c = CAPS[key]; return '<span class="kt-cap kt-cap-' + c[0] + '">' + escHtml(c[1]) + '</span>'; }
  function sepHtml() { return '<span class="kt-csep">＞</span>'; }
  var BTN = "WP|WK|LP|RP|LK|RK", BTN_SET = { LP: [1], RP: [2], LK: [3], RK: [4], WP: [1, 2], WK: [3, 4] };
  var BTN_COMP = { 12: "WP", 34: "WK", 13: "WL", 24: "WR", 14: "LPRK", 23: "RPLK", 123: "WPLK", 124: "WPRK", 134: "LPWK", 234: "RPWK", 1234: "WPWK" };
  var BTN_NAME = ["", "LP", "RP", "LK", "RK"], NOT_BTN = /W(?=[LR])/g;
  var BTN_CHAIN = new RegExp("(?:" + BTN + ")(?:\\s*\\+\\s*(?:" + BTN + "))*", "g"), BTN_HEAD = new RegExp("^(?:" + BTN + ")");
  function seqText(str) {
    str = String(str).replace(NOT_BTN, "W\u200b");
    return str.replace(BTN_CHAIN, function (m, off) {
      var set = {}; m.split(/\s*\+\s*/).forEach(function (t) { BTN_SET[t].forEach(function (n) { set[n] = 1; }); });
      var ns = Object.keys(set).sort(), tok = ns.length === 1 ? BTN_NAME[ns[0]] : BTN_COMP[ns.join("")];
      return tok + (BTN_HEAD.test(str.slice(off + m.length)) ? "." : "");
    });
  }
  var CMD_COMBO = { WP: "b12", WK: "b34", WL: "b13", WR: "b24", LPRK: "b14", RPLK: "b23", WPLK: "b123", WPRK: "b124", LPWK: "b134", RPWK: "b234", WPWK: "b1234", LP: "b1", RP: "b2", LK: "b3", RK: "b4" };
  var CMD_LABEL = { WL: "LP+LK", WR: "RP+RK" };
  var CMD_RE = /(WPWK|WPRK|WPLK|LPWK|RPWK|LPRK|RPLK|WP|WK|WL|WR|LP|RP|LK|RK)|([1-9])(\^?)|n|\./g;
  function btnLabel(tok) {
    var cls = CMD_COMBO[tok], lab = CMD_LABEL[tok] || tok, m = /^b([1-4]{2,4})$/.exec(cls);
    if (m && !/^W[PK]$/.test(lab)) lab = m[1].split("").map(function (n) { return BTN_NAME[n]; }).join("+");
    return lab;
  }
  function ctHtml(t) { return t ? '<span class="kt-ct">' + escHtml(t) + '</span>' : ""; }
  function cmdText(str) {
    var out = "", last = 0, m, prevEnd = -1, isLatin = function (ch) { return /[A-Za-z]/.test(ch || ""); };
    CMD_RE.lastIndex = 0;
    while ((m = CMD_RE.exec(str))) {
      var st = m.index, e = st + m[0].length, prev = str[st - 1] || "", next = str[e] || "";
      if (m[0] === ".") { if (prevEnd === st && /[A-Za-z1-9]/.test(next)) { out += ctHtml(str.slice(last, st)); last = e; } continue; }
      if (m[2]) { if (next && next.charCodeAt(0) > 127 && next !== "）" && next !== "】" && next !== "【") continue; if (/レベル$/.test(str.slice(0, st))) continue; }
      else if (m[0] === "n") { if (isLatin(prev) || isLatin(next)) continue; }
      out += ctHtml(str.slice(last, st)); last = e; prevEnd = e;
      if (m[1]) out += ciHtml(CMD_COMBO[m[1]], btnLabel(m[1]));
      else if (m[2]) { var d = m[2]; out += d === "5" ? ciHtml("nn", "n") : ciHtml((m[3] ? "h" : "d") + d, d + (m[3] ? "^" : "")); }
      else out += ciHtml("nn", "n");
    }
    return out + ctHtml(str.slice(last));
  }
  function stepHtml(p) {
    var sp = p.split(/([1-9]{1,4})(?=[右左入])|([1-9]n)(?=WP|WK|LP|RP|LK|RK)/);
    if (sp.length === 1) return cmdText(seqText(p));
    return sp.filter(Boolean).map(function (x) { return cmdText(seqText(x)); }).join("");
  }
  var MV_WORDS = "(?:左|右)横(?:移動|歩き)|バックステップ|バクステ|微歩き";
  var RECIPE_SPLIT = new RegExp("(\\s*[＞>→]\\s*|[～〜、，。・]|[✕×xX]\\s*\\d+|強[kKｋＫ]|前(?:ダッシュ|ﾀﾞｯｼｭ|だっしゅ)|立ち途中|ジャスト|ホールド|ヒートバーストキャンセル|[HＨ][BＢ][CＣ]|ヒートバースト|[HＨhｈ][BＢbｂ]|(?<![A-Za-z])(?:[HＨ][DＤ]|ヒートダッシュ)(?![A-Za-z])|(?<![A-Za-z])(?:[RＲ][AＡ]|レイジアーツ)(?![A-Za-z])|(?:左|右)横(?:移動|歩き)|バックステップ|バクステ|微歩き|\\s*[(（]\\s*[TtＴｔ]\\s*[)）]\\s*|[(（]\\s*ディレイ\\s*[)）])");
  var RECIPE_PAREN = new RegExp("[(（]\\s*(強[kKｋＫ]|前(?:ダッシュ|ﾀﾞｯｼｭ|だっしゅ)|立ち途中|ヒートバースト|ジャスト|ホールド|[HＨhｈ][BＢbｂ]|" + MV_WORDS + ")\\s*[)）]", "g");
  /* コンボ集の入力（例：強k＞6LP＞HB）→ アイコンの HTML */
  function recipe(str) {
    str = String(str == null ? "" : str);
    for (var prev = ""; prev !== str;) { prev = str; str = str.replace(RECIPE_PAREN, "$1"); }
    var out = "", first = true;
    str.split(RECIPE_SPLIT).forEach(function (p) {
      if (p === "" || p === undefined) return;
      if (/^\s*[＞>→]\s*$/.test(p)) { if (!first) out += sepHtml(); return; }
      first = false;
      if (/^強[kK]$/.test(p)) { out += capHtml("強k"); return; }
      if (/^\s*[(]\s*[Tt]\s*[)]\s*$/.test(p)) { out += capHtml("(T)"); return; }
      if (/^前(?:ダッシュ|ﾀﾞｯｼｭ|だっしゅ)$/.test(p)) { out += capHtml("前ダッシュ"); return; }
      if (p === "立ち途中" || p === "ジャスト" || p === "ホールド") { out += capHtml(p); return; }
      if (/^[(（]\s*ディレイ\s*[)）]$/.test(p)) { out += capHtml("(ディレイ)"); return; }
      if (/^(?:ヒートバーストキャンセル|[Hh][Bb][Cc])$/.test(p)) { out += capHtml("HBC"); return; }
      if (/^(?:ヒートバースト|[Hh][Bb])$/.test(p)) { out += capHtml("HB"); return; }
      if (/^(?:ヒートダッシュ|[Hh][Dd])$/.test(p)) { out += '<span class="hd">HD</span>'; return; }
      if (/^(?:レイジアーツ|[Rr][Aa])$/.test(p)) { out += '<span class="ra">RA</span>'; return; }
      if (/^(?:左|右)横(?:移動|歩き)$|^バックステップ$|^微歩き$/.test(p)) { out += capHtml(p); return; }
      if (p === "バクステ") { out += capHtml("バックステップ"); return; }
      if (/^(?:[～〜、，。・]|[✕×xX]\s*\d+)$/.test(p)) { out += ctHtml(p); return; }
      out += stepHtml(p);
    });
    return out;
  }
  function recipeHasIcon(html) { return /class="(?:ci |kt-cap )/.test(html); }

  /* ---------- 技表記（df+2, 1, 2 の形）→ 同じアイコン ---------- */
  var DIR_ARROW = { db: "↙", d: "↓", df: "↘", b: "←", n: "●", f: "→", ub: "↖", u: "↑", uf: "↗" };
  var DIR_NUM = { db: 1, d: 2, df: 3, b: 4, n: 5, f: 6, ub: 7, u: 8, uf: 9 };
  var NT_DIR = /^(?:(db|df|ub|uf|d|u|f|b|n|DB|DF|UB|UF|D|U|F|B|N)\+?)?([1-4](?:\+[1-4]){0,3})?$/;
  var NT_KW = /^(ws|fc|wr|ch|bt|ss|cd|rd|t!|ra|hd|hb|hs|jf)(?:\+?([1-4](?:\+[1-4]){0,3}))?$/i;
  function ntEnc(t) { return String(t).replace(/\+/g, "_").replace(/!/g, "x"); }
  function ntDec(t) { return String(t).replace(/_/g, "+"); }
  function ntBtn(t) {
    var ds = t.split("+").sort().join("");
    return ciHtml("b" + ds, t, ' data-kt-t="' + ntEnc(t) + '"');
  }
  function ntDir(t) {
    var low = t.toLowerCase(), hold = t === t.toUpperCase() && t !== t.toLowerCase(), n = DIR_NUM[low];
    return ciHtml(n === 5 ? "nn" : (hold ? "h" : "d") + n, t, ' data-kt-t="' + t + '"');
  }
  function ntKw(t) { var u = t.toUpperCase(); return '<span class="kt-nt kt-nt-k" data-kt-t="' + ntEnc(u) + '">' + escHtml(u) + '</span>'; }
  /* 1つの語 → HTML（技表記として読めないときは null） */
  function ntToken(w) {
    w = w.replace(/^([dDuU])\/([fFbB])/, "$1$2");
    var m = NT_KW.exec(w);
    if (m) return ntKw(m[1]) + (m[2] ? '<span class="kt-nt-s">+</span>' + ntBtn(m[2]) : "");
    m = NT_DIR.exec(w);
    if (m && (m[1] || m[2])) return (m[1] ? ntDir(m[1]) : "") + (m[2] ? ntBtn(m[2]) : "");
    return null;
  }
  /* 文字 → { html, known, total, strong, rich }。known = 技表記として読めた語の数 */
  function notation(text) {
    var s = String(text == null ? "" : text).normalize("NFKC"), parts = s.match(/\[|\]|\(|\)|[,>~*]|\s+|[^\s,>~*\[\]()]+/g) || [], out = "", known = 0, total = 0, strong = 0, rich = 0;
    parts.forEach(function (p) {
      if (/^\s+$/.test(p)) { out += " "; return; }
      if (/^[\[\]()*,>~]$/.test(p)) { out += '<span class="kt-nt-s">' + escHtml(p) + '</span>'; if (/[,>~]/.test(p)) strong++; return; }
      total++;
      var t = ntToken(p);
      if (t) { known++; if (!/^[1-4]$/.test(p)) { strong++; if (/[1-4]/.test(p) || /^(db|df|ub|uf)/i.test(p) || NT_KW.test(p)) rich++; } out += t; } else out += escHtml(p);
    });
    return { html: out, known: known, total: total, strong: strong, rich: rich };
  }
  /* 貼られた1行が、まるごと技表記かどうか */
  function looksLikeNotation(text) {
    var s = String(text || "").trim();
    if (!s || s.length > 240 || /[\n\r]/.test(s)) return false;
    var n = notation(s);
    return n.known === n.total && n.rich >= 1 && (n.total >= 2 || /[1-4]/.test(s));
  }
  var CAPCLS = /(^|\s)(kt-cap|kt-csep|kt-ct|kk|hb|hd|ra|kt-pill)(\s|$)/, ICON_CLS = /(^|\s)ci(\s|$)/;
  /* 印・アイコン → 元の文字（df+2 の形で書いたものは、その形に戻す） */
  function notationText(el) {
    var out = "", lastDir = false;
    (function walk(n) {
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) { out += c.nodeValue; lastDir = false; }
        else if (c.nodeType === 1) {
          var t = c.getAttribute && c.getAttribute("data-kt-t"), cl = c.getAttribute("class") || "";
          if (t && (/(^|\s)kt-nt(\s|$)/.test(cl) || ICON_CLS.test(cl))) {
            var isK = /(^|\s)kt-nt-k(\s|$)/.test(cl), dec = ntDec(isK ? t.replace(/x$/, "!") : t), isBtn = /^[1-4](\+[1-4])*$/.test(dec);
            if (isBtn && lastDir) out += "+";
            out += dec; lastDir = !isBtn && !isK;
          } else if (ICON_CLS.test(cl) || CAPCLS.test(cl)) { out += c.textContent; lastDir = false; }
          else walk(c);
        }
      }
    })(el);
    return out.replace(/\u200b/g, "").replace(/\s+/g, " ").trim();
  }
  /* アイコンを画像（PNG）にする。画面の見た目と同じ画像・色で描く */
  var NT_COL = { "1": "#5aa8ff", "2": "#ff7a8a", "3": "#6fd39a", "4": "#ffc857" };
  function loadImg(url) { return new Promise(function (res) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = url; }); }
  function notationPNG(el, o) {
    o = o || {};
    var H = 46, GAP = 8, PAD = 20, MAXW = 1100, ctx = document.createElement("canvas").getContext("2d"), items = [];
    ctx.font = "700 24px sans-serif";
    (function walk(n) {
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) { var tx = c.nodeValue.replace(/\s+/g, " "); if (tx.trim()) items.push({ k: "t", s: tx.trim() }); else if (items.length) items.push({ k: "sp" }); }
        else if (c.nodeType === 1) {
          var t = c.getAttribute("data-kt-t"), cl = c.getAttribute("class") || "";
          if (ICON_CLS.test(cl)) { var bg = (getComputedStyle(c).backgroundImage || "").match(/url\(["']?([^"')]+)["']?\)/); items.push({ k: "img", url: bg ? bg[1] : "", s: c.textContent }); }
          else if (/(^|\s)(kt-cap|kk|hb|hd|ra)(\s|$)/.test(cl)) items.push({ k: "cap", s: c.textContent.trim(), col: getComputedStyle(c).color });
          else if (/(^|\s)(kt-csep)(\s|$)/.test(cl)) items.push({ k: "s", s: c.textContent });
          else if (/(^|\s)kt-pill(\s|$)/.test(cl)) items.push({ k: "cap", s: c.textContent.trim(), col: getComputedStyle(c).color });
          else if (t && /(^|\s)kt-nt(\s|$)/.test(cl)) {
            var dec = ntDec(t);
            if (/kt-nt-d/.test(cl)) items.push({ k: "d", s: c.textContent, hold: /kt-nt-h/.test(cl) });
            else if (/kt-nt-k/.test(cl)) items.push({ k: "k", s: c.textContent });
            else items.push({ k: "b", s: dec, multi: dec.indexOf("+") >= 0 });
          } else if (/(^|\s)(kt-nt-s|kt-ct)(\s|$)/.test(cl)) items.push({ k: "s", s: c.textContent });
          else walk(c);
        }
      }
    })(el);
    return Promise.all(items.map(function (it) { return it.k === "img" && it.url ? loadImg(it.url).then(function (im) { it.im = im; }) : null; })).then(function () {
      items.forEach(function (it) {
        if (it.k === "img") it.w = H;
        else if (it.k === "d") it.w = H; else if (it.k === "b") it.w = it.multi ? Math.max(H, ctx.measureText(it.s).width + 26) : H;
        else if (it.k === "k" || it.k === "cap") it.w = ctx.measureText(it.s).width * 0.85 + 30; else if (it.k === "sp") it.w = 8; else it.w = ctx.measureText(it.s).width + 4;
      });
      var rows = [[]], x = 0;
      items.forEach(function (it) { if (x + it.w > MAXW - PAD * 2 && rows[rows.length - 1].length) { rows.push([]); x = 0; } rows[rows.length - 1].push(it); x += it.w + GAP; });
      var width = Math.min(MAXW, Math.max.apply(null, rows.map(function (r) { return r.reduce(function (a, it) { return a + it.w + GAP; }, 0); })) + PAD * 2), height = rows.length * (H + 14) + PAD * 2 - 14;
      var cv = document.createElement("canvas"); cv.width = Math.ceil(width) * 2; cv.height = Math.ceil(height) * 2; var g = cv.getContext("2d"); g.scale(2, 2);
      if (!o.transparent) { g.fillStyle = "#14151f"; g.fillRect(0, 0, width, height); }
      g.textBaseline = "middle"; g.textAlign = "center"; g.font = "700 24px sans-serif";
      function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
      rows.forEach(function (row, ri) {
        var cx = PAD, cy = PAD + ri * (H + 14) + H / 2;
        row.forEach(function (it) {
          if (it.k === "img") { if (it.im) g.drawImage(it.im, cx, cy - H / 2, H, H); else { g.fillStyle = "#c9cbe6"; g.fillText(it.s, cx + H / 2, cy + 1); } }
          else if (it.k === "cap") { rr(cx, cy - H / 2 + 6, it.w, H - 12, (H - 12) / 2); g.fillStyle = "rgba(255,255,255,0.06)"; g.fill(); g.strokeStyle = it.col || "#f2c14e"; g.lineWidth = 2; g.stroke(); g.fillStyle = it.col || "#f2c14e"; g.font = "700 20px sans-serif"; g.fillText(it.s, cx + it.w / 2, cy + 1); g.font = "700 24px sans-serif"; }
          else if (it.k === "d") { rr(cx, cy - H / 2, H, H, 10); g.fillStyle = it.hold ? "#f2c14e" : "#2a2d3d"; g.fill(); g.strokeStyle = "#4a4f7c"; g.lineWidth = 2; g.stroke(); g.fillStyle = it.hold ? "#1a1330" : "#e9eaf4"; g.fillText(it.s, cx + H / 2, cy + 1); }
          else if (it.k === "b") {
            if (it.multi) { rr(cx, cy - H / 2, it.w, H, H / 2); g.fillStyle = "#2a2d3d"; g.fill(); g.strokeStyle = "#8a8fc0"; g.lineWidth = 2; g.stroke(); g.fillStyle = "#e9eaf4"; g.fillText(it.s, cx + it.w / 2, cy + 1); }
            else { g.beginPath(); g.arc(cx + H / 2, cy, H / 2, 0, Math.PI * 2); g.fillStyle = NT_COL[it.s] || "#8a8fc0"; g.fill(); g.fillStyle = "#14110a"; g.fillText(it.s, cx + H / 2, cy + 1); }
          }
          else if (it.k === "k") { rr(cx, cy - H / 2 + 4, it.w, H - 8, 8); g.strokeStyle = "#f2c14e"; g.lineWidth = 2; g.stroke(); g.fillStyle = "#f2c14e"; g.font = "700 20px sans-serif"; g.fillText(it.s, cx + it.w / 2, cy + 1); g.font = "700 24px sans-serif"; }
          else if (it.k !== "sp") { g.fillStyle = "#c9cbe6"; g.fillText(it.s, cx + it.w / 2, cy + 1); }
          cx += it.w + GAP;
        });
      });
      return new Promise(function (res, rej) { cv.toBlob(function (b) { b ? res(b) : rej(new Error("画像にできませんでした")); }, "image/png"); });
    });
  }

  /* ---------- 用語の説明（CH・WS など）：文字のところに、マウスを乗せる／触ると説明が出る ---------- */
  var GLOSS = {
    "CH": "カウンターヒット。相手の技の出がかりなどに当てた状態です。",
    "WS": "しゃがみから立ち上がる途中に出す技です。",
    "FC": "フルクラウチ。しゃがんだ姿勢のまま出す技です。",
    "WR": "走っている途中に出す技です。",
    "BT": "背中を向けた状態です。",
    "T!": "トルネード。相手を回転させて、コンボをつなげられる状態です。",
    "HD": "ヒートダッシュ。",
    "HB": "ヒートバースト。",
    "HS": "ヒートスマッシュ。",
    "RA": "レイジアーツ。"
  };
  var GL_RE = /(^|[^A-Za-z0-9_!])(CH|WS|FC|WR|BT|T!|HD|HB|HS|RA)(?![A-Za-z0-9])/g;
  function glossary(root) {
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      if (!n.nodeValue || n.nodeValue.length < 2) return NodeFilter.FILTER_REJECT;
      for (var p = n.parentNode; p && p !== root; p = p.parentNode) { if (p.nodeType === 1 && (/^(A|PRE|CODE|SCRIPT|STYLE|SUMMARY)$/.test(p.tagName) || /(^|\s)(kt-gl|kt-nt|kt-nt-s)(\s|$)/.test(p.getAttribute("class") || ""))) return NodeFilter.FILTER_REJECT; }
      GL_RE.lastIndex = 0; return GL_RE.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    } }), list = [], n;
    while ((n = tw.nextNode())) list.push(n);
    var seen = {};
    list.forEach(function (node) {
      var s = node.nodeValue, frag = document.createDocumentFragment(), last = 0, m, hit = false; GL_RE.lastIndex = 0;
      while ((m = GL_RE.exec(s))) {
        if (seen[m[2]]) continue;                       // 説明は、各用語の最初の 1 回だけ（点線だらけにしない）
        seen[m[2]] = 1; hit = true;
        var start = m.index + m[1].length;
        if (start > last) frag.appendChild(document.createTextNode(s.slice(last, start)));
        var sp = document.createElement("span"); sp.className = "kt-gl"; sp.setAttribute("data-tip", GLOSS[m[2]]); sp.setAttribute("tabindex", "0"); sp.textContent = m[2]; frag.appendChild(sp);
        last = start + m[2].length;
      }
      if (!hit) return;
      if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
    /* 印（CH など）と、既存のカプセル（HD・HB・RA）には、下線なしで説明だけつける */
    root.querySelectorAll(".kt-nt-k,.hb,.hd,.ra,.kt-cap-hb").forEach(function (e) {
      if (e.getAttribute("data-tip")) return;
      var t = e.textContent.trim().toUpperCase(); if (GLOSS[t]) { e.setAttribute("data-tip", GLOSS[t]); e.classList.add("kt-tipc"); e.setAttribute("tabindex", "0"); }
    });
  }

  window.PTKaitaiCore = { recipe: recipe, recipeHasIcon: recipeHasIcon, capHtml: capHtml, ciHtml: ciHtml, sepHtml: sepHtml, CAPS: CAPS, notation: notation, looksLikeNotation: looksLikeNotation, notationText: notationText, notationPNG: notationPNG, glossary: glossary, GLOSS: GLOSS, API: API, sanitize: sanitize, render: render, headings: headings, cleanStyle: cleanStyle, fixImages: fixImages, imageSrc: imageSrc, wireVideos: wireVideos, fileSrc: fileSrc, fullSrc: fullSrc, YT_ID: YT_ID,
    ytParse: function (s) {
      s = String(s == null ? "" : s).trim(); if (!s || s.length > 300 || /\s/.test(s)) return null;
      if (YT_ID.test(s)) return { id: s, start: 0 };
      var u; try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : "https://" + s); } catch (_) { return null; }
      var h = u.hostname.toLowerCase().replace(/^(?:www|m|music)\./, ""), p = u.pathname.split("/").filter(Boolean), id = "";
      if (h === "youtu.be") id = p[0] || "";
      else if (h === "youtube.com" || h === "youtube-nocookie.com") { if (p[0] === "watch") id = u.searchParams.get("v") || ""; else if (["embed", "shorts", "live", "v"].indexOf(p[0]) >= 0) id = p[1] || ""; } else return null;
      if (!YT_ID.test(id)) return null;
      var t = u.searchParams.get("t") || u.searchParams.get("start") || (/[#&]t=([^&]+)/.exec(u.hash || "") || [])[1] || "", sec = 0;
      if (/^\d+$/.test(t)) sec = +t; else { var m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t); if (m && (m[1] || m[2] || m[3])) sec = (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); }
      return { id: id, start: Math.min(sec, 43199) };
    } };
})();
