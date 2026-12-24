(function(){const host=document.getElementById('dlHost');if(!host)return;if(!host.attachShadow){host.textContent='このブラウザではダウンロードを表示できません。';return;}
const root=host.attachShadow({mode:'open'});root.innerHTML='<style>'+(window.PT_NP_CSS||'')+'</style>'+`
<div class="np">
  <section class="pt-hero">
    <span class="pt-kicker">WINDOWS / DOWNLOAD</span><span class="pt-kicker on">無料</span><span class="pt-kicker">1.0.1</span>
    <h2>PROJECT T Recorder</h2>
    <p>PROJECT T Recorderは、TEKKEN 8の対戦を検出し、OBS Studioと連携して自動録画・対戦分析・YouTube投稿・VS履歴への登録を行うWindowsアプリです（無料）。</p>
    <div class="pt-actions">
      <a class="pt-btn primary" href="https://github.com/gguntama-mk2/gguntama-mk2.github.io/releases/download/recorder-v1.0.1/ProjectTRecorderSetup-1.0.1.exe" rel="noopener">1.0.1 ダウンロード（Windows x64）</a>
      <a class="pt-btn" href="https://github.com/gguntama-mk2/gguntama-mk2.github.io/releases/tag/recorder-v1.0.1" rel="noopener">リリース情報・SHA256</a>
    </div>
  </section>

  <div class="pt-grid">
    <article class="pt-card"><span class="pt-badge">対応OS</span><div class="pt-stat">Windows</div><p>Windows 10 / 11（64ビット）向けの単体インストーラーです。OBS Studioは別途インストールしてください。既存のOBS Studioも利用できます。</p></article>
    <article class="pt-card"><span class="pt-badge">録画</span><div class="pt-stat">OBS連携</div><p>OBS WebSocketを通して同じPC上のOBSを制御します。OBSのWebSocketをインターネットへ公開する必要はありません。</p></article>
    <article class="pt-card"><span class="pt-badge">初回設定</span><div class="pt-stat">Setup Wizard</div><p>初回起動後、「初期セットアップ・OBS自動接続」からOBSとPROJECT Tアカウントを設定できます。</p></article>
  </div>

  <section class="pt-sec">
    <h2>できること</h2>
    <ul class="pt-list">
      <li>鉄拳8起動中の対戦を常駐監視し、対戦開始と終了を検出して自動録画します。</li>
      <li>認識した勝敗・取得ラウンド数・キャラクター・段位などを記録し、VSページでの振り返りに利用できます。認識できない項目は未認識のまま保持します。</li>
      <li>録画した試合を自分のYouTubeチャンネルへ投稿できます。公開・限定公開・非公開の選択と1動画ごとの明示承認が必要です。</li>
      <li>投稿時にラウンドのチャプターを付けられます。非公開動画はVSに登録せず、視聴可能な公開範囲に変更した後に登録できます。</li>
      <li>動画ライブラリ・キャラ絞り込み・対戦分析・対戦支援・全7テーマを利用できます。投稿枠は利用状況に応じて制限されます。</li>
    </ul>
    <div class="pt-note">画面の読み取りは、すべてあなたのパソコンの中で行います。ゲーム画面の画像を PROJECT T のサーバーに送ることはありません。</div>
  </section>

  <section class="pt-sec">
    <h2>動作環境</h2>
    <ul class="pt-list">
      <li>Windows 10 / 11（64ビット）</li>
      <li>OBS Studio（WebSocket、標準ポート4455・認証有効。既存4456環境も利用できます）</li>
      <li>鉄拳8（Steam 版）。画面は 16:9（1920×1080 がおすすめ）</li>
      <li>PROJECT Tアカウント（YouTube投稿・VS連携を利用する場合）</li>
    </ul>
  </section>

  <section class="pt-sec">
    <h2>Recorderのインストール方法</h2>
    <p>インストールから録画準備まで、次の順で進めます。</p>
    <ol class="pt-steps">
      <li><div><b>Recorderをダウンロード</b><span>このページのダウンロードボタンから、Windows用のRecorderを保存します。</span></div></li>
      <li><div><b>インストーラーを起動</b><span>ダウンロードしたPROJECT T Recorderのインストーラーを開き、画面の案内に従ってインストールします。初回は「WindowsによってPCが保護されました」と出ることがあります（下の「Windowsで警告が表示される」をご覧ください）。</span></div></li>
      <li><div><b>PROJECT T Recorderを起動</b><span>スタートメニューから起動し、設定タブを開きます。APIキーやBot Tokenの入力は不要です。</span></div></li>
      <li><div><b>PROJECT Tへログイン</b><span>ブラウザが開いたらPROJECT Tへログインし、Recorderとの接続を許可します。</span></div></li>
      <li><div><b>OBS / YouTube / TEKKEN IDを確認</b><span>OBS Studioを1つだけ起動し、設定の「初期セットアップ・OBS自動接続」から「OBSを自動設定して接続」を選びます。OBSが未導入の場合は公式サイトからインストールできます。鉄拳8を映すキャプチャと録画先を確認してください。基本・詳細出力の標準録画（MP4・MKV）に対応します。必要に応じてYouTubeを連携します。</span></div></li>
      <li><div><b>セットアップ完了</b><span>必要な接続が完了したら、TEKKEN 8を起動して利用できます。</span></div></li>
    </ol>
  </section>

  <section class="pt-sec">
    <h2>すでに使っている方の更新方法</h2>
    <p>1.0.1ではOBSの自動接続、複数キャプチャ、録画先の変更などを改善しました。既存の録画・戦績DB・OBS・認証情報は削除しないでください。強制終了・無断インストールは行いません。</p>
    <ol class="pt-steps">
      <li><div><b>録画・投稿・保存を終わらせる</b><span>録画中の試合や投稿中の動画、保存処理がないことを確認してください。</span></div></li>
      <li><div><b>OBS と Recorder を終了する</b><span>どちらかが起動していると、インストールは中止されます。</span></div></li>
      <li><div><b>新しいセットアップを実行</b><span>旧版をアンインストールせず、1.0.1のセットアップを実行します。対応する既存版は旧プログラムの退避後に更新します。更新できない場合は、フォルダーやデータを削除せず、管理者にご相談ください。</span></div></li>
    </ol>
  </section>

  <section class="pt-sec">
    <h2>インストール後の確認</h2>
    <div class="pt-check"><div>PROJECT Tへログイン済み</div><div>OBS Studioを検出</div><div>OBS WebSocket接続済み</div><div>YouTubeチャンネル接続済み</div><div>TEKKEN ID登録済み（推奨）</div><div>OBSの録画先を確認済み</div></div>
    <div class="pt-actions"><button class="pt-btn" type="button" data-pt-go="guide">詳しい導入方法へ</button></div>
  </section>

  <section class="pt-sec">
    <h2>うまく起動できないとき</h2>
    <div class="pt-linkgrid">
      <div class="pt-linkcard"><b>OBSが見つからない</b><span>OBS Studioがインストールされていることを確認し、Recorderの設定から「初期セットアップ・OBS自動接続」を実行してください。複数のOBSが起動している場合は、使用するOBSだけを残してください。</span></div>
      <div class="pt-linkcard"><b>YouTubeチャンネルが見つからない</b><span>先にYouTubeチャンネルを作成し、その後PROJECT Tから再連携します。</span></div>
      <div class="pt-linkcard"><b>Discord Botを追加できない</b><span>Botを追加するDiscordサーバーで、追加に必要な権限を持っているか確認します。</span></div>
      <div class="pt-linkcard"><b>Windowsで警告が表示される</b><span>PROJECT T Recorderは、有料のコード署名をしていません。そのため、ダウンロード直後は「WindowsによってPCが保護されました」と出ることがあります。このページのボタン（GitHubの公式配布）から保存したファイルであることと、GitHubのリリースに記載のSHA256との一致を確認してください。このページ以外で配布されているファイルは実行しないでください。</span></div>
    </div>
  </section>
</div>`;if(window.PT_NP_BIND)window.PT_NP_BIND(root);window.DL={show(){},hide(){}};})();