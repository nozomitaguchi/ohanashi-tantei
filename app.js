let chimeContext;
function playCorrectChime(){try{chimeContext ||= new (window.AudioContext||window.webkitAudioContext)();const ctx=chimeContext;ctx.resume();const start=ctx.currentTime+.02;[880,1174.66].forEach((frequency,i)=>{const tone=ctx.createOscillator(),volume=ctx.createGain();tone.type='sine';tone.frequency.value=frequency;const time=start+i*.18;volume.gain.setValueAtTime(0,time);volume.gain.linearRampToValueAtTime(.13,time+.012);volume.gain.exponentialRampToValueAtTime(.001,time+.36);tone.connect(volume);volume.connect(ctx.destination);tone.start(time);tone.stop(time+.38)})}catch{}}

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

function show(html, focusSelector) {
  app.innerHTML = html;
  addRuby(app);
  const heading = app.querySelector(focusSelector || 'h1');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({preventScroll: true});
  }
  window.scrollTo(0, 0);
}

function card(kind, value, label, name, ids) {
  const done = ids.filter(id => saved[id]).length;
  return `<button class="card" data-${kind}="${value}"><span class="badge">${label}</span>
    <strong>${name}</strong><span class="card-count">とけた おはなし　${done} / ${ids.length}</span>
    <progress value="${done}" max="${ids.length}" aria-hidden="true"></progress></button>`;
}

function home() {
  stopVoice();
  const next = nextQuestions(saved, lastSet);
  const started = lastSet !== null || Object.keys(saved).length > 0;
  show(`<section class="hero"><div><div class="eyebrow">ことばから、答えを見つけよう。</div>
    <h1>おはなしの中に、<br>ヒントがある。</h1><p>よんで、式をつくって、考える。<br>きみも今日から、おはなし探偵。</p>
    <button class="primary" id="start">${!next.length ? 'もう一度 あそぶ' : started ? 'つづきから はじめる' : '５問から はじめる'}</button>
    <p class="muted">${next.length && started ? 'つぎは レベル ' + questions[next[0]].level + ' の ' + next.length + '問' : 'じぶんの ペースで、１問ずつ。'}</p></div>
    <div class="art"><img src="assets/notebook.svg" alt="くだものをかいたノートと虫めがね"></div></section>
    <div class="topline"><h2>少しずつ レベルアップ</h2><span class="muted">小１の 文章題</span></div>
    <div class="grid level-grid">${levels.map((name, i) => card('level', i + 1, 'LEVEL ' + (i + 1), name, sessions(i + 1).flat())).join('')}</div>`);
  app.querySelector('#start').onclick = () => start(next.length ? next : sessions(1)[0]);
  app.querySelectorAll('[data-level]').forEach(b => b.onclick = () => chooseLevel(Number(b.dataset.level)));
}

function chooseLevel(level) {
  stopVoice();
  const sets = sessions(level);
  show(`<div class="topline"><span class="eyebrow">LEVEL ${level} / ${sets.flat().length}問</span><button id="level-back">もどる</button></div>
    <h1 class="level-heading">${levels[level - 1]}</h1><p>チャレンジを えらぼう。とけた 問題も、もう一度 あそべるよ。</p>
    <div class="grid session-grid">${sets.map((ids, i) => card('session', i, 'おはなし ' + (5*i+1) + '〜' + (5*i+ids.length), 'チャレンジ ' + (i+1), ids)).join('')}</div>`);
  app.querySelector('#level-back').onclick = home;
  app.querySelectorAll('[data-session]').forEach(b => b.onclick = () => start(sets[Number(b.dataset.session)]));
}

