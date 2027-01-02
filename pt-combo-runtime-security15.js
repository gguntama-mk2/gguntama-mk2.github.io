(function(){const CB_CSS_HREF=new URL(document.currentScript.src).searchParams.get('skin')==='mobile'?'pt-combo-security14-mobile.css?v=mvname01':'pt-combo-security14-pc.css?v=mvname01';const GRIP_SVG='<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="9" cy="5.5" r="1.7"/><circle cx="15" cy="5.5" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18.5" r="1.7"/><circle cx="15" cy="18.5" r="1.7"/></svg>';const PENCIL_SVG='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';const COPY_SVG='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>';const TRASH_SVG='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';const CB_HTML=`
<p class="ver">ゲーム最新版：Ver.3.03.06（2026年12月17日配信）／既存コンボはVer.3.03.01基準・最新版での個別再検証未実施</p>
<div class="collsw" role="group" aria-label="コンボ集の切り替え"><button type="button" class="fchip" id="cb-collAdmin" aria-pressed="true">管理人コンボ集</button><button type="button" class="fchip" id="cb-collUser" aria-pressed="false">ユーザーコンボ集</button></div>
<p class="collnote" id="cb-collNote"></p>
<div class="bar">
  <h2 id="cb-charName"></h2>
  <input class="search" id="cb-q" type="search" placeholder="名前・コマンド・メモで検索（例：9LP）" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" data-1p-ignore data-lpignore="true" data-bwignore="true" data-form-type="other" aria-label="コンボを検索">
  <button class="btn add" id="cb-addBtn" type="button">＋ コンボを追加</button>
  <button class="btn" id="cb-catBtn" type="button" aria-haspopup="dialog">分類を追加・編集</button>
  <button class="btn" id="cb-ioBtn" type="button" aria-haspopup="dialog">書き出し・読み込み</button>
</div>
<div class="filters">
  <div class="fgrp" id="cb-fMode" role="group" aria-label="表示するコンボ"><span class="lbl">表示</span>
    <button type="button" class="fchip" id="cb-modeNow" data-mode="now" aria-pressed="true">現バージョンでのコンボ</button>
    <button type="button" class="fchip" id="cb-modePast" data-mode="past" aria-pressed="false">過去バージョンでのコンボ</button>
  </div>
  <div class="fgrp" id="cb-vWrap"><label class="lbl" for="cb-vSel">バージョン</label><select id="cb-vSel"></select></div>
  <div class="fgrp" id="cb-gWrap" hidden><label class="lbl" for="cb-gSel">分類</label><select id="cb-gSel"></select></div>
  <div class="fgrp"><label class="lbl" for="cb-sSel">並び順</label>
    <select id="cb-sSel"><option value="reg">登録順</option><option value="dmg">ダメージが大きい順</option><option value="lv">難易度順</option></select></div>
  <div class="fgrp" id="cb-lvWrap"><span class="lbl"><label for="cb-lvSel">難易度</label><button type="button" class="lvhelp" id="cb-lvHelp" aria-haspopup="dialog" aria-label="難易度の基準を確認">基準</button></span>
    <select id="cb-lvSel"><option value="">すべての難易度</option><optgroup label="指定した難易度のみ"><option value="1">★1のみ</option><option value="e2">★2のみ</option><option value="e3">★3のみ</option><option value="e4">★4のみ</option><option value="e5">★5のみ</option></optgroup><optgroup label="指定した難易度以下"><option value="2">★2まで</option><option value="3">★3まで</option><option value="4">★4まで</option></optgroup><option value="0">未設定</option></select></div>
  <div class="fgrp" id="cb-mkWrap"><label class="lbl" for="cb-mkSel">おすすめ・練習状況</label>
    <select id="cb-mkSel" aria-describedby="cb-mkHelp"><option value="">すべてのコンボ</option><option value="r">おすすめ</option><option value="a">練習リスト</option><option value="1">練習中</option><option value="2">習得済み</option></select></div>
  <div class="fgrp" id="cb-fIcon" role="group" aria-label="コマンドの表記"><span class="lbl">コマンド表記</span>
    <button type="button" class="fchip" data-m="icon" aria-pressed="true">アイコン</button>
    <button type="button" class="fchip" data-m="text" aria-pressed="false">文字</button>
  </div>
  <div class="cbtools" id="cb-tools">
    <button type="button" class="btn cb-bulk-toggle" id="cb-cardToggle" aria-controls="cb-list" aria-expanded="false" disabled>コンボを開く</button>
    <button type="button" class="btn cb-bulk-toggle" id="cb-groupToggle" aria-controls="cb-list" aria-expanded="false" disabled>分類を開く</button>
    <button type="button" class="btn selbtn" id="cb-selBtn" aria-pressed="false" hidden>${TRASH_SVG}<span>選択して削除</span></button>
  </div>
</div>
<details class="mkhelp" id="cb-mkHelp"><summary>練習状況の使い方</summary><p>ボタンを押すたびに、未登録 → 練習中 → 習得済み → 未登録と切り替わります。このブラウザーに保存され、アカウントとは同期しません。「書き出し・読み込み」で移行できます。</p></details>
<nav class="vidbar" id="cb-vidBar" aria-label="動画つきのコンボへジャンプ" hidden>
  <span class="vt">動画つきのコンボ <b id="cb-vidCnt"></b></span>
  <span class="vlinks" id="cb-vidLinks"></span>
  <button type="button" class="lnk" id="cb-vidNext">次の動画へ ↓</button>
</nav>
<div class="mvbar" id="cb-mvBar" role="status" hidden>
  <span class="mvt" id="cb-mvText"></span>
  <button type="button" class="lnk" id="cb-mvClear">すべてのコンボを表示</button>
  <button type="button" class="lnk" id="cb-mvBack">確定反撃表に戻る</button>
</div>
<div class="mvbar arbar" id="cb-arBar" role="status" hidden>
  <span class="mvt" id="cb-arText"></span>
  <button type="button" class="lnk" id="cb-arClear" hidden>バージョンの選択を解除</button>
  <button type="button" class="lnk" id="cb-arBack" hidden>現バージョンでのコンボに戻る</button>
</div>
<div class="prog" id="cb-actions">
  <span class="progact">
    <button type="button" class="lnk" id="cb-gorderBtn" hidden>分類の並びを元に戻す</button>
    <button type="button" class="lnk" id="cb-orderBtn" hidden>並び順を元に戻す</button>
    <button type="button" class="lnk" id="cb-edResetBtn" hidden></button>
    <button type="button" class="lnk xbtn" id="cb-edResetX" hidden aria-label="このボタンを消す" title="このボタンを非表示にする（「書き出し・読み込み」内の「表示と更新の設定」で再表示できます）">×</button>
    <button type="button" class="lnk" id="cb-grResetBtn" hidden title="このキャラの分類の名前の変更を、全部元の名前に戻します">分類の名前の変更を元に戻す</button>
    <button type="button" class="lnk" id="cb-restoreBtn" hidden></button>
    <button type="button" class="lnk danger" id="cb-commitBtn" hidden title="削除・並べ替え・分類名の変更を確定します。確定後は「元に戻す」で取り消せません。">変更を確定</button>
  </span>
</div>
<p class="dndnote" id="cb-dndNote" hidden>並べ替え（ドラッグ）は、「並び順」が「登録順」のときに使えます。</p>
<div class="list" id="cb-list"></div>
<span class="sr" id="cb-live" role="status" aria-live="polite"></span>
<div class="bulk" id="cb-bulk" role="region" aria-label="選択したコンボをまとめて削除" hidden>
  <span class="cnt" id="cb-selCnt" aria-live="polite">0件選択中</span>
  <button type="button" class="btn" id="cb-selEnd">終了</button>
  <button type="button" class="btn" id="cb-selAll">すべて選択</button>
  <button type="button" class="btn" id="cb-selNone">選択を解除</button>
  <button type="button" class="btn danger" id="cb-selDel" disabled>削除</button>
</div>
<div class="toast" id="cb-toast" role="status" hidden><span id="cb-toastTxt"></span><button type="button" class="btn" id="cb-toastMove" hidden>別の技へ移動</button><button type="button" class="btn" id="cb-toastUndo">元に戻す</button></div>
<p class="warn" id="cb-warn">このブラウザでは保存機能が使えないため、ページを閉じるとメモ・登録したコンボ・編集内容が消えます。</p>
<p class="note">保存データはブラウザごとに別々です。ブラウザのデータを削除するとメモ・自作コンボ・編集内容も消えるため、大事なものは「書き出し」でコードを控えておくと安心です。コンボはゲームのアップデートで変わることがあります。</p>


<dialog class="iodlg" id="cb-ioDlg" aria-labelledby="cb-ioTitle">
  <h2 id="cb-ioTitle">メモ・自作コンボなどの書き出し／読み込み</h2>
  <p>保存先はブラウザごとに別々です。「書き出す」でコードをコピーし、移したい側（スマホ・パソコンどちらでも）の「読み込む」に貼り付けてください。コードに含まれるキャラのメモ・自作コンボ・編集内容・並び順・削除したコンボだけが上書きされ、含まれないキャラには影響しません。※技チェックシートのコードとは別物です。</p>
  <textarea id="cb-ioText" spellcheck="false" placeholder="ここに書き出したコードが表示されます。読み込むときはここに貼り付けます。" aria-label="書き出し・読み込みコード"></textarea>
  <div class="row">
    <button type="button" class="primary" id="cb-ioExport">書き出す（コピー）</button>
    <button type="button" id="cb-ioImport">読み込む</button>
    <button type="button" id="cb-ioClose" aria-label="閉じる" title="閉じる">✕</button>
  </div>
  <div class="msg" id="cb-ioMsg" role="status"></div>
  <section class="stbox" aria-labelledby="cb-stTitle">
    <h3 id="cb-stTitle">このブラウザに保存されているコンボのデータ</h3>
    <p id="cb-stInfo"></p>
    <div class="row"><button type="button" class="danger" id="cb-stReset" hidden>保存データをすべて消す</button></div>
  </section>
  <section class="stbox pubbox" id="cb-pubBox" aria-labelledby="cb-pubTitle" hidden>
    <details id="cb-pubDet">
      <summary id="cb-pubTitle">管理者用：サイトにコンボを公開</summary>
      <p id="cb-pubInfo" role="status"></p>
      <p>「サイトに公開する」を押すと、いまこの画面に出ているコンボ（収録・書き換え・自作・削除・並び順・分類の並び）が、サイトの <b>combos-live.json</b> に書き込まれ、サイトを開いた全員のコンボ集がこの内容になります（反映まで1〜2分）。メモ・表示の設定は公開されません。</p>
      <div class="row"><button type="button" class="primary" id="cb-pubGo">サイトに公開する</button></div>
      <div class="msg" id="cb-pubMsg" role="status"></div>
      <details class="pubset" id="cb-pubSet">
        <summary>公開の設定（最初の1回だけ）</summary>
        <p>GitHub で「アクセストークン」を作って貼り付けます（Settings → Developer settings → Fine-grained tokens）。対象は公開先のリポジトリ1つだけ、権限は Contents の「Read and write」だけにして、有効期限も決めてください。トークンはこのブラウザの中にだけ保存され、書き出しコードには入りません。</p>
        <div class="fld"><label for="cb-pubRepo">リポジトリ（所有者/名前）</label><input type="text" id="cb-pubRepo" autocomplete="off" spellcheck="false"></div>
        <div class="fld"><label for="cb-pubBranch">ブランチ</label><input type="text" id="cb-pubBranch" autocomplete="off" spellcheck="false"></div>
        <div class="fld"><label for="cb-pubTok">アクセストークン</label><input type="text" id="cb-pubTok" autocomplete="new-password" spellcheck="false" placeholder="github_pat_…"></div>
        <div class="row"><button type="button" id="cb-pubSave">設定を保存</button><button type="button" class="danger" id="cb-pubClear">設定を消す</button></div>
        <div class="msg" id="cb-pubSetMsg" role="status"></div>
      </details>
    </details>
  </section>
  <section class="stbox" id="cb-uiBox" aria-labelledby="cb-uiTitle">
    <h3 id="cb-uiTitle">表示の設定</h3>
    <label class="uichk"><input type="checkbox" id="cb-uiEdTag"><span>書き換えたコンボに「書き換え済み」の目印を出す</span></label>
    <label class="uichk"><input type="checkbox" id="cb-uiEdBtn"><span>一覧の上に「書き換えた〇件を元の内容に戻す」ボタンを出す</span></label>
  </section>
  <section class="stbox" id="cb-bkBox" aria-labelledby="cb-bkTitle" hidden>
    <h3 id="cb-bkTitle">控え（戻せる内容）</h3>
    <p id="cb-bkInfo"></p>
    <ul class="bklist" id="cb-bkList"></ul>
    <div class="row"><button type="button" class="danger" id="cb-bkAll">控えをすべて消す</button></div>
  </section>
</dialog>

<dialog class="catdlg" id="cb-catDlg" aria-labelledby="cb-catTitle">
  <h2 id="cb-catTitle">分類を追加・編集</h2>
  <div class="catscope" id="cb-catScope" role="group" aria-label="編集する範囲">
    <button type="button" class="fchip" id="cb-catOne" aria-pressed="true"></button>
    <button type="button" class="fchip" id="cb-catAll" aria-pressed="false">全キャラ共通</button>
  </div>
  <p class="catnote" id="cb-catNote"></p>
  <div class="catnew"><input type="text" id="cb-catNewIn" maxlength="20" placeholder="新しい分類の名前" autocomplete="off" aria-label="新しい分類の名前"><button type="button" class="btn" id="cb-catNewBtn">分類を追加</button></div>
  <div class="cattools"><button type="button" class="btn selbtn" id="cb-catSelBtn" aria-pressed="false">${TRASH_SVG}<span>選択して削除</span></button></div>
  <ul class="catlist" id="cb-catList"></ul>
  <div class="catbulk" id="cb-catBulk" role="region" aria-label="選択したコンボをまとめて削除" hidden>
    <span class="cnt" id="cb-catCnt" aria-live="polite">0件選択中</span>
    <button type="button" class="btn" id="cb-catSelEnd">終了</button>
    <button type="button" class="btn" id="cb-catSelAll">すべて選択</button>
    <button type="button" class="btn" id="cb-catSelNone">選択を解除</button>
    <button type="button" class="btn danger" id="cb-catSelDel" disabled>削除</button>
  </div>
  <div class="msg" id="cb-catMsg" role="status"></div>
  <div class="row"><button type="button" id="cb-catUndo" hidden>直前の操作を元に戻す</button><button type="button" id="cb-catClose" aria-label="閉じる" title="閉じる">✕</button></div>
</dialog>

<dialog class="cfdlg grdlg" id="cb-grDlg" aria-labelledby="cb-grTitle">
  <h2 id="cb-grTitle">分類の名前を変える</h2>
  <p class="cfmsg" id="cb-grMsg"></p>
  <div class="fld"><label for="cb-grInput">新しい名前</label><input type="text" id="cb-grInput" maxlength="20" autocomplete="off"></div>
  <div class="msg err" id="cb-grErr" role="status"></div>
  <div class="row"><button type="button" class="primary" id="cb-grOk">名前を変える</button><button type="button" id="cb-grNo">キャンセル</button></div>
</dialog>

<dialog class="cfdlg lvdlg" id="cb-lvDlg" aria-labelledby="cb-lvTitle">
  <h2 id="cb-lvTitle">難易度の基準</h2>
  <dl>
    <dt>★1</dt><dd>順番に入力すればつながる。前ダッシュや細かなタイミング調整は不要</dd>
    <dt>★2</dt><dd>少し待つ、前ダッシュを1回挟むなど、簡単な操作が1か所ある</dd>
    <dt>★3</dt><dd>前ダッシュや構えからの技が続く。練習すれば実戦で安定する</dd>
    <dt>★4</dt><dd>素早いダッシュや、決まったタイミングの入力が必要。失敗しやすい箇所がある</dd>
    <dt>★5</dt><dd>ジャスト入力や、非常に短い入力受付時間に合わせる必要がある。繰り返し練習が必要</dd>
    <dt>未設定</dt><dd>まだ難易度を決めていないコンボ</dd>
  </dl>
  <div class="row"><button type="button" id="cb-lvClose">閉じる</button></div>
</dialog>
<dialog class="cfdlg shdlg" id="cb-shDlg" aria-labelledby="cb-shTitle">
  <h2 id="cb-shTitle">コンボを共有</h2>
  <p class="cfmsg" id="cb-shMsg" role="status"></p>
  <input type="text" id="cb-shUrl" readonly aria-label="このコンボのリンク" hidden>
  <img id="cb-shImg" alt="" hidden>
  <div class="row"><button type="button" class="primary" id="cb-shSave" hidden>画像を保存</button><button type="button" id="cb-shSend" hidden>画像を共有</button><button type="button" id="cb-shClose">閉じる</button></div>
</dialog>
<dialog class="cfdlg" id="cb-cfDlg" role="alertdialog" aria-labelledby="cb-cfTitle" aria-describedby="cb-cfMsg">
  <h2 id="cb-cfTitle">確認</h2>
  <p class="cfmsg" id="cb-cfMsg"></p>
  <div class="row"><button type="button" class="danger strong" id="cb-cfOk">OK</button><button type="button" id="cb-cfNo">キャンセル</button></div>
</dialog>
<dialog class="eddlg" id="cb-edDlg" aria-labelledby="cb-edTitle">
  <h2 id="cb-edTitle">コンボを追加</h2>
  <p class="edhint" id="cb-edHint" hidden>収録コンボの内容を書き換えます。変更内容はこのブラウザに保存され、「元の内容に戻す」でいつでも取り消せます。</p>
  <div class="fld cb-move-pick" id="cb-edMoveWrap" hidden>
    <label for="cb-edMove">別の始動技へ移動</label>
    <select id="cb-edMove" aria-describedby="cb-edMoveHelp"><option value="">移動先を選ぶ</option></select>
    <p class="cb-move-help" id="cb-edMoveHelp">始動技への移動では始動技名と分類が変わります。空の分類への移動では始動技名を維持します。コマンド・ダメージなどは元の内容のままです。必要に応じて内容を編集してから保存してください。</p>
  </div>
  <div class="fld"><label for="cb-edName">コンボ名・始動技</label><input type="text" id="cb-edName" maxlength="60" placeholder="例：3RP 始動／壁コンボ" autocomplete="off"><div class="mvhint" id="cb-edMv" hidden></div></div>
  <div class="frow grow">
    <div class="fld"><label for="cb-edGroupSel">分類</label>
      <div class="grpick"><select id="cb-edGroupSel"></select>
        <button type="button" class="gtool" id="cb-edGroupDel" aria-label="選んでいる分類を消す" title="選んでいる分類を、プルダウンから消す（使っているコンボは「その他」に移ります）">✖</button>
        <button type="button" class="gtool" id="cb-edGroupRen" aria-label="選んでいる分類の名前を変える" title="選んでいる分類の名前を変える">✏️</button></div>
      <div class="grnew"><input type="text" id="cb-edGroup" maxlength="20" placeholder="新しい分類の名前（例：浮かせ）" autocomplete="off" aria-label="新しい分類の名前" hidden><button type="button" class="gtool wide" id="cb-edGroupAdd" hidden>リストに追加</button></div></div>
    <div class="fld"><label for="cb-edDmg">ダメージ</label><input type="text" id="cb-edDmg" inputmode="decimal" maxlength="20" placeholder="例：75" autocomplete="off"></div>
  </div>
  <div class="fld"><label for="cb-edRecipe">コマンド</label>
    <textarea id="cb-edRecipe" rows="3" maxlength="600" spellcheck="false" autocapitalize="off" placeholder="例：3RP＞9LP(T)＞66～9LP　（下のボタンでも入力できます）"></textarea>
    <div class="pal" id="cb-pal" aria-label="コマンド入力パレット"></div>
    <div class="preview" id="cb-edPrev" aria-label="プレビュー"></div>
  </div>
  <div class="frow">
    <div class="fld"><label for="cb-edLv">難易度</label>
      <select id="cb-edLv"><option value="0">未設定</option><option value="1">★1（かんたん）</option><option value="2">★2</option><option value="3">★3</option><option value="4">★4</option><option value="5">★5（むずかしい）</option></select></div>
    <div class="fld"><label for="cb-edAv">アーカイブ（アップデートで出せなくなった場合）</label><select id="cb-edAv"></select></div>
  </div>
  <div class="fld"><span class="lbl" id="cb-edTagLbl">条件</span><div class="tagpick" id="cb-edTags" role="group" aria-labelledby="cb-edTagLbl"></div></div>
  <div class="fld"><label for="cb-edNote">備考</label><textarea id="cb-edNote" rows="2" maxlength="300" placeholder="例：距離が近いと入らない／レバーは入れっぱなし"></textarea></div>
  <div class="fld"><label for="cb-edYt">動画（YouTubeのURL）</label><input type="text" id="cb-edYt" maxlength="300" inputmode="url" placeholder="例：https://youtu.be/xxxxxxxxxxx" autocomplete="off" autocapitalize="off" spellcheck="false">
    <p class="fnote">YouTubeに投稿した動画のURLを貼ると、このコンボに「動画を再生」が付きます（空にすると外れます）。</p></div>
  <div class="row">
    <button type="button" class="primary" id="cb-edSave">保存</button>
    <button type="button" id="cb-edCancel">キャンセル</button>
    <button type="button" id="cb-edRevert" style="margin-left:auto" hidden>元の内容に戻す</button>
    <button type="button" class="danger" id="cb-edDel" hidden>このコンボを削除</button>
  </div>
  <div class="msg err" id="cb-edMsg" role="alert"></div>
</dialog>`;const host=document.getElementById("cbHost");if(!host)return;if(!host.attachShadow){host.textContent="このブラウザではコンボ集を表示できません。新しいバージョンのブラウザでお試しください。";return;}
const root=host.attachShadow({mode:"open"});
root.innerHTML='<link rel="stylesheet" href="'+CB_CSS_HREF+'"><link rel="stylesheet" href="pt-combo-icons-security25.css?v=1"><link rel="stylesheet" href="pt-combo-starter01.css?v=15">'+CB_HTML;const $=id=>root.getElementById("cb-"+id);const $$=sel=>root.querySelectorAll(sel);const MEMO_KEY="tekken-combo-memo-v1";let USER_KEY="tekken-combo-user-v1";const ICON_KEY="tekken-combo-icons";let DEL_KEY="tekken-combo-del-v1";let ORDER_KEY="tekken-combo-order-v1";let EDIT_KEY="tekken-combo-edit-v1";let GONE_KEY="tekken-combo-gone-v1";let OKORD_KEY="tekken-combo-orderok-v1";let GORDER_KEY="tekken-combo-gorder-v1";let OKGORD_KEY="tekken-combo-gorderok-v1";const EDIT_FIELDS=["g","n","c","d","lv","t","note","av","yt"];const REC="おすすめ";const TAG_PRESETS=[REC,"通常ヒット","カウンター","壁","ヒート","レイジ","トルネード","床破壊","近距離","ディレイ","SE中"];const CHAR_ONLY_TAGS={"SE中":"bryan"};const tagForChar=t=> !CHAR_ONLY_TAGS[t]||CHAR_ONLY_TAGS[t]===current;const HIT_TAGS=["通常ヒット","カウンター"];const HIT_KEY="tekken-combo-hit-v1";const DAN_KEY="tekken-combo-dan-v2";const danName=v=>(typeof v==="string"?v.replace(/(\d+)発目(ch|nh)/gi,"$1段目$2"):v);const WLR_KEY="tekken-combo-wlr-v1";const wlrFix=v=>(typeof v==="string"?v.replace(/WL/g,(m,i,s)=>(s[i-1]==="S"?m:"LP+LK")).replace(/WR/g,(m,i,s)=>(s[i-1]==="S"?m:"RP+RK")):v);const SWFIX_KEY="tekken-combo-swfix-v1";const swRestore=v=>(typeof v==="string"?v.replace(/S(LP\+LK)/g,(m,a,i,s)=>(s[i-1]==="S"?m:"SWL")).replace(/S(RP\+RK)/g,(m,a,i,s)=>(s[i-1]==="S"?m:"SWR")):v);const lrFix=v=>wlrFix(swRestore(v));const OLD_PRESETS=["浮かせ","崩し","カウンター","確定反撃","壁","ヒート","レイジ","トルネード"];const DEFAULT_GROUPS=["通常コンボ","スターバースト中","壁コンボ","壁付近","ヒートダッシュ","ヒートバーストルート","レイジアーツルート","下段捌き"];const GROUP_PRESETS=OLD_PRESETS.concat(DEFAULT_GROUPS,["その他"]);const UI_KEY="tekken-combo-ui-v1";let GREN_KEY="tekken-combo-grename-v1";let GLIST_KEY="tekken-combo-glist-v1";const BUILD_KEY="tekken-combo-build-v1";const BASEFP_KEY="tekken-combo-basefp-v1";const BAK_KEY="tekken-combo-backups-v1";let OKGREN_KEY="tekken-combo-grenameok-v1";const BUILD_ID="0b58cb";const BAKED0=(typeof COMBOS_BAKED!=="undefined"&&COMBOS_BAKED&&typeof COMBOS_BAKED==="object")?COMBOS_BAKED:{};const BAKED={};function bakedReset(extra){Object.keys(BAKED).forEach(c=>delete BAKED[c]);[BAKED0,extra].forEach(m=>{if(m)Object.keys(m).forEach(cid=>{BAKED[cid]=Object.assign(BAKED[cid]||{},m[cid]);});});}
bakedReset();const bakedK=(cid,uid)=>(BAKED[cid]&&Object.prototype.hasOwnProperty.call(BAKED[cid],uid))?String(BAKED[cid][uid]):null;const LIVE_KEY="tekken-livepack-v1";const PUB_KEY="tekken-publish-v1";const LIVE_URL="combos-live.json";const LIVE_FORMAT="tekken-combo-live";const EMB={};Object.keys(COMBOS).forEach(c=>{EMB[c]=COMBOS[c];});const EMB_REV=(typeof COMBOS_REV==="number"&&COMBOS_REV>=0)?COMBOS_REV:0;const EMB_NEXT=(typeof COMBOS_NEXT!=="undefined"&&COMBOS_NEXT&&typeof COMBOS_NEXT==="object")?COMBOS_NEXT:{};let liveRev=0,liveAt="",liveNext={},liveBaked={},liveGroups={},liveFetchAt=0,liveBusy=false,adoptMoved=0;const liveStr=(v,n)=>(typeof v==="string"?v.slice(0,n):"");const YT_ID= /^[A-Za-z0-9_-]{11}$/;function ytStart(v){v=String(v==null?"":v).trim().toLowerCase();if(!v)return 0;if(/^\d+$/.test(v))return Math.min(+v,43199);const m= /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(v);if(!m|| !(m[1]||m[2]||m[3]))return 0;return Math.min((+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0),43199);}
function ytParse(s){s=String(s==null?"":s).trim();if(!s||s.length>300|| /\s/.test(s))return null;if(YT_ID.test(s))return{id:s,start:0};let u;try{u=new URL(/^[a-z][a-z0-9+.-]*:/i.test(s)?s:"https://"+s);}catch(_){return null;}
if(u.protocol!=="https:"&&u.protocol!=="http:")return null;const h=u.hostname.toLowerCase().replace(/^(?:www|m|music)\./,""),p=u.pathname.split("/").filter(Boolean);let id="";if(h==="youtu.be")id=p[0]||"";else if(h==="youtube.com"||h==="youtube-nocookie.com"){if(p[0]==="watch")id=u.searchParams.get("v")||"";else if(["embed","shorts","live","v"].includes(p[0]))id=p[1]||"";}else return null;if(!YT_ID.test(id))return null;const hs= /[#&]t=([^&]+)/.exec(u.hash||"");return{id,start:ytStart(u.searchParams.get("t")||u.searchParams.get("start")||(hs?hs[1]:""))};}
function ytCanon(s){const p=ytParse(s);return p?"https://youtu.be/"+p.id+(p.start?"?t="+p.start:""):"";}
const AV_KEY="pt-combo-admin-videos-v1";let adminYt={},avSig="",avBusy=false,avAt=0;function avClean(o){const out={};if(!o||typeof o!=="object"||o.schema!==1|| !o.characters||typeof o.characters!=="object")return null;Object.keys(o.characters).forEach(cid=>{const m=o.characters[cid];if(!/^[a-z0-9][a-z0-9-]{0,47}$/.test(cid)|| !m||typeof m!=="object")return;Object.keys(m).forEach(k=>{const y= /^[1-9]\d{0,6}$/.test(k)&&typeof m[k]==="string"?ytCanon(m[k]):"";if(y)(out[cid]=out[cid]||{})[k]=y;});});return out;}
function avUse(map){const sig=JSON.stringify(map);if(sig===avSig)return false;adminYt=map;avSig=sig;return true;}
function avInit(){try{const m=avClean(JSON.parse(localStorage.getItem(AV_KEY)||"null"));if(m)avUse(m);}catch(_){}}
const avOf=(cid,c)=>(!c.user&&adminYt[cid]&&adminYt[cid][c.id])||"";const ytOf=(cid,c)=>avOf(cid,c)||c.yt||"";function ptComboRead05(url,options){const ac=typeof AbortController==="function"?new AbortController():null;let timer;const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{reject(new Error("timeout"));if(ac)ac.abort();},10000);});const job=Promise.resolve().then(()=>fetch(url,{...options,signal:ac?ac.signal:undefined})).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.text();});return Promise.race([job,deadline]).finally(()=>{clearTimeout(timer);if(ac)ac.abort();});}
async function avFetch(){if(avBusy|| !/^https?:$/.test(location.protocol)||typeof fetch!=="function")return;avBusy=true;try{const text=await ptComboRead05((window.PROJECT_T_AUTH_API_BASE||"")+"/api/v1/combo-videos",{credentials:"omit",headers:{Accept:"application/json"}});
if(text.length>2000000)return;const m=avClean(JSON.parse(text));if(!m)return;if(avUse(m)){put(AV_KEY,{schema:1,characters:m});liveRefresh();}}catch(_){}finally{avBusy=false;avAt=Date.now();}}
function liveRow(x){if(!x||typeof x!=="object"|| !Number.isInteger(x.k)||x.k<1)return null;const n=liveStr(x.n,200),c=liveStr(x.c,2000);if(!n&& !c)return null;const o={k:x.k},g=liveStr(x.g,60);if(g)o.g=g;if(n)o.n=n;if(c)o.c=c;if(typeof x.d==="number"&&isFinite(x.d))o.d=x.d;else if(typeof x.d==="string"&&x.d)o.d=x.d.slice(0,20);if(Number.isInteger(x.lv)&&x.lv>=1&&x.lv<=5)o.lv=x.lv;if(Array.isArray(x.t)){const t=x.t.filter(v=>typeof v==="string"&&v&&v.length<=20).slice(0,12);if(t.length)o.t=t;}
const note=liveStr(x.note,600);if(note)o.note=note;if(typeof x.av==="string"&&VER_RE.test(x.av))o.av=x.av;const yt=ytCanon(x.yt);if(yt)o.yt=yt;return o;}
/* 分類順はコンボの行順と別に保存する（0件の分類も公開・再読込で位置を維持）。 */
function cleanLiveGroups(o,combos){const out={};if(!o||typeof o!=="object"||Array.isArray(o))return out;Object.keys(o).forEach(cid=>{if(!Object.prototype.hasOwnProperty.call(combos,cid)||!hasChar(cid)||!Array.isArray(o[cid]))return;const seen=new Set(),a=[];o[cid].forEach(g=>{if(typeof g==="string"&&g&&g.length<=60&&!seen.has(g)){seen.add(g);a.push(g);}});if(a.length)out[cid]=a;});return out;}
function liveClean(o){if(!o||typeof o!=="object"||o.format!==LIVE_FORMAT|| !Number.isInteger(o.rev)||o.rev<1|| !o.combos||typeof o.combos!=="object")return null;const combos={},next={},baked={};Object.keys(o.combos).forEach(cid=>{if(!hasChar(cid)|| !Array.isArray(o.combos[cid]))return;const seen=new Set(),rows=[];o.combos[cid].forEach(x=>{const r=liveRow(x);if(r&& !seen.has(r.k)){seen.add(r.k);rows.push(r);}});combos[cid]=rows;const nx=o.next&&Number.isInteger(o.next[cid])?o.next[cid]:0;next[cid]=Math.max(nx,rows.reduce((m,r)=>Math.max(m,r.k),0)+1);});if(!Object.keys(combos).length)return null;if(o.baked&&typeof o.baked==="object")Object.keys(o.baked).forEach(cid=>{const m=o.baked[cid];if(!hasChar(cid)|| !m||typeof m!=="object")return;Object.keys(m).forEach(uid=>{if(/^u[a-z0-9]{3,40}$/.test(uid)&&Number.isInteger(m[uid])&&m[uid]>=1)(baked[cid]=baked[cid]||{})[uid]=m[uid];});});return{format:LIVE_FORMAT,v:1,rev:o.rev,at:liveStr(o.at,40),build:liveStr(o.build,40),combos,next,baked,groups:cleanLiveGroups(o.groups,combos)};}
function liveApply(p){Object.keys(COMBOS).forEach(c=>{if(c in EMB)COMBOS[c]=EMB[c];else delete COMBOS[c];});Object.keys(p.combos).forEach(c=>{COMBOS[c]=p.combos[c];});bakedReset(p.baked);liveRev=p.rev;liveAt=p.at;liveNext=p.next;liveBaked=p.baked;liveGroups=p.groups||{};}
function liveInit(){let t="";try{t=localStorage.getItem(LIVE_KEY)||"";}catch(_){return;}
if(!t)return;let p=null;try{p=liveClean(JSON.parse(t));}catch(_){}
if(p&&p.rev>EMB_REV)liveApply(p);else{try{localStorage.removeItem(LIVE_KEY);}catch(_){}}}
function liveAdopt(p,text,quiet){if(!p||p.rev<=Math.max(EMB_REV,liveRev))return false;liveApply(p);put(LIVE_KEY,text);migrateBaked();reconcileLive(quiet);return true;}
function liveRefresh(){dirty=true;if(shown&& !drag&& !stReorderDrag&& !root.querySelector("dialog[open]:not(#cb-ioDlg)"))renderAll();if(CB_CSS_HREF.includes("-mobile"))document.dispatchEvent(new Event("pt-combo-links-updated"));}
/* 公開データを読めなかったときは「登録されていません」と出さず、間をあけて読み直す（最大5回。その後は、ページを開き直す・通信が戻る・ボタンで再開） */
const LIVE_WAIT=[2000,5000,15000,30000,60000];let liveState="wait",liveTries=0,liveTimer=0;
const liveMissing=()=>coll==="admin"&&!liveRev&&liveState!=="ok"&& /^https?:$/.test(location.protocol);
async function liveFetch(){if(liveBusy|| !/^https?:$/.test(location.protocol)||typeof fetch!=="function")return;liveBusy=true;clearTimeout(liveTimer);const before=liveState;let p=null;try{const text=await ptComboRead05(LIVE_URL+"?r="+Math.floor(Date.now()/60000),{cache:"no-cache"});try{p=liveClean(JSON.parse(text));}catch(_){}
if(p){liveState="ok";liveTries=0;}
if(liveAdopt(p,text)||(p&&before==="fail"))liveRefresh();}catch(_){}finally{liveBusy=false;liveFetchAt=Date.now();}
if(p){if(shown)linkOpen();return;}liveState="fail";if(liveTries<LIVE_WAIT.length)liveTimer=setTimeout(liveFetch,LIVE_WAIT[liveTries++]);if(before!=="fail"&& !liveRev)liveRefresh();if(shown)linkOpen();}
function liveRetry(){if(liveState==="fail"&& !liveBusy){liveTries=0;liveFetch();}}
window.addEventListener("online",liveRetry);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")liveRetry();});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&Date.now()-liveFetchAt>300000)liveFetch();if(document.visibilityState==="visible"&&Date.now()-avAt>300000)avFetch();});const VER_RE= /^\d{1,2}\.\d{2}\.\d{2}$/;const verNum=v=>String(v).split(".").map(x=> +x||0);function cmpVer(a,b){const x=verNum(a),y=verNum(b);for(let i=0;i<3;i++){const d=(x[i]||0)-(y[i]||0);if(d)return d;}return 0;}
const verLabel=v=>"Ver."+v;const dateJa=d=>{const m= /^(\d{4})-(\d{2})-(\d{2})$/.exec(d||"");return m?m[1]+"年"+(+m[2])+"月"+(+m[3])+"日":"";};let verCache=null;function versionList(){if(verCache)return verCache;let list=[];try{const src=(typeof PTVER!=="undefined"&&Array.isArray(PTVER))?PTVER:(Array.isArray(UPDATES)?UPDATES:[]);list=src.filter(u=>u&&VER_RE.test(String(u.v))).map(u=>({v:String(u.v),d:u.d}));}catch(_){}
if(!list.length)return[];list.sort((a,b)=>cmpVer(b.v,a.v));return(verCache=list);}
function latestVer(){const l=versionList();if(l.length)return l[0].v;const e=root.querySelector(".ver"),m=e&& /Ver\.(\d{1,2}\.\d{2}\.\d{2})/.exec(e.textContent);return m?m[1]:"";}
const pastVersions=()=>{const L=latestVer();return versionList().filter(x=> !L||cmpVer(x.v,L)<0);};let memos={},userCombos={},hiddenIds={},goneIds={},okOrders={},orders={},gorders={},okGorders={},okGren={},edits={},canStore=true,iconMode=true;let ui={},grename={},glist={add:[],hide:[]},buildNotice=null;let shown=false,dirty=true;const view={sort:"reg",g:"",mv:null,past:false,ver:"",st:"",tag:"",lv:"",mk:""};const collapsed=new Set();const compactExpanded=new Set();const hasChar=id=>CHARACTERS.some(c=>c.id===id);const charOf=id=>CHARACTERS.find(c=>c.id===id);const key=(cid,id,col)=>cid+":"+id+":"+col;function readJSON(k,d){try{const v=JSON.parse(localStorage.getItem(k));return(v&&typeof v==="object")?v:d;}catch(_){return d;}}
function warnNoStore(){canStore=false;$("warn").style.display="block";window.PTUISave&&PTUISave.fail();}
const LAYER_KEYS=[EDIT_KEY,DEL_KEY,GONE_KEY,ORDER_KEY,OKORD_KEY,GORDER_KEY,OKGORD_KEY];function layerCounts(snap){const get=k=>{try{const v=JSON.parse(snap[k]);return v&&typeof v==="object"?v:{};}catch(_){return{};}};const cnt=o=>Object.keys(o).reduce((a,id)=>a+(Array.isArray(o[id])?o[id].length:(o[id]&&typeof o[id]==="object"?Object.keys(o[id]).length:0)),0);return{ed:cnt(get(EDIT_KEY)),de:cnt(get(DEL_KEY)),od:Object.keys(get(ORDER_KEY)).length,go:Object.keys(get(GORDER_KEY)).length};}
function layerText(c){const a=[];if(c.ed)a.push("書き換えた付属コンボ "+c.ed+"件");if(c.de)a.push("削除した付属コンボ "+c.de+"件");if(c.od)a.push("並び順を変えたキャラ "+c.od+"人");if(c.go)a.push("分類の並びを変えたキャラ "+c.go+"人");return a.join("・");}
const BAK_MAX=5;const newGid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);const sameLayers=(a,b)=>{const ka=LAYER_KEYS.filter(k=>a[k]!=null),kb=LAYER_KEYS.filter(k=>b[k]!=null);return ka.length===kb.length&&ka.every(k=>a[k]===b[k]);};function cleanLayers(o){const l={};if(o&&typeof o==="object")LAYER_KEYS.forEach(k=>{if(typeof o[k]==="string"&&o[k]&&o[k]!=="{}"&&o[k]!=="[]")l[k]=o[k];});return l;}
function cleanGen(x){if(!x||typeof x!=="object")return null;const layers=cleanLayers(x.layers);if(!Object.keys(layers).length)return null;return{id:typeof x.id==="string"&&x.id?x.id:newGid(),kind:x.kind==="restore"?"restore":"build",from:typeof x.from==="string"?x.from:"",to:typeof x.to==="string"?x.to:"",at:Number.isFinite(x.at)?x.at:0,layers};}
function snapLayers(){const l={};try{LAYER_KEYS.forEach(k=>{const v=localStorage.getItem(k);if(v&&v!=="{}"&&v!=="[]")l[k]=v;});}catch(_){return null;}
return Object.keys(l).length?l:null;}
function readBackups(){const raw=readJSON(BAK_KEY,[]),seen=new Set();return(Array.isArray(raw)?raw:[]).map(cleanGen).filter(g=>g&& !seen.has(g.id)&&seen.add(g.id)).sort((a,b)=>b.at-a.at);}
function writeBackups(list){if(!canStore)return null;const l=list.slice(0,BAK_MAX);try{for(;;){if(!l.length){localStorage.removeItem(BAK_KEY);return l;}
try{localStorage.setItem(BAK_KEY,JSON.stringify(l));return l;}catch(_){if(l.length<=1)return null;l.pop();}}}catch(_){return null;}}
function pushBackup(g){const list=readBackups(),dup=list.find(x=>sameLayers(x.layers,g.layers));if(dup)return dup;const ng=cleanGen(Object.assign({at:Date.now()},g,{id:newGid()}));if(!ng)return null;const saved=writeBackups([ng].concat(list));return saved&&saved.some(x=>x.id===ng.id)?ng:null;}
const fnv=t=>{let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return h.toString(36);};const rowFp=r=>{const a=[r.g||"",r.n||"",r.c||"",r.d==null?"":String(r.d),r.lv>=1&&r.lv<=5? +r.lv:0,Array.isArray(r.t)?r.t.map(String).sort():[],r.note||"",typeof r.av==="string"?r.av:""];const y=r.yt?ytCanon(r.yt):"";if(y)a.push(y);return fnv(JSON.stringify(a));};function baseFp(){const h={};Object.keys(COMBOS).forEach(cid=>{if(!hasChar(cid))return;const m={};(COMBOS[cid]||[]).forEach(r=>{m[String(r.k)]=rowFp(r);});h[cid]=m;});return h;}
function writeBaseFp(map){if(!canStore)return false;try{localStorage.setItem(BASEFP_KEY,JSON.stringify(map));return true;}catch(_){return false;}}
function reconcileBase(prevBuild){if(!canStore)return null;const cur=baseFp();if(!Object.keys(cur).length)return null;let old=null;try{old=JSON.parse(localStorage.getItem(BASEFP_KEY));}catch(_){}
if(!old||typeof old!=="object"||Array.isArray(old)){writeBaseFp(cur);return{n:0,id:"",changed:false};}
const ed=readJSON(EDIT_KEY,{}),del=readJSON(DEL_KEY,{}),gone=readJSON(GONE_KEY,{});const moved={};let n=0,changed=false;Object.keys(ed).forEach(cid=>{const eo=ed[cid];if(!eo||typeof eo!=="object"||Array.isArray(eo))return;const nc=cur[cid]||{},oc=old[cid]&&typeof old[cid]==="object"?old[cid]:{};Object.keys(eo).forEach(k=>{const now=nc[k],was=oc[k];if(now!==undefined&&was===now)return;if(now===undefined&&was===undefined){delete eo[k];changed=true;return;}
const f=cleanFields(eo[k]),row=now!==undefined?origOf(cid,k):null;if(now!==undefined&&was===undefined){if(f&&row&&sameAsOrig(cid,k,f)){delete eo[k];changed=true;}return;}
delete eo[k];changed=true;if(f&& !(row&&sameAsOrig(cid,k,f))){(moved[cid]=moved[cid]||{})[k]=f;n++;}});if(!Object.keys(eo).length)delete ed[cid];});[del,gone].forEach(o=>Object.keys(o).forEach(cid=>{if(!Array.isArray(o[cid]))return;const nc=cur[cid]||{},keep=o[cid].filter(v=> !/^\d+$/.test(String(v))||nc[String(v)]!==undefined);if(keep.length!==o[cid].length){changed=true;if(keep.length)o[cid]=keep;else delete o[cid];}}));let id="";if(n){const g=pushBackup({kind:"build",from:prevBuild||"",to:BUILD_ID,layers:{[EDIT_KEY]:JSON.stringify(moved)}});if(!g)return null;id=g.id;}
if(changed){try{[[EDIT_KEY,ed],[DEL_KEY,del],[GONE_KEY,gone]].forEach(([k,o])=>{if(Object.keys(o).length)localStorage.setItem(k,JSON.stringify(o));else localStorage.removeItem(k);});}
catch(_){return null;}}
writeBaseFp(cur);return{n,id,changed};}
function reconcileLive(quiet){adoptMoved=0;const rc=reconcileBase("");if(!rc)return;if(rc.changed){saveMemos(true);load();}
adoptMoved=rc.n;if(rc.n&& !quiet){buildNotice={n:rc.n,id:rc.id};if(shown)noticeBuild();}}
function noticeBuild(){if(!buildNotice)return;const n=buildNotice;buildNotice=null;showToast("付属コンボが更新されたため、書き換えていた"+n.n+"件を新しい内容にしました（外した書き換えは控えに残してあります）",()=>{if(restoreGen(n.id)){sel.clear();renderAll();}});}
const jparse=t=>{try{const v=JSON.parse(t);return v&&typeof v==="object"?v:{};}catch(_){return{};}};function mergeLayer(k,cur,inc){const a=cur==null?{}:jparse(cur),b=jparse(inc),out=Object.assign({},a),isObj=v=>v&&typeof v==="object"&& !Array.isArray(v);Object.keys(b).forEach(cid=>{if(k===EDIT_KEY&&isObj(b[cid])&&isObj(a[cid]))out[cid]=Object.assign({},a[cid],b[cid]);else if((k===DEL_KEY||k===GONE_KEY)&&Array.isArray(b[cid])&&Array.isArray(a[cid]))out[cid]=a[cid].concat(b[cid].filter(v=> !a[cid].includes(v)));else out[cid]=b[cid];});return JSON.stringify(out);}
function restoreGen(id){const list=readBackups(),g=list.find(x=>x.id===id);if(!g)return null;const cur=snapLayers(),rest=list.filter(x=>x.id!==id),next={};LAYER_KEYS.forEach(k=>{const c=cur&&cur[k]!=null?cur[k]:null,inc=g.layers[k]!=null?g.layers[k]:null;const v=g.kind==="restore"?inc:(inc==null?c:mergeLayer(k,c,inc));if(v!=null&&v!=="{}"&&v!=="[]")next[k]=v;});let kept=null;if(cur&& !sameLayers(cur,next)&& !rest.some(x=>sameLayers(x.layers,cur)))kept=cleanGen({kind:"restore",at:Date.now(),layers:cur});if(kept){try{localStorage.setItem(BAK_KEY,JSON.stringify([kept].concat(list)));}catch(_){return null;}}
try{LAYER_KEYS.forEach(k=>{if(next[k]!=null)localStorage.setItem(k,next[k]);else localStorage.removeItem(k);});}
catch(_){try{LAYER_KEYS.forEach(k=>{if(cur&&cur[k]!=null)localStorage.setItem(k,cur[k]);else localStorage.removeItem(k);});}catch(_){}return null;}
writeBackups((kept?[kept]:[]).concat(rest));saveMemos(true);load();return{g,saved: !!kept};}
function deleteGen(id){return writeBackups(readBackups().filter(x=>x.id!==id))!==null;}
function clearBackups(){try{localStorage.removeItem(BAK_KEY);return true;}catch(_){return false;}}
const saveUi=()=>put(UI_KEY,ui);function setUi(patch){Object.assign(ui,patch);Object.keys(ui).forEach(k=>{if(ui[k]===undefined)delete ui[k];});saveUi();}
const gKey=g=>(g||"");function gname(cid,g){const m=grename[cid];g=gKey(g);return m&&Object.prototype.hasOwnProperty.call(m,g)?m[g]:g.replace(/\u200b+$/,"");}
const gDisp=(cid,g)=>gname(cid,g)||"その他";function applyG(cid,o){if(!grename[cid]&& !/\u200b$/.test(o.g||""))return o;const ng=gname(cid,o.g);if(ng)o.g=ng;else delete o.g;return o;}
function rawKeysOf(cid,disp){const ks=new Set();(COMBOS[cid]||[]).forEach(r=>ks.add(gKey(r.g)));(userCombos[cid]||[]).forEach(u=>ks.add(gKey(u.g)));Object.keys(edits[cid]||{}).forEach(id=>ks.add(gKey(edits[cid][id].g)));Object.keys(grename[cid]||{}).forEach(k=>ks.add(k));ks.add(disp==="その他"?"":disp);return[...ks].filter(k=>gDisp(cid,k)===disp);}
function rawFor(cid,disp){if(!disp||disp==="その他")return"";const ks=rawKeysOf(cid,disp).filter(k=>k!=="");if(ks.includes(disp))return disp;if(ks.length)return ks[0];const m=grename[cid]=grename[cid]||{};let r=disp+"\u200b";while(Object.prototype.hasOwnProperty.call(m,r)&&m[r]!==disp)r+="\u200b";m[r]=disp;saveGren();return r;}
function storeFields(cid,x){const o=normFields(x);if(o.g){const r=rawFor(cid,o.g);if(r)o.g=r;else delete o.g;}return o;}
const saveGren=()=>put(GREN_KEY,grename);const saveOkGren=()=>put(OKGREN_KEY,okGren);const saveGlist=()=>put(GLIST_KEY,glist);function setGroupName(cid,disp,to){const m=grename[cid]=grename[cid]||{};rawKeysOf(cid,disp).forEach(k=>{m[k]=to;});Object.keys(m).forEach(k=>{if(m[k]===k)delete m[k];});if(!Object.keys(m).length)delete grename[cid];const toD=to||"その他";if(gorders[cid]){const wasOk=okGorders[cid]!==undefined&&okGorders[cid]===JSON.stringify(gorders[cid]);const out=[];gorders[cid].forEach(x=>{const y=x===disp?toD:x;if(!out.includes(y))out.push(y);});gorders[cid]=out;if(wasOk)okGorders[cid]=JSON.stringify(out);saveGorders();saveOkGorders();}
if(cid===current){if(collapsed.has(disp)){collapsed.delete(disp);collapsed.add(toD);}
if(view.g===disp)view.g=toD;}
saveGren();}
const snapG=()=>JSON.stringify({grename,okGren,gorders,okGorders,glist});function restoreG(j){const o=JSON.parse(j);grename=o.grename||{};okGren=o.okGren||{};gorders=o.gorders||{};okGorders=o.okGorders||{};glist=o.glist||{add:[],hide:[]};saveGren();saveOkGren();saveGorders();saveOkGorders();saveGlist();}
function charAddDrop(v,cids){if(!glist.chars)return;(cids||Object.keys(glist.chars)).forEach(k=>{if(!glist.chars[k])return;glist.chars[k]=glist.chars[k].filter(x=>x!==v);if(!glist.chars[k].length)delete glist.chars[k];});}
function charAddRename(v,nu){if(!glist.chars)return;Object.keys(glist.chars).forEach(k=>{glist.chars[k]=glist.chars[k].map(x=>(x===v?nu:x)).filter((x,i,a)=>a.indexOf(x)===i);});}
function listRename(v,nu,inUse){charAddRename(v,nu);glist.add=glist.add.map(x=>(x===v?nu:x)).filter((x,i,a)=>a.indexOf(x)===i);if(!inUse){if(GROUP_PRESETS.includes(v)&& !glist.hide.includes(v))glist.hide.push(v);if(!GROUP_PRESETS.includes(nu)&& !glist.add.includes(nu))glist.add.push(nu);}
glist.hide=glist.hide.filter(x=>x!==nu);saveGlist();}
const checkGroupName=v=>(!v?"名前を入力してください。":v==="その他"?"「その他」は未分類のコンボ用の名称です。別の名前を入力してください。":"");function load(){try{localStorage.getItem(MEMO_KEY);}catch(_){warnNoStore();return;}
ui=readJSON(UI_KEY,{});if(ui.auto!==undefined){delete ui.auto;saveUi();}
try{localStorage.removeItem("tekken-combo-prevbuild-v1");}catch(_){}
let prevBuild="";try{prevBuild=localStorage.getItem(BUILD_KEY)||"";}catch(_){}
if(BUILD_ID&&prevBuild!==BUILD_ID)put(BUILD_KEY,BUILD_ID);const rc=reconcileBase(prevBuild);if(rc&&rc.n)buildNotice={n:rc.n,id:rc.id};memos=readJSON(MEMO_KEY,{});userCombos=readJSON(USER_KEY,{});hiddenIds=readJSON(DEL_KEY,{});Object.keys(hiddenIds).forEach(id=>{if(!hasChar(id)|| !Array.isArray(hiddenIds[id])){delete hiddenIds[id];return;}
hiddenIds[id]=hiddenIds[id].filter(v=>typeof v==="string");if(!hiddenIds[id].length)delete hiddenIds[id];});goneIds=readJSON(GONE_KEY,{});Object.keys(goneIds).forEach(id=>{const hid=new Set(hiddenIds[id]||[]);if(!Array.isArray(goneIds[id])){delete goneIds[id];return;}
goneIds[id]=goneIds[id].filter(v=>typeof v==="string"&&hid.has(v));if(!goneIds[id].length)delete goneIds[id];});okOrders=readJSON(OKORD_KEY,{});Object.keys(okOrders).forEach(id=>{if(typeof okOrders[id]!=="string")delete okOrders[id];});edits=readJSON(EDIT_KEY,{});Object.keys(edits).forEach(id=>{if(!hasChar(id)|| !edits[id]||typeof edits[id]!=="object"){delete edits[id];return;}
Object.keys(edits[id]).forEach(k=>{const f=cleanFields(edits[id][k]);if(f)edits[id][k]=f;else delete edits[id][k];});if(!Object.keys(edits[id]).length)delete edits[id];});orders=readJSON(ORDER_KEY,{});Object.keys(orders).forEach(id=>{if(!hasChar(id)|| !Array.isArray(orders[id])){delete orders[id];return;}
orders[id]=orders[id].filter((v,i,a)=>typeof v==="string"&&a.indexOf(v)===i);if(!orders[id].length)delete orders[id];});gorders=readJSON(GORDER_KEY,{});Object.keys(gorders).forEach(id=>{if(!hasChar(id)|| !Array.isArray(gorders[id])){delete gorders[id];return;}
gorders[id]=gorders[id].filter((v,i,a)=>typeof v==="string"&&v&&a.indexOf(v)===i);if(!gorders[id].length)delete gorders[id];});okGorders=readJSON(OKGORD_KEY,{});Object.keys(okGorders).forEach(id=>{if(typeof okGorders[id]!=="string")delete okGorders[id];});Object.keys(userCombos).forEach(id=>{if(!hasChar(id)|| !Array.isArray(userCombos[id])){delete userCombos[id];return;}
userCombos[id]=userCombos[id].filter(u=>u&&typeof u==="object"&&typeof u.id==="string");});grename=readJSON(GREN_KEY,{});Object.keys(grename).forEach(id=>{const m=grename[id];if(!hasChar(id)|| !m||typeof m!=="object"||Array.isArray(m)){delete grename[id];return;}
Object.keys(m).forEach(k=>{if(typeof m[k]!=="string"||m[k]===k)delete m[k];});if(!Object.keys(m).length)delete grename[id];});okGren=readJSON(OKGREN_KEY,{});Object.keys(okGren).forEach(id=>{if(typeof okGren[id]!=="string"|| !grename[id])delete okGren[id];});const gl=readJSON(GLIST_KEY,{}),sa=a=>(Array.isArray(a)?a:[]).filter((v,i,x)=>typeof v==="string"&&v&&v!=="その他"&&x.indexOf(v)===i);const gch={};if(gl.chars&&typeof gl.chars==="object"&&!Array.isArray(gl.chars))Object.keys(gl.chars).forEach(k=>{const a=sa(gl.chars[k]);if(a.length)gch[k]=a;});glist={add:sa(gl.add),hide:sa(gl.hide),chars:gch};try{iconMode=localStorage.getItem(ICON_KEY)!=="0";}catch(_){}
if(coll==="user"){edits={};hiddenIds={};goneIds={};}
migrateBaked();migrateHit();migrateDan();migrateWlr();migrateSw();migrateSideUndo();migrateHdName();}
function migrateBaked(){let cu=false,cm=false,co=false;Object.keys(BAKED).forEach(cid=>{const m=BAKED[cid];if(!m||typeof m!=="object")return;if(Array.isArray(userCombos[cid])){const keep=userCombos[cid].filter(u=>bakedK(cid,u.id)===null);if(keep.length!==userCombos[cid].length){cu=true;if(keep.length)userCombos[cid]=keep;else delete userCombos[cid];}}
Object.keys(m).forEach(uid=>{const a=key(cid,uid,"memo"),b=key(cid,String(m[uid]),"memo");if(memos[a]===undefined)return;if(!memos[b])memos[b]=memos[a];delete memos[a];cm=true;});if(Array.isArray(orders[cid])){const mp=orders[cid].map(v=>bakedK(cid,v)||v).filter((v,i,a)=>a.indexOf(v)===i);if(mp.length!==orders[cid].length||mp.some((v,i)=>v!==orders[cid][i])){orders[cid]=mp;co=true;}}});if(cu)saveUser();if(cm)saveMemos(true);if(co)saveOrders();}
function migrateHit(){try{if(localStorage.getItem(HIT_KEY)==="1")return;}catch(_){return;}
const lack=t=> !t.some(x=>HIT_TAGS.includes(x));let cu=false,ce=false;Object.keys(userCombos).forEach(id=>userCombos[id].forEach(u=>{const t=Array.isArray(u.t)?u.t:[];if(lack(t)){u.t=["通常ヒット"].concat(t);cu=true;}}));Object.keys(edits).forEach(id=>Object.keys(edits[id]).forEach(k=>{const f=edits[id][k];if(Array.isArray(f.t)&&f.t.length&&lack(f.t)){f.t=["通常ヒット"].concat(f.t);ce=true;}}));if(cu)saveUser();if(ce)saveEdits();put(HIT_KEY,"1");}
function migrateDan(){try{if(localStorage.getItem(DAN_KEY)==="1")return;}catch(_){return;}
let cu=false,ce=false;Object.keys(userCombos).forEach(id=>userCombos[id].forEach(u=>{const n=danName(u.n);if(n!==u.n){u.n=n;cu=true;}}));Object.keys(edits).forEach(id=>Object.keys(edits[id]).forEach(k=>{const f=edits[id][k],n=danName(f.n);if(n!==f.n){f.n=n;ce=true;}}));if(cu)saveUser();if(ce)saveEdits();put(DAN_KEY,"1");}
function migrateWlr(){try{if(localStorage.getItem(WLR_KEY)==="1")return;}catch(_){return;}
let cu=false,ce=false;const fix=f=>{let ch=false;["c","n"].forEach(k=>{const v=wlrFix(f[k]);if(v!==f[k]){f[k]=v;ch=true;}});return ch;};Object.keys(userCombos).forEach(id=>userCombos[id].forEach(u=>{if(fix(u))cu=true;}));Object.keys(edits).forEach(id=>Object.keys(edits[id]).forEach(k=>{if(fix(edits[id][k]))ce=true;}));if(cu||Object.keys(userCombos).length)saveUser();if(ce||Object.keys(edits).length)saveEdits();put(WLR_KEY,"1");}
function migrateSw(){try{if(localStorage.getItem(SWFIX_KEY)==="1")return;}catch(_){return;}
let cu=false,ce=false;const fix=f=>{let ch=false;["c","n"].forEach(k=>{const v=swRestore(f[k]);if(v!==f[k]){f[k]=v;ch=true;}});return ch;};Object.keys(userCombos).forEach(id=>userCombos[id].forEach(u=>{if(fix(u))cu=true;}));Object.keys(edits).forEach(id=>Object.keys(edits[id]).forEach(k=>{if(fix(edits[id][k]))ce=true;}));if(cu||Object.keys(userCombos).length)saveUser();if(ce||Object.keys(edits).length)saveEdits();put(SWFIX_KEY,"1");}
const SIDEUNDO_KEY="tekken-combo-sideundo-v1";const SIDE_OLD=["左横移動","右横移動","左横歩き","右横歩き","バックステップ"];function sideStrip(text){if(typeof text!=="string"|| !/(?:左|右)横(?:移動|歩き)/.test(text))return null;let out=text.replace(/([（(])([^（）()]*)([）)])/g,(all,o,inner,c)=>{if(!/(?:左|右)横(?:移動|歩き)/.test(inner))return all;const rest=inner.replace(/(?:左|右)横(?:移動|歩き)/g,"").trim();return rest?o+rest+c:"";});out=out.replace(/(?:左|右)横(?:移動|歩き)/g,"").replace(/＞{2,}/g,"＞").replace(/^[＞\s]+|[＞\s]+$/g,"");return out||null;}
function sameAsOrig(cid,id,f){const orig=origOf(cid,id);if(!orig)return false;const key=x=>{const o=normFields(x);if(o.t)o.t=o.t.slice().sort();return JSON.stringify(o);};return key(f)===key(orig);}
function undoSide(f,orig){if(!f|| !Array.isArray(f.t))return false;const had=SIDE_OLD.filter(w=>f.t.includes(w));if(!had.length)return false;const t=f.t.filter(w=> !SIDE_OLD.includes(w));if(t.length)f.t=t;else delete f.t;const stripped=orig?sideStrip(orig.c):null;if(orig&&stripped!==null&&f.c===stripped)f.c=orig.c;else f.c=had.join("")+(f.c||"");return true;}
function migrateSideUndo(){try{if(localStorage.getItem(SIDEUNDO_KEY)==="1")return;}catch(_){return;}
let cu=false,ce=false;Object.keys(userCombos).forEach(id=>userCombos[id].forEach(u=>{if(undoSide(u,null))cu=true;}));Object.keys(edits).forEach(id=>{Object.keys(edits[id]).forEach(k=>{if(undoSide(edits[id][k],origOf(id,k))){ce=true;if(sameAsOrig(id,k,edits[id][k]))delete edits[id][k];}});if(!Object.keys(edits[id]).length)delete edits[id];});if(cu)saveUser();if(ce)saveEdits();put(SIDEUNDO_KEY,"1");}
const HDNAME_KEY="tekken-combo-hdname-v1";const HD_GROUP="ヒートダッシュ";const hdName=n=>(typeof n==="string"&&n&& !/^ヒート/.test(n))?"ヒート中"+n:n;function migrateHdName(){try{if(localStorage.getItem(HDNAME_KEY)==="1")return;}catch(_){return;}
let cu=false,ce=false;Object.keys(userCombos).forEach(id=>userCombos[id].forEach(u=>{if(u.g===HD_GROUP){const n=hdName(u.n);if(n!==u.n){u.n=n;cu=true;}}}));Object.keys(edits).forEach(id=>{Object.keys(edits[id]).forEach(k=>{const f=edits[id][k];if(!f||f.g!==HD_GROUP)return;const n=hdName(f.n);if(n===f.n)return;f.n=n;ce=true;if(sameAsOrig(id,k,f))delete edits[id][k];});if(!Object.keys(edits[id]).length)delete edits[id];});if(cu)saveUser();if(ce)saveEdits();put(HDNAME_KEY,"1");}
const ROLE_KEY="tekken-combo-role-v1",COLL_KEY="tekken-combo-coll-v1";let ROLE="user",coll="admin",ro=false;
const KEYBASE={USER:"tekken-combo-user-v1",DEL:"tekken-combo-del-v1",ORDER:"tekken-combo-order-v1",EDIT:"tekken-combo-edit-v1",GONE:"tekken-combo-gone-v1",OKORD:"tekken-combo-orderok-v1",GORDER:"tekken-combo-gorder-v1",OKGORD:"tekken-combo-gorderok-v1",GREN:"tekken-combo-grename-v1",GLIST:"tekken-combo-glist-v1",OKGREN:"tekken-combo-grenameok-v1"};
function applyCollKeys(){const owner=(ROLE==="admin")===(coll==="admin");ro=(ROLE!=="admin"&&coll==="admin");const sf=ro?"-ro":(owner?"":"-u");USER_KEY=KEYBASE.USER+sf;DEL_KEY=KEYBASE.DEL+sf;ORDER_KEY=KEYBASE.ORDER+sf;EDIT_KEY=KEYBASE.EDIT+sf;GONE_KEY=KEYBASE.GONE+sf;OKORD_KEY=KEYBASE.OKORD+sf;GORDER_KEY=KEYBASE.GORDER+sf;OKGORD_KEY=KEYBASE.OKGORD+sf;GREN_KEY=KEYBASE.GREN+sf;GLIST_KEY=KEYBASE.GLIST+sf;OKGREN_KEY=KEYBASE.OKGREN+sf;try{host.classList.toggle("ro",ro);host.classList.toggle("cu",coll==="user");}catch(_){}}
function roleInit(){let r="";try{r=localStorage.getItem(ROLE_KEY)||"";}catch(_){}if(r!=="admin"&&r!=="user"){r=pubCfg().token?"admin":"user";try{localStorage.setItem(ROLE_KEY,r);}catch(_){}}ROLE=r;let c="";try{c=localStorage.getItem(COLL_KEY)||"";}catch(_){}coll=c==="user"?"user":"admin";if(ROLE==="admin"&&pubView()){ROLE="user";coll="admin";}applyCollKeys();} /* 管理人の端末でも、一般の人に見えている内容（公開中のデータだけ）で確かめられるようにする。編集した内容は消さない */const PUBVIEW_KEY="pt-combo-pubview";function pubView(){try{return sessionStorage.getItem(PUBVIEW_KEY)==="1";}catch(_){return false;}}function setPubView(on){invalidateComboDialogs();saveAllStores();try{if(on)sessionStorage.setItem(PUBVIEW_KEY,"1");else sessionStorage.removeItem(PUBVIEW_KEY);}catch(_){return;}roleInit();load();view.g="";view.mv=null;view.past=false;view.ver="";sel.clear();const q=$("q");if(q)q.value="";collSync();renderAll();}function diffSync(){const n=$("collNote");if(!n)return;let b=n.nextElementSibling;if(!b||b.dataset.ptDiff!=="1"){b=document.createElement("div");b.dataset.ptDiff="1";b.setAttribute("role","status");b.style.cssText="margin:8px 0;padding:10px 14px;border-left:6px solid #d29922;border-radius:8px;background:rgba(210,153,34,.16);display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;font-size:14px;line-height:1.6";const t=document.createElement("span");t.style.cssText="flex:1 1 260px";const k=document.createElement("button");k.type="button";k.className="btn";k.style.cssText="color:#fff;border-color:#d5d7db;opacity:1";k.onclick=()=>setPubView(!pubView());b.append(t,k);n.after(b);}const pv=pubView(),p=ROLE==="admin"&&coll==="admin"?storeInfo().filter(x=> !/^(メモ|分類のリストの変更)/.test(x)):[];b.hidden=!pv&&!p.length;b.style.display=b.hidden?"none":"flex";if(b.hidden)return;b.firstChild.textContent=pv?"一般の人に見えている内容（公開中のデータだけ）を表示しています。この端末の変更は消えていません。":"この端末に保存された未公開の変更を表示しています："+p.join("・")+"。一般の人には見えていません。";b.lastChild.textContent=pv?"編集内容の表示に戻る":"公開版を確認";}
function collSync(){const a=$("collAdmin"),u=$("collUser");if(!a||!u)return;a.setAttribute("aria-pressed",String(coll==="admin"));u.setAttribute("aria-pressed",String(coll==="user"));const n=$("collNote");if(n)n.textContent=coll==="admin"?(ro?"管理人が掲載したコンボです。自分でコンボを登録するには「ユーザーコンボ集」に切り替えてください。":"管理人用：ここで編集して「サイトに公開」すると、全員に表示されます。"):"自分でコンボを登録できるコンボ集です。内容は現在のブラウザにのみ保存され、管理人コンボ集とは別に管理されます。";}
function switchColl(name){if(name===coll)return;if(pubView()){try{sessionStorage.removeItem(PUBVIEW_KEY);}catch(_){}roleInit();/* 先に読み直す。表示用の空の中身を、編集の保存先へ書き込まないため */load();if(name===coll){collSync();renderAll();return;}}invalidateComboDialogs();saveAllStores();coll=name;try{localStorage.setItem(COLL_KEY,coll);}catch(_){}applyCollKeys();load();view.g="";view.mv=null;view.past=false;view.ver="";sel.clear();const q=$("q");if(q)q.value="";collSync();renderAll();}
function put(k,v){if(!canStore)return;if(ro&&[USER_KEY,DEL_KEY,ORDER_KEY,EDIT_KEY,GONE_KEY,OKORD_KEY,GORDER_KEY,OKGORD_KEY,GREN_KEY,GLIST_KEY,OKGREN_KEY].includes(k))return;if(coll==="user"&&(k===EDIT_KEY||k===DEL_KEY||k===GONE_KEY))return;try{localStorage.setItem(k,typeof v==="string"?v:JSON.stringify(v));}catch(_){warnNoStore();}}
const saveUser=()=>put(USER_KEY,userCombos);const saveHidden=()=>put(DEL_KEY,hiddenIds);const saveGone=()=>put(GONE_KEY,goneIds);const saveOkOrders=()=>put(OKORD_KEY,okOrders);const saveOrders=()=>put(ORDER_KEY,orders);const saveGorders=()=>put(GORDER_KEY,gorders);const saveOkGorders=()=>put(OKGORD_KEY,okGorders);const saveEdits=()=>put(EDIT_KEY,edits);const saveAllStores=()=>{saveUser();saveMemos(true);saveHidden();saveOrders();saveGorders();saveEdits();saveGone();saveOkOrders();saveOkGorders();saveGren();saveOkGren();saveGlist();};let memoTimer=0;function saveMemos(now){clearTimeout(memoTimer);if(now)put(MEMO_KEY,memos);else memoTimer=setTimeout(()=>put(MEMO_KEY,memos),300);}
window.addEventListener("pagehide",()=>saveMemos(true));document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")saveMemos(true);});function rawAll(cid){const out=[];(coll==="user"?[]:(COMBOS[cid]||[])).forEach(r=>{const id=String(r.k),o=Object.assign({},r,{id,user:false}),e=edits[cid]&&edits[cid][id];if(e){EDIT_FIELDS.forEach(f=>delete o[f]);Object.assign(o,e,{edited:true});}
out.push(applyG(cid,o));});(userCombos[cid]||[]).forEach(u=>out.push(applyG(cid,Object.assign({},u,{user:true}))));return out;}
function normFields(x){const o={};if(x.g)o.g=String(x.g);if(x.n)o.n=String(x.n);if(x.c)o.c=String(x.c);if(x.d!==undefined&&x.d!==null&&String(x.d)!=="")o.d=String(x.d);if(x.lv>=1&&x.lv<=5)o.lv= +x.lv;if(Array.isArray(x.t)&&x.t.length)o.t=x.t.map(String);if(x.note)o.note=String(x.note);if(x.av&&VER_RE.test(String(x.av)))o.av=String(x.av);if(x.yt){const y=ytCanon(x.yt);if(y)o.yt=y;}
return o;}
const origOf=(cid,id)=>(COMBOS[cid]||[]).find(r=>String(r.k)===id)||null;const origG=(cid,id)=>{const r=origOf(cid,id);return r?applyG(cid,Object.assign({},r)):null;};function inOrder(cid,list){const o=orders[cid];if(!o|| !o.length)return list;const pos=new Map(o.map((id,i)=>[id,i]));return list.map((c,i)=>[c,i]).sort((a,b)=>(pos.has(a[0].id)?pos.get(a[0].id):1e9)-(pos.has(b[0].id)?pos.get(b[0].id):1e9)||a[1]-b[1]).map(x=>x[0]);}
function baseOf(cid){const gone=new Set(hiddenIds[cid]||[]);return rawAll(cid).filter(c=> !gone.has(c.id));}
function combosOf(cid){return inOrder(cid,baseOf(cid));}
const isArch=c=>typeof c.av==="string"&&VER_RE.test(c.av);const activeOf=cid=>combosOf(cid).filter(c=> !isArch(c));const archivedOf=cid=>combosOf(cid).filter(isArch);function scopeOf(cid){const okV=c=> !view.ver||cmpVer(c.av,view.ver)>=0;return combosOf(cid).filter(c=>(view.past?isArch(c)&&okV(c): !isArch(c)||(!!view.ver&&okV(c))));}
function hiddenCount(cid){if(coll==="user")return 0;const gone=new Set(hiddenIds[cid]||[]),fixed=new Set(goneIds[cid]||[]);return(COMBOS[cid]||[]).filter(r=>gone.has(String(r.k))&& !fixed.has(String(r.k))).length;}
Object.keys(COMBOS).forEach(cid=>{const seen=new Set();COMBOS[cid].forEach(r=>{if(!Number.isInteger(r.k))console.error("コンボに k（整数の固定ID）がありません:",cid,r.n||r.c);else if(seen.has(r.k))console.error("コンボの k が重複しています:",cid,r.k);seen.add(r.k);if(r.av!==undefined&& !(typeof r.av==="string"&&VER_RE.test(r.av)))console.error("コンボの av（出せた最後のバージョン。例 \"2.05.00\"）の形が正しくありません:",cid,r.k,r.av);if(r.yt!==undefined&& !ytCanon(r.yt))console.error("コンボの yt（YouTube の動画のURL。例 \"https://youtu.be/xxxxxxxxxxx\"）の形が正しくありません:",cid,r.k,r.yt);});});function normQ(t){return String(t==null?"":t).toLowerCase().replace(/[\s　]+/g,"").replace(/[Ａ-Ｚａ-ｚ０-９]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0xFEE0));}
const normC=t=>normQ(t).replace(/[,，.。、＞>→～~()（）+＋]/g,"");const cmdKey=t=>normQ(t).replace(/＋/g,"+").replace(/[,，.。、＞>→～~]/g,"");const STATE_WORD="(?:中に|中の|中で|中|状態でも|状態で|状態に|状態の|状態|保有時に|保有時|時に|時)";const STATE_SUF=new RegExp(STATE_WORD,"g");const SELF_STATE_PAREN=new RegExp("[（(]\\s*((?!相手)[^()（）]*?"+STATE_WORD+")\\s*[）)]","g");const NOT_SELF_STATE= /ヒット|ガード|カウンター|成功|失敗|ブロック|空振|命中|ch|nh/i;const STATE_ALIAS=[[/(?:相手に)?背を?向け(?:ている|ていて|て|た)?/g,"背向け"],[/しゃがん(?:で|だ)/g,"しゃがみ"],[/相手に(?=接近)/g,""],[/スネークアイ/g,"se"],[/[＆&]/g,""]];const STATE_REPEAT= /^((?:ヒート|se|武の境地|無刀ノ極|しゃがみ|背向け)+?)\1+/;function starterKey(t){let u=String(t==null?"":t);const pre=[];u=u.replace(SELF_STATE_PAREN,(m,p)=>{if(NOT_SELF_STATE.test(p))return m;pre.push(p);return"";});let s=cmdKey(pre.join("")+u.replace(/[（(][^）)]*[）)]/g,"")).replace(/(?:ch|nh)+$/,"");STATE_ALIAS.forEach(([re,to])=>{s=s.replace(re,to);});return s.replace(STATE_SUF,"").replace(STATE_REPEAT,"$1");}
const isChOnly=c=>{const t=Array.isArray(c.t)?c.t:[];return t.includes("カウンター")&& !t.includes("通常ヒット");};const punishableOf=cid=>activeOf(cid).filter(c=> !isChOnly(c));function starterIds(cid,cmd){const k=starterKey(cmd);return k?punishableOf(cid).filter(c=>starterKey(c.n)===k).map(c=>c.id):[];}
const dmgNum=c=>{const n=parseFloat(String(c.d==null?"":c.d));return isNaN(n)?null:n;};const MV_WORDS="(?:左|右)横(?:移動|歩き)|バックステップ|バクステ|微歩き";const MV_ONE=new RegExp("^(?:"+MV_WORDS+")$");const MV_KEY={"左横移動":"lm","右横移動":"rm","左横歩き":"lw","右横歩き":"rw","バックステップ":"bs","バクステ":"bs","微歩き":"mw"};const MV_LABEL={"バクステ":"バックステップ"};function mvSpan(word){const label=MV_LABEL[word]||word;const s=document.createElement("span");s.className="smv smv-"+MV_KEY[word];s.textContent=label;s.title=label;s.setAttribute("aria-label",label);return s;}
/* Direction-hold notation is stored unchanged. Only human-readable labels are localized. */
function holdDisplay(t){return String(t==null?"":t).replace(/([1-46-9１-４６-９])\s*[\^＾]/g,"$1長押し");}
function holdSearchKey(t){return normC(holdDisplay(t));}
function renderRecipe(el,str){el.textContent="";str=String(str||"");if(!iconMode){el.textContent=holdDisplay(str);return;}
for(let prev="";prev!==str;){prev=str;str=str.replace(new RegExp("[(（]\\s*(強[kKｋＫ]|前(?:ダッシュ|ﾀﾞｯｼｭ|だっしゅ)|立ち途中|ヒートバースト|ジャスト|ホールド|[HＨhｈ][BＢbｂ]|RA|レイジアート|[HＨhｈ][DＤdｄ]|ヒートダッシュ|"+MV_WORDS+")\\s*[)）]","g"),"$1");}
const parts=str.split(/(\s*[＞>→]\s*|[～〜、，。・]|[✕×xX]\s*\d+|強[kKｋＫ]|前(?:ダッシュ|ﾀﾞｯｼｭ|だっしゅ)|立ち途中|ジャスト|ホールド|ヒートバーストキャンセル|[HＨ][BＢ][CＣ]|ヒートバースト|[HＨhｈ][BＢbｂ]|\bRA\b|レイジアート|[HＨhｈ][DＤdｄ]|ヒートダッシュ|(?:左|右)横(?:移動|歩き)|バックステップ|バクステ|微歩き|\s*[(（]\s*[TtＴｔ]\s*[)）]\s*)/);let first=true;parts.forEach(p=>{if(p===""||p===undefined)return;if(/^\s*[＞>→]\s*$/.test(p)){if(first)return;const s=document.createElement("span");s.className="sep";s.textContent="＞";el.appendChild(s);return;}
first=false;if(/^強[kKｋＫ]$/.test(p)){const s=document.createElement("span");s.className="kk";s.textContent="強k";s.title="強きりもみ";s.setAttribute("aria-label","強きりもみ");el.appendChild(s);return;}
if(/^\s*[(（]\s*[TtＴｔ]\s*[)）]\s*$/.test(p)){const s=document.createElement("span");s.className="tor";s.textContent="T";s.title="トルネード誘発";s.setAttribute("aria-label","トルネード誘発");el.appendChild(s);return;}
if(/^前(?:ダッシュ|ﾀﾞｯｼｭ|だっしゅ)$/.test(p)){const s=document.createElement("span");s.className="dsh";s.textContent="前ダッシュ";s.title="前ダッシュ";s.setAttribute("aria-label","前ダッシュ");el.appendChild(s);return;}
if(p==="立ち途中"){const s=document.createElement("span");s.className="tch";s.textContent="立ち途中";s.title="立ち途中";s.setAttribute("aria-label","立ち途中");el.appendChild(s);return;}
if(p==="ジャスト"||p==="ホールド"){const s=document.createElement("span");s.className=p==="ジャスト"?"jst":"hld";s.textContent=p;s.title=p;s.setAttribute("aria-label",p);el.appendChild(s);return;}
if(/^(?:ヒートバーストキャンセル|[HＨ][BＢ][CＣ])$/.test(p)){const s=document.createElement("span");s.className="hb";s.textContent="HBC";s.title="ヒートバーストキャンセル";s.setAttribute("aria-label","ヒートバーストキャンセル");el.appendChild(s);return;}
if(/^(?:ヒートダッシュ|[HＨhｈ][DＤdｄ])$/.test(p)){const s=document.createElement("span");s.className="hd";s.textContent="HD";s.title="ヒートダッシュ";s.setAttribute("aria-label","ヒートダッシュ");el.appendChild(s);return;}
if(p==="RA"||p==="レイジアート"){const s=document.createElement("span");s.className="ra";s.textContent="RA";s.title="レイジアート";s.setAttribute("aria-label","レイジアート");el.appendChild(s);return;}
if(/^(?:ヒートバースト|[HＨhｈ][BＢbｂ])$/.test(p)){const s=document.createElement("span");s.className="hb";s.textContent="HB";s.title="ヒートバースト";s.setAttribute("aria-label","ヒートバースト");el.appendChild(s);return;}
if(MV_ONE.test(p)){el.appendChild(mvSpan(p));return;}
if(/^(?:[～〜、，。・]|[✕×xX]\s*\d+)$/.test(p)){const s=document.createElement("span");s.className="ct";s.textContent=p;el.appendChild(s);return;}
const w=document.createElement("span");w.className="step";el.appendChild(w);renderStep(w,p);});}
const BTN="WP|WK|LP|RP|LK|RK";const BTN_SET={LP:[1],RP:[2],LK:[3],RK:[4],WP:[1,2],WK:[3,4]};const BTN_COMP={12:"WP",34:"WK",13:"WL",24:"WR",14:"LPRK",23:"RPLK",123:"WPLK",124:"WPRK",134:"LPWK",234:"RPWK",1234:"WPWK"};const NOT_BTN= /W(?=[LR])/g;const BTN_NAME=["","LP","RP","LK","RK"];const BTN_CHAIN=new RegExp("(?:"+BTN+")(?:\\s*\\+\\s*(?:"+BTN+"))*","g");const BTN_HEAD=new RegExp("^(?:"+BTN+")");function seqText(str){str=String(str).replace(NOT_BTN,"W\u200b");return str.replace(BTN_CHAIN,(m,off)=>{const set=new Set();m.split(/\s*\+\s*/).forEach(t=>BTN_SET[t].forEach(n=>set.add(n)));const ns=[...set].sort();const tok=ns.length===1?BTN_NAME[ns[0]]:BTN_COMP[ns.join("")];return tok+(BTN_HEAD.test(str.slice(off+m.length))?".":"");});}
function renderSeq(el,str){renderCmd(el,seqText(str));el.querySelectorAll('i.ci[class*="ci-b"]').forEach(i=>{const m= /ci-b([1-4]{2,4})\b/.exec(i.className);if(m&& !/^W[PKLR]$/.test(i.getAttribute("aria-label")||""))i.setAttribute("aria-label",m[1].split("").map(n=>BTN_NAME[n]).join("+"));});}
function renderStep(w,p){const sp=p.split(/([1-9]{1,4})(?=[右左入])|([1-9]n)(?=WP|WK|LP|RP|LK|RK)/);if(sp.length===1){renderSeq(w,p);return;}
sp.forEach(x=>{if(!x)return;const q=document.createElement("span");renderSeq(q,x);w.appendChild(q);});}
function nameIcons(n){const sp=document.createElement("span");renderStep(sp,n);return sp.querySelector(".ci")?sp:null;}
/* 公開済みの並びを土台にし、端末上の編集中の並びを最優先する。ユーザーコンボ集には適用しない。 */
function publishedGroupOrder(cid){if(coll!=="admin")return[];return (liveGroups[cid]||[]).map(g=>g==="その他"?g:gname(cid,g)).filter((g,i,a)=>g&&a.indexOf(g)===i);}
function rankGroups(base,order){if(!order||!order.length)return base;const pos=new Map(order.map((g,i)=>[g,i]));return base.map((g,i)=>[g,i]).sort((a,b)=>(pos.has(a[0])?pos.get(a[0]):1e9)-(pos.has(b[0])?pos.get(b[0]):1e9)||a[1]-b[1]).map(x=>x[0]);}
function baseGroupOrder(cid){const g=[],add=n=>{n=n||"その他";if(!g.includes(n))g.push(n);};const gone=new Set(hiddenIds[cid]||[]),cur=baseOf(cid);(COMBOS[cid]||[]).forEach(r=>{if(!gone.has(String(r.k)))add(gname(cid,r.g));});(userCombos[cid]||[]).forEach(u=>add(gname(cid,u.g)));cur.forEach(c=>add(c.g));const used=new Set(cur.map(c=>c.g||"その他"));const out0=g.filter(x=>used.has(x));const ch=groupChoices(cid).filter(x=>x&&x!=="その他");const out=(usesDef(cid)?ch.concat(out0):out0.concat(ch)).filter((x,i,a)=>a.indexOf(x)===i);return rankGroups(out,publishedGroupOrder(cid));}
function groupOrder(cid){return rankGroups(baseGroupOrder(cid),gorders[cid]);}
const gorderPending=cid=> !!gorders[cid]&&JSON.stringify(groupOrder(cid))!==JSON.stringify(baseGroupOrder(cid))&&okGorders[cid]!==JSON.stringify(gorders[cid]);function groupsOf(list){const g=[];list.forEach(c=>{const n=c.g||"その他";if(!g.includes(n))g.push(n);});return g;}
const sortRows=rows=>view.sort==="dmg"?rows.slice().sort((a,b)=>(dmgNum(b)?? -1)-(dmgNum(a)?? -1)):view.sort==="lv"?rows.slice().sort((a,b)=>(a.lv||9)-(b.lv||9)):view.sort==="few"?rows.slice().sort((a,b)=>stSteps(a)-stSteps(b)):view.sort==="many"?rows.slice().sort((a,b)=>stSteps(b)-stSteps(a)):rows;function numbersOf(cid,all){let seq;if(view.sort==="reg"&&all.some(x=>x.g)){seq=[];const seen=new Set();groupOrder(cid).forEach(g=>all.forEach(c=>{if((c.g||"その他")===g&& !seen.has(c.id)){seen.add(c.id);seq.push(c);}}));all.forEach(c=>{if(!seen.has(c.id)){seen.add(c.id);seq.push(c);}});}else seq=sortRows(all);const m=new Map();seq.forEach((c,i)=>m.set(c.id,i+1));return m;}
let numMap=new Map();let lastCid=null,selMode=false,visIds=[];const sel=new Set();function renderAll(){dirty=false;lastCid=current;diffSync();const c=charOf(current);$("charName").textContent=c.name;$("charName").title=c.name;const all=scopeOf(current);const gs=groupOrder(current).filter(g=>all.some(x=>(x.g||"その他")===g)),anyG=all.some(x=>x.g);if(view.g&& !gs.includes(view.g))view.g="";const gSel=$("gSel");gSel.innerHTML="";[["","すべての分類"]].concat(gs.map(x=>[x,x])).forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;gSel.appendChild(o);});gSel.value=view.g;$("gWrap").hidden= !(anyG&&gs.length>1);renderList();}
function emptyBtn(d,label,fn){const b=document.createElement("button");b.type="button";b.className="btn";b.textContent=label;b.style.cssText="display:block;margin:14px auto 0";b.onclick=fn;d.appendChild(b);}
function renderList(){const cid=current,list=$("list");const all=scopeOf(cid);const q=normC($("q").value),qDisplay=holdSearchKey($("q").value);const pass=c=>{if(view.g&&(c.g||"その他")!==view.g)return false;if(view.mv&& !view.mv.ids.has(c.id))return false;if(view.tag&& !(c.t||[]).includes(view.tag))return false;if(!lvPass(c)|| !mkPass(cid,c))return false;if(q){const hay=[c.n,c.c,c.g,c.note,(c.t||[]).join(" "),c.d,memos[key(cid,c.id,"memo")],/(?:ヒートバースト|[HＨhｈ][BＢbｂ])/.test(c.c||"")?"HB ヒートバースト":"",hasVid(cid,c)?"動画":"",c.edited&& !c.user?"書き換え済み":""].join(" ");if(!normC(hay).includes(q)&&!holdSearchKey(hay).includes(qDisplay))return false;}
return true;};let rows=stPane(cid,all,all.filter(pass),q);visIds=rows.map(c=>c.id);if(sel.size){const vs=new Set(visIds);[...sel].forEach(id=>{if(!vs.has(id))sel.delete(id);});}
const flat=view.sort!=="reg"|| !!view.g;rows=sortRows(rows);numMap=numbersOf(cid,all);const showEmptyG= !q&& !view.mv&& !view.past&& !ro&& !view.lv&& !view.mk&& !view.tag&& !view.g;const grouped= !flat&&(all.some(x=>x.g)||(showEmptyG&&groupOrder(cid).some(g=>g!=="その他")));const dragOn=view.sort==="reg"&& !ro;$("dndNote").hidden=dragOn||all.length<2;list.innerHTML="";const frag=document.createDocumentFragment();if(!all.length&&liveMissing()){const d=document.createElement("div");d.className="empty-msg";d.setAttribute("role","status");if(liveState==="fail"){d.textContent="コンボを読み込めませんでした。通信の状態を確かめてください。";emptyBtn(d,"もう一度読み込む",()=>{liveState="wait";liveTries=0;renderList();liveFetch();});}else d.textContent="コンボを読み込んでいます…";frag.appendChild(d);}else if(!all.length){const d=document.createElement("div");d.className="empty-msg";const nAct=activeOf(cid).length,nArc=archivedOf(cid).length;if(view.past)d.innerHTML=nArc?"この条件に合う過去バージョンでのコンボはありません。":"<b></b>の過去バージョンでのコンボはまだありません。<br>アップデートで出せなくなったコンボは、コンボの「編集」の「アーカイブ」でバージョンを選ぶと、ここに入ります。";else if(!nAct&&nArc)d.innerHTML="<b></b>の現バージョンでのコンボはありません。<br>「過去バージョンでのコンボ」に"+nArc+"件あります。";else d.innerHTML=hiddenCount(cid)?"<b></b>のコンボはすべて削除されています。<br>上の「元に戻す」で復元できます。":"<b></b>のコンボはまだ登録されていません。<br>「＋ コンボを追加」から、自分のコンボを登録できます。";const title=d.querySelector("b");if(title)title.textContent=charOf(cid).name;const nAdm=coll==="user"&& !view.past?(COMBOS[cid]||[]).filter(x=> !isArch(x)).length:0;if(nAdm)emptyBtn(d,"管理人コンボ集を見る（"+nAdm+"件）",()=>switchColl("admin"));frag.appendChild(d);}else if(!rows.length&& !(stOn&&grouped&&showEmptyG&&String(view.st).startsWith("g:"))){const d=document.createElement("div");d.className="empty-msg";const why=[];if(q)why.push("検索「"+$("q").value.trim().slice(0,40)+"」");if(view.g)why.push("分類「"+view.g+"」");if(view.lv)why.push("難易度「"+$("lvSel").selectedOptions[0].textContent+"」");if(view.mk)why.push("「"+MK_NAME[view.mk]+"」");d.textContent=why.length?why.join("と")+"に合うコンボがありません。":"条件に合うコンボがありません。";emptyBtn(d,"絞り込みを解除してすべて表示",()=>{clearSearch();view.g="";view.mv=null;view.st="";view.tag="";view.lv="";view.mk="";renderAll();});frag.appendChild(d);}else if(grouped){const order=groupOrder(cid);const canG=dragOn&&view.st===ST_ALL&&order.filter(g=>rows.some(c=>(c.g||"その他")===g)||(showEmptyG&&g!=="その他")).length>1;order.forEach(g=>{const inG=rows.filter(c=>(c.g||"その他")===g);if(!inG.length&&!(showEmptyG&&g!=="その他"&&(view.st===ST_ALL||view.st===stG(g))))return;const totalG=all.filter(c=>(c.g||"その他")===g);const open= !!q|| !!view.mv||(!!view.st&&view.st!==ST_ALL)|| !collapsed.has(g);const h=document.createElement("button");h.type="button";h.className="gh";h.setAttribute("aria-expanded",String(open));h.dataset.g=g;h.innerHTML='<span class="car">▾</span><span class="gt"></span><span class="gc"></span>';h.querySelector(".gt").textContent=g;const gc=h.querySelector(".gc");gc.textContent=inG.length===totalG.length?inG.length+"件":inG.length+" / "+totalG.length+"件";gc.title="表示中 "+inG.length+"件 / 全 "+totalG.length+"件";h.onclick=()=>{if(collapsed.has(g))collapsed.delete(g);else collapsed.add(g);renderList();};const hr=document.createElement("div");hr.className="ghr";hr.dataset.g=g;if(canG)hr.appendChild(ggripEl(g,hr));hr.appendChild(h);if(g!=="その他"){const gb=document.createElement("button");gb.type="button";gb.className="ghedit";gb.dataset.g=g;gb.innerHTML=PENCIL_SVG;gb.title="この分類の名前を変える";gb.setAttribute("aria-label","分類「"+g+"」の名前を変える");gb.onclick=()=>renameFromHeader(g);hr.appendChild(gb);}
if(!(stOn&&String(view.st).startsWith("s:")))frag.appendChild(hr);if(open&&!inG.length){const em=document.createElement("div");em.className="empty-msg gempty";em.style.cssText="padding:10px 12px;margin:4px 0 10px;font-size:.85em";em.textContent="この分類のコンボはまだありません。";frag.appendChild(em);}if(open)inG.forEach(c=>frag.appendChild(cardEl(c,false,dragOn&&rows.length>1)));});}else{rows.forEach(c=>frag.appendChild(cardEl(c,true,dragOn&&rows.length>1)));}
list.appendChild(frag);list.querySelectorAll("textarea.memo").forEach(t=>{if(t.value)memoFit(t);});updateMvBar(all,rows);updateVidBar();updateArchive(rows);updateBar();updateBulk();syncComboToggles();mkSync(cid,all);cbCounts();}
function updateMvBar(all,rows){const bar=$("mvBar");if(!view.mv){bar.hidden=true;return;}
const alive=new Set(all.map(c=>c.id));[...view.mv.ids].forEach(id=>{if(!alive.has(id))view.mv.ids.delete(id);});$("mvText").textContent="「"+view.mv.label+"」から始まる通常ヒットのコンボを表示中（"+rows.length+"件）";bar.hidden=false;}
/* ---- 始動技から選ぶ（2026-12-31 試作）：左に始動技の一覧、中央に選んだ始動技のコンボ。部品（札・ボタン・カード・コマンド表記）は既存のものをそのまま使う ---- */
const ST_ALL="*",ST_REC="r:";let stScroll=0;const stClosed=new Set();
/* 始動技の一覧はPC版だけ。スマホ版は今までの並びのまま */
const stOn=CB_CSS_HREF.indexOf("mobile")<0;host.classList.toggle("stm",!stOn);const stG=g=>"g:"+g,stId=(g,k)=>"s:"+g+"\u0001"+k;
const stKey=n=>normQ(n).replace(/＋/g,"+");
const stSteps=c=>String(c.c||"").split(/[＞>→]/).filter(x=>x.trim()).length;
/* 「3RP/9RKRK/RPLKLK(3段目ch)」のように複数の始動技を1件にまとめたコンボは、それぞれの始動技に出す */
function stParts(n){n=String(n||"").trim();if(!n)return["（名前なし）"];const p=n.split("/").map(x=>x.trim());return p.length>1&&p.every(x=>/(?:[LRW][PK]|[LRW][PK]\+)/.test(x))?p:[n];}
const stPhone=()=>matchMedia("(max-width:819px)").matches;
const stBox=!stOn?null:(()=>{const list=$("list"),wrap=document.createElement("div"),main=document.createElement("div"),side=document.createElement("aside");
 wrap.className="stwrap";wrap.dataset.st="";main.className="stmain";side.className="stside";side.setAttribute("aria-label","始動技の一覧");
 list.before(wrap);const head=document.createElement("div");head.className="sthead";head.hidden=true;main.append(head,list);wrap.append(side,main);
 const tags=document.createElement("div");tags.className="fgrp sttags";tags.setAttribute("role","group");tags.setAttribute("aria-label","始動の状況");root.querySelector(".filters #cb-gWrap").after(tags);
 [["few","手順が少ない順"],["many","手順が多い順"]].forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;$("sSel").appendChild(o);});
 return{wrap,main,side,head,tags};})();
