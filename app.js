let chimeContext;
function playCorrectChime(){OTVoice.hold(620);try{chimeContext ||= new (window.AudioContext||window.webkitAudioContext)();const ctx=chimeContext;ctx.resume();const start=ctx.currentTime+.02;[880,1174.66].forEach((frequency,i)=>{const tone=ctx.createOscillator(),volume=ctx.createGain();tone.type='sine';tone.frequency.value=frequency;const time=start+i*.18;volume.gain.setValueAtTime(0,time);volume.gain.linearRampToValueAtTime(.13,time+.012);volume.gain.exponentialRampToValueAtTime(.001,time+.36);tone.connect(volume);volume.connect(ctx.destination);tone.start(time);tone.stop(time+.38)})}catch{}}

const app = document.querySelector('#app');
const storageKey = 'storyDetectiveV2';
let saved = readProgress();
const lastSetKey = 'storyDetectiveLastSetV2';
let lastSet = null;
try { lastSet = localStorage.getItem(lastSetKey); } catch {}
let sequence = [], pos = 0, step = 0, formula = [], slot = 0;
let selected = null, helped = false, solved = false, results = [];

function readProgress() {
  try {
    let raw = localStorage.getItem(storageKey);
    if (raw === null) {
      const old = JSON.parse(localStorage.getItem('storyDetectiveV1')) || {};
      const retained = {};
      questions.forEach((q, id) => {
        if (q.legacy !== undefined && typeof old[q.legacy]?.helped === 'boolean') retained[id] = old[q.legacy];
      });
      raw = JSON.stringify(retained);
    }
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    return Object.fromEntries(Object.entries(data).filter(([key, value]) =>
      /^(0|[1-9]\d*)$/.test(key) && Number(key) < questions.length && typeof value?.helped === 'boolean'));
  } catch { return {}; }
}

function recordAnswer() {
  const id = sequence[pos];
  const current = readProgress();
  saved = {...saved, ...current, [id]: {helped, date: new Date().toISOString()}};
  try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch {}
}

/* ---------- りれき：ブラウザの「もどる」「すすむ」を、アプリの 画面に あわせる ---------- */
// iPad では 画面の 左はしからの スワイプが「もどる」に なる。なにも しないと サイトの そとへ 出て しまうので、
// 画面を うつる たびに りれきを つみ、「もどる」で ひとつ 前の 画面へ もどれる ように する。
// りれきの 1つ 1つに「ホームからの 道すじ」を もたせる。れい：[['level', 2], ['quiz', [10, 11, 12, 13, 14]]]
// 画面を うつる ボタンは、画面を かく 関数を じかに よばずに go(道すじ) を よぶ（ホームは go([])）。
// 問題の とちゅうや 結果の 画面は、りれきを ふやさない（quiz・sheet の 中の できごと）。
const SCREENS = {
  level: level => chooseLevel(level),
  quiz: ids => start(ids),
  parents: () => parents(),
  issue: id => OTPlay.issuePage(id),
  sheet: (id, index, report) => OTPlay.play(OTPrint.findIssue(id), index, Boolean(report)),
};
let route = [];       // いま 見せて いる 画面の 道すじ
let selfMoves = 0;    // じぶんで history.go した 回数。その popstate では 画面を かきなおさない
let selfTimer = 0;
const sameRoute = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const stateRoute = () => { const r = history.state && history.state.ot; return Array.isArray(r) ? r : []; };
function draw(path) {
  route = path;
  const last = path[path.length - 1];
  try {
    if (Array.isArray(last) && Object.prototype.hasOwnProperty.call(SCREENS, last[0])) SCREENS[last[0]](...last.slice(1));
    else home();
  } catch {
    route = [];
    home();
  }
}
function moveBack(steps) {
  selfMoves++;
  clearTimeout(selfTimer);
  selfTimer = setTimeout(() => { selfMoves = 0; }, 1000);   // りれきが うごかなかった ときの ほけん
  history.go(-steps);
}
function go(path) {
  let same = 0;
  while (same < route.length && same < path.length && sameRoute(route[same], path[same])) same++;
  try {
    if (same === route.length) {            // 先へ すすむ：1だん ごとに りれきを つむ
      for (let i = same + 1; i <= path.length; i++) history.pushState({ot: path.slice(0, i)}, '');
    } else if (same === path.length) {      // 前の 画面へ もどる：りれきも もどす
      moveBack(route.length - same);
    } else {                                // となりの 画面へ：いまの りれきを 書きかえる
      const keep = Math.min(route.length, path.length);
      history.replaceState({ot: path.slice(0, keep)}, '');
      for (let i = keep + 1; i <= path.length; i++) history.pushState({ot: path.slice(0, i)}, '');
    }
  } catch {}
  draw(path);
}
window.addEventListener('popstate', () => {
  if (selfMoves) {                          // go() が もどした ぶん。画面は もう かいて ある
    selfMoves--;
    if (!sameRoute(stateRoute(), route)) { try { history.replaceState({ot: route}, ''); } catch {} }
    return;
  }
  draw(stateRoute());                       // ブラウザの「もどる」「すすむ」
});
try { history.scrollRestoration = 'manual'; } catch {}

