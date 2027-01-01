/* おはなし探偵 — よみあげ（「きく」ボタンと、「よみあげ」の 切りかえ）
 * 読む 文は speech.js が 決める。ここは 声を 出す・読んで いる ところを 光らせる・とめる だけ。
 *
 *   const story = OTVoice.scope(カード, 台本, ボタン)  … ボタンを おすと 台本を 順に 読む。もう一度 おすと とまる
 *   OTVoice.arrive(story, question)                    … 新しい 問題が 出た とき。「よみあげ」が オンなら 続けて 読む
 *   OTVoice.stop()                                      … とめる
 *   OTVoice.hold(ミリ秒)                                … つぎの 自動の よみあげを 待たせる（せいかいの チャイムと かさねない）
 *   OTVoice.leave()                                     … 画面を かえる とき（app.js の show が よぶ）。とめて、前の 画面の 台本を わすれる
 *
 * 「よみあげ」が オンの ときは、文や 選択肢を おすと そこだけを 読む。
 * 声は 録音（audio/v/<鍵>.mp3。鍵は 読む 文から 決まる）。1つの カードの 中に 録音の ない 文が あれば、
 * その カードは はじめから 端末の 日本語音声で 読む（とちゅうで 声が かわると 聞きにくいので）。 */
(function () {
  'use strict';
  const S = window.OTSpeech, synth = window.speechSynthesis;
  const KEY = 'storyDetectiveReadAloudV1';
  const recorded = new Set(window.OT_VOICE || []);
  const GAP = 420, AFTER_NUMBER = 90;             // 文と 文の あいだ、「1ばん」と 選択肢の あいだ（ミリ秒）
  const player = new Audio();                     // 1つを 使いまわす（iPhone・iPad は、指で おした ときに 鳴らした ものだけが、あとから じぶんで 鳴らせる）
  player.preload = 'auto';
  let scopes = [], run = null, note = null, auto = false, primed = false, unlocked = false, holdUntil = 0;
  const explained = new Set();                    // 自動で 読む ときに、もう 読んだ 使いかたの 説明
  try { auto = localStorage.getItem(KEY) === '1'; } catch {}

  /* ---------- 声 ---------- */
  const NUMBER = n => `${n}ばん`;
  const parts = seg => [...(seg.no ? [NUMBER(seg.no)] : []), ...(seg.m ? [seg.m] : [])];
  const hasClips = seg => parts(seg).every(m => recorded.has(S.key(m)));
  const clipOf = m => `audio/v/${S.key(m)}.mp3`;
  // 端末の 声：効果音の ような 声（Eddy・Grandma など）が 先に ならぶ 端末が あるので、読み聞かせに 向いた 声を 先に えらぶ。
  const ODD = /Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Bubbles|Jester|Organ/i, GOOD = /Kyoko|O-?[Rr]en|Siri|Nanami|Google|Haruka|Ayumi|Hattori|Otoya/i;
  function japaneseVoice() {
    const list = synth ? synth.getVoices().filter(v => /^ja(?:[-_]|$)/i.test(v.lang)) : [];
    const score = v => (ODD.test(v.name) ? -4 : 0) + (GOOD.test(v.name) ? 2 : 0) + (/enhanced|premium|拡張|プレミアム/i.test(v.name + v.voiceURI) ? 1 : 0);
    return list.sort((a, b) => score(b) - score(a))[0];
  }
  const canSpeak = () => Boolean(synth && window.SpeechSynthesisUtterance && (japaneseVoice() || synth.getVoices().length === 0));
  const canRead = scope => scope.segs.every(hasClips) || canSpeak();

  /* ---------- 読む ---------- */
  function stop() {
    const old = run;
    run = null;
    if (!old) return;
    clearTimeout(old.timer);
    player.onended = player.onerror = null;
    player.pause();
    if (synth) synth.cancel();
    unmark();
    scopes.forEach(paintButton);
  }
  function leave() { stop(); scopes = []; note?.classList.remove('is-on'); }
  // scope を 順に 読む。automatic：「よみあげ」で 自動で 読む とき（同じ 使いかたの 説明は 1回だけ）
  function read(list, automatic) {
    stop();
    const items = list.flatMap(scope => {
      const segs = scope.segs.filter(s => !s.quiet && !(automatic && (s.more || (s.help && explained.has(s.m)))));
      const clip = segs.every(hasClips);
      return segs.map(seg => ({ scope, seg, clip }));
    });
    if (!items.length) return;
    const mine = run = { items, at: -1, timer: 0, moved: false }, wait = automatic ? holdUntil - performance.now() : 0;
    if (items.some(x => !x.clip)) prime();
    if (wait > 0) { items.slice(0, 2).filter(x => x.clip).forEach(x => parts(x.seg).map(clipOf).forEach(warm)); mine.timer = setTimeout(() => next(mine), wait); }
    else next(mine);
  }
  // せいかいの チャイムが 鳴りおわるまで、自動の よみあげを 待たせる
  const hold = ms => { holdUntil = performance.now() + ms; };
  // iPhone・iPad では、指で おした ときに 1度 鳴らした ものだけが、あとから じぶんで 鳴らせる。「よみあげ」が オンなら、はじめに おした ときに 音の ない ものを 鳴らして おく。
  function prime() {
    if (primed || !synth) return;
    primed = true;
    const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u);
  }
  const SILENT = 'data:audio/wav;base64,' + btoa('RIFF\xec\x00\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00@\x1f\x00\x00@\x1f\x00\x00\x01\x00\x08\x00data\xc8\x00\x00\x00' + '\x80'.repeat(200));
  document.addEventListener('click', () => {
    if (!auto || unlocked) return;
    prime();
    if (!run) { player.src = SILENT; player.play().then(() => { unlocked = true; }, () => {}); }
  }, true);
  function next(mine) {
    if (run !== mine) return;
    unmark();
    if (++mine.at >= mine.items.length) { stop(); return; }
    const item = mine.items[mine.at];
    if (item.seg.help) explained.add(item.seg.m);
    scopes.forEach(paintButton);
    mark(item, mine);
    const done = () => { if (run !== mine) return; mine.timer = setTimeout(() => next(mine), mine.at + 1 < mine.items.length ? GAP : 0); };
    if (item.clip) playClips(mine, item, done); else speak(mine, item, done);
  }
  function playClips(mine, item, done) {
    const files = parts(item.seg).map(clipOf); let i = 0;
    const failed = () => {                        // 録音を 読みこめない ときは、この カードの のこりを 端末の 声で 読む
      if (run !== mine) return;
      player.onended = player.onerror = null;
      mine.items.forEach(x => { if (x.scope === item.scope) x.clip = false; });
      speak(mine, item, done);
    };
    const play = () => {
      player.onended = () => { if (run !== mine) return; if (++i < files.length) mine.timer = setTimeout(play, AFTER_NUMBER); else done(); };
      player.onerror = failed;
      player.src = ready.get(files[i]) || files[i];
      player.play().then(() => { unlocked = true; }, e => { if (run !== mine || e.name === 'AbortError') return; if (e.name === 'NotAllowedError') stop(); else failed(); });
    };
    play();
    const after = mine.items[mine.at + 1];        // つぎの 録音を 先に 読みこんで おく
    [...files.slice(1), ...(after && after.clip ? parts(after.seg).map(clipOf) : [])].forEach(warm);
  }
  // 先に 読みこんだ 録音（なまえ → 手もとの 場所）。文と 文の あいだで 待たせない ため。ふえすぎない ように 80こまで
  const ready = new Map(), loading = new Set();
  function warm(url) {
    if (ready.has(url) || loading.has(url)) return;
    loading.add(url);
    fetch(url).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(b => {
      ready.set(url, URL.createObjectURL(b));
      if (ready.size > 80) { const [old, at] = ready.entries().next().value; if (player.src !== at) { ready.delete(old); URL.revokeObjectURL(at); } }
    }).catch(() => {}).finally(() => loading.delete(url));
  }
  function speak(mine, item, done) {
    if (!canSpeak()) { stop(); tell('この端末では、ここを 声で 読めません。'); return; }
    const u = new SpeechSynthesisUtterance(parts(item.seg).map(S.device).join('、')), voice = japaneseVoice();
    u.lang = 'ja-JP'; u.rate = .85;
    if (voice) u.voice = voice;
    u.onend = done;
    u.onerror = e => { if (run !== mine || /interrupted|canceled/.test(e.error)) return; stop(); if (e.error !== 'not-allowed') tell('うまく よめなかったよ。もういちど ためしてね。'); };
    mine.utterance = u;                           // もって おかないと、読み おわる まえに 片づけられて しまう ブラウザが ある
    synth.speak(u);
  }

  /* ---------- 読んで いる ところを 光らせる ---------- */
  const find = item => item.seg.sel ? item.scope.root.querySelector(item.seg.sel) : null;
  function mark(item, mine) {
    const el = find(item);
    if (!el) return;
    el.classList.add('is-reading');
    if (mine.moved || mine.items.length < 2) return;   // じぶんで 画面を 動かした あとは、かってに 動かさない
    const r = el.getBoundingClientRect(), view = window.innerHeight;
    if (r.top < 12 || r.bottom > view - 12) el.scrollIntoView({ block: r.height > view * .6 ? 'start' : 'center', inline: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  const unmark = () => document.querySelectorAll('.is-reading').forEach(x => x.classList.remove('is-reading'));
  ['wheel', 'touchmove'].forEach(type => window.addEventListener(type, () => { if (run) run.moved = true; }, { passive: true }));

  /* ---------- 「きく」ボタン ---------- */
  const SPEAKER = '<svg class="voice-icon" viewBox="0 0 24 24" aria-hidden="true"><path class="body" d="M4 9.5v5h3.6L12.5 19V5L7.6 9.5z"/><path class="wave" d="M15.6 9a4.2 4.2 0 0 1 0 6"/><path class="wave far" d="M18.2 6.4a7.9 7.9 0 0 1 0 11.2"/></svg>';
  const STOP = '<svg class="voice-icon" viewBox="0 0 24 24" aria-hidden="true"><rect class="body" x="6" y="6" width="12" height="12" rx="2"/></svg>';
  function paintButton(scope) {
    const b = scope.button;
    if (!b) return;
    const playing = Boolean(run && run.at >= 0 && run.items[run.at] && run.items[run.at].scope === scope), able = canRead(scope), state = !able ? 'none' : playing ? 'stop' : 'ready';
    if (b.dataset.state === state) return;
    b.dataset.state = state;
    b.disabled = !able;
    OhanashiUI.setAudioPlayingState(b, playing);
    b.innerHTML = able ? (playing ? STOP + '<span>とめる</span>' : SPEAKER + `<span>${scope.label}</span>`) : '<span>この端末では 音声を 使えません</span>';
    addRuby(b);
  }
  function scope(root, segs, button) {
    scopes = scopes.filter(s => s.root.isConnected && s.root !== root);
    const s = { root, segs, button, label: button ? button.dataset.label : '', auto: true };
    scopes.push(s);
    if (button) { button.onclick = () => run && run.items[run.at] && run.items[run.at].scope === s ? stop() : read([s]); paintButton(s); }
    return s;
  }
  const buttonHTML = (id, label) => `<button type="button" class="ot-audio-btn" id="${id}" data-label="${label}">${label}</button>`;
  synth?.addEventListener?.('voiceschanged', () => scopes.forEach(paintButton));

  /* ---------- 「よみあげ」：新しい 問題を 自動で 読み、おした ところを 読む ---------- */
  function arrive(...list) { if (auto) read(list.filter(Boolean), true); }
  const say = (m, root = document.body, sel = '') => read([{ root, segs: [S.seg(m, sel)], button: null }]);
  document.addEventListener('click', e => {
    if (!auto || !e.target.closest) return;
    const t = e.target;
    if (t.closest('.ot-audio-btn, .voice-toggle, a, summary')) return;
    const tile = t.closest('.ot-tile-btn, .fld.sym');   // 数・記号・○×の わく：おした あとの 中身を 読む
    if (tile) { const m = tile.dataset.say || tile.textContent.trim(); if (m && m !== 'けす') say(m); return; }
    let hit = null;                               // 台本に ある 文や 選択肢。かさなって いる ときは いちばん 内がわ
    for (const s of scopes) {
      if (!s.root.contains(t)) continue;
      for (const seg of s.segs) {
        const el = seg.sel && [...s.root.querySelectorAll(seg.sel)].find(x => x.contains(t));
        if (el && (!hit || hit.el.contains(el))) hit = { el, seg, root: s.root };
      }
    }
    if (hit) read([{ root: hit.root, segs: [{ ...hit.seg, quiet: false }], button: null }]);
  });

  // ひとこと（よみあげの 切りかえ・読めなかった とき）を、画面の 下に 少しの あいだ 出す
  let noteTimer = 0;
  function tell(text) {
    if (!note) { note = document.createElement('p'); note.className = 'voice-note'; note.setAttribute('role', 'status'); }
    (document.querySelector('dialog[open]') || document.body).append(note);
    note.textContent = text; addRuby(note);
    note.classList.add('is-on');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => note.classList.remove('is-on'), 4200);
  }
  const toggle = document.querySelector('#yomiage');
  const paintToggle = () => { toggle.setAttribute('aria-pressed', auto); document.documentElement.classList.toggle('reads-aloud', auto); };
  toggle.insertAdjacentHTML('afterbegin', SPEAKER);
  toggle.onclick = () => {
    auto = !auto;
    try { localStorage.setItem(KEY, auto ? '1' : '0'); } catch {}
    paintToggle();
    if (!auto) { stop(); tell('よみあげを とめたよ。'); return; }
    tell(S.READ_ALOUD);
    read([{ root: document.body, segs: [S.seg(S.READ_ALOUD)], button: null }, ...scopes.filter(s => s.auto && s.root.isConnected)], true);
  };
  paintToggle();

  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.OTVoice = { scope, arrive, stop, leave, hold, buttonHTML, get on() { return auto; } };
})();