function stSelect(k,move){view.st=k;if(view.mv)view.mv=null;const l=stBox.side.querySelector(".stlist");if(l)stScroll=l.scrollTop;renderList();
 if(!move)return;if(stPhone()){const y=stBox.wrap.getBoundingClientRect().top;let h=0;for(const e of document.querySelectorAll(".top")){const b=e.getBoundingClientRect();if(b.top<=1&&b.height<innerHeight/3)h=Math.max(h,b.bottom);}window.scrollBy({top:y-h-8,left:0,behavior:"instant"});}
 else{const y=stBox.main.getBoundingClientRect().top;if(y<0)window.scrollBy({top:y-90,left:0,behavior:"instant"});}}
function stIcons(n){const i=iconMode?nameIcons(n):null;if(i){i.className="cnicons";i.setAttribute("aria-hidden","true");return i;}const t=document.createElement("span");t.className="cn";t.textContent=holdDisplay(n);return t;}
/* まとめたコンボのダメージは、始動技と同じ数だけ「/」で並んでいる時だけ順番どおりに割り当てる。数が合わない時は推測せず、最大ダメージの計算に入れない */
function stDmg(c,k){const d=String(c.d==null?"":c.d),p=stParts(c.n),v=d.split("/");if(p.length<2)return d;if(v.length===1)return d;return v.length===p.length?v[p.findIndex(x=>stKey(x)===k)]||"":"";}
function stBest(l,k){let b=null;l.forEach(c=>{(stDmg(c,k).match(/\d+(?:\.\d+)?/g)||[]).map(Number).forEach(v=>{if(b===null||v>b)b=v;});});return b;}
/* 左の一覧：分類ごとに始動技を並べる。同じ始動技が2つの分類にある時は、それぞれの分類に出す */

