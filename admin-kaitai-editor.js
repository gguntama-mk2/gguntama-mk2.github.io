/* PROJECT T 管理者ページ：解体新書のエディター（本文を書く部分）。公開ページには入れない（管理者ページだけで読み込む）
   3 つのモード
   - 書くモード：そのまま文字を打つ。選んだ文字に装飾（太字・色・文字の大きさ・リンク）、「/」で部品を入れる。画像は貼り付け・ドラッグ・取り込み
   - レイアウトモード（エディターモード）：部品（ブロック）をクリックで選び、ドラッグで並べ替え・段組みに入れる・幅や位置を右の設定で変える。
     自由配置の枠（キャンバス）では、画像や文字を好きな位置へドラッグし、角で大きさを変える
   - HTML モード：HTML をそのまま書く（右に見た目を同時表示）
   本文は保存前にサーバーが無害化する（許可した部品と見た目だけが残る）。ここでも同じ許可リストで表示する */
(function () {
  "use strict";
  var Core = window.PTKaitaiCore;
  var API = Core.API;
  function h(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "text") e.textContent = v; else if (k === "class") e.className = v; else if (k === "html") e.innerHTML = v;
      else if (k === "on") Object.keys(v).forEach(function (ev) { e.addEventListener(ev, v[ev]); });
      else e.setAttribute(k, v === true ? "" : v);
    });
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null) continue; e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); }
    return e;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function round(v, n) { var m = Math.pow(10, n || 1); return Math.round(v * m) / m; }

  /* ---------- 部品（ブロック）の見本 ---------- */
  var IMG_PATH = /^\/api\/v1\/kaitai\/file\//;
  var CALLOUT_STYLES = [["", "従来（左に色の帯）"], ["kt-cs1", "案1　上と下の細い線"], ["kt-cs2", "案2　金属板（切り欠きとネジ点）"], ["kt-cs3", "案3　対角の角かっこ"], ["kt-cs4", "案4　枠の上に乗る名札"], ["kt-cs5", "案5　二重の枠"], ["kt-cs6", "案6　上に帯の見出し"], ["kt-cs7", "案7　切り欠きの小さな印"], ["kt-cs8", "案8　斜めの地模様"], ["kt-cs9", "案9　面取りした板"], ["kt-cs10", "案10　線だけ（背景なし）"]];
  var CALLOUTS = [["info", "情報（青）"], ["tip", "ポイント（緑）"], ["warn", "注意（橙）"], ["danger", "危険（赤）"], ["gold", "強調（金）"]];
  function NT(t) { return Core.notation(t).html; }
  var CHARCARD =
    '<div class="kt-bg-panel"><h2>キャラクター名　概要カード</h2><p class="kt-lead">このキャラクターを、ひとことで書きます。</p>' +
    '<div class="kt-cols"><div class="kt-col"><h3>強み</h3><ul><li>強み 1</li><li>強み 2</li></ul></div><div class="kt-col"><h3>弱み</h3><ul><li>弱み 1</li><li>弱み 2</li></ul></div></div>' +
    '<h3>主力技</h3><table><thead><tr><th>技</th><th>表記</th><th>発生</th><th>使いどころ</th></tr></thead><tbody>' +
    '<tr><td>技名</td><td>' + NT('df+2') + '</td><td>15F</td><td>ここに使いどころ</td></tr>' +
    '<tr><td>技名</td><td>' + NT('f+3') + '</td><td>13F</td><td>ここに使いどころ</td></tr>' +
    '<tr><td>技名</td><td>' + NT('1, 2') + '</td><td>10F</td><td>ここに使いどころ</td></tr></tbody></table>' +
    '<h3>確定反撃</h3><table><thead><tr><th>相手の技が</th><th>反撃</th><th>メモ</th></tr></thead><tbody>' +
    '<tr><td>-10F</td><td>' + NT('1, 2') + '</td><td>　</td></tr><tr><td>-13F</td><td>' + NT('df+2') + '</td><td>　</td></tr><tr><td>-15F</td><td>' + NT('d+1+2') + '</td><td>　</td></tr></tbody></table>' +
    '<h3>基本コンボ</h3><p class="kt-notation">' + NT('df+2, 1, 2') + '</p><p class="kt-notation">' + NT('f+3, db+4, 1+2') + '</p>' +
    '<details class="kt-callout kt-info kt-fold"><summary>対策のポイント（押すと開きます）</summary><p>このキャラクターと戦うときに気をつけることを書きます。</p></details></div>';
  var TEMPLATES = {
    guide: { label: "キャラクター攻略の型", html:
      '<p class="kt-lead">このキャラクターの特徴を、ひとことで書きます。</p>' +
      '<div class="kt-callout kt-tip"><strong>このキャラクターの強み</strong><ul><li>強み 1</li><li>強み 2</li></ul></div>' +
      '<div class="kt-callout kt-warn"><strong>このキャラクターの弱み</strong><ul><li>弱み 1</li><li>弱み 2</li></ul></div>' +
      '<h2>主力技</h2><table><thead><tr><th>技</th><th>コマンド</th><th>使いどころ</th></tr></thead><tbody><tr><td>技名</td><td>LP</td><td>ここに使いどころ</td></tr><tr><td>技名</td><td>RP</td><td>ここに使いどころ</td></tr></tbody></table>' +
      '<h2>コンボ</h2><h3>基本のコンボ</h3><p><span class="kk">強k</span>＞<span class="hd">HD</span>＞<span class="ra">RA</span></p><p>解説を書きます。</p>' +
      '<h2>立ち回り</h2><p>立ち回りの考え方を書きます。</p><div class="kt-video" data-yt="dQw4w9WgXcQ" data-start="0">動画の説明</div>' +
      '<h2>対策</h2><p>このキャラクターと戦うときの注意点を書きます。</p>' },
    simple: { label: "かんたんな記事", html: '<p>ここから書き始めます。</p><h2>見出し</h2><p>本文を書きます。</p>' },
    video: { label: "動画解説の型", html: '<h2>動画で見る</h2><div class="kt-video" data-yt="dQw4w9WgXcQ" data-start="0">動画の説明</div><h2>ポイント</h2><ol><li>1つめ</li><li>2つめ</li><li>3つめ</li></ol>' },
    combo: { label: "コンボ集（表で並べる）", html:
      '<p class="kt-lead">よく使うコンボを、状況ごとの表にまとめます。</p>' +
      '<h2>基本のコンボ</h2><table><thead><tr><th>コンボ</th><th>ダメージ</th><th>使う場面</th></tr></thead><tbody>' +
      '<tr><td><span class="kk">強k</span>＞<span class="hd">HD</span></td><td>00</td><td>ここに使う場面</td></tr>' +
      '<tr><td><span class="hb">HB</span>＞<span class="ra">RA</span></td><td>00</td><td>ここに使う場面</td></tr>' +
      '<tr><td><br></td><td><br></td><td><br></td></tr></tbody></table>' +
      '<h2>壁際のコンボ</h2><table><thead><tr><th>コンボ</th><th>ダメージ</th><th>使う場面</th></tr></thead><tbody><tr><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></tbody></table>' +
      '<div class="kt-callout kt-tip"><strong>練習のコツ</strong><p>最初は短いコンボから、安定して出せるようにします。</p></div>' },
    matchup: { label: "対策ページ（注意と狙い目を左右に）", html:
      '<p class="kt-lead">このキャラクターと戦うときの考え方を、ひとことで書きます。</p>' +
      '<div class="kt-cols"><div class="kt-col"><div class="kt-callout kt-danger"><strong>注意する技</strong><ul><li>技名：ここに対処</li><li>技名：ここに対処</li></ul></div></div>' +
      '<div class="kt-col"><div class="kt-callout kt-tip"><strong>狙いたい場面</strong><ul><li>場面：ここに狙い</li><li>場面：ここに狙い</li></ul></div></div></div>' +
      '<h2>立ち回りの流れ</h2><ol><li>序盤：</li><li>中盤：</li><li>終盤：</li></ol>' +
      '<h2>確定反撃</h2><p>相手の技と、返す技を書きます。</p>' +
      '<details><summary>よくある失敗（押すと開きます）</summary><p>ここに書きます。</p></details>' },
    steps: { label: "初心者向け（手順を順番に）", html:
      '<p class="kt-lead">はじめて使う人が、順番に覚えるための記事です。</p>' +
      '<h2>STEP 1　まず覚える技</h2><p>最初に覚える技を 2〜3 個だけ選びます。</p>' +
      '<h2>STEP 2　基本のコンボ</h2><p><span class="kk">強k</span>＞<span class="hd">HD</span></p>' +
      '<div class="kt-callout kt-info"><strong>ここまでできれば十分</strong><p>まずはこの 2 つで対戦してみます。</p></div>' +
      '<h2>STEP 3　立ち回り</h2><p>間合いと、使う技を書きます。</p>' +
      '<h2>STEP 4　やってはいけないこと</h2><ul><li>ここに書きます</li><li>ここに書きます</li></ul>' +
      '<h2>STEP 5　次に覚えること</h2><p>ここに書きます。</p>' },
    movecards: { label: "技解説（3つのカード）", html:
      '<p class="kt-lead">主力技を、カードで 3 つずつ紹介します。</p>' +
      '<div class="kt-cols kt-c3"><div class="kt-col"><div class="kt-bg-panel"><h3>技名</h3><p><span class="kt-pill kt-p-gold">コマンド</span></p><p>どんな技か、いつ使うかを書きます。</p></div></div>' +
      '<div class="kt-col"><div class="kt-bg-panel"><h3>技名</h3><p><span class="kt-pill kt-p-gold">コマンド</span></p><p>どんな技か、いつ使うかを書きます。</p></div></div>' +
      '<div class="kt-col"><div class="kt-bg-panel"><h3>技名</h3><p><span class="kt-pill kt-p-gold">コマンド</span></p><p>どんな技か、いつ使うかを書きます。</p></div></div></div>' +
      '<div class="kt-cols kt-c3"><div class="kt-col"><div class="kt-bg-panel"><h3>技名</h3><p><span class="kt-pill kt-p-gold">コマンド</span></p><p>どんな技か、いつ使うかを書きます。</p></div></div>' +
      '<div class="kt-col"><div class="kt-bg-panel"><h3>技名</h3><p><span class="kt-pill kt-p-gold">コマンド</span></p><p>どんな技か、いつ使うかを書きます。</p></div></div>' +
      '<div class="kt-col"><div class="kt-bg-panel"><h3>技名</h3><p><span class="kt-pill kt-p-gold">コマンド</span></p><p>どんな技か、いつ使うかを書きます。</p></div></div></div>' },
    framedata: { label: "技データ表（発生・ガードなど）", html:
      '<p class="kt-lead">技ごとの数字を、一覧にしてまとめます。</p>' +
      '<table><thead><tr><th>技名</th><th>コマンド</th><th>発生</th><th>ガード</th><th>メモ</th></tr></thead><tbody>' +
      '<tr><td><br></td><td><br></td><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td><td><br></td><td><br></td></tr></tbody></table>' +
      '<p class="kt-note">数字は調べた時点のものです。更新があれば書き直します。</p>' +
      '<div class="kt-callout kt-info"><strong>見方</strong><p>発生は「押してから当たるまで」、ガードは「ガードされたあとの有利・不利」です。</p></div>' },
    lesson: { label: "動画レッスン（動画＋解説＋時間表）", html:
      '<div class="kt-video" data-yt="dQw4w9WgXcQ" data-start="0">動画の説明</div>' +
      '<div class="kt-cols kt-c21"><div class="kt-col"><h2>この動画でわかること</h2><p>動画の内容を、短く書きます。</p></div>' +
      '<div class="kt-col"><div class="kt-bg-panel"><h4>ポイント</h4><ul><li>1つめ</li><li>2つめ</li><li>3つめ</li></ul></div></div></div>' +
      '<h2>時間ごとの内容</h2><table><thead><tr><th>時間</th><th>内容</th></tr></thead><tbody><tr><td>0:00</td><td>はじめに</td></tr><tr><td>1:00</td><td><br></td></tr><tr><td>2:00</td><td><br></td></tr></tbody></table>' },
    faq: { label: "Q&A（折りたたみ）", html:
      '<p class="kt-lead">よくある質問に、ひとつずつ答えます。</p>' +
      '<details open><summary>Q1　質問をここに書きます</summary><p>答えをここに書きます。</p></details>' +
      '<details><summary>Q2　質問をここに書きます</summary><p>答えをここに書きます。</p></details>' +
      '<details><summary>Q3　質問をここに書きます</summary><p>答えをここに書きます。</p></details>' +
      '<details><summary>Q4　質問をここに書きます</summary><p>答えをここに書きます。</p></details>' +
      '<details><summary>Q5　質問をここに書きます</summary><p>答えをここに書きます。</p></details>' },
    poster: { label: "一枚絵のまとめ（自由配置）", html:
      '<p class="kt-center kt-note">好きな場所に、画像や文字を置けます（レイアウトモード）。</p>' +
      '<div class="kt-canvas" style="aspect-ratio:16 / 9"><div class="kt-item kt-label" style="left:5%;top:8%;width:40%"><h2>タイトル</h2></div>' +
      '<div class="kt-item kt-label" style="left:5%;top:38%;width:38%"><p>ここに説明を書きます。</p></div>' +
      '<div class="kt-item kt-label" style="left:55%;top:12%;width:38%"><div class="kt-bg-panel"><p>ここに画像か、ひと言を置きます。</p></div></div></div>' +
      '<p class="kt-note">下に補足を書きます。</p>' },
    compare: { label: "比べて選ぶ（A と B）", html:
      '<p class="kt-lead">2 つの選択肢を比べて、どちらを使うかを書きます。</p>' +
      '<div class="kt-cols"><div class="kt-col"><div class="kt-bg-panel"><h3>A　名前</h3><ul><li>良いところ</li><li>良いところ</li></ul><p class="kt-note">弱いところを書きます。</p></div></div>' +
      '<div class="kt-col"><div class="kt-bg-panel"><h3>B　名前</h3><ul><li>良いところ</li><li>良いところ</li></ul><p class="kt-note">弱いところを書きます。</p></div></div></div>' +
      '<table><thead><tr><th>項目</th><th>A</th><th>B</th></tr></thead><tbody><tr><td>手軽さ</td><td><br></td><td><br></td></tr><tr><td>ダメージ</td><td><br></td><td><br></td></tr><tr><td>安定度</td><td><br></td><td><br></td></tr></tbody></table>' +
      '<div class="kt-callout kt-gold"><strong>おすすめ</strong><p>こういう人は A、こういう人は B。</p></div>' },
    patch: { label: "調整・変更点のまとめ", html:
      '<p class="kt-lead">今回の調整で何が変わったかを、まとめます。</p>' +
      '<h2>強くなった点</h2><div class="kt-callout kt-tip"><ul><li>変更の内容</li><li>変更の内容</li></ul></div>' +
      '<h2>弱くなった点</h2><div class="kt-callout kt-warn"><ul><li>変更の内容</li><li>変更の内容</li></ul></div>' +
      '<h2>変わらなかった点</h2><ul><li>ここに書きます</li></ul>' +
      '<h2>これからの使い方</h2><p>調整後の考え方を書きます。</p><p class="kt-note">更新日：</p>' }
  };
  TEMPLATES.charcard = { label: "キャラ概要カード（1枚にまとめる）", html: CHARCARD };
  var PILLS = [["blue", "青"], ["pink", "桃"], ["green", "緑"], ["purple", "紫"], ["gold", "金"], ["red", "赤"], ["gray", "灰"]];
  function comboHtml(text) { return Core.recipe(text); }
  var BLOCKS = [
    { id: "p", g: "文章", label: "段落", html: "<p><br></p>" },
    { id: "h2", g: "文章", label: "大見出し", html: "<h2>見出し</h2>" },
    { id: "h3", g: "文章", label: "中見出し", html: "<h3>見出し</h3>" },
    { id: "h4", g: "文章", label: "小見出し", html: "<h4>見出し</h4>" },
    { id: "lead", g: "文章", label: "リード文", html: '<p class="kt-lead">ここに導入の文章を書きます。</p>' },
    { id: "ul", g: "文章", label: "箇条書き", html: "<ul><li>項目</li><li>項目</li></ul>" },
    { id: "ol", g: "文章", label: "番号つき", html: "<ol><li>項目</li><li>項目</li></ol>" },
    { id: "quote", g: "文章", label: "引用", html: "<blockquote><p>引用文</p></blockquote>" },
    { id: "hr", g: "文章", label: "区切り線", html: "<hr>" },
    { id: "sp", g: "文章", label: "空き", html: '<div class="kt-sp"></div>' },
    { id: "combo", g: "攻略", label: "コンボ表記", ask: "combo" },
    { id: "notation", g: "攻略", label: "技表記（アイコン）", ask: "notation" },
    { id: "charcard", g: "攻略", label: "キャラ概要カード", html: CHARCARD },
    { id: "table", g: "攻略", label: "表", ask: "table", snip: '<table><thead><tr><th>項目</th><th>内容</th><th>メモ</th></tr></thead><tbody><tr><td>　</td><td>　</td><td>　</td></tr><tr><td>　</td><td>　</td><td>　</td></tr></tbody></table>' },
    { id: "video", g: "攻略", label: "YouTube 動画", ask: "video" },
    { id: "acc", g: "攻略", label: "折りたたみ", html: "<details><summary>見出し（押すと開きます）</summary><p>中身を書きます。</p></details>" },
    { id: "btn", g: "攻略", label: "ボタン風リンク", ask: "btn" }
  ].concat(CALLOUTS.map(function (c) { return { id: "callout-" + c[0], g: "囲み", label: c[1], html: '<div class="kt-callout kt-' + c[0] + '"><strong>見出し</strong><p>ここに文章を書きます。</p></div>' }; })).concat([
    { id: "callout-fold", g: "囲み", label: "折りたたみ式の囲み", html: '<details class="kt-callout kt-info kt-fold" open><summary>見出し（押すと開閉します）</summary><p>ここに文章を書きます。</p></details>' }
  ]).concat([
    { id: "cols2", g: "レイアウト", label: "2 段組み", html: '<div class="kt-cols"><div class="kt-col"><p>左の列</p></div><div class="kt-col"><p>右の列</p></div></div>' },
    { id: "cols3", g: "レイアウト", label: "3 段組み", html: '<div class="kt-cols kt-c3"><div class="kt-col"><p>列 1</p></div><div class="kt-col"><p>列 2</p></div><div class="kt-col"><p>列 3</p></div></div>' },
    { id: "cols21", g: "レイアウト", label: "2:1 の段組み", html: '<div class="kt-cols kt-c21"><div class="kt-col"><p>広い列</p></div><div class="kt-col"><p>狭い列</p></div></div>' },
    { id: "cols12", g: "レイアウト", label: "1:2 の段組み", html: '<div class="kt-cols kt-c12"><div class="kt-col"><p>狭い列</p></div><div class="kt-col"><p>広い列</p></div></div>' },
    { id: "canvas", g: "レイアウト", label: "自由配置の枠", html: '<div class="kt-canvas" style="aspect-ratio:16 / 9"><div class="kt-item kt-label" style="left:6%;top:8%;width:34%"><p>ここに文字</p></div></div>' },
    { id: "panel", g: "レイアウト", label: "背景つきの枠", html: '<div class="kt-bg-panel"><p>枠の中に書きます。</p></div>' },
    { id: "image", g: "画像", label: "画像を取り込む", ask: "image" }
  ]);
  var INLINE_PILLS = PILLS;

  var BLK = { P: 1, H2: 1, H3: 1, H4: 1, UL: 1, OL: 1, BLOCKQUOTE: 1, HR: 1, TABLE: 1, FIGURE: 1, DETAILS: 1, PRE: 1, DIV: 1, IMG: 1 };

  function create(host, opts) {
    opts = opts || {};
    var S = { mode: "write", sel: null, undo: [], redo: [], width: "wide", lastHtml: "", changeTimer: 0, drag: null, library: [], recent: "" };
    var doc = h("div", { class: "kt-body kte-doc", contenteditable: "true", spellcheck: "false", "aria-label": "本文" });
    var overlay = h("div", { class: "kte-ovl", "aria-hidden": "true" });
    var paper = h("div", { class: "kte-paper" }, doc, overlay);
    var stage = h("div", { class: "kte-stage" }, paper);
    var code = h("textarea", { class: "kte-code", spellcheck: "false", wrap: "off", "aria-label": "HTML" });
    var codePrev = h("div", { class: "kt-body kte-codeprev" });
    var codeWrap = h("div", { class: "kte-codewrap", hidden: true }, h("div", { class: "kte-codecol" }, code), h("div", { class: "kte-prevcol" }, codePrev));
    var bubble = h("div", { class: "kte-bubble", hidden: true, role: "toolbar", "aria-label": "文字の装飾" });
    var slash = h("div", { class: "kte-slash", hidden: true, role: "listbox" });
    var drop = h("div", { class: "kte-dropline", hidden: true });
    var bar = h("div", { class: "kte-bar", role: "toolbar", "aria-label": "エディター" });
    var modebar = h("div", { class: "kte-modes", role: "tablist" });
    var fmtbar = h("div", { class: "kte-fmt" });
    var info = h("div", { class: "kte-info" });
    var side = h("aside", { class: "kte-side" });
    var layoutbar = h("div", { class: "kte-lbar", hidden: true });
    var main = h("div", { class: "kte-main" }, h("div", { class: "kte-center" }, layoutbar, stage, codeWrap), side);
    var root = h("div", { class: "kte", "data-mode": "write", "data-width": "wide" }, bar, main, bubble, slash, drop);
    host.replaceChildren(root);

    /* ---------- 基本の出し入れ ---------- */
    function setHTML(html) {
      Core.render(doc, html, { editing: true });
      if (!doc.firstChild) doc.innerHTML = "<p><br></p>";
      prepEditable(); doc.toggleAttribute("data-empty", !doc.textContent.trim() && !doc.querySelector("img,hr,table,.kt-video,.kt-canvas"));
      S.sel = null; S.lastHtml = getHTML(); S.undo = [S.lastHtml]; S.redo = [];
      code.value = pretty(S.lastHtml); refreshSide();
    }
    var INLINE_TAG = /^(B|I|U|S|STRONG|EM|SPAN|A|BR|MARK|SMALL|SUB|SUP|CODE|FONT)$/;
    function tidyRoot() {
      // 書きはじめの文字が直接 doc に入ったとき、段落で包む。空のときは空の段落を1つ置く
      if (!doc.firstChild) { doc.innerHTML = "<p><br></p>"; placeCaret(doc.firstChild); }
      else {
        var loose = Array.prototype.filter.call(doc.childNodes, function (n) { return (n.nodeType === 3 && n.nodeValue.trim()) || (n.nodeType === 1 && INLINE_TAG.test(n.tagName)); });
        if (loose.length) {
          var sel = window.getSelection(), keep = sel.rangeCount && doc.contains(sel.anchorNode) ? { n: sel.anchorNode, o: sel.anchorOffset } : null;
          var run = null;
          Array.prototype.slice.call(doc.childNodes).forEach(function (n) {
            var inl = (n.nodeType === 3 && (n.nodeValue.trim() || run)) || (n.nodeType === 1 && INLINE_TAG.test(n.tagName));
            if (inl) { if (!run) { run = document.createElement("p"); doc.insertBefore(run, n); } run.appendChild(n); } else run = null;
          });
          if (keep && doc.contains(keep.n)) { var r = document.createRange(); r.setStart(keep.n, Math.min(keep.o, keep.n.nodeType === 3 ? keep.n.nodeValue.length : keep.n.childNodes.length)); r.collapse(true); sel.removeAllRanges(); sel.addRange(r); }
        }
      }
      doc.toggleAttribute("data-empty", !doc.textContent.trim() && !doc.querySelector("img,hr,table,.kt-video,.kt-canvas"));
    }
    function prepEditable() {
      doc.querySelectorAll(".kt-video").forEach(function (v) { v.contentEditable = "false"; });
      doc.querySelectorAll("img").forEach(function (i) { i.draggable = false; });
    }
    function getHTML() {
      if (S.mode === "html") return cleanForSave(code.value, true);
      var c = doc.cloneNode(true);
      return cleanForSave(c.innerHTML, false);
    }
    function cleanForSave(html, fromText) {
      var wrap = h("div"); wrap.appendChild(Core.sanitize(html));
      wrap.querySelectorAll(".kt-sel,.kt-hov,.kt-drag,.kt-csel").forEach(function (e) { e.classList.remove("kt-sel", "kt-hov", "kt-drag", "kt-csel"); if (!e.getAttribute("class")) e.removeAttribute("class"); });
      wrap.querySelectorAll("img").forEach(function (i) { var s = i.getAttribute("src") || ""; if (s.indexOf(API + "/") === 0) i.setAttribute("src", s.slice(API.length)); i.removeAttribute("loading"); i.removeAttribute("decoding"); i.removeAttribute("referrerpolicy"); });
      wrap.querySelectorAll(".kt-video-cap").forEach(function (e) { e.remove(); });
      wrap.querySelectorAll(".kt-pill,.kt-hl,.hb,.hd,.ra,.kk,.ci,.kt-cap").forEach(function (e) { if (!e.textContent.trim() && !e.querySelector("img")) { while (e.firstChild) e.parentNode.insertBefore(e.firstChild, e); e.remove(); } });
      wrap.querySelectorAll("[contenteditable],[draggable]").forEach(function (e) { e.removeAttribute("contenteditable"); e.removeAttribute("draggable"); });
      wrap.querySelectorAll("h2[id],h3[id]").forEach(function (e) { if (/^kt-h\d+$/.test(e.id)) e.removeAttribute("id"); });
      return wrap.innerHTML.replace(/\u200b/g, "");
    }
    function pretty(html) { return String(html || "").replace(/(<\/(?:p|h2|h3|h4|ul|ol|li|blockquote|table|thead|tbody|tr|figure|details|div|pre)>|<hr>|<br>)(?=<)/g, "$1\n").replace(/\n{2,}/g, "\n"); }

    /* ---------- 履歴（元に戻す・やり直す） ---------- */
    function snap(force) {
      if (S.mode === "html") return;
      var now = getHTML();
      if (!force && now === S.undo[S.undo.length - 1]) return;
      S.undo.push(now); if (S.undo.length > 120) S.undo.shift(); S.redo = [];
      S.lastHtml = now; changed();
    }
    function restore(html) { Core.render(doc, html, { editing: true }); prepEditable(); S.sel = null; select(null); S.lastHtml = html; changed(); refreshSide(); }
    function undo() {
      if (S.mode === "html") { document.execCommand("undo"); return; }
      snap(); if (S.undo.length < 2) return;
      S.redo.push(S.undo.pop()); restore(S.undo[S.undo.length - 1]);
    }
    function redo() { if (S.mode === "html") { document.execCommand("redo"); return; } if (!S.redo.length) return; var x = S.redo.pop(); S.undo.push(x); restore(x); }
    function changed() { clearTimeout(S.changeTimer); S.changeTimer = setTimeout(function () { updateInfo(); refreshOutline(); if (opts.onChange) opts.onChange(); }, 150); updateInfo(); }
    var typingTimer = 0;
    doc.addEventListener("input", function () { clearTimeout(typingTimer); typingTimer = setTimeout(function () { snap(); }, 500); changed(); });

    /* ---------- 選択・ブロック ---------- */
    function isBlock(n) { return n && n.nodeType === 1 && BLK[n.tagName]; }
    function blockOf(n) {
      while (n && n !== doc) {
        if (n.nodeType === 1 && isBlock(n)) {
          var item = n.closest(".kt-item"); if (item && doc.contains(item)) return item;
          var vid = n.closest(".kt-video"); if (vid && doc.contains(vid)) return vid;
          if (n.tagName === "IMG" && n.closest("figure")) { n = n.closest("figure"); continue; }
          return n;
        }
        n = n.parentNode;
      }
      return null;
    }
    function select(el) {
      if (S.sel && S.sel !== el) S.sel.classList.remove("kt-sel");
      S.sel = el && doc.contains(el) ? el : null;
      if (S.sel) S.sel.classList.add("kt-sel");
      drawOverlay(); refreshSide(); refreshLayoutBar();
    }
    function caretBlock() {
      var s = window.getSelection(); if (!s.rangeCount) return null;
      var n = s.anchorNode; if (!n || !doc.contains(n)) return null;
      var b = blockOf(n); if (b && b.tagName === "LI") b = b.parentNode;
      return b;
    }
    function currentRef() {
      var b = S.mode === "layout" ? S.sel : (caretBlock() || S.sel);
      if (b && (b.tagName === "LI")) b = b.parentNode;
      return b;
    }
    function isEmptyP(el) { return el && el.tagName === "P" && !el.textContent.trim() && !el.querySelector("img,.kt-video"); }
    function insertBlock(el, ref) {
      ref = ref === undefined ? currentRef() : ref;
      if (ref && doc.contains(ref)) { if (isEmptyP(ref)) ref.replaceWith(el); else ref.after(el); }
      else doc.appendChild(el);
      prepEditable(); snap(true); select(el); scrollInto(el);
      if (S.mode === "write") { if (/^(H[2-4]|P)$/.test(el.tagName) && el.textContent.trim() && !el.querySelector("img") && el.dataset.keep == null && /^(見出し|ここに.*)$/.test(el.textContent.trim())) selectAll(el); else placeCaret(el); }
      return el;
    }
    function selectAll(el) { try { var r = document.createRange(); r.selectNodeContents(el); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); doc.focus({ preventScroll: true }); } catch (_) {} }
    function placeCaret(el) {
      var target = el.querySelector("p,h2,h3,h4,li,summary,td,th,strong") || el;
      if (!target.isContentEditable && S.mode !== "write") return;
      try { var r = document.createRange(); r.selectNodeContents(target); r.collapse(false); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); doc.focus({ preventScroll: true }); } catch (_) {}
    }
    function scrollInto(el) { try { el.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (_) {} }
    function fromHTML(html) { var t = h("div"); t.appendChild(Core.sanitize(html)); Core.fixImages(t); return t.firstElementChild; }
    function addBlock(def) {
      if (def.html) {
        var nb = fromHTML(def.html);
        if (nb && /^callout-/.test(def.id || "") && S.csStyle) nb.classList.add(S.csStyle);
        return insertBlock(nb);
      }
      if (def.ask === "combo") return askCombo();
      if (def.ask === "notation") return askNotation();
      if (def.ask === "table") return askTable();
      if (def.ask === "video") return askVideo();
      if (def.ask === "btn") return askButton();
      if (def.ask === "image") return opts.pickImage && opts.pickImage(function (it) { insertImage(it); });
    }

    /* ---------- 画像 ---------- */
    function figureFor(it) {
      var f = fromHTML('<figure class="kt-fig"><img src="/api/v1/kaitai/file/' + it.sha + '" alt="' + String(it.alt || "").replace(/"/g, "") + '"></figure>');
      var im = f.querySelector("img"); if (it.w && it.h) { im.setAttribute("width", it.w); im.setAttribute("height", it.h); }
      f.style.maxWidth = "100%";
      return f;
    }
    function insertImage(it, ref) { var f = figureFor(it); return insertBlock(f, ref); }
    function canvasItemFor(canvas, it, xp, yp) {
      var cw = canvas.clientWidth || 800, chh = canvas.clientHeight || 450;
      var wp = it.w ? clamp(Math.min(it.w, cw * 0.4) / cw * 100, 8, 60) : 30;
      var ratio = it.w && it.h ? it.h / it.w : 0.75;
      var hp = wp / 100 * cw * ratio / chh * 100;
      if (hp > 70) { hp = 70; wp = hp / 100 * chh / ratio / cw * 100; }
      var el = fromHTML('<div class="kt-item" style="left:' + round(clamp(xp - wp / 2, 0, 100 - wp)) + '%;top:' + round(clamp(yp - hp / 2, 0, 100 - hp)) + '%;width:' + round(wp) + '%;height:' + round(hp) + '%"><img src="/api/v1/kaitai/file/' + it.sha + '" alt=""></div>');
      return el;
    }
    function uploadFiles(files, at) {
      var list = Array.prototype.filter.call(files || [], function (f) { return /^image\//.test(f.type); });
      if (!list.length) return Promise.resolve();
      opts.say && opts.say("画像を取り込み中…（" + list.length + "枚）");
      return list.reduce(function (p, f) {
        return p.then(function () {
          return opts.uploadImage(f).then(function (it) {
            if (at && at.canvas) { var item = canvasItemFor(at.canvas, it, at.x, at.y); at.canvas.appendChild(item); prepEditable(); snap(true); select(item); }
            else insertImage(it, at && at.ref);
          });
        });
      }, Promise.resolve()).then(function () { opts.say && opts.say("画像を取り込みました", "ok"); }, function (e) { opts.say && opts.say("画像を取り込めませんでした：" + e.message, "bad"); });
    }
    doc.addEventListener("paste", function (e) {
      var cd = e.clipboardData; if (!cd) return;
      var files = Array.prototype.filter.call(cd.files || [], function (f) { return /^image\//.test(f.type); });
      if (files.length) { e.preventDefault(); uploadFiles(files); return; }
      var pcell = caretCell(), ptxt = cd.getData("text/plain");
      if (pcell && /[\t\n]/.test(ptxt.replace(/\n+$/, ""))) { e.preventDefault(); pasteGrid(pcell, ptxt); return; }
      var html = cd.getData("text/html");
      if (!html && Core.looksLikeNotation(ptxt) && !pcell) { e.preventDefault(); document.execCommand("insertHTML", false, Core.notation(ptxt.trim()).html + "&nbsp;"); return; }
      if (html) {
        e.preventDefault();
        var frag = Core.sanitize(html.replace(/<(\/?)(font|o:p)[^>]*>/gi, ""));
        var tmp = h("div"); tmp.appendChild(frag);
        tmp.querySelectorAll("[style]").forEach(function (n) { if (!/^(span|div|p)$/i.test(n.tagName)) n.removeAttribute("style"); });
        tmp.querySelectorAll("img").forEach(function (n) { n.remove(); });
        document.execCommand("insertHTML", false, tmp.innerHTML);
      }
    });
    function dropPoint(e) { return { x: e.clientX, y: e.clientY }; }
    function caretFromPoint(x, y) {
      if (document.caretRangeFromPoint) return document.caretRangeFromPoint(x, y);
      if (document.caretPositionFromPoint) { var p = document.caretPositionFromPoint(x, y); var r = document.createRange(); r.setStart(p.offsetNode, p.offset); r.collapse(true); return r; }
      return null;
    }
    function dropTarget(e) {
      var t = document.elementFromPoint(e.clientX, e.clientY);
      var canvas = t && t.closest && t.closest(".kt-canvas");
      if (canvas && doc.contains(canvas)) { var r = canvas.getBoundingClientRect(); return { canvas: canvas, x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100 }; }
      var b = t ? blockOf(t) : null;
      return { ref: b || (doc.lastElementChild) };
    }
    stage.addEventListener("dragover", function (e) {
      var types = e.dataTransfer && e.dataTransfer.types ? Array.prototype.slice.call(e.dataTransfer.types) : [];
      if (types.indexOf("Files") >= 0 || types.indexOf("application/x-kt-image") >= 0) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; }
    });
    stage.addEventListener("drop", function (e) {
      var dt = e.dataTransfer; if (!dt) return;
      var lib = dt.getData("application/x-kt-image");
      if (!lib && !(dt.files && dt.files.length)) return;
      e.preventDefault();
      var at = dropTarget(e);
      if (lib) {
        var it; try { it = JSON.parse(lib); } catch (_) { return; }
        if (at.canvas) { var item = canvasItemFor(at.canvas, it, at.x, at.y); at.canvas.appendChild(item); prepEditable(); snap(true); select(item); }
        else insertImage(it, at.ref);
      } else uploadFiles(dt.files, at);
    });

    /* ---------- 質問ダイアログ（コンボ・動画・ボタン） ---------- */
    function askCombo() {
      opts.ask({ title: "コンボ表記を入れる（コンボ集と同じ書き方）", note: "例：強k＞6LP＞2RP＞HB　／　数字は方向（6＝右・2＝下・6^＝ホールド）、LP RP LK RK はボタン。強k・T・前ダッシュ・HB・立ち途中・ジャスト・ホールド・横移動などは、カプセルの形になります。右の「コマンド」タブのボタンでも入れられます。",
        fields: [{ key: "t", label: "コンボ（＞で区切る）", value: "強k＞6LP＞2RP＞HB" }] }).then(function (v) {
        if (!v || !v.t) return;
        insertBlock(fromHTML('<p class="kt-notation">' + Core.recipe(v.t) + "</p>"));
      });
    }
    /* いまの文字の位置にアイコンを入れる（コマンドのタブから） */
    function insertInline(html) {
      var r = S.mode === "write" ? (selRange() || (S.lastRange && doc.contains(S.lastRange.startContainer) ? S.lastRange : null)) : null;
      if (!r && S.mode !== "write") {
        var tb = S.sel && /^(P|H2|H3|H4|LI|TD|TH|BLOCKQUOTE)$/.test(S.sel.tagName) ? S.sel : null;
        if (tb) { r = document.createRange(); r.selectNodeContents(tb); r.collapse(false); }
      }
      if (!r || r.startContainer === doc || !doc.contains(r.startContainer)) { insertBlock(fromHTML('<p class="kt-notation">' + html + "</p>")); return; }
      var n0 = r.startContainer, host = (n0.nodeType === 1 ? n0 : n0.parentElement).closest(".ci,.kt-cap,.kt-nt,.kt-csep,.kt-ct");
      if (host && doc.contains(host)) { r = document.createRange(); r.setStartAfter(host); r.collapse(true); }
      r.deleteContents();
      var t = document.createElement("template"); t.innerHTML = html; var frag = t.content, last = frag.lastChild;
      r.insertNode(frag);
      /* 見えない 1 文字の置き場を後ろに作り、そこにカーソルを置く（アイコンの中に文字が入らないように。保存のときは取り除く） */
      var nr = document.createRange(), after = document.createTextNode("\u200b");
      last.parentNode.insertBefore(after, last.nextSibling);
      nr.setStart(after, 1); nr.collapse(true);
      doc.focus({ preventScroll: true }); var sl = window.getSelection(); sl.removeAllRanges(); sl.addRange(nr); S.lastRange = nr.cloneRange();
      snap(true);
    }
    function askNotation() {
      opts.ask({ title: "技表記（アイコン）を入れる", note: "例：df+2, 1, 2　／　WS+2　／　f,f+2　　方向は d・df・f・b など、ボタンは 1 2 3 4。大文字の方向（F など）は「押し続ける」の印になります。区切りは , > ~ が使えます。",
        fields: [{ key: "t", label: "技表記", value: "df+2, 1, 2" }] }).then(function (v) {
        if (!v || !v.t) return;
        var n = Core.notation(v.t);
        insertBlock(fromHTML('<p class="kt-notation">' + n.html + '</p>'));
        if (n.known < n.total) opts.say && opts.say("読み取れなかった語は、文字のまま入れました", "bad");
      });
    }
    function plainBlock(el) { return el && /^(P|H2|H3|H4)$/.test(el.tagName) && Array.prototype.every.call(el.children, function (c) { return /(^|\s)(kt-nt|kt-nt-s|ci|kt-cap|kt-csep|kt-ct)(\s|$)/.test(c.getAttribute("class") || "") || c.tagName === "BR"; }); }
    function hasNotation(el) { return !!(el && el.querySelector && el.querySelector(".kt-nt,.ci,.kt-cap")); }
    function toNotation(el) {
      var n = Core.notation(el.textContent);
      if (!n.known || !n.rich) { opts.say && opts.say("技表記として読める文字が見つかりませんでした", "bad"); return; }
      el.innerHTML = n.html; if (el.tagName === "P") el.classList.add("kt-notation"); snap(true);
      opts.say && opts.say("技表記をアイコンにしました", "ok");
    }
    function toRecipe(el) {
      var html = Core.recipe(el.textContent);
      if (!Core.recipeHasIcon(html)) { opts.say && opts.say("アイコンになる文字が見つかりませんでした", "bad"); return; }
      el.innerHTML = html; if (el.tagName === "P") el.classList.add("kt-notation"); snap(true);
      opts.say && opts.say("アイコンにしました", "ok");
    }
    function fromNotation(el) { el.textContent = Core.notationText(el); el.classList.remove("kt-notation"); if (!el.getAttribute("class")) el.removeAttribute("class"); snap(true); }
    function exportPNG(el) {
      Core.notationPNG(el).then(function (b) {
        var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "kaitai-combo.png"; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); opts.say && opts.say("画像（PNG）を保存しました。ダウンロードを確認してください", "ok");
      }).catch(function () { opts.say && opts.say("画像にできませんでした", "bad"); });
    }
    /* 保存した部品（このブラウザの中に残る） */
    var PARTS_KEY = "ptKaitaiParts1";
    function partsLoad() { try { var a = JSON.parse(localStorage.getItem(PARTS_KEY) || "[]"); return Array.isArray(a) ? a.filter(function (x) { return x && typeof x.n === "string" && typeof x.h === "string"; }) : []; } catch (e) { return []; } }
    function partsSave(a) { try { localStorage.setItem(PARTS_KEY, JSON.stringify(a)); return true; } catch (e) { opts.say && opts.say("このブラウザには保存できませんでした", "bad"); return false; } }
    var partsBox = h("div", { class: "kte-grp" });
    function partsRender() {
      var a = partsLoad(); partsBox.replaceChildren(h("h4", { text: "保存した部品（このブラウザの中）" }));
      if (!a.length) partsBox.appendChild(h("p", { class: "kte-hint", text: "ブロックの左の「⠿」を押して「部品として保存」を選ぶと、ここに並びます。" }));
      a.forEach(function (x, i) {
        partsBox.appendChild(h("div", { class: "kte-partrow" },
          h("button", { type: "button", class: "kte-blk", text: x.n, title: "押すと本文に入ります", on: { click: function () { var nb = fromHTML(x.h); if (nb) insertBlock(nb); } } }),
          h("button", { type: "button", class: "kte-mini", text: "消す", title: "この部品を一覧から消します", "aria-label": x.n + "を消す", on: { click: function () { opts.confirm("保存した部品を消しますか？", "「" + x.n + "」を一覧から消します。本文に入れた分は消えません。", "消す", true).then(function (ok) { if (!ok) return; var b = partsLoad(); b.splice(i, 1); partsSave(b); partsRender(); }); } } })));
      });
    }
    function saveAsPart(el) {
      var c = el.cloneNode(true); c.classList.remove("kt-sel"); c.removeAttribute("contenteditable"); c.querySelectorAll(".kt-sel").forEach(function (n) { n.classList.remove("kt-sel"); });
      var html = c.outerHTML; if (html.length > 20000) { opts.say && opts.say("大きすぎるので保存できません（2万文字まで）", "bad"); return; }
      opts.ask({ title: "部品として保存", note: "このブラウザで書く別の記事でも使えます。別のパソコンや別のブラウザには引き継がれません。", fields: [{ key: "n", label: "部品の名前（40文字まで）", value: (el.textContent.trim().slice(0, 12) || "部品"), validate: function (v) { return v ? (v.length > 40 ? "40文字までです" : "") : "名前を入れてください"; } }] }).then(function (v) {
        if (!v) return; var a = partsLoad(); if (a.length >= 30) { opts.say && opts.say("保存できるのは30個までです。不要なものを消してください", "bad"); return; }
        a.push({ n: v.n, h: html }); if (partsSave(a)) { partsRender(); opts.say && opts.say("部品として保存しました（「部品」タブに並びます）", "ok"); }
      });
    }
    function askVideo(el) {
      var cur = el ? { u: el.getAttribute("data-yt") ? "https://youtu.be/" + el.getAttribute("data-yt") + (+el.getAttribute("data-start") ? "?t=" + el.getAttribute("data-start") : "") : "", c: el.textContent.trim() } : { u: "", c: "" };
      opts.ask({ title: "YouTube 動画", note: "YouTube の動画の URL（開始位置つきでも可）を貼ってください。",
        fields: [{ key: "u", label: "動画の URL", value: cur.u, placeholder: "https://youtu.be/xxxxxxxxxxx?t=65", validate: function (s) { return Core.ytParse(s) ? "" : "YouTube の URL を読み取れませんでした"; } },
                 { key: "c", label: "動画の説明（任意）", value: cur.c }] }).then(function (v) {
        if (!v) return;
        var y = Core.ytParse(v.u); if (!y) return;
        if (el) { el.setAttribute("data-yt", y.id); el.setAttribute("data-start", String(y.start)); el.textContent = v.c || ""; snap(true); refreshSide(); return; }
        var d = fromHTML('<div class="kt-video" data-yt="' + y.id + '" data-start="' + y.start + '"></div>'); d.textContent = v.c || "";
        insertBlock(d);
      });
    }
    function askButton(el) {
      var cur = el ? { t: el.textContent, u: el.getAttribute("href") || "" } : { t: "詳しくはこちら", u: "" };
      opts.ask({ title: "ボタン風リンク", fields: [{ key: "t", label: "ボタンの文字", value: cur.t }, { key: "u", label: "リンク先（https:// から）", value: cur.u, placeholder: "https://" }] }).then(function (v) {
        if (!v || !v.t) return;
        if (el) { el.textContent = v.t; if (v.u) el.setAttribute("href", v.u); snap(true); refreshSide(); return; }
        var p = fromHTML('<p class="kt-center"><a class="kt-btn" href="' + (/^https?:\/\//.test(v.u) ? v.u.replace(/"/g, "") : "#") + '"></a></p>'); p.querySelector("a").textContent = v.t;
        insertBlock(p);
      });
    }

    /* ---------- 文字の装飾（書くモード） ---------- */
    function exec(cmd, val) { doc.focus({ preventScroll: true }); document.execCommand("styleWithCSS", false, true); document.execCommand(cmd, false, val); snap(true); }
    function selRange() { var s = window.getSelection(); if (!s.rangeCount) return null; var r = s.getRangeAt(0); return doc.contains(r.commonAncestorContainer) ? r : null; }
    function wrapSel(apply) {
      var r = selRange(); if (!r || r.collapsed) return;
      var span = document.createElement("span"); apply(span);
      try { span.appendChild(r.extractContents()); r.insertNode(span); var s = window.getSelection(); s.removeAllRanges(); var nr = document.createRange(); nr.selectNodeContents(span); s.addRange(nr); } catch (_) {}
      snap(true);
    }
    function link() {
      var r = selRange(); if (!r) return; var saved = r.cloneRange();
      opts.ask({ title: "リンクをつける", fields: [{ key: "u", label: "リンク先（https:// から）", value: "https://", validate: function (s) { return /^(https?:\/\/\S+|\/\S*|#\S+)$/.test(s) ? "" : "https:// から始まるURLを入れてください"; } }] }).then(function (v) {
        if (!v || !v.u) return;
        doc.focus(); var s = window.getSelection(); s.removeAllRanges(); s.addRange(saved); exec("createLink", v.u);
      });
    }
    function fmtBtn(label, title, fn, cls) { return h("button", { type: "button", class: "kte-b" + (cls ? " " + cls : ""), title: title, "aria-label": title, on: { mousedown: function (e) { e.preventDefault(); }, click: function (e) { e.preventDefault(); fn(); } } }, label); }
    function colorBtn(title, cmd, def) {
      var inp = h("input", { type: "color", value: def, class: "kte-color", title: title, "aria-label": title });
      inp.addEventListener("input", function () { exec(cmd, inp.value); });
      var wrap = h("label", { class: "kte-b kte-colorb", title: title }, title.slice(0, 1), inp);
      wrap.addEventListener("mousedown", function () { savedRange = selRange() && selRange().cloneRange(); });
      return wrap;
    }
    var savedRange = null;
    function sizeMenu() {
      var s = h("select", { class: "kte-sel", title: "文字の大きさ", "aria-label": "文字の大きさ" });
      [["", "大きさ"], ["0.85em", "小"], ["1em", "標準"], ["1.25em", "大"], ["1.6em", "特大"], ["2.2em", "巨大"]].forEach(function (o) { s.appendChild(new Option(o[1], o[0])); });
      s.addEventListener("mousedown", function () { savedRange = selRange() && selRange().cloneRange(); });
      s.addEventListener("change", function () {
        var v = s.value; s.value = ""; if (!v) return;
        if (savedRange) { var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(savedRange); }
        wrapSel(function (sp) { sp.style.fontSize = v; });
      });
      return s;
    }
    function pillMenu() {
      var s = h("select", { class: "kte-sel", title: "文字をカプセルにする", "aria-label": "カプセル" });
      s.appendChild(new Option("カプセル", ""));
      INLINE_PILLS.forEach(function (p) { s.appendChild(new Option(p[1] + "色", p[0])); });
      s.appendChild(new Option("蛍光ペン", "hl")); s.appendChild(new Option("装飾を外す", "none"));
      s.addEventListener("mousedown", function () { savedRange = selRange() && selRange().cloneRange(); });
      s.addEventListener("change", function () {
        var v = s.value; s.value = ""; if (!v) return;
        if (savedRange) { var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(savedRange); }
        if (v === "none") { exec("removeFormat"); return; }
        wrapSel(function (sp) { sp.className = v === "hl" ? "kt-hl" : "kt-pill kt-p-" + v; });
      });
      return s;
    }
    function buildFmt(container, compact) {
      container.replaceChildren(
        fmtBtn("B", "太字 (Ctrl+B)", function () { exec("bold"); }, "kte-bold"),
        fmtBtn("I", "斜体 (Ctrl+I)", function () { exec("italic"); }, "kte-ital"),
        fmtBtn("U", "下線 (Ctrl+U)", function () { exec("underline"); }, "kte-under"),
        fmtBtn("S", "取り消し線", function () { exec("strikeThrough"); }, "kte-strike"),
        colorBtn("文字色", "foreColor", "#f2c14e"), colorBtn("背景色", "hiliteColor", "#7a5a00"),
        sizeMenu(), pillMenu(),
        fmtBtn("リンク", "リンクをつける", link),
        fmtBtn("H2", "大見出しにする", function () { exec("formatBlock", "h2"); }),
        fmtBtn("H3", "中見出しにする", function () { exec("formatBlock", "h3"); }),
        fmtBtn("文", "段落にする", function () { exec("formatBlock", "p"); }),
        fmtBtn("・", "箇条書き", function () { exec("insertUnorderedList"); }),
        fmtBtn("1.", "番号つき", function () { exec("insertOrderedList"); }),
        fmtBtn("“", "引用", function () { exec("formatBlock", "blockquote"); }),
        fmtBtn("⇤", "左揃え", function () { exec("justifyLeft"); }), fmtBtn("↔", "中央揃え", function () { exec("justifyCenter"); }), fmtBtn("⇥", "右揃え", function () { exec("justifyRight"); }),
        fmtBtn("✕", "装飾を消す", function () { exec("removeFormat"); })
      );
    }
    buildFmt(fmtbar);
    var bubbleFmt = h("div", { class: "kte-fmt" }); buildFmt(bubbleFmt); bubble.appendChild(bubbleFmt);
    document.addEventListener("selectionchange", function () {
      var lr = selRange(); if (lr) S.lastRange = lr.cloneRange();
      if (S.mode !== "write") { bubble.hidden = true; return; }
      var r = selRange();
      if (!r || r.collapsed || !doc.contains(r.commonAncestorContainer) || document.activeElement !== doc) { if (!bubble.contains(document.activeElement)) bubble.hidden = true; return; }
      var rect = r.getBoundingClientRect(); if (!rect.width && !rect.height) { bubble.hidden = true; return; }
      bubble.hidden = false;
      var bw = bubble.offsetWidth, x = clamp(rect.left + rect.width / 2 - bw / 2, 8, window.innerWidth - bw - 8), y = rect.top - bubble.offsetHeight - 8;
      if (y < 8) y = rect.bottom + 8;
      bubble.style.left = x + "px"; bubble.style.top = y + "px";
    });

    /* ---------- 「/」で部品を入れる ---------- */
    var slashState = { on: false, idx: 0, q: "", node: null };
    function slashOpen(bare) {
      var r = selRange(); if (!r) return;
      var rect = r.getBoundingClientRect();
      if (!rect.width && !rect.height && !rect.left) { var cb = caretBlock(); if (cb) rect = cb.getBoundingClientRect(); }
      slash.hidden = false; slashState.on = true; slashState.idx = 0; slashState.q = ""; slashState.bare = bare === true;
      slash.style.left = clamp(rect.left, 8, window.innerWidth - 260) + "px"; slash.style.top = Math.min(rect.bottom + 6, window.innerHeight - 280) + "px";
      slashDraw();
    }
    function slashClose() { slash.hidden = true; slashState.on = false; }
    function slashList() { var q = slashState.q.toLowerCase(); return BLOCKS.filter(function (b) { return !q || b.label.toLowerCase().indexOf(q) >= 0 || b.id.indexOf(q) >= 0 || b.g.indexOf(q) >= 0; }).slice(0, 9); }
    function slashDraw() {
      var list = slashList(); slash.replaceChildren();
      if (!list.length) { slash.appendChild(h("div", { class: "kte-slash-empty", text: "見つかりません" })); return; }
      list.forEach(function (b, i) {
        slash.appendChild(h("button", { type: "button", role: "option", class: "kte-slash-i" + (i === slashState.idx ? " on" : ""), on: { mousedown: function (e) { e.preventDefault(); slashPick(b); } } }, h("b", { text: b.label }), h("span", { text: b.g })));
      });
    }
    function slashPick(def) {
      var p = caretBlock(), bare = slashState.bare; slashClose();
      if (p && isEmptyP(p) || (p && p.tagName === "P" && (bare || /^\/\S*$/.test(p.textContent.trim())))) { p.innerHTML = "<br>"; }
      addBlock(def);
    }
    /* アイコンの後ろで Backspace を 1 回押したら、そのアイコンがすぐ消えるようにする（見えない 1 文字を飛ばす） */
    doc.addEventListener("keydown", function (e) {
      if (e.key !== "Backspace" || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      var sl = window.getSelection(); if (!sl.rangeCount || !sl.isCollapsed) return;
      var r = sl.getRangeAt(0), n = r.startContainer; if (n.nodeType !== 3 || n.nodeValue !== "\u200b" || r.startOffset !== 1) return;
      var pv = n.previousSibling; if (!pv || pv.nodeType !== 1 || !/(^|\s)(ci|kt-cap|kt-csep|kt-ct)(\s|$)/.test(pv.getAttribute("class") || "")) return;
      e.preventDefault();
      var prev2 = pv.previousSibling, par = n.parentNode, nr = document.createRange();
      pv.remove();
      if (prev2 && prev2.nodeType === 3 && prev2.nodeValue === "\u200b" ) { n.remove(); nr.setStart(prev2, 1); }
      else nr.setStart(n, 1);
      nr.collapse(true); sl.removeAllRanges(); sl.addRange(nr); snap(true);
    });
    /* アイコン・カプセルのすぐ後ろで文字を打つと、その中に入ってしまうので、外の文字の位置へ移す */
    doc.addEventListener("beforeinput", function (e) {
      if (!/^insert(Text|CompositionText|FromPaste|Paragraph)?$/.test(e.inputType) || e.inputType === "insertParagraph") return;
      var sl = window.getSelection(); if (!sl.rangeCount || !sl.isCollapsed) return;
      var r = sl.getRangeAt(0), n = r.startContainer, el = n.nodeType === 1 ? n : n.parentElement, host = el && el.closest && el.closest(".ci,.kt-cap,.kt-csep,.kt-ct");
      if (!host || !doc.contains(host)) return;
      var nx = host.nextSibling, tn;
      if (nx && nx.nodeType === 3) tn = nx; else { tn = document.createTextNode(""); host.parentNode.insertBefore(tn, nx); }
      var nr = document.createRange(); nr.setStart(tn, 0); nr.collapse(true); sl.removeAllRanges(); sl.addRange(nr);
    });
    doc.addEventListener("keydown", function (e) {
      if (slashState.on) {
        var list = slashList();
        if (e.key === "ArrowDown") { e.preventDefault(); slashState.idx = (slashState.idx + 1) % Math.max(1, list.length); slashDraw(); return; }
        if (e.key === "ArrowUp") { e.preventDefault(); slashState.idx = (slashState.idx + list.length - 1) % Math.max(1, list.length); slashDraw(); return; }
        if (e.key === "Enter") { e.preventDefault(); if (list[slashState.idx]) slashPick(list[slashState.idx]); return; }
        if (e.key === "Escape") { e.preventDefault(); slashClose(); return; }
      }
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && S.mode === "write") {
        var p = caretBlock(); if (p && p.tagName === "P" && !p.textContent.trim()) setTimeout(slashOpen, 0);
      }
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
      else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) { e.preventDefault(); redo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); opts.onSave && opts.onSave(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); link(); }
    });
    function slashFilter() {
      if (!slashState.on) return;
      var p = caretBlock(); var t = p ? p.textContent : "";
      if (slashState.bare) { var qb = t.trim(); if (qb === slashState.q) return; slashState.q = qb; slashState.idx = 0; slashDraw(); return; }
      if (!/^\/\S*$/.test(t.trim())) { slashClose(); return; }
      var q = t.trim().slice(1); if (q === slashState.q) return;
      slashState.q = q; slashState.idx = 0; slashDraw();
    }
    doc.addEventListener("input", slashFilter);
    doc.addEventListener("compositionend", function () { setTimeout(slashFilter, 0); });
    doc.addEventListener("blur", function () { setTimeout(function () { if (!slash.contains(document.activeElement)) slashClose(); }, 120); });
    // 見出しの先頭の「# 」などで見出しにする（書き始めの便利機能）
    try { document.execCommand("defaultParagraphSeparator", false, "p"); } catch (_) {}
    doc.addEventListener("focus", function () { try { document.execCommand("defaultParagraphSeparator", false, "p"); } catch (_) {} });
    doc.addEventListener("input", function (e) { if (S.mode === "write" && !e.isComposing) tidyRoot(); });
    doc.addEventListener("input", function (e) {
      if (S.mode !== "write" || e.inputType !== "insertText" || e.data !== " ") return;
      var p = caretBlock(); if (!p || p.tagName !== "P") return;
      var m = /^(#{1,3}|[-*]|1\.|>)\s$/.exec(p.textContent.replace(/\u00a0/g, " "));
      if (!m) return;
      var k = m[1]; p.innerHTML = "<br>";
      placeCaret(p);
      if (k === "#") exec("formatBlock", "h2"); else if (k === "##") exec("formatBlock", "h3"); else if (k === "###") exec("formatBlock", "h4");
      else if (k === "-" || k === "*") exec("insertUnorderedList"); else if (k === "1.") exec("insertOrderedList"); else if (k === ">") exec("formatBlock", "blockquote");
    });
    // Enter で、ブロックの中の「見出し」の次は段落に戻す（ブラウザの標準動作に任せる）。Tab は表のセル移動・字下げ無効化
    doc.addEventListener("keydown", function (e) {
      if (S.mode === "write") tableKey(e);
    });

    /* ---------- レイアウトモード：選択・移動・大きさ ---------- */
    doc.addEventListener("click", function (e) {
      if (S.mode === "layout") { var b = blockOf(e.target); select(b); e.preventDefault(); return; }
      var v = e.target.closest && e.target.closest(".kt-video"); if (v) { select(v); }
      var b2 = blockOf(e.target); if (b2 && S.mode === "write") { S.sel = b2; refreshSideLight(); }
    });
    doc.addEventListener("dblclick", function (e) { if (S.mode === "layout") { var b = blockOf(e.target); setMode("write"); if (b) { select(b); placeCaret(b); } } });
    doc.addEventListener("mouseover", function (e) { if (S.mode !== "layout") return; var b = blockOf(e.target); if (S.hov && S.hov !== b) S.hov.classList.remove("kt-hov"); S.hov = b; if (b && b !== S.sel) b.classList.add("kt-hov"); });
    doc.addEventListener("mouseleave", function () { if (S.hov) { S.hov.classList.remove("kt-hov"); S.hov = null; } });
    function rectIn(el) { var pr = paper.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height }; }
    function drawOverlay() {
      overlay.replaceChildren();
      if (S.mode === "html") return;
      drawGrips(); drawTableUI(); drawSelectionOverlay();
    }
    function drawSelectionOverlay() {
      var el = S.sel; if (!el || S.mode !== "layout" || !doc.contains(el)) return;
      var r = rectIn(el);
      var tag = h("div", { class: "kte-ovl-tag", text: describe(el) }); tag.style.left = r.x + "px"; tag.style.top = Math.max(0, r.y - 22) + "px"; overlay.appendChild(tag);
      if (el.parentNode !== doc) { var grip = h("div", { class: "kte-ovl-grip kte-on", title: "ドラッグで移動", text: "⠿" }); grip.style.left = Math.max(0, r.x - 26) + "px"; grip.style.top = r.y + "px";
      grip.addEventListener("pointerdown", function (e) { startMove(e, el); }); overlay.appendChild(grip); }
      var isItem = el.classList.contains("kt-item"), isImg = el.tagName === "FIGURE" || el.tagName === "IMG" || (isItem && el.querySelector("img"));
      if (isItem || el.tagName === "FIGURE" || el.tagName === "IMG" || el.classList.contains("kt-video") || el.classList.contains("kt-canvas") || el.classList.contains("kt-cols") || el.tagName === "TABLE" || el.tagName === "DIV") {
        var corners = isItem ? ["nw", "ne", "sw", "se"] : ["e", "se"];
        corners.forEach(function (c) {
          var hd = h("div", { class: "kte-ovl-h kte-h-" + c, title: "ドラッグで大きさを変える" });
          var cx = c.indexOf("w") >= 0 ? r.x : r.x + r.w, cy = c.indexOf("n") >= 0 ? r.y : (c.indexOf("s") >= 0 ? r.y + r.h : r.y + r.h / 2);
          hd.style.left = cx + "px"; hd.style.top = cy + "px";
          hd.addEventListener("pointerdown", function (e) { startResize(e, el, c, isImg); });
          overlay.appendChild(hd);
        });
      }
    }
    function describe(el) {
      if (el.classList.contains("kt-item")) return el.querySelector("img") ? "画像（自由配置）" : "文字（自由配置）";
      if (el.classList.contains("kt-canvas")) return "自由配置の枠";
      if (el.classList.contains("kt-col")) return "段組みの列";
      if (el.classList.contains("kt-cols")) return "段組み";
      if (el.classList.contains("kt-callout")) return "囲み";
      if (el.classList.contains("kt-video")) return "動画";
      return { P: "段落", H2: "大見出し", H3: "中見出し", H4: "小見出し", UL: "箇条書き", OL: "番号つき", BLOCKQUOTE: "引用", HR: "区切り線", TABLE: "表", FIGURE: "画像", IMG: "画像", DETAILS: "折りたたみ", PRE: "コード", DIV: "枠" }[el.tagName] || el.tagName.toLowerCase();
    }
    stage.addEventListener("scroll", function () { closeBmenu(); closeGridPop(); });
    window.addEventListener("resize", scheduleOverlay);
    // キャンバスの中の部品は、本体のドラッグで自由に動かす
    doc.addEventListener("pointerdown", function (e) {
      if (S.mode !== "layout" || e.button !== 0) return;
      var item = e.target.closest && e.target.closest(".kt-item"); if (!item || !doc.contains(item)) return;
      select(item); startFree(e, item);
    });
    function startFree(e, item) {
      var canvas = item.parentNode; if (!canvas || !canvas.classList.contains("kt-canvas")) return;
      e.preventDefault();
      var cr = canvas.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, l0 = parseFloat(item.style.left) || 0, t0 = parseFloat(item.style.top) || 0;
      var wp = parseFloat(item.style.width) || 20, hp = parseFloat(item.style.height) || (item.offsetHeight / cr.height * 100);
      function move(ev) {
        var l = clamp(l0 + (ev.clientX - x0) / cr.width * 100, -wp * 0.7, 100 - wp * 0.3), t = clamp(t0 + (ev.clientY - y0) / cr.height * 100, -hp * 0.7, 100 - hp * 0.3);
        if (!ev.altKey) { l = Math.round(l * 2) / 2; t = Math.round(t * 2) / 2; }
        item.style.left = round(l) + "%"; item.style.top = round(t) + "%"; drawOverlay();
      }
      function up() { document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); snap(true); refreshSideLight(); }
      document.addEventListener("pointermove", move); document.addEventListener("pointerup", up);
    }
    function startResize(e, el, corner, keepAspect) {
      e.preventDefault(); e.stopPropagation();
      var isItem = el.classList.contains("kt-item"), parent = el.parentNode, pr = parent.getBoundingClientRect();
      var r0 = el.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      var l0 = parseFloat(el.style.left) || 0, t0 = parseFloat(el.style.top) || 0, w0 = r0.width, h0 = r0.height;
      function move(ev) {
        var dx = ev.clientX - x0, dy = ev.clientY - y0;
        if (isItem) {
          var nw = corner.indexOf("w") >= 0 ? w0 - dx : w0 + dx, nh = corner.indexOf("n") >= 0 ? h0 - dy : h0 + dy;
          nw = Math.max(20, nw); nh = Math.max(14, nh);
          if (keepAspect && !ev.shiftKey) nh = nw * (h0 / w0);
          var wp = nw / pr.width * 100, hp = nh / pr.height * 100;
          var l = corner.indexOf("w") >= 0 ? l0 + (w0 - nw) / pr.width * 100 : l0, t = corner.indexOf("n") >= 0 ? t0 + (h0 - nh) / pr.height * 100 : t0;
          el.style.width = round(wp) + "%"; if (el.querySelector("img") || el.style.height) el.style.height = round(hp) + "%"; el.style.left = round(l) + "%"; el.style.top = round(t) + "%";
        } else {
          var cw = parent.clientWidth || pr.width; var nw2 = clamp(w0 + dx, 40, cw);
          var pct = Math.round(nw2 / cw * 100 / 5) * 5; pct = clamp(pct, 10, 100);
          if (ev.altKey) pct = Math.round(nw2 / cw * 100);
          if (el.classList.contains("kt-video") || el.classList.contains("kt-canvas") || el.classList.contains("kt-cols") || el.tagName === "TABLE" || el.tagName === "DIV") el.style.width = pct + "%";
          else { el.style.width = pct + "%"; }
          if (el.tagName === "FIGURE" || el.tagName === "DIV") { el.style.maxWidth = "100%"; }
        }
        drawOverlay();
      }
      function up() { document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); snap(true); refreshSideLight(); }
      document.addEventListener("pointermove", move); document.addEventListener("pointerup", up);
    }
    // ブロックの並べ替え（掴む部分をドラッグ）
    function startMove(e, el) {
      e.preventDefault(); e.stopPropagation();
      if (el.classList.contains("kt-item")) { startFree(e, el); return; }
      el.classList.add("kt-drag"); var target = null, before = true, into = false, sx = e.clientX, sy = e.clientY, moved = false, lastEv = null, auto = setInterval(function () {
        if (!moved || !lastEv) return; var sr = stage.getBoundingClientRect();
        if (lastEv.clientY < sr.top + 50) stage.scrollTop -= 16; else if (lastEv.clientY > sr.bottom - 50) stage.scrollTop += 16;
      }, 30);
      function move(ev) {
        lastEv = ev; if (!moved && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 5) return; moved = true;
        var t = document.elementFromPoint(ev.clientX, ev.clientY); var b = t ? blockOf(t) : null;
        while (b && (b === el || el.contains(b))) b = b.parentNode === doc ? null : blockOf(b.parentNode);
        if (!b) {   // ブロックの間のすき間に落としたときは、いちばん近いブロックの前後に入れる
          var pr0 = paper.getBoundingClientRect(), best = null, bd = 1e9;
          if (ev.clientX >= pr0.left && ev.clientX <= pr0.right) Array.prototype.forEach.call(doc.children, function (c) { if (c === el) return; var r0 = c.getBoundingClientRect(), d0 = ev.clientY < r0.top ? r0.top - ev.clientY : ev.clientY > r0.bottom ? ev.clientY - r0.bottom : 0; if (d0 < bd) { bd = d0; best = c; } });
          if (best && bd < 80) b = best;
        }
        target = b; into = false;
        if (!b) { drop.hidden = true; return; }
        var r = b.getBoundingClientRect(), pad = Math.min(14, r.height / 4);
        var container = b.classList.contains("kt-col") || b.classList.contains("kt-callout") || b.tagName === "DETAILS" || b.tagName === "BLOCKQUOTE" || b.classList.contains("kt-bg-panel");
        if (container && ev.clientY > r.top + pad && ev.clientY < r.bottom - pad && !(t && t.closest && t.closest("p,h2,h3,h4,ul,ol,table,figure") && t.closest("p,h2,h3,h4,ul,ol,table,figure") !== b && b.contains(t.closest("p,h2,h3,h4,ul,ol,table,figure")))) { into = true; }
        before = ev.clientY < r.top + r.height / 2;
        var pr = paper.getBoundingClientRect(), sr = stage.getBoundingClientRect();
        drop.hidden = false; drop.className = "kte-dropline" + (into ? " into" : "");
        drop.style.left = r.left + "px"; drop.style.width = r.width + "px"; drop.style.top = (into ? r.top : (before ? r.top : r.bottom)) + "px"; drop.style.height = into ? r.height + "px" : "";
      }
      function up(ev2) {
        document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); drop.hidden = true; el.classList.remove("kt-drag"); clearInterval(auto);
        if (!moved) { select(el); blockMenu(el, ev2.clientX, ev2.clientY); return; }
        if (target && target !== el) {
          if (into) target.appendChild(el); else if (before) target.before(el); else target.after(el);
          snap(true);
        }
        select(el);
      }
      document.addEventListener("pointermove", move); document.addEventListener("pointerup", up);
    }

    /* ---------- レイアウトの操作（段組み・複製・削除・移動） ---------- */
    function wrapCols(el, n, cls) {
      var cols = h("div", { class: "kt-cols" + (cls ? " " + cls : "") });
      for (var i = 0; i < n; i++) cols.appendChild(h("div", { class: "kt-col" }));
      el.before(cols); cols.firstChild.appendChild(el);
      for (var j = 1; j < n; j++) cols.children[j].appendChild(h("p", { html: "<br>" }));
      snap(true); select(cols);
    }
    function unwrapCols(cols) {
      var nodes = []; Array.prototype.forEach.call(cols.querySelectorAll(":scope>.kt-col"), function (c) { while (c.firstChild) nodes.push(c.firstChild), c.removeChild(c.firstChild); });
      nodes.forEach(function (n) { if (!(n.nodeType === 1 && isEmptyP(n))) cols.before(n); }); cols.remove(); snap(true); select(null);
    }
    function dup(el) { var c = el.cloneNode(true); c.classList.remove("kt-sel", "kt-hov"); el.after(c); snap(true); select(c); }
    function del(el) { var nx = el.nextElementSibling || el.previousElementSibling || el.parentNode; el.remove(); if (!doc.children.length) doc.appendChild(h("p", { html: "<br>" })); snap(true); select(nx !== doc && doc.contains(nx) ? blockOf(nx) : null); }
    function nudge(el, dir) {
      var sib = dir < 0 ? el.previousElementSibling : el.nextElementSibling; if (!sib) return;
      if (dir < 0) sib.before(el); else sib.after(el); snap(true); select(el); scrollInto(el);
    }
    function parentBlock(el) { var p = el.parentNode; return p && p !== doc ? blockOf(p) : null; }
    function lbtn(label, title, fn) { return h("button", { type: "button", class: "kte-lb", title: title, on: { click: function () { if (S.sel) fn(S.sel); } } }, label); }
    function refreshLayoutBar() {
      layoutbar.hidden = S.mode !== "layout";
      if (S.mode !== "layout") return;
      var el = S.sel;
      layoutbar.replaceChildren(
        h("span", { class: "kte-lb-t", text: el ? "選択中：" + describe(el) : "ブロックをクリックして選びます" }),
        lbtn("↑", "上へ", function (e) { nudge(e, -1); }), lbtn("↓", "下へ", function (e) { nudge(e, 1); }),
        lbtn("親", "ひとつ外側を選ぶ", function (e) { var p = parentBlock(e); if (p) select(p); }),
        lbtn("複製", "コピーを下に作る", dup), lbtn("削除", "このブロックを消す", del),
        lbtn("2段に", "このブロックを2段組みの左へ入れる", function (e) { wrapCols(e, 2); }), lbtn("3段に", "3段組みに入れる", function (e) { wrapCols(e, 3); }),
        lbtn("段組み解除", "段組みをばらす", function (e) { var c = e.classList.contains("kt-cols") ? e : e.closest(".kt-cols"); if (c && doc.contains(c)) unwrapCols(c); }),
        lbtn("左寄せ", "左に寄せる", function (e) { setAlign(e, "left"); }), lbtn("中央", "中央に置く", function (e) { setAlign(e, "center"); }), lbtn("右寄せ", "右に寄せる", function (e) { setAlign(e, "right"); }),
        lbtn("回り込み左", "文章を右に回り込ませる（画像を左へ）", function (e) { setAlign(e, "wrapl"); }), lbtn("回り込み右", "文章を左に回り込ませる（画像を右へ）", function (e) { setAlign(e, "wrapr"); })
      );
    }
    function setAlign(el, a) {
      if (el.classList.contains("kt-item")) return;
      var fig = el.tagName === "FIGURE" || el.tagName === "IMG" || el.classList.contains("kt-video") || el.classList.contains("kt-canvas") || el.tagName === "TABLE" || el.classList.contains("kt-cols") || el.tagName === "DIV";
      var cls = ["kt-left", "kt-right", "kt-wrapl", "kt-wrapr", "kt-center"];
      if (el.tagName === "FIGURE") { cls.forEach(function (c) { el.classList.remove(c); }); if (a !== "center") el.classList.add({ left: "kt-left", right: "kt-right", wrapl: "kt-wrapl", wrapr: "kt-wrapr" }[a]); }
      else if (fig && (el.classList.contains("kt-video") || el.classList.contains("kt-canvas") || el.tagName === "TABLE" || el.classList.contains("kt-cols") || el.tagName === "DIV")) {
        el.style.marginLeft = a === "left" || a === "wrapl" ? "0" : "auto"; el.style.marginRight = a === "right" || a === "wrapr" ? "0" : "auto";
        if (a === "wrapl") { el.style.float = "left"; el.style.marginRight = "1.3em"; } else if (a === "wrapr") { el.style.float = "right"; el.style.marginLeft = "1.3em"; } else el.style.float = "none";
        if (!el.style.width) el.style.width = "50%";
      } else { el.style.textAlign = a === "wrapl" ? "left" : a === "wrapr" ? "right" : a; }
      snap(true); select(el);
    }

    /* ---------- 右の設定（インスペクター）と各タブ ---------- */
    var tabs = ["部品", "コマンド", "設定", "目次", "画像"];
    var tabBtns = {}, tabPanes = {};
    var tabBar = h("div", { class: "kte-tabs", role: "tablist" });
    tabs.forEach(function (t) {
      tabBtns[t] = h("button", { type: "button", role: "tab", class: "kte-tab", text: t, on: { click: function () { showTab(t); } } });
      tabPanes[t] = h("div", { class: "kte-pane", role: "tabpanel", hidden: true });
      tabBar.appendChild(tabBtns[t]);
    });
    side.append(tabBar); tabs.forEach(function (t) { side.appendChild(tabPanes[t]); });
    function showTab(t) { tabs.forEach(function (x) { tabBtns[x].setAttribute("aria-selected", String(x === t)); tabPanes[x].hidden = x !== t; }); S.tab = t; if (t === "目次") refreshOutline(); if (t === "画像") opts.refreshLibrary && opts.refreshLibrary(); if (t === "設定") refreshSide(); }
    // コマンド（コンボ集と同じアイコン）
    (function () {
      var pane = tabPanes["コマンド"]; pane.classList.add("kte-pal");
      var keep = function (e) { e.preventDefault(); };
      function box(title, note) { var g = h("div", { class: "kte-grp" }, h("h4", { text: title })); if (note) g.appendChild(h("p", { class: "kte-hint", text: note })); pane.appendChild(g); return g; }
      function ibtn(html, label, cls) { var b = h("button", { type: "button", class: "kte-ic " + (cls || ""), title: label, "aria-label": label }); b.innerHTML = html; b.addEventListener("mousedown", keep); b.addEventListener("click", function () { insertInline(html); }); return b; }
      var DN = { 1: "左下", 2: "下", 3: "右下", 4: "左", 5: "ニュートラル", 6: "右", 7: "左上", 8: "上", 9: "右上" }, GRID = [7, 8, 9, 4, 5, 6, 1, 2, 3];
      var g1 = box("方向キー（白＝タップ）", "押すと、いまの文字の位置に入ります。文字の中を一度クリックしておいてください。");
      var gr = h("div", { class: "kte-icgrid kte-icg3" });
      GRID.forEach(function (n) { gr.appendChild(ibtn(Core.ciHtml(n === 5 ? "nn" : "d" + n, n === 5 ? "n" : String(n)), "白い矢印：" + DN[n] + "（" + n + "）")); });
      g1.appendChild(gr);
      var g2 = box("方向キー（黒＝ホールド）", "方向を押し続けるときに使います（6^ のように入ります）。");
      var gb = h("div", { class: "kte-icgrid kte-icg3" });
      GRID.forEach(function (n) { if (n === 5) gb.appendChild(h("span")); else gb.appendChild(ibtn(Core.ciHtml("h" + n, n + "^"), "黒い矢印：" + DN[n] + "（" + n + "^）")); });
      g2.appendChild(gb);
      var g3 = box("ボタン"), gB = h("div", { class: "kte-icgrid kte-icg5" });
      [["LP", "b1"], ["RP", "b2"], ["LK", "b3"], ["RK", "b4"], ["WP", "b12"], ["WK", "b34"], ["LP+LK", "b13"], ["RP+RK", "b24"], ["LP+RK", "b14"], ["RP+LK", "b23"], ["WP+LK", "b123"], ["WP+RK", "b124"], ["LP+WK", "b134"], ["RP+WK", "b234"], ["WP+WK", "b1234"]].forEach(function (x) {
        var d = x[1].slice(1), lab = /^(12|34)$/.test(d) ? x[0] : d.split("").map(function (k) { return ["", "LP", "RP", "LK", "RK"][k]; }).join("+");
        gB.appendChild(ibtn(Core.ciHtml(x[1], lab), x[0] === "WP" ? "WP（LP+RP）" : x[0] === "WK" ? "WK（LK+RK）" : x[0]));
      });
      g3.appendChild(gB);
      var g4 = box("つなぐ記号"), gS = h("div", { class: "kte-capgrid" });
      [["＞", "次の入力へ", Core.sepHtml()], [",", "続けて入力", '<span class="kt-ct">,</span>'], ["+", "同時押し", '<span class="kt-ct">+</span>'], ["～", "つなぐ", '<span class="kt-ct">～</span>']].forEach(function (x) {
        var b = h("button", { type: "button", class: "kte-cap", text: x[0], title: x[1], "aria-label": x[1] }); b.addEventListener("mousedown", keep); b.addEventListener("click", function () { insertInline(x[2]); }); gS.appendChild(b);
      });
      g4.appendChild(gS);
      var g5 = box("カプセル（色つきの言葉）"), gC = h("div", { class: "kte-capgrid kte-capgrid2" });
      ["立ち途中", "(T)", "強k", "前ダッシュ", "HB", "HBC", "(ディレイ)", "左横移動", "右横移動", "左横歩き", "右横歩き", "微歩き", "バックステップ", "ジャスト", "ホールド"].forEach(function (k) {
        var c = Core.CAPS[k], html = Core.capHtml(k), b = h("button", { type: "button", class: "kte-capb", title: c[2] || c[1], "aria-label": c[2] || c[1] }); b.innerHTML = html; b.addEventListener("mousedown", keep); b.addEventListener("click", function () { insertInline(html); }); gC.appendChild(b);
      });
      g5.appendChild(gC);
      var g6 = box("文字から入れる", "コンボ集と同じ書き方で打つと、アイコンになって入ります。　例：強k＞6LP＞2RP＞HB");
      var inp = h("input", { type: "text", class: "kte-fi kte-cin", placeholder: "例：強k＞6LP＞2RP＞HB", "aria-label": "コンボの文字" });
      var prev = h("div", { class: "kt-body kte-cprev", "aria-live": "polite" });
      inp.addEventListener("input", function () { prev.innerHTML = Core.recipe(inp.value); });
      var go = h("button", { type: "button", class: "kte-b kte-wide", text: "アイコンにして入れる" });
      go.addEventListener("click", function () { var v = inp.value.trim(); if (!v) return; var html = Core.recipe(v); if (!Core.recipeHasIcon(html)) { opts.say && opts.say("アイコンになる文字が見つかりませんでした（数字・LP/RP/LK/RK・強k・HB など）", "bad"); return; } insertInline(html); });
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); go.click(); } });
      g6.append(inp, prev, go);
      var g7 = box("技表記（df+2, 1, 2 の形）", "鉄拳の一般的な書き方でも入れられます。方向（d・df・f・b など）とボタン（1〜4）が、同じアイコンになります。");
      var inp2 = h("input", { type: "text", class: "kte-fi kte-cin", placeholder: "例：df+2, 1, 2", "aria-label": "技表記の文字" });
      var go2 = h("button", { type: "button", class: "kte-b kte-wide", text: "アイコンにして入れる" });
      go2.addEventListener("click", function () { var v = inp2.value.trim(); if (!v) return; var n = Core.notation(v); if (!n.known) { opts.say && opts.say("読み取れる技表記がありませんでした", "bad"); return; } insertInline(n.html); });
      inp2.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); go2.click(); } });
      g7.append(inp2, go2);
    })();
    // 部品
    (function () {
      var pane = tabPanes["部品"], groups = {};
      BLOCKS.forEach(function (b) { (groups[b.g] = groups[b.g] || []).push(b); });
      var tpl = h("div", { class: "kte-grp" }, h("h4", { text: "記事のひな形（いまの本文を置き換えます）" }));
      Object.keys(TEMPLATES).forEach(function (k) { tpl.appendChild(h("button", { type: "button", class: "kte-blk", text: TEMPLATES[k].label, on: { click: function () { opts.confirm("ひな形に置き換えますか？", "いまの本文は消えます（元に戻す で戻せます）。", "置き換える").then(function (ok) { if (ok) { snap(true); setHTML(TEMPLATES[k].html); S.undo = [S.undo[0]]; snap(true); changed(); } }); } } })); });
      pane.appendChild(h("p", { class: "kte-hint", text: "押すと、いまの位置（選んでいるブロックの次）に入ります。書くモードでは、空の行で「/」を打っても入れられます。" }));
      Object.keys(groups).forEach(function (g) {
        var box = h("div", { class: "kte-grp" }, h("h4", { text: g }));
        if (g === "囲み") {
          var csSel = h("select", { class: "kte-sel", "aria-label": "これから足す囲みのデザイン", title: "これから足す囲みのデザイン" });
          CALLOUT_STYLES.forEach(function (o) { csSel.appendChild(new Option(o[1], o[0])); });
          csSel.addEventListener("change", function () { S.csStyle = csSel.value; });
          box.append(h("p", { class: "kte-hint", text: "足す囲みのデザイン（あとから「設定」でも変えられます）" }), csSel);
        }
        groups[g].forEach(function (b) { box.appendChild(h("button", { type: "button", class: "kte-blk", text: b.label, on: { click: function () { addBlock(b); } } })); });
        pane.appendChild(box);
      });
      pane.appendChild(partsBox); partsRender();
      pane.appendChild(tpl);
    })();
    var outlineBox = h("div", { class: "kte-outline" });
    tabPanes["目次"].append(h("p", { class: "kte-hint", text: "大見出し・中見出しの一覧です。押すと、その場所へ移ります。" }), outlineBox);
    function refreshOutline() {
      var rows = []; doc.querySelectorAll("h2,h3").forEach(function (e) { if (e.textContent.trim()) rows.push(e); });
      outlineBox.replaceChildren();
      if (!rows.length) outlineBox.appendChild(h("p", { class: "kte-hint", text: "見出しがまだありません。" }));
      rows.forEach(function (e) { outlineBox.appendChild(h("button", { type: "button", class: "kte-ol kte-ol-" + e.tagName.toLowerCase(), text: e.textContent.trim(), on: { click: function () { select(e); scrollInto(e); e.scrollIntoView({ block: "center" }); } } })); });
    }
    var libBox = h("div", { class: "kte-lib" });
    tabPanes["画像"].append(h("div", { class: "kte-libbar" },
      h("button", { type: "button", class: "kte-blk kte-primary", text: "画像を取り込む", on: { click: function () { pickFiles(); } } }),
      h("button", { type: "button", class: "kte-blk", text: "更新", on: { click: function () { opts.refreshLibrary && opts.refreshLibrary(true); } } })),
      h("p", { class: "kte-hint", text: "押すと本文に入ります。ドラッグして、本文の好きな場所（自由配置の枠の中でも）に置くこともできます。パソコンの画像を、本文へ直接ドラッグ・貼り付けもできます。" }), libBox);
    function pickFiles() {
      var inp = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif,image/avif", multiple: true });
      inp.addEventListener("change", function () { uploadFiles(inp.files); }); inp.click();
    }
    function setLibrary(items) {
      S.library = items || []; libBox.replaceChildren();
      if (!S.library.length) { libBox.appendChild(h("p", { class: "kte-hint", text: "画像はまだありません。" })); return; }
      S.library.forEach(function (it) {
        var im = h("img", { src: API + "/api/v1/kaitai/file/" + it.sha, alt: it.name || "", draggable: "true", loading: "lazy", title: (it.name || "画像") + "（" + (it.w || "?") + "×" + (it.h || "?") + "）" });
        im.addEventListener("dragstart", function (e) { e.dataTransfer.setData("application/x-kt-image", JSON.stringify({ sha: it.sha, w: it.w, h: it.h })); e.dataTransfer.effectAllowed = "copy"; });
        var cell = h("button", { type: "button", class: "kte-libcell", on: { click: function () {
          var s = S.sel; if (S.mode === "layout" && s && s.classList.contains("kt-canvas")) { var item = canvasItemFor(s, it, 50, 50); s.appendChild(item); prepEditable(); snap(true); select(item); }
          else insertImage(it);
        } } }, im, h("span", { text: it.used_by && it.used_by.length ? "使用中" : "未使用" }));
        libBox.appendChild(cell);
      });
    }
    // 設定（選んでいるブロックの見た目）
    var inspector = h("div", { class: "kte-insp" });
    tabPanes["設定"].append(inspector);
    function row(label, input) { return h("label", { class: "kte-row" }, h("span", { text: label }), input); }
    function styleNum(el, prop, unit, min, max, step, label, def) {
      var cur = parseFloat(el.style[prop]); var inp = h("input", { type: "range", min: min, max: max, step: step, value: isNaN(cur) ? def : cur });
      var out = h("output", { text: isNaN(cur) ? "既定" : cur + unit });
      inp.addEventListener("input", function () { el.style[prop] = inp.value + unit; out.textContent = inp.value + unit; drawOverlay(); });
      inp.addEventListener("change", function () { snap(true); });
      var rs = h("button", { type: "button", class: "kte-mini", text: "戻す", on: { click: function () { el.style[prop] = ""; if (!el.getAttribute("style")) el.removeAttribute("style"); snap(true); refreshSide(); drawOverlay(); } } });
      return h("div", { class: "kte-row kte-rowr" }, h("span", { text: label }), inp, out, rs);
    }
    function styleColor(el, prop, label) {
      var cur = el.style[prop], hex = /^#[0-9a-f]{6}$/i.test(cur) ? cur : "#ffffff";
      var inp = h("input", { type: "color", value: hex });
      inp.addEventListener("input", function () { el.style[prop] = inp.value; });
      inp.addEventListener("change", function () { snap(true); refreshSideLight(); });
      var rs = h("button", { type: "button", class: "kte-mini", text: "なし", on: { click: function () { el.style[prop] = ""; if (!el.getAttribute("style")) el.removeAttribute("style"); snap(true); refreshSide(); } } });
      return h("div", { class: "kte-row kte-rowr" }, h("span", { text: label }), inp, h("output", { text: cur ? "指定あり" : "既定" }), rs);
    }
    var SWATCH = [["なし", ""], ["青", "rgba(90,168,255,0.16)"], ["桃", "rgba(255,122,138,0.16)"], ["緑", "rgba(111,211,154,0.16)"], ["金", "rgba(242,193,78,0.18)"], ["紫", "rgba(170,130,255,0.18)"], ["灰", "rgba(160,165,190,0.16)"]];
    function swatchRow(el) {
      var wrap = h("div", { class: "kte-swatch" }, h("span", { text: "ブロックの色（ワンタッチ）" }));
      var box = h("div", { class: "kte-swrow" });
      SWATCH.forEach(function (o) {
        var b = h("button", { type: "button", class: "kte-sw", title: o[0] + (o[1] ? "の背景にする" : "（背景を消す）"), "aria-label": "背景を" + o[0] + "にする", text: o[1] ? "" : "✕" });
        if (o[1]) b.style.background = o[1].replace(/0\.1[68]|0\.18/, "0.55");
        b.addEventListener("click", function () {
          el.style.backgroundColor = o[1];
          if (o[1]) { if (!el.style.padding && !el.style.paddingTop) el.style.padding = "0.5em 0.8em"; if (!el.style.borderRadius) el.style.borderRadius = "8px"; }
          else { if (!el.getAttribute("style")) el.removeAttribute("style"); }
          snap(true); refreshSide();
        });
        box.appendChild(b);
      });
      wrap.appendChild(box); return wrap;
    }
    function selectRow(label, options, cur, fn) {
      var s = h("select"); options.forEach(function (o) { s.appendChild(new Option(o[1], o[0])); }); s.value = cur;
      s.addEventListener("change", function () { fn(s.value); snap(true); refreshSide(); drawOverlay(); });
      return row(label, s);
    }
    function textRow(label, value, fn, ph) {
      var i = h("input", { type: "text", value: value || "", placeholder: ph || "" }); i.addEventListener("change", function () { fn(i.value); snap(true); refreshSide(); }); return row(label, i);
    }
    function classSwitch(el, label, list) {
      var cur = ""; list.forEach(function (o) { if (o[0] && el.classList.contains(o[0])) cur = o[0]; });
      return selectRow(label, list, cur, function (v) { list.forEach(function (o) { if (o[0]) el.classList.remove(o[0]); }); if (v) el.classList.add(v); });
    }
    function refreshSideLight() { if (S.tab === "設定") refreshSide(); drawOverlay(); }
    function refreshSide() {
      if (!inspector) return;
      var el = S.sel; inspector.replaceChildren();
      if (!el || !doc.contains(el)) { inspector.appendChild(h("p", { class: "kte-hint", text: "本文のブロック（段落・画像・枠など）をクリックすると、ここで幅・位置・色などを変えられます。レイアウトモードでは、クリックで選びドラッグで動かせます。" })); return; }
      inspector.appendChild(h("h4", { text: describe(el) + "の設定" }));
      var add = function (n) { inspector.appendChild(n); };
      if (el.classList.contains("kt-item")) {
        ["left", "top", "width", "height"].forEach(function (p, i) { add(styleNum(el, p, "%", p === "width" || p === "height" ? 3 : -20, p === "width" || p === "height" ? 100 : 100, 0.5, ["左から", "上から", "幅", "高さ"][i], 20)); });
        add(styleNum(el, "zIndex", "", 0, 20, 1, "重なり（大きいほど手前）", 1)); el.style.zIndex && (el.style.zIndex = el.style.zIndex.replace(/px|%/g, ""));
        add(styleNum(el, "opacity", "", 0.1, 1, 0.05, "透明度", 1));
        if (!el.querySelector("img")) { add(styleNum(el, "fontSize", "em", 0.6, 4, 0.1, "文字の大きさ", 1)); add(styleColor(el, "color", "文字色")); add(styleColor(el, "backgroundColor", "背景色")); add(classSwitch(el, "ふち", [["", "なし"], ["kt-label", "ラベル風（背景＋ふち）"]])); }
        add(styleNum(el, "borderRadius", "px", 0, 60, 1, "角の丸み", 0));
        add(h("button", { type: "button", class: "kte-blk", text: "手前に出す", on: { click: function () { var m = 1; el.parentNode.querySelectorAll(".kt-item").forEach(function (x) { m = Math.max(m, parseInt(x.style.zIndex) || 1); }); el.style.zIndex = String(Math.min(m + 1, 40)); snap(true); refreshSide(); } } }));
        return;
      }
      if (el.classList.contains("kt-canvas")) {
        add(selectRow("縦横の比率", [["16 / 9", "16:9（横長）"], ["4 / 3", "4:3"], ["1 / 1", "正方形"], ["3 / 4", "3:4（縦長）"], ["21 / 9", "21:9（ワイド）"], ["2 / 1", "2:1"]], (el.style.aspectRatio || "16 / 9").replace(/\s*\/\s*/, " / "), function (v) { el.style.aspectRatio = v; }));
        add(styleColor(el, "backgroundColor", "背景色")); add(styleNum(el, "width", "%", 20, 100, 5, "幅", 100));
        add(h("div", { class: "kte-btnrow" },
          h("button", { type: "button", class: "kte-blk", text: "文字を足す", on: { click: function () { var it = fromHTML('<div class="kt-item kt-label" style="left:30%;top:40%;width:34%"><p>文字</p></div>'); el.appendChild(it); snap(true); select(it); } } }),
          h("button", { type: "button", class: "kte-blk", text: "画像を足す", on: { click: function () { opts.pickImage && opts.pickImage(function (it) { var n = canvasItemFor(el, it, 50, 50); el.appendChild(n); prepEditable(); snap(true); select(n); }); } } })));
        add(h("p", { class: "kte-hint", text: "レイアウトモードで、部品を本体ドラッグで動かし、角で大きさを変えます（Alt で細かく、Shift で縦横比を自由に）。" }));
        return;
      }
      if (el.classList.contains("kt-video")) {
        var y = el.getAttribute("data-yt");
        add(h("p", { class: "kte-hint", text: "動画 ID：" + y + "　開始：" + (el.getAttribute("data-start") || 0) + " 秒" }));
        add(h("button", { type: "button", class: "kte-blk", text: "動画の URL・説明を変える", on: { click: function () { askVideo(el); } } }));
        add(styleNum(el, "width", "%", 30, 100, 5, "幅", 100));
        add(selectRow("位置", [["", "中央"], ["left", "左"], ["right", "右"]], el.style.marginLeft === "0px" ? "left" : (el.style.marginRight === "0px" ? "right" : ""), function (v) { el.style.marginLeft = v === "left" ? "0" : "auto"; el.style.marginRight = v === "right" ? "0" : "auto"; }));
        return;
      }
      if (el.tagName === "FIGURE" || el.tagName === "IMG") {
        var img = el.tagName === "IMG" ? el : el.querySelector("img");
        add(styleNum(el, "width", "%", 10, 100, 5, "幅", 100));
        add(selectRow("位置・回り込み", [["", "中央"], ["kt-left", "左"], ["kt-right", "右"], ["kt-wrapl", "左（文章が右に回り込む）"], ["kt-wrapr", "右（文章が左に回り込む）"]], ["kt-left", "kt-right", "kt-wrapl", "kt-wrapr"].filter(function (c) { return el.classList.contains(c); })[0] || "", function (v) { ["kt-left", "kt-right", "kt-wrapl", "kt-wrapr"].forEach(function (c) { el.classList.remove(c); }); if (v) el.classList.add(v); }));
        add(classSwitch(el, "飾り", [["", "なし"], ["kt-frame", "額縁"], ["kt-shadow", "影"], ["kt-round", "丸く切り抜く"]]));
        if (img) {
          add(textRow("画像の説明（代替文）", img.getAttribute("alt"), function (v) { img.setAttribute("alt", v.slice(0, 200)); }, "読み上げ用の説明"));
          var cap = el.querySelector("figcaption");
          add(textRow("キャプション", cap ? cap.textContent : "", function (v) { var c = el.querySelector("figcaption"); if (!v) { if (c) c.remove(); return; } if (!c) { c = document.createElement("figcaption"); el.appendChild(c); } c.textContent = v; }, "画像の下に出す文字"));
        }
        add(h("button", { type: "button", class: "kte-blk", text: "文章の回り込みを終わらせる", on: { click: function () { var c = fromHTML('<hr class="kt-clear">'); el.after(c); snap(true); } } }));
        return;
      }
      if (el.classList.contains("kt-cols")) {
        add(classSwitch(el, "列の比率", [["", "2列（1:1）"], ["kt-c3", "3列"], ["kt-c4", "4列"], ["kt-c21", "2:1"], ["kt-c12", "1:2"], ["kt-c31", "3:1"], ["kt-c13", "1:3"]]));
        add(styleNum(el, "gap", "em", 0, 4, 0.1, "列のすき間", 1.2));
        add(h("div", { class: "kte-btnrow" },
          h("button", { type: "button", class: "kte-blk", text: "列を足す", on: { click: function () { el.appendChild(h("div", { class: "kt-col" }, h("p", { html: "<br>" }))); snap(true); drawOverlay(); } } }),
          h("button", { type: "button", class: "kte-blk", text: "最後の列を消す", on: { click: function () { var cs = el.querySelectorAll(":scope>.kt-col"); if (cs.length > 1) { cs[cs.length - 1].remove(); snap(true); drawOverlay(); } } } })));
        add(classSwitch(el, "スマホ", [["", "1列に積む"], ["kt-keep2", "2列のまま"]]));
        add(styleColor(el, "backgroundColor", "背景色"));
        return;
      }
      if (el.classList.contains("kt-callout")) {
        var cur = ""; CALLOUTS.forEach(function (c) { if (el.classList.contains("kt-" + c[0])) cur = c[0]; });
        add(selectRow("種類", CALLOUTS.map(function (c) { return [c[0], c[1]]; }), cur || "info", function (v) { CALLOUTS.forEach(function (c) { el.classList.remove("kt-" + c[0]); }); el.classList.add("kt-" + v); }));
        add(classSwitch(el, "枠のデザイン", CALLOUT_STYLES));
        if (el.tagName === "DETAILS") {
          var chk = h("input", { type: "checkbox" }); chk.checked = el.hasAttribute("open");
          chk.addEventListener("change", function () { if (chk.checked) el.setAttribute("open", ""); else el.removeAttribute("open"); snap(true); });
          add(h("label", { class: "kte-row" }, h("span", { text: "公開ページで、はじめから開いておく" }), chk));
        }
      }
      if (el.tagName === "TABLE") {
        add(h("div", { class: "kte-btnrow" },
          h("button", { type: "button", class: "kte-blk", text: "行を足す", on: { click: function () { var tb = el.tBodies[0] || el; var cols = el.rows[0] ? el.rows[0].cells.length : 1; var tr = h("tr"); for (var i = 0; i < cols; i++) tr.appendChild(h("td", { text: "　" })); tb.appendChild(tr); snap(true); drawOverlay(); } } }),
          h("button", { type: "button", class: "kte-blk", text: "列を足す", on: { click: function () { Array.prototype.forEach.call(el.rows, function (r, i) { r.appendChild(h(r.parentNode.tagName === "THEAD" ? "th" : "td", { text: r.parentNode.tagName === "THEAD" ? "項目" : "　" })); }); snap(true); drawOverlay(); } } }),
          h("button", { type: "button", class: "kte-blk", text: "最後の行を消す", on: { click: function () { if (el.rows.length > 1) { el.deleteRow(-1); snap(true); drawOverlay(); } } } }),
          h("button", { type: "button", class: "kte-blk", text: "最後の列を消す", on: { click: function () { if (el.rows[0] && el.rows[0].cells.length > 1) { Array.prototype.forEach.call(el.rows, function (r) { r.deleteCell(-1); }); snap(true); drawOverlay(); } } } })));
        add(styleNum(el, "width", "%", 30, 100, 5, "幅", 100));
      }
      if (el.tagName === "A" || (el.querySelector && el.querySelector("a.kt-btn") && el.children.length === 1)) {
        var a = el.tagName === "A" ? el : el.querySelector("a.kt-btn");
        add(h("button", { type: "button", class: "kte-blk", text: "ボタンの文字・リンク先を変える", on: { click: function () { askButton(a); } } }));
        add(classSwitch(a, "形", [["", "塗りつぶし"], ["kt-ghost", "ふちだけ"]]));
      }
      add(selectRow("文字の位置", [["", "既定（左）"], ["left", "左"], ["center", "中央"], ["right", "右"], ["justify", "両端"]], el.style.textAlign || "", function (v) { el.style.textAlign = v; }));
      if (!/^(HR|TABLE)$/.test(el.tagName)) add(styleNum(el, "fontSize", "em", 0.6, 4, 0.05, "文字の大きさ", 1));
      add(swatchRow(el));
      add(styleColor(el, "color", "文字色")); add(styleColor(el, "backgroundColor", "背景色"));
      add(styleNum(el, "marginTop", "em", 0, 6, 0.1, "上の余白", 1)); add(styleNum(el, "marginBottom", "em", 0, 6, 0.1, "下の余白", 1));
      add(styleNum(el, "paddingTop", "em", 0, 4, 0.1, "内側の余白（上下）", 0)); el.style.paddingTop && null;
      add(styleNum(el, "borderRadius", "px", 0, 40, 1, "角の丸み", 0));
      if (!/^(HR|TABLE|UL|OL)$/.test(el.tagName)) add(styleNum(el, "width", "%", 10, 100, 5, "幅", 100));
      if (/^H[2-4]$/.test(el.tagName)) add(selectRow("見出しの大きさ", [["H2", "大見出し"], ["H3", "中見出し"], ["H4", "小見出し"]], el.tagName, function (v) { var n = document.createElement(v.toLowerCase()); while (el.firstChild) n.appendChild(el.firstChild); Array.prototype.forEach.call(el.attributes, function (a) { n.setAttribute(a.name, a.value); }); el.replaceWith(n); S.sel = n; n.classList.add("kt-sel"); }));
    }

    var docListeners = [];
    function onDoc(type, fn) { document.addEventListener(type, fn); docListeners.push([type, fn]); }
    /* ---------- ブロックの掴み手（いつも左に出る）・メニュー・＋ボタン ---------- */
    var ovlTimer = 0;
    function scheduleOverlay() { if (ovlTimer) return; ovlTimer = requestAnimationFrame(function () { ovlTimer = 0; drawOverlay(); }); }
    function drawGrips() {
      Array.prototype.forEach.call(doc.children, function (el) {
        if (el.nodeType !== 1) return;
        var r = rectIn(el); if (r.h < 4) return;
        addGrip(el, r, false);
      });
      var hb = S.hovB; if (hb && doc.contains(hb) && hb.parentNode !== doc) addGrip(hb, rectIn(hb), true);
    }
    function addGrip(el, r, nested) {
      var cls = "kte-ovl-grip" + (nested ? " kte-nested" : "") + (S.sel === el ? " kte-on" : "");
      var grip = h("div", { class: cls, title: "つかんで動かす　（クリックでメニュー）", text: "⠿" });
      grip.style.left = (nested ? Math.max(2, r.x - 24) : 22) + "px"; grip.style.top = (r.y + 2) + "px";
      grip.addEventListener("pointerdown", function (e) { startMove(e, el); });
      overlay.appendChild(grip);
      if (!nested) {
        var plus = h("div", { class: "kte-ovl-plus", title: "この下に部品を足す", text: "＋" });
        plus.style.left = "1px"; plus.style.top = (r.y + 2) + "px";
        plus.addEventListener("pointerdown", function (e) { e.preventDefault(); e.stopPropagation(); });
        plus.addEventListener("click", function (e) { e.preventDefault(); addBelow(el); });
        overlay.appendChild(plus);
      }
    }
    function addBelow(el) {
      if (S.mode !== "write") setMode("write");
      var p = h("p", { html: "<br>" });
      if (isEmptyP(el)) p = el; else el.after(p);
      prepEditable(); snap(true); placeCaret(p); setTimeout(function () { slashOpen(true); }, 0);
    }
    doc.addEventListener("mouseover", function (e) {
      var b = blockOf(e.target); if (b && b.parentNode === doc) b = null;
      if (b === S.hovB) return; S.hovB = b; scheduleOverlay();
    });
    var bmenu = null;
    function closeBmenu() { if (bmenu) { bmenu.remove(); bmenu = null; } document.removeEventListener("pointerdown", bmenuOutside, true); }
    function bmenuOutside(e) { if (bmenu && !bmenu.contains(e.target)) closeBmenu(); }
    function blockMenu(el, x, y) {
      closeBmenu();
      var items = [
        ["上へ動かす", function () { nudge(el, -1); }], ["下へ動かす", function () { nudge(el, 1); }],
        ["複製する", function () { dup(el); }], ["上に空きの行を足す", function () { var p = h("p", { html: "<br>" }); el.before(p); snap(true); }],
        ["下に空きの行を足す", function () { addBelow(el); }],
        ["2 段組みに入れる", function () { wrapCols(el, 2); }], ["3 段組みに入れる", function () { wrapCols(el, 3); }],
        ["段組みをばらす", function () { var c = el.classList.contains("kt-cols") ? el : el.closest(".kt-cols"); if (c && doc.contains(c)) unwrapCols(c); }],
        ["設定を開く（右のパネル）", function () { select(el); showTab("設定"); }],
        ["部品として保存（あとで再利用）", function () { saveAsPart(el); }],
        ["削除する", function () { del(el); }, "kte-danger"]
      ];
      if (plainBlock(el) && !hasNotation(el)) { items.splice(items.length - 1, 0, ["コンボ表記（強k＞6LP など）をアイコンにする", function () { toRecipe(el); }]); items.splice(items.length - 1, 0, ["技表記（df+2, 1, 2）をアイコンにする", function () { toNotation(el); }]); }
      if (plainBlock(el) && hasNotation(el)) items.splice(items.length - 1, 0, ["アイコンを文字に戻す", function () { fromNotation(el); }]);
      if (/^(P|H2|H3|H4)$/.test(el.tagName) && el.textContent.trim()) items.splice(items.length - 1, 0, ["画像（PNG）で保存", function () { exportPNG(el); }]);
      bmenu = h("div", { class: "kte-bmenu", role: "menu" });
      items.forEach(function (it) { bmenu.appendChild(h("button", { type: "button", role: "menuitem", class: "kte-bmi " + (it[2] || ""), text: it[0], on: { click: function () { closeBmenu(); it[1](); scheduleOverlay(); } } })); });
      root.appendChild(bmenu);
      var rr = root.getBoundingClientRect();
      bmenu.style.left = Math.min(Math.max(8, x - rr.left), rr.width - 220) + "px"; bmenu.style.top = Math.max(8, y - rr.top) + "px";
      setTimeout(function () { document.addEventListener("pointerdown", bmenuOutside, true); }, 0);
    }
    /* ---------- 表：スプレッドシートのように ---------- */
    function tGrid(t) {
      var m = [], pos = new Map(), trs = Array.prototype.slice.call(t.rows);
      trs.forEach(function (tr, r) {
        m[r] = m[r] || []; var c = 0;
        Array.prototype.forEach.call(tr.cells, function (cell) {
          while (m[r][c]) c++;
          var rs = Math.max(1, parseInt(cell.getAttribute("rowspan"), 10) || 1), cs = Math.max(1, parseInt(cell.getAttribute("colspan"), 10) || 1);
          pos.set(cell, { r: r, c: c, rs: rs, cs: cs });
          for (var i = 0; i < rs; i++) for (var j = 0; j < cs; j++) (m[r + i] = m[r + i] || [])[c + j] = cell;
          c += cs;
        });
      });
      var cols = 0; m.forEach(function (row) { cols = Math.max(cols, row.length); });
      return { m: m, pos: pos, rows: trs.length, cols: cols, trs: trs };
    }
    function newCell(tag, text) { var c = document.createElement(tag); if (text) c.textContent = text; else c.innerHTML = "<br>"; return c; }
    function putCell(tr, cell, col, g) {
      var ref = null;
      Array.prototype.forEach.call(tr.cells, function (x) { var p = g.pos.get(x); if (!ref && p && p.c > col) ref = x; });
      tr.insertBefore(cell, ref);
    }
    function setSpan(cell, name, n) { if (n > 1) cell.setAttribute(name, String(n)); else cell.removeAttribute(name); }
    function addRow(t, r, after) {
      var g = tGrid(t), base = g.trs[r]; if (!base) return;
      var inHead = base.parentNode.tagName === "THEAD"; if (inHead) after = true;
      var at = after ? r + 1 : r, tr = document.createElement("tr"), seen = new Set();
      for (var c = 0; c < g.cols; c++) {
        var above = (g.m[at - 1] || [])[c], below = (g.m[at] || [])[c];
        if (above && below && above === below) { if (!seen.has(above)) { seen.add(above); setSpan(above, "rowspan", g.pos.get(above).rs + 1); } }
        else tr.appendChild(newCell("td"));
      }
      if (after) { if (inHead) { var tb = t.tBodies[0] || t.appendChild(document.createElement("tbody")); tb.insertBefore(tr, tb.firstChild); } else base.after(tr); }
      else base.before(tr);
      return tr;
    }
    function addCol(t, c, after) {
      var g = tGrid(t), at = after ? c + 1 : c, seen = new Set();
      g.trs.forEach(function (tr, r) {
        var left = (g.m[r] || [])[at - 1], right = (g.m[r] || [])[at];
        if (left && right && left === right) { if (!seen.has(left)) { seen.add(left); setSpan(left, "colspan", g.pos.get(left).cs + 1); } return; }
        var head = tr.parentNode.tagName === "THEAD";
        putCell(tr, newCell(head ? "th" : "td", head ? "見出し" : ""), at - 1, g);
      });
    }
    function delRow(t, r) {
      var g = tGrid(t), tr = g.trs[r]; if (!tr) return;
      var seen = new Set();
      (g.m[r] || []).forEach(function (cell) {
        if (!cell || seen.has(cell)) return; seen.add(cell);
        var p = g.pos.get(cell);
        if (p.r < r) setSpan(cell, "rowspan", p.rs - 1);
        else if (p.rs > 1 && g.trs[r + 1]) { var cl = cell.cloneNode(true); setSpan(cl, "rowspan", p.rs - 1); putCell(g.trs[r + 1], cl, p.c - 1, g); }
      });
      tr.remove();
      if (t.tHead && !t.tHead.rows.length) t.tHead.remove();
      if (!t.rows.length) t.remove();
    }
    function delCol(t, c) {
      var g = tGrid(t), seen = new Set();
      g.trs.forEach(function (tr, r) {
        var cell = (g.m[r] || [])[c]; if (!cell || seen.has(cell)) return; seen.add(cell);
        var p = g.pos.get(cell);
        if (p.cs > 1) setSpan(cell, "colspan", p.cs - 1); else cell.remove();
      });
      if (!t.querySelector("td,th")) t.remove();
    }
    function cellEmpty(cell) { return cell && !cell.textContent.trim() && !cell.querySelector("img,.kt-video") && !cell.getAttribute("colspan") && !cell.getAttribute("rowspan"); }
    function lineEmpty(t, isRow, i) {
      var g = tGrid(t);
      if (isRow) return (g.m[i] || []).every(function (c) { return cellEmpty(c); });
      return g.trs.every(function (tr, r) { return cellEmpty((g.m[r] || [])[i]); });
    }
    function retag(cell, tag) {
      if (cell.tagName.toLowerCase() === tag) return cell;
      var n = document.createElement(tag);
      Array.prototype.forEach.call(cell.attributes, function (a) { n.setAttribute(a.name, a.value); });
      while (cell.firstChild) n.appendChild(cell.firstChild);
      cell.replaceWith(n); return n;
    }
    function toggleHeader(t) {
      if (t.tHead && t.tHead.rows.length) {
        var tb = t.tBodies[0] || t.appendChild(document.createElement("tbody")), rows = Array.prototype.slice.call(t.tHead.rows);
        rows.reverse().forEach(function (tr) { Array.prototype.slice.call(tr.cells).forEach(function (c) { retag(c, "td"); }); tb.insertBefore(tr, tb.firstChild); });
        t.tHead.remove();
      } else {
        var first = t.rows[0]; if (!first) return;
        var th = t.createTHead(); t.insertBefore(th, t.firstChild);
        Array.prototype.slice.call(first.cells).forEach(function (c) { retag(c, "th"); });
        th.appendChild(first);
      }
    }
    function expandRange(g, r1, c1, r2, c2) {
      var ch = true;
      while (ch) {
        ch = false;
        for (var r = r1; r <= r2; r++) for (var c = c1; c <= c2; c++) {
          var cell = (g.m[r] || [])[c]; if (!cell) continue; var p = g.pos.get(cell);
          if (p.r < r1) { r1 = p.r; ch = true; } if (p.c < c1) { c1 = p.c; ch = true; }
          if (p.r + p.rs - 1 > r2) { r2 = p.r + p.rs - 1; ch = true; } if (p.c + p.cs - 1 > c2) { c2 = p.c + p.cs - 1; ch = true; }
        }
      }
      return { r1: r1, c1: c1, r2: r2, c2: c2 };
    }
    function setRange(t, a, b) {
      clearRange(true);
      var g = tGrid(t), pa = g.pos.get(a), pb = g.pos.get(b); if (!pa || !pb) return;
      var rg = expandRange(g, Math.min(pa.r, pb.r), Math.min(pa.c, pb.c), Math.max(pa.r + pa.rs - 1, pb.r + pb.rs - 1), Math.max(pa.c + pa.cs - 1, pb.c + pb.cs - 1));
      S.range = { t: t, r1: rg.r1, c1: rg.c1, r2: rg.r2, c2: rg.c2 };
      rangeCells().forEach(function (c) { c.classList.add("kt-csel"); });
      scheduleOverlay();
    }
    function rangeCells() {
      var R = S.range; if (!R || !doc.contains(R.t)) return [];
      var g = tGrid(R.t), out = [], seen = new Set();
      for (var r = R.r1; r <= R.r2; r++) for (var c = R.c1; c <= R.c2; c++) { var x = (g.m[r] || [])[c]; if (x && !seen.has(x)) { seen.add(x); out.push(x); } }
      return out;
    }
    function clearRange(quiet) {
      doc.querySelectorAll(".kt-csel").forEach(function (c) { c.classList.remove("kt-csel"); if (!c.getAttribute("class")) c.removeAttribute("class"); });
      S.range = null; if (!quiet) scheduleOverlay();
    }
    function caretCell() {
      var s = window.getSelection(); if (!s.rangeCount) return null; var n = s.anchorNode; if (!n || !doc.contains(n)) return null;
      var el = n.nodeType === 1 ? n : n.parentElement, c = el && el.closest && el.closest("td,th"); return c && doc.contains(c) ? c : null;
    }
    function curTable() {
      if (S.mode === "html") return null;
      if (S.range && doc.contains(S.range.t)) return S.range.t;
      if (S.mode === "write" && S.tcell && doc.contains(S.tcell)) return S.tcell.closest("table");
      if (S.mode === "layout" && S.sel && S.sel.tagName === "TABLE") return S.sel;
      return null;
    }
    function actCell(t) {
      if (S.range) { var rc = rangeCells(); if (rc[0]) return rc[0]; }
      if (S.tcell && doc.contains(S.tcell) && t.contains(S.tcell)) return S.tcell;
      var last = t.rows[t.rows.length - 1]; return last && last.cells[0];
    }
    function targetCells(t) { if (S.range) return rangeCells(); var c = actCell(t); return c ? [c] : []; }
    function afterTable(cell) { prepEditable(); snap(true); if (cell && doc.contains(cell)) { S.tcell = cell; if (S.mode === "write") placeCaret(cell); } scheduleOverlay(); }
    function tableOp(name, t) {
      var cell = actCell(t); if (!cell) return; var g = tGrid(t), p = g.pos.get(cell), keep = cell;
      if (name === "rowAbove") addRow(t, p.r, false);
      else if (name === "rowBelow") addRow(t, p.r + p.rs - 1, true);
      else if (name === "colLeft") addCol(t, p.c, false);
      else if (name === "colRight") addCol(t, p.c + p.cs - 1, true);
      else if (name === "rowDel") { var rs = S.range ? [S.range.r1, S.range.r2] : [p.r, p.r + p.rs - 1]; for (var r = rs[1]; r >= rs[0]; r--) delRow(t, r); keep = null; clearRange(true); }
      else if (name === "colDel") { var cs = S.range ? [S.range.c1, S.range.c2] : [p.c, p.c + p.cs - 1]; for (var c = cs[1]; c >= cs[0]; c--) delCol(t, c); keep = null; clearRange(true); }
      else if (name === "head") toggleHeader(t);
      else if (name === "merge") {
        if (!S.range) { opts.say && opts.say("結合したいマスを、ドラッグして選んでください", "bad"); return; }
        var cells = rangeCells(), top = cells[0], R = S.range;
        cells.slice(1).forEach(function (x) { if (x.textContent.trim()) { if (top.textContent.trim()) top.appendChild(document.createElement("br")); while (x.firstChild) { if (x.firstChild.nodeName === "BR" && !x.textContent.trim()) { x.removeChild(x.firstChild); } else top.appendChild(x.firstChild); } } x.remove(); });
        setSpan(top, "colspan", R.c2 - R.c1 + 1); setSpan(top, "rowspan", R.r2 - R.r1 + 1); clearRange(true); keep = top;
      }
      else if (name === "split") { var gg = tGrid(t), pp = gg.pos.get(cell); for (var i = 0; i < pp.rs; i++) for (var j = 0; j < pp.cs; j++) { if (!i && !j) continue; putCell(gg.trs[pp.r + i], newCell(cell.tagName.toLowerCase()), pp.c + j, gg); } setSpan(cell, "colspan", 1); setSpan(cell, "rowspan", 1); clearRange(true); }
      else if (name === "plain") t.classList.toggle("kt-plain");
      else if (name === "kill") { var nx = t.nextElementSibling || t.previousElementSibling; t.remove(); clearRange(true); S.tcell = null; snap(true); select(nx && doc.contains(nx) ? nx : null); if (!doc.children.length) doc.appendChild(h("p", { html: "<br>" })); scheduleOverlay(); return; }
      afterTable(keep);
    }
    function cellStyle(t, prop, val) { targetCells(t).forEach(function (c) { if (val) c.style[prop] = val; else { c.style[prop] = ""; if (!c.getAttribute("style")) c.removeAttribute("style"); } }); snap(true); scheduleOverlay(); }
    function tbtn(label, title, fn, cls) {
      var b = h("button", { type: "button", class: "kte-tb " + (cls || ""), title: title, text: label });
      b.addEventListener("pointerdown", function (e) { e.preventDefault(); });
      b.addEventListener("click", function (e) { e.preventDefault(); fn(); });
      return b;
    }
    function drawTableUI() {
      var t = curTable(); if (!t || !doc.contains(t)) return;
      var r = rectIn(t), bar = h("div", { class: "kte-tbar" });
      bar.style.left = Math.max(0, r.x) + "px"; bar.style.top = Math.max(0, r.y - 44) + "px";
      var hasHead = !!(t.tHead && t.tHead.rows.length);
      bar.append(
        h("span", { class: "kte-tlabel", text: "表" }),
        tbtn("行 ↑", "いまのマスの上に行を足す", function () { tableOp("rowAbove", t); }), tbtn("行 ↓", "いまのマスの下に行を足す", function () { tableOp("rowBelow", t); }),
        tbtn("列 ←", "いまのマスの左に列を足す", function () { tableOp("colLeft", t); }), tbtn("列 →", "いまのマスの右に列を足す", function () { tableOp("colRight", t); }),
        h("span", { class: "kte-tsep" }),
        tbtn("行を消す", "いまの行を消す（ドラッグで選んだ範囲の行）", function () { tableOp("rowDel", t); }, "kte-danger"), tbtn("列を消す", "いまの列を消す", function () { tableOp("colDel", t); }, "kte-danger"),
        h("span", { class: "kte-tsep" }),
        tbtn("結合", "ドラッグで選んだマスをひとつにする", function () { tableOp("merge", t); }), tbtn("分割", "結合したマスを元に戻す", function () { tableOp("split", t); }),
        tbtn(hasHead ? "見出し行 ✓" : "見出し行", "いちばん上の行を見出しにする／戻す", function () { tableOp("head", t); }, hasHead ? "kte-on" : ""),
        tbtn(t.classList.contains("kt-plain") ? "縞 なし" : "縞 あり", "1 行おきの色を付ける／消す", function () { tableOp("plain", t); }),
        h("span", { class: "kte-tsep" })
      );
      [["left", "左"], ["center", "中"], ["right", "右"]].forEach(function (a) { bar.appendChild(tbtn(a[1], "マスの文字を" + a[1] + "に寄せる", function () { cellStyle(t, "textAlign", a[0]); })); });
      var col = h("input", { type: "color", class: "kte-tcolor", title: "マスの背景色", value: "#3a3e63" });
      col.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
      col.addEventListener("change", function () { cellStyle(t, "backgroundColor", col.value); });
      bar.append(col, tbtn("色を消す", "マスの背景色をなしにする", function () { cellStyle(t, "backgroundColor", ""); }), h("span", { class: "kte-tsep" }), tbtn("表を消す", "表ごと消す", function () { tableOp("kill", t); }, "kte-danger"));
      overlay.appendChild(bar);
      // 広げる＋ボタン・つかんで広げる角・列幅のつまみ
      var g = tGrid(t);
      var pc = h("div", { class: "kte-tplus", title: "右に列を足す", text: "＋" }); pc.style.left = (r.x + r.w + 6) + "px"; pc.style.top = (r.y + r.h / 2 - 12) + "px";
      pc.addEventListener("pointerdown", function (e) { e.preventDefault(); }); pc.addEventListener("click", function () { addCol(t, g.cols - 1, true); afterTable(null); });
      var pr = h("div", { class: "kte-tplus", title: "下に行を足す", text: "＋" }); pr.style.left = (r.x + r.w / 2 - 12) + "px"; pr.style.top = (r.y + r.h + 6) + "px";
      pr.addEventListener("pointerdown", function (e) { e.preventDefault(); }); pr.addEventListener("click", function () { addRow(t, g.rows - 1, true); afterTable(null); });
      var fill = h("div", { class: "kte-tfill", title: "ドラッグで表を広げる・狭める（空の行・列だけ減ります）" }); fill.style.left = (r.x + r.w) + "px"; fill.style.top = (r.y + r.h) + "px";
      fill.addEventListener("pointerdown", function (e) { startFill(e, t); });
      overlay.append(pc, pr, fill);
      var first = t.rows[0];
      if (first) Array.prototype.forEach.call(first.cells, function (cell, i) {
        if (i === first.cells.length - 1) return;
        var cr = rectIn(cell), rs = h("div", { class: "kte-tcol", title: "ドラッグで列の幅を変える" }); rs.style.left = (cr.x + cr.w - 4) + "px"; rs.style.top = r.y + "px"; rs.style.height = r.h + "px";
        rs.addEventListener("pointerdown", function (e) { startColResize(e, t, cell); });
        overlay.appendChild(rs);
      });
    }
    function startColResize(e, t, cell) {
      e.preventDefault(); e.stopPropagation();
      var cells = Array.prototype.slice.call(t.rows[0].cells), tw = t.getBoundingClientRect().width, i = cells.indexOf(cell), sx = e.clientX;
      var w = cells.map(function (c) { return c.getBoundingClientRect().width / tw * 100; });
      cells.forEach(function (c, k) { c.style.width = round(w[k]) + "%"; });
      function mv(ev) {
        var dx = (ev.clientX - sx) / tw * 100, tot = w[i] + w[i + 1], nl = Math.min(Math.max(w[i] + dx, 4), tot - 4);
        cells[i].style.width = round(nl) + "%"; cells[i + 1].style.width = round(tot - nl) + "%"; scheduleOverlay();
      }
      function up() { document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); snap(true); }
      document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up);
    }
    function startFill(e, t) {
      e.preventDefault(); e.stopPropagation();
      var g0 = tGrid(t), rect = t.getBoundingClientRect(), cw = rect.width / Math.max(1, g0.cols), rh = rect.height / Math.max(1, g0.rows), sx = e.clientX, sy = e.clientY, bc = g0.cols, br = g0.rows;
      function mv(ev) {
        var wc = Math.max(1, bc + Math.round((ev.clientX - sx) / cw)), wr = Math.max(1, br + Math.round((ev.clientY - sy) / rh)), g = tGrid(t), guard = 0;
        while (g.cols < wc && g.cols < 30 && guard++ < 60) { addCol(t, g.cols - 1, true); g = tGrid(t); }
        while (g.cols > wc && g.cols > 1 && lineEmpty(t, false, g.cols - 1) && guard++ < 60) { delCol(t, g.cols - 1); g = tGrid(t); }
        while (g.rows < wr && g.rows < 100 && guard++ < 200) { addRow(t, g.rows - 1, true); g = tGrid(t); }
        while (g.rows > wr && g.rows > 1 && lineEmpty(t, true, g.rows - 1) && guard++ < 200) { delRow(t, g.rows - 1); g = tGrid(t); }
        opts.say && opts.say("表：" + g.cols + " 列 × " + g.rows + " 行");
        scheduleOverlay();
      }
      function up() { document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); prepEditable(); snap(true); }
      document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up);
    }
    function tableHtml(cols, rows) {
      var th = "", tr = "", i, j;
      for (i = 0; i < cols; i++) th += "<th>項目</th>";
      for (i = 0; i < cols; i++) tr += "<td><br></td>";
      var body = ""; for (j = 0; j < Math.max(1, rows - 1); j++) body += "<tr>" + tr + "</tr>";
      return "<table><thead><tr>" + th + "</tr></thead><tbody>" + body + "</tbody></table>";
    }
    var gridPop = null;
    function closeGridPop() { if (gridPop) { gridPop.remove(); gridPop = null; } document.removeEventListener("pointerdown", gridOutside, true); }
    function gridOutside(e) { if (gridPop && !gridPop.contains(e.target)) closeGridPop(); }
    function askTable() {
      closeGridPop();
      var COLS = 12, ROWS = 9, cur = { c: 4, r: 3 };
      gridPop = h("div", { class: "kte-gridpick", role: "dialog", "aria-label": "表の大きさ" });
      var label = h("div", { class: "kte-gp-l" }), grid = h("div", { class: "kte-gp-g" });
      var cells = [];
      function paint() { label.textContent = cur.c + " 列 × " + cur.r + " 行"; cells.forEach(function (x) { x.el.classList.toggle("on", x.c <= cur.c && x.r <= cur.r); }); ci.value = cur.c; ri.value = cur.r; }
      for (var r = 1; r <= ROWS; r++) for (var c = 1; c <= COLS; c++) (function (r, c) {
        var el = h("div", { class: "kte-gp-c" }); cells.push({ el: el, r: r, c: c });
        el.addEventListener("pointerenter", function () { cur = { c: c, r: r }; paint(); });
        el.addEventListener("click", function () { make(c, r); });
        grid.appendChild(el);
      })(r, c);
      var ci = h("input", { type: "number", min: 1, max: 30, value: 4, class: "kte-gp-n", "aria-label": "列" }), ri = h("input", { type: "number", min: 1, max: 100, value: 3, class: "kte-gp-n", "aria-label": "行" });
      function make(c, r) { c = Math.min(30, Math.max(1, +c || 1)); r = Math.min(100, Math.max(1, +r || 1)); closeGridPop(); var tn = fromHTML(tableHtml(c, r)); insertBlock(tn); var f0 = tn.rows[0] && tn.rows[0].cells[0]; if (f0) { selectAll(f0); S.tcell = f0; } scheduleOverlay(); }
      var go = h("button", { type: "button", class: "kte-blk kte-primary", text: "表を作る", on: { click: function () { make(ci.value, ri.value); } } });
      gridPop.append(h("div", { class: "kte-gp-t", text: "表の大きさを選びます" }), grid, label, h("div", { class: "kte-gp-in" }, "列", ci, "行", ri, go), h("p", { class: "kte-hint", text: "あとから、表の右下の角をドラッグして広げられます。" }));
      root.appendChild(gridPop);
      var sr = stage.getBoundingClientRect(), rr = root.getBoundingClientRect();
      gridPop.style.left = Math.max(8, sr.left - rr.left + sr.width / 2 - 170) + "px"; gridPop.style.top = Math.max(8, sr.top - rr.top + 40) + "px";
      paint(); setTimeout(function () { document.addEventListener("pointerdown", gridOutside, true); }, 0);
    }
    // マスのドラッグ選択、キー操作（Tab・Enter・矢印）、貼り付け・コピー
    doc.addEventListener("pointerdown", function (e) {
      if (S.mode !== "write") return;
      var cell = e.target.closest && e.target.closest("td,th");
      if (!cell || !doc.contains(cell)) { if (S.range) clearRange(); return; }
      var t = cell.closest("table");
      if (e.shiftKey && S.anchorCell && doc.contains(S.anchorCell) && S.anchorCell.closest("table") === t) { e.preventDefault(); setRange(t, S.anchorCell, cell); return; }
      clearRange(); S.anchorCell = cell; S.rdrag = { t: t, a: cell, started: false };
    });
    onDoc("pointermove", function (e) {
      var d = S.rdrag; if (!d) return;
      var el = document.elementFromPoint(e.clientX, e.clientY), c = el && el.closest && el.closest("td,th");
      if (!c || !d.t.contains(c)) return;
      if (c !== d.a || d.started) { d.started = true; setRange(d.t, d.a, c); var sel = window.getSelection(); if (sel.rangeCount) sel.removeAllRanges(); doc.classList.add("kte-ranging"); }
    });
    onDoc("pointerup", function () { if (S.rdrag) { S.rdrag = null; doc.classList.remove("kte-ranging"); } });
    onDoc("selectionchange", function () {
      if (S.mode !== "write") return;
      var c = caretCell(); if (c === S.tcell) return;
      S.tcell = c; if (!c && !S.range) { scheduleOverlay(); return; } scheduleOverlay();
    });
    function atEdge(cell, dir) {
      var s = window.getSelection(); if (!s.rangeCount || !s.isCollapsed) return false;
      var rg = s.getRangeAt(0).cloneRange(), rects = rg.getClientRects(), cr = cell.getBoundingClientRect(), rr = rects.length ? rects[0] : null;
      if (!rr || (!rr.height && !rr.top)) return true;
      var lh = parseFloat(getComputedStyle(cell).lineHeight) || 24;
      return dir < 0 ? rr.top - cr.top < lh * 0.9 + 8 : cr.bottom - rr.bottom < lh * 0.9 + 8;
    }
    function moveCell(cell, dr, dc) {
      var t = cell.closest("table"), g = tGrid(t), p = g.pos.get(cell); if (!p) return false;
      var r = dr > 0 ? p.r + p.rs - 1 + dr : p.r + dr, c = dc > 0 ? p.c + p.cs - 1 + dc : p.c + dc;
      var n = (g.m[r] || [])[c]; if (!n && dr > 0) { addRow(t, g.rows - 1, true); g = tGrid(t); n = (g.m[g.rows - 1] || [])[p.c]; snap(true); }
      if (!n) return false; clearRange(); if (n.textContent.trim()) selectAll(n); else placeCaret(n); return true;
    }
    function tableKey(e) {
      var cell = caretCell(); if (!cell && !S.range) return;
      if (e.isComposing || e.keyCode === 229) return;
      var t = cell ? cell.closest("table") : S.range.t;
      if (S.range && (e.key === "Delete" || e.key === "Backspace")) { e.preventDefault(); rangeCells().forEach(function (c) { c.innerHTML = "<br>"; }); snap(true); return; }
      if (S.range && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { var f = rangeCells()[0]; clearRange(); if (f) placeCaret(f); return; }
      if (!cell) return;
      if (e.key === "Tab") {
        e.preventDefault();
        var all = Array.prototype.slice.call(t.querySelectorAll("td,th")), i = all.indexOf(cell), n = all[i + (e.shiftKey ? -1 : 1)];
        if (!n && !e.shiftKey) { addRow(t, tGrid(t).rows - 1, true); snap(true); var rows = t.rows; n = rows[rows.length - 1].cells[0]; }
        if (n) { clearRange(); if (n.textContent.trim()) selectAll(n); else placeCaret(n); }
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (e.shiftKey || e.altKey) exec("insertLineBreak"); else moveCell(cell, 1, 0);
      } else if (e.key === "ArrowDown" && !e.shiftKey && atEdge(cell, 1)) { if (moveCell(cell, 1, 0)) e.preventDefault(); }
      else if (e.key === "ArrowUp" && !e.shiftKey && atEdge(cell, -1)) { if (moveCell(cell, -1, 0)) e.preventDefault(); }
    }
    function pasteGrid(cell, text) {
      var t = cell.closest("table"), rows = text.replace(/\r/g, "").replace(/\n+$/, "").split("\n").map(function (r) { return r.split("\t"); });
      var g = tGrid(t), p = g.pos.get(cell), needR = p.r + rows.length, needC = p.c + rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
      needR = Math.min(needR, 200); needC = Math.min(needC, 30);
      while (g.rows < needR) { addRow(t, g.rows - 1, true); g = tGrid(t); }
      while (g.cols < needC) { addCol(t, g.cols - 1, true); g = tGrid(t); }
      rows.forEach(function (row, i) { row.forEach(function (val, j) { var c = (g.m[p.r + i] || [])[p.c + j]; if (c) { if (val.trim()) c.textContent = val.trim(); else c.innerHTML = "<br>"; } }); });
      snap(true); scheduleOverlay();
    }
    doc.addEventListener("copy", function (e) {
      if (!S.range) return;
      var R = S.range, g = tGrid(R.t), lines = [];
      for (var r = R.r1; r <= R.r2; r++) { var line = []; for (var c = R.c1; c <= R.c2; c++) { var x = (g.m[r] || [])[c]; line.push(x ? x.textContent.replace(/\s+/g, " ").trim() : ""); } lines.push(line.join("\t")); }
      e.clipboardData.setData("text/plain", lines.join("\n")); e.preventDefault();
    });
    doc.addEventListener("input", function (e) {   // 行を変えたとき、新しい行に空のカプセルが引き継がれるのを防ぐ
      if (e.inputType !== "insertParagraph" && e.inputType !== "insertLineBreak") return;
      var b = caretBlock(), fixed = false;
      if (b) b.querySelectorAll(".kt-pill,.kt-hl,.hb,.hd,.ra,.kk,.kt-nt,.ci,.kt-cap").forEach(function (x) { if (!x.textContent.trim()) { while (x.firstChild) x.parentNode.insertBefore(x.firstChild, x); x.remove(); fixed = true; } });
      if (fixed && b) placeCaret(b);
    });
    new MutationObserver(function () { scheduleOverlay(); }).observe(doc, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["style", "colspan", "rowspan", "width", "height"] });
    if (window.ResizeObserver) new ResizeObserver(function () { scheduleOverlay(); }).observe(paper);
    doc.addEventListener("load", scheduleOverlay, true);

    /* ---------- バー（モード切替・戻す・幅・プレビューなど） ---------- */
    function modeBtn(id, label, title) {
      return h("button", { type: "button", role: "tab", class: "kte-mode", "data-mode": id, title: title, text: label, on: { click: function () { setMode(id); } } });
    }
    modebar.append(modeBtn("write", "書く", "文字を打って書くモード"), modeBtn("layout", "レイアウト", "部品を選んで動かすモード（エディターモード）"), modeBtn("html", "HTML", "HTMLを直接書くモード"));
    Array.prototype.forEach.call(modebar.children, function (b) { b.setAttribute("aria-selected", String(b.dataset.mode === S.mode)); });
    var widthSel = h("select", { class: "kte-sel", title: "画面の幅（見え方の確認）", "aria-label": "画面の幅" });
    [["wide", "広い（編集しやすい）"], ["pc", "公開ページと同じ幅"], ["tab", "タブレット幅"], ["sp", "スマホ幅"]].forEach(function (o) { widthSel.appendChild(new Option(o[1], o[0])); });
    widthSel.addEventListener("change", function () { setWidth(widthSel.value); });
    function setWidth(w) { S.width = w; root.setAttribute("data-width", w); widthSel.value = w; setTimeout(drawOverlay, 50); }
    var findBtn = h("button", { type: "button", class: "kte-b kte-wide", text: "検索・置換", on: { click: function () { findDialog(); } } });
    var previewBtn = h("button", { type: "button", class: "kte-b kte-wide", text: "プレビュー", on: { click: function () { opts.preview && opts.preview(getHTML()); } } });
    var undoBtn = h("button", { type: "button", class: "kte-b", text: "↶", title: "元に戻す (Ctrl+Z)", "aria-label": "元に戻す", on: { click: undo } });
    var redoBtn = h("button", { type: "button", class: "kte-b", text: "↷", title: "やり直す (Ctrl+Y)", "aria-label": "やり直す", on: { click: redo } });
    var imgBtn = h("button", { type: "button", class: "kte-b kte-wide", text: "画像", title: "画像を取り込む", on: { click: function () { pickFiles(); } } });
    var tidyBtn = h("button", { type: "button", class: "kte-b kte-wide", text: "HTMLを整える", title: "許可されていない記述を取り除き、読みやすく並べ直す", hidden: true, on: { click: function () { code.value = pretty(cleanForSave(code.value, true)); codeChanged(); opts.say && opts.say("HTMLを整えました（許可されていない記述は取り除かれます）", "ok"); } } });
    var snipSel = h("select", { class: "kte-sel", title: "HTMLの部品を入れる", "aria-label": "HTMLの部品", hidden: true });
    snipSel.appendChild(new Option("部品を入れる…", ""));
    BLOCKS.filter(function (b) { return b.html || b.snip; }).forEach(function (b) { snipSel.appendChild(new Option(b.label, b.id)); });
    snipSel.addEventListener("change", function () { var b = BLOCKS.filter(function (x) { return x.id === snipSel.value; })[0]; snipSel.value = ""; if (!b) return; insertAtCursor(code, pretty(b.html || b.snip) + "\n"); codeChanged(); });
    function insertAtCursor(ta, text) { var s = ta.selectionStart, e = ta.selectionEnd; ta.value = ta.value.slice(0, s) + text + ta.value.slice(e); ta.selectionStart = ta.selectionEnd = s + text.length; ta.focus(); }
    bar.append(modebar, h("span", { class: "kte-sep" }), undoBtn, redoBtn, h("span", { class: "kte-sep" }), imgBtn, findBtn, previewBtn, tidyBtn, snipSel, widthSel, info);
    var fmtRow = h("div", { class: "kte-fmtrow" }, fmtbar); root.insertBefore(fmtRow, main);
    function updateInfo() {
      var txt = S.mode === "html" ? codePrev.textContent : doc.textContent; var imgs = (S.mode === "html" ? codePrev : doc).querySelectorAll("img").length;
      var nch = txt.replace(/[\s\u200b]/g, "").length, mins = Math.max(1, Math.round(nch / 500));
      info.textContent = "文字数 " + nch + "　画像 " + imgs + "　読む時間 " + (nch < 30 ? "—" : "約" + mins + "分");
    }
    function setMode(m) {
      if (m === S.mode) return;
      if (S.mode === "html") { Core.render(doc, cleanForSave(code.value, true), { editing: true }); prepEditable(); snap(true); }
      if (m === "html") { snap(); code.value = pretty(getHTML()); renderCodePrev(); select(null); }
      S.mode = m; root.setAttribute("data-mode", m);
      doc.contentEditable = m === "write" ? "true" : "false";
      codeWrap.hidden = m !== "html"; stage.hidden = m === "html"; fmtRow.hidden = m !== "write"; tidyBtn.hidden = snipSel.hidden = m !== "html";
      Array.prototype.forEach.call(modebar.children, function (b) { b.setAttribute("aria-selected", String(b.dataset.mode === m)); });
      if (m !== "layout") layoutbar.hidden = true;
      if (m === "layout") refreshLayoutBar();
      clearRange(true); closeBmenu(); closeGridPop(); drawOverlay();
      if (m === "write") { setTimeout(function () { doc.focus({ preventScroll: true }); }, 0); }
      updateInfo(); bubble.hidden = true; slashClose();
      if (opts.onMode) opts.onMode(m);
    }
    function renderCodePrev() { Core.render(codePrev, cleanForSave(code.value, true), { editing: true }); }
    var codeTimer = 0;
    function codeChanged() { clearTimeout(codeTimer); codeTimer = setTimeout(function () { renderCodePrev(); updateInfo(); }, 200); changed(); }
    code.addEventListener("input", codeChanged);
    code.addEventListener("keydown", function (e) {
      if (e.key === "Tab") { e.preventDefault(); insertAtCursor(code, "  "); codeChanged(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); opts.onSave && opts.onSave(); }
    });
    /* ---------- 検索・置換バー ---------- */
    var fbar = null, fm = [], fcur = -1;
    function findOpts() { return { q: fbar.q.value, r: fbar.r.value, cs: fbar.cs.checked }; }
    function norm(t, cs) { return cs ? t : t.toLowerCase(); }
    function findCollect() {
      var o = findOpts(); fm = []; if (!o.q) return;
      var q = norm(o.q, o.cs);
      if (S.mode === "html") { var v = norm(code.value, o.cs), i = -1; while ((i = v.indexOf(q, i + 1)) >= 0 && fm.length < 5000) fm.push({ i: i }); return; }
      var tw = document.createTreeWalker(doc, NodeFilter.SHOW_TEXT);
      while (tw.nextNode()) { var n = tw.currentNode, v2 = norm(n.nodeValue, o.cs), k = -1; while ((k = v2.indexOf(q, k + 1)) >= 0 && fm.length < 5000) fm.push({ n: n, i: k }); }
    }
    function findShow(go) {
      findCollect(); var o = findOpts();
      if (!fm.length) { fcur = -1; fbar.cnt.textContent = o.q ? "見つかりません" : ""; return; }
      if (fcur < 0 || fcur >= fm.length) fcur = 0; if (go === -1) fcur = (fcur + fm.length - 1) % fm.length;
      var m = fm[fcur]; fbar.cnt.textContent = (fcur + 1) + " / " + fm.length + " か所";
      if (S.mode === "html") { var lh = parseFloat(getComputedStyle(code).lineHeight) || 18; code.scrollTop = Math.max(0, code.value.slice(0, m.i).split("\n").length * lh - code.clientHeight / 2); return; }
      var rg = document.createRange(); rg.setStart(m.n, m.i); rg.setEnd(m.n, m.i + o.q.length);
      if (window.CSS && CSS.highlights && window.Highlight) {   // 選択はいじらず、色で示す（入力欄から手を離さずに済む）
        var all = []; fm.forEach(function (x) { var r2 = document.createRange(); r2.setStart(x.n, x.i); r2.setEnd(x.n, x.i + o.q.length); all.push(r2); });
        var hl = new Highlight(); all.forEach(function (r2) { hl.add(r2); }); CSS.highlights.set("kte-fa", hl); CSS.highlights.set("kte-fc", new Highlight(rg));
      } else { var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(rg); }
      var pe = m.n.parentElement; if (pe) pe.scrollIntoView({ block: "center", behavior: "auto" });
    }
    function findClear() { fm = []; fcur = -1; if (window.CSS && CSS.highlights) { CSS.highlights.delete("kte-fa"); CSS.highlights.delete("kte-fc"); } }
    function findReplaceOne() {
      var o = findOpts(); if (!o.q) return; findShow(); if (!fm.length) return; var m = fm[fcur];
      if (S.mode === "html") { code.value = code.value.slice(0, m.i) + o.r + code.value.slice(m.i + o.q.length); codeChanged(); }
      else { m.n.nodeValue = m.n.nodeValue.slice(0, m.i) + o.r + m.n.nodeValue.slice(m.i + o.q.length); snap(true); }
      var keep = fcur; findCollect(); fcur = fm.length ? Math.min(keep, fm.length - 1) : -1; findShow();
    }
    function findReplaceAll() {
      var o = findOpts(); if (!o.q) return; findCollect(); var n = fm.length; if (!n) { fbar.cnt.textContent = "見つかりません"; return; }
      var q = norm(o.q, o.cs);
      function rp(t) { var v = norm(t, o.cs), out = "", i = 0, k; while ((k = v.indexOf(q, i)) >= 0) { out += t.slice(i, k) + o.r; i = k + q.length; } return out + t.slice(i); }
      if (S.mode === "html") { code.value = rp(code.value); codeChanged(); }
      else { var seen = new Set(); fm.forEach(function (m) { if (!seen.has(m.n)) { seen.add(m.n); m.n.nodeValue = rp(m.n.nodeValue); } }); snap(true); }
      fm = []; fcur = -1; fbar.cnt.textContent = n + " か所を置き換えました"; opts.say && opts.say(n + " か所を置き換えました（「元に戻す」で戻せます）", "ok");
    }
    function findDialog() {
      if (!fbar) {
        var q = h("input", { type: "text", class: "kte-fi", placeholder: "探す文字", "aria-label": "探す文字" }), r = h("input", { type: "text", class: "kte-fi", placeholder: "置き換える文字", "aria-label": "置き換える文字" });
        var cs = h("input", { type: "checkbox" }), cnt = h("span", { class: "kte-fcnt", "aria-live": "polite" });
        var el = h("div", { class: "kte-find", role: "search" }, q, r,
          h("button", { type: "button", class: "kte-b kte-wide", text: "前へ", on: { click: function () { if (!fm.length) findShow(); else { fcur = (fcur + fm.length - 1) % fm.length; findShow(); } } } }),
          h("button", { type: "button", class: "kte-b kte-wide", text: "次へ", on: { click: function () { if (!fm.length) findShow(); else { fcur = (fcur + 1) % fm.length; findShow(); } } } }),
          h("button", { type: "button", class: "kte-b kte-wide", text: "置き換える", on: { click: findReplaceOne } }),
          h("button", { type: "button", class: "kte-b kte-wide", text: "すべて置き換える", on: { click: findReplaceAll } }),
          h("label", { class: "kte-fcs" }, cs, h("span", { text: "大文字小文字を区別" })), cnt,
          h("button", { type: "button", class: "kte-b", text: "×", title: "閉じる", "aria-label": "検索を閉じる", on: { click: function () { el.hidden = true; findClear(); } } }));
        fbar = { el: el, q: q, r: r, cs: cs, cnt: cnt };
        q.addEventListener("input", function () { fcur = -1; findShow(); });
        q.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); if (!fm.length) findShow(); else { fcur = (fcur + (e.shiftKey ? fm.length - 1 : 1)) % fm.length; findShow(); } } if (e.key === "Escape") { el.hidden = true; findClear(); } });
        r.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); findReplaceOne(); } if (e.key === "Escape") { el.hidden = true; findClear(); } });
        cs.addEventListener("change", function () { fcur = -1; findShow(); });
        root.insertBefore(el, main);
      }
      fbar.el.hidden = false; var sel = window.getSelection(), st = sel && !sel.isCollapsed && doc.contains(sel.anchorNode) ? sel.toString() : "";
      if (st && st.length < 60 && !/\n/.test(st)) fbar.q.value = st; fbar.q.focus(); fbar.q.select(); if (fbar.q.value) { fcur = -1; findShow(); }
    }
    /* ---------- 公開前の点検 ---------- */
    var PLACEHOLDERS = ["ここに", "技名", "キャラクター名", "強み 1", "強み 2", "弱み 1", "弱み 2", "項目", "列 1", "列 2", "列 3", "左の列", "右の列", "広い列", "狭い列", "ひとことで書きます", "ここに文字", "コマンド"];
    function check() {
      var box = h("div"); box.innerHTML = getHTML(); var out = [], add = function (lv, msg) { out.push({ lv: lv, msg: msg }); };
      var txt = box.textContent.replace(/\s/g, ""), n = 0;
      if (txt.length < 100) add("warn", "本文がとても短いです（" + txt.length + "文字）");
      var hs = box.querySelectorAll("h2,h3,h4"), prev = 1, bad = 0;
      hs.forEach(function (e) { if (!e.textContent.trim()) n++; });
      if (n) add("error", "中身が空の見出しが " + n + " 個あります");
      hs.forEach(function (e) { var lv = +e.tagName[1]; if (lv > prev + 1) bad++; prev = lv; });
      if (bad) add("warn", "見出しの順番が飛んでいる所が " + bad + " か所あります（大見出し→中見出し→小見出しの順にします）");
      if (txt.length > 1500 && !box.querySelector("h2")) add("warn", "文章が長いのに、大見出しがありません（目次が出ません）");
      n = 0; box.querySelectorAll("img").forEach(function (im) { if (!(im.getAttribute("alt") || "").trim()) n++; });
      if (n) add("warn", "説明（代替文）のない画像が " + n + " 枚あります（画像を選んで「設定」で入れられます）");
      var nl = 0, nt = 0; box.querySelectorAll("a").forEach(function (a) { var hr = (a.getAttribute("href") || "").trim(); if (!hr || hr === "#") nl++; if (!a.textContent.trim() && !a.querySelector("img")) nt++; });
      if (nl) add("error", "リンク先が空（または「#」だけ）のリンクが " + nl + " 個あります");
      if (nt) add("warn", "文字のないリンクが " + nt + " 個あります");
      var found = {}; var tw = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      while (tw.nextNode()) { var t = tw.currentNode.nodeValue; PLACEHOLDERS.forEach(function (w) { if (t.indexOf(w) >= 0) found[w] = 1; }); if (/^\s*見出し\s*$/.test(t)) found["見出し"] = 1; }
      var fk = Object.keys(found); if (fk.length) add("warn", "ひな形の仮の文字が残っているかもしれません：" + fk.slice(0, 6).map(function (w) { return "「" + w + "」"; }).join("") + (fk.length > 6 ? " ほか" : ""));
      n = 0; box.querySelectorAll("table").forEach(function (t) { Array.prototype.forEach.call(t.tBodies, function (tb) { Array.prototype.forEach.call(tb.rows, function (r) { if (Array.prototype.every.call(r.cells, function (c) { return !c.textContent.replace(/\s/g, ""); })) n++; }); }); });
      if (n) add("warn", "すべて空の行が表に " + n + " 行あります");
      n = 0; box.querySelectorAll(".kt-callout").forEach(function (c) { if (!c.textContent.replace(/\s/g, "")) n++; });
      if (n) add("warn", "中身が空の囲みが " + n + " 個あります");
      n = 0; box.querySelectorAll("p").forEach(function (p) { if (!p.textContent.trim() && !p.querySelector("img,.kt-nt")) n++; });
      if (n > 6) add("warn", "空の行（段落）が " + n + " 個あります。余白は「設定」の余白で調整すると見やすくなります");
      return out;
    }
    // 画面の外から来た操作（キー）
    root.addEventListener("keydown", function (e) {
      if (e.target === code || e.target === doc) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); opts.onSave && opts.onSave(); }
      if (S.mode === "layout" && S.sel && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) {
        if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); del(S.sel); }
        else if (e.key === "ArrowUp" && e.altKey) { e.preventDefault(); nudge(S.sel, -1); }
        else if (e.key === "ArrowDown" && e.altKey) { e.preventDefault(); nudge(S.sel, 1); }
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") { e.preventDefault(); dup(S.sel); }
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
        else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
        else if (e.key === "Escape") select(null);
      }
    });
    root.setAttribute("tabindex", "-1");
    stage.addEventListener("pointerdown", function (e) { if (S.mode === "layout" && (e.target === stage || e.target === paper)) select(null); });

    showTab("部品"); setMode("write"); setWidth("wide");
    return {
      setHTML: setHTML, getHTML: getHTML, setMode: setMode, getMode: function () { return S.mode; }, undo: undo, redo: redo, snap: snap, focus: function () { doc.focus(); },
      setLibrary: setLibrary, insertImage: insertImage, uploadFiles: uploadFiles, showTab: showTab, pickFiles: pickFiles,
      isDirty: function () { return getHTML() !== S.undo[0] && getHTML() !== S.base; }, markClean: function () { S.base = getHTML(); },
      getSelected: function () { return S.sel; }, selectEl: select, doc: doc, root: root, destroy: function () { clearTimeout(S.changeTimer); cancelAnimationFrame(ovlTimer); closeBmenu(); closeGridPop(); docListeners.forEach(function (x) { document.removeEventListener(x[0], x[1]); }); },
      templates: TEMPLATES, text: function () { return doc.textContent; }, check: check, openFind: findDialog
    };
  }
  window.PTKaitaiEditor = { create: create, comboHtml: comboHtml };
})();
