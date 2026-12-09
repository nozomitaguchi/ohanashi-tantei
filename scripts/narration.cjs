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

function spoken(id) {
  return questions[id].t
    .replace(rubyPattern, m => readings[m])
    .replace(/[０-９]/g, d => String.fromCharCode(d.charCodeAt(0) - 0xFEE0))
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