/* 始動技一覧だけの並び順。コンボ本体・コンボ順・分類順の保存／公開とは分離する。 */
const ST_ORDER_PREFIX="tekken-combo-starter-order-v1:";
let stReorderDrag=null;
const stOrderKey=(cid,g)=>ST_ORDER_PREFIX+JSON.stringify([ROLE,coll,cid,g]);
function stOrderRead(cid,g){
 try{const a=JSON.parse(localStorage.getItem(stOrderKey(cid,g)));return Array.isArray(a)?a.filter(x=>typeof x==="string"):[];}catch(_){return [];}
}
function stOrderApply(cid,g,items){
 const saved=stOrderRead(cid,g);if(!saved.length)return items;
 const rank=new Map();saved.forEach((id,i)=>{if(!rank.has(id))rank.set(id,i);});
 return items.slice().sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity));
}
function stOrderNext(ids,from,to,after){
 if(from===to||!ids.includes(from)||!ids.includes(to))return null;
 const a=ids.filter(x=>x!==from),i=a.indexOf(to);a.splice(i+(after?1:0),0,from);
 return a.every((id,i)=>id===ids[i])?null:a;
}
function stOrderAllowed(q){return stOn&&!selMode&&!view.past&&!view.ver&&!q&&!view.mv&&!view.tag&&!view.lv&&!view.mk&&view.sort==="reg";}
function stOrderContext(d){
 return shown&&d.cid===current&&d.collection===coll&&d.role===ROLE&&d.epoch===comboEpoch&&d.panel.isConnected&&stOrderAllowed(normC($("q").value));
}
function stOrderCrossAllowed(){return !ro&&canStore&&!view.g;}
function stOrderSave(d,t){
 if(!stOrderContext(d)||!t)return false;
 if(t.group!==d.group)return stOrderCross(d,t);
 const ids=d.ids,next=stOrderNext(ids,d.from,t.id,t.after);if(!next)return false;
 const k=stOrderKey(d.cid,d.group);
 try{localStorage.setItem(k,JSON.stringify(next));}catch(_){showToast("並び順を保存できませんでした。ブラウザの保存設定をご確認ください。");return false;}
 stScroll=d.panel.scrollTop;renderList();
 stOrderFocus(d.from);showToast("始動技の表示順を保存しました。");return true;
}
function stOrderFocus(id){const focus=[...stBox.side.querySelectorAll(".stgrip")].find(e=>e.dataset.sid===id);if(focus)focus.focus({preventScroll:true});}
function stOrderWrite(changes,undo){
 // 同じ操作で変わる保存項目を検証し、失敗時はそれまでの書込みを復元する。
 const done=[];try{
  if(changes.some(x=>localStorage.getItem(x.key)!==(undo?x.after:x.before)))return false;
  for(const x of changes){const val=undo?x.before:x.after;if(val===null)localStorage.removeItem(x.key);else localStorage.setItem(x.key,val);done.push(x);}
  return true;
 }catch(_){for(const x of done.reverse()){try{const val=undo?x.after:x.before;if(val===null)localStorage.removeItem(x.key);else localStorage.setItem(x.key,val);}catch(_){}}return false;}
}
function stOrderCross(d,t){
 const cid=d.cid,group=t.group,sec=d.sections.find(x=>x.g===group);
 if(!stOrderCrossAllowed()||!sec||!groupOrder(cid).includes(group))return false;
 const source=scopeOf(cid).filter(c=>(c.g||"その他")===d.group&&stParts(c.n).some(n=>stKey(n)===d.starter));
 const ids=new Set(source.map(c=>c.id));if(!ids.size||ids.size!==d.comboIds.length||d.comboIds.some(id=>!ids.has(id)))return false;
 // 始動技の行に含まれるコンボをまとめて移す。内容・ID・メモ・本体の並び順は変更しない。
 const before={u:userCombos,e:edits,g:grename},after=JSON.parse(JSON.stringify(before));
 let raw="";
 if(group!=="その他"){
  const ks=rawKeysOf(cid,group).filter(k=>k!=="");raw=ks.includes(group)?group:ks[0]||"";
  if(!raw){const m=after.g[cid]=after.g[cid]||{};raw=group+"\u200b";while(Object.prototype.hasOwnProperty.call(m,raw)&&m[raw]!==group)raw+="\u200b";m[raw]=group;}
 }
 for(const c of source){
  let f;
  if(c.user){f=(after.u[cid]||[]).find(u=>u.id===c.id);if(!f)return false;}
  else{
   if(coll==="user")return false;
   const map=after.e[cid]=after.e[cid]||{};
   if(map[c.id])f=map[c.id];else{const orig=origOf(cid,c.id);if(!orig)return false;f=map[c.id]={};for(const k of EDIT_FIELDS)if(Object.prototype.hasOwnProperty.call(orig,k))f[k]=orig[k];}
  }
  if(raw)f.g=raw;else delete f.g;
 }
 const targetId=stId(group,d.starter),targetIds=sec.items.map(x=>x.id);
 let next=targetIds.filter(id=>id!==targetId);
 if(t.id===targetId)next=targetIds;
 else{const at=t.id?next.indexOf(t.id):-1;if(t.id&&at<0)return false;next.splice(at<0?next.length:at+(t.after?1:0),0,targetId);}
 const remaining=new Set();scopeOf(cid).filter(c=>(c.g||"その他")===d.group&&!ids.has(c.id)).forEach(c=>stParts(c.n).forEach(n=>remaining.add(stId(d.group,stKey(n)))));
 const changes=[];
 try{
  for(const [k,v] of [[USER_KEY,"u"],[EDIT_KEY,"e"],[GREN_KEY,"g"]]){
   if(JSON.stringify(before[v])!==JSON.stringify(after[v]))changes.push({key:k,before:localStorage.getItem(k),after:JSON.stringify(after[v])});
  }
  for(const [g,order] of [[d.group,d.ids.filter(id=>remaining.has(id))],[group,next]]){const key=stOrderKey(cid,g);changes.push({key,before:localStorage.getItem(key),after:JSON.stringify(order)});}
 }catch(_){showToast("分類を保存できませんでした。");return false;}
 if(!stOrderWrite(changes,false)){showToast("分類を保存できませんでした。ブラウザの保存設定をご確認ください。");return false;}
 userCombos=after.u;edits=after.e;grename=after.g;
 const oldView=view.st,afterSig=JSON.stringify(after);stScroll=d.panel.scrollTop;stClosed.delete(group);if(view.st===d.from)view.st=targetId;renderAll();stOrderFocus(targetId);
 showToast("分類「"+group+"」へ"+ids.size+"件のコンボを移しました。",()=>{
  if(!moveContextOK(cid,d.collection,d.role,d.epoch)||!canStore||JSON.stringify({u:userCombos,e:edits,g:grename})!==afterSig||!stOrderWrite(changes,true)){showToast("別の変更があるため元に戻せませんでした。");return;}
  userCombos=before.u;edits=before.e;grename=before.g;view.st=oldView;stClosed.delete(d.group);renderAll();stOrderFocus(d.from);
 });return true;
}
function stOrderHit(d,x,y){
 const b=d.panel.getBoundingClientRect();
 if(x<0||y<0||x>=window.innerWidth||y>=window.innerHeight||!starterRectHas(x,y,b))return null;
 const cross=stOrderCrossAllowed();
 for(const el of d.panel.querySelectorAll(".stentry,.stgh")){
  const header=el.classList.contains("stgh"),group=header?el.dataset.g:el.dataset.group;
  if(group===d.group&&(header||el.dataset.sid===d.from))continue;
  if(group!==d.group&&!cross)continue;
  const r=el.getBoundingClientRect();
  if(starterRectHas(x,y,r))return {el,group,id:header?null:el.dataset.sid,after:y>=r.top+r.height/2};
 }
 return null;
}
function stOrderMark(t,remove){if(!t)return;const cls=t.id?(t.after?"st-insert-after":"st-insert-before"):"st-group-drop";t.el.classList.toggle(cls,!remove);}
function stOrderPaint(d){
 stOrderMark(d.target,true);d.target=stOrderHit(d,d.x,d.y);stOrderMark(d.target,false);
}
function stOrderTick(){
 const d=stReorderDrag;if(!d||!d.started)return;
 if(!stOrderContext(d)){stOrderCancel();return;}
 const b=d.panel.getBoundingClientRect(),top=Math.max(0,b.top),bottom=Math.min(window.innerHeight,b.bottom);
 if(d.x>=b.left&&d.x<=b.right&&d.y>=top&&d.y<=bottom&&bottom>top){
  const step=d.y<top+24?-8:d.y>bottom-24?8:0;
  if(step){
   if(d.panel.scrollHeight>d.panel.clientHeight)d.panel.scrollTop+=step;
   else if(stPhone())window.scrollBy({top:step,left:0,behavior:"instant"});
   stOrderPaint(d);
  }
 }
 d.raf=requestAnimationFrame(stOrderTick);
}
function stOrderCancel(){
 const d=stReorderDrag;if(!d)return;stReorderDrag=null;
 cancelAnimationFrame(d.raf);
 window.removeEventListener("pointermove",stOrderMove);
 window.removeEventListener("pointerup",stOrderEnd);
 window.removeEventListener("pointercancel",stOrderEnd);
 window.removeEventListener("keydown",stOrderKeyDown,true);
 window.removeEventListener("blur",stOrderCancel);
 d.grip.removeEventListener("lostpointercapture",stOrderCancel);
 stOrderMark(d.target,true);
 d.entry.classList.remove("st-moving");
 try{if(d.grip.hasPointerCapture(d.pid))d.grip.releasePointerCapture(d.pid);}catch(_){}
}
function stOrderDown(e,d){
 if(stReorderDrag||drag||!stOrderContext(d)||(e.pointerType==="mouse"&&e.button!==0)||e.isPrimary===false)return;
 e.preventDefault();e.stopPropagation();
 stReorderDrag=Object.assign(d,{pid:e.pointerId,sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY,started:false,target:null,raf:0});
 try{d.grip.setPointerCapture(d.pid);}catch(_){}
 window.addEventListener("pointermove",stOrderMove,{passive:false});
 window.addEventListener("pointerup",stOrderEnd);
 window.addEventListener("pointercancel",stOrderEnd);
 window.addEventListener("keydown",stOrderKeyDown,true);
 window.addEventListener("blur",stOrderCancel);
 d.grip.addEventListener("lostpointercapture",stOrderCancel);
}
function stOrderMove(e){
 const d=stReorderDrag;if(!d||e.pointerId!==d.pid)return;
 if(!stOrderContext(d)){stOrderCancel();return;}
 d.x=e.clientX;d.y=e.clientY;
 if(!d.started){if(Math.hypot(d.x-d.sx,d.y-d.sy)<5)return;d.started=true;d.entry.classList.add("st-moving");d.raf=requestAnimationFrame(stOrderTick);}
 e.preventDefault();stOrderPaint(d);
}
function stOrderEnd(e){
 const d=stReorderDrag;if(!d||e.pointerId!==d.pid)return;
 const t=e.type==="pointerup"&&d.started&&stOrderContext(d)?stOrderHit(d,e.clientX,e.clientY):null;
 stOrderCancel();if(t)stOrderSave(d,t);
}
function stOrderKeyDown(e){if(e.key==="Escape"&&stReorderDrag){e.preventDefault();e.stopPropagation();stOrderCancel();}}
function stOrderEntry(b,y,x,ul,cid,sections){
 const entry=document.createElement("div");entry.className="stentry";entry.dataset.sid=y.id;entry.dataset.group=x.g;
 const h=document.createElement("button");h.type="button";h.className="stgrip";h.dataset.sid=y.id;h.textContent="⠿";
 h.title=stOrderCrossAllowed()?"ドラッグで始動技を並べ替え・別の分類へ移動（分類内は上下キー、分類間はAlt+上下キー）":"ドラッグで始動技の表示順を変更（同じ分類内）／上下キーでも移動できます";
 h.setAttribute("aria-label",y.n+"の表示順を変更");h.setAttribute("aria-keyshortcuts",stOrderCrossAllowed()?"ArrowUp ArrowDown Alt+ArrowUp Alt+ArrowDown":"ArrowUp ArrowDown");
 const context=()=>({cid,collection:coll,role:ROLE,epoch:comboEpoch,group:x.g,ids:x.items.map(z=>z.id),from:y.id,starter:y.k,comboIds:y.l.map(c=>c.id),sections,entry,grip:h,panel:ul});
 h.onpointerdown=e=>stOrderDown(e,context());
 h.onclick=e=>{e.preventDefault();e.stopPropagation();};
 h.onkeydown=e=>{
  if(e.key!=="ArrowUp"&&e.key!=="ArrowDown")return;
  e.preventDefault();e.stopPropagation();if(stReorderDrag||drag)return;
  const d=context(),dir=e.key==="ArrowUp"?-1:1,i=d.ids.indexOf(y.id),j=i+dir;
  if(e.altKey&&stOrderCrossAllowed()){const to=sections[sections.indexOf(x)+dir];if(to)stOrderSave(d,{group:to.g,id:null,after:true});return;}
  if(j>=0&&j<d.ids.length)stOrderSave(d,{group:x.g,id:d.ids[j],after:j>i});
 };
 entry.append(b,h);return entry;
}