function show(html, focusSelector) {
  OTVoice.leave();
  app.innerHTML = html;
  addRuby(app);
  OhanashiUI.playViewTransition(app);
  OhanashiUI.animateProgressBars(app);
  const heading = app.querySelector(focusSelector || 'h1');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({preventScroll: true});
  }
  window.scrollTo(0, 0);
}

function card(kind, value, label, name, ids, tone) {
  const done = ids.filter(id => saved[id]).length;
  return `<button class="ot-level-card" data-${kind}="${value}"${tone ? ` data-tone="${tone}"` : ''}><span class="ot-level-badge">${label}</span>
    <strong class="ot-level-name">${name}</strong><span class="ot-progress-label">とけた おはなし　${done} / ${ids.length}</span>
    <span class="ot-progress-track" aria-hidden="true"><span class="ot-progress-fill" data-progress="${100 * done / ids.length}"></span></span></button>`;
}

// たんていの 3つの わざ（読む・考える・伝える）。プリントの表紙と 同じ ことばを 使う。
function wazaStrip() {
  const waza = window.OTPrint?.WAZA;
  return !waza ? '' : `<section class="waza-strip" aria-label="たんていの 3つの わざ"><h2>たんていの 3つの わざ</h2>
    <ol>${waza.map((w, i) => `<li><b>${i + 1}</b><span>${w[0]}</span><small>${w[1]}</small></li>`).join('')}</ol></section>`;
}

function home() {
  const next = nextQuestions(saved, lastSet);
  const started = lastSet !== null || Object.keys(saved).length > 0;
  show(`<section class="ot-hero"><div class="cover-copy"><div class="ot-eyebrow">小１の 文章題</div>
    <h1 class="ot-hero-title">おはなしの中に、<br>ヒントがある。</h1><p class="ot-hero-sub">おはなしをよんで、式をつくろう。</p>
    <div class="cover-actions"><button class="ot-primary-btn" id="start">${!next.length ? 'もう一度 あそぶ' : started ? 'つづきから はじめる' : '５問から はじめる'}</button>${OTVoice.buttonHTML('home-listen', '聞く')}</div>
    ${next.length && started ? `<p class="cover-resume">つぎは レベル ${questions[next[0]].level} の ${next.length}問</p>` : ''}</div>
    <div class="ot-hero-visual"><img class="ot-illust" src="assets/hero-cat.webp" width="720" height="540" decoding="async" alt="チェックのぼうしをかぶり、虫めがねをのぞくねこの探偵"></div></section>
    ${wazaStrip()}
    ${window.sheetTodayCard ? sheetTodayCard() : ''}
    <div class="ot-section-head level-head"><h2>レベルを えらぶ</h2><span class="muted">全５レベル · 50問</span></div>
    <div class="ot-level-grid">${levels.map((name, i) => card('level', i + 1, 'レベル ' + (i + 1), name, sessions(i + 1).flat())).join('')}</div>
    ${window.sheetHomeSection ? sheetHomeSection() : ''}
    <a class="print-banner" href="print.html"><span class="ot-level-badge">プリント</span>
    <strong>えんぴつで じっくり 考える プリントも あるよ</strong>
    <span class="muted">まいつき 28まい。PDFを ダウンロード（こたえ・声かけガイドつき）</span></a>`);
  app.querySelector('#start').onclick = () => { const ids = next.length ? next : sessions(1)[0]; go([['level', questions[ids[0]].level], ['quiz', ids]]); };
  app.querySelectorAll('[data-level]').forEach(b => b.onclick = () => go([['level', Number(b.dataset.level)]]));
  window.bindSheetHome?.(app);
  // はじめの 画面は、「よみあげ」が オンでも 自動では 読まない（ひらいた すぐは、ブラウザが 音を とめる）。
  OTVoice.scope(app, OTSpeech.homePage({ today: '', shelves: [], ...window.sheetHomeVoice?.(), levels }), app.querySelector('#home-listen')).auto = false;
}

