// 問題文の読み上げ音声づくり（Gemini TTS / Google AI Studio）。
//   node scripts/narration.cjs list             … 録音がまだない問題の番号（0はじまり）
//   node scripts/narration.cjs text 12 13 14    … AI Studio に貼る文（ふりがなの読みで かなにして、<long pause> でつなぐ）
//   node scripts/narration.cjs json 12 13 14    … split-narration.py に渡す {番号: 読む文}
// 読みは画面のふりがなと同じ readings.js を使うので、子どもが見ている文と同じ読み方になる。
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const load = (file, names) => new Function(fs.readFileSync(path.join(root, file), 'utf8') + `\nreturn {${names}};`)();
const { questions } = load('questions.js', 'questions');
const { narratedQuestions } = load('learning.js', 'narratedQuestions');
const { readings, rubyPattern } = load('readings.js', 'readings, rubyPattern');

// 数＋助数詞は かなで読ませる（「8こ」を「はちこ」、「1こずつ」を「ひとつずつ」と読むゆれを なくす）。
const NUM = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
function kanaNumber(n) { return n < 10 ? NUM[n] : (n >= 20 ? NUM[Math.floor(n / 10)] : '') + 'じゅう' + NUM[n % 10]; }
const COUNTERS = {
  'こ': n => {
    const last = n % 10, tens = n - last, small = { 1: 'いっこ', 6: 'ろっこ', 8: 'はっこ' };
    if (last === 0) return (tens > 10 ? NUM[tens / 10] : '') + 'じゅっこ';
    return small[last] ? (tens ? kanaNumber(tens) : '') + small[last] : kanaNumber(n) + 'こ';
  },
  'まい': n => kanaNumber(n) + 'まい',
  'わ': n => kanaNumber(n) + 'わ',
  'ひき': n => ({ 1: 'いっぴき', 3: 'さんびき', 6: 'ろっぴき', 8: 'はっぴき', 10: 'じゅっぴき' })[n] || kanaNumber(n) + 'ひき',
  'さつ': n => ({ 1: 'いっさつ', 8: 'はっさつ', 10: 'じゅっさつ' })[n] || kanaNumber(n) + 'さつ',
  'きれ': n => ({ 4: 'よきれ' })[n] || kanaNumber(n) + 'きれ',
  'つう': n => ({ 1: 'いっつう', 8: 'はっつう', 10: 'じゅっつう' })[n] || kanaNumber(n) + 'つう',
  'ページ': n => ({ 1: 'いちページ', 8: 'はちページ', 10: 'じゅっページ' })[n] || kanaNumber(n) + 'ページ',
  'つ': n => ({ 1: 'ひとつ', 2: 'ふたつ', 3: 'みっつ', 4: 'よっつ', 5: 'いつつ', 6: 'むっつ', 7: 'ななつ', 8: 'やっつ', 9: 'ここのつ', 10: 'とお' })[n],
};
const COUNTER_RE = new RegExp('(\\d+)(' + Object.keys(COUNTERS).sort((a, b) => b.length - a.length).join('|') + ')', 'g');

function spoken(id) {
  return questions[id].t
    .replace(rubyPattern, m => readings[m])
    .replace(/[０-９]/g, d => String.fromCharCode(d.charCodeAt(0) - 0xFEE0))
    .replace(COUNTER_RE, (all, n, c) => COUNTERS[c](Number(n)) || all)
    .replace(/\s*\n\s*/g, '')
    .replace(/ +/g, ' ')
    .trim();
}

const [mode, ...rest] = process.argv.slice(2);
const ids = rest.map(Number);
if (mode === 'list') console.log(questions.map((_, i) => i).filter(i => !narratedQuestions.has(i)).join(' '));
else if (mode === 'text') console.log(ids.map(spoken).join(' <long pause> '));
else if (mode === 'json') console.log(JSON.stringify(Object.fromEntries(ids.map(i => [i, spoken(i)])), null, 1));
else { console.error('使い方: node scripts/narration.cjs list | text <番号…> | json <番号…>'); process.exit(1); }
if (mode !== 'list') for (const id of ids) if (/[一-龯]/.test(spoken(id))) console.error(`読みのない漢字が残っています: ${id + 1}問め ${spoken(id)}`);
