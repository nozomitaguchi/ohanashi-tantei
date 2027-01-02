// プリントの一覧（月ごとのファイル）と、ブラウザ用プレビューを表示する。
(function () {
  'use strict';
  const app = document.querySelector('#print-app');
  const shelves = OTPrint.shelves(), issues = shelves.flatMap(s => s.issues);   // やさしい じゅん（アプリの ホームと 同じ 棚）
  const params = new URLSearchParams(location.search);
  const pdf = (issue, doc) => `pdf/ohanashi-tantei-print-${issue.id}${doc === 'guide' ? '-guide' : ''}.pdf`;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const SHEET_PX = 210 * 96 / 25.4;

  // 画面の幅に合わせて紙面を縮める。transform は場所をとる大きさを変えないので、縮めた分の高さ（--h）も伝えて下の余白をつめる。
  function fit(el, max) {
    const set = () => el.style.setProperty('--z', Math.min(max, (document.documentElement.clientWidth - 24) / SHEET_PX).toFixed(4));
    const height = () => el.style.setProperty('--h', el.offsetHeight + 'px');
    set(); height();
    window.addEventListener('resize', set);
    if (window.ResizeObserver) new ResizeObserver(height).observe(el);
  }

  // フォントが読みこまれると行の高さが変わるので、読みこみ後にもう一度 紙面を合わせる。
  function refit() { OTPrint.fitAll(app); document.fonts?.ready.then(() => OTPrint.fitAll(app)); }

  // アプリの問題文（漢字まじり）から作ったプリントには、readings.js の読みで ふりがなを つける。おうちの方むけの文は そのまま。
  function autoRuby(scope) { scope.querySelectorAll('.sh, .ttl, .lead, .story, .body, .cv-top, .cv-weeks').forEach(el => addRuby(el)); }

  // スマホのブラウザの共有ボタンは、いま開いているアドレスではなく、ページの canonical を送る。号を開いたら、
  // canonical も その号の アドレス（print.html#号）にして、もらった人にも同じ号が開くようにする。
  // 号を えらんでいないとき（検索エンジンが読むとき）は、HTML に書いてある print.html のまま。
  const canonical = document.querySelector('link[rel=canonical]'), plainAddress = canonical?.href;
  function shareIssue(issue) { if (canonical) canonical.href = plainAddress + '#' + issue.id; }

  function viewer(issue, doc) {
    const other = doc === 'guide' ? 'work' : 'guide';
    document.title = `${OTPrint.plain(issue.title).replace(/\n/g, '、')}（${issue.grade || '小1'}・${issue.label}）${doc === 'guide' ? ' 解答例・声かけガイド' : ''}｜おはなし探偵プリント`;
    app.innerHTML = `<div class="pv-bar screen-only"><a class="ot-ghost-btn" href="print.html#${issue.id}">プリントの 一覧へ</a>
      <strong>${issue.grade || '小1'}・${issue.label}　${doc === 'guide' ? '解答例・声かけガイド' : 'プリント'}</strong>
      <span class="pv-actions"><a class="ot-ghost-btn" href="print.html?issue=${issue.id}&doc=${other}">${other === 'guide' ? '解答例・声かけガイドを 見る' : 'プリントを 見る'}</a>
      <a class="ot-primary-btn" href="${pdf(issue, doc)}" download>PDFを ダウンロード</a></span></div>
      <div class="pages">${doc === 'guide' ? OTPrint.guideHTML(issue) : OTPrint.workHTML(issue)}</div>`;
    if (issue.autoRuby && doc !== 'guide') autoRuby(app.querySelector('.pages'));
    shareIssue(issue);
    fit(app.querySelector('.pages'), 1);
    refit();
    if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
  }

  function index() {
    const asked = OTPrint.findIssue(location.hash.slice(1)), d = new Date(), now = d.getFullYear() * 12 + d.getMonth() + 1;
    let current = asked || issues.find(i => i.weeks && OTPrint.ymOf(i) >= now) || issues[0];   // はじめは、いまの 月の 号
    app.className = 'ot-container';
    app.innerHTML = `<section class="pr-hero"><h1>プリントで、じっくり 考える。</h1>
      <p>お話を読んで、式をつくったり、わけを書いたり、ヒントから推理したり。年長さんの入学準備編と小学１年生向けのプリントを、月ごとの号（各28まい）、式をえらんだり、まちがいを直したり、自分でお話をつくったりする文章題50まい、なぞなぞ・迷路・推理などのパズルドリルで用意しました。A4で印刷できるPDFと、答え合わせに使える「解答例・声かけガイド」をダウンロードできます。</p></section>
      <div class="pr-shelves"><p class="pr-order">上から順に、だんだんむずかしくなります。</p>
      ${shelves.map(s => `<div class="pr-shelf"><h2 id="shelf-${s.id}">${esc(OTPrint.plain(s.name))}</h2><div class="pr-tabs" role="tablist" aria-labelledby="shelf-${s.id}">${s.issues.map(i => `<button role="tab" id="tab-${i.id}" data-id="${i.id}"><b>${i.label.replace('入学準備 ', '')}</b><span>${esc(OTPrint.plain(i.title).replace(/\n/g, '、'))}</span></button>`).join('')}</div></div>`).join('')}</div>
      <section class="pr-file" role="tabpanel" tabindex="-1"></section>
      <section class="pr-about"><h2>おうちの方へ</h2>
      <p>おはなし探偵プリントは、親子で「読んで・考えて・話す」10分をつくるためのプリントです。どのプリントの下にも、お子さんがおうちの方に話す「ほうこく」のお題と、おうちの方からたずねる「きょうの ひとこと」をのせました。解き終わったら、ほうこくを聞いて、ひとことたずねて、サインをしてあげてください。「解答例・声かけガイド」には、解答例と考え方のヒントのほか、ほめどころ、お子さんの「なんで？」に答えるための豆知識、くらしの中でためせることを、1まいごとにまとめています。</p>
      <p>月ごとの号は、週ごとのテーマにそった「きほん」16まいと「チャレンジ」4まい、すきなときに取り組める「おまけ」8まいです。号はやさしい順にならんでいます。入学準備編は年長さん向けです。１年生の号は、4〜8月号がひらがなだけで、9月号からはふりがなつきの漢字が少しずつ入ります。算数は、10までの数から、くり上がり・くり下がりを通って、1〜3月号の１年生のまとめへと進みます。月にこだわらず、お子さんが「できる」と思える号から始めてください。１日１まいが目安ですが、全部やる必要はありません。「文章題50」はアプリと同じ50のお話を、13とおりの出し方でプリントにしたものです。「パズル」は、迷路・推理・なぞなぞ・ぬりえなど25種類以上のパズルを、4つのレベルに分けてまぜたドリルです。</p>
      <p>同じお話は、<a href="./">おはなし探偵</a>の「よんで かんがえる」で、画面でも１問ずつ解けます。プリントは、ご家庭や学校で自由に印刷してお使いください。</p></section>`;
    const panel = app.querySelector('.pr-file');
    function open(issue, focus) {
      current = issue;
      app.querySelectorAll('[role=tab]').forEach(t => { const on = t.dataset.id === issue.id; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
      panel.setAttribute('aria-labelledby', 'tab-' + issue.id);
      const n = OTPrint.flat(issue).length;
      panel.innerHTML = `<div class="pr-file-head"><div><p class="pr-grade">${issue.grade || '小学１年生'}・${issue.label}</p><h2>${OTPrint.rb(issue.title)}</h2>
        <ul class="pr-weeks">${issue.sections ? issue.sections.map(sec => `<li><span>${sec.sheets.length}まい</span>${OTPrint.rb(sec.title)}</li>`).join('') : issue.weeks.map((w, i) => `<li><span>だい${i + 1}しゅう</span>${OTPrint.rb(w.title)}</li>`).join('') + `<li><span>おまけ</span>${issue.extra.slice(0, 3).map(s => esc(OTPrint.plain(s.t))).join('、')} など</li>`}</ul></div>
        <div class="pr-dl"><a class="ot-primary-btn" href="${pdf(issue, 'work')}" download>プリントを ダウンロード<small>PDF・A4・${n + 1}ページ</small></a>
        <a class="ot-ghost-btn" href="${pdf(issue, 'guide')}" download>解答例・声かけガイド（PDF）</a>
        <a class="pr-link" href="print.html?issue=${issue.id}&doc=work">ブラウザで 全部 見る</a></div></div>
        <div class="pr-strip" aria-label="プリントの 中身">${''}</div>`;
      const strip = panel.querySelector('.pr-strip');
      const holder = document.createElement('div');
      holder.innerHTML = OTPrint.workHTML(issue);
      if (issue.autoRuby) autoRuby(holder);
      [...holder.children].forEach((sheet, i) => {
        const a = document.createElement('a');
        a.href = `print.html?issue=${issue.id}&doc=work#p${i + 1}`;
        a.setAttribute('aria-label', `${i + 1}ページ ${sheet.dataset.title} を 大きく 見る`);
        sheet.removeAttribute('id');
        sheet.setAttribute('aria-hidden', 'true');
        a.append(sheet);
        strip.append(a);
      });
      refit();
      history.replaceState(null, '', '#' + issue.id);
      if (focus) panel.focus({ preventScroll: true });
    }
    app.querySelector('.pr-shelves').addEventListener('click', e => { const t = e.target.closest('[role=tab]'); if (t) pick(issues.find(i => i.id === t.dataset.id), true); });
    app.querySelector('.pr-shelves').addEventListener('keydown', e => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      const next = issues[(issues.indexOf(current) + step + issues.length) % issues.length];
      pick(next); app.querySelector('#tab-' + next.id).focus();
    });
    function pick(issue, focus) { open(issue, focus); shareIssue(issue); }
    if (asked) pick(asked); else open(current);
  }

  const issue = OTPrint.findIssue(params.get('issue'));
  if (issue) viewer(issue, params.get('doc') === 'guide' ? 'guide' : 'work'); else index();
})();