function chooseLevel(level) {
  const sets = sessions(level);
  show(`<div class="ot-section-head"><span class="ot-eyebrow">レベル ${level} / ${sets.flat().length}問</span><button class="ot-ghost-btn" id="level-back">もどる</button></div>
    <div class="q-head"><h1 class="level-heading">${levels[level - 1]}</h1>${OTVoice.buttonHTML('list-listen', '聞く')}</div><p class="page-lead">${OTSpeech.LEAD.level}</p>
    <div class="ot-level-grid session-grid">${sets.map((ids, i) => card('session', i, 'おはなし ' + (5*i+1) + '〜' + (5*i+ids.length), 'チャレンジ ' + (i+1), ids, level)).join('')}</div>`);
  app.querySelector('#level-back').onclick = () => go([]);
  app.querySelectorAll('[data-session]').forEach(b => b.onclick = () => go([['level', level], ['quiz', sets[Number(b.dataset.session)]]]));
  OTVoice.arrive(OTVoice.scope(app, OTSpeech.listPage(OTSpeech.mark(levels[level - 1]), 'level', sets.map((ids, i) => ['チャレンジ ' + (i + 1), `[data-session="${i}"] .ot-level-name`])), app.querySelector('#list-listen')));
}

function start(ids) {
  const set = sessions(questions[ids[0]].level).find(group => group.includes(ids[0]));
  lastSet = String(set[0]);
  try { localStorage.setItem(lastSetKey, lastSet); } catch {}
  sequence = ids;
  pos = 0;
  results = [];
  newQuestion();
}

function newQuestion() {
  const q = questions[sequence[pos]];
  step = 0;
  formula = Array(expectedFormula(q).length).fill(null);
  slot = 0;
  selected = null;
  helped = solved = false;
  show(`<div class="ot-section-head"><span class="ot-eyebrow">レベル ${q.level} ・ ${groups[q.g]}</span><button class="ot-ghost-btn" id="quit">一覧に もどる</button></div>
    <div class="session-status">${pos+1}問目 / ${sequence.length}問</div>
    <div class="ot-progress-track ot-play-progress" aria-hidden="true"><div class="ot-progress-fill" style="width:${(pos+1)/sequence.length*100}%"></div></div>
    <div class="ot-play-grid"><section class="ot-story-page" aria-label="おはなし">
    ${OTVoice.buttonHTML('listen', 'おはなしを聞く')}
    ${q.t.split('\n').map((line,i,lines) => `<p class="${i === lines.length-1 ? 'ot-story-question' : 'ot-story-body'}" data-line="${i}">${line}</p>`).join('')}</section>
    <section class="solve ot-notebook-card" aria-label="問題"></section></div>`, '.session-status');
  app.querySelector('#quit').onclick = () => go([['level', q.level]]);
  renderStep(OTVoice.scope(app.querySelector('.ot-story-page'), OTSpeech.wordStory(q), app.querySelector('#listen')));
}