function stPane(cid,all,rows,q){
 stOrderCancel();
 if(!stOn){view.st=ST_ALL;return rows;}
 const T=stBox.tags,cnt=new Map();all.forEach(c=>(c.t||[]).filter(t=>t!==REC).forEach(t=>cnt.set(t,(cnt.get(t)||0)+1)));T.replaceChildren();T.hidden=cnt.size<2;
 if(cnt.size>1){const l=document.createElement("span");l.className="lbl";l.textContent="状況";T.append(l);[["","すべて"]].concat([...cnt.keys()].map(t=>[t,t])).forEach(([v,t])=>{const b=document.createElement("button");b.type="button";b.className="fchip";b.setAttribute("aria-pressed",String(view.tag===v));b.textContent=v?t+"（"+cnt.get(v)+"）":t;b.onclick=()=>{view.tag=v;renderList();};T.append(b);});}
 const G=new Map(),nm=numbersOf(cid,all),gOf=c=>c.g||"その他";
 const empties= !q&& !view.mv&& !view.past&& !ro&& !view.tag&& !view.g&& !view.lv&& !view.mk&&view.sort==="reg";const recs=rows.filter(isRec);
 groupOrder(cid).forEach(g=>{if(rows.some(c=>gOf(c)===g)||(empties&&g!=="その他"))G.set(g,{g,l:[],m:new Map()});});
 rows.slice().sort((a,b)=>(nm.get(a.id)||0)-(nm.get(b.id)||0)).forEach(c=>{const g=gOf(c);if(!G.has(g))G.set(g,{g,l:[],m:new Map()});const x=G.get(g);x.l.push(c);new Set(stParts(c.n)).forEach(p=>{const k=stKey(p);if(!x.m.has(k))x.m.set(k,{id:stId(g,k),g,k,n:p,l:[]});x.m.get(k).l.push(c);});});
 const secs=[...G.values()],L=[];secs.forEach(x=>{x.items=[...x.m.values()];x.items.forEach(y=>{y.best=stBest(y.l,y.k);});if(view.sort==="dmg")x.items.sort((a,b)=>(b.best??-1)-(a.best??-1));else if(view.sort==="reg"&&!view.past&&!view.ver)x.items=stOrderApply(cid,x.g,x.items);L.push(...x.items);});
 const phone=stPhone(),S=stBox.side,H=stBox.head;
 const known=()=>view.st===ST_ALL||(view.st===ST_REC&&recs.length>0)||secs.some(x=>stG(x.g)===view.st)||L.some(x=>x.id===view.st);
 if(view.st&& !known())view.st="";
 if(!view.st&& !phone&&L.length)view.st=recs.length?ST_REC:L[0].id;
 if(view.mv)view.st=ST_ALL;
 stBox.wrap.dataset.st=!rows.length||view.st?"combo":"list";stBox.wrap.toggleAttribute("data-empty",!rows.length);
 S.replaceChildren();const hd=document.createElement("div");hd.className="stsum";hd.innerHTML="<b>始動技</b><span></span>";hd.lastChild.textContent=new Set(L.map(x=>x.k)).size+"種類・"+rows.length+"件";S.append(hd);
 const ul=document.createElement("div");ul.className="stlist";ul.setAttribute("role","group");ul.setAttribute("aria-label","分類と始動技");
 const row=(id,n,l,best)=>{const b=document.createElement("button");b.type="button";b.className="strow";b.dataset.k=id;b.setAttribute("aria-pressed",String(view.st===id));const a=document.createElement("span");a.className="stname";
  if(id===ST_ALL||id===ST_REC){const t=document.createElement("b");t.textContent=id===ST_REC?"★ おすすめコンボ":"すべて表示";a.append(t);}else{a.append(stIcons(n));const mv=document.createElement("span");mv.className="cmvname";mv.hidden=true;a.append(mv);const fill=()=>mvFill(mv,cid,n);if(MVN[cid])fill();else mvGet(cid,fill);}
  const c=document.createElement("span");c.className="stcnt";const x=document.createElement("span");x.textContent=l+"件";c.append(x);if(best!=null){const d=document.createElement("span");d.className="dmg";const s=document.createElement("small");s.textContent="最大";d.append(s,document.createTextNode(String(best)));c.append(d);}
  b.setAttribute("aria-label",(id===ST_ALL?"すべてのコンボ":id===ST_REC?"おすすめコンボ":n)+"、"+l+"件"+(best!=null?"、最大ダメージ"+best:""));b.append(a,c);b.onclick=()=>stSelect(id,true);return b;};
 const only=secs.length===1&&secs[0].g==="その他",reorder=stOrderAllowed(q),cross=reorder&&stOrderCrossAllowed()&&secs.length>1;
 if(rows.length){if(recs.length)ul.append(row(ST_REC,"",recs.length,null));ul.append(row(ST_ALL,"",rows.length,null));secs.forEach(x=>{const open= !!q||only|| !stClosed.has(x.g);
  if(!only){const h=document.createElement("div");h.className="ghr stgh";h.dataset.g=x.g;h.toggleAttribute("data-on",view.st===stG(x.g));if(!ro&&!x.l.length)h.dataset.k=stG(x.g);
   const t=document.createElement("button");t.type="button";t.className="gh stcar";t.setAttribute("aria-expanded",String(open));t.setAttribute("aria-label","分類「"+x.g+"」の始動技を"+(open?"閉じる":"開く"));t.innerHTML='<span class="car">▾</span>';t.onclick=()=>{if(stClosed.has(x.g))stClosed.delete(x.g);else stClosed.add(x.g);renderList();};
   const b=document.createElement("button");b.type="button";b.className="gh stgn";b.setAttribute("aria-pressed",String(view.st===stG(x.g)));b.title=!ro&&!x.l.length?"0件の分類：コピーしたコンボをここへドラッグして移動できます":"この分類のコンボをすべて表示";b.innerHTML='<span class="gt"></span><span class="gc"></span>';b.firstChild.textContent=x.g;b.lastChild.textContent=x.l.length+"件";b.onclick=()=>stSelect(stG(x.g),true);h.append(t,b);ul.append(h);}
  if(open)x.items.forEach(y=>{const b=row(y.id,y.n,y.l.length,y.best);ul.append(reorder&&(cross||x.items.length>1)?stOrderEntry(b,y,x,ul,cid,secs):b);});});}
 if(reorder&&(cross||secs.some(x=>x.items.length>1))){const n=document.createElement("div");n.className="storder-note";n.textContent=cross?"⠿ をドラッグ：並べ替え・分類間移動（このブラウザに保存）":"⠿ をドラッグして並べ替え（このブラウザに保存）";S.append(n);}S.append(ul);ul.scrollTop=stScroll;ul.addEventListener("scroll",()=>{stScroll=ul.scrollTop;},{passive:true});
 const cur=L.find(x=>x.id===view.st),sec=view.st===ST_REC?{rec:1,l:recs}:secs.find(x=>stG(x.g)===view.st);H.replaceChildren();H.hidden=!rows.length||!(cur||sec||(phone&&view.st===ST_ALL&& !view.mv));
 if(!H.hidden){const btn=(t,f,dis)=>{const b=document.createElement("button");b.type="button";b.className="fchip";b.textContent=t;b.disabled=!!dis;b.onclick=f;return b;};
  const nav=document.createElement("div");nav.className="stnav";nav.append(Object.assign(btn("← 始動技の一覧",()=>stSelect("",true)),{className:"fchip stback"}));
  if(cur){const i=L.indexOf(cur);nav.append(btn("前の始動技",()=>stSelect(L[i-1].id,true),i<1),btn("次の始動技",()=>stSelect(L[i+1].id,true),i>L.length-2));}
  const t=document.createElement("div");t.className="sttitle";if(cur){t.append(stIcons(cur.n));const mv=document.createElement("span");mv.className="cmvname";mv.hidden=true;t.append(mv);const fill=()=>mvFill(mv,cid,cur.n);if(MVN[cid])fill();else mvGet(cid,fill);}else{const b=document.createElement("b");b.textContent=sec?(sec.rec?"★ おすすめコンボ":"分類："+sec.g):"すべてのコンボ";t.append(b);}
  const n=document.createElement("span");n.className="stinfo";n.textContent=(cur||sec||{l:rows}).l.length+"件"+(cur&&cur.best!=null?"・最大ダメージ "+cur.best:"");t.append(n);H.append(t,nav);}
 if(cur||(sec&&sec.rec))(cur||sec).l.forEach(c=>compactExpanded.add(key(cid,String(c.id),"compact-card")));
 const pick=cur||sec;if(!pick)return rows;const ids=new Set(pick.l.map(c=>c.id));return all.filter(c=>ids.has(c.id));}
if(stOn)matchMedia("(max-width:819px)").addEventListener("change",()=>{if(shown)renderList();else dirty=true;});
/* 追加・編集したコンボが、選んでいる始動技の外に行って見えなくならないようにする */
function stFollow(f){if(!lvPass(f))view.lv="";if(view.mk)view.mk="";if(!stOn)return;const g=f.g||"その他";if(view.tag&& !(f.t||[]).includes(view.tag))view.tag="";if(!view.st||view.st===ST_ALL||view.st===stG(g)||(view.st===ST_REC&&isRec(f)))return;const p=stParts(f.n).map(x=>stId(g,stKey(x)));if(!p.includes(view.st))view.st=p[0];stClosed.delete(g);}
function clearMv(){if(!view.mv)return;view.mv=null;view.st="";renderAll();}
function memoFit(ta){ta.style.height="auto";ta.style.height=Math.min(ta.scrollHeight+2,200)+"px";}
const VIDS=(typeof COMBO_VIDEOS!=="undefined"&&Array.isArray(COMBO_VIDEOS))?COMBO_VIDEOS:[];VIDS.forEach(v=>{v._c=normC(v.c);v._n=normC(v.n);v._names=[v._n].concat((v.names||[]).map(normC));});function videoOf(cid,c){const kc=normC(c.c),kn=normC(c.n);const hasD=c.d!==undefined&&c.d!==null&&String(c.d)!=="";for(const v of VIDS){if(v.cid!==cid)continue;if(v.k!=null&&String(v.k)===c.id)return v;if(!kc||(hasD&&v.d!=null&&String(c.d)!==String(v.d)))continue;if(kc===v._c)return v;if(v._c.startsWith(v._n)&&kc===v._c.slice(v._n.length)&&v._names.includes(kn))return v;}
return null;}
const hasVid=(cid,c)=> !!(ytParse(ytOf(cid,c))||videoOf(cid,c));const vidUrls=new Map();function vidSrc(v){if(vidUrls.has(v))return vidUrls.get(v);let url="data:"+v.mime+";base64,"+v.b64;try{const bin=atob(v.b64),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);url=URL.createObjectURL(new Blob([u8],{type:v.mime}));}catch(_){}
vidUrls.set(v,url);return url;}
const PLAY_SVG='<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';function videoRow(c,v){const row=document.createElement("div");row.className="cvid";const b=document.createElement("button");b.type="button";b.className="btn vid";b.setAttribute("aria-expanded","false");b.setAttribute("aria-label",(c.n||"コンボ")+" の動画を再生");const lab=document.createElement("span");lab.textContent="動画を再生";b.innerHTML=PLAY_SVG;b.appendChild(lab);let box=null;b.onclick=()=>{if(box){const vd=box.querySelector("video");if(vd){vd.pause();vd.removeAttribute("src");vd.load();}
box.remove();box=null;b.setAttribute("aria-expanded","false");lab.textContent="動画を再生";return;}
box=document.createElement("div");box.className="vbox";const vd=document.createElement("video");vd.controls=true;vd.playsInline=true;vd.preload="auto";vd.setAttribute("playsinline","");vd.setAttribute("aria-label",(c.n||"コンボ")+" の動画");vd.src=vidSrc(v);vd.addEventListener("error",()=>{if(!box||!box.isConnected||vd.parentElement!==box||box.querySelector(".vnote"))return;const n=document.createElement("p");n.className="vnote";n.setAttribute("role","status");n.textContent="動画を再生できませんでした。動画を閉じて再度お試しください。";box.appendChild(n);});box.appendChild(vd);row.appendChild(box);b.setAttribute("aria-expanded","true");lab.textContent="動画を閉じる";const p=vd.play();if(p&&p.catch)p.catch(()=>{});};row.appendChild(b);return row;}
const YT_ORIGIN="https://www.youtube-nocookie.com";const YT_LIVE=new Set();const YT_MINI=new Set();const ZOOM_SVG='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';function ytSrc(p,start){const q=["autoplay=1","rel=0","playsinline=1","fs=0","enablejsapi=1"];if(/^https?:$/.test(location.protocol))q.push("origin="+encodeURIComponent(location.origin));if(start>0)q.push("start="+Math.floor(start));return YT_ORIGIN+"/embed/"+p.id+"?"+q.join("&");}
function ytMake(p,label,start){YT_LIVE.forEach(x=>{if(!x.frame.isConnected)x.stop();});const f=document.createElement("iframe");f.className="ytf";f.title=label;f.setAttribute("frameborder","0");f.setAttribute("allow","autoplay; encrypted-media; picture-in-picture");f.setAttribute("referrerpolicy","strict-origin-when-cross-origin");const st={frame:f,t:0,state: -1,err:0,got:false,onerr:null};let n=0,iv=0;const hello=()=>{try{f.contentWindow.postMessage(JSON.stringify({event:"listening",id:1,channel:"widget"}),YT_ORIGIN);}catch(_){}};f.addEventListener("load",()=>{hello();clearInterval(iv);iv=setInterval(()=>{if(st.got|| !f.isConnected|| ++n>20)clearInterval(iv);else hello();},500);});st.stop=()=>{clearInterval(iv);YT_LIVE.delete(st);};YT_LIVE.add(st);f.src=ytSrc(p,start);return st;}
window.addEventListener("message",ev=>{if(ev.origin!==YT_ORIGIN||typeof ev.data!=="string")return;let d;try{d=JSON.parse(ev.data);}catch(_){return;}
if(!d||typeof d!=="object")return;let st=null;YT_LIVE.forEach(x=>{if(x.frame.contentWindow===ev.source)st=x;});if(!st)return;if(!st.got){st.got=true;["onStateChange","onError"].forEach(e=>{try{st.frame.contentWindow.postMessage(JSON.stringify({event:"command",func:"addEventListener",args:[e],id:1,channel:"widget"}),YT_ORIGIN);}catch(_){}});}
const i=d.info;if(d.event==="infoDelivery"&&i&&typeof i==="object"){if(typeof i.currentTime==="number")st.t=i.currentTime;if(typeof i.playerState==="number")st.state=i.playerState;}
else if(d.event==="onStateChange"&&typeof i==="number")st.state=i;else if(d.event==="onError"){st.err=typeof i==="number"?i:1;if(st.onerr)st.onerr(st.err);}});function ytErrText(code){return"この動画は、ここでは再生できませんでした"+(code===100?"（動画が見つかりません・非公開です）":code===101||code===150?"（投稿した人が、ほかのサイトでの再生を許可していません）":"")+"。下の「YouTubeで開く」から見てください。";}
const YT_FILE_NOTE="このファイルをパソコンの中から直接開いていると、YouTube の動画が再生できないことがあります。サイト（https）で開くか、「YouTubeで開く」から見てください。";function ytLink(url){const a=document.createElement("a");a.className="ytopen";a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="YouTubeで開く";a.setAttribute("aria-label","YouTubeで動画を開く（新しいタブ）");return a;}
let ytLb=null;const ytIsSp=()=> !!document.getElementById("charBtn");function ytLbBuild(){const d=document.createElement("dialog");d.className="vlb";d.setAttribute("aria-label","動画の拡大");const rot=ytIsSp()?'<button type="button" class="vlb-rot" data-r aria-pressed="false" aria-label="動画を横向きにして見る"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="11" rx="2"/><path d="M12 3.5v2M8 4.5l1 1.5M16 4.5l-1 1.5"/></svg><span>横向き</span></button>':"";d.innerHTML='<div class="vlb-stage"><button type="button" class="vlb-x" data-x aria-label="閉じる">✕</button>'+rot+'<figure class="vlb-fig"><div class="vlb-frame"></div><figcaption class="vlb-cap"></figcaption><p class="vnote vlb-note" hidden></p></figure></div>';root.appendChild(d);const lb={dlg:d,frame:d.querySelector(".vlb-frame"),cap:d.querySelector(".vlb-cap"),note:d.querySelector(".vlb-note"),st:null,from:null};const setLand=on=>{d.classList.toggle("land",on);const b=d.querySelector(".vlb-rot");if(!b)return;b.setAttribute("aria-pressed",on?"true":"false");b.setAttribute("aria-label",on?"動画を縦向きに戻す":"動画を横向きにして見る");b.querySelector("span").textContent=on?"縦に戻す":"横向き";};d.addEventListener("click",e=>{if(e.target===d||e.target.closest("[data-x]")){closeDlg(d);return;}
if(e.target.closest("[data-r]"))setLand(!d.classList.contains("land"));});d.addEventListener("close",()=>{if(lb.st){lb.st.stop();lb.st=null;}
lb.frame.textContent="";lb.cap.textContent="";lb.note.hidden=true;setLand(false);if(lb.from&&lb.from.isConnected){try{lb.from.focus({preventScroll:true});}catch(_){}}
lb.from=null;});ytLb=lb;return lb;}
function ytLightbox(p,nm,start,c,from){const lb=ytLb||ytLbBuild();if(lb.dlg.open)closeDlg(lb.dlg);const no=numMap.get(c.id),url="https://youtu.be/"+p.id+(p.start?"?t="+p.start:"");lb.cap.textContent="";lb.note.hidden=true;lb.from=from||null;const t=document.createElement("span");t.className="vlb-ttl";t.textContent=(no?"No."+no+" ":"")+nm;lb.cap.append(t,ytLink(url));lb.st=ytMake(p,nm+" の動画（拡大）",start);lb.st.onerr=code=>{lb.note.textContent=ytErrText(code);lb.note.hidden=false;};lb.frame.appendChild(lb.st.frame);if(location.protocol==="file:"){lb.note.textContent=YT_FILE_NOTE;lb.note.hidden=false;}
openDlg(lb.dlg);setTimeout(()=>{const x=lb.dlg.querySelector(".vlb-x");if(x)x.focus({preventScroll:true});},30);}
function ytCloseAll(){[...YT_MINI].forEach(f=>f());if(ytLb&&ytLb.dlg.open)closeDlg(ytLb.dlg);}
function ytRow(c,p){const nm=c.n||"コンボ",url="https://youtu.be/"+p.id+(p.start?"?t="+p.start:"");const row=document.createElement("div");row.className="cvid yt";const b=document.createElement("button");b.type="button";b.className="btn vid";b.setAttribute("aria-expanded","false");b.setAttribute("aria-label",nm+" の動画を再生");const lab=document.createElement("span");lab.textContent="動画を再生";b.innerHTML=PLAY_SVG;b.appendChild(lab);let box=null,st=null;const close=()=>{if(!box)return;if(st)st.stop();box.remove();box=null;st=null;YT_MINI.delete(close);b.setAttribute("aria-expanded","false");lab.textContent="動画を再生";};const open=()=>{[...YT_MINI].forEach(f=>f());box=document.createElement("div");box.className="vbox yt";box.setAttribute("role","group");box.setAttribute("aria-label",nm+" の動画");const bar=document.createElement("div");bar.className="ytbar";const zb=document.createElement("button");zb.type="button";zb.className="ytbtn ytzoom";zb.innerHTML=ZOOM_SVG+"<span>拡大</span>";zb.setAttribute("aria-label",nm+" の動画を拡大");const xb=document.createElement("button");xb.type="button";xb.className="ytbtn ytclose";xb.textContent="閉じる";xb.setAttribute("aria-label",nm+" の動画を閉じる");bar.append(zb,ytLink(url),xb);const fr=document.createElement("div");fr.className="ytfr";st=ytMake(p,nm+" の動画",p.start);fr.appendChild(st.frame);const note=document.createElement("p");note.className="vnote";note.hidden=true;st.onerr=code=>{note.textContent=ytErrText(code);note.hidden=false;};if(location.protocol==="file:"){note.textContent=YT_FILE_NOTE;note.hidden=false;}
box.append(bar,fr,note);row.appendChild(box);YT_MINI.add(close);b.setAttribute("aria-expanded","true");lab.textContent="動画を閉じる";zb.onclick=()=>{const t=Math.floor(st&&st.t||0);close();ytLightbox(p,nm,t>0?t:p.start,c,b);};xb.onclick=()=>{close();try{b.focus({preventScroll:true});}catch(_){}};};b.onclick=()=>(box?close():open());row.appendChild(b);return row;}
/* Current_A02: reverse link to a uniquely matching, already displayed starter. */
function a02Visible(el){return !!(el&&el.isConnected&&el.getClientRects().length&&!el.closest('[hidden],.nomatch'));}
function a02Targets(cid,id,match){
 const host=document.getElementById("viewSheet");if(!host)return [];
 const hit=cmd=>match(cmd).some(x=>String(x.id)===id);
 if(host.classList.contains("ui01-ready")){
  if(typeof window.PT_A02_STARTER_ROWS!=="function")return [];
  return window.PT_A02_STARTER_ROWS(cid,hit).filter(a02Visible);
 }
 return Array.from(host.querySelectorAll('tbody tr[data-cmd]')).filter(row=>{
  const icon=row.querySelector('.pt-ic[data-c]');return a02Visible(row)&&icon&&icon.dataset.c===cid&&hit(row.dataset.cmd||'');
 });
}
let a02Request=0;
function a02Reverse(cid,id,key){
 if(typeof window.setPage!=="function"||typeof window.pageNow!=="function"||window.pageNow()!=="combo"||current!==cid)return;
 if(!activeOf(cid).some(x=>String(x.id)===id&&starterKey(x.n)===key))return;
 const request=++a02Request;
 window.setPage("sheet");let tries=0;
 const tick=()=>{
  if(request!==a02Request||current!==cid||window.pageNow()!=="sheet")return;
  if(!activeOf(cid).some(x=>String(x.id)===id&&starterKey(x.n)===key))return;
  const rows=a02Targets(cid,id,window.CB.linker(cid,true));
  if(rows.length===1){const row=rows[0];row.scrollIntoView({block:"center"});const trigger=row.querySelector('button.head, td.name .nm .nt[tabindex="0"]')||row.querySelector('td.name .nm .nt');if(trigger&&a02Visible(trigger)){if(!trigger.hasAttribute("tabindex")&&trigger.tagName!=="BUTTON")trigger.tabIndex=-1;try{trigger.focus({preventScroll:true});}catch(e){}}return;}
  if(++tries<30){setTimeout(tick,100);return;}
  window.alert(rows.length>1?"同じ始動条件の技が複数表示されています。技表から選んでください。":"表示中の技表で始動技を特定できません。キャラ・検索・絞り込みをご確認ください。");
 };setTimeout(tick,100);
}
function compactKey(card){return key(current,String(card.dataset.id),"compact-card");}
function setCompactCard(card,open,sync=true){
 if(!open){const playing=card.querySelector('.cvid .btn.vid[aria-expanded="true"]');if(playing)playing.click();}
 const k=compactKey(card);if(open)compactExpanded.add(k);else compactExpanded.delete(k);
 card.toggleAttribute("data-compact-closed",!open);
 const b=card.querySelector(".compact-toggle");if(b){b.setAttribute("aria-expanded",String(open));b.textContent=open?"閉じる":"開く";b.setAttribute("aria-label",(card.querySelector(".cn")?.textContent||"コンボ")+(open?"の詳細を閉じる":"の詳細を開く"));}
 if(open){const ta=card.querySelector("textarea.memo");if(ta?.value)memoFit(ta);}
 if(sync&&card.isConnected)syncComboToggles();
}
/* カードのどこを押しても開く。長押し・スクロール中・指が動いた時・スクロールを止めるための一押し・部品（ボタンや入力欄など）の上では開かない */
(()=>{const L=$("list"),HOLD=350,MOVE=10,REST=180;let d=null,sc=0;const drop=()=>{d=null;};
document.addEventListener("scroll",()=>{sc=performance.now();d=null;},{capture:true,passive:true});
L.addEventListener("pointerdown",e=>{const t=performance.now();d=(!e.isPrimary||d||e.button!==0||(e.pointerType!=="mouse"&&t-sc<REST))?null:{id:e.pointerId,x:e.clientX,y:e.clientY,t,touch:e.pointerType!=="mouse",up:0};},{passive:true});
L.addEventListener("pointermove",e=>{if(d&&!d.up&&(e.pointerId!==d.id||Math.hypot(e.clientX-d.x,e.clientY-d.y)>MOVE))d=null;},{passive:true});
L.addEventListener("pointerup",e=>{if(!d||e.pointerId!==d.id)return;const t=performance.now();if(t-d.t>HOLD)d=null;else d.up=t;},{passive:true});
for(const n of["pointercancel","contextmenu","dragstart"])L.addEventListener(n,drop,{passive:true});
L.addEventListener("click",e=>{const p=d;d=null;if(!p||!p.up||performance.now()-p.up>500||e.defaultPrevented||selMode)return;const c=e.target.closest?e.target.closest(".combo[data-compact-closed]"):null;if(!c||e.target.closest("button,a,input,textarea,select,label,summary,video,iframe,[role=button],[contenteditable]"))return;if(!p.touch&&String(window.getSelection?getSelection():""))return;setCompactCard(c,true);});})();
/* ---- 2026-12-31 追加：おすすめ・難易度の絞り込み・練習リスト・件数・1件ずつのリンクと画像 ---- */
const isRec=c=>(c.t||[]).includes(REC),MK_KEY="tekken-combo-mark-v1",MK_NAME={r:"おすすめ",a:"練習リスト",1:"練習中",2:"習得済み"};
/* 練習状況は、この端末だけに残す。{"キャラ:コンボ番号":1（練習中）か2（習得済み）} */
let marks=mkClean(readJSON(MK_KEY,{}));
function mkClean(o){const r={};if(o&&typeof o==="object")Object.keys(o).slice(0,5000).forEach(k=>{const p=k.split(":");if(p.length===2&&hasChar(p[0])&&/^[a-z0-9]{1,41}$/.test(p[1])&&(o[k]===1||o[k]===2))r[k]=o[k];});return r;}
function mkImport(o){const m=mkClean(o),n=Object.keys(m).length;if(n){Object.assign(marks,m);mkSave();}return n;}
function mkSave(){try{localStorage.setItem(MK_KEY,JSON.stringify(marks));}catch(_){warnNoStore();}}
const mkOf=(cid,c)=>marks[cid+":"+c.id]||0;
function lvPass(c){const v=view.lv;return !v||(v==="0"? !(c.lv>=1):/^e[2-5]$/.test(v)?Number(c.lv)===Number(v.slice(1)):c.lv>=1&&c.lv<= +v);}
function mkPass(cid,c){return !view.mk||(view.mk==="r"?isRec(c):view.mk==="a"?mkOf(cid,c)>0:mkOf(cid,c)=== +view.mk);}
function mkSync(cid,all){$("lvSel").value=view.lv;const n={r:0,a:0,1:0,2:0};all.forEach(c=>{if(isRec(c))n.r++;const m=mkOf(cid,c);if(m){n.a++;n[m]++;}});for(const o of $("mkSel").options)if(o.value)o.textContent=MK_NAME[o.value]+"（"+n[o.value]+"）";$("mkSel").value=view.mk;}
$("lvSel").onchange=e=>{view.lv=e.target.value;renderList();};$("mkSel").onchange=e=>{view.mk=e.target.value;renderList();};
$("lvHelp").onclick=()=>openDlg($("lvDlg"));$("lvClose").onclick=()=>closeDlg($("lvDlg"));$("shClose").onclick=()=>closeDlg($("shDlg"));
for(const n of["lvDlg","shDlg"])$(n).addEventListener("click",e=>{if(e.target===$(n))closeDlg($(n));});
/* 押すたびに「印なし → 練習中 → 習得済み → 印なし」 */
function mkBtn(cid,c){const b=document.createElement("button");b.type="button";b.className="mkbtn";b.setAttribute("aria-describedby","cb-mkHelp");const draw=()=>{const m=mkOf(cid,c);b.dataset.m=m;b.textContent=m===1?"★ 練習中":m===2?"✓ 習得済み":"☆ 練習に追加";b.setAttribute("aria-label",(c.n||"コンボ")+"："+(m===1?"練習中。押すと「習得済み」に変更":m===2?"習得済み。押すと練習状況を解除する":"練習リストに追加する"));};
 b.onclick=e=>{e.stopPropagation();const focused=root.activeElement===b,oldRows=[...$("list").querySelectorAll(".combo:not(.ghost)")],ix=Math.max(0,oldRows.indexOf(b.closest(".combo")));const k=cid+":"+c.id,m=(mkOf(cid,c)+1)%3;if(m)marks[k]=m;else delete marks[k];mkSave();draw();if(view.mk&&view.mk!=="r"){renderList();if(focused){const rows=[...$("list").querySelectorAll(".combo:not(.ghost)")];const same=rows.find(el=>el.dataset.id===String(c.id));const candidates=[same?.querySelector(".mkbtn"),rows[Math.min(ix,rows.length-1)]?.querySelector(".mkbtn")];const next=candidates.find(el=>el&&el.getClientRects().length)||$("mkSel");next.focus({preventScroll:true});}}else mkSync(cid,scopeOf(cid));};draw();return b;}
/* 管理人（またはユーザーコンボ集の持ち主）が「おすすめ」を付け外しする。編集画面の印と同じ中身 */
function recBtn(cid,c){const on=isRec(c),b=document.createElement("button");b.type="button";b.className="btn recbtn";b.textContent=on?"おすすめを外す":"おすすめにする";b.setAttribute("aria-label",(c.n||"コンボ")+" を"+b.textContent);
 b.onclick=()=>{if(ro||cid!==current)return;const t=(c.t||[]).filter(x=>x!==REC);if(!on)t.push(REC);const f=normFields(Object.assign({},c,{t}));if(!t.length)delete f.t;
  if(c.user){const a=userCombos[cid]||[],i=a.findIndex(x=>x.id===c.id);if(i<0)return;a[i]=Object.assign({id:c.id},storeFields(cid,f));saveUser();}
  else{const same=x=>{const o=normFields(x);if(o.t)o.t=o.t.slice().sort();return JSON.stringify(o);},o=origG(cid,c.id);if(o&&same(o)===same(f)){if(edits[cid]){delete edits[cid][c.id];if(!Object.keys(edits[cid]).length)delete edits[cid];}}else(edits[cid]=edits[cid]||{})[c.id]=storeFields(cid,f);saveEdits();}
  renderAll();showToast(on?"おすすめを外しました":"「おすすめコンボ」に入れました");};return b;}