function start(ids) {
  stopVoice();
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
  show(`<div class="topline"><span class="eyebrow">レベル ${q.level} ・ ${groups[q.g]}</span><button id="quit">一覧に もどる</button></div>
    <div class="session-status">${pos+1}問目 / ${sequence.length}問</div>
    <div class="progress" aria-hidden="true"><div style="width:${(pos+1)/sequence.length*100}%"></div></div>
    <div class="workspace"><section class="story" aria-label="おはなし">
    <button id="listen"></button><span role="status" id="voice-status"></span>
    ${q.t.split('\n').map(line => '<p>' + line + '</p>').join('')}</section>
    <section class="solve" aria-label="問題"></section></div>`, '.session-status');
  app.querySelector('#quit').onclick = () => chooseLevel(q.level);
  app.querySelector('#listen').onclick = listen;
  refreshVoiceButton();
  renderStep();
}

const stepNames = ['何を求める？', '式をつくる', '答えを見つける'];
function renderStep() {
  const solve = app.querySelector('.solve');
  const q = questions[sequence[pos]];
  let task;
  if (step === 0) {
    task = `<div class="choices">${q.ask.map((s,i) => `<button class="choice" data-choice="${i}">${s}</button>`).join('')}</div>`;
  } else if (step === 1) {
    const pieces = [...new Set([...expectedFormula(q).filter(Number.isInteger), ...(q.extra || [])])].sort((a,b) => a-b);
    task = `<p class="muted">わくに 入れる 数字や 記号を えらぼう。</p>
      <div class="formula">${formula.map((_,i) => `<button class="slot" data-slot="${i}"></button>`).join('')}<span>＝ ？</span></div>
      <div class="pieces">${[...pieces, '＋', '−'].map(v => `<button data-piece="${v}">${v}</button>`).join('')}</div>
      <p class="muted">同じ 数字も 使えるよ。わくを おすと 入れなおせるよ。</p>`;
  } else {
    task = `<div class="built-equation">${formula.join(' ')} ＝ ？</div><div class="numbers">
      ${Array.from({length:q.level >= 3 ? 21 : 11}, (_,i) => `<button data-choice="${i}">${i}</button>`).join('')}</div>`;
  }
  solve.innerHTML = `<div class="steps">${stepNames.map((s,i) => `<span ${i === step ? 'class="active" aria-current="step"' : ''}>${['①','②','③'][i]} ${s}</span>`).join('')}</div>
    <h2 tabindex="-1">${['何を 答えれば いいかな？','おはなしから 式をつくろう','答えは いくつ？'][step]}</h2>
    ${task}<div class="actions"><button class="primary" id="check">これにする</button>
    ${step === 2 ? '<button id="back-formula">式から 考える</button>' : ''}</div>`;
  addRuby(solve);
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
}