const stepNames = ['何を求める？', '式をつくる', '答えを見つける'];
// story：あたらしい おはなしの とき、「よみあげ」が オンなら おはなしから 続けて 読む
function renderStep(story) {
  const solve = app.querySelector('.solve');
  const q = questions[sequence[pos]];
  let task;
  if (step === 0) {
    task = `<div class="ot-choice-list">${q.ask.map((s,i) => `<button class="ot-choice-btn is-numbered" data-choice="${i}"><b class="choice-no">${i+1}</b><span>${s}</span></button>`).join('')}</div>`;
  } else if (step === 1) {
    const pieces = [...new Set([...expectedFormula(q).filter(Number.isInteger), ...(q.extra || [])])].sort((a,b) => a-b);
    task = `<p class="muted help-1">${OTSpeech.WORD_HELP[0]}</p>
      <div class="ot-formula-bar formula-input" style="--slots:${formula.length}">${formula.map((_,i) => `<button class="ot-formula-slot" data-slot="${i}"></button>`).join('')}<span>＝ ？</span></div>
      <div class="ot-tile-grid">${[...pieces, '＋', '−'].map(v => `<button class="ot-tile-btn ${typeof v === 'string' ? 'ot-tile-btn--op' : ''}" data-piece="${v}">${v}</button>`).join('')}</div>
      <p class="muted help-2">${OTSpeech.WORD_HELP[1]}</p>`;
  } else {
    task = `<div class="ot-formula-bar">${formula.join(' ')} ＝ ？</div><div class="ot-numpad">
      ${Array.from({length:q.level >= 3 ? 21 : 11}, (_,i) => `<button class="ot-tile-btn" data-choice="${i}">${i}</button>`).join('')}</div>`;
  }
  solve.innerHTML = `<div class="ot-step-tabs">${stepNames.map((s,i) => `<span class="ot-step-tab ${i === step ? 'is-active' : i < step ? 'is-done' : ''}" ${i === step ? 'aria-current="step"' : ''}>${['①','②','③'][i]} <span class="step-full">${s}</span><span class="step-short">${['なにを？','式','答え'][i]}</span></span>`).join('')}</div>
    <div class="q-head"><h2 class="ot-step-heading" tabindex="-1">${OTSpeech.ASK[step]}</h2>${OTVoice.buttonHTML('q-listen', '問題を聞く')}</div>
    ${task}<div class="actions"><button class="ot-primary-btn" id="check">これにする</button>
    ${step === 2 ? '<button class="ot-ghost-btn" id="back-formula">式から 考える</button>' : ''}</div>`;
  addRuby(solve);
  OhanashiUI.settle();
  solve.onclick = event => {
    const b = event.target.closest('button');
    if (!b || b.disabled) return;
    if (b.hasAttribute('data-choice')) selected = Number(b.dataset.choice);
    else if (b.hasAttribute('data-slot')) slot = Number(b.dataset.slot);
    else if (b.hasAttribute('data-piece')) {
      formula[slot] = slot % 2 ? b.dataset.piece : Number(b.dataset.piece);
      slot = (slot + 1) % formula.length;
    } else if (b.id === 'back-formula') return changeStep(1);
    else if (b.id === 'check') return solved ? advance() : checkAnswer();
    syncControls();
    if (b.disabled) solve.querySelector('[data-piece]:not(:disabled)')?.focus({preventScroll:true});
  };
  syncControls();
  OTVoice.arrive(story, OTVoice.scope(solve, OTSpeech.wordStep(q, step, formula), solve.querySelector('#q-listen')));
}

function syncControls() {
  app.querySelectorAll('[data-choice]').forEach(b => {
    const chosen = Number(b.dataset.choice) === selected;
    b.classList.toggle('is-selected', chosen);
    b.setAttribute('aria-pressed', chosen);
    b.disabled = solved;
  });
  app.querySelectorAll('[data-slot]').forEach((b,i) => {
    b.textContent = formula[i] ?? '？';
    b.classList.toggle('is-filled', formula[i] !== null);
    b.setAttribute('aria-pressed', i === slot);
    b.setAttribute('aria-label', (i+1) + '番目のわく、' + (i % 2 ? '記号' : '数字') + '、' + (formula[i] ?? 'から'));
  });
  app.querySelectorAll('[data-piece]').forEach(b => {
    b.disabled = (slot % 2 === 1) !== ['＋', '−'].includes(b.dataset.piece);
  });
  const check = app.querySelector('#check');
  check.disabled = step === 1 ? formula.includes(null) : selected === null;
  if (solved) {
    check.textContent = nextLabel();
    addRuby(check);
    app.querySelector('#back-formula').hidden = true;
  }
}

function nextLabel() {
  return pos + 1 === sequence.length ? '結果を 見る' : 'つぎの おはなしへ';
}

function changeStep(next) {
  OTVoice.stop();
  step = next;
  selected = null;
  renderStep();
  app.querySelector('.solve h2').focus();
}