/* キャラの一覧に件数を出す。1件もないキャラは薄くする（コンボ集のページだけ） */
const cbStyle=document.createElement("style");cbStyle.textContent='.cbn{display:none}html[data-page="combo"] .cbn{display:block;position:absolute;top:3px;left:3px;z-index:3;min-width:18px;padding:0 5px;border:1px solid rgba(255,255,255,.35);border-radius:99px;background:rgba(0,0,0,.82);color:#fff;font:700 10px/16px sans-serif;text-align:center;pointer-events:none}html[data-page="combo"] :is(.panel,.chbtn)[data-cbn="0"] :is(img,.pimg){filter:grayscale(1);opacity:.55}html[data-page="combo"] :is(.panel,.chbtn)[data-cbn="0"] .cbn{color:#c9c9c9}html[data-page="combo"] .chbtn[data-cbn] :is(.bar,.p){display:none}';document.head.appendChild(cbStyle);
const cbBox=["chars","chdGrid","chargrid"],cbSeen=new Set();let cbT=0;
function cbCounts(){if(liveMissing())return;const by=new Map(CHARACTERS.map(c=>[c.name,c.id]));
 for(const i of cbBox){const g=document.getElementById(i);if(!g)continue;if(!cbSeen.has(g)){cbSeen.add(g);new MutationObserver(()=>{clearTimeout(cbT);cbT=setTimeout(cbCounts,30);}).observe(g,{childList:true});}
  for(const b of g.children){if(b.tagName!=="BUTTON")continue;const l=b.querySelector(".pname,.n,.chd-n"),id=by.get((l?l.textContent:b.title||"").trim())||by.get((b.title||"").replace(/（ブックマーク.*$/,""));if(!id)continue;const n=activeOf(id).length;let t=b.querySelector(".cbn");if(!t){t=document.createElement("span");t.className="cbn";if(getComputedStyle(b).position==="static")b.style.position="relative";b.appendChild(t);}
   const w=n?n+"件":"なし";if(t.textContent!==w)t.textContent=w;if(coll==="user"&& !n){t.hidden=true;delete b.dataset.cbn;}else{t.hidden=false;b.dataset.cbn=n;}}}}
/* 1件ずつのリンク：https://www.project-t-god.com/#combo/キャラ/番号 （スマホ・PCの振り分けは入口のページが行う） */
const LINK_BASE="https://www.project-t-god.com/#combo/";
function shareEl(cid,c){const d=document.createElement("div");d.className="share";const mk=(t,f)=>{const b=document.createElement("button");b.type="button";b.className="btn";b.textContent=t;b.onclick=f;d.appendChild(b);return b;};
 if(!c.user)mk("リンクをコピー",()=>shareLink(cid,c));mk("コンボ画像を作成",()=>shareImg(cid,c));return d;}
function shOpen(title,msg){$("shTitle").textContent=title;$("shMsg").textContent=msg;for(const n of["shUrl","shImg","shSave","shSend"])$(n).hidden=true;if(!$("shDlg").open)openDlg($("shDlg"));}
async function shareLink(cid,c){const u=LINK_BASE+cid+"/"+c.id;let ok=false;try{await navigator.clipboard.writeText(u);ok=true;}catch(_){}
 if(ok){showToast("このコンボのリンクをコピーしました");return;}shOpen("コンボのリンク","下のリンクを選んで、コピーしてください。");const i=$("shUrl");i.hidden=false;i.value=u;i.focus();i.select();}
const shLoad=u=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u;});
let shBlobUrl="",shSeq=0;$("shDlg").addEventListener("close",()=>{++shSeq;$("shImg").removeAttribute("src");if(shBlobUrl){URL.revokeObjectURL(shBlobUrl);shBlobUrl="";}});
async function shareImg(cid,c){const my=++shSeq;shOpen("コンボの画像","画像を作っています…");let cv=null;try{cv=await comboCanvas(cid,c);}catch(e){console.error(e);}
 const bl=cv&&await new Promise(r=>cv.toBlob(r,"image/png"));if(my!==shSeq)return;if(!bl){$("shMsg").textContent="画像を作れませんでした。もう一度お試しください。";return;}
 if(shBlobUrl)URL.revokeObjectURL(shBlobUrl);shBlobUrl=URL.createObjectURL(bl);const im=$("shImg");im.src=shBlobUrl;im.alt=charOf(cid).name+" "+holdDisplay(c.n||"")+" のコンボ画像";im.hidden=false;$("shMsg").textContent="「画像を保存」を押すか、画像を長押し（PCは右クリック）して保存できます。";
 const name="PROJECT_T_"+cid+"_"+c.id+".png",sv=$("shSave");sv.hidden=false;sv.onclick=()=>{const a=document.createElement("a");a.href=shBlobUrl;a.download=name;root.appendChild(a);a.click();a.remove();};
 const fl=typeof File==="function"?new File([bl],name,{type:"image/png"}):null,sd=$("shSend");let can=false;try{can=!!(fl&&navigator.canShare&&navigator.canShare({files:[fl]}));}catch(_){}sd.hidden= !can;sd.onclick=()=>{navigator.share({files:[fl]}).catch(()=>{});};}
