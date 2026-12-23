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
  var FILE_RE = /^(?:https:\/\/[A-Za-z0-9.-]+)?\/api\/v1\/kaitai\/file\/([0-9a-f]{64})$/;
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
  function fileSrc(v) { var m = FILE_RE.exec(String(v || "").trim()); return m ? "/api/v1/kaitai/file/" + m[1] : ""; }
  function fullSrc(path) { return API + path; }

  /* 文字列の HTML → 無害化した DocumentFragment */
  function sanitize(html, doc) {
    doc = doc || document;
    var parsed = new DOMParser().parseFromString("<!doctype html><body>" + String(html || ""), "text/html");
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
            if (name === "href") { if (HREF_RE.test(val.trim())) { el.setAttribute("href", val.trim()); if (/^https?:/i.test(val.trim())) { el.setAttribute("target", "_blank"); el.setAttribute("rel", "noopener noreferrer nofollow"); } } }
            else if (name === "src") { var f = fileSrc(val); if (f) el.setAttribute("src", f); }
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
    })(parsed.body, frag, 0);
    return frag;
  }

  /* 画像の置き場所を、API の場所に直す（保存されているのは /api/v1/kaitai/file/指紋 だけ） */
  function fixImages(root) {
    root.querySelectorAll("img").forEach(function (im) {
      var s = im.getAttribute("src") || "";
      if (s.charAt(0) === "/") { im.setAttribute("src", fullSrc(s)); }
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
    root.appendChild(sanitize(html));
    fixImages(root);
    if (!opts.editing) wireVideos(root);
    return headings(root);
  }
  window.PTKaitaiCore = { API: API, sanitize: sanitize, render: render, headings: headings, cleanStyle: cleanStyle, fixImages: fixImages, wireVideos: wireVideos, fileSrc: fileSrc, fullSrc: fullSrc, YT_ID: YT_ID,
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