function advance() {
  results.push({helped});
  pos++;
  if (pos < sequence.length) newQuestion();
  else finish();
}

function checkAnswer() {
  const q = questions[sequence[pos]];
  const correct = step === 0 ? selected === q.target : step === 1 ? validFormula(q, formula) : selected === q.a;
  OTVoice.stop();
  if (correct) playCorrectChime();
  else helped = true;
  if (correct && step === 2) {
    solved = true;
    recordAnswer();
    syncControls();
  }
  const lines = OTSpeech.wordFeedback(q, step, formula, correct), {TITLE} = OTSpeech;
  const dialog = document.createElement('dialog');
  dialog.className = 'ot-modal-card';
  dialog.setAttribute('aria-labelledby', 'feedback-title');
  dialog.innerHTML = `<div class="ot-stamp-badge ${correct ? 'ot-stamp-badge--ok' : 'ot-stamp-badge--retry'}" aria-hidden="true">${correct ? '✓' : '↻'}</div>
    <h2 id="feedback-title">${correct ? (step === 2 ? TITLE.done : TITLE.step) : TITLE.retry}</h2>
    ${OTVoice.buttonHTML('dialog-listen', '聞く')}
    <p>${lines.map((text, i) => `<span data-line="${i}">${text}</span>`).join(' ')}</p>${correct && step === 2 && q.talk ? `<p class="talk-prompt"><strong>はなして みよう</strong><span>${q.talk}</span></p>` : ''}<div class="dialog-actions"><button class="ot-primary-btn" id="dialog-primary" autofocus>${correct ? (step === 2 ? nextLabel() : 'つぎの 手がかりへ') : 'もう一度 考える'}</button>
    ${correct ? '<button class="ot-ghost-btn" id="review">おはなしを 見る</button>' : ''}</div>`;
  app.append(dialog);
  addRuby(dialog);
  if (correct && step === 2 && q.tip) {
    // おうちの方むけの文には ふりがなを つけない（addRuby の あとで 足す）。
    const tip = document.createElement('details');
    tip.className = 'parent-tip';
    tip.innerHTML = '<summary>おうちの方へ（声かけの例）</summary><p></p>';
    tip.querySelector('p').textContent = q.tip;
    dialog.querySelector('.dialog-actions').before(tip);
  }
  dialog.onclose = () => {
    const next = dialog.returnValue === 'next';
    OTVoice.stop();
    dialog.remove();
    if (next && correct) step === 2 ? advance() : changeStep(step + 1);
    else app.querySelector('#check')?.focus({preventScroll:true});
  };
  dialog.querySelector('#dialog-primary').onclick = () => dialog.close('next');
  const review = dialog.querySelector('#review');
  if (review) review.onclick = () => dialog.close();
  OhanashiUI.settle(450);   // 「これにする」の 2度おしで、読む まえに とじて しまわないように
  dialog.showModal();
  dialog.scrollTop = 0;   // ひくい 画面で 中身が 長い とき、ボタンに あわせて 下まで おくられないように、見出しから 見せる
  OhanashiUI.playStampAnimation(dialog.querySelector('.ot-stamp-badge'));
  OTVoice.arrive(OTVoice.scope(dialog, OTSpeech.wordDialog(q, step, formula, correct), dialog.querySelector('#dialog-listen')));
}

