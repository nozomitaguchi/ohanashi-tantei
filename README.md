# おはなし探偵
小学校１年生向けの文章題50問。ビルド不要の静的サイトです。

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

## プリント（print.html）
紙に書いて取り組むプリントです。小１・月ごとに28まい（きほん16＋チャレンジ4＋おまけ8）と、表紙・解答例と声かけガイドがあります。

- print.html … 月ごとの一覧、ブラウザ用プレビュー、PDFのダウンロードボタン
- worksheets/YYYY-MM.js … 問題データ。`[漢字|よみ]` でふりがな、`{mikan}` などでアイコン、`__` でかっこの空らん
- worksheets/render.js … データをA4のプリントと解答ガイドに描画する。式の答え、迷路の道、推理の答えはここで自動的に求める
- print.css … プリントの紙面（画面とPDFで共通）と、一覧ページの画面
- pdf/ … 配布するPDF。`ohanashi-tantei-print-YYYY-MM.pdf` と `…-guide.pdf`

問題を追加・修正したら、次の順で確認とPDFの作り直しをします。

```
npm i --no-save playwright-core   # 初回のみ。Chrome がなければ npx playwright install chromium
node scripts/build-pdf.cjs        # 2027-01 のように号を指定すると、その号だけ作る
node scripts/check-worksheets.cjs
```

build-pdf.cjs は print.html をそのまま印刷し、紙面からはみ出したページがあれば知らせます。check-worksheets.cjs は、式ととちゅうの数、迷路の道が1本だけか、推理の答えが1通りか、子どもが読む文にふりがなのない漢字が残っていないかを確かめます。
迷路は `node scripts/make-maze.cjs 5 0 5 13 7`（マス数・はじめの数・ふえる数・道のマス数・たね）で作れます。
新しい号を足すときは worksheets/ にファイルを置き、print.html の script タグに追加してください。

## 共有・ホーム画面
index.htmlに説明・OGP・Twitterカード・構造化データを設定しています。
assets/share.pngは1200×630の共有画像です。assets/apple-touch-icon.pngは180×180のiPad用アイコンです。
Safariの共有メニューから「ホーム画面に追加」でアイコンを追加できます。ネット接続が必要です。
