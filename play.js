// プリントの おはなし（worksheets/*.js）を、画面で 1もんずつ とく。
// ○×・じゅんばん・せんつなぎ・ひょう・とけい・すいり・めいろ などは その場で 答え合わせを する。
// 文で 答える 問題は、答えの 例を 見て 自分で たしかめる。
(function () {
  'use strict';
  const P = window.OTPrint;
  if (!P) return;
  const KEY = 'storyDetectiveSheetsV1';
  const rb = P.rb, plain = P.plain;
  const S = window.OTSpeech, HELP = S.HELP;   // よみあげの 台本。使いかたの 説明は、表示にも 同じ 文を 使う
  const helpLine = (text, more = '') => `<p class="muted"><span class="help">${rb(text)}</span>${more}</p>`;
  const choiceNo = i => `<b class="choice-no">${i + 1}</b>`;
  const shelves = () => P.shelves(P.ISSUES.filter(i => !i.autoRuby));   // やさしい じゅん。文章題50は アプリ本体と 同じ 問題なので のぞく
  const issues = () => shelves().flatMap(s => s.issues);
  const LAST = 'storyDetectiveLastIssueV1';   // さいごに ひらいた 号（「きょうの ちょうさ」で つづきを 出す）
  let rec = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(rec)); } catch {} };
  function load() {
    let d; try { d = JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (!d || typeof d !== 'object' || Array.isArray(d)) return {};
    return moveOld(d);
  }
  // id が かわった 号（was）の「とけた」を、いまの id に うつす。さいごに ひらいた 号が それなら わすれて、いまの 月の 号から はじめる。
  function moveOld(d) {
    let moved = false;
    for (const i of P.ISSUES) if (i.was) for (const k of Object.keys(d)) if (k.startsWith(i.was + '/')) {
      const to = i.id + k.slice(i.was.length);
      if (!d[to]) d[to] = d[k];
      delete d[k]; moved = true;
    }
    // まぜなおした 号（データの from = 前の 何まいめか。0はじまり）。前の 中身で ついた「とけた」と はなまるを、いまの ばしょに うつす。なくなった プリントの ものは けす。
    for (const i of P.ISSUES) {
      const list = P.flat(i), at = n => i.id + '/' + n;
      if (!list.some(e => e.s.from != null)) continue;
      const old = list.map((e, n) => d[at(n)] && !d[at(n)].rev ? d[at(n)] : null);
      if (!old.some(Boolean)) continue;
      old.forEach((r, n) => { if (r) delete d[at(n)]; });
      list.forEach((e, n) => { const r = e.s.from != null && old[e.s.from]; if (r && !d[at(n)]) d[at(n)] = { ...r, rev: e.s.rev }; });
      moved = true;
    }
    try {
      if (moved) localStorage.setItem(KEY, JSON.stringify(d));
      if (P.ISSUES.some(i => i.was && i.was === localStorage.getItem(LAST))) localStorage.removeItem(LAST);
    } catch {}
    return d;
  }
  const sid = (issue, i) => issue.id + '/' + i;
  // 中身を 入れかえた プリントには、データに rev を つける。前の 中身で ついた「とけた」や はなまるは 引きつがない。
  const revOf = e => e.s.rev || 0;
  const got = (issue, i, e) => { const r = rec[sid(issue, i)]; return r && (r.rev || 0) === revOf(e || P.flat(issue)[i]) ? r : null; };
  const doneCount = issue => P.flat(issue).filter((e, i) => got(issue, i, e)).length;
  const signed = (issue, i, e) => Boolean((got(issue, i, e) || {}).sign);
  const openIndex = issue => P.flat(issue).findIndex((e, i) => !got(issue, i, e));
  const whereOf = e => e.sec ? plain(e.wt) : e.kind === 'om' ? 'おまけ' : `だい${e.week}しゅう`;
  // はなまる：ほうこくを 聞いた おうちの方が おす サイン。うずまきと 花びらを その場で かく。
  const HANAMARU = (() => {
    const at = (r, a) => (24 + r * Math.cos(a)).toFixed(1) + ' ' + (24 + r * Math.sin(a)).toFixed(1);
    const swirl = Array.from({ length: 48 }, (_, i) => at(1 + i * .2, i * .33 - 1.2)).join(' L');
    const petals = Array.from({ length: 9 }, (_, i) => at(15.2, Math.PI * 2 * i / 8 - Math.PI / 2));
    return `<svg class="hanamaru" viewBox="0 0 48 48" aria-hidden="true"><path d="M${swirl}"/><path d="M${petals[0]}${petals.slice(1).map(q => ` A6.4 6.4 0 0 1 ${q}`).join('')}"/></svg>`;
  })();
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const isNum = v => /^\d+$/.test(String(v));
  const KANA = 'あいうえおかきくけこ';

  /* ---------- ホームと 一覧 ---------- */
  // きょうの ちょうさ：さいごに ひらいた 号の つづき。まだ なければ、いまの 年と 月の 号。とき終わって いたら、そのつぎの 号。ぜんぶ 過ぎた 年なら、おなじ 月の 1年生の 号（それも なければ いちばん はじめの 号）。
  function todaySheet() {
    const list = issues(), d = new Date(), now = d.getFullYear() * 12 + d.getMonth() + 1;
    let last = null; try { last = localStorage.getItem(LAST); } catch {}
    const monthly = list.filter(i => i.weeks && openIndex(i) >= 0);
    const issue = list.find(i => i.id === last && openIndex(i) >= 0) || monthly.find(i => P.ymOf(i) >= now) || monthly.find(i => !i.big && i.month === d.getMonth() + 1) || monthly[0];
    if (!issue) return null;
    const index = openIndex(issue);
    return { issue, index, e: P.flat(issue)[index] };
  }
  // きょう とけた プリント（いちばん あたらしい もの）。とけた 日は、きょうの カードを「おしまい」に かえる。
  const sameDay = iso => { const d = new Date(iso), n = new Date(); return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate(); };
  function doneToday() {
    let best = null;
    for (const issue of issues()) P.flat(issue).forEach((e, index) => { const r = got(issue, index, e); if (r && r.date && sameDay(r.date) && (!best || r.date > best.date)) best = { issue, index, e, date: r.date }; });
    return best;
  }
  // きょうの ちょうさ：まだなら つづきの 1まい。きょう とけて いたら「ほうこくタイムへ」（サインが まだの とき）と「もう 1まい」。
  function todayCard() {
    const t = todaySheet(), d = doneToday();
    if (!t && !d) return '';
    if (d) {
      const sign = signed(d.issue, d.index, d.e);
      return `<section class="today-card is-done" aria-label="きょうの ちょうさ"><div class="today-copy"><span class="ot-eyebrow">きょうの ちょうさ</span>
        <strong class="today-title"><span class="today-mark" aria-hidden="true">${sign ? HANAMARU : '✓'}</span>${rb(d.e.s.t)}</strong>
        <span class="muted">${sign ? 'ほうこくも できたね。また あした、つづきを よもう。' : 'とけたね！ おうちの ひとに ほうこく して、サインを もらおう。'}</span></div>
        <div class="today-actions">${sign ? '' : '<button class="ot-primary-btn" id="today-report">ほうこくタイムへ</button>'}${t ? '<button class="ot-ghost-btn" id="today-start">もう 1まい よむ</button>' : ''}</div></section>`;
    }
    const started = doneCount(t.issue) > 0;
    return `<section class="today-card" aria-label="きょうの ちょうさ"><div class="today-copy"><span class="ot-eyebrow">きょうの ちょうさ</span>
      <strong class="today-title">${rb(t.e.s.t)}</strong><span class="muted">${t.issue.label} ・ ${rb(whereOf(t.e))}${t.e.kind === 'ch' ? ' ・ チャレンジ' : ''} ・ 10ぷんくらい</span></div>
      <div class="today-actions"><button class="ot-primary-btn" id="today-start">${started ? 'つづきを よむ' : 'この おはなしを よむ'}</button></div></section>`;
  }
  window.sheetTodayCard = () => issues().length ? todayCard() : '';
  // はじめの 画面の「聞く」で 読む もの：きょうの カードの 題名と、号の 題名
  window.sheetHomeVoice = () => { const d = doneToday() || todaySheet(); return { today: d ? d.e.s.t : '', shelves: shelves().map(shelfVoice) }; };
  const shelfVoice = s => ({ id: s.id, name: s.plain || s.name, issues: s.issues.map(i => [i.id, i.title]) });
  const kindOf = issue => issue.big ? 'pre' : issue.weeks ? 'month' : 'drill';   // バッジの いろ
  window.sheetHomeSection = () => !issues().length ? '' : `<div class="ot-section-head sheet-head"><h2>よんで かんがえる</h2><span class="muted">めいろ・てんつなぎ・○×・とけい・すいり</span></div>
    <p class="sheet-order">${S.HOME.order}</p>
    ${shelves().map(s => `<section class="sheet-shelf" data-shelf="${s.id}"><h3><span>${rb(s.plain || s.name)}</span></h3><div class="ot-level-grid">${s.issues.map(issueCard).join('')}</div></section>`).join('')}`;
  const issueCard = is => { const n = P.flat(is).length, d = doneCount(is); return `<button class="ot-level-card" data-issue="${is.id}" data-kind="${kindOf(is)}"><span class="ot-level-badge">${is.label.replace('入学準備 ', '')}</span>
      <strong class="ot-level-name">${rb(is.title)}</strong><span class="ot-progress-label">とけた おはなし　${d} / ${n}</span>
      <span class="ot-progress-track" aria-hidden="true"><span class="ot-progress-fill" data-progress="${100 * d / n}"></span></span></button>`; };
  window.bindSheetHome = root => {
    root.querySelectorAll('[data-issue]').forEach(b => b.onclick = () => go([['issue', b.dataset.issue]]));
    const today = root.querySelector('#today-start'), t = today && todaySheet();
    if (t) today.onclick = () => go(sheetRoute(t.issue, t.index));
    const rep = root.querySelector('#today-report'), d = rep && doneToday();
    if (d) rep.onclick = () => go(sheetRoute(d.issue, d.index, 1));
  };
  window.sheetSignCount = () => issues().reduce((n, is) => n + P.flat(is).filter((e, i) => signed(is, i, e)).length, 0);
  window.sheetRecordCount = () => issues().reduce((n, is) => n + doneCount(is), 0);
  window.clearSheetRecords = () => { rec = {}; try { localStorage.removeItem(KEY); localStorage.removeItem(LAST); } catch {} };

  function groupsOf(issue) {
    const groups = [];
    P.flat(issue).forEach((e, i) => {
      const title = e.sec ? e.wt : e.kind === 'om' ? 'おまけ' : `だい${e.week}しゅう　${e.wt}`;
      if (!groups.length || groups[groups.length - 1].title !== title) groups.push({ title, items: [] });
      groups[groups.length - 1].items.push({ e, i });
    });
    return groups;
  }
  // 画面を うつる ときは app.js の go(道すじ) を よぶ（ブラウザの「もどる」で 前の 画面に もどれる ように）。
  const sheetRoute = (issue, index, report) => [['issue', issue.id], ['sheet', issue.id, index, ...(report ? [1] : [])]];
  function issuePage(id) {
    const issue = P.findIssue(id);
    try { localStorage.setItem(LAST, issue.id); } catch {}
    show(`<div class="ot-section-head"><span class="ot-eyebrow">${issue.label} / ${P.flat(issue).length}まい</span><button class="ot-ghost-btn" id="sheet-back">もどる</button></div>
      <div class="q-head"><h1 class="level-heading">${rb(issue.title)}</h1>${OTVoice.buttonHTML('list-listen', 'きく')}</div><p class="page-lead">${S.LEAD.issue}</p>
      ${groupsOf(issue).map(g => `<h2 class="sheet-group">${rb(g.title)}</h2><div class="sheet-list">${g.items.map(({ e, i }) =>
        `<button class="sheet-item ${got(issue, i, e) ? 'is-done' : ''} ${signed(issue, i, e) ? 'is-signed' : ''}" data-i="${i}"><span class="sheet-no">${got(issue, i, e) ? '✓' : e.kind === 'ch' && !e.sec ? '★' : e.n}</span><span class="sheet-name">${rb(e.s.t)}</span>${signed(issue, i, e) ? `<span class="sheet-sign" role="img" aria-label="サインを もらった">${HANAMARU}</span>` : ''}</button>`).join('')}</div>`).join('')}
      <p class="sheet-print"><a href="print.html#${issue.id}">この 号の プリント（PDF）を 見る</a></p>`);
    app.querySelector('#sheet-back').onclick = () => go([]);
    app.querySelectorAll('[data-i]').forEach(b => b.onclick = () => go(sheetRoute(issue, Number(b.dataset.i))));
    OTVoice.arrive(OTVoice.scope(app, S.listPage(issue.title, 'issue', P.flat(issue).map((e, i) => [e.s.t, `[data-i="${i}"] .sheet-name`])), app.querySelector('#list-listen')));
  }

  /* ---------- 入力部品 ---------- */
  // ばらばらに ならべた 絵（かぞえる もんだい）：せまい 画面でも、絵どうしが かさならず、わくからも 出ない 大きさに する
  function fitScene(scene) {
    const at = [...scene.children].map(x => [parseFloat(x.style.left) / 100, parseFloat(x.style.top) / 100]);
    const fit = () => {
      if (!scene.isConnected) return ro && ro.disconnect();
      const w = scene.clientWidth, h = scene.clientHeight; if (!w) return;
      let size = 40;
      at.forEach(([x, y], i) => {
        size = Math.min(size, 2 * w * Math.min(x, 1 - x), 2 * h * Math.min(y, 1 - y));
        for (const [p, q] of at.slice(0, i)) size = Math.min(size, Math.max(w * Math.abs(x - p), h * Math.abs(y - q)));
      });
      scene.style.setProperty('--ic', Math.max(20, Math.floor(size)) + 'px');
    };
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
    fit(); if (ro) ro.observe(scene);
  }
  // ばらばらの 絵は、かぞえながら おすと ○が つく（紙の プリントで しるしを つける かわり）。もう いちど おすと きえる。
  // かえす st は ○の ついた 絵の 番号。「10こ かこむ」のように 問題で 使うときは、かわるたびに onChange を よぶ
  function markScene(scene, kinds, onChange) {
    const st = new Set(), items = [...scene.children];
    const paint = () => items.forEach((x, i) => x.setAttribute('aria-pressed', st.has(i)));
    const flip = e => { const t = e.target.closest('[data-i]'); if (!t) return; e.preventDefault(); const i = Number(t.dataset.i); if (!st.delete(i)) st.add(i); paint(); if (onChange) onChange(); };
    items.forEach((x, i) => { x.tabIndex = 0; x.setAttribute('role', 'button'); x.setAttribute('aria-label', P.ICONS[kinds[i]][0]); x.dataset.i = i; });
    scene.onclick = flip;
    scene.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') flip(e); };
    paint();
    return { st, paint };
  }
  const sceneKinds = b => P.sceneSlots(b).list.map(i => i.k);
  // ますを 1れつに ならべると 小さく なりすぎる（1ます 40px より せまい）ときは、2だん・3だんに 分ける。画面の 向きが かわったら ならべなおす。
  function rowsToFit(list, n) {
    const host = list.parentElement;
    const fit = () => {
      if (!list.isConnected) return ro && ro.disconnect();
      const w = host.clientWidth; if (!w) return;
      let rows = 1; while (rows < 4 && w / Math.ceil(n / rows) < 40) rows++;
      list.style.setProperty('--per', Math.ceil(n / rows));
    };
    const ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
    fit(); if (ro) ro.observe(host);
  }
  // 記号を 入れる わく。おすたびに syms が じゅんに 出る（もようの つづき、＋か −）。no = わくの ばんごう
  const symButton = (target, at, tap) => { const x = el('button', 'fld sym'); x.type = 'button'; x.setAttribute('aria-label', (at + 1) + 'ばんめの わく'); x.onclick = () => tap(x); target.append(x); return x; };
  function symFields(root, els, answers, syms, help, changed, no = els.map((_, i) => i)) {
    const st = els.map(() => -1), show = (x, v) => { x.textContent = syms[v]; x.classList.add('is-filled'); };
    const btns = els.map((target, i) => symButton(target, no[i], x => { st[i] = (st[i] + 1) % syms.length; show(x, st[i]); changed(); }));
    root.insertAdjacentHTML('beforeend', helpLine(help));
    return { ready: () => st.every(v => v >= 0), correct: () => st.every((v, i) => syms[v] === answers[i]), solve: () => st.forEach((_, i) => { st[i] = syms.indexOf(answers[i]); show(btns[i], st[i]); }) };
  }
  // 数を 入れる わく。els の 順に answers が 対応する。下に 数字キーを 出す。
  function numberFields(root, els, answers, changed) {
    const st = answers.map(() => ''); let active = 0;
    const btns = els.map((target, i) => {
      const b = el('button', 'fld'); b.type = 'button'; b.setAttribute('aria-label', (i + 1) + 'ばんめの わく');
      b.onclick = () => { active = i; sync(); };
      if (target.matches('td, .pc')) target.prepend(b); else target.replaceWith(b);
      return b;
    });
    const pad = el('div', 'num-pad', [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button type="button" class="ot-tile-btn" data-n="${n}">${n}</button>`).join('') + '<button type="button" class="ot-tile-btn ot-tile-btn--op" data-n="x">けす</button>');
    pad.onclick = e => {
      const t = e.target.closest('[data-n]'); if (!t) return;
      if (t.dataset.n === 'x') st[active] = st[active].slice(0, -1);
      else if (st[active].length < 3) st[active] = st[active] === '0' ? t.dataset.n : st[active] + t.dataset.n;
      sync(); changed();
    };
    root.append(pad);
    function sync() { btns.forEach((b, i) => { b.textContent = st[i]; b.classList.toggle('is-active', i === active); b.classList.toggle('is-filled', st[i] !== ''); }); }
    sync();
    return { ready: () => st.every(v => v !== ''), correct: () => st.every((v, i) => v === String(answers[i])), solve: () => { answers.forEach((a, i) => st[i] = String(a)); sync(); } };
  }
  /* ---------- こたえの 見せかた ---------- */
  // P.screenAnswer が、子どもむけの 行（かな・ふりがなつき）と、おうちの方むけの 説明（漢字まじり）に 分けて かえす。
  const escText = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  // 数の うしろの ふりがなを、よみあげの 読みに そろえる：8本（ほん）→（ぽん）、7日（にち）→（なのか）、2人（にん）→（ふたり）。紙の HTML は 変えない。
  const countRuby = html => html.replace(/(<rt>がつ<\/rt><\/ruby>(?:<\/span>)?、?\s*(?:<span[^>]*>)?)1<ruby>日<rt>にち<\/rt><\/ruby>/g, '$1<ruby>1日<rt>ついたち</rt></ruby>').replace(/(\d+)<ruby>([^<]+)<rt>([^<]+)<\/rt><\/ruby>/g, (all, n, word, yomi) => {
    const said = S.counted(Number(n), yomi) || yomi, end = said.slice(-yomi.length);
    return end === yomi ? all : end.slice(1) === yomi.slice(1) ? `${n}<ruby>${word}<rt>${end}</rt></ruby>` : `<ruby>${n}${word}<rt>${said}</rt></ruby>`;
  });
  function answerHTML(b, a = P.screenAnswer(b)) {
    const kid = a.kid.concat(a.free ? ['こたえは ひとつじゃ ないよ。じぶんの かんがえで いいよ。'] : []);
    return kid.map(l => `<p>${countRuby(l)}</p>`).join('') + a.extra + (a.adult.length ? `<div class="for-parent"><b>おうちの方へ</b>${a.adult.map(l => `<p>${escText(l)}</p>`).join('')}</div>` : '');
  }
  // 表の 見出し「あかおに（3てん）」は、せまい 画面では「（」の 前で おりかえしたい。Safari は そこで おりかえして くれないので、
  // 見えない 切れ目（ゼロはばの 空白）を 入れて おく。紙の HTML は 変えない。
  function softBreaks(root) {
    root.querySelectorAll('table.tb th').forEach(th => {
      const walker = document.createTreeWalker(th, NodeFilter.SHOW_TEXT), nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(n => { if (/[^\u200B]（/.test(n.data)) n.data = n.data.replace(/([^\u200B])（/g, '$1\u200B（'); });
    });
  }
  // 「こたえの れいを みる」ボタン。見せる ものが ない（こたえが 自由で、例も ない）ときは 出さない。
  const hasExample = a => Boolean(a.kid.length || a.adult.length || a.extra);
  const revealHTML = a => hasExample(a) ? '<button type="button" class="ot-ghost-btn reveal" aria-expanded="false">こたえの れいを みる</button><div class="self-answer" hidden></div>' : '';
  function bindReveal(root, b, a) {
    const btn = root.querySelector('.reveal'), box = root.querySelector('.self-answer');
    if (btn) btn.onclick = () => {
      const lines = S.answer(b, '.self-text');
      box.innerHTML = `${lines.length ? OTVoice.buttonHTML('answer-listen', 'きく') : ''}<div class="self-text">${answerHTML(b, a)}</div>`;
      softBreaks(box); box.hidden = false; btn.hidden = true; btn.setAttribute('aria-expanded', 'true');
      if (lines.length) OTVoice.arrive(OTVoice.scope(box, lines, box.querySelector('#answer-listen')));
    };
  }
  // ゆびで なぞる 面。Chrome では、touch-action: none だけだと、なぞった すぐ あとの つぎの タップが きえる ことが ある（2027-01 に たしかめた）。touchstart を 止めると きえない。
  const ownTouch = x => x.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  // ゆびで かく・なぞる ための 面。host の 上に かさねる。画面の 向きが かわっても、かいた ものは のこす。
  function sketch(host) {
    const c = el('canvas', 'sketch'), ctx = c.getContext('2d');
    host.classList.add('sketch-host'); host.append(c); ownTouch(c);
    // ゆび 1本ごとに、まえの 位置を おぼえる（てのひらや 2本めの ゆびが ふれても、線が そこへ とんで つながらない）
    const last = new Map(); let w = 0, h = 0;
    const fit = () => {
      const r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1;
      if (!r.width || (Math.abs(r.width - w) < 1 && Math.abs(r.height - h) < 1)) return;
      const old = w ? c.cloneNode() : null;
      if (old) old.getContext('2d').drawImage(c, 0, 0);
      w = r.width; h = r.height; c.width = Math.round(w * d); c.height = Math.round(h * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      if (old) ctx.drawImage(old, 0, 0, w, h);
      ctx.lineWidth = 5; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = ctx.fillStyle = '#2F4F7D';
    };
    const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.onpointerdown = e => { fit(); try { c.setPointerCapture(e.pointerId); } catch {} const q = at(e); last.set(e.pointerId, q); ctx.beginPath(); ctx.arc(q[0], q[1], 2.5, 0, Math.PI * 2); ctx.fill(); e.preventDefault(); };
    c.onpointermove = e => { const p = last.get(e.pointerId); if (!p) return; const q = at(e); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); last.set(e.pointerId, q); };
    c.onpointerup = c.onpointercancel = e => { last.delete(e.pointerId); };
    if (window.ResizeObserver) new ResizeObserver(fit).observe(c); else requestAnimationFrame(fit);
    return { clear() { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); ctx.restore(); } };
  }
  function sketchPad(root, host, note) {
    const pad = sketch(host), p = el('p', 'self-note', `<span class="help">${rb(note)}</span> <button type="button" class="link-btn" id="wipe">ぜんぶ けす</button>`);
    host.after(p); p.querySelector('#wipe').onclick = pad.clear;
  }
  // 画面では 答え合わせを しない 問題（文で 答える・絵を かく など）。紙に ある 問題の 中身（ことばの わく・ひょう・かきだし）は、そのまま 見せる。
  const SELF_FIG = {
    ans: b => P.K.ans.html(b), fill: b => P.K.fill.html(b), table: b => P.K.table.html(b), pattern: b => P.K.pattern.html(b), sort: b => P.K.sort.html(b),
    write: b => b.pre || b.post || (b.labels || []).some(Boolean) ? P.K.write.html(b) : ''
  };
  // 数える 絵は、つぎの 問題でも 見ながら 考えられるように、おはなしの カードに おく（もんだいの カードに おくと、つぎの 問題で きえて しまう）
  const STAGE = { scene: b => P.K.scene.html(b), picto: b => P.K.picto.cards(b) };
  const stageOf = (b, sheet) => app.querySelector(`[data-stage="${sheet.q.indexOf(b)}"]`);
  function selfCheck(b, root) {
    const a = P.screenAnswer(b), fig = SELF_FIG[b.k] ? SELF_FIG[b.k](b) : '', example = a.kid.length || a.extra;
    // 子どもに 見せる 例が ない ときは、ボタンを 出さず、おうちの方むけの 説明（あれば）を はじめから 見せる。
    root.innerHTML = `${fig ? `<div class="self-fig">${fig}</div>` : ''}<p class="self-note help">${S.SELF.how}<br>${S.selfNote(a)}</p>
      ${example ? revealHTML(a) : a.adult.length ? `<div class="self-answer">${answerHTML(b, { kid: [], adult: a.adult, extra: '', free: false })}</div>` : ''}`;
    bindReveal(root, b, a);
    return { self: true, ready: () => true, correct: () => true, solve() {} };
  }
  function hiddenAnswers(b) {
    let n = 0; const out = [];
    for (const line of b.lines) for (const part of line.split('__').slice(0, -1)) {
      const own = part.match(/、\{(\w+)\} ＝ $/), check = b.checks[n++];
      out.push(own ? b.vals[own[1]] : Number(check.split('==')[1]));
    }
    return out;
  }

  const W = {
    calc: (b, root, ch) => { root.innerHTML = P.K.calc.html(b); return numberFields(root, [...root.querySelectorAll('.ln:not(.grow)')], (b.rows || [b]).map(r => P.evalExpr(r.e)), ch); },
    ans(b, root, ch) {
      const rows = b.rows || [b];
      root.innerHTML = P.K.ans.html(b);
      return numberFields(root, [...root.querySelectorAll('.ln')], rows.map(r => r.a), ch);
    },
    table(b, root, ch) {
      const blanks = b.rows.flat().filter(c => c && typeof c === 'object');
      root.innerHTML = P.K.table.html(b);
      return numberFields(root, [...root.querySelectorAll('td.blank')], blanks.map(c => c.a), ch);
    },
    fill(b, root, ch) {
      const answers = b.items.flatMap(i => String(i[1]).split('、'));
      root.innerHTML = P.K.fill.html(b);
      if (b.syms) return symFields(root, [...root.querySelectorAll('.bl i')], answers, b.syms, HELP.syms, ch);
      return numberFields(root, [...root.querySelectorAll('.bl i')], answers, ch);
    },
    hidden(b, root, ch) { root.innerHTML = P.K.hidden.html(b); return numberFields(root, [...root.querySelectorAll('.bl i')], hiddenAnswers(b), ch); },
    chart(b, root, ch) {
      root.innerHTML = P.K.chart.html(b);
      return numberFields(root, [...root.querySelectorAll('td')].filter(td => !td.textContent), b.blanks.slice().sort((x, y) => x - y), ch);
    },
    clocks(b, root, ch) {
      root.innerHTML = P.K.clocks.html(b);
      const caps = [...root.querySelectorAll('figcaption')];
      if (b.hours) {   // なんじ だけを 読む とけい（入学準備編）
        caps.forEach((c, i) => { c.innerHTML = `<b class="cno">${P.CIRC[i]}</b><i></i>じ`; });
        return numberFields(root, [...root.querySelectorAll('figcaption i')], b.items.map(t => t[0]), ch);
      }
      caps.forEach((c, i) => { c.innerHTML = `<b class="cno">${P.CIRC[i]}</b><i class="h"></i>じ <i class="m"></i><span class="mu">ふん</span>`; });
      // 10ぷん・20ぷん・30ぷん… と、15ふん・25ふん… の よみわけ
      const units = () => caps.forEach(c => { const v = Number(c.querySelectorAll('.fld')[1].textContent); c.querySelector('.mu').textContent = v && v % 10 === 0 ? 'ぷん' : 'ふん'; });
      const w = numberFields(root, [...root.querySelectorAll('figcaption i')], b.items.flat(), () => { units(); ch(); }), solve = w.solve;
      w.solve = () => { solve(); units(); };
      return w;
    },
    // もよう（かたち・かずの ならび）。紙は 1れつの ひょう。画面では、ますが 小さく なりすぎない ように はばに あわせて 2だん・3だんに 分け、ばんごうを ますの 上に 出す。
    pattern(b, root, ch, sheet) {
      const n = b.seq.length, blanks = b.free ? b.seq.map((_, i) => i) : b.blanks.slice().sort((x, y) => x - y);
      const html = `<ol class="pat-play${b.noidx ? ' num' : ''}" style="--n:${n}">${b.seq.map((v, i) => `<li>${b.noidx ? '' : `<small>${i + 1}</small>`}<span class="pc">${blanks.includes(i) ? '' : rb(v)}</span></li>`).join('')}</ol>`;
      const cells = () => { const list = root.querySelector('.pat-play'); rowsToFit(list, n); return [...list.querySelectorAll('.pc')].filter((_, i) => blanks.includes(i)); };
      if (b.free) {
        // じぶんで もようを つくる：同じ プリントの ほかの もようで つかった かたちを、わくを おして ならべる。
        const syms = S.freeSymbols(b, sheet);
        const st = b.seq.map(() => -1), a = P.screenAnswer(b);
        root.innerHTML = `${html}${helpLine(HELP.patternFree)}${revealHTML(a)}`;
        cells().forEach((pc, i) => symButton(pc, i, x => { st[i] = st[i] + 1 === syms.length ? -1 : st[i] + 1; x.textContent = st[i] < 0 ? '' : syms[st[i]]; x.classList.toggle('is-filled', st[i] >= 0); }));
        bindReveal(root, b, a);
        return { self: true, ready: () => true, correct: () => true, solve() {} };
      }
      root.innerHTML = html;
      if (b.seq.every(isNum)) return numberFields(root, cells(), blanks.map(i => b.seq[i]), ch);
      return symFields(root, cells(), blanks.map(i => b.seq[i]), [...new Set(b.seq)], HELP.pattern, ch, blanks);
    },
    ox(b, root, ch) {
      const st = b.items.map(() => null);
      const no = S.numbered(b.items.map(it => it[0])) ? choiceNo : () => '';
      root.innerHTML = `<div class="ox-list">${b.items.map((it, i) => `<div class="ox-row">${no(i)}<button type="button" class="fld sym" data-i="${i}" aria-label="○か ×を えらぶ"></button><span>${rb(it[0])}</span></div>`).join('')}</div>${helpLine(HELP.ox)}`;
      const paint = () => root.querySelectorAll('[data-i]').forEach((x, i) => { x.textContent = st[i] === null ? '' : st[i] ? '○' : '×'; x.classList.toggle('is-filled', st[i] !== null); });
      root.onclick = e => { const t = e.target.closest('[data-i]'); if (!t) return; const i = Number(t.dataset.i); st[i] = st[i] === true ? false : true; paint(); ch(); };
      return { ready: () => st.every(v => v !== null), correct: () => b.items.every((it, i) => Boolean(it[1]) === st[i]), solve: () => { b.items.forEach((it, i) => st[i] = Boolean(it[1])); paint(); } };
    },
    order(b, root, ch) {
      let st = b.items.map(() => 0);
      root.innerHTML = `<div class="ox-list">${b.items.map((it, i) => `<div class="ox-row"><button type="button" class="fld sym" data-i="${i}" aria-label="じゅんばんを つける"></button><span>${rb(it[0])}</span></div>`).join('')}</div>${helpLine(HELP.order, '<button type="button" class="link-btn" id="redo">やりなおす</button>')}`;
      const paint = () => root.querySelectorAll('[data-i]').forEach((x, i) => { x.textContent = st[i] || ''; x.classList.toggle('is-filled', st[i] > 0); });
      root.onclick = e => {
        if (e.target.closest('#redo')) st = st.map(() => 0);
        else { const t = e.target.closest('[data-i]'); if (!t || st[Number(t.dataset.i)]) return; st[Number(t.dataset.i)] = Math.max(...st) + 1; }
        paint(); ch();
      };
      return { ready: () => st.every(Boolean), correct: () => b.items.every((it, i) => it[1] === st[i]), solve: () => { st = b.items.map(it => it[1]); paint(); } };
    },
    pick(b, root, ch) {
      const free = b.a == null, many = Array.isArray(b.a);   // free = どれを えらんでも よい 問題、many = 2つ いじょう えらぶ 問題（もう いちど おすと とりけせる）
      const want = many ? b.a : [b.a], need = many && !/ぜんぶ/.test(b.p) ? want.length : 1;
      let st = [];
      const numbered = S.numbered(b.opts);
      root.innerHTML = `<div class="ot-choice-list">${b.opts.map((o, i) => `<button type="button" class="ot-choice-btn${numbered ? ' is-numbered' : ''}" data-i="${i}">${numbered ? choiceNo(i) + `<span>${rb(o)}</span>` : rb(o)}</button>`).join('')}</div>${many ? helpLine(S.helpOf(b)) : ''}`;
      const paint = () => root.querySelectorAll('[data-i]').forEach((x, i) => { x.classList.toggle('is-selected', st.includes(i)); x.setAttribute('aria-pressed', st.includes(i)); });
      root.onclick = e => { const t = e.target.closest('[data-i]'); if (!t) return; const i = Number(t.dataset.i); st = !many ? [i] : st.includes(i) ? st.filter(x => x !== i) : [...st, i]; paint(); ch(); };
      return { self: free, ready: () => st.length >= need, correct: () => free || (st.length === want.length && want.every(i => st.includes(i))), solve: () => { if (!free) { st = want.slice(); paint(); } } };
    },
    match(b, root, ch) {
      const st = b.l.map(() => -1); let cur = -1;
      root.innerHTML = `<div class="match-play"><div>${b.l.map((x, i) => `<button type="button" class="ot-choice-btn" data-l="${i}"><b></b>${rb(x)}</button>`).join('')}</div><div>${b.r.map((x, i) => `<button type="button" class="ot-choice-btn" data-r="${i}"><b></b>${rb(x)}</button>`).join('')}</div></div>${helpLine(HELP.match)}`;
      const paint = () => {
        root.querySelectorAll('[data-l]').forEach((x, i) => { x.classList.toggle('is-selected', i === cur); x.querySelector('b').textContent = st[i] >= 0 ? KANA[i] : ''; });
        root.querySelectorAll('[data-r]').forEach((x, i) => { const from = st.indexOf(i); x.querySelector('b').textContent = from >= 0 ? KANA[from] : ''; });
      };
      root.onclick = e => {
        const l = e.target.closest('[data-l]'), r = e.target.closest('[data-r]');
        if (l) cur = Number(l.dataset.l);
        else if (r && cur >= 0) { const i = Number(r.dataset.r), old = st.indexOf(i); if (old >= 0) st[old] = -1; st[cur] = i; cur = st.indexOf(-1); }
        paint(); ch();
      };
      return { ready: () => st.every(v => v >= 0), correct: () => st.every((v, i) => v === b.a[i]), solve: () => { b.a.forEach((v, i) => st[i] = v); cur = -1; paint(); } };
    },
    logic(b, root, ch) {
      const st = b.who.map(() => -1), sol = P.solveLogic(b)[0];
      root.innerHTML = `<div class="hints num"><b>ヒント</b><ol>${P.logicHints(b).map(h => `<li>${rb(h)}</li>`).join('')}</ol></div>
        <div class="logic-play">${b.who.map((w, i) => `<div class="logic-row"><span class="lab">${rb(w)}</span>${b.what.map((x, j) => `<button type="button" class="ot-choice-btn" data-w="${i}" data-x="${j}">${rb(x)}</button>`).join('')}</div>`).join('')}</div>`;
      const paint = () => root.querySelectorAll('[data-w]').forEach(x => x.classList.toggle('is-selected', st[Number(x.dataset.w)] === Number(x.dataset.x)));
      root.onclick = e => { const t = e.target.closest('[data-w]'); if (!t) return; st[Number(t.dataset.w)] = Number(t.dataset.x); paint(); ch(); };
      return { ready: () => st.every(v => v >= 0), correct: () => st.every((v, i) => v === sol[i]), solve: () => { sol.forEach((v, i) => st[i] = v); paint(); } };
    },
    rooms(b, root, ch) {
      const sol = P.solveRooms(b)[0], names = b.short || b.who, cells = b.floors * b.cols;
      const expect = Array.from({ length: cells }, (_, c) => { const w = sol.indexOf(c); return w < 0 ? 'x' : String(w); });
      let h = `<div class="hints num"><b>ヒント</b><ol>${P.roomHints(b).map(x => `<li>${rb(x)}</li>`).join('')}</ol></div><table class="rooms"><tbody>`;
      for (let f = b.floors; f >= 1; f--) { h += '<tr>'; for (let c = 0; c < b.cols; c++) h += `<td><small>${f}0${c + 1}</small><select data-c="${(f - 1) * b.cols + c}" aria-label="${f}0${c + 1}の へや"><option value="">？</option><option value="x">×</option>${names.map((n, i) => `<option value="${i}">${plain(n)}</option>`).join('')}</select></td>`; h += '</tr>'; }
      root.innerHTML = h + '</tbody></table>';
      const sels = [...root.querySelectorAll('select')].sort((x, y) => x.dataset.c - y.dataset.c);
      root.onchange = ch;
      return { ready: () => sels.every(s => s.value !== ''), correct: () => sels.every((s, c) => s.value === expect[c]), solve: () => sels.forEach((s, c) => s.value = expect[c]) };
    },
    maze(b, root, ch) {
      const R = b.g.length, C = b.g[0].length, sol = P.solveMaze(b)[0].map(p => p.join(','));
      let path = ['0,0'];
      root.innerHTML = `<table class="maze m${C} maze-play"><tbody>${b.g.map((row, r) => '<tr>' + row.map((v, c) => `<td><button type="button" data-p="${r},${c}">${r === 0 && c === 0 ? '<small>スタート</small>' : r === R - 1 && c === C - 1 ? '<small>ゴール</small>' : ''}${v}</button></td>`).join('') + '</tr>').join('')}</tbody></table>${helpLine(HELP.maze)}`;
      const paint = () => root.querySelectorAll('[data-p]').forEach(x => { x.classList.toggle('on', path.includes(x.dataset.p)); x.classList.toggle('last', path[path.length - 1] === x.dataset.p); });
      root.onclick = e => {
        const t = e.target.closest('[data-p]'); if (!t) return;
        const p = t.dataset.p, at = path.indexOf(p);
        if (at >= 0) path = path.slice(0, at + 1);
        else { const [r, c] = p.split(',').map(Number), [lr, lc] = path[path.length - 1].split(',').map(Number); if (Math.abs(r - lr) + Math.abs(c - lc) === 1) path.push(p); }
        paint(); ch();
      };
      paint();
      return { ready: () => path[path.length - 1] === (R - 1) + ',' + (C - 1), correct: () => path.join(' ') === sol.join(' '), solve: () => { path = sol.slice(); paint(); } };
    },
    bingo(b, root, ch) {
      const flat = b.g.flat(), st = flat.map(() => false);
      root.innerHTML = `<table class="tb bingo bingo-play"><tbody>${b.g.map((r, i) => '<tr>' + r.map((e, j) => `<td><button type="button" data-i="${i * r.length + j}">${P.fmtExpr(e)}</button></td>`).join('') + '</tr>').join('')}</tbody></table>${helpLine(HELP.bingo(b))}`;
      const paint = () => root.querySelectorAll('[data-i]').forEach((x, i) => x.classList.toggle('on', st[i]));
      root.onclick = e => { const t = e.target.closest('[data-i]'); if (!t) return; st[Number(t.dataset.i)] = !st[Number(t.dataset.i)]; paint(); ch(); };
      return { ready: () => st.some(Boolean), correct: () => flat.every((e, i) => (P.evalExpr(e) === b.target) === st[i]), solve: () => { flat.forEach((e, i) => st[i] = P.evalExpr(e) === b.target); paint(); } };
    },
    bars(b, root, ch) {
      const st = b.rows.map(() => 0);
      root.innerHTML = `<div class="bars-play" style="--n:${b.cells}">${b.rows.map((r, i) => `<div class="bar-row"><b>${rb(r[0])}</b><div class="bar-cells">${Array.from({ length: b.cells }, (_, n) => `<button type="button" data-r="${i}" data-n="${n + 1}" aria-label="${plain(r[0])} ${n + 1}">${n + 1}</button>`).join('')}</div></div>`).join('')}</div>${helpLine(HELP.bars)}`;
      const paint = () => root.querySelectorAll('[data-r]').forEach(x => { const on = Number(x.dataset.n) <= st[Number(x.dataset.r)]; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      root.onclick = e => { const t = e.target.closest('[data-r]'); if (!t) return; const r = Number(t.dataset.r), n = Number(t.dataset.n); st[r] = st[r] === n ? n - 1 : n; paint(); ch(); };
      return { ready: () => st.some(Boolean), correct: () => st.every((v, i) => v === b.rows[i][1]), solve: () => { b.rows.forEach((r, i) => st[i] = r[1]); paint(); } };
    },
    // えの グラフ：たてに ならぶ ますを、下から ぬる。できた グラフは、つぎの 問題で 見られるように おはなしの カードへ うつす
    picto(b, root, ch, sheet) {
      const want = b.cols.map(c => b.cards.filter(x => x === c).length), st = want.map(() => 0), name = c => P.ICONS[c.slice(1, -1)][0];
      root.innerHTML = P.K.picto.graph(b) + helpLine(HELP.picto);
      const cells = [...root.querySelectorAll('.picto td')].map((td, i) => {
        const c = i % b.cols.length, n = b.max - Math.floor(i / b.cols.length);
        td.innerHTML = `<button type="button" class="cell-btn" data-c="${c}" data-n="${n}" aria-label="${name(b.cols[c])} ${n}"></button>`;
        return { td, c, n };
      });
      const paint = () => cells.forEach(({ td, c, n }) => { td.classList.toggle('on', st[c] >= n); td.firstChild.setAttribute('aria-pressed', st[c] >= n); });
      root.onclick = e => { const t = e.target.closest('[data-c]'); if (!t) return; const c = Number(t.dataset.c), n = Number(t.dataset.n); st[c] = st[c] === n ? n - 1 : n; paint(); ch(); };
      paint();
      return { ready: () => st.some(Boolean), correct: () => st.every((v, i) => v === want[i]), solve: () => { want.forEach((v, i) => st[i] = v); paint(); }, done: () => stageOf(b, sheet).insertAdjacentHTML('beforeend', P.K.picto.graph(b, want)) };
    },
    // ばらばらの 絵から、きまった かずだけ えらんで ○を つける。mark = [絵, かず, なまえ]。○は つぎの 問題でも のこる
    scene(b, root, ch, sheet) {
      const kinds = sceneKinds(b), [kind, count] = b.mark, { st, paint } = markScene(stageOf(b, sheet).querySelector('.scene'), kinds, ch);
      root.innerHTML = helpLine(HELP.scene);
      return { ready: () => st.size > 0, correct: () => st.size === count && [...st].every(i => kinds[i] === kind), solve: () => { st.clear(); kinds.forEach((k, i) => { if (k === kind && st.size < count) st.add(i); }); paint(); } };
    },
    // ---- 入学準備編から ふやした 型 ----
    diff(b, root, ch) {
      const C = b.a[0].length, want = P.diffCells(b).map(([r, c]) => r * C + c), st = new Set();
      root.innerHTML = P.K.diff.html(b) + helpLine(HELP.diff);
      const cells = [...root.querySelectorAll('figure:last-child td')];
      cells.forEach((td, i) => { td.innerHTML = `<button type="button" class="cell-btn" data-i="${i}" aria-label="${i + 1}ばんめの ます">${td.innerHTML}</button>`; });
      const paint = () => cells.forEach((td, i) => td.classList.toggle('mk', st.has(i)));
      root.onclick = e => { const t = e.target.closest('[data-i]'); if (!t) return; const i = Number(t.dataset.i); if (st.has(i)) st.delete(i); else st.add(i); paint(); ch(); };
      return { ready: () => st.size > 0, correct: () => st.size === want.length && want.every(i => st.has(i)), solve: () => { st.clear(); want.forEach(i => st.add(i)); paint(); } };
    },
    walk(b, root, ch) {
      const opts = P.walkOpts(b), end = P.walkEnd(b), want = opts.indexOf(b.g[end[0]][end[1]]); let st = -1;
      root.innerHTML = `<div class="walk">${P.K.walk.fig(b)}<div class="ot-choice-list icon-choices">${opts.map((k, i) => `<button type="button" class="ot-choice-btn" data-i="${i}" aria-label="${P.ICONS[k][0]}">${P.icon(k)}</button>`).join('')}</div></div></div>`;
      const paint = () => root.querySelectorAll('[data-i]').forEach((x, i) => { x.classList.toggle('is-selected', i === st); x.setAttribute('aria-pressed', i === st); });
      root.onclick = e => { const t = e.target.closest('[data-i]'); if (!t) return; st = Number(t.dataset.i); paint(); ch(); };
      return { ready: () => st >= 0, correct: () => st === want, solve: () => { st = want; paint(); } };
    },
    paint(b, root, ch) {
      const rows = b.rows || [b], st = rows.map(() => new Set());
      root.innerHTML = P.K.paint.html(b) + helpLine(HELP.paint);
      [...root.querySelectorAll('.paint')].forEach((row, r) => [...row.querySelectorAll('i')].forEach((x, i) => {
        const btn = el('button', 'pdot'); btn.type = 'button'; btn.dataset.r = r; btn.dataset.i = i; btn.setAttribute('aria-label', `ひだりから ${i + 1}ばんめ`); x.replaceWith(btn);
      }));
      const paint = () => root.querySelectorAll('.pdot').forEach(x => { const on = st[x.dataset.r].has(Number(x.dataset.i)); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      root.onclick = e => { const t = e.target.closest('.pdot'); if (!t) return; const set = st[t.dataset.r], i = Number(t.dataset.i); if (set.has(i)) set.delete(i); else set.add(i); paint(); ch(); };
      return {
        ready: () => st.every(x => x.size > 0),
        correct: () => rows.every((r, n) => r.a ? r.a.length === st[n].size && r.a.every(i => st[n].has(i)) : st[n].size === r.count),
        solve: () => { rows.forEach((r, n) => { st[n].clear(); (r.a || Array.from({ length: r.count }, (_, i) => i)).forEach(i => st[n].add(i)); }); paint(); }
      };
    },
    dots(b, root, ch) {
      let n = 0;   // つないだ てんの かず
      root.innerHTML = P.K.dots.html(b) + helpLine(S.helpOf(b), '<button type="button" class="link-btn" id="redo">やりなおす</button>');
      const svg = root.querySelector('svg'), line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      line.setAttribute('class', 'dl play'); svg.prepend(line);
      svg.querySelectorAll('[data-d]').forEach(g => { g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', (Number(g.dataset.d) + 1) * (b.step || 1) + 'の てん'); });
      const paint = () => {
        line.setAttribute('points', b.pts.slice(0, n).concat(n === b.pts.length && b.closed !== false ? [b.pts[0]] : []).map(p => p.join(',')).join(' '));
        svg.querySelectorAll('[data-d]').forEach((g, i) => { g.classList.toggle('on', i < n); g.classList.toggle('next', i === n); });
      };
      // つぎの てんの 近く（てんの あいだの 半分より 少し 手前まで）を おせば つながる。小さい 画面で となりの てんと 当たりが かさなっても、まよわない。
      const near = e => {
        if (e.clientX == null || n >= b.pts.length) return false;
        const m = svg.getScreenCTM(); if (!m) return false;
        const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
        return Math.hypot(q.x - b.pts[n][0], q.y - b.pts[n][1]) <= 9;
      };
      const tap = e => {
        if (e.target.closest('#redo')) n = 0;
        else { const t = e.target.closest('[data-d]'); if (!(t && Number(t.dataset.d) === n) && !(e.type === 'click' && e.target.closest('svg') && near(e))) return; n++; }
        paint(); ch();
      };
      root.onclick = tap;
      root.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-d]')) { e.preventDefault(); tap(e); } };
      paint();
      return { ready: () => n === b.pts.length, correct: () => n === b.pts.length, solve: () => { n = b.pts.length; paint(); } };
    },
    road(b, root, ch) {
      const m = P.roadMaze(b), goal = (b.h - 1) + ',' + (b.w - 1); let path = ['0,0'];
      root.innerHTML = `<div class="road play">${P.roadSVG(b, false)}</div>${helpLine(HELP.road)}`;
      const svg = root.querySelector('svg'), NS = 'http://www.w3.org/2000/svg', line = document.createElementNS(NS, 'polyline');
      line.setAttribute('class', 'rl'); svg.append(line);
      for (let r = 0; r < b.h; r++) for (let c = 0; c < b.w; c++) {
        const hit = document.createElementNS(NS, 'rect');
        Object.entries({ x: c * 10, y: r * 10, width: 10, height: 10, class: 'hit', 'data-p': r + ',' + c, tabindex: 0, role: 'button', 'aria-label': `うえから ${r + 1}、ひだりから ${c + 1}の ます` }).forEach(([k, v]) => hit.setAttribute(k, v));
        svg.append(hit);
      }
      const paint = () => {
        line.setAttribute('points', path.map(p => { const [r, c] = p.split(',').map(Number); return (c * 10 + 5) + ',' + (r * 10 + 5); }).join(' '));
        svg.querySelectorAll('.hit').forEach(x => x.classList.toggle('last', x.dataset.p === path[path.length - 1]));
      };
      const tap = e => {
        const t = e.target.closest('[data-p]'); if (!t) return;
        const p = t.dataset.p, at = path.indexOf(p);
        if (at >= 0) path = path.slice(0, at + 1);
        else { const [r, c] = p.split(',').map(Number), [lr, lc] = path[path.length - 1].split(',').map(Number); if (!m.open(lr, lc, r, c)) return; path.push(p); }
        paint(); ch();
      };
      root.onclick = tap;
      root.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(e); } };
      paint();
      return { ready: () => path[path.length - 1] === goal, correct: () => path[path.length - 1] === goal, solve: () => { path = m.path.map(p => p.join(',')); paint(); } };
    },
    // なぞる 問題は、画面では ゆびで なぞる（答え合わせは しない）
    trace(b, root) {
      root.innerHTML = P.K.trace.html(b);
      // おてほんと、あいた ますを、それぞれ ひとまとまりに する（せまい 画面では、あいた ますが つぎの だんに おりる）
      root.querySelectorAll('.trow').forEach(row => {
        const all = el('span', 'trace-set');
        ['.tc.g', '.tc:not(.g)'].forEach(sel => { const cells = [...row.querySelectorAll(sel)]; if (cells.length) { const g = el('span', 'trace-part'); g.append(...cells); all.append(g); } });
        row.append(all);
      });
      sketchPad(root, root.firstElementChild, HELP.trace);
      return { self: true, ready: () => true, correct: () => true, solve() {} };
    },
    // えを かく 問題も、ゆびで かける（答え合わせは しない）
    draw(b, root) {
      const a = P.screenAnswer(b);
      root.innerHTML = `${P.K.draw.html(b)}${revealHTML(a)}`;
      sketchPad(root, root.firstElementChild, HELP.draw);
      bindReveal(root, b, a);
      return { self: true, ready: () => true, correct: () => true, solve() {} };
    },
    // なかまわけ：いろの ついた ことばが 入る なかまを おして いく。
    sort(b, root, ch) {
      const st = b.bank.map(() => -1); let cur = 0;
      root.innerHTML = `<div class="sort-play"><div class="sort-bank"></div>${b.groups.map((g, j) => `<div class="sort-group"><button type="button" class="sort-into" data-g="${j}">${rb(g[0])}</button><div class="sort-in" data-in="${j}"></div></div>`).join('')}</div>
        ${helpLine(HELP.sort)}`;
      const word = i => `<button type="button" class="sort-word${i === cur ? ' is-active' : ''}" data-w="${i}" aria-pressed="${i === cur}">${rb(b.bank[i])}</button>`;
      const paint = () => {
        root.querySelector('.sort-bank').innerHTML = b.bank.map((_, i) => st[i] < 0 ? word(i) : '').join('');
        b.groups.forEach((_, j) => { root.querySelector(`[data-in="${j}"]`).innerHTML = b.bank.map((_, i) => st[i] === j ? word(i) : '').join(''); });
      };
      root.onclick = e => {
        const w = e.target.closest('[data-w]'), g = e.target.closest('[data-g]');
        if (w) { cur = Number(w.dataset.w); st[cur] = -1; }
        else if (g && cur >= 0) { st[cur] = Number(g.dataset.g); cur = st.indexOf(-1); }
        else return;
        paint(); ch();
        if (w) root.querySelector(`[data-w="${cur}"]`).focus({ preventScroll: true });
      };
      paint();
      return {
        ready: () => st.every(v => v >= 0), correct: () => st.every((v, i) => b.groups[v][1].includes(b.bank[i])),
        solve: () => { b.bank.forEach((w, i) => { st[i] = b.groups.findIndex(g => g[1].includes(w)); }); cur = -1; paint(); }
      };
    },
    // おかいもの：ぴったりの かいかたを count とおり つくる。しなものを おすと、いろの ついた かごに 入る。
    combo(b, root, ch) {
      const n = b.count || 3, unit = rb(b.u || '[円|えん]'); let st = Array.from({ length: n }, () => []), cur = 0;
      const sum = r => st[r].reduce((t, i) => t + b.items[i][1], 0), key = r => st[r].slice().sort((x, y) => x - y).join(',');
      root.innerHTML = `<div class="combo-play">${st.map((_, r) => `<div class="combo-row" data-r="${r}"><button type="button" class="combo-no" aria-label="${r + 1}つめの かご">${P.CIRC[r]}</button><div class="combo-items"></div><span class="combo-sum"></span></div>`).join('')}</div>
        <div class="combo-shop">${b.items.map((it, i) => `<button type="button" class="ot-choice-btn" data-i="${i}">${rb(it[0])}<small>${it[1]}${unit}</small></button>`).join('')}</div>
        ${helpLine(HELP.combo)}`;
      const paint = () => root.querySelectorAll('.combo-row').forEach((row, r) => {
        row.classList.toggle('is-active', r === cur); row.classList.toggle('is-full', sum(r) === b.total); row.classList.toggle('is-over', sum(r) > b.total);
        row.querySelector('.combo-items').innerHTML = st[r].map((i, at) => `<button type="button" class="combo-chip" data-at="${at}" aria-label="${plain(b.items[i][0])}を もどす">${rb(b.items[i][0])}</button>`).join('');
        row.querySelector('.combo-sum').innerHTML = st[r].length ? `${sum(r)}${unit}` : '';
      });
      root.onclick = e => {
        const row = e.target.closest('.combo-row'), chip = e.target.closest('.combo-chip'), item = e.target.closest('[data-i]');
        if (row) { cur = Number(row.dataset.r); if (chip) st[cur].splice(Number(chip.dataset.at), 1); }
        else if (item) { st[cur].push(Number(item.dataset.i)); if (sum(cur) === b.total) { const open = st.findIndex((_, r) => sum(r) !== b.total); if (open >= 0) cur = open; } }
        else return;
        paint(); ch();
      };
      paint();
      return {
        ready: () => st.every(x => x.length),
        correct: () => st.every((_, r) => sum(r) === b.total) && new Set(st.map((_, r) => key(r))).size === n,
        why: () => S.comboWhy(b)[st.some((_, r) => sum(r) !== b.total) ? 0 : 1],
        solve: () => { st = P.combos(b).slice(0, n).map(c => c.flatMap(([i, k]) => Array(k).fill(i))); cur = 0; paint(); }
      };
    },
    amida(b, root, ch) {
      root.innerHTML = P.K.amida.fig(b) + '<div class="amida-pick"></div>';
      return W.match({ l: b.top, r: b.bottom, a: P.amidaMap(b) }, root.querySelector('.amida-pick'), ch);
    },
    chain(b, root, ch) {
      const blanks = b.seq.map((w, i) => w == null ? i : -1).filter(i => i >= 0), st = blanks.map(() => -1); let cur = 0;
      root.innerHTML = `<div class="chain play">${b.seq.map((w, i) => `${i ? '<i>→</i>' : ''}${w == null ? `<button type="button" class="cb" data-b="${blanks.indexOf(i)}" aria-label="あいて いる わく"></button>` : `<span>${rb(w)}</span>`}`).join('')}</div>
        <div class="ot-choice-list">${b.bank.map((w, i) => `<button type="button" class="ot-choice-btn" data-w="${i}">${rb(w)}</button>`).join('')}</div>${helpLine(HELP.chain)}`;
      const paint = () => root.querySelectorAll('[data-b]').forEach((x, n) => { x.textContent = st[n] >= 0 ? plain(b.bank[st[n]]) : ''; x.classList.toggle('is-active', n === cur); x.classList.toggle('is-filled', st[n] >= 0); });
      root.onclick = e => {
        const box = e.target.closest('[data-b]'), word = e.target.closest('[data-w]');
        if (box) cur = Number(box.dataset.b);
        else if (word) { st[cur] = Number(word.dataset.w); const next = st.indexOf(-1); if (next >= 0) cur = next; }
        else return;
        paint(); ch();
      };
      paint();
      return { ready: () => st.every(v => v >= 0), correct: () => st.every((v, n) => b.bank[v] === b.a[n]), solve: () => { b.a.forEach((w, n) => st[n] = b.bank.indexOf(w)); paint(); } };
    },
    // ---- 2027年1月に ふやした 型 ----
    // ことばづくり：いろの ついた わくに、下の 文字を 入れる（同じ 文字を 何回でも 使える）
    spell(b, root, ch) {
      const want = b.items.flatMap(it => it.b.map(i => [...it.w][i])), st = want.map(() => ''); let cur = 0;
      root.innerHTML = P.K.spell.html({ ...b, bank: null }) + `<div class="letter-bank">${b.bank.map((c, i) => `<button type="button" class="ot-tile-btn" data-c="${i}" data-say="${S.letterName(c)}">${c}</button>`).join('')}</div>${helpLine(HELP.spell)}`;
      const btns = [...root.querySelectorAll('.sc.hole')].map((x, i) => { const h = el('button', 'fld'); h.type = 'button'; h.dataset.h = i; h.setAttribute('aria-label', (i + 1) + 'ばんめの わく'); x.replaceWith(h); return h; });
      const paint = () => btns.forEach((x, i) => { x.textContent = st[i]; x.classList.toggle('is-active', i === cur); x.classList.toggle('is-filled', st[i] !== ''); });
      root.onclick = e => {
        const box = e.target.closest('[data-h]'), letter = e.target.closest('[data-c]');
        if (box) cur = Number(box.dataset.h);
        else if (letter) { st[cur] = b.bank[Number(letter.dataset.c)]; const next = st.indexOf(''); if (next >= 0) cur = next; }
        else return;
        paint(); ch();
      };
      paint();
      return { ready: () => st.every(Boolean), correct: () => st.every((v, i) => v === want[i]), solve: () => { want.forEach((c, i) => st[i] = c); paint(); } };
    },
    // おなじ かたちを かく：てんから てんへ なぞる（てんを 2つ じゅんに おしても よい）と、せんが ひける
    copy(b, root, ch) {
      const want = P.copyLines(b), given = b.half ? P.copyLines({ paths: b.give }) : new Set(), st = new Set(); let from = null, moved = null;
      root.innerHTML = P.K.copy.html(b) + helpLine(HELP.copy, '<button type="button" class="link-btn" id="redo">やりなおす</button>');
      const svg = root.querySelector('.to svg'), NS = 'http://www.w3.org/2000/svg', g = document.createElementNS(NS, 'g'), pull = document.createElementNS(NS, 'line');
      pull.setAttribute('class', 'pull'); svg.prepend(g, pull); ownTouch(svg);
      const xy = p => p.split(',').map(v => Number(v) * 20 + 8);
      const at = e => { const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; };
      const near = e => { const [x, y] = at(e), c = Math.round((x - 8) / 20), r = Math.round((y - 8) / 20); return c >= 0 && r >= 0 && c < b.n && r < (b.m || b.n) && Math.hypot(x - c * 20 - 8, y - r * 20 - 8) <= 9.5 ? c + ',' + r : null; };
      const paint = () => {
        g.innerHTML = [...st].map(t => { const [p, q] = t.split(' ').map(xy); return `<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`; }).join('');
        svg.querySelectorAll('circle').forEach((x, i) => x.classList.toggle('on', from === i % b.n + ',' + Math.floor(i / b.n)));
      };
      const join = to => {   // もう ある せんを なぞると きえる（はじめから かいて ある せんは、そのまま）
        const parts = P.unitLines(from.split(',').map(Number), to.split(',').map(Number)).filter(t => !given.has(t)), has = parts.every(t => st.has(t));
        parts.forEach(t => has ? st.delete(t) : st.add(t)); from = null;
      };
      const end = () => { moved = null; pull.removeAttribute('x1'); pull.classList.remove('on'); };
      svg.onpointerdown = e => {
        const p = near(e); if (!p) return;
        e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch {}
        if (from && from !== p) join(p); else if (from === p) from = null; else { from = p; moved = e.pointerId; }
        paint(); ch();
      };
      svg.onpointermove = e => {
        if (moved !== e.pointerId || !from) return;
        const [x1, y1] = xy(from), [x2, y2] = at(e);
        Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => pull.setAttribute(k, v)); pull.classList.add('on');
      };
      svg.onpointerup = svg.onpointercancel = e => {
        const p = moved === e.pointerId && from && near(e);
        end(); if (p && p !== from) join(p);
        paint(); ch();
      };
      root.querySelector('#redo').onclick = () => { st.clear(); from = null; paint(); ch(); };
      paint();
      return { ready: () => st.size > 0, correct: () => st.size === want.size && [...want].every(t => st.has(t)), solve: () => { st.clear(); want.forEach(t => st.add(t)); from = null; paint(); } };
    },
    bond(b, root, ch) { root.innerHTML = P.K.bond.html(b); return numberFields(root, [...root.querySelectorAll('.bx')], b.items.flatMap(P.bondHoles), ch); },
    search(b, root, ch) {
      const C = [...b.g[0]].length, want = P.searchCells(b).map(([r, c]) => r * C + c), st = new Set();
      root.innerHTML = P.K.search.html(b) + helpLine(HELP.search, '<button type="button" class="link-btn" id="redo">やりなおす</button>');
      const cells = [...root.querySelectorAll('.letters td')];
      cells.forEach((td, i) => { td.innerHTML = `<button type="button" class="cell-btn" data-i="${i}">${td.innerHTML}</button>`; });
      const paint = () => cells.forEach((td, i) => { td.classList.toggle('on', st.has(i)); td.firstChild.setAttribute('aria-pressed', st.has(i)); });
      root.onclick = e => {
        if (e.target.closest('#redo')) st.clear();
        else { const t = e.target.closest('[data-i]'); if (!t) return; const i = Number(t.dataset.i); if (st.has(i)) st.delete(i); else st.add(i); }
        paint(); ch();
      };
      paint();
      return { ready: () => st.size > 0, correct: () => st.size === want.length && want.every(i => st.has(i)), solve: () => { st.clear(); want.forEach(i => st.add(i)); paint(); } };
    },
    // すうじの ぬりえ：ますを おすと いろが つく。おした まま うごかすと、つづけて ぬれる
    nuri(b, root, ch) {
      const C = b.g[0].length, want = P.nuriCells(b).map(([r, c]) => r * C + c), st = new Set(); let on = null, last = null;
      root.innerHTML = P.K.nuri.html(b) + helpLine(HELP.nuri, '<button type="button" class="link-btn" id="redo">やりなおす</button>');
      const table = root.querySelector('.nuri'), cells = [...table.querySelectorAll('td')]; ownTouch(table);
      cells.forEach((td, i) => { td.innerHTML = `<button type="button" class="cell-btn" data-i="${i}" aria-label="うえから ${Math.floor(i / C) + 1}、ひだりから ${i % C + 1}の ます"></button>`; });
      const paint = () => cells.forEach((td, i) => { td.classList.toggle('on', st.has(i)); td.firstChild.setAttribute('aria-pressed', st.has(i)); });
      const put = list => { const to = list.filter(i => i >= 0 && st.has(i) !== on); to.forEach(i => on ? st.add(i) : st.delete(i)); if (to.length) { paint(); ch(); } };
      const at = (x, y) => { const t = document.elementFromPoint(x, y), cell = t && t.closest('[data-i]'); return cell && table.contains(cell) ? Number(cell.dataset.i) : -1; };
      table.onpointerdown = e => { const i = at(e.clientX, e.clientY); if (i < 0 || e.button) return; e.preventDefault(); on = !st.has(i); last = [e.clientX, e.clientY]; put([i]); };
      table.onpointermove = e => {
        if (on === null || !e.buttons) return;
        // ゆびを はやく うごかしても、とちゅうの ますを とばさない
        const [x, y] = last, dx = e.clientX - x, dy = e.clientY - y, n = Math.ceil(Math.hypot(dx, dy) / 8);
        put(Array.from({ length: n }, (_, k) => at(x + dx * (k + 1) / n, y + dy * (k + 1) / n))); last = [e.clientX, e.clientY];
      };
      table.onpointerup = table.onpointercancel = table.onpointerleave = () => { on = null; };
      table.onclick = e => { const t = e.target.closest('[data-i]'); if (t && e.detail === 0) { const i = Number(t.dataset.i); on = !st.has(i); put([i]); on = null; } };   // キーボードで おした とき
      root.querySelector('#redo').onclick = () => { st.clear(); paint(); ch(); };
      paint();
      return { ready: () => st.size > 0, correct: () => st.size === want.length && want.every(i => st.has(i)), solve: () => { st.clear(); want.forEach(i => st.add(i)); paint(); } };
    }
  };
  const PROMPT = S.PROMPT;

  /* ---------- 1まいを とく ---------- */
  // reportOnly：もう とけた プリントの「ほうこくタイム」だけを ひらく（ホームの きょうの カードから）
  function play(issue, index, reportOnly) {
    const list = P.flat(issue), e = list[index], s = e.s;
    const steps = s.q.filter(b => b.p || PROMPT[b.k]), figs = s.q.filter(b => !b.p && !PROMPT[b.k]);
    let pos = 0, helped = false, tries = 0, widget = null;
    const where = whereOf(e);
    try { localStorage.setItem(LAST, issue.id); } catch {}
    if (reportOnly && got(issue, index, e)) return report();
    const lines = S.storyLines(s), last = lines.length - 1;
    show(`<div class="ot-section-head"><span class="ot-eyebrow">${issue.label} ・ ${where}</span><button class="ot-ghost-btn" id="quit">いちらんに もどる</button></div>
      <div class="ot-play-grid sheet-play"><section class="ot-story-page ot-sheet" aria-label="おはなし"><h1 class="sheet-title">${rb(s.t)}</h1>
      ${OTVoice.buttonHTML('sheet-listen', 'おはなしを きく')}
      ${lines.map((l, i) => `<p class="ot-story-body${s.letter && i === last ? ' letter-from' : ''}" data-line="${i}">${rb(l)}</p>`).join('')}
      ${figs.map((b, i) => `<div class="fig-scroll" data-fig="${i}">${(P.K[b.k] || P.K.text).html(b)}</div>`).join('')}
      ${steps.filter(b => STAGE[b.k]).map(b => `<div class="fig-scroll" data-stage="${s.q.indexOf(b)}">${STAGE[b.k](b)}</div>`).join('')}</section>
      <section class="solve ot-notebook-card ot-sheet" aria-label="もんだい"></section></div>`, '.sheet-title');
    app.querySelector('#quit').onclick = () => go([['issue', issue.id]]);
    softBreaks(app.querySelector('.ot-story-page'));
    app.querySelectorAll('.scene').forEach(fitScene);
    figs.forEach((b, i) => { if (b.k === 'scene') markScene(app.querySelector(`[data-fig="${i}"] .scene`), sceneKinds(b)); });
    const story = OTVoice.scope(app.querySelector('.ot-story-page'), S.story(s), app.querySelector('#sheet-listen'));
    const solve = app.querySelector('.solve');
    // まえの もんだい（データの see）：といた ときの 画面を とって おいて、つぎの もんだいの 上に 見せる。うつした ものなので、さわっても かわらない
    const solved = new Map();
    const seenHTML = list => list.length ? `<div class="seen"><b class="seen-label">まえの もんだい${list.length > 1 ? '' : ` (${list[0].n})`}</b>${list.map(x => `<div class="seen-one" data-see="${x.n}">${list.length > 1 ? `<b>(${x.n})</b>` : ''}<div>${x.text ? `<p class="seen-p">${rb(x.b.p)}</p>` : ''}${x.lines ? `<div class="seen-a">${x.lines.map(l => `<p>${countRuby(l)}</p>`).join('')}</div>` : x.b.k === 'write' ? '' : '<div class="seen-fig fig-scroll"></div>'}</div></div>`).join('')}</div>` : '';
    function drawSeen({ n, b }) {
      const host = solve.querySelector(`[data-see="${n}"] .seen-fig`); if (!host) return;
      let from = solved.get(b);
      if (!from) { from = el('div'); W[b.k](b, from, () => {}, s).solve(); }
      const fig = from.cloneNode(true), ink = [...from.querySelectorAll('canvas')];
      // かいた えは、たてと よこの わりあいを かえずに 小さく する
      fig.querySelectorAll('canvas').forEach((c, i) => { c.getContext('2d').drawImage(ink[i], 0, 0); c.parentElement.style.cssText = `aspect-ratio:${c.width}/${c.height};height:auto;min-height:0`; });
      fig.querySelectorAll('.help, .self-note, .num-pad, .letter-bank, .ot-choice-list, .amida-pick, .reveal, .self-answer').forEach(x => (x.closest('p') || x).remove());
      fig.querySelectorAll('.is-active').forEach(x => x.classList.remove('is-active'));
      fig.querySelectorAll('button').forEach(x => { x.disabled = true; });
      fig.querySelectorAll('[tabindex]').forEach(x => { x.removeAttribute('tabindex'); x.removeAttribute('role'); });
      host.append(...fig.childNodes);
      const list = host.querySelector('.pat-play'); if (list) rowsToFit(list, list.children.length);
    }

    function step() {
      const b = steps[pos], seen = S.seen(b, s);
      tries = 0;
      OhanashiUI.settle();   // つぎの もんだいに かわった すぐあとの タップは うけながす（2度おしで とばさない）
      solve.innerHTML = `<div class="q-head"><span class="session-status">もんだい ${pos + 1} / ${steps.length}</span>${OTVoice.buttonHTML('q-listen', 'もんだいを きく')}</div><h2 class="ot-step-heading" tabindex="-1">${rb(b.p || (b.label ? b.label + '　' : '') + PROMPT[b.k])}</h2>
        ${b.hint ? `<p class="muted q-hint">${rb(b.hint)}</p>` : ''}${seenHTML(seen)}${P.cluesHTML(b)}<div class="widget fig-scroll"></div><div class="actions"><button class="ot-primary-btn" id="sheet-check"></button></div>`;
      const check = solve.querySelector('#sheet-check');
      const changed = () => { check.disabled = !widget.ready(); };
      widget = (S.modeOf(b, s) === 'self' ? selfCheck : W[b.k])(b, solve.querySelector('.widget'), changed, s);
      seen.forEach(drawSeen);
      softBreaks(solve);
      window.OTPlay.widget = widget;
      check.textContent = widget.self ? (pos + 1 === steps.length ? 'できた！ おしまい' : 'できた！ つぎへ') : 'これにする';
      check.onclick = () => widget.self ? next() : grade(b);
      changed();
      if (pos) {
        solve.querySelector('h2').focus({ preventScroll: true });
        if (solve.getBoundingClientRect().top < 60) solve.scrollIntoView();   // まえの もんだいの 下の ほうを 見て いた ときは、つぎの もんだいの はじめを 見せる
      }
      OTVoice.arrive(pos ? null : story, OTVoice.scope(solve, S.question(b, s), solve.querySelector('#q-listen')));
    }
    function grade(b) {
      const ok = widget.correct();
      OTVoice.stop();
      if (ok) playCorrectChime(); else { helped = true; tries++; }
      const why = widget.why ? widget.why() : S.RETRY[tries >= 2 ? 1 : 0];
      const dialog = el('dialog', 'ot-modal-card');
      dialog.setAttribute('aria-labelledby', 'sheet-feedback');
      dialog.innerHTML = `<div class="ot-stamp-badge ${ok ? 'ot-stamp-badge--ok' : 'ot-stamp-badge--retry'}" aria-hidden="true">${ok ? '✓' : '↻'}</div>
        <h2 id="sheet-feedback">${ok ? S.TITLE.ok : S.TITLE.again}</h2>
        ${OTVoice.buttonHTML('dialog-listen', 'きく')}
        ${ok ? `<div class="sheet-answer">${answerHTML(b)}</div>` : `<p class="retry-why">${rb(why)}</p>`}
        <div class="dialog-actions"><button class="ot-primary-btn" value="go" autofocus>${ok ? (pos + 1 === steps.length ? 'おしまい' : 'つぎの もんだいへ') : 'もう いちど やってみる'}</button>
        ${!ok && tries >= 2 ? '<button class="ot-ghost-btn" value="show">こたえを みる</button>' : ''}</div>`;
      app.append(dialog);
      softBreaks(dialog);
      dialog.onclick = ev => { const t = ev.target.closest('button[value]'); if (t) dialog.close(t.value); };
      dialog.onclose = () => {
        const how = dialog.returnValue; OTVoice.stop(); dialog.remove();
        if (ok && how === 'go') next();
        else if (how === 'show') { widget.solve(); solve.querySelector('#sheet-check').disabled = false; }
      };
      OhanashiUI.settle(450);   // 「これにする」の 2度おしで、よむ まえに とじて しまわないように
      dialog.showModal();
      dialog.scrollTop = 0;   // こたえが 長い とき、ボタンに あわせて 下まで おくられて しまうので、上から 見せる
      OhanashiUI.playStampAnimation(dialog.querySelector('.ot-stamp-badge'));
      OTVoice.arrive(OTVoice.scope(dialog, S.sheetDialog(b, ok, why), dialog.querySelector('#dialog-listen')));
    }
    function next() {
      OTVoice.stop();
      if (widget.done) widget.done();
      solved.set(steps[pos], solve.querySelector('.widget'));
      if (++pos < steps.length) return step();
      rec = load();
      const key = sid(issue, index);
      rec = { ...rec, [key]: { helped, date: new Date().toISOString(), ...(revOf(e) ? { rev: revOf(e) } : {}), ...(signed(issue, index, e) ? { sign: true } : {}) } };
      save();
      report();
    }
    // ほうこくタイム：とけた あとに、どう かんがえたかを おうちの 人に はなす。聞いた おうちの方が サイン（はなまる）を おす。
    function report() {
      const key = sid(issue, index), talk = P.talkOf(s, index + 2);
      const more = list.findIndex((x, i) => i > index && !got(issue, i, x));
      show(`<section class="ot-result-card report-card"><img class="ot-result-illust ot-illust" src="assets/result-cat.webp" width="420" height="546" alt=""><div class="ot-eyebrow">ちょうさ おしまい！</div>
        <h1>${rb(s.t)}</h1>${OTVoice.buttonHTML('report-listen', 'きく')}<p class="page-lead">${S.LEAD.report}</p>
        <div class="report-box"><span class="report-label">ほうこくタイム</span><p class="report-mission">${rb(talk.report)}</p></div>
        <div class="report-parent"></div>
        <div class="actions">${more >= 0 ? '<button class="ot-primary-btn" id="sheet-next">つぎの おはなしへ</button>' : ''}<button class="ot-ghost-btn" id="sheet-list">おはなしを えらぶ</button></div></section>`);
      // おうちの方むけの文には ふりがなを つけない（show の あとで 足す）。
      const parent = app.querySelector('.report-parent');
      parent.innerHTML = `<p class="ask-label">おうちの方へ：きょうの ひとこと</p><p class="ask-text"></p>
        <button type="button" class="sign-btn" id="sheet-sign"><span class="sign-mark">${HANAMARU}</span><span class="sign-text"></span></button>
        <details class="parent-tip"><summary>声かけのヒント・ほめどころを 見る</summary><div class="tip-body"></div></details>`;
      parent.querySelector('.ask-text').textContent = P.quote(talk.ask);
      const body = parent.querySelector('.tip-body');
      const section = (title, items, quote) => {
        items = [].concat(items || []).filter(Boolean);
        if (!items.length) return;
        body.append(el('h3', '', title));
        const ul = el('ul');
        items.forEach(t => { const li = document.createElement('li'); li.textContent = quote ? P.quote(t) : t; ul.append(li); });
        body.append(ul);
      };
      section('考え方のヒント', s.tip);
      section('ほめどころ', s.praise, true);
      // パズルの 種類ごとの まめちしきと くらしの話は、その種類の 1まいめにだけ 書いて ある（make-drills.cjs の TALK）。同じ 種類の ほかの まいでも 出す。
      const ofSet = k => s[k] || (s.set ? (list.find(x => x.s.set === s.set && x.s[k]) || e).s[k] : '');
      section('まめちしき', ofSet('know'));
      section('くらしで ためそう', ofSet('life'));
      const sign = parent.querySelector('#sheet-sign');
      const paint = () => {
        const on = signed(issue, index, e);
        sign.classList.toggle('is-signed', on); sign.setAttribute('aria-pressed', on);
        sign.querySelector('.sign-text').innerHTML = on ? '<b>はなまる！</b>ほうこく できたね' : '<b>おうちの方の サイン</b>ほうこくを 聞いたら、ここを おす';
      };
      sign.onclick = () => {
        rec = load();
        const entry = { ...(got(issue, index, e) || { helped, date: new Date().toISOString(), ...(revOf(e) ? { rev: revOf(e) } : {}) }) };
        if (entry.sign) delete entry.sign; else entry.sign = true;
        rec = { ...rec, [key]: entry }; save(); paint();
        OhanashiUI.settle(450);   // 2度おしで、おした サインが すぐ きえて しまわないように
        if (entry.sign) { playCorrectChime(); OhanashiUI.playStampAnimation(sign.querySelector('.sign-mark')); }
      };
      paint();
      if (more >= 0) app.querySelector('#sheet-next').onclick = () => go(sheetRoute(issue, more));
      app.querySelector('#sheet-list').onclick = () => go([['issue', issue.id]]);
      OTVoice.arrive(OTVoice.scope(app, S.sheetReport(s, index + 2), app.querySelector('#report-listen')));
    }
    step();
  }
  window.OTPlay = { play, issuePage, W, todaySheet };
})();