function finish() {
  const level = questions[sequence[0]].level;
  const next = nextQuestions(saved, lastSet);
  show(`<section class="ot-result-card"><img class="ot-result-illust ot-illust" src="assets/result-cat.webp" width="420" height="546" alt=""><div class="ot-eyebrow">調査 おしまい！</div><h1>おはなしのヒント、<br>見つけられたね。</h1>
    ${OTVoice.buttonHTML('report-listen', '聞く')}
    <div class="score">${results.length}問</div><p>最後まで 考えた おはなしの数</p>
    <div class="ot-result-stats"><div class="ot-stat-box">そのまま 見つけた<br>${results.filter(r=>!r.helped).length}問</div><div class="ot-stat-box">考えなおして 見つけた<br>${results.filter(r=>r.helped).length}問</div></div>
    <div class="report-box"><span class="report-label">ほうこくタイム</span><p class="report-mission">${OTSpeech.WORD_REPORT}</p></div>
    <div class="report-parent"></div>
    <div class="actions">${next.length ? '<button class="ot-primary-btn" id="continue">つぎの チャレンジへ</button>' : ''}
    <button class="ot-ghost-btn" id="again">おはなしを えらぶ</button></div></section>`);
  // おうちの方むけの文には ふりがなを つけない（show の あとで 足す）。
  app.querySelector('.report-parent').innerHTML = `<p class="ask-label">おうちの方へ：きょうの ひとこと</p>
    <p class="ask-text">「${results.some(r => r.helped) ? '考えなおして見つけたのは、どのお話？ どこで気がついたの？' : 'いちばん むずかしかったのは、どのお話？ どうやって考えたの？'}」</p>`;
  if (next.length) app.querySelector('#continue').onclick = () => go([['level', questions[next[0]].level], ['quiz', next]]);
  app.querySelector('#again').onclick = () => go([['level', level]]);
  OTVoice.arrive(OTVoice.scope(app, OTSpeech.wordReport(), app.querySelector('#report-listen')));
}