function syncControls() {
  app.querySelectorAll('[data-choice]').forEach(b => {
    const chosen = Number(b.dataset.choice) === selected;
    b.classList.toggle('selected', chosen);
    b.setAttribute('aria-pressed', chosen);
    b.disabled = solved;
  });
  app.querySelectorAll('[data-slot]').forEach((b,i) => {
    b.textContent = formula[i] ?? '？';
    b.classList.toggle('active', i === slot);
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
  step = next;
  selected = null;
  renderStep();
  app.querySelector('.solve h2').focus();
}

function advance() {
  stopVoice();
  results.push({helped});
  pos++;
  if (pos < sequence.length) newQuestion();
  else finish();
}

function checkAnswer() {
  const q = questions[sequence[pos]];
  const correct = step === 0 ? selected === q.target : step === 1 ? validFormula(q, formula) : selected === q.a;
  stopVoice();
  refreshVoiceButton();
  if (correct) playCorrectChime();
  else helped = true;
  if (correct && step === 2) {
    solved = true;
    recordAnswer();
    syncControls();
  }
  const detail = correct
    ? [q.why, q.ex + ' 式は ' + formula.join(' ') + ' です。', formula.join(' ') + ' ＝ ' + q.a + '。 ' + q.why][step]
    : ['最後の 文を よんでみよう。 ' + q.why, q.ex, 'つくった 式を 見て、もう一度 かぞえてみよう。'][step];
  const dialog = document.createElement('dialog');
  dialog.className = 'feedback-dialog';
  dialog.setAttribute('aria-labelledby', 'feedback-title');
  dialog.innerHTML = `<div class="feedback-mark ${correct ? '' : 'retry'}" aria-hidden="true">${correct ? '✓' : '↻'}</div>
    <h2 id="feedback-title">${correct ? (step === 2 ? '見つけたね！' : '手がかりが 見つかった！') : 'もう一度 考えてみよう'}</h2>
    <p>${detail}</p><div class="dialog-actions"><button class="primary" id="dialog-primary">${correct ? (step === 2 ? nextLabel() : 'つぎの 手がかりへ') : 'もう一度 考える'}</button>
    ${correct ? '<button id="review">おはなしを 見る</button>' : ''}</div>`;
  app.append(dialog);
  addRuby(dialog);
  dialog.onclose = () => {
    const next = dialog.returnValue === 'next';
    dialog.remove();
    if (next && correct) step === 2 ? advance() : changeStep(step + 1);
    else app.querySelector('#check')?.focus({preventScroll:true});
  };
  dialog.querySelector('#dialog-primary').onclick = () => dialog.close('next');
  const review = dialog.querySelector('#review');
  if (review) review.onclick = () => dialog.close();
  dialog.showModal();
}

function finish() {
  const level = questions[sequence[0]].level;
  const next = nextQuestions(saved, lastSet);
  show(`<div class="eyebrow">調査 おしまい！</div><h1>おはなしのヒント、<br>見つけられたね。</h1>
    <div class="score">${results.length}問</div><p>最後まで 考えた おはなしの数</p>
    <div class="note"><p>そのまま 見つけた　${results.filter(r=>!r.helped).length}問<br>考えなおして 見つけた　${results.filter(r=>r.helped).length}問</p></div>
    <div class="actions">${next.length ? '<button class="primary" id="continue">つぎの チャレンジへ</button>' : ''}
    <button id="again">おはなしを えらぶ</button></div>`);
  if (next.length) app.querySelector('#continue').onclick = () => start(next);
  app.querySelector('#again').onclick = () => chooseLevel(level);
}

function parents() {
  stopVoice();
  app.innerHTML = `<h1 tabindex="-1">おうちの方へ</h1><div class="note"><h2>計算の前に、何を聞かれたか考える</h2>
    <p>小学１年生向けの文章題${questions.length}問を５段階に分けました。１回のチャレンジは最大５問です。聞かれていることを選び、式を組み立ててから答えます。足し算だけの式は、数字の順序を入れ替えても正解です。</p>
    <p>「この数字は何の数？」「どうしてこの記号にしたの？」と聞いてみてください。同じりんごとみかんでも、全部の数と、どちらがいくつ多いかでは式が変わります。</p>
    <h2>読み聞かせ</h2><p>「おはなしを聞く」で問題文を再生します。${narratedQuestions.size}問には録音があり、ほかの問題にはブラウザの日本語読み上げを使います。使える音声は端末によって異なります。</p>
    <h2>この端末の記録</h2><p id="record-count" role="status"></p><p class="muted">答えに正解すると、このブラウザに記録します。「そのまま見つけた」は３段階を通して誤答がなかった問題です。</p>
    <button id="clear">記録を消す</button></div><div class="actions"><button id="return" class="primary">もどる</button></div>`;
  const count = app.querySelector('#record-count');
  const clear = app.querySelector('#clear');
  function updateCount() {
    const total = Object.keys(saved).length;
    count.textContent = total + ' / ' + questions.length + '問に正解しました。';
    clear.disabled = total === 0;
  }
  updateCount();
  clear.onclick = () => {
    if (!window.confirm('このブラウザの学習記録をすべて消しますか？')) return;
    try { localStorage.removeItem(lastSetKey); localStorage.setItem(storageKey, '{}'); }
    catch { count.textContent = '記録を消せませんでした。ブラウザの設定を確認してください。'; return; }
    lastSet = null;
    saved = {};
    updateCount();
  };
  app.querySelector('#return').onclick = home;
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

document.querySelector('#home').onclick = e => { e.preventDefault(); home(); };
document.querySelector('#parent').onclick = parents;
addRuby(document.querySelector('header'));
home();
