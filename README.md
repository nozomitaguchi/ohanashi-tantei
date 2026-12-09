# おはなし探偵
小学校１年生向けの文章題50問と、読んで考えるプリント。ビルド不要の静的サイトです。

## 構成
各段階10問、５問ずつのチャレンジです。
1. 話の順に増減を追う
2. 全体・部分・差を区別する
3. 初めの数や変化量を逆算する
4. 使う数を選ぶ
5. ２つの出来事をつなぐ

旧版から採用した問題には legacy で旧番号を記録し、正解記録を引き継ぎます。

何を求めるか → 式を組み立てる → 答えを選ぶ。正解時は２音のチャイムと説明ダイアログを表示します。

## GitHub Pages
mainブランチの / (root) を公開します。このフォルダ内のファイルとaudio・assetsフォルダを一緒に配置してください。
音声はGoogle AI Studioで生成したWAVです。公開サイトにAPIキーは不要です。録音がない問題では、対応端末の日本語読み上げを使います。
文章を変更するときは対応する音声も作り直してください。learning.jsのnarratedQuestionsは音声がある問題の0始まりの番号です。
答えを確定した時点でブラウザに正解を記録します。ホームからは直前のチャレンジの未正解の問題を優先し、一覧からは解き直せます。

問題文・式・選択肢は questions.js、ふりがなは readings.js にあります。配列の添字は既存の学習記録と録音に対応するため、追加時は末尾に置き、表示順は level と order で指定してください。

動作確認はリポジトリ直下で `node scripts/check-questions.cjs` と `node scripts/check-readings.cjs` を実行します（プリントは `node scripts/check-worksheets.cjs`）。

問題文を改訂した際は、古い音声を有効のままにせず、narratedQuestionsから外して再生成してください。

## プリント（print.html）と「よんで かんがえる」
紙に書いて取り組むプリントと、同じお話を画面で解く「よんで かんがえる」は、同じデータから作っています。

- print.html / print.js … プリントの一覧、ブラウザ用プレビュー、PDFのダウンロードボタン
- play.js … アプリのホームに「よんで かんがえる」を出し、プリントのお話を1問ずつ画面で解く。○×・順番・線つなぎ・表・時計・かくれた数字・推理・へやのなぞ・迷路・ビンゴなどはその場で答え合わせをし、文で答える問題は答えの例を見て自分で確かめる
- worksheets/render.js … データをA4のプリントと解答ガイドに描画する。式の答え、迷路の道、推理の答えはここで自動的に求める
- worksheets/YYYY-MM.js … 月ごとの号（4週×5まい＋おまけ8まい）。`[漢字|よみ]` でふりがな、`{mikan}` などでアイコン、`__` でかっこの空らん。4〜6月号はひらがなだけで書き、カタカナにはふりがなをつける
- worksheets/extra.js … 4月号以降の「おまけ」8まい。`node scripts/make-drills.cjs --extra 2027-04:A 2027-05:A 2027-06:B 2027-07:B` で作る（A＝10までの数、B＝10までのたし算・ひき算）
- worksheets/drill-NN.js … 類題ドリル（迷路・かくれた数字・推理・へやのなぞ・おかいもの・ビンゴ・時計・数のならび、1冊52まい）。`node scripts/make-drills.cjs 3` のように番号を渡すと、新しい1冊ができる。答えが1通りに決まる問題だけを書き出す
- worksheets/books.js … アプリの文章題50問（questions.js）を、そのまま50まいのプリントにする。questions.js を直せばプリントにも反映される
- print.css … プリントの紙面（画面とPDFで共通）と、一覧ページの画面
- pdf/ … 配布するPDF。`ohanashi-tantei-print-<id>.pdf` と `…-guide.pdf`

問題を追加・修正したら、次の順で確認とPDFの作り直しをします。

```
npm i --no-save playwright-core   # 初回のみ。Chrome がなければ npx playwright install chromium
node scripts/build-pdf.cjs        # 2027-04 や drill-01 のように id を渡すと、その号だけ作る
node scripts/check-worksheets.cjs
```

build-pdf.cjs は print.html をそのまま印刷し、紙面からはみ出したページがあれば知らせます。check-worksheets.cjs は、式ととちゅうの数、迷路の道が1本だけか、推理の答えが1通りか、子どもが読む文にふりがなのない漢字が残っていないかを確かめます。
新しい号やドリルを足すときは worksheets/ にファイルを置き、index.html と print.html の両方の script タグに追加してください（extra.js は月ごとの号より前に読みこみます）。

文章題50問には、正解のあとに出す問いかけ `talk` と、おうちの方への声かけ例 `tip` があります。`talk` は子どもが読むので、readings.js にある漢字だけを使います。

## 共有・ホーム画面
index.htmlに説明・OGP・Twitterカード・構造化データを設定しています。
assets/share.pngは1200×630の共有画像です。assets/apple-touch-icon.pngは180×180のiPad用アイコンです。
Safariの共有メニューから「ホーム画面に追加」でアイコンを追加できます。ネット接続が必要です。

## 読み上げ音声の作り直し

問題文を書きかえたら、その問題の録音も作り直します（みのまわり図鑑と同じ Google AI Studio の Gemini 3.8 Flash TTS、声は Hali）。

1. `node scripts/narration.cjs text 12 13 14` で読ませる文を出す（番号は0はじまり。ふりがなの読みで かなにして、`<long pause>` でつなぐ）。
2. AI Studio の音声生成で、声 Hali・スタイル「やさしく落ち着いた日本人女性の読み聞かせ。小学1年生に算数のお話の問題を読んであげるように、ゆっくり、はっきり、あたたかく話す。数字はとくにはっきり読む。」にして、文を貼って Run → ダウンロード。1回は15問くらいまで。
3. `python3 scripts/split-narration.py <ダウンロードした.wav> 12 13 14` で `audio/13.mp3` などに切る（mp3・64kbps）。表示される「1秒あたりの文字数」が ほかと大きくちがう問題は、切れ目がずれているので確かめる。
4. **耳レビュー（必須）**：切った音声を AI Studio のチャット（Gemini）に添付し、台本（narration.cjs の文）と照らして「別の問題の言葉のまぎれこみ・欠け・読みまちがい・途中で声が変わる」がないかを確かめる。問題があった問題は、文を直して作り直し、もう一度耳レビューする。
5. ふりがなの読みも、熟語の読みまちがい（「花だん」を「はなだん」など）がないかを確かめる。readings.js は1字ずつ読むので、熟語は readings.js に熟語ごと足し、`scripts/check-readings.cjs` に例を足す。