function parents() {
  OTVoice.leave();
  const waza = window.OTPrint?.WAZA || [];
  const role = ['お話のどこに何が書いてあるかを見つけます。', '絵や表、式にして、すじ道を立てます。', 'どう考えたかを、おうちの方に話します。'];
  app.innerHTML = `<article class="ot-parent-article"><h1 tabindex="-1">おうちの方へ</h1><div class="note">
    <h2>おはなし探偵が大切にしていること</h2>
    <p>おはなし探偵は、答えを出す練習である前に、<strong>親子で「読んで・考えて・話す」10分</strong>をつくるための道具です。お子さんは探偵になって、三つの「わざ」を使います。</p>
    <ol class="waza-list">${waza.map((w, i) => `<li><b>${w[0]}</b><span>${w[1]}</span>${role[i]}</li>`).join('')}</ol>
    <p>三つめの「ほうこく」が、いちばんの山場です。人に説明しようとすると、分かったつもりだったところがはっきりし、考えが自分のものになります。うまく話せなくてもかまいません。話そうとすること自体が練習です。</p>
    <h2>おうちの方の三つの役わり</h2>
    <ul class="role-list"><li><strong>聞く。</strong>お子さんの「ほうこく」を、とちゅうで直さずに最後まで聞きます。</li>
    <li><strong>たずねる。</strong>画面やプリントに出る「きょうの ひとこと」を、そのまま聞いてみてください。答えを確かめるためではなく、考えを聞くための問いです。</li>
    <li><strong>みとめる。</strong>「表にしてから数えたね」のように、やり方や取り組み方を言葉にしてほめます。画面ではサイン（はなまる）、プリントではサインのらんを使います。</li></ul>
    <h2>つまずいたときは</h2>
    <p>三つの「わざ」のどこで止まっているかを探します。</p>
    <ul class="role-list"><li><strong>読む。</strong>お話の場面がつかめていないときは、いっしょに声に出して読み、「だれが出てきた？」「聞かれているのは何？」とたずねます。</li>
    <li><strong>考える。</strong>どう進めるかでまよっているときは、丸をかく、おはじきを並べる、表にする。数を小さくして考えるのも手です。</li>
    <li><strong>伝える。</strong>分かっているのに書けない、言えないときは、おうちの方が言葉をおぎなってかまいません。口で言えれば十分です。</li></ul>
    <p>答えがちがっていたら、「ちがうよ」の前に「どう考えたの？」と聞いてみてください。話しているうちに、自分で気づくことがよくあります。やりたがらない日は、1問だけでも十分です。</p>
    <h2>文章題（${questions.length}問）</h2>
    <p>小学１年生向けの文章題を５段階に分けました。１回のチャレンジは最大５問です。聞かれていることを選び、式を組み立ててから答えます。足し算だけの式は、数字の順序を入れ替えても正解です。</p>
    <p>「この数字は何の数？」「どうしてこの記号にしたの？」と聞いてみてください。同じりんごとみかんでも、全部の数と、どちらがいくつ多いかでは式が変わります。答えが合うと、お話にちなんだ「はなして みよう」の問いかけと、おうちの方への声かけの例が出ます。</p>
    <h2>よんで かんがえる</h2><p>プリントと同じお話を、画面で１問ずつ解けます。○×、順番、線つなぎ、表、時計、推理、数の迷路などは、その場で答え合わせをします。文で答える問題は、答えの例を見て、お子さんと一緒に確かめてください。</p>
    <p>１まい終わると「ほうこくタイム」になります。お題にそってお子さんの話を聞き、「きょうの ひとこと」をたずねたら、サインをおしてください。はなまるがつきます。ホームの「きょうの ちょうさ」からは、つづきの１まいをすぐに始められます。</p>
    <h2>印刷して使うプリント</h2><p>紙に書いて取り組めるプリントを、月ごとに28まい用意しています。年長さんの入学準備編から１年生の３学期まで、やさしい順にならんでいるので、月にこだわらず、お子さんが「できる」と思える号から始めてください。文章題のほか、読みとり・表・時計・推理パズルも入っています。どのプリントの下にも、お子さんの「ほうこく」のお題と、おうちの方の「きょうの ひとこと」をのせました。<a href="print.html">プリントの一覧</a>から、A4のPDFと「解答例・声かけガイド」をダウンロードできます。ガイドには、ほめどころや、お子さんの「なんで？」に答えるための豆知識も入っています。</p>
    <h2>読み上げ</h2><p>文字を読むのがまだむずかしいお子さんも、耳で聞いて取り組めます。お話、問題、答えの選択肢、答え合わせ、ほうこくのお題に「聞く」ボタンがあり、読んでいるところに色がつきます。選択肢には番号がついていて、「1番、…」と読みます。</p>
    <p>画面の上の<strong>「よみあげ」をオン</strong>にすると、新しい問題が出るたびに自動で読みます。文や選択肢、数字のボタンをさわると、そこだけを読みます。オンかオフかは、この端末に残ります。</p>
    <p>録音がまだない文と、録音を読みこめないときは、端末の日本語音声で読みます（声は端末によってちがい、読みまちがえることがあります）。</p>
    <h2>この端末の記録</h2><p id="record-count" role="status"></p><p class="muted">答えに正解すると、このブラウザに記録します。「そのまま見つけた」は３段階を通して誤答がなかった問題です。記録はこの端末の中だけに保存され、外には送られません。</p>
    <button class="ot-ghost-btn" id="clear">記録を消す</button></div><div class="actions"><button id="return" class="ot-primary-btn">もどる</button></div></article>`;
  OhanashiUI.playViewTransition(app);
  const count = app.querySelector('#record-count');
  const clear = app.querySelector('#clear');
  function updateCount() {
    const total = Object.keys(saved).length;
    const sheets = window.sheetRecordCount ? sheetRecordCount() : 0;
    const signs = window.sheetSignCount ? sheetSignCount() : 0;
    count.textContent = total + ' / ' + questions.length + '問に正解しました。' + (sheets ? '「よんで かんがえる」は ' + sheets + 'まい 終わりました' + (signs ? '（サイン ' + signs + 'まい）。' : '。') : '');
    clear.disabled = total === 0 && sheets === 0;
  }
  updateCount();
  clear.onclick = () => {
    if (!window.confirm('このブラウザの学習記録をすべて消しますか？')) return;
    try { localStorage.removeItem(lastSetKey); localStorage.setItem(storageKey, '{}'); }
    catch { count.textContent = '記録を消せませんでした。ブラウザの設定を確認してください。'; return; }
    lastSet = null;
    saved = {};
    window.clearSheetRecords?.();
    updateCount();
  };
  app.querySelector('#return').onclick = () => go([]);
  app.querySelector('h1').focus();
  window.scrollTo(0,0);
}

window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === lastSetKey || event.key === null) {
    saved = readProgress();
    try { lastSet = localStorage.getItem(lastSetKey); } catch {}
    if (app.querySelector('#start')) home();
    else if (app.querySelector('#record-count')) parents();
  }
});

document.querySelector('#home').onclick = e => { e.preventDefault(); go([]); };
document.querySelector('#parent').onclick = () => go([['parents']]);
addRuby(document.querySelector('header'));
// 読みこみなおした ときは ホームから。りれきが 先へ すすんだ ままなら、ホームの 位置まで もどして おく。
if (stateRoute().length) { try { moveBack(stateRoute().length); } catch {} }
home();