/* 画面と同じ部品（コマンドの絵・色付きの札）を読み取って、1枚の画像に描く */
async function comboCanvas(cid,c){const W=1200,P=48,F='"Hiragino Sans","Yu Gothic UI",Meiryo,"Noto Sans JP",sans-serif',tmp=document.createElement("div");tmp.style.cssText="position:absolute;left:-9999px;top:0;width:900px;visibility:hidden";const keep=iconMode;let a=null;const rc=document.createElement("div");
 try{iconMode=true;a=nameIcons(c.n||"");renderRecipe(rc,c.c||"（コマンド未入力）");}finally{iconMode=keep;}
 if(!a){a=document.createElement("span");a.textContent=holdDisplay(c.n||"");}rc.className="recipe";tmp.append(a,rc);$("list").after(tmp);const imgs=new Map();
 const walk=el=>{const out=[];const go=(n,color)=>{if(n.nodeType===3){if(n.textContent.trim())out.push({t:n.textContent.trim(),color});return;}if(n.nodeType!==1)return;const s=getComputedStyle(n);if(n.classList.contains("ci")){const m=/url\(["']?(.*?)["']?\)/.exec(s.backgroundImage);if(m){imgs.set(m[1],null);out.push({i:m[1]});}else out.push({t:n.getAttribute("aria-label")||"",color});return;}if(parseFloat(s.borderTopWidth)>0&& !n.querySelector(".ci")&&n!==el){out.push({p:n.textContent.trim(),color:s.color,line:s.borderTopColor,bg:s.backgroundColor});return;}n.childNodes.forEach(x=>go(x,n===el?"#ffffff":s.color));};go(el,"#ffffff");return out;};
 const A=walk(a),B=walk(rc);tmp.remove();const ch=charOf(cid);const face=ch.img?await shLoad(ch.img):null;await Promise.all([...imgs.keys()].map(async u=>imgs.set(u,await shLoad(u))));
 const cv=document.createElement("canvas"),g=cv.getContext("2d");cv.width=W;cv.height=10;
 const flow=(L,x0,y0,max,z,draw)=>{let x=x0,y=y0;const lh=z*1.75,put=(w,f)=>{if(x>x0&&x+w>x0+max){x=x0;y+=lh;}if(draw)f(x,y);x+=w;};g.textBaseline="middle";for(const o of L){if(o.i){const w=z*1.45,im=imgs.get(o.i);put(w+4,(x,y)=>{if(im){const k=Math.min(w/im.width,w/im.height);g.drawImage(im,x+(w-im.width*k)/2,y-im.height*k/2,im.width*k,im.height*k);}});}
  else if(o.p){g.font="800 "+z*.8+"px "+F;const w=g.measureText(o.p).width+z*.9;put(w+8,(x,y)=>{g.beginPath();g.roundRect(x+2,y-z*.68,w,z*1.36,z*.68);g.fillStyle=o.bg;g.fill();g.strokeStyle=o.line;g.lineWidth=2;g.stroke();g.fillStyle=o.color;g.font="800 "+z*.8+"px "+F;g.fillText(o.p,x+2+z*.45,y+1);});}
  else{g.font="800 "+z+"px "+F;for(const part of o.t.match(/[A-Za-z0-9+().,]+|[^A-Za-z0-9+().,]/g)||[]){g.font="800 "+z+"px "+F;put(g.measureText(part).width+1,(x,y)=>{g.font="800 "+z+"px "+F;g.fillStyle=o.color;g.fillText(part,x,y+1);});}g.font="800 "+z+"px "+F;x+=z*.18;}}return y+lh-y0;};
 const hx=P+170,hA=flow(A,hx,0,W-hx-P-230,40,false),y1=P+58+hA+26,top=Math.max(P+170,y1),hB=flow(B,P+28,0,W-2*P-56,40,false),tags=(c.t||[]).join("・"),H=Math.round(top+hB+48+96);
 cv.height=H;g.fillStyle="#121418";g.fillRect(0,0,W,H);const gr=g.createLinearGradient(0,0,W,H);gr.addColorStop(0,"rgba(255,255,255,.08)");gr.addColorStop(.5,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(0,0,W,H);g.strokeStyle="#c9ccd1";g.lineWidth=3;g.strokeRect(12,12,W-24,H-24);
 if(face){g.save();g.beginPath();g.roundRect(P,P,140,140,24);g.clip();const k=Math.max(140/face.width,140/face.height);g.drawImage(face,P+(140-face.width*k)/2,P,face.width*k,face.height*k);g.restore();g.beginPath();g.roundRect(P,P,140,140,24);g.strokeStyle="#8f949c";g.lineWidth=2;g.stroke();}
 g.textBaseline="middle";g.fillStyle="#ffffff";g.font="800 34px "+F;g.fillText(ch.name,hx,P+18);const nw=g.measureText(ch.name).width;g.fillStyle="#b9bec6";g.font="600 24px "+F;g.fillText([c.lv>=1?"★".repeat(c.lv)+"☆".repeat(5-c.lv):"",tags].filter(Boolean).join("　"),hx+nw+24,P+20);
 flow(A,hx,P+58+36,W-hx-P-230,40,true);if(c.d!=null&&String(c.d)!==""){g.textAlign="right";g.fillStyle="#b9bec6";g.font="700 24px "+F;g.fillText("ダメージ",W-P,P+18);g.fillStyle="#ffffff";const d=String(c.d);g.font="800 "+(d.length>7?38:64)+"px "+F;g.fillText(d,W-P,P+72);g.textAlign="left";}
 g.beginPath();g.roundRect(P,top,W-2*P,hB+24,24);g.fillStyle="rgba(0,0,0,.45)";g.fill();g.strokeStyle="#5b6068";g.lineWidth=2;g.stroke();flow(B,P+28,top+46,W-2*P-56,40,true);
 g.fillStyle="#b9bec6";g.font="700 24px "+F;g.fillText("PROJECT T　www.project-t-god.com",P,H-48);g.textAlign="right";const v=isArch(c)?verLabel(c.av)+"まで可能":"登録データ（最新版での個別再検証なし）";g.fillText(v,W-P,H-48);g.textAlign="left";return cv;}
/* リンクから開いた時：キャラを切り替え、そのコンボを開いて見せる */
/* Shared links stay in the address bar, and only the latest visible request can act. */
let linkEpoch=0,linkRunning="",linkDone="",linkNotice="";
const comboLink=()=>/^#combo\/([a-z0-9-]{2,30})\/(\d{1,6})$/.exec(location.hash);
function linkReset(){++linkEpoch;linkRunning="";linkDone="";linkNotice="";}
function linkOnChar(){const m=comboLink();if(shown&&m&&m[1]!==current){linkReset();try{history.pushState(history.state,"","#combo");}catch(_){}}}
async function linkOpen(){const m=comboLink(),hash=location.hash;if(!shown||!m||linkRunning===hash||linkDone===hash)return;
 const token=++linkEpoch;linkRunning=hash;const cid=m[1],id=m[2],wait=ms=>new Promise(r=>setTimeout(r,ms));
 const valid=()=>shown&&token===linkEpoch&&location.hash===hash;
 const notice=msg=>{if(valid()&&linkNotice!==hash+msg){linkNotice=hash+msg;showToast(msg);}};
 try{if(!hasChar(cid)){notice("共有リンクのキャラクターが見つかりません。");return;}
  if(coll==="user")switchColl("admin");
  if(!valid()||liveState==="wait")return;
  let c=combosOf(cid).find(x=>String(x.id)===id);
  if(!c){if(liveState==="fail")notice("通信エラーで共有コンボを確認できません。通信が回復してから再度お試しください。");else if(liveState==="ok")notice("現在の表示には対象のコンボがありません。リンク先と表示設定をご確認ください。");return;}
  if(current!==cid){if(typeof window.selectChar==="function")window.selectChar(cid);else if(typeof charBtns!=="undefined"&&charBtns[cid])charBtns[cid].click();for(let i=0;i<100&&valid()&&current!==cid;i++)await wait(100);}
  if(!valid()||current!==cid)return;
  c=combosOf(cid).find(x=>String(x.id)===id);if(!c){notice("対象のコンボを表示できませんでした。");return;}
  view.g="";view.mv=null;view.ver="";view.st=ST_ALL;view.tag="";view.lv="";view.mk="";view.past=isArch(c);clearSearch();renderAll();
  if(!valid()||!jumpTo(c.id)){notice("対象のコンボを表示できませんでした。");return;}
  linkDone=hash;linkNotice="";
 }finally{if(token===linkEpoch)linkRunning="";}
}
window.addEventListener("hashchange",()=>{linkReset();if(shown)linkOpen();});
function groupTargets(){return [...$("list").querySelectorAll(".gh")];}
function allCardsOpen(cards){return cards.length>0&&cards.every(card=>!card.hasAttribute("data-compact-closed"));}
function allGroupsOpen(groups){return groups.length>0&&groups.every(h=>h.getAttribute("aria-expanded")==="true");}
function paintBulkToggle(btn,label,allOpen,enabled){btn.textContent=label+(allOpen?"を閉じる":"を開く");btn.setAttribute("aria-expanded",String(allOpen));btn.disabled=!enabled;}
function syncComboToggles(){
 const cards=scopeCards(),groups=groupTargets(),groupEnabled=groups.length>0&&!normC($("q").value)&&!view.mv;
 paintBulkToggle($("cardToggle"),"コンボ",allCardsOpen(cards),cards.length>0);
 paintBulkToggle($("groupToggle"),"分類",allGroupsOpen(groups),groupEnabled);
}
$("cardToggle").addEventListener("click",()=>{const cards=scopeCards();if(!cards.length)return;const open=!allCardsOpen(cards);cards.forEach(card=>setCompactCard(card,open,false));syncComboToggles();});
$("groupToggle").addEventListener("click",()=>{const groups=groupTargets();if(!groups.length||normC($("q").value)||view.mv)return;const close=allGroupsOpen(groups);for(const h of groups){if(close)collapsed.add(h.dataset.g);else collapsed.delete(h.dataset.g);}renderList();});
/* 技名の自動表示：始動技（コンボ名）のテンキー入力を、技表のデータ（c/キャラ.json）のコマンドと照らし合わせる */
const MVN={},MVN_WAIT={};
/* Prediction-only key: direction hold is not the same as a button's (ホールド). */
function mvDirectionKey(t){return starterKey(normQ(t)
 .replace(/([1-46-9])[(（](?:\1)?(?:ホールド|長押し)[)）]/g,"$1^")
 .replace(/([1-46-9])(?:長押し|ホールド|＾)/g,"$1^"));}
/* Timing annotations are part of a move's identity for prediction, not ordinary notes.
   Keep the exact input route and other state/target annotations before trying a local alias. */
function mvTimingKey(t){
 let s=normQ(t);
 if(!/同時(?:押し|入力)|ジャスト|タイミングよく/.test(s))return"";
 s=s.replace(/（/g,"(").replace(/）/g,")").replace(/＋/g,"+").replace(/：/g,":").replace(/，/g,"、")
 .replace(/\(([1-46-9])(?:と|\+)(lp|rp|lk|rk|wp|wk)同時(?:押し|入力)\)/g,"($1と$2同時押し)")
 .replace(/\(ジャスト入力\)/g,"(ジャスト)")
 .replace(/([a-z0-9】])ジャスト(?:入力)?(?=$|\()/g,"$1(ジャスト)");
 return s;
}
function mvTimingNameOf(idx,n,k){
 const direct=idx.tm.get(k);if(direct)return[direct,false];
 // A CH/NH suffix is a note, not a change of route or target state.
 const bare=k.replace(/(?:\((?:ch|nh)\)|(?:ch|nh))$/,"");
 if(bare!==k){const name=idx.tm.get(bare);if(name)return[name,true];}
 // Only the actual 6n23/6n3 route spelling and the matching explicit 3+button condition.
 // The original route wins (e.g. Heihachi's normal/blue fastest thunder god fist).
 const alt=bare.replace(/6n(2?)3(lp|rp|lk|rk)\(3と\2同時押し\)$/,(m,t,b)=>"6n"+(t?"":"2")+"3"+b+"(3と"+b+"同時押し)");
 if(alt!==bare){const name=idx.tm.get(alt);if(name)return[name,bare!==k];}
 // Devil Jin's actual table says (ジャスト), not (3とRP同時押し).
 // Match only the indexed fastest wind god fist; never infer this for a different move.
 if(/6n(?:2)?3rp\(3とrp同時押し\)$/.test(bare)){
  const j=bare.replace(/6n(?:2)?3rp\(3とrp同時押し\)$/,"6n23rp(ジャスト)");
  const name=idx.tm.get(j);if(name==="最速風神拳")return[name,bare!==k];
 }
 // If the palette used only "ジャスト", the registered explicit 3+button route is a
 // prediction, not a verified new input notation. Keep same-route priority.
 const sim=bare.replace(/6n(2?)3(lp|rp|lk|rk)\(ジャスト\)$/,(m,t,b)=>"6n"+t+"3"+b+"(3と"+b+"同時押し)");
 if(sim!==bare){
  const name=idx.tm.get(sim);if(name)return[name,true];
  const other=sim.replace(/6n(2?)3(lp|rp|lk|rk)\(3と\2同時押し\)$/,(m,t,b)=>"6n"+(t?"":"2")+"3"+b+"(3と"+b+"同時押し)");
  const alias=idx.tm.get(other);if(alias)return[alias,true];
 }
 // Never silently convert an explicitly timed input to an ordinary move.
 return["",false];
}
/* Full registered command/name equality is distinct from permissive starter prediction. */
function mvRegisteredKey(t){return normQ(t).replace(/（/g,"(").replace(/）/g,")").replace(/＋/g,"+");}
function mvIndex(j){const ex=new Map(),st=new Map(),dh=new Map(),tm=new Map(),raw=new Map(),full=new Map(),names=new Map();(Array.isArray(j)?j:[]).forEach(m=>{const cmd=m&&m.a&&m.a.command,nm=m&&m.name;if(!nm)return;const name=String(nm),nk=mvRegisteredKey(name);if(nk&&!names.has(nk))names.set(nk,name);if(!cmd)return;const rc=String(cmd).trim(),fc=mvRegisteredKey(cmd);if(rc&&!raw.has(rc))raw.set(rc,name);if(fc&&!full.has(fc))full.set(fc,name);const e=cmdKey(cmd),k=starterKey(cmd),d=mvDirectionKey(cmd),entry={n:name,p:/[(（]/.test(cmd),h:/ホールド/.test(cmd)};if(e&&!ex.has(e))ex.set(e,name);const t=mvTimingKey(cmd);if(t&&!tm.has(t))tm.set(t,name);if(k){const l=st.get(k)||[];l.push(entry);st.set(k,l);}if(/[1-46-9]\^/.test(d)){const l=dh.get(d)||[];l.push(entry);dh.set(d,l);}});return{ex,st,dh,tm,raw,full,names};}
function mvPick(l,hold){if(!l||!l.length)return"";const hh=hold?l.filter(x=>x.h):[];if(hh.length)l=hh;else{const plain=l.filter(x=>!x.p);if(plain.length)l=plain;}const names=Array.from(new Set(l.map(x=>x.n)));return names.length>2?names.slice(0,2).join("／")+" ほか":names.join("／");}
/* 返り値 [技名, 予想か]。「2LK派生なし」のように後ろに説明が付いていても、先頭のコマンドから技名を予想する */
const MV_HEAD=/^(?:ヒート|se|武の境地|無刀ノ極|しゃがみ|背向け)*[0-9a-z+]*/;
const MV_HOLD_HEAD=/^(?:ヒート|se|武の境地|無刀ノ極|しゃがみ|背向け)*[0-9a-z+^]*/;
function mvHoldNameOf(idx,n,k){
 if(/[\/、，,]/.test(n))return["",false];
 const direct=mvPick(idx.dh.get(k),false);if(direct)return[direct,false];
 const m=MV_HOLD_HEAD.exec(k),h=m?m[0].replace(/(?:ch|nh)+$/,""):"";
 const keys=[k];if(h&&h!==k&&h.length>=2&&/[1-46-9]\^/.test(h)){const r=mvPick(idx.dh.get(h),false);if(r)return[r,true];keys.push(h);}
 // No explicit direction-hold move: ordinary move is only a prediction.
 for(const d of keys){const b=d.replace(/([1-46-9])\^/g,"$1");const r=idx.ex.get(b)||mvPick((idx.st.get(b)||[]).filter(x=>!x.h),false);if(r)return[r,true];}
 return["",false];
}
function mvNameOf(idx,n){if(!idx||!n)return["",false];const raw=String(n).trim(),full=mvRegisteredKey(n);if(idx.raw.has(raw))return[idx.raw.get(raw),false];if(idx.full.has(full))return[idx.full.get(full),false];if(idx.names.has(full))return[idx.names.get(full),false];const e=cmdKey(n);if(idx.ex.has(e))return[idx.ex.get(e),false];const t=mvTimingKey(n);if(t)return mvTimingNameOf(idx,n,t);const d=mvDirectionKey(n);if(/[1-46-9]\^/.test(d))return mvHoldNameOf(idx,n,d);const k=starterKey(n);if(!k)return["",false];const hold=/ホールド/.test(n);let r=mvPick(idx.st.get(k),hold);if(r)return[r,false];if(/[\/、，,]/.test(n))return["",false];const m=MV_HEAD.exec(k);let h=m?m[0].replace(/(?:ch|nh)+$/,""):"";if(h&&h!==k&&h.length>=2){r=mvPick(idx.st.get(h),hold);if(r)return[r,true];}return["",false];}
function mvGet(cid,cb){if(MVN[cid]===undefined){MVN[cid]=null;MVN_WAIT[cid]=[];fetch("c/"+encodeURIComponent(cid)+".json").then(r=>r.ok?r.json():null).then(j=>{MVN[cid]=j?mvIndex(j):false;}).catch(()=>{MVN[cid]=false;}).then(()=>{const w=MVN_WAIT[cid]||[];delete MVN_WAIT[cid];w.forEach(f=>{try{f();}catch(e){}});});}
if(cb&&MVN[cid]===null&&MVN_WAIT[cid])MVN_WAIT[cid].push(cb);return MVN[cid]||null;}
function mvFill(el,cid,n){const r=mvNameOf(MVN[cid]||null,n),nm=r[0];el.textContent="";if(!nm){el.hidden=true;return;}const s=document.createElement("small");s.textContent="技名";el.append(s,document.createTextNode(nm));el.hidden=false;}
function mvTag(cid,n){if(!n||!starterKey(n))return null;const el=document.createElement("div");el.className="cmvname";el.hidden=true;const idx=mvGet(cid,()=>{if(el.isConnected)mvFill(el,cid,n);});if(idx)mvFill(el,cid,n);return el;}
function cardEl(c,showG,canDrag){const cid=current;const card=document.createElement("article");card.className="combo";card.dataset.id=c.id;card.classList.toggle("arch",isArch(c));card.classList.toggle("sel",sel.has(c.id));card.dataset.grp=showG?"":(c.g||"その他");const hd=document.createElement("div");hd.className="chead";if(canDrag)hd.appendChild(gripEl(c,card));const sl=document.createElement("label");sl.className="selchk";const sb=document.createElement("input");sb.type="checkbox";sb.className="selbox";sb.checked=sel.has(c.id);sb.setAttribute("aria-label",holdDisplay(c.n||"コンボ")+" を削除する対象に選ぶ");sb.onchange=()=>{if(sb.checked)sel.add(c.id);else sel.delete(c.id);card.classList.toggle("sel",sb.checked);updateBulk();};sl.appendChild(sb);hd.appendChild(sl);card.addEventListener("click",e=>{if(!selMode||(e.target.closest&&e.target.closest("input, textarea, button, label, select, a")))return;sb.checked= !sb.checked;sb.onchange();});const no=numMap.get(c.id);if(no){const nb=document.createElement("span");nb.className="cno";nb.dataset.no=String(no);nb.title="上から"+no+"番目のコンボ";nb.setAttribute("aria-label","コンボ番号 "+no);const ns=document.createElement("small");ns.textContent="No.";nb.append(ns,document.createTextNode(String(no)));hd.appendChild(nb);}
const h=document.createElement("h3");h.className="cn"+(c.n?"":" none");h.textContent=holdDisplay(c.n||"（名前なし）");hd.appendChild(h);if(c.d!==undefined&&c.d!==null&&String(c.d)!==""){const d=document.createElement("span");d.className="dmg";const s=document.createElement("small");s.textContent="ダメージ";d.append(s,document.createTextNode(String(c.d)));hd.appendChild(d);}
if(!isArch(c)&&starterKey(c.n)){const a02=document.createElement("button");a02.type="button";a02.className="btn cb-starter-go";a02.textContent="始動技へ";a02.setAttribute("aria-label","表示中の技表でこのコンボの始動技へ移動");const a02id=String(c.id),a02key=starterKey(c.n);a02.addEventListener("click",e=>{e.stopPropagation();a02Reverse(cid,a02id,a02key);});hd.appendChild(a02);}
const compactButton=document.createElement("button");compactButton.type="button";compactButton.className="btn compact-toggle";compactButton.addEventListener("click",e=>{e.stopPropagation();setCompactCard(card,card.hasAttribute("data-compact-closed"));});hd.appendChild(compactButton);
card.appendChild(hd);const ni=(iconMode&&c.n)?nameIcons(c.n):null;if(ni){ni.className="cnicons";ni.setAttribute("aria-hidden","true");card.appendChild(ni);}const mvt=mvTag(cid,c.n);if(mvt)card.appendChild(mvt);
const meta=document.createElement("div");meta.className="cmeta";if(isArch(c)){const a=document.createElement("span");a.className="avtag";a.textContent=verLabel(c.av)+"まで可能";a.title="このバージョンまでは出せたコンボです（アップデートで出せなくなりました）";meta.appendChild(a);}
if(c.edited&& !c.user&& !ui.noEdTag){const e=document.createElement("span");e.className="edtag";e.textContent="書き換え済み";e.title="付属のコンボを書き換えて、このブラウザに保存しています。付属データが新しくなっても、この内容のままです（一覧の上の「書き換えた〇件を元の内容に戻す」か、「編集」の「元の内容に戻す」で、最新に戻せます）";meta.appendChild(e);meta.appendChild(edTagX());}
if(showG&&c.g){const g=document.createElement("span");g.className="gtag";g.textContent=c.g;meta.appendChild(g);}
if(c.lv>=1&&c.lv<=5){const lv=document.createElement("span");lv.className="lv";lv.setAttribute("aria-label","難易度 "+c.lv+" / 5");lv.title="難易度";lv.innerHTML="★".repeat(c.lv)+"<i>"+"☆".repeat(5-c.lv)+"</i>";meta.appendChild(lv);}else{const lv=document.createElement("span");lv.className="lvnone";lv.textContent="難易度 未設定";meta.appendChild(lv);}
(c.t||[]).slice().sort((a,b)=>(b===REC)-(a===REC)).forEach(t=>{const e=document.createElement("span");e.className=t===REC?"tag rec":"tag";e.textContent=t===REC?"★ おすすめ":t;meta.appendChild(e);});meta.appendChild(mkBtn(cid,c));card.appendChild(meta);const rc=document.createElement("div");rc.className="recipe"+(!c.c?" empty":(!iconMode?" raw":""));if(c.c)renderRecipe(rc,c.c);else rc.textContent="（コマンド未入力）";card.appendChild(rc);if(c.note){const n=document.createElement("p");n.className="cnote";n.textContent=c.note;card.appendChild(n);}
const ft=document.createElement("div");ft.className="cfoot";const eb=document.createElement("button");eb.type="button";eb.className="btn edit";eb.innerHTML=PENCIL_SVG+"<span>編集</span>";eb.setAttribute("aria-label",(c.n||"コンボ")+" を編集");eb.onclick=()=>openEditor(c);const cb=document.createElement("button");cb.type="button";cb.className="btn copy";cb.innerHTML=COPY_SVG+"<span>コピー</span>";cb.title="このコンボをコピーして、すぐ下に追加";cb.setAttribute("aria-label",(c.n||"コンボ")+" をコピー");cb.onclick=()=>copyCombo(c);const act=document.createElement("div");act.className="acts";act.append(recBtn(cid,c),eb,cb);const tb=document.createElement("button");tb.type="button";tb.className="btn trash";tb.innerHTML=TRASH_SVG;tb.title="このコンボを削除";tb.setAttribute("aria-label",(c.n||"コンボ")+" を削除");tb.onclick=()=>deleteCombos([c.id]);act.appendChild(tb);ft.append(shareEl(cid,c),act);card.appendChild(ft);const vd=videoOf(cid,c),yp=ytParse(ytOf(cid,c));card.classList.toggle("hasvid",!!(vd||yp));if(yp)card.appendChild(ytRow(c,yp));else if(vd)card.appendChild(videoRow(c,vd));const ta=document.createElement("textarea");ta.className="memo";ta.rows=1;ta.maxLength=1000;ta.placeholder="メモ（入れ方のコツなど）";ta.setAttribute("aria-label",(c.n||"コンボ")+" のメモ");ta.value=memos[key(cid,c.id,"memo")]||"";ta.addEventListener("input",()=>{const k=key(cid,c.id,"memo");if(ta.value)memos[k]=ta.value;else delete memos[k];saveMemos();memoFit(ta);});card.appendChild(ta);setCompactCard(card,compactExpanded.has(compactKey(card)),false);return card;}
const editedIds=cid=>Object.keys(edits[cid]||{}).filter(id=>origOf(cid,id));const orderPending=cid=> !!orders[cid]&&okOrders[cid]!==JSON.stringify(orders[cid]);const grenPending=cid=> !!grename[cid]&&okGren[cid]!==JSON.stringify(grename[cid]);function updateBar(){const n=scopeOf(current).length,hn=hiddenCount(current);$("gorderBtn").hidden= !gorderPending(current);$("orderBtn").hidden= !orderPending(current);const ne=editedIds(current).length,showEd=ne>0&& !ui.noEdBtn;$("edResetBtn").hidden= !showEd;$("edResetX").hidden= !showEd;$("edResetBtn").textContent="書き換えた"+ne+"件を元の内容に戻す";$("grResetBtn").hidden= !grenPending(current);$("restoreBtn").hidden= !hn;$("restoreBtn").textContent="削除した"+hn+"件を元に戻す";$("commitBtn").hidden= !hn&&$("orderBtn").hidden&&$("gorderBtn").hidden&&$("grResetBtn").hidden;$("selBtn").hidden= !n;if(!n&&selMode)setSelMode(false);}
$("gSel").onchange=e=>{view.g=e.target.value;renderList();};$("sSel").onchange=e=>{view.sort=e.target.value;renderList();};function applyIconBtns(){$$("#cb-fIcon .fchip").forEach(b=>b.setAttribute("aria-pressed",String((b.dataset.m==="icon")===iconMode)));}
$$("#cb-fIcon .fchip").forEach(b=>b.onclick=()=>{iconMode=b.dataset.m==="icon";put(ICON_KEY,iconMode?"1":"0");applyIconBtns();renderList();});/* 検索の言葉は残さない。人が入力欄を選んでいないのに入った文字（ブラウザの自動入力など）は消す */
function clearSearch(){const q=$("q");if(!q.value)return false;q.value="";return true;}
$("q").addEventListener("input",()=>{if(root.activeElement!==$("q"))clearSearch();renderList();});window.addEventListener("pagehide",()=>{if(clearSearch())dirty=true;});window.addEventListener("pageshow",()=>{clearSearch();if(shown&&dirty)renderAll();});let verSig="";function updateArchive(rows){const cid=current,nArc=archivedOf(cid).length;$("modeNow").setAttribute("aria-pressed",String(!view.past));$("modePast").setAttribute("aria-pressed",String(view.past));$("modePast").textContent="過去バージョンでのコンボ（"+nArc+"）";const list=pastVersions(),sig=(view.past?"p":"n")+"|"+list.map(x=>x.v).join(",")+"|"+latestVer();const vs=$("vSel");if(sig!==verSig){verSig=sig;vs.innerHTML="";const add=(v,t)=>{const o=document.createElement("option");o.value=v;o.textContent=t;vs.appendChild(o);};add("",view.past?"すべてのバージョン":"最新（"+verLabel(latestVer())+"）");list.forEach(x=>add(x.v,verLabel(x.v)+(dateJa(x.d)?"（"+dateJa(x.d)+"）":"")));}
if(view.ver&& ![...vs.options].some(o=>o.value===view.ver))view.ver="";vs.value=view.ver;const bar=$("arBar");if(!view.ver){bar.hidden=true;return;}
const n=rows?rows.length:0;let t;if(view.past)t=verLabel(view.ver)+" で出せた過去バージョンでのコンボを表示中（"+n+"件）";else t=verLabel(view.ver)+" で出せたコンボを表示中（過去バージョンでのコンボ"+(rows?rows.filter(isArch).length:0)+"件を含む）";$("arText").textContent=t;$("arClear").hidden= !view.ver;$("arBack").hidden= !view.past;bar.hidden=false;}
function setPast(on){if(view.past===on)return;view.past=on;view.mv=null;renderAll();}
$$("#cb-fMode .fchip").forEach(b=>b.onclick=()=>setPast(b.dataset.mode==="past"));$("vSel").onchange=e=>{view.ver=e.target.value;view.mv=null;renderAll();};$("arClear").onclick=()=>{view.ver="";renderAll();};$("arBack").onclick=()=>setPast(false);function liveMsg(t){const l=$("live");l.textContent="";setTimeout(()=>{l.textContent=t;},30);}
function scopeCards(){return[...$("list").querySelectorAll(".combo:not(.ghost)")];}
function setGroupOf(id,g){const cid=current,c=rawAll(cid).find(x=>x.id===id);if(!c)return false;const f=normFields(c);if(g)f.g=g;else delete f.g;if(c.user){const arr=userCombos[cid]||[],i=arr.findIndex(x=>x.id===id);if(i<0)return false;arr[i]=Object.assign({id},storeFields(cid,f));saveUser();return true;}
const orig=origG(cid,id);const same=x=>{const o=normFields(x);if(o.t)o.t=o.t.slice().sort();return JSON.stringify(o);};if(orig&&same(f)===same(orig)){if(edits[cid]){delete edits[cid][id];if(!Object.keys(edits[cid]).length)delete edits[cid];}}
else(edits[cid]=edits[cid]||{})[id]=storeFields(cid,f);saveEdits();return true;}
function dropCombo(id,t){const cid=current,c=rawAll(cid).find(x=>x.id===id);if(!c)return false;const prevG=c.g||"",prevOrder=orders[cid]?orders[cid].slice():null;const toG=t.grp||"";let catChanged=false;if(toG&&toG!==(c.g||"その他")){setGroupOf(id,toG==="その他"?"":toG);catChanged=true;}
let moved=false;if(t.id)moved=moveCombo(id,t.id,t.after);else if(t.gh){const first=scopeOf(cid).find(x=>x.id!==id&&(x.g||"その他")===t.gh);if(first)moved=moveCombo(id,first.id,false);}
if(catChanged){showToast("「"+(c.n||"コンボ")+"」を分類「"+toG+"」へ移しました",()=>{setGroupOf(id,prevG);if(prevOrder)orders[cid]=prevOrder;else delete orders[cid];saveOrders();if(cid===current)renderAll();else dirty=true;});return"g";}
return moved;}
function moveCombo(id,refId,after){const cid=current;const before=inOrder(cid,rawAll(cid)).map(c=>c.id);const ids=before.filter(x=>x!==id);let at=ids.indexOf(refId);if(at<0||before.indexOf(id)<0)return false;if(after)at++;ids.splice(at,0,id);if(JSON.stringify(ids)===JSON.stringify(before))return false;if(JSON.stringify(ids)===JSON.stringify(rawAll(cid).map(c=>c.id)))delete orders[cid];else orders[cid]=ids;saveOrders();return true;}
function cardById(id){return[...$("list").querySelectorAll(".combo")].find(c=>c.dataset.id===id)||null;}
function flashMoved(id){const el=cardById(id);if(!el)return;el.classList.add("moved");setTimeout(()=>el.classList.remove("moved"),1300);}
function gripEl(c,card){const b=document.createElement("button");b.type="button";b.className="grip";b.innerHTML=GRIP_SVG;const nm=c.n||"コンボ";b.title="ドラッグして並べ替え（別の分類へ動かすと、分類も変わります。矢印キーでも動かせます）";b.setAttribute("aria-label",nm+" を並べ替える（ドラッグ、または矢印キーで上下に移動）");b.addEventListener("contextmenu",e=>e.preventDefault());b.addEventListener("pointerdown",e=>dragStart(e,card,b));b.addEventListener("keydown",e=>{const dir=(e.key==="ArrowUp"||e.key==="ArrowLeft")? -1:(e.key==="ArrowDown"||e.key==="ArrowRight")?1:0;if(!dir||e.altKey||e.ctrlKey||e.metaKey)return;e.preventDefault();const cards=scopeCards(),i=cards.indexOf(card),t=cards[i+dir];if(!t){liveMsg(dir<0?"いちばん上です":"いちばん下です");return;}
const cross= !!card.dataset.grp&&t.dataset.grp!==card.dataset.grp;const r=dropCombo(c.id,{id:t.dataset.id,after:cross?dir<0:dir>0,grp:t.dataset.grp});if(!r)return;renderList();const nc=cardById(c.id);if(nc){const g=nc.querySelector(".grip");if(g)g.focus({preventScroll:true});nc.scrollIntoView({block:"nearest"});}
flashMoved(c.id);liveMsg(cross?nm+"を分類「"+t.dataset.grp+"」へ移動しました":nm+"を"+cards.length+"件中"+(i+dir+1)+"番目へ移動しました");});return b;}
function moveGroup(g,refG,after){const cid=current,before=groupOrder(cid);const ids=before.filter(x=>x!==g);let at=ids.indexOf(refG);if(at<0||before.indexOf(g)<0)return false;if(after)at++;ids.splice(at,0,g);if(JSON.stringify(ids)===JSON.stringify(before))return false;if(JSON.stringify(ids)===JSON.stringify(baseGroupOrder(cid)))delete gorders[cid];else gorders[cid]=ids;saveGorders();return true;}
function rowOf(g){return[...$("list").querySelectorAll(".ghr")].find(r=>r.dataset.g===g)||null;}
function flashGroup(g){const el=rowOf(g);if(!el)return;el.classList.add("moved");setTimeout(()=>el.classList.remove("moved"),1300);}
function undoGroupMove(cid,prev){if(prev)gorders[cid]=prev;else delete gorders[cid];saveGorders();if(cid===current)renderAll();else dirty=true;}
function ggripEl(g,row){const b=document.createElement("button");b.type="button";b.className="ggrip";b.innerHTML=GRIP_SVG;b.title="ドラッグして分類を並べ替え（矢印キーでも動かせます）";b.setAttribute("aria-label","分類「"+g+"」を並べ替える（ドラッグ、または矢印キーで上下に移動）");b.addEventListener("contextmenu",e=>e.preventDefault());b.addEventListener("pointerdown",e=>dragStart(e,row,b,"g"));b.addEventListener("keydown",e=>{const dir=(e.key==="ArrowUp"||e.key==="ArrowLeft")? -1:(e.key==="ArrowDown"||e.key==="ArrowRight")?1:0;if(!dir||e.altKey||e.ctrlKey||e.metaKey)return;e.preventDefault();const rows=[...$("list").querySelectorAll(".ghr")],i=rows.indexOf(row),t=rows[i+dir];if(!t){liveMsg(dir<0?"いちばん上です":"いちばん下です");return;}
if(!moveGroup(g,t.dataset.g,dir>0))return;renderAll();const nr=rowOf(g);if(nr){const gg=nr.querySelector(".ggrip");if(gg)gg.focus({preventScroll:true});nr.scrollIntoView({block:"nearest"});}
flashGroup(g);liveMsg("分類「"+g+"」を"+rows.length+"件中"+(i+dir+1)+"番目へ移動しました");});return b;}
function gTarget(){const d=drag,list=$("list"),lr=list.getBoundingClientRect();d.tgt=null;d.mark.hidden=true;if(d.x<lr.left-40||d.x>lr.right+40||d.y<lr.top-60||d.y>lr.bottom+80)return;const rows=[...list.querySelectorAll(".ghr")];let best=null,bd=Infinity;rows.forEach(e=>{const r=e.getBoundingClientRect();const dy=d.y<r.top?r.top-d.y:d.y>r.bottom?d.y-r.bottom:0;if(dy<bd){bd=dy;best=e;}});if(!best||best===d.card)return;const r=best.getBoundingClientRect();const after=d.y>r.top+r.height/2;const si=rows.indexOf(d.card),bi=rows.indexOf(best);if((after&&bi===si-1)||(!after&&bi===si+1))return;d.tgt={g:best.dataset.g,after,vy:after?r.bottom:r.top};const m=d.mark.style;d.mark.hidden=false;m.height="4px";m.width=r.width+"px";m.left=(r.left-lr.left)+"px";m.top=((after?r.bottom+4:r.top-8)-lr.top)+"px";}
let drag=null;function dragStart(e,card,grip,kind){if(drag||stReorderDrag||selMode||(e.pointerType==="mouse"&&e.button!==0))return;e.preventDefault();const r=card.getBoundingClientRect();drag={kind:kind||"c",id:kind==="g"?card.dataset.g:card.dataset.id,card,grip,pid:e.pointerId,sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY,ox:e.clientX-r.left,oy:e.clientY-r.top,w:r.width,h:r.height,started:false,ghost:null,mark:null,tgt:null,raf:0};if(kind!=="g"&&stBox&&!ro){const c=baseOf(current).find(x=>x.id===card.dataset.id&&x.user);if(c){drag.starterIds=new Set(starterMoveTargets(current,c).map(x=>x.id));drag.moveContext={cid:current,coll,role:ROLE,epoch:comboEpoch};}}try{grip.setPointerCapture(e.pointerId);}catch(_){}
window.addEventListener("pointermove",dragMove);window.addEventListener("pointerup",dragEnd);window.addEventListener("pointercancel",dragEnd);window.addEventListener("keydown",dragKey,true);}
function dragBegin(){const d=drag,list=$("list");d.started=true;d.card.classList.add("dragging");list.classList.add("dragging");document.documentElement.setAttribute("data-cbdrag","");if(d.kind==="g"){d.top0=d.card.getBoundingClientRect().top;list.classList.add("gdrag");const t1=d.card.getBoundingClientRect().top;if(Math.abs(t1-d.top0)>0.5)window.scrollBy({top:t1-d.top0,left:0,behavior:"instant"});}
const g=d.card.cloneNode(true);g.classList.remove("dragging","sel","moved");g.classList.add("ghost");g.setAttribute("aria-hidden","true");g.inert=true;const src=d.card.querySelector("textarea.memo"),dst=g.querySelector("textarea.memo");if(src&&dst)dst.value=src.value;g.style.width=d.w+"px";g.style.maxHeight=Math.min(d.h,170)+"px";if(d.kind==="g")g.classList.add("ghost-g");root.appendChild(g);d.ghost=g;const m=document.createElement("div");m.className="dropmark";m.hidden=true;list.appendChild(m);d.mark=m;d.raf=requestAnimationFrame(dragTick);}
function dragMove(e){const d=drag;if(!d||e.pointerId!==d.pid)return;d.x=e.clientX;d.y=e.clientY;if(!d.started){if(Math.hypot(d.x-d.sx,d.y-d.sy)<5)return;dragBegin();}
e.preventDefault();dragPlace();}
function dragPlace(){const d=drag;if(!d|| !d.started)return;d.ghost.style.transform="translate("+Math.round(d.x-d.ox)+"px,"+Math.round(d.y-d.oy)+"px) rotate(.6deg)";dragTarget();}
function starterRectHas(x,y,r){return r.width>0&&r.height>0&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;}
function starterDragRegion(d){
 if(!d.starterIds||!d.starterIds.size||!stBox||d.x<0||d.y<0||d.x>=window.innerWidth||d.y>=window.innerHeight)return null;
 const side=stBox.side.getBoundingClientRect();if(!starterRectHas(d.x,d.y,side))return null;
 const panel=stBox.side.querySelector(".stlist"),bounds=panel&&panel.getBoundingClientRect();
 return {panel,bounds,overList:!!(bounds&&starterRectHas(d.x,d.y,bounds))};
}
function starterDragRow(d,region){
 if(!region||!region.overList)return null;
 return [...region.panel.querySelectorAll(".strow,.stgh[data-k]")].find(e=>d.starterIds.has(e.dataset.k)&&starterRectHas(d.x,d.y,(e.parentElement?.classList.contains("stentry")?e.parentElement:e).getBoundingClientRect()))||null;
}
function dragTarget(){if(drag.kind==="g"){gTarget();return;}
const d=drag,list=$("list"),lr=list.getBoundingClientRect();d.tgt=null;d.mark.hidden=true;
if(d.starterEl){d.starterEl.classList.remove("cb-starter-drop");d.starterEl=null;}
const region=starterDragRegion(d);
if(region){const r=starterDragRow(d,region);
 if(r){d.starterEl=r;r.classList.add("cb-starter-drop");d.tgt={starter:r.dataset.k};}
 // Never fall through to nearest-card reordering while over the starter sidebar.
 return;
}if(d.x<lr.left-40||d.x>lr.right+40||d.y<lr.top-60||d.y>lr.bottom+80)return;const cards=scopeCards();const heads=[...list.querySelectorAll(".gh")];let best=null,bd=Infinity;cards.concat(heads).forEach(c=>{const r=c.getBoundingClientRect();const dx=d.x<r.left?r.left-d.x:d.x>r.right?d.x-r.right:0;const dy=d.y<r.top?r.top-d.y:d.y>r.bottom?d.y-r.bottom:0;const dd=dx*dx+dy*dy;if(dd<bd){bd=dd;best=c;}});if(!best||best===d.card)return;const r=best.getBoundingClientRect();if(best.classList.contains("gh")){const g=best.dataset.g;const first=cards.find(c=>c.dataset.grp===g);if(first===d.card)return;d.tgt={gh:g,grp:g};const rr=(best.closest(".ghr")||best).getBoundingClientRect();const m=d.mark.style;d.mark.hidden=false;m.height="4px";m.width=rr.width+"px";m.left=(rr.left-lr.left)+"px";m.top=(rr.bottom+2-lr.top)+"px";return;}
const multi=r.width<lr.width*0.9;const after=multi?d.x>r.left+r.width/2:d.y>r.top+r.height/2;const si=cards.indexOf(d.card),bi=cards.indexOf(best);if(best.dataset.grp===d.card.dataset.grp&&((after&&bi===si-1)||(!after&&bi===si+1)))return;d.tgt={id:best.dataset.id,after,grp:best.dataset.grp};const m=d.mark.style;d.mark.hidden=false;if(multi){m.width="4px";m.height=r.height+"px";m.top=(r.top-lr.top)+"px";m.left=((after?r.right+4:r.left-8)-lr.left)+"px";}else{m.height="4px";m.width=r.width+"px";m.left=(r.left-lr.left)+"px";m.top=((after?r.bottom+4:r.top-8)-lr.top)+"px";}}
function dragTick(){const d=drag;if(!d|| !d.started)return;
 const region=starterDragRegion(d);
 if(region){
  // An eligible row must not move under the pointer due to page auto-scroll.
  // The sidebar scrolls only on its own narrow empty edge, never on a valid target.
  if(region.overList&&!starterDragRow(d,region)){
   const panel=region.panel,b=region.bounds,edge=Math.min(12,b.height/4),top=Math.max(0,b.top),bottom=Math.min(window.innerHeight,b.bottom);
   const dy=d.y<top+edge?-Math.ceil(top+edge-d.y):d.y>bottom-edge?Math.ceil(d.y-bottom+edge):0;
   if(dy){const old=panel.scrollTop;panel.scrollTop+=dy;if(panel.scrollTop!==old)dragTarget();}
  }
  d.raf=requestAnimationFrame(dragTick);return;
 }
 const H=window.innerHeight,edge=Math.min(90,H*0.2);let dy=0;if(d.y<edge)dy= -Math.ceil((edge-d.y)/edge*22);else if(d.y>H-edge)dy=Math.ceil((d.y-(H-edge))/edge*22);if(dy){window.scrollBy({top:dy,left:0,behavior:"instant"});dragTarget();}
 d.raf=requestAnimationFrame(dragTick);
}
function dragKey(e){if(e.key==="Escape"&&drag){e.preventDefault();e.stopPropagation();dragFinish(false);}}
function dragEnd(e){
 const d=drag;if(!d||e.pointerId!==d.pid)return;
 const drop=e.type==="pointerup";
 if(drop&&d.started&&d.starterIds&&d.starterIds.size){
  // Validate the actual release point, not a possibly stale animation-frame target.
  d.x=e.clientX;d.y=e.clientY;
  if(d.x<0||d.y<0||d.x>=window.innerWidth||d.y>=window.innerHeight)d.tgt=null;
  else dragTarget();
 }
 dragFinish(drop);
}
function dragFinish(drop){const d=drag;if(!d)return;drag=null;cancelAnimationFrame(d.raf);window.removeEventListener("pointermove",dragMove);window.removeEventListener("pointerup",dragEnd);window.removeEventListener("pointercancel",dragEnd);window.removeEventListener("keydown",dragKey,true);try{d.grip.releasePointerCapture(d.pid);}catch(_){}
if(d.starterEl)d.starterEl.classList.remove("cb-starter-drop");if(d.ghost)d.ghost.remove();if(d.mark)d.mark.remove();d.card.classList.remove("dragging");$("list").classList.remove("dragging");document.documentElement.removeAttribute("data-cbdrag");if(d.kind==="g"){$("list").classList.remove("gdrag");const cid=current,prev=gorders[cid]?gorders[cid].slice():null;let moved=false;if(drop&&d.started&&d.tgt)moved=moveGroup(d.id,d.tgt.g,d.tgt.after);if(moved)renderAll();const nr=rowOf(d.id);if(nr&&d.started){const want=moved?d.tgt.vy:d.top0,t=nr.getBoundingClientRect().top;if(want!==undefined&&Math.abs(t-want)>0.5)window.scrollBy({top:t-want,left:0,behavior:"instant"});nr.scrollIntoView({block:"nearest"});}
if(moved){flashGroup(d.id);liveMsg("分類「"+d.id+"」を並べ替えました");showToast("分類「"+d.id+"」を移動しました",()=>undoGroupMove(cid,prev));}
return;}
if(drop&&d.started&&d.tgt&&d.tgt.starter){const k=d.moveContext;if(k&&moveContextOK(k.cid,k.coll,k.role,k.epoch))openMoveEditor(k.cid,d.id,d.tgt.starter);return;}
if(drop&&d.started&&d.tgt){const r=dropCombo(d.id,d.tgt);if(r){renderList();flashMoved(d.id);liveMsg(r==="g"?"分類を変えて並べ替えました":"並べ替えました");}}}
$("mvClear").onclick=()=>clearMv();$("mvBack").onclick=()=>{if(typeof window.setPage==="function")window.setPage("punish");};$("gorderBtn").onclick=()=>{const cid=current,prev=gorders[cid]?gorders[cid].slice():null;if(!prev)return;delete gorders[cid];saveGorders();if(okGorders[cid]!==undefined){delete okGorders[cid];saveOkGorders();}renderAll();showToast("分類の並びを元に戻しました",()=>undoGroupMove(cid,prev));};$("orderBtn").onclick=()=>{const cid=current,prev=orders[cid];if(!prev)return;delete orders[cid];saveOrders();if(okOrders[cid]!==undefined){delete okOrders[cid];saveOkOrders();}renderList();showToast("並び順を元に戻しました",()=>{orders[cid]=prev;saveOrders();if(cid===current)renderList();else dirty=true;});};let toastTimer=0;function hideToast(){clearTimeout(toastTimer);$("toast").hidden=true;}
function showToast(msg,onUndo,onMove){clearTimeout(toastTimer);$("toastTxt").textContent=msg;const u=$("toastUndo"),m=$("toastMove");u.hidden=!onUndo;u.onclick=()=>{hideToast();if(onUndo)onUndo();};m.hidden=!onMove;m.onclick=()=>{hideToast();if(onMove)onMove();};$("toast").toggleAttribute("data-move",!!onMove);$("toast").hidden=false;toastTimer=setTimeout(hideToast,8000);}
function setOrder(cid,ids){if(JSON.stringify(ids)===JSON.stringify(rawAll(cid).map(c=>c.id)))delete orders[cid];else orders[cid]=ids;saveOrders();}
function copyCombo(c){if(!shown||ro||!c||!baseOf(current).some(x=>x.id===c.id))return;const cid=current,copyEpoch=comboEpoch,copyColl=coll,copyRole=ROLE;const o=Object.assign({id:"u"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)},storeFields(cid,c));(userCombos[cid]=userCombos[cid]||[]).push(o);const mk=key(cid,c.id,"memo");if(memos[mk])memos[key(cid,o.id,"memo")]=memos[mk];const ids=inOrder(cid,rawAll(cid)).map(x=>x.id).filter(x=>x!==o.id);const at=ids.indexOf(c.id);ids.splice(at<0?ids.length:at+1,0,o.id);setOrder(cid,ids);saveUser();saveMemos(true);renderAll();const el=cardById(o.id);if(el){el.scrollIntoView({block:"nearest"});flashMoved(o.id);}
showToast("コンボをコピーしました（すぐ下に追加）",()=>{if(moveContextOK(cid,copyColl,copyRole,copyEpoch))undoCopy(cid,o.id);},()=>{if(moveContextOK(cid,copyColl,copyRole,copyEpoch))openMoveEditor(cid,o.id);});}
function undoCopy(cid,id){userCombos[cid]=(userCombos[cid]||[]).filter(u=>u.id!==id);if(!userCombos[cid].length)delete userCombos[cid];delete memos[key(cid,id,"memo")];sel.delete(id);if(orders[cid])setOrder(cid,orders[cid].filter(x=>x!==id));saveUser();saveMemos(true);if(current===cid)renderAll();}
function deleteCombos(ids,quiet){const cid=current;ids=ids.filter((v,i,a)=>v&&a.indexOf(v)===i);if(!ids.length)return null;const arr=userCombos[cid]||[];const snap={cid,hidden:[],users:[],memos:{}};ids.forEach(id=>{const ui=arr.findIndex(u=>u.id===id);if(ui>=0){snap.users.push({i:ui,o:arr[ui]});const mk=key(cid,id,"memo");if(memos[mk])snap.memos[mk]=memos[mk];}else snap.hidden.push(id);});if(snap.users.length){const dead=new Set(snap.users.map(s=>s.o.id));userCombos[cid]=arr.filter(u=> !dead.has(u.id));if(!userCombos[cid].length)delete userCombos[cid];Object.keys(snap.memos).forEach(k=>delete memos[k]);}
if(snap.hidden.length)hiddenIds[cid]=[...new Set((hiddenIds[cid]||[]).concat(snap.hidden))];ids.forEach(id=>sel.delete(id));saveUser();saveMemos(true);saveHidden();renderAll();if(!quiet)showToast(ids.length===1?"コンボを1件削除しました":"コンボを"+ids.length+"件削除しました",()=>undoDelete(snap));return snap;}
function undoDelete(snap){const cid=snap.cid;if(snap.hidden.length){const h=new Set(hiddenIds[cid]||[]);snap.hidden.forEach(id=>h.delete(id));if(h.size)hiddenIds[cid]=[...h];else delete hiddenIds[cid];}
if(snap.users.length){const arr=userCombos[cid]=userCombos[cid]||[];snap.users.slice().sort((a,b)=>a.i-b.i).forEach(s=>arr.splice(Math.min(s.i,arr.length),0,s.o));Object.assign(memos,snap.memos);}
saveUser();saveMemos(true);saveHidden();if(cid===current)renderAll();else dirty=true;}
$("edResetBtn").onclick=async()=>{const cid=current,ids=editedIds(cid);if(!ids.length)return;if(!(await askConfirm("書き換えて保存している付属コンボ "+ids.length+"件を、付属データの最新の内容に戻します。\n書き換えた名前・コマンド・分類などは、元の内容になります。\n（このあと画面の下に出る「元に戻す」で、取り消せます）\nよろしいですか？","元の内容に戻す")))return;const prev=JSON.parse(JSON.stringify(edits[cid]||{}));ids.forEach(id=>delete edits[cid][id]);if(!Object.keys(edits[cid]).length)delete edits[cid];saveEdits();renderAll();showToast("書き換えた"+ids.length+"件を、付属データの内容に戻しました",()=>{edits[cid]=Object.assign(edits[cid]||{},prev);saveEdits();if(cid===current)renderAll();else dirty=true;});};$("restoreBtn").onclick=()=>{const n=hiddenCount(current),fixed=goneIds[current]||[];if(fixed.length)hiddenIds[current]=fixed.slice();else delete hiddenIds[current];saveHidden();renderAll();showToast(n+"件のコンボを元に戻しました");};$("commitBtn").onclick=async()=>{const cid=current,hn=hiddenCount(cid),od=orderPending(cid),gd=gorderPending(cid),rn=grenPending(cid);if(!hn&& !od&& !gd&& !rn)return;const lines=[];if(hn)lines.push("・削除した"+hn+"件のコンボが完全に削除されます");if(od)lines.push("・現在の並び順が確定し、「並び順を元に戻す」は表示されなくなります");if(gd)lines.push("・現在の分類の並びが確定し、「分類の並びを元に戻す」は表示されなくなります");if(rn)lines.push("・現在の分類の名前（"+Object.keys(grename[cid]).length+"件の変更）が確定し、「分類の名前の変更を元に戻す」は表示されなくなります");if(!(await askConfirm("変更を確定します。\n"+lines.join("\n")+"\nこの操作は取り消せません。よろしいですか？","確定する")))return;if(hn){const fixed=new Set(goneIds[cid]||[]);(hiddenIds[cid]||[]).forEach(id=>{if(fixed.has(id))return;fixed.add(id);if(edits[cid])delete edits[cid][id];delete memos[key(cid,id,"memo")];});if(edits[cid]&& !Object.keys(edits[cid]).length)delete edits[cid];goneIds[cid]=[...fixed];saveGone();saveEdits();saveMemos(true);}
if(od){okOrders[cid]=JSON.stringify(orders[cid]);saveOkOrders();}
if(gd){okGorders[cid]=JSON.stringify(gorders[cid]);saveOkGorders();}
if(rn){okGren[cid]=JSON.stringify(grename[cid]);saveOkGren();}
renderList();showToast("変更を確定しました");};function setSelMode(on){selMode=on;if(!on)sel.clear();$("list").classList.toggle("selmode",on);$("bulk").hidden= !on;$("selBtn").setAttribute("aria-pressed",String(on));document.documentElement.toggleAttribute("data-cbsel",on);if(on)hideToast();renderList();}
function updateBulk(){const n=sel.size;$("selCnt").textContent=n+"件選択中";$("selDel").disabled= !n;$("selDel").textContent=n?"選んだ"+n+"件を削除":"削除";$("selNone").disabled= !n;$("selAll").disabled= !visIds.length||sel.size===visIds.length;}
if(window.ResizeObserver){let bulkRaf=0;new ResizeObserver(()=>{cancelAnimationFrame(bulkRaf);bulkRaf=requestAnimationFrame(()=>host.style.setProperty("--bulk-h",($("bulk").hidden?0:$("bulk").offsetHeight)+"px"));}).observe($("bulk"));}
$("selBtn").onclick=()=>setSelMode(!selMode);$("selEnd").onclick=()=>setSelMode(false);$("selAll").onclick=()=>{visIds.forEach(id=>sel.add(id));renderList();};$("selNone").onclick=()=>{sel.clear();renderList();};$("selDel").onclick=async()=>{const ids=[...sel],n=ids.length;if(!n||ro)return;if(!(await askConfirm(charOf(current).name+"のコンボ"+n+"件を削除します。\n（自作コンボはメモも消えます。収録コンボは「元に戻す」で復元できます）\nよろしいですか？","削除する")))return;if(ro||sel.size!==n||ids.some(id=>!sel.has(id)))return;deleteCombos(ids);};const edDlg=$("edDlg");let editing=null;const edTagSet=new Set();function openDlg(d){if(typeof d.showModal==="function")d.showModal();else d.setAttribute("open","");}
function closeDlg(d){if(typeof d.close==="function")d.close();else d.removeAttribute("open");}
let comboEpoch=0,editEpoch=-1;
function editAllowed(){return shown&&!ro&&edDlg.open&&editEpoch===comboEpoch;}
function invalidateComboDialogs(){++comboEpoch;editEpoch=-1;moveRequested=false;moveOptions=[];const d=$("cfDlg");if(d.open)closeDlg(d);if(edDlg.open)closeDlg(edDlg);}
function askConfirm(msg,okLabel){const d=$("cfDlg");if(d.open)return Promise.resolve(false);const epoch=comboEpoch,cid=current,collection=coll,role=ROLE;return new Promise(resolve=>{$("cfMsg").textContent=msg;$("cfOk").textContent=okLabel||"OK";let ans=false,fin=false;const done=()=>{if(fin)return;fin=true;d.removeEventListener("close",done);resolve(ans&&epoch===comboEpoch&&cid===current&&collection===coll&&role===ROLE&&shown);};d.addEventListener("close",done);$("cfOk").onclick=()=>{ans=true;closeDlg(d);done();};$("cfNo").onclick=()=>{ans=false;closeDlg(d);done();};openDlg(d);$("cfNo").focus();});}
const PAL_BTNS=[["LP","b1"],["RP","b2"],["LK","b3"],["RK","b4"],["WP","b12"],["WK","b34"],["LP+LK","b13"],["RP+RK","b24"],["LP+RK","b14"],["RP+LK","b23"],["WP+LK","b123"],["WP+RK","b124"],["LP+WK","b134"],["RP+WK","b234"],["WP+WK","b1234"]];const PAL_SYMS=[["立ち途中","立ち途中","立ち途中"],["ジャスト","ジャスト","ジャスト（入力欄には ジャスト と入ります）"],["ホールド","ホールド","ホールド（カプセル型のタグ。入力欄には ホールド と入ります。方向を長押しするときは、コマンドの「ホールド」を使います）"],["＞","＞","次の入力へ"],[",",",","続けて入力"],["+","+","同時押し"],["～","～","つなぐ"],["(T)","T","トルネード誘発（入力欄には (T) と入ります）"],["強k","強k","強きりもみ"],["前ダッシュ","前ダッシュ","前ダッシュ"],["HB","HB","ヒートバースト"],["HD","HD","ヒートダッシュ（カプセル型のタグ。入力欄には HD と入ります）"],["RA","RA","レイジアート（カプセル型のタグ。入力欄には RA と入ります）"],["左横移動","左横移動","左横移動"],["右横移動","右横移動","右横移動"],["左横歩き","左横歩き","左横歩き"],["右横歩き","右横歩き","右横歩き"],["微歩き","微歩き","微歩き"],["バックステップ","バックステップ","バックステップ"],["(ディレイ)","ディレイ","ディレイ"]];const TOK_END= /((?:WP|WK|LP|RP|LK|RK)(?:\s*\+\s*(?:WP|WK|LP|RP|LK|RK))+|WP|WK|LP|RP|LK|RK|[1-9]\^|\(T\)|\(ディレイ\)|強k|前ダッシュ|立ち途中|ジャスト|ホールド|RA|レイジアート|HD|ヒートダッシュ|HB|ヒートバースト|(?:左|右)横(?:移動|歩き)|バックステップ|バクステ|微歩き|[\s\S])$/;let hold=false;function insertTok(tok){const ta=$("edRecipe");const s=ta.selectionStart==null?ta.value.length:ta.selectionStart,e=ta.selectionEnd==null?s:ta.selectionEnd;ta.setRangeText(tok,s,e,"end");ta.dispatchEvent(new Event("input"));}
function backTok(){const ta=$("edRecipe");const s=ta.selectionStart==null?ta.value.length:ta.selectionStart,e=ta.selectionEnd==null?s:ta.selectionEnd;if(e>s)ta.setRangeText("",s,e,"end");else{const m=ta.value.slice(0,s).match(TOK_END);if(m)ta.setRangeText("",s-m[0].length,s,"end");}
ta.dispatchEvent(new Event("input"));}
function dirCls(n){return n==="5"?"nn":(hold?"h":"d")+n;}
const CAP_ROWS=[["立ち途中","(T)","強k","前ダッシュ","HB","(ディレイ)"],["左横移動","右横移動","左横歩き","右横歩き","微歩き","バックステップ"],["ジャスト","ホールド","RA","HD"]];const SYM_TOKS=["＞",",","+","～"];function buildPalette(){const pal=$("pal");pal.innerHTML="";const keep=e=>e.preventDefault();const symOf=t=>PAL_SYMS.find(x=>x[0]===t);const group=(cls,title)=>{const g=document.createElement("section");g.className="pg pg-"+cls;g.setAttribute("role","group");const h=document.createElement("h4");h.className="pgt";h.id="cb-pgt-"+cls;h.textContent=title;g.setAttribute("aria-labelledby",h.id);g.appendChild(h);return g;};const symBtn=([t,label,tip])=>{const b=document.createElement("button");b.type="button";b.className="wide"+({"前ダッシュ":" dshbtn","(T)":" torbtn","強k":" kkbtn","HB":" hbbtn","RA":" rabtn","HD":" hdbtn","立ち途中":" tchbtn","ジャスト":" jstbtn","ホールド":" hldbtn","(ディレイ)":" dlybtn"}[t]||(MV_KEY[t]?" smvbtn smv-"+MV_KEY[t]:""));b.dataset.tok=t;b.textContent=label;b.title=tip;b.onmousedown=keep;b.onclick=()=>insertTok(t);return b;};const gc=group("cmd","コマンド");const body=document.createElement("div");body.className="cmdbody";const dirs=document.createElement("div");dirs.className="dirs";["7","8","9","4","5","6","1","2","3"].forEach(n=>{const b=document.createElement("button");b.type="button";b.dataset.dir=n;b.setAttribute("aria-label","方向 "+n+(n==="5"?"（ニュートラル）":""));b.appendChild(cmdIcon(dirCls(n),n));b.onmousedown=keep;b.onclick=()=>insertTok(n+(hold&&n!=="5"?"^":""));dirs.appendChild(b);});const dirw=document.createElement("div");dirw.className="dirw";const dirsb=document.createElement("div");dirsb.className="dirsb";[["4","左"],["2","下"],["8","上"],["6","右"]].forEach(([n,nm])=>{const b=document.createElement("button");b.type="button";b.dataset.dirb=n;b.setAttribute("aria-label","黒い"+nm+"矢印（"+n+"^）");b.title="黒い"+nm+"矢印（入力欄には "+n+"^ と入ります）";b.appendChild(cmdIcon("h"+n,n+"^"));b.onmousedown=keep;b.onclick=()=>insertTok(n+"^");dirsb.appendChild(b);});dirw.append(dirs,dirsb);const right=document.createElement("div");right.className="cmdr";const btns=document.createElement("div");btns.className="btns";PAL_BTNS.forEach(([t,cls])=>{const b=document.createElement("button");b.type="button";b.dataset.tok=t;b.setAttribute("aria-label",t);b.title=t;b.appendChild(cmdIcon(cls,t));b.onmousedown=keep;b.onclick=()=>insertTok(t);btns.appendChild(b);});const syms=document.createElement("div");syms.className="syms";SYM_TOKS.forEach(t=>{const s=symOf(t);if(s)syms.appendChild(symBtn(s));});const hb=document.createElement("button");hb.type="button";hb.className="wide holdbtn";hb.id="cb-holdBtn";hb.textContent="ホールド";hb.title="方向をホールドにする（6^ のように入力されます）";hb.setAttribute("aria-pressed",String(hold));hb.onmousedown=keep;hb.onclick=()=>{hold= !hold;hb.setAttribute("aria-pressed",String(hold));dirs.querySelectorAll("button").forEach(x=>{const i=x.firstChild;i.className="ci ci-"+dirCls(x.dataset.dir);});};syms.appendChild(hb);right.append(btns,syms);body.append(dirw,right);gc.appendChild(body);const gp=group("cap","カプセル");CAP_ROWS.forEach((row,ri)=>{const r=document.createElement("div");r.className="caps caps"+(ri+1);row.forEach(t=>{const s=symOf(t);if(s)r.appendChild(symBtn(s));});gp.appendChild(r);});const ge=group("del","消す");const er=document.createElement("div");er.className="dels";const bk=document.createElement("button");bk.type="button";bk.className="wide";bk.id="cb-bkBtn";bk.textContent="⌫ 1つ消す";bk.onmousedown=keep;bk.onclick=backTok;const cl=document.createElement("button");cl.type="button";cl.className="wide";cl.id="cb-clrBtn";cl.textContent="全部消す";cl.onmousedown=keep;cl.onclick=()=>{$("edRecipe").value="";$("edRecipe").dispatchEvent(new Event("input"));};er.append(bk,cl);ge.appendChild(er);pal.append(gc,gp,ge);}
function updatePreview(){const pv=$("edPrev"),v=$("edRecipe").value;if(!v.trim()){pv.textContent="";return;}
const prev=iconMode;iconMode=true;renderRecipe(pv,v);iconMode=prev;}
$("edRecipe").addEventListener("input",updatePreview);function tagChip(t,on){const b=document.createElement("button");b.type="button";b.className="fchip";b.textContent=t;b.dataset.t=t;b.setAttribute("aria-pressed",String(on));b.onclick=()=>{if(edTagSet.has(t))edTagSet.delete(t);else{edTagSet.add(t);if(HIT_TAGS.includes(t))HIT_TAGS.forEach(o=>{if(o!==t)edTagSet.delete(o);});}
$("edTags").querySelectorAll(".fchip").forEach(x=>x.setAttribute("aria-pressed",String(edTagSet.has(x.dataset.t))));};return b;}
function buildTagPick(extra){const box=$("edTags");box.innerHTML="";TAG_PRESETS.filter(t=>tagForChar(t)||(extra||[]).includes(t)||edTagSet.has(t)).forEach(t=>box.appendChild(tagChip(t,edTagSet.has(t))));usedTags().concat(extra||[]).filter((t,i,a)=> !TAG_PRESETS.includes(t)&&a.indexOf(t)===i).forEach(t=>box.appendChild(tagChip(t,edTagSet.has(t))));}
function usedTags(){const out=[],add=t=>{if(typeof t==="string"&&t&& !out.includes(t))out.push(t);};Object.keys(COMBOS).forEach(id=>(COMBOS[id]||[]).forEach(r=>(r.t||[]).forEach(add)));Object.keys(userCombos).forEach(id=>(userCombos[id]||[]).forEach(u=>(u.t||[]).forEach(add)));Object.keys(edits).forEach(id=>Object.keys(edits[id]).forEach(k=>(edits[id][k].t||[]).forEach(add)));return out;}
const DEFG_KEY="tekken-combo-defgroups-v1";let defFlags=readJSON(DEFG_KEY,{});if(!defFlags||typeof defFlags!=="object"||Array.isArray(defFlags))defFlags={};
function groupTouched(cid){const hasG=o=>!!o&&typeof o==="object"&&!!o.g;if(grename[cid]&&Object.keys(grename[cid]).length)return true;if(gorders[cid]&&gorders[cid].length)return true;if((userCombos[cid]||[]).some(hasG))return true;const e=edits[cid];if(e&&Object.keys(e).some(k=>hasG(e[k])))return true;return false;}
function usesDef(cid){if(coll==="user")return true;if(ro)return false;if(typeof defFlags[cid]==="boolean")return defFlags[cid];const v=!groupTouched(cid);defFlags[cid]=v;put(DEFG_KEY,defFlags);return v;}
const GROUP_NEW="__new__";function groupChoices(cid,cur){const used=groupsOf(combosOf(cid).filter(x=>x.g)),explicit=(glist.chars&&glist.chars[cid])||[];const away=new Set(Object.keys(grename[cid]||{}).filter(k=>k&&gname(cid,k)!==k));return (usesDef(cid)?DEFAULT_GROUPS:OLD_PRESETS).filter(p=> !glist.hide.includes(p)).concat(glist.add,explicit,publishedGroupOrder(cid).filter(g=>!glist.hide.includes(g)),used,cur?[cur]:[]).filter((v,i,a)=>v&&v!=="その他"&&a.indexOf(v)===i&&(!away.has(v)||explicit.includes(v)||used.includes(v)||v===cur));}
function buildGroupPick(cur){const sel=$("edGroupSel");sel.innerHTML="";const add=(v,label)=>{const o=document.createElement("option");o.value=v;o.textContent=label;sel.appendChild(o);};if(cur==="その他")cur="";add("","その他");groupChoices(current,cur).forEach(g=>add(g,g));add(GROUP_NEW,"＋ 新しい分類を入力…");sel.value=cur;$("edGroup").value="";$("edGroup").hidden=true;$("edGroupAdd").hidden=true;syncGroupTools();}
function groupValue(){return $("edGroupSel").value===GROUP_NEW?$("edGroup").value.trim():$("edGroupSel").value;}
function syncGroupTools(){const v=$("edGroupSel").value,off= !v||v===GROUP_NEW;$("edGroupDel").disabled=off;$("edGroupRen").disabled=off;}
$("edGroupSel").addEventListener("change",()=>{const nw=$("edGroupSel").value===GROUP_NEW;$("edGroup").hidden= !nw;$("edGroupAdd").hidden= !nw;syncGroupTools();if(nw)$("edGroup").focus();});$("edGroupAdd").onclick=()=>{const v=$("edGroup").value.trim(),e=checkGroupName(v);if(e){$("edMsg").textContent=e;$("edGroup").focus();return;}
if(!GROUP_PRESETS.includes(v)&& !glist.add.includes(v))glist.add.push(v);glist.hide=glist.hide.filter(x=>x!==v);saveGlist();buildGroupPick(v);$("edMsg").textContent="「"+v+"」を分類のリストに追加しました。";};$("edGroupDel").onclick=async()=>{const v=$("edGroupSel").value;if(!v||v===GROUP_NEW)return;const cid=current,n=combosOf(cid).filter(c=>(c.g||"")===v).length;if(n){if(!(await askConfirm("「"+v+"」に入っている"+n+"件のコンボを「その他」（分類なし）に移して、この分類をプルダウンから消します。\nコンボの内容は変わりません。（一覧の上の「分類の名前の変更を元に戻す」で戻せます）","消す")))return;setGroupName(cid,v,"");}
charAddDrop(v,[current]);glist.add=glist.add.filter(x=>x!==v);if(GROUP_PRESETS.includes(v)&& !glist.hide.includes(v))glist.hide.push(v);saveGlist();buildGroupPick("");$("edMsg").textContent="分類「"+v+"」を消しました。"+(n?n+"件のコンボは「その他」に移りました。":"");if(n)renderAll();};$("edGroupRen").onclick=async()=>{const v=$("edGroupSel").value;if(!v||v===GROUP_NEW)return;const cid=current,inUse=combosOf(cid).some(c=>(c.g||"")===v);const to=await askName("分類の名前を変える","「"+v+"」の新しい名前を入力してください。"+(inUse?"\nこのキャラで「"+v+"」に入っているコンボすべてが、新しい名前になります。":""),v,"名前を変える",checkGroupName);if(to===null||to===v)return;if(inUse){if(combosOf(cid).some(c=>(c.g||"")===to)&& !(await askConfirm("「"+to+"」という分類がすでにあります。「"+v+"」のコンボを、「"+to+"」にまとめますか？","まとめる")))return;setGroupName(cid,v,to);}
listRename(v,to,inUse);buildGroupPick(to);$("edMsg").textContent="分類「"+v+"」を「"+to+"」にしました。";if(inUse)renderAll();};async function renameFromHeader(g){const cid=current;const to=await askName("分類の名前を変える","「"+g+"」の新しい名前を入力してください。\nこのキャラで「"+g+"」に入っているコンボすべてが、新しい名前になります。",g,"名前を変える",checkGroupName);if(to===null||to===g)return;const merge=combosOf(cid).some(c=>(c.g||"")===to);if(merge&& !(await askConfirm("「"+to+"」という分類がすでにあります。「"+g+"」のコンボを、「"+to+"」にまとめますか？","まとめる")))return;const snap=snapG();setGroupName(cid,g,to);renderAll();showToast("分類「"+g+"」を「"+to+"」に"+(merge?"まとめました":"変えました"),()=>{restoreG(snap);renderAll();});}
$("grResetBtn").onclick=async()=>{const cid=current;if(!grename[cid])return;if(!(await askConfirm("このキャラの分類の名前の変更（"+Object.keys(grename[cid]).length+"件）を、すべて元の名前に戻します。","元に戻す")))return;const snap=snapG();delete grename[cid];saveGren();if(okGren[cid]!==undefined){delete okGren[cid];saveOkGren();}view.g="";renderAll();showToast("分類の名前の変更を元に戻しました",()=>{restoreG(snap);renderAll();});};function askName(title,msg,initial,okLabel,check){return new Promise(resolve=>{const d=$("grDlg"),inp=$("grInput"),err=$("grErr");$("grTitle").textContent=title;$("grMsg").textContent=msg;$("grOk").textContent=okLabel||"決定";inp.value=initial||"";err.textContent="";let ans=null,fin=false;const done=()=>{if(fin)return;fin=true;d.removeEventListener("close",done);resolve(ans);};d.addEventListener("close",done);const go=()=>{const v=inp.value.trim(),e=check?check(v):"";if(e){err.textContent=e;inp.focus();return;}ans=v;closeDlg(d);done();};$("grOk").onclick=go;$("grNo").onclick=()=>{ans=null;closeDlg(d);done();};inp.onkeydown=ev=>{if(ev.key==="Enter"){ev.preventDefault();go();}};openDlg(d);inp.focus();inp.select();});}
const catDlg=$("catDlg"),catSel=new Set();let catSelMode=false,catUndo=null;const allCids=()=>Object.keys(COMBOS).concat(Object.keys(userCombos).filter(id=> !(id in COMBOS))).filter(hasChar);const catCids=()=>(ui.catAll?allCids():[current]);const charsWithGroup=v=>catCids().filter(cid=>combosOf(cid).some(c=>(c.g||"その他")===v)||publishedGroupOrder(cid).includes(v));const comboLabel=c=>holdDisplay(c.n||c.c||"コンボ");function catMsg(text,err){const m=$("catMsg");m.className=err?"msg err":"msg";m.textContent=text||"";}
function catSetUndo(fn){catUndo=fn;$("catUndo").hidden= !fn;}
function catRows(){const cids=catCids(),map=new Map();const row=g=>{if(!map.has(g))map.set(g,{n:0,by:new Map()});return map.get(g);};cids.forEach(cid=>groupOrder(cid).forEach(g=>{if(g!=="その他")row(g);}));cids.forEach(cid=>combosOf(cid).forEach(c=>{const r=row(c.g||"その他");r.n++;r.by.set(cid,(r.by.get(cid)||0)+1);}));cids.forEach(cid=>groupChoices(cid).forEach(g=>row(g)));const out=[...map.entries()].filter(([g])=>g!=="その他");if(map.has("その他"))out.push(["その他",map.get("その他")]);return out;}
function catRender(){const all= !!ui.catAll,name=charOf(current)?charOf(current).name:"";$("catOne").textContent="このキャラだけ（"+name+"）";$("catOne").setAttribute("aria-pressed",String(!all));$("catAll").setAttribute("aria-pressed",String(all));$("catNote").textContent=all?"全キャラ共通：名前を変える・消すが、その分類を使っている全キャラに効きます（キャラごとにやり直さなくて済みます）。分類を追加すると、全キャラのコンボ編集の分類リストに出ます。「＋」で今開いているキャラの分類に追加できます。":name+"のコンボの分類を追加・編集します。名前を変える・消すは、"+name+"のコンボだけに効きます。";if(all&&catSelMode){catSelMode=false;catSel.clear();}
$("catSelBtn").disabled=all;$("catSelBtn").title=all?"コンボの選択削除は「このキャラだけ」で使えます":"コンボを選んで、まとめて削除します";$("catSelBtn").setAttribute("aria-pressed",String(catSelMode));$("catBulk").hidden= !catSelMode;const ul=$("catList");ul.textContent="";const mine=combosOf(current);const ids=new Set(mine.map(c=>c.id));[...catSel].forEach(id=>{if(!ids.has(id))catSel.delete(id);});const rowsAll=catRows();rowsAll.forEach(([g,r],i)=>{const li=document.createElement("li");li.className="catrow"+(all?" catall":"");li.dataset.g=g;const hd=document.createElement("div");hd.className="cathd";const here= !all?mine.filter(c=>(c.g||"その他")===g):[];if(catSelMode&&here.length){const gc=document.createElement("input");gc.type="checkbox";gc.className="catgpick";gc.setAttribute("aria-label","「"+g+"」のコンボをすべて選ぶ");gc.checked=here.every(c=>catSel.has(c.id));gc.onchange=()=>{here.forEach(c=>{if(gc.checked)catSel.add(c.id);else catSel.delete(c.id);});catRender();};hd.appendChild(gc);}
const nm=document.createElement("span");nm.className="catnm";nm.textContent=g;const cn=document.createElement("span");cn.className="catn";cn.textContent=r.n+"件"+(all&&r.by.size?"（"+[...r.by.entries()].map(([cid,n])=>(charOf(cid)?charOf(cid).name:cid)+" "+n).join("・")+"）":"");hd.append(nm,cn);if(g!=="その他"&&!all){const gr=document.createElement("button");gr.type="button";gr.className="ggrip";gr.innerHTML=GRIP_SVG;gr.title="ドラッグして分類を並べ替え";gr.setAttribute("aria-label","分類「"+g+"」をドラッグして並べ替える");gr.addEventListener("contextmenu",e=>e.preventDefault());gr.addEventListener("pointerdown",e=>catDrag(e,li,g,gr));hd.insertBefore(gr,hd.firstChild);const pv=rowsAll[i-1],nx=rowsAll[i+1];[["▲",-1,pv,false,"上へ"],["▼",1,nx&&nx[0]!=="その他"?nx:null,true,"下へ"]].forEach(([ch,dir,ref,after,tx])=>{const mb=document.createElement("button");mb.type="button";mb.className="gtool catmv";mb.textContent=ch;mb.disabled=!ref;mb.setAttribute("aria-label","分類「"+g+"」を"+tx+"動かす");mb.title="分類を"+tx+"動かす";mb.onclick=()=>catMove(g,ref[0],after);hd.appendChild(mb);});}if(g!=="その他"){const rn=document.createElement("button");rn.type="button";rn.className="gtool catren";rn.textContent="✏️";rn.setAttribute("aria-label","分類「"+g+"」の名前を変える");rn.title="名前を変える";rn.onclick=()=>catRename(g);const dl=document.createElement("button");dl.type="button";dl.className="gtool catdel";dl.textContent="✖";dl.setAttribute("aria-label","分類「"+g+"」を消す");dl.title="分類を消す（使っているコンボは「その他」に移ります）";dl.onclick=()=>catDelete(g);if(all)hd.append(catPlusButton(g,name));hd.append(rn,dl);}
li.appendChild(hd);if(catSelMode&&here.length){const cu=document.createElement("ul");cu.className="catcombos";here.forEach(c=>{const ci=document.createElement("li");ci.dataset.id=c.id;const lb=document.createElement("label");const cb=document.createElement("input");cb.type="checkbox";cb.checked=catSel.has(c.id);cb.onchange=()=>{if(cb.checked)catSel.add(c.id);else catSel.delete(c.id);catRender();};const no=numMap.get(c.id),sp=document.createElement("span");sp.className="catcn";sp.textContent=(no?"No."+no+" ":"")+comboLabel(c)+(isArch(c)?"（過去のコンボ）":"");lb.append(cb,sp);ci.appendChild(lb);cu.appendChild(ci);});li.appendChild(cu);}
ul.appendChild(li);});catOthersRender(ul);const n=catSel.size;$("catCnt").textContent=n+"件選択中";$("catSelDel").disabled= !n;$("catSelDel").textContent=n?"選んだ"+n+"件を削除":"削除";$("catSelNone").disabled= !n;$("catSelAll").disabled= !mine.length||n===mine.length;}
/* 他のキャラで使われている分類を「＋」でこのキャラの分類に追加する（このキャラの分類だけに効く） */
function catOthers(){const mineNames=new Set(catRows().map(([g])=>g)),map=new Map();allCids().filter(cid=>cid!==current).forEach(cid=>{combosOf(cid).forEach(c=>{const g=c.g||"その他";if(g==="その他"||mineNames.has(g))return;if(!map.has(g))map.set(g,{n:0,by:new Map()});const r=map.get(g);r.n++;r.by.set(cid,(r.by.get(cid)||0)+1);});});return [...map.entries()].sort((a,b)=>b[1].by.size-a[1].by.size||b[1].n-a[1].n||(a[0]<b[0]?-1:1));}
function catOthersRender(ul){if(ui.catAll||catSelMode)return;const rows=catOthers();if(!rows.length)return;const name=charOf(current)?charOf(current).name:"";const sep=document.createElement("li");sep.className="catsep";sep.textContent="他のキャラで使われている分類（「＋」で"+name+"の分類に追加）";ul.appendChild(sep);rows.forEach(([g,r])=>{const li=document.createElement("li");li.className="catrow catother";li.dataset.g=g;li.dataset.other="1";const hd=document.createElement("div");hd.className="cathd";const nm=document.createElement("span");nm.className="catnm";nm.textContent=g;const cn=document.createElement("span");cn.className="catn";const names=[...r.by.keys()].map(cid=>charOf(cid)?charOf(cid).name:cid);cn.textContent=r.by.size+"キャラ・"+r.n+"件（"+names.slice(0,4).join("・")+(names.length>4?" ほか":"")+"）";const pl=catPlusButton(g,name);hd.append(nm,cn,pl);li.appendChild(hd);ul.appendChild(li);});}
function catPlusButton(g,name){const pl=document.createElement("button");pl.type="button";pl.className="gtool catplus";pl.textContent="＋";pl.disabled=ro||!canStore||groupOrder(current).includes(g);pl.setAttribute("aria-label","分類「"+g+"」を"+name+"に追加"+(pl.disabled?"（追加済みまたは編集不可）":""));pl.title=pl.disabled?"追加済みまたは編集不可":name+"の分類に追加";const cid=current,collection=coll,role=ROLE,epoch=comboEpoch;pl.onclick=()=>{if(moveContextOK(cid,collection,role,epoch))catPlus(g);};return pl;}
function catPlus(g){const cid=current;if(!cid||ro||!canStore||!g||g==="その他")return;if(groupOrder(cid).includes(g)){catMsg("「"+g+"」は、このキャラにすでにあります。",true);return;}const before=glist,next=JSON.parse(JSON.stringify(glist));next.chars=next.chars||{};const a=next.chars[cid]=next.chars[cid]||[];if(!a.includes(g))a.push(g);try{localStorage.setItem(GLIST_KEY,JSON.stringify(next));}catch(_){warnNoStore();catMsg("分類を保存できませんでした。ブラウザの保存設定をご確認ください。",true);return;}glist=next;renderAll();catRender();const nm=charOf(cid)?charOf(cid).name:"",collection=coll,role=ROLE,epoch=comboEpoch,sig=JSON.stringify(next);catMsg("分類「"+g+"」を"+nm+"の分類に追加しました（他のキャラには影響しません）。");catSetUndo(()=>{if(!moveContextOK(cid,collection,role,epoch)||JSON.stringify(glist)!==sig){catMsg("別の変更があるため元に戻せませんでした。",true);return false;}try{localStorage.setItem(GLIST_KEY,JSON.stringify(before));}catch(_){warnNoStore();catMsg("元に戻せませんでした。",true);return false;}glist=before;renderAll();catRender();});}
function catOpen(){catSelMode=false;catSel.clear();catSetUndo(null);catMsg("");$("catNewIn").value="";catRender();openDlg(catDlg);}
catDlg.addEventListener("close",()=>{catSelMode=false;catSel.clear();catSetUndo(null);catMsg("");});$("catBtn").onclick=catOpen;$("collAdmin").onclick=()=>switchColl("admin");$("collUser").onclick=()=>switchColl("user");collSync();$("catClose").onclick=()=>closeDlg(catDlg);$("catOne").onclick=()=>{setUi({catAll:undefined});catSetUndo(null);catMsg("");catRender();};$("catAll").onclick=()=>{setUi({catAll:true});catSetUndo(null);catMsg("");catRender();};$("catUndo").onclick=()=>{const f=catUndo;catSetUndo(null);if(f&&f()!==false)catMsg("元に戻しました。");};async function catRename(v){const cids=charsWithGroup(v),inUse=cids.length>0,all= !!ui.catAll;const to=await askName("分類の名前を変える","「"+v+"」の新しい名前を入力してください。"+(inUse?(all?"\n全キャラ共通："+cids.length+"人のキャラで「"+v+"」に入っているコンボすべてが、新しい名前になります。":"\nこのキャラで「"+v+"」に入っているコンボすべてが、新しい名前になります。"):""),v,"名前を変える",checkGroupName);if(to===null||to===v)return;const merge=cids.filter(cid=>combosOf(cid).some(c=>(c.g||"その他")===to));if(merge.length&& !(await askConfirm("「"+to+"」という分類がすでに"+(all?"あるキャラ（"+merge.length+"人）がいます。そのキャラでは":"あります。")+"「"+v+"」のコンボを、「"+to+"」にまとめますか？","まとめる")))return;const snap=snapG();cids.forEach(cid=>setGroupName(cid,v,to));listRename(v,to,inUse);renderAll();catRender();catMsg("分類「"+v+"」を「"+to+"」にしました"+(all&&inUse?"（"+cids.length+"人のキャラ）":"")+"。");catSetUndo(()=>{restoreG(snap);renderAll();catRender();});}
async function catDelete(v){const cids=charsWithGroup(v),all= !!ui.catAll;const n=cids.reduce((a,cid)=>a+combosOf(cid).filter(c=>(c.g||"その他")===v).length,0);if(n&& !(await askConfirm("「"+v+"」に入っている"+n+"件のコンボを「その他」（分類なし）に移して、この分類を消します。"+(all?"\n全キャラ共通："+cids.length+"人のキャラが対象です。":"")+"\nコンボの内容は変わりません。（この画面の「直前の操作を元に戻す」で戻せます）","消す")))return;const snap=snapG();cids.forEach(cid=>setGroupName(cid,v,""));charAddDrop(v,all?null:[current]);glist.add=glist.add.filter(x=>x!==v);if(GROUP_PRESETS.includes(v)&& !glist.hide.includes(v))glist.hide.push(v);saveGlist();renderAll();catRender();catMsg("分類「"+v+"」を消しました。"+(n?n+"件のコンボは「その他」に移りました。":""));catSetUndo(()=>{restoreG(snap);renderAll();catRender();});}
function catMove(g,refG,after){const cid=current,prev=gorders[cid]?gorders[cid].slice():null;if(!moveGroup(g,refG,after))return;renderAll();catRender();catMsg("分類「"+g+"」を"+(after?"下":"上")+"へ動かしました（コンボ一覧の分類の並びも変わります）。");catSetUndo(()=>{undoGroupMove(cid,prev);catRender();});}
function catDrag(e,li,g,grip){if(e.button>0)return;e.preventDefault();const ul=$("catList"),dlg=catDlg;let tgt=null,after=false,y=e.clientY,raf=0;try{grip.setPointerCapture(e.pointerId);}catch(_){}
li.classList.add("dragging");ul.classList.add("dnd");const rows=()=>[...ul.querySelectorAll(".catrow")].filter(x=>x!==li&&x.dataset.g!=="その他");
const clear=()=>ul.querySelectorAll(".dropb,.dropa").forEach(x=>x.classList.remove("dropb","dropa"));
const calc=()=>{clear();tgt=null;const L=rows();if(!L.length)return;for(const r of L){const b=r.getBoundingClientRect();if(y<b.top+b.height/2){tgt=r;after=false;break;}}if(!tgt){tgt=L[L.length-1];after=true;}tgt.classList.add(after?"dropa":"dropb");};
const tick=()=>{raf=0;const b=dlg.getBoundingClientRect();let d=0;if(y<b.top+50)d=-14;else if(y>b.bottom-50)d=14;if(d){dlg.scrollTop+=d;calc();raf=requestAnimationFrame(tick);}};
const mv=ev=>{y=ev.clientY;calc();if(!raf)raf=requestAnimationFrame(tick);};
const end=ev=>{grip.removeEventListener("pointermove",mv);grip.removeEventListener("pointerup",end);grip.removeEventListener("pointercancel",end);if(raf)cancelAnimationFrame(raf);clear();li.classList.remove("dragging");ul.classList.remove("dnd");if(ev.type==="pointerup"&&tgt)catMove(g,tgt.dataset.g,after);};
grip.addEventListener("pointermove",mv);grip.addEventListener("pointerup",end);grip.addEventListener("pointercancel",end);}
function catAdd(){const v=$("catNewIn").value.trim(),e=checkGroupName(v);if(e){catMsg(e,true);$("catNewIn").focus();return;}
if(catRows().some(([g])=>g===v)){catMsg("「"+v+"」という分類は、すでにあります。",true);$("catNewIn").focus();return;}
const snap=snapG();if(!GROUP_PRESETS.includes(v)&& !glist.add.includes(v))glist.add.push(v);glist.hide=glist.hide.filter(x=>x!==v);saveGlist();$("catNewIn").value="";renderAll();catRender();catMsg("分類「"+v+"」を追加しました（全キャラのコンボ一覧とコンボ編集の分類リストに出ます）。");catSetUndo(()=>{restoreG(snap);renderAll();catRender();});}
$("catNewBtn").onclick=catAdd;$("catNewIn").onkeydown=ev=>{if(ev.key==="Enter"){ev.preventDefault();catAdd();}};$("catSelBtn").onclick=()=>{if(ui.catAll)return;catSelMode= !catSelMode;if(!catSelMode)catSel.clear();catRender();};$("catSelEnd").onclick=()=>{catSelMode=false;catSel.clear();catRender();};$("catSelAll").onclick=()=>{combosOf(current).forEach(c=>catSel.add(c.id));catRender();};$("catSelNone").onclick=()=>{catSel.clear();catRender();};$("catSelDel").onclick=async()=>{const n=catSel.size;if(!n)return;if(!(await askConfirm(charOf(current).name+"のコンボ"+n+"件を削除します。\n（自作コンボはメモも消えます。収録コンボは、この画面の「直前の操作を元に戻す」で復元できます）\nよろしいですか？","削除する")))return;const snap=deleteCombos([...catSel],true);catSel.clear();catRender();catMsg("コンボを"+n+"件削除しました。");if(snap)catSetUndo(()=>{undoDelete(snap);catRender();});};function edTagX(){const x=document.createElement("button");x.type="button";x.className="edtagx";x.textContent="×";x.title="「書き換え済み」の目印を消す";x.setAttribute("aria-label","「書き換え済み」の目印を消す");x.onclick=ev=>{ev.stopPropagation();setUi({noEdTag:true});renderAll();showToast("「書き換え済み」の目印を消しました（「書き出し・読み込み」の「表示と更新の設定」でまた出せます）",()=>{setUi({noEdTag:undefined});renderAll();});};return x;}
$("edResetX").onclick=()=>{setUi({noEdBtn:true});renderAll();showToast("「書き換えた〇件を元の内容に戻す」ボタンを消しました（「書き出し・読み込み」の「表示と更新の設定」でまた出せます）",()=>{setUi({noEdBtn:undefined});renderAll();});};let vidLast="";const vidList=()=>scopeOf(current).filter(c=>hasVid(current,c));function updateVidBar(){const bar=$("vidBar"),L=vidList();if(!L.length){bar.hidden=true;return;}
bar.hidden=false;$("vidCnt").textContent=L.length+"件";const box=$("vidLinks");box.innerHTML="";L.forEach(c=>{const b=document.createElement("button");b.type="button";b.className="vlink";b.dataset.id=c.id;const no=numMap.get(c.id),dm=c.d!=null&&String(c.d)!==""?String(c.d):"";b.setAttribute("aria-label",(no?"No."+no+" ":"")+holdDisplay(c.n||"コンボ")+" の動画つきコンボへ移動");b.title="このコンボの動画へ移動";const sn=document.createElement("span");sn.className="vno";sn.textContent=no?"No."+no:"";const nm=document.createElement("span");nm.className="vn";nm.textContent=holdDisplay(c.n||c.c||"コンボ");const dd=document.createElement("span");dd.className="vd";dd.textContent=dm?dm+"ダメージ":"";b.appendChild(sn);b.appendChild(nm);b.appendChild(dd);box.appendChild(b);});}
function jumpTo(id){if(dirty)renderAll();const cid=current,q=()=>$("list").querySelector('.combo[data-id="'+id+'"]');let el=q();if(!el){const c=scopeOf(cid).find(x=>x.id===id);if(!c)return false;const g=c.g||"その他";let ch=false;if($("q").value){$("q").value="";ch=true;}
if(view.g&&view.g!==g){view.g="";ch=true;}
if(view.mv&& !view.mv.ids.has(id)){view.mv=null;ch=true;}
if(view.tag){view.tag="";ch=true;}
if(!lvPass(c)){view.lv="";ch=true;}if(!mkPass(cid,c)){view.mk="";ch=true;}
if(stOn&&view.st!==ST_ALL&&view.st!==stG(g)&& !(view.st===ST_REC&&isRec(c))&& !stParts(c.n).some(p=>stId(g,stKey(p))===view.st)){view.st=stId(g,stKey(stParts(c.n)[0]));ch=true;}
if(collapsed.has(g)){collapsed.delete(g);ch=true;}
if(ch)renderAll();el=q();}
if(!el)return false;setCompactCard(el,true);vidLast=id;const calm=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;el.scrollIntoView({block:"center",behavior:calm?"auto":"smooth"});el.classList.remove("vflash");void el.offsetWidth;el.classList.add("vflash");clearTimeout(el._vt);el._vt=setTimeout(()=>el.classList.remove("vflash"),1800);const pb=el.querySelector(".btn.vid");if(pb){try{pb.focus({preventScroll:true});}catch(_){}}
return true;}
$("vidLinks").addEventListener("click",e=>{const b=e.target.closest?e.target.closest("button.vlink"):null;if(b)jumpTo(b.dataset.id);});$("vidNext").onclick=()=>{const L=vidList();if(!L.length)return;const i=L.findIndex(c=>c.id===vidLast);jumpTo(L[(i+1)%L.length].id);};function buildAvPick(cur){const sel=$("edAv");sel.innerHTML="";const add=(v,t)=>{const o=document.createElement("option");o.value=v;o.textContent=t;sel.appendChild(o);};add("","アーカイブ無し（最新版での可否は個別確認）");const list=pastVersions();list.forEach(x=>add(x.v,verLabel(x.v)+" まで可能"));if(cur&& !list.some(x=>x.v===cur))add(cur,verLabel(cur)+" まで可能");sel.value=cur||"";}
function archToast(name,was,now){if((was||"")===(now||""))return;const nm="「"+(name||"コンボ")+"」";if(now)showToast(nm+"を過去バージョンでのコンボ（"+verLabel(now)+"まで可能）にしました");else showToast(nm+"をアーカイブ無しに戻しました");}
let moveOptions=[],moveRequested=false;
function moveContextOK(cid,collection,role,epoch){return shown&&!ro&&current===cid&&coll===collection&&ROLE===role&&comboEpoch===epoch;}
function starterMoveTargets(cid,source){
 if(!source||!source.user)return[];
 const candidates=combosOf(cid).concat(coll==="user"?(COMBOS[cid]||[]):[]);
 const oldG=source.g||"その他",oldN=stKey(source.n),version=source.av||"",out=new Map();
 for(const row of candidates){if((row.av||"")!==version)continue;const g=row.g||"その他";
  for(const n of stParts(row.n)){if(!n||n==="（名前なし）"||n.length>60||g.length>20)continue;const k=stKey(n);if(!k||(g===oldG&&k===oldN))continue;
   const id=stId(g,k);if(!out.has(id))out.set(id,{id,n,g});
  }
 }
 // The visible current-version 0-count categories have no starter row yet.
 // A group-only destination preserves the source name (and all recipe fields).
 const populated=new Set(combosOf(cid).filter(row=>version?(row.av||"")===version:!isArch(row)).map(row=>row.g||"その他"));
 for(const g of groupOrder(cid)){
  if(!g||g.length>20||g===oldG||populated.has(g))continue;
  const id=stG(g);out.set(id,{id,n:source.n||"",g,groupOnly:true});
 }
 return [...out.values()];
}
function resetStarterMovePicker(c){
 moveRequested=false;moveOptions=c&&c.user?starterMoveTargets(current,c):[];
 const wrap=$("edMoveWrap"),select=$("edMove");wrap.hidden=!c||!c.user;select.replaceChildren();
 const add=(v,t)=>{const o=document.createElement("option");o.value=v;o.textContent=t;select.appendChild(o);};
 add("",moveOptions.length?"移動先を選ぶ":"移動できる登録済み始動技がありません（名前は手入力できます）");
 moveOptions.forEach((x,i)=>add(String(i),x.groupOnly?x.g+" ／ 空の分類（始動技名を維持）":x.g+" ／ "+x.n));select.disabled=!moveOptions.length;select.value="";$("edSave").textContent="保存";
}
function applyStarterMove(targetId){
 if(!editAllowed()||!editing||!editing.user||!baseOf(current).some(x=>x.id===editing.id&&x.user))return false;
 const i=moveOptions.findIndex(x=>x.id===targetId);if(i<0)return false;
 const t=moveOptions[i];$("edMove").value=String(i);$("edName").value=t.n;buildGroupPick(t.g==="その他"?"":t.g);
 moveRequested=true;$("edTitle").textContent="コンボの移動先を確認";$("edSave").textContent="移動を保存";updateMvHint();return true;
}
$("edMove").onchange=()=>{const value=$("edMove").value;if(value==="")return;const t=moveOptions[Number(value)];if(t)applyStarterMove(t.id);};
function openMoveEditor(cid,id,targetId){
 if(!shown||ro||current!==cid||edDlg.open)return;
 const c=baseOf(cid).find(x=>x.id===id&&x.user);if(!c)return;
 openEditor(c);if(!editAllowed())return;moveRequested=true;$("edTitle").textContent="コンボの移動先を確認";
 $("edSave").textContent="移動を保存";if(targetId&&!applyStarterMove(targetId)){closeDlg(edDlg);return;}
 (!$("edMove").disabled?$("edMove"):$("edName")).focus();
}
function isStarterMove(f,c){return !!(moveRequested&&c&&c.user&&(String(f.n||"")!==String(c.n||"")||(f.g||"その他")!==(c.g||"その他")));}
function starterMoveOrder(cid,id,f){
 const ids=inOrder(cid,rawAll(cid)).map(x=>x.id),rest=ids.filter(x=>x!==id);
 const g=f.g||"その他",keys=new Set(stParts(f.n).map(stKey));
 const matches=new Set(baseOf(cid).filter(x=>x.id!==id&&(x.g||"その他")===g&&(x.av||"")===(f.av||"")&&stParts(x.n).some(n=>keys.has(stKey(n)))).map(x=>x.id));
 let at=-1;rest.forEach((v,i)=>{if(matches.has(v))at=i;});
 if(at<0)return;rest.splice(at+1,0,id);setOrder(cid,rest);
}
function followStarterMove(cid,id,f){
 const g=f.g||"その他";view.mv=null;view.g="";view.tag="";view.lv="";view.mk="";view.past=!!f.av;view.ver=f.av||"";clearSearch();
 collapsed.delete(g);stClosed.delete(g);if(stOn)view.st=stId(g,stKey(stParts(f.n)[0]));
 compactExpanded.add(key(cid,id,"compact-card"));renderAll();
 const el=cardById(id);if(el){el.scrollIntoView({block:"nearest"});flashMoved(id);}
}
function openEditor(c){if(!shown||ro||edDlg.open)return;editEpoch=comboEpoch;editing=c||null;resetStarterMovePicker(c);$("edTitle").textContent=c?(c.user?"コンボを編集":"収録コンボを編集"):"コンボを追加";$("edHint").hidden= !(c&& !c.user);$("edRevert").hidden= !(c&& !c.user&&c.edited);$("edName").value=c?(c.n||""):"";buildGroupPick(c?(c.g||""):(view.g||""));$("edDmg").value=c&&c.d!=null?String(c.d):"";$("edRecipe").value=c?(c.c||""):"";$("edLv").value=String(c&&c.lv?c.lv:0);$("edNote").value=c?(c.note||""):"";$("edYt").value=c?(c.yt||""):"";buildAvPick(c?(c.av||""):(view.past?(view.ver||(pastVersions()[0]||{}).v||""):""));edTagSet.clear();(c?(c.t||[]):["通常ヒット"]).forEach(t=>edTagSet.add(t));buildTagPick(c&&c.t);$("edDel").hidden= !c;$("edMsg").textContent="";updatePreview();updateMvHint();openDlg(edDlg);$("edName").focus();}
function updateMvHint(){const el=$("edMv");if(!el)return;const n=$("edName").value.trim();el.textContent="";if(!n||!starterKey(n)||!current){el.hidden=true;return;}const idx=mvGet(current,updateMvHint);const r=mvNameOf(idx,n),nm=r[0];if(!nm){el.hidden=true;return;}el.textContent=(r[1]?"技名（予想）：":"技名：")+nm;el.hidden=false;}$("edName").addEventListener("input",updateMvHint);$("addBtn").onclick=()=>openEditor(null);$("edCancel").onclick=()=>closeDlg(edDlg);$("edSave").onclick=()=>{if(!editAllowed())return;const n=$("edName").value.trim(),c=$("edRecipe").value.trim();if(!n&& !c){$("edMsg").textContent="コンボ名かコマンドのどちらかを入力してください。";return;}
const ytRaw=$("edYt").value.trim(),yt=ytCanon(ytRaw);if(ytRaw&& !yt){$("edMsg").textContent="動画のURLを読み取れませんでした。YouTubeの動画のURL（例：https://youtu.be/xxxxxxxxxxx）を貼ってください。";$("edYt").focus();return;}
const f={};const g=groupValue(),d=$("edDmg").value.trim(),lv= +$("edLv").value,note=$("edNote").value.trim();if(g)f.g=g;if(n)f.n=n;if(c)f.c=c;if(d)f.d=d;if(lv>=1&&lv<=5)f.lv=lv;const av=$("edAv").value;if(av&&VER_RE.test(av))f.av=av;if(yt)f.yt=yt;const tags=[...$("edTags").querySelectorAll(".fchip")].map(x=>x.dataset.t).filter(t=>edTagSet.has(t));if(tags.length)f.t=tags;if(note)f.note=note;if(editing&& !editing.user){const cid=current,id=editing.id,orig=origG(cid,id);const same=x=>{const o=normFields(x);if(o.t)o.t=o.t.slice().sort();return JSON.stringify(o);};if(orig&&same(f)===same(orig)){if(edits[cid]){delete edits[cid][id];if(!Object.keys(edits[cid]).length)delete edits[cid];}}else(edits[cid]=edits[cid]||{})[id]=storeFields(cid,f);saveEdits();closeDlg(edDlg);stFollow(f);renderAll();archToast(n||c,editing.av,f.av);return;}
const wasAv=editing?editing.av:"",moving=isStarterMove(f,editing);if(moving&&!(userCombos[current]||[]).some(x=>x.id===editing.id)){$("edMsg").textContent="移動元が見つかりません。画面を閉じてもう一度お試しください。";return;}const o=Object.assign({id:editing?editing.id:"u"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)},storeFields(current,f));const arr=userCombos[current]=userCombos[current]||[];if(editing){const i=arr.findIndex(x=>x.id===editing.id);if(i>=0)arr[i]=o;else arr.push(o);}else arr.push(o);saveUser();closeDlg(edDlg);if(moving){starterMoveOrder(current,o.id,f);followStarterMove(current,o.id,f);showToast("コンボを「"+(f.n||"名前なし")+"」へ移動しました");return;}stFollow(f);renderAll();archToast(n||c,wasAv,f.av);};$("edRevert").onclick=()=>{if(!editAllowed()||!editing||editing.user)return;const cid=current,id=editing.id,prev=edits[cid]&&edits[cid][id];if(!prev)return;delete edits[cid][id];if(!Object.keys(edits[cid]).length)delete edits[cid];saveEdits();closeDlg(edDlg);renderAll();showToast("元の内容に戻しました",()=>{(edits[cid]=edits[cid]||{})[id]=prev;saveEdits();if(cid===current)renderAll();else dirty=true;});};$("edDel").onclick=async()=>{if(!editAllowed()||!editing)return;const target=editing;if(!editing.user){const id=editing.id;closeDlg(edDlg);deleteCombos([id]);return;}
if(!(await askConfirm("このコンボを削除します（メモも消えます）。よろしいですか？","削除する")))return;if(!editAllowed()||editing!==target)return;userCombos[current]=(userCombos[current]||[]).filter(x=>x.id!==editing.id);if(!userCombos[current].length)delete userCombos[current];delete memos[key(current,editing.id,"memo")];saveUser();saveMemos(true);closeDlg(edDlg);renderAll();};function ioExportCode(){const m={},u={},x={},od={},ed={},go={};Object.keys(memos).forEach(k=>{const p=k.split(":");if(p.length!==3||p[2]!=="memo"|| !memos[k])return;(m[p[0]]=m[p[0]]||{})[p[1]]=memos[k];});Object.keys(userCombos).forEach(id=>{if(userCombos[id].length)u[id]=userCombos[id];});Object.keys(hiddenIds).forEach(id=>{if(hiddenIds[id].length)x[id]=hiddenIds[id];});Object.keys(orders).forEach(id=>{if(orders[id].length)od[id]=orders[id];});Object.keys(edits).forEach(id=>{if(Object.keys(edits[id]).length)ed[id]=edits[id];});Object.keys(gorders).forEach(id=>{if(gorders[id].length)go[id]=gorders[id];});const o={m,u};if(Object.keys(x).length)o.x=x;if(Object.keys(od).length)o.o=od;if(Object.keys(ed).length)o.e=ed;if(Object.keys(go).length)o.go=go;if(Object.keys(marks).length)o.k=marks;if(!Object.keys(marks).length&& !Object.keys(m).length&& !Object.keys(u).length&& !Object.keys(x).length&& !Object.keys(od).length&& !Object.keys(ed).length&& !Object.keys(go).length)return null;return"TKCB1:"+JSON.stringify(o);}
const strv=(v,n)=>(typeof v==="string"?v.slice(0,n):"");function cleanFields(x){if(!x||typeof x!=="object")return null;const o={};const g=strv(x.g,20),n=lrFix(strv(x.n,60)),c=lrFix(strv(x.c,600)),note=strv(x.note,300);const d=(typeof x.d==="number"||typeof x.d==="string")?String(x.d).slice(0,20):"";if(g)o.g=g;if(n)o.n=n;if(c)o.c=c;if(d)o.d=d;if(note)o.note=note;if(Number.isInteger(x.lv)&&x.lv>=1&&x.lv<=5)o.lv=x.lv;if(typeof x.av==="string"&&VER_RE.test(x.av))o.av=x.av;const yt=ytCanon(x.yt);if(yt)o.yt=yt;if(Array.isArray(x.t)){const t=x.t.filter(v=>typeof v==="string"&&v&&v.length<=12).slice(0,10);if(t.length)o.t=t;}
return(o.n||o.c)?o:null;}
function cleanUser(x){if(!x||typeof x!=="object"||typeof x.id!=="string"|| !/^u[a-z0-9]{3,40}$/.test(x.id))return null;const f=cleanFields(x);return f?Object.assign({id:x.id},f):null;}
function ioImportCode(raw){raw=String(raw).trim();if(/^TKCS[12]:/.test(raw))throw new Error("これは技チェックシート用のコードです。コンボ集の「書き出し」で作ったコードを貼り付けてください");if(!raw.startsWith("TKCB1:"))throw new Error("コードの形式が正しくありません");let o;try{o=JSON.parse(raw.slice(6));}catch(_){throw new Error("コードの形式が正しくありません");}
const m=o.m||{},u=o.u||{},x=(o.x&&typeof o.x==="object")?o.x:{},od=(o.o&&typeof o.o==="object")?o.o:{},ee=(o.e&&typeof o.e==="object")?o.e:{},go=(o.go&&typeof o.go==="object")?o.go:{};const ids=new Set(Object.keys(m).concat(Object.keys(u),Object.keys(x),Object.keys(od),Object.keys(ee),Object.keys(go)).filter(hasChar));const nMark=mkImport(o.k);if(!ids.size&&nMark)return{chars:0,memos:0,users:0,marks:nMark};if(!ids.size)throw new Error("読み込めるキャラのデータがありません");let nMemo=0,nUser=0;ids.forEach(id=>{const mine=[];(Array.isArray(u[id])?u[id]:[]).forEach(x=>{const c=cleanUser(x);if(c&&bakedK(id,c.id)===null&& !mine.some(y=>y.id===c.id)){if(c.n)c.n=danName(c.n);mine.push(c);}});const valid=new Set((COMBOS[id]||[]).map(r=>String(r.k)).concat(mine.map(x=>x.id)));Object.keys(memos).forEach(k=>{if(k.indexOf(id+":")===0)delete memos[k];});if(mine.length)userCombos[id]=mine;else delete userCombos[id];const builtin=new Set((COMBOS[id]||[]).map(r=>String(r.k)));const gone=(Array.isArray(x[id])?x[id]:[]).filter(v=>typeof v==="string"&&builtin.has(v));if(gone.length)hiddenIds[id]=[...new Set(gone)];else delete hiddenIds[id];delete goneIds[id];delete okOrders[id];delete okGorders[id];const eo={},esrc=(ee[id]&&typeof ee[id]==="object")?ee[id]:{};Object.keys(esrc).forEach(k=>{if(!builtin.has(k))return;const f=cleanFields(esrc[k]);if(f){if(f.n)f.n=danName(f.n);eo[k]=f;}});if(Object.keys(eo).length)edits[id]=eo;else delete edits[id];const ord=(Array.isArray(od[id])?od[id]:[]).filter((v,i,a)=>typeof v==="string"&&valid.has(v)&&a.indexOf(v)===i);if(ord.length)orders[id]=ord;else delete orders[id];const gl=(Array.isArray(go[id])?go[id]:[]).filter((v,i,a)=>typeof v==="string"&&v&&v.length<=20&&a.indexOf(v)===i).slice(0,40);if(gl.length)gorders[id]=gl;else delete gorders[id];nUser+=mine.length;const mm=(m[id]&&typeof m[id]==="object")?m[id]:{};Object.keys(mm).forEach(i0=>{const t=mm[i0],i=bakedK(id,i0)||i0;if(valid.has(i)&&typeof t==="string"&&t){memos[id+":"+i+":memo"]=t.slice(0,1000);nMemo++;}});});return{chars:ids.size,memos:nMemo,users:nUser,marks:nMark};}
const ioDlg=$("ioDlg"),ioText=$("ioText"),ioMsg=$("ioMsg");async function ioCopy(code){ioText.value=code;let ok=false;try{await navigator.clipboard.writeText(code);ok=true;}catch(_){}
if(!ok){ioText.focus();ioText.select();try{ioText.setSelectionRange(0,ioText.value.length);}catch(_){}}
ioMsg.className="msg";ioMsg.textContent=ok?"コピーしました。移したい側の「読み込む」に貼り付けてください。":"コードを選択しました。コピーしてお使いください。";}
function storeInfo(){const sum=o=>Object.keys(o).reduce((a,id)=>a+(Array.isArray(o[id])?o[id].length:0),0);const parts=[];const ed=Object.keys(edits).reduce((a,cid)=>a+editedIds(cid).length,0),us=sum(userCombos),de=sum(hiddenIds),od=Object.keys(orders).length,go=Object.keys(gorders).length,me=Object.keys(memos).filter(k=>memos[k]).length;if(ed)parts.push("書き換えた付属コンボ "+ed+"件");if(us)parts.push("自作コンボ "+us+"件");if(de)parts.push("削除した付属コンボ "+de+"件");if(od)parts.push("並び順を変えたキャラ "+od+"人");if(go)parts.push("分類の並びを変えたキャラ "+go+"人");const gr=Object.keys(grename).length,gla=glist.add.length+glist.hide.length+Object.values(glist.chars||{}).reduce((a,x)=>a+x.length,0);if(gr)parts.push("分類の名前を変えたキャラ "+gr+"人");if(gla)parts.push("分類のリストの変更 "+gla+"件");if(me)parts.push("メモ "+me+"件");return parts;}
function refreshStore(){const parts=storeInfo();$("stInfo").textContent=parts.length?"全キャラ合計："+parts.join("・")+"。付属データの最新の内容の上に、これらが重なって表示されています（新しいビルドで付属データ側が更新されたコンボは、書き換えを外して新しい内容にし、外した書き換えは下の「控え」に残します。それ以外の書き換え・削除・並び順は、そのまま引き継ぎます）。":"書き換え・自作・削除・並び替え・メモの保存データはありません。コンボ集は、ファイルに入っている付属データそのままの内容です。";$("stReset").hidden= !parts.length;}
$("stReset").onclick=async()=>{const parts=storeInfo();if(!parts.length)return;if(!(await askConfirm("全キャラ分の保存データ（"+parts.join("・")+"）を消して、ファイルに入っている付属データそのままの表示に戻します。\n自作コンボとメモも消えます。残したいときは、先に「書き出す」でコードを控えてください。\n（このあと画面の下に出る「元に戻す」で、取り消せます）\nよろしいですか？"+(readBackups().length?"\n（下の「控え」は消えません。控えは、そちらから消せます）":""),"すべて消す")))return;const prev=JSON.parse(JSON.stringify({memos,userCombos,hiddenIds,goneIds,okOrders,orders,gorders,okGorders,edits,grename,okGren,glist}));memos={};userCombos={};hiddenIds={};goneIds={};okOrders={};orders={};gorders={};okGorders={};edits={};grename={};okGren={};glist={add:[],hide:[]};saveAllStores();sel.clear();closeDlg(ioDlg);renderAll();showToast("このブラウザのコンボの保存データを消しました",()=>{({memos,userCombos,hiddenIds,goneIds,okOrders,orders,gorders,okGorders,edits,grename,okGren,glist}=prev);saveAllStores();sel.clear();renderAll();});};function uiSync(){$("uiEdTag").checked= !ui.noEdTag;$("uiEdBtn").checked= !ui.noEdBtn;bkSync();}
$("uiEdTag").onchange=e=>{setUi({noEdTag:e.target.checked?undefined:true});renderAll();};$("uiEdBtn").onchange=e=>{setUi({noEdBtn:e.target.checked?undefined:true});renderAll();};const p2=n=>String(n).padStart(2,"0");const fmtAt=at=>{if(!at)return"日時不明";const d=new Date(at);return d.getFullYear()+"/"+p2(d.getMonth()+1)+"/"+p2(d.getDate())+" "+p2(d.getHours())+":"+p2(d.getMinutes());};const genText=g=>layerText(layerCounts(g.layers))||"そのほかの保存内容";function bkSync(){const list=readBackups(),ul=$("bkList");$("bkBox").hidden= !list.length;ul.textContent="";if(!list.length)return;$("bkInfo").textContent="新しいビルドで付属コンボが更新されたため外した書き換えと、「戻す」前の内容を、新しい順に最大"+BAK_MAX+"件まで残しています。「戻す」と、外した書き換えがいまの内容に加わります（同じコンボは、控えの書き換えが優先。「戻す前の内容」は、その時点の内容に入れ替わります）。いまの内容は、新しい控えとして残ります。";list.forEach(g=>{const li=document.createElement("li");li.className="bkrow";li.dataset.gid=g.id;const tx=document.createElement("div");tx.className="bktx";const b=document.createElement("b");b.textContent=fmtAt(g.at);const k=document.createElement("span");k.textContent="　"+(g.kind==="restore"?"戻す前の内容":"付属コンボの更新で外した書き換え");const sm=document.createElement("small");sm.textContent=genText(g);tx.append(b,k,sm);const bt=document.createElement("div");bt.className="bkbt";const go=document.createElement("button");go.type="button";go.className="bkgo";go.textContent="戻す";const dl=document.createElement("button");dl.type="button";dl.className="bkdel danger";dl.textContent="消す";go.onclick=()=>{const r=restoreGen(g.id);if(!r){ioMsg.className="msg err";ioMsg.textContent="戻せませんでした（控えを残す場所が足りません。いらない控えを消してから、もう一度お試しください）。";bkSync();return;}
sel.clear();renderAll();refreshStore();uiSync();ioMsg.className="msg";ioMsg.textContent=fmtAt(g.at)+" の内容（"+genText(g)+"）に戻しました。"+(r.saved?"戻す前の内容は、新しい控えとして残してあります。":"");};dl.onclick=async()=>{if(!(await askConfirm("この控え（"+fmtAt(g.at)+"・"+genText(g)+"）を消します。消した控えは戻せません。\nよろしいですか？","消す")))return;const ok=deleteGen(g.id);bkSync();ioMsg.className=ok?"msg":"msg err";ioMsg.textContent=ok?"控えを1件消しました。":"控えを消せませんでした。";};bt.append(go,dl);li.append(tx,bt);ul.appendChild(li);});}
$("bkAll").onclick=async()=>{const n=readBackups().length;if(!n)return;if(!(await askConfirm("控え"+n+"件をすべて消します。消した控えは戻せません。\nよろしいですか？","すべて消す")))return;const ok=clearBackups();bkSync();ioMsg.className=ok?"msg":"msg err";ioMsg.textContent=ok?"控えをすべて消しました。":"控えを消せませんでした。";};const PUB_DEF={repo:"gguntama-mk2/gguntama-mk2.github.io",branch:"main"};const PUB_REPO_RE= /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/,PUB_BRANCH_RE= /^[A-Za-z0-9_./-]{1,100}$/,PUB_TOKEN_RE= /^[A-Za-z0-9_-]{20,300}$/;function pubCfg(){const o=readJSON(PUB_KEY,{});return{repo:strv(o.repo,100),branch:strv(o.branch,100),token:strv(o.token,300)};}
function pubSync(){const c=pubCfg();$("pubRepo").value=c.repo||PUB_DEF.repo;$("pubBranch").value=c.branch||PUB_DEF.branch;$("pubTok").value="";$("pubTok").placeholder=c.token?"（保存済み。変えるときだけ入力）":"github_pat_…";$("pubSet").open= !c.token;const pend=storeInfo().filter(x=> !/^(メモ|分類のリストの変更)/.test(x));$("pubInfo").textContent=(liveRev?"公開済みのデータ：第"+liveRev+"版"+(liveAt&&Date.parse(liveAt)?"（"+fmtAt(Date.parse(liveAt))+"）":"")+"。":"まだ公開していません（ファイルに入っている収録データのままです）。")
+(pend.length?"公開していないこの端末の変更："+pend.join("・")+"。":"公開していないこの端末の変更はありません。");}
$("pubSave").onclick=()=>{const m=$("pubSetMsg"),old=pubCfg(),repo=$("pubRepo").value.trim(),branch=$("pubBranch").value.trim(),tok=$("pubTok").value.trim()||old.token;const bad=t=>{m.className="msg err";m.textContent=t;};if(!PUB_REPO_RE.test(repo))return bad("リポジトリは「所有者/名前」の形で入力してください。");if(!PUB_BRANCH_RE.test(branch))return bad("ブランチの名前が正しくありません。");if(!tok)return bad("アクセストークンを入力してください。");if(!PUB_TOKEN_RE.test(tok))return bad("アクセストークンの形が正しくありません（コピーしたときに、前後の文字が入っていないか確認してください）。");put(PUB_KEY,{repo,branch,token:tok});$("pubTok").value="";$("pubTok").placeholder="（保存済み。変えるときだけ入力）";m.className="msg";m.textContent="保存しました（トークンはこのブラウザの中にだけ残ります）。";pubSync();m.textContent="保存しました（トークンはこのブラウザの中にだけ残ります）。";};$("pubClear").onclick=async()=>{if(!pubCfg().token&& !localStorage.getItem(PUB_KEY))return;if(!(await askConfirm("公開の設定（リポジトリ・ブランチ・アクセストークン）を、このブラウザから消します。\nGitHub 側のトークンは、GitHub の設定画面で削除してください。","消す")))return;try{localStorage.removeItem(PUB_KEY);}catch(_){}
pubSync();const m=$("pubSetMsg");m.className="msg";m.textContent="消しました。";};const b64dec=t=>{const bin=atob(String(t).replace(/\s/g,"")),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new TextDecoder("utf-8").decode(u);};const b64enc=t=>{const u=new TextEncoder().encode(t);let bin="";for(let i=0;i<u.length;i+=0x8000)bin+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(bin);};async function ghReq(cfg,method,sub,body,accept){try{const url="https://api.github.com/repos/"+cfg.repo+sub+(method==="GET"?(sub.indexOf("?")<0?"?":"&")+"_="+Date.now():"");return await fetch(url,{method,headers:Object.assign({"Authorization":"Bearer "+cfg.token,"Accept":accept||"application/vnd.github+json"},body?{"Content-Type":"application/json"}:{}),body:body?JSON.stringify(body):undefined});}catch(_){throw new Error("GitHub につながりません。ネットワークを確認してから、もう一度お試しください。");}}
const ghErr=s=>s===401?"アクセストークンが正しくないか、期限が切れています。新しいトークンを作って、「公開の設定」に保存し直してください。":s===403?"このトークンでは書き込めません（対象のリポジトリと、Contents の「Read and write」の権限を確認してください）。短い間に何度も試したときの回数制限のこともあります。":s===404?"リポジトリが見つかりません。名前・ブランチと、トークンの対象リポジトリを確認してください。":(s===409||s===422)?"公開しようとしている間に、サイトのデータが他で更新されました。もう一度「サイトに公開する」を押してください（最新の内容を読み込み直します）。":"GitHub からエラーが返りました（"+s+"）。しばらくしてからもう一度お試しください。";async function ghGetFile(cfg){const sub="/contents/"+LIVE_URL+"?ref="+encodeURIComponent(cfg.branch);const r=await ghReq(cfg,"GET",sub);if(r.status===404){const rr=await ghReq(cfg,"GET","");if(!rr.ok)throw new Error(ghErr(rr.status));return{sha:"",text:""};}
if(!r.ok)throw new Error(ghErr(r.status));const j=await r.json();let text="";if(j&&j.encoding==="base64"&&typeof j.content==="string"&&j.content)text=b64dec(j.content);else{const r2=await ghReq(cfg,"GET",sub,null,"application/vnd.github.raw+json");if(!r2.ok)throw new Error(ghErr(r2.status));text=await r2.text();}
return{sha:String((j&&j.sha)||""),text};}
const nextK=cid=>Math.max(liveNext[cid]||0,EMB_NEXT[cid]||0,(COMBOS[cid]||[]).reduce((m,r)=>Math.max(m,r.k),0)+1,1);function packRow(c,k){const o={k};if(c.g)o.g=String(c.g);if(c.n)o.n=String(c.n);if(c.c)o.c=String(c.c);if(c.d!==undefined&&c.d!==null&&String(c.d)!=="")o.d=c.d;if(c.lv>=1&&c.lv<=5)o.lv= +c.lv;if(Array.isArray(c.t)&&c.t.length)o.t=c.t.map(String);if(c.note)o.note=String(c.note);if(typeof c.av==="string"&&VER_RE.test(c.av))o.av=c.av;if(c.yt){const y=ytCanon(c.yt);if(y)o.yt=y;}
return o;}
function packOrder(cid){const pos=new Map(groupOrder(cid).map((x,i)=>[x,i])),rank=c=>(pos.has(c.g||"その他")?pos.get(c.g||"その他"):1e9);return combosOf(cid).map((c,i)=>[c,i]).sort((a,b)=>rank(a[0])-rank(b[0])||a[1]-b[1]).map(x=>x[0]);}
function buildPack(rev){const combos={},next={},baked={},groups={};Object.keys(liveBaked).forEach(cid=>{baked[cid]=Object.assign({},liveBaked[cid]);});allCids().forEach(cid=>{let nk=nextK(cid);combos[cid]=packOrder(cid).map(c=>{if(!c.user)return packRow(c,+c.id);const k=nk++;(baked[cid]=baked[cid]||{})[c.id]=k;return packRow(c,k);});next[cid]=nk;const order=groupOrder(cid);if(gorders[cid]&&gorders[cid].length)groups[cid]=order;else if(liveGroups[cid]){const keep=new Set(publishedGroupOrder(cid));groups[cid]=order.filter(g=>keep.has(g));}});return{format:LIVE_FORMAT,v:1,rev,at:new Date().toISOString(),build:BUILD_ID,combos,next,baked,groups:cleanLiveGroups(groups,combos)};}
function packText(p){const rows=Object.keys(p.combos).map(cid=>"    "+JSON.stringify(cid)+": ["+(p.combos[cid].length?"\n"+p.combos[cid].map(r=>"      "+JSON.stringify(r)).join(",\n")+"\n    ":"")+"]").join(",\n");return"{\n  \"format\": "+JSON.stringify(p.format)+",\n  \"v\": 1,\n  \"rev\": "+p.rev+",\n  \"at\": "+JSON.stringify(p.at)+",\n  \"build\": "+JSON.stringify(p.build)+",\n  \"next\": "+JSON.stringify(p.next)+",\n  \"baked\": "+JSON.stringify(p.baked)+",\n"+(p.groups&&Object.keys(p.groups).length?"  \"groups\": "+JSON.stringify(p.groups)+",\n":"")+"  \"combos\": {\n"+rows+"\n  }\n}\n";}
function packDiff(next,groups={}){const d={add:0,chg:0,del:0,ord:[]};Object.keys(next).forEach(cid=>{const old=(COMBOS[cid]||[]).map(r=>packRow(r,r.k)),om=new Map(old.map(r=>[r.k,r])),nm=new Map(next[cid].map(r=>[r.k,r]));next[cid].forEach(r=>{const o=om.get(r.k);if(!o)d.add++;else if(JSON.stringify(o)!==JSON.stringify(r))d.chg++;});old.forEach(o=>{if(!nm.has(o.k))d.del++;});const first=[];old.forEach(r=>{const g=r.g||"";if(!first.includes(g))first.push(g);});const grouped=old.map((r,i)=>[r,i]).sort((a,b)=>first.indexOf(a[0].g||"")-first.indexOf(b[0].g||"")||a[1]-b[1]).map(x=>x[0].k);const common=k=>om.has(k)&&nm.has(k);if(JSON.stringify(grouped.filter(common))!==JSON.stringify(next[cid].map(r=>r.k).filter(common)))d.ord.push(cid);});new Set(Object.keys(liveGroups).concat(Object.keys(groups))).forEach(cid=>{if(JSON.stringify(liveGroups[cid]||[])!==JSON.stringify(groups[cid]||[])&&!d.ord.includes(cid))d.ord.push(cid);});return d;}
function pubFold(p,text){liveApply(p);put(LIVE_KEY,text);edits={};hiddenIds={};goneIds={};okOrders={};orders={};gorders={};okGorders={};grename={};okGren={};migrateBaked();saveAllStores();sel.clear();writeBaseFp(baseFp());}
let pubBusy=false;async function pubRun(){if(pubBusy)return;const pm=$("pubMsg"),msg=(t,err)=>{pm.className=err?"msg err":"msg";pm.textContent=t;};if(!(ROLE==="admin"&&coll==="admin")){msg("サイトへの公開は、管理人用の端末で「管理人コンボ集」を開いているときだけできます。",true);return;}const cfg=pubCfg();if(!cfg.token){msg("先に「公開の設定」でアクセストークンを保存してください。",true);$("pubSet").open=true;return;}
if(!PUB_REPO_RE.test(cfg.repo)|| !PUB_BRANCH_RE.test(cfg.branch)){msg("「公開の設定」のリポジトリ・ブランチを確認してください。",true);$("pubSet").open=true;return;}
pubBusy=true;$("pubGo").disabled=true;try{msg("サイトの公開データを確認しています…");const cur=await ghGetFile(cfg);let remote=null;if(cur.text){try{remote=liveClean(JSON.parse(cur.text));}catch(_){}}
if(cur.text&& !remote)throw new Error("サイトの "+LIVE_URL+" が読めない形です。中身を確認してください（上書きはしていません）。");const adopted=remote?liveAdopt(remote,cur.text,true):false;const rev=Math.max(EMB_REV,liveRev,remote?remote.rev:0)+1;const built=buildPack(rev),df=packDiff(built.combos,built.groups);if(!(df.add+df.chg+df.del+df.ord.length)){if(adopted){sel.clear();liveRefresh();refreshStore();}
msg((adopted?"他の端末で公開された最新の内容（第"+liveRev+"版）を読み込みました。":"")+"公開するものはありません（サイトの公開データと同じ内容です）。",false);pubSync();return;}
const parts=[];if(df.add)parts.push("追加 "+df.add+"件");if(df.chg)parts.push("書き換え "+df.chg+"件");if(df.del)parts.push("削除 "+df.del+"件");if(df.ord.length)parts.push("並び順・分類の並びが変わるキャラ "+df.ord.length+"人（"+df.ord.map(c=>(charOf(c)?charOf(c).name:c)).join("・")+"）");const ask=["サイトに公開します（第"+rev+"版）。",parts.join("・"),"公開すると、サイトを開いた全員のコンボ集が、1〜2分ほどでこの内容になります。","この端末の書き換え・削除・並び順・自作コンボは、公開データに取り込まれます（メモ・表示の設定はそのまま）。削除したコンボは公開データから消えます（GitHub の履歴からは元に戻せます）。"];if(adopted)ask.splice(1,0,"（他の端末で公開された第"+liveRev+"版を土台にしています）");if(adopted&&adoptMoved)ask.splice(2,0,"（他の端末で更新されていたコンボの書き換え "+adoptMoved+"件は、公開に含めず、控えに残しました）");msg("");if(!(await askConfirm(ask.join("\n"),"公開する"))){msg("公開をやめました。");return;}
msg("公開しています…");const text=packText(built);const body={message:"コンボ集を更新（第"+rev+"版："+parts.map(x=>x.replace(/ /g,"")).join("・").replace(/並び順・分類の並びが変わるキャラ(\d+)人（[^）]*）/,"並び$1人")+"）",content:b64enc(text),branch:cfg.branch};if(cur.sha)body.sha=cur.sha;const r=await ghReq(cfg,"PUT","/contents/"+LIVE_URL,body);if(!r.ok)throw new Error(ghErr(r.status));pubFold(liveClean(JSON.parse(text)),text);dirty=true;if(shown)renderAll();refreshStore();uiSync();pubSync();msg("第"+rev+"版を公開しました。サイトに反映されるまで、1〜2分ほどかかります。");}catch(e){msg((e&&e.message)||"公開できませんでした。",true);}
finally{pubBusy=false;$("pubGo").disabled=false;}}
/* 「サイトにコンボを公開」は、管理人として登録されたアカウントでログインしている時だけ出す。毎回サーバーに確かめ、確かめられない時は出さない */
let pubSeq=0;async function pubAdmin(){let t=0;try{const ac=new AbortController();t=setTimeout(()=>ac.abort(),10000);const r=await fetch((window.PROJECT_T_AUTH_API_BASE||"")+"/api/v1/me",{credentials:"include",cache:"no-store",headers:{Accept:"application/json"},signal:ac.signal});return r.ok&&(await r.json()).is_admin===true;}catch(_){return false;}finally{clearTimeout(t);}}
function pubHide(){++pubSeq;$("pubBox").hidden=true;$("pubDet").open=false;}
async function pubGate(){pubHide();const n=pubSeq,ok=await pubAdmin();if(n===pubSeq&&ioDlg.open)$("pubBox").hidden=!ok;}
$("pubGo").onclick=async()=>{if(pubBusy)return;const b=$("pubGo");b.disabled=true;const ok=await pubAdmin();b.disabled=false;if(!ok){pubHide();ioMsg.className="msg err";ioMsg.textContent="管理人のアカウントでログインしていないため、公開できません。";return;}if(ioDlg.open)pubRun();};$("ioBtn").onclick=()=>{$("pubTok").type="password";ioMsg.className="msg";ioMsg.textContent="";ioText.value="";$("pubMsg").textContent="";$("pubSetMsg").textContent="";refreshStore();uiSync();pubSync();openDlg(ioDlg);pubGate();};$("ioClose").onclick=()=>closeDlg(ioDlg);ioDlg.addEventListener("close",()=>{pubHide();$("pubTok").value="";$("pubTok").type="text";});$("ioExport").onclick=()=>{const code=ioExportCode();if(code)ioCopy(code);else{ioText.value="";ioMsg.className="msg";ioMsg.textContent="書き出せるデータ（メモ・自作コンボ・練習状況・編集内容・並び順・分類の並び・削除したコンボ）がまだありません。";}};$("ioImport").onclick=()=>{try{if(ro)throw new Error("管理人コンボ集は見るだけです。「ユーザーコンボ集」に切り替えてから読み込んでください。");const r=ioImportCode(ioText.value);saveUser();saveMemos(true);saveHidden();saveOrders();saveGorders();saveEdits();saveGone();saveOkOrders();saveOkGorders();sel.clear();renderAll();refreshStore();ioMsg.className="msg";ioMsg.textContent=r.chars+"キャラ分を読み込みました（自作コンボ"+r.users+"件、メモ"+r.memos+"件、練習状況"+r.marks+"件）。";}catch(err){ioMsg.className="msg err";ioMsg.textContent="読み込めませんでした："+err.message;}};liveInit();avInit();roleInit();load();collSync();buildPalette();applyIconBtns();try{if(typeof indexedDB!=="undefined"&&indexedDB.deleteDatabase)indexedDB.deleteDatabase("tekken-combo-autosave");}catch(_){}
liveFetch();avFetch();if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{verCache=null;verSig="";if(shown)renderAll();else dirty=true;});/* 確定反撃表から来たとき：該当するコンボを開き、見出し行（あれば）とコンボが画面の上に来る位置へ動かす。読み込み直しで位置がずれたら合わせ直し、利用者が触ったらやめる */
let mvFocusRun=0;
function focusMove(){
 const run=++mvFocusRun;let user=false,n=0,opened="";
 const stop=()=>{user=true;},ev=["pointerdown","wheel","touchmove","keydown"];
 const done=()=>ev.forEach(t=>window.removeEventListener(t,stop,true));
 const place=()=>{
  if(run!==mvFocusRun||user||!view.mv||(typeof window.pageNow==="function"&&window.pageNow()!=="combo"))return done();
  if(dirty)renderAll();
  const card=[...$("list").querySelectorAll(".combo[data-id]")].find(x=>view.mv.ids.has(x.dataset.id));
  if(card){
   const id=card.dataset.id;
   if(opened!==id){opened=id;if(card.hasAttribute("data-compact-closed"))setCompactCard(card,true);
    card.classList.remove("vflash");void card.offsetWidth;card.classList.add("vflash");clearTimeout(card._vt);card._vt=setTimeout(()=>card.classList.remove("vflash"),1800);}
   let head=0;for(const h of document.querySelectorAll("header.top,.top,.pagenav")){const q=getComputedStyle(h),b=h.getBoundingClientRect();if((q.position==="sticky"||q.position==="fixed")&&b.height&&b.height<innerHeight/3&&b.top<=1&&b.bottom>head)head=b.bottom;}
   const c=card.getBoundingClientRect(),bar=$("mvBar").getBoundingClientRect();
   const top=bar.height&&c.top-bar.top>0&&c.top-bar.top<innerHeight*.3?bar.top:c.top;
   if(Math.abs(top-head-10)>3)window.scrollBy({top:top-head-10,left:0,behavior:"instant"});
  }
  if(++n<16)setTimeout(place,n<6?60:150);else done();
 };
 setTimeout(()=>ev.forEach(t=>window.addEventListener(t,stop,{capture:true,passive:true})),0);
 place();
}
window.CB={focusMove,/*combo-link: CB.ids / CB.jumpTo exposed for the technique-sheet combo link*/ids(cid,cmd){const k=starterKey(cmd);if(!k)return[];const nm=numbersOf(cid,scopeOf(cid));return punishableOf(cid).filter(c=>starterKey(c.n)===k).map(c=>({id:c.id,no:nm.get(c.id)||0,video:!!c.yt}));},jumpTo(id){return jumpTo(id);},linker(cid,all){const lst=all?activeOf(cid):punishableOf(cid);const nm=numbersOf(cid,scopeOf(cid));const m=new Map();lst.forEach(c=>{const k=starterKey(c.n);if(!k)return;if(!m.has(k))m.set(k,[]);m.get(k).push({id:c.id,no:nm.get(c.id)||0,video:!!c.yt});});return cmd=>{const k=starterKey(cmd);return k&&m.get(k)?m.get(k).slice():[];};},ytCanon,show(){if(!shown&&clearSearch())dirty=true;shown=true;liveRetry();if(dirty)renderAll();noticeBuild();linkOpen();},hide(){shown=false;linkReset();if(clearSearch())dirty=true;invalidateComboDialogs();$$("video").forEach(v=>{try{v.pause();}catch(_){}});ytCloseAll();if(drag)dragFinish(false);hideToast();if(selMode)setSelMode(false);if(view.mv){view.mv=null;dirty=true;}},count:(cid,cmd)=>starterIds(cid,cmd).length,matcher(cid){const m=new Map();punishableOf(cid).forEach(c=>{const k=starterKey(c.n);if(k)m.set(k,(m.get(k)||0)+1);});return cmd=>m.get(starterKey(cmd))||0;},setMove(cmd,label){const ids=starterIds(current,cmd);if(!ids.length)return false;view.mv={ids:new Set(ids),label:label||cmd};view.st=ST_ALL;view.tag="";view.lv="";view.mk="";view.g="";view.past=false;view.ver="";$("q").value="";dirty=true;if(shown)renderAll();return true;},live(){return{rev:liveRev,emb:EMB_REV,at:liveAt,next:liveNext};},onChar(){if(current===lastCid)return;linkOnChar();invalidateComboDialogs();if(drag)dragFinish(false);view.g="";view.mv=null;view.st="";view.tag="";stScroll=0;view.past=false;view.ver="";collapsed.clear();$("q").value="";hideToast();if(selMode)setSelMode(false);dirty=true;if(shown)renderAll();}};})();
