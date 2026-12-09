// 読み上げ音声づくり（Gemini TTS / Google AI Studio）。文章題50問と、プリントのおはなし（よんで かんがえる）の両方に使う。
//   node scripts/narration.cjs list               … 録音がまだない問題（文章題は 0はじまりの番号、プリントは 号:まい目 の形）
//   node scripts/narration.cjs text 12 2027-01:3  … AI Studio に貼る文（読みを かなにして、<long pause> でつなぐ）
//   node scripts/narration.cjs json 12 2027-01:3  … split-narration.py に渡す {キー: 読む文}
//   node scripts/narration.cjs file 12 2027-01:3  … 音声ファイルの場所（audio/13.mp3、audio/sheets/2027-01-04.mp3）
//   node scripts/narration.cjs manifest           … audio/sheets/index.js を書き直す（録音のあるおはなしと、そのときの文の指紋）
// 文章題の読みは画面のふりがなと同じ readings.js、プリントの読みは [漢字|よみ] のふりがなを使う。
// 数＋助数詞も かなにする（「8こ」を「はちこ」、「4じ」を「よんじ」と読むゆれを なくす）。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const load = (file, names) => new Function(fs.readFileSync(path.join(root, file), 'utf8') + `\nreturn {${names}};`)();
const { questions } = load('questions.js', 'questions');
const { narratedQuestions } = load('learning.js', 'narratedQuestions');
const { readings, rubyPattern } = load('readings.js', 'readings, rubyPattern');

// プリント（月刊号）のデータ。ブラウザと同じ順に読みこむ。
global.window = global;
if (!(global.OTPrint && OTPrint.ISSUES.some(i => i.id === '2027-01'))) for (const f of ['worksheets/render.js', 'worksheets/extra.js', ...fs.readdirSync(path.join(root, 'worksheets')).filter(f => /^\d{4}-\d{2}\.js$/.test(f)).sort().map(f => 'worksheets/' + f)])
  (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
const P = global.OTPrint;   // 画面で解ける号（月刊号）だけを録音する。パズルドリルには おはなしが ない

/* ---------- 数＋助数詞 ---------- */
const NUM = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
function kanaNumber(n) {
  if (n === 0) return 'ゼロ';
  if (n >= 10000) return String(n);
  const k = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, t = Math.floor(n / 10) % 10, o = n % 10;
  const thousands = k ? ({ 1: '', 3: 'さん', 8: 'はっ' }[k] ?? NUM[k]) + (k === 3 ? 'ぜん' : 'せん') : '';
  const hundreds = h ? ({ 1: '', 3: 'さん', 6: 'ろっ', 8: 'はっ' }[h] ?? NUM[h]) + ({ 3: 'びゃく', 6: 'ぴゃく', 8: 'ぴゃく' }[h] || 'ひゃく') : '';
  return thousands + hundreds + (t ? (t > 1 ? NUM[t] : '') + 'じゅう' : '') + NUM[o];
}
// 1・6・8・10（と 20、30…）で「っ」になる形：いっこ、ろっこ、はっこ、じゅっこ
function sokuon(n) {
  const t = Math.floor(n / 10), o = n % 10, head = t ? (t > 1 ? NUM[t] : '') + 'じゅう' : '';
  if (o === 0) return (t > 1 ? NUM[t] : '') + 'じゅっ';
  return { 1: head + 'いっ', 6: head + 'ろっ', 8: head + 'はっ' }[o];
}
const P_ROW = { 'ほん': 'ぽん', 'ひき': 'ぴき', 'ふん': 'ぷん', 'はい': 'ぱい' };
const B_ROW = { 'ほん': 'ぼん', 'ひき': 'びき', 'はい': 'ばい' };
function counted(n, c) {
  const plainForm = kanaNumber(n) + c;
  switch (c) {
    case 'こ': case 'かい': case 'かいめ': case 'さつ': case 'てん':
      if (n === 0 && c === 'てん') return 'れいてん';
      return sokuon(n) ? sokuon(n) + c : plainForm;
    case 'ほん': case 'ぼん': case 'ぽん': case 'ひき': case 'びき': case 'ぴき': case 'ふん': case 'ぷん': case 'はい': case 'ばい': case 'ぱい': {
      const base = { 'ぼん': 'ほん', 'ぽん': 'ほん', 'びき': 'ひき', 'ぴき': 'ひき', 'ぷん': 'ふん', 'ばい': 'はい', 'ぱい': 'はい' }[c] || c;
      if (sokuon(n)) return sokuon(n) + P_ROW[base];
      if (n % 10 === 3 && B_ROW[base]) return kanaNumber(n) + B_ROW[base];
      if (n % 10 === 4 && base === 'ふん') return kanaNumber(n) + 'ぷん';
      return kanaNumber(n) + base;
    }
    case 'じ': return n % 10 === 4 && n < 10 ? 'よじ' : n === 7 ? 'しちじ' : n === 9 ? 'くじ' : plainForm;
    case 'がつ': return { 4: 'しがつ', 7: 'しちがつ', 9: 'くがつ' }[n] || plainForm;
    case 'にん': return { 1: 'ひとり', 2: 'ふたり', 4: 'よにん', 7: 'ななにん', 9: 'きゅうにん' }[n] || plainForm;
    case 'つぶ': return { 1: 'ひとつぶ', 2: 'ふたつぶ', 3: 'みつぶ', 4: 'よつぶ', 5: 'いつつぶ', 6: 'むつぶ', 7: 'ななつぶ', 8: 'やつぶ', 9: 'ここのつぶ' }[n] || (sokuon(n) ? sokuon(n) + 'つぶ' : plainForm);
    case 'か': return { 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 20: 'はつか' }[n] || null;
    case 'ねん': case 'ねんせい': case 'ねんかん': return plainForm;
    case 'つ': return { 1: 'ひとつ', 2: 'ふたつ', 3: 'みっつ', 4: 'よっつ', 5: 'いつつ', 6: 'むっつ', 7: 'ななつ', 8: 'やっつ', 9: 'ここのつ', 10: 'とお' }[n] || plainForm;
    case 'まい': case 'わ': case 'きれ': case 'つう': case 'ページ': case 'えん': case 'にち': case 'くみ': case 'れつ': case 'だん': case 'だんめ': case 'ばん': case 'ばんめ': case 'りょう':
      if (c === 'つう' && sokuon(n)) return sokuon(n) + 'つう';
      if (c === 'きれ' && n === 4) return 'よきれ';
      return plainForm;
    default: return null;
  }
}
const COUNTER_WORDS = ['ねんせい', 'ねんかん', 'ねん', 'つぶ', 'かいめ', 'だんめ', 'ばんめ', 'ページ', 'りょう', 'こ', 'かい', 'さつ', 'てん', 'ほん', 'ぼん', 'ぽん', 'ひき', 'びき', 'ぴき', 'ふん', 'ぷん', 'はい', 'ばい', 'ぱい',
  'じ', 'がつ', 'にん', 'つう', 'つ', 'まい', 'わ', 'きれ', 'えん', 'にち', 'くみ', 'れつ', 'だん', 'ばん'];
const COUNTER_RE = new RegExp('(\\d+)(' + COUNTER_WORDS.sort((a, b) => b.length - a.length).join('|') + ')', 'g');
const numbersToKana = text => text.replace(/[０-９]/g, d => String.fromCharCode(d.charCodeAt(0) - 0xFEE0))
  .replace(COUNTER_RE, (all, n, c) => counted(Number(n), c) || all)
  .replace(/(\d+)か(?=[はにのも、])/g, (all, n) => counted(Number(n), 'か') || all)   // 「5かは」（5日）
  .replace(/\d+/g, n => kanaNumber(Number(n)));   // のこりの 数（「0の マス」など）

/* ---------- 読む文 ---------- */
const tidy = text => text.replace(/\s*\n\s*/g, '').replace(/ +/g, ' ').trim();
function questionText(id) { return tidy(numbersToKana(questions[id].t.replace(rubyPattern, m => readings[m]))); }

// プリントのおはなし。キーは「号:まい目（0はじまり）」。手紙は「〇〇へ。」「〇〇より」も読む。
const sheetOf = key => { const [id, i] = key.split(':'); const issue = P.ISSUES.find(x => x.id === id); return issue && P.flat(issue)[Number(i)]; };
function sheetText(key) {
  const s = sheetOf(key).s;
  const raw = (s.letter ? s.letter.to + 'へ。\n' : '') + s.s + (s.letter ? '\n' + s.letter.from + 'より。' : '');
  const kana = raw.replace(/\[([^\]|]+)\|([^\]]+)\]/g, '$2').replace(/\{[a-z]+\}/g, '').replace(/『/g, '「').replace(/』/g, '」');
  return tidy(numbersToKana(kana));
}
const isSheet = key => String(key).includes(':');
const textOf = key => isSheet(key) ? sheetText(key) : questionText(Number(key));
const fileOf = key => isSheet(key)
  ? `audio/sheets/${key.split(':')[0]}-${String(Number(key.split(':')[1]) + 1).padStart(2, '0')}.mp3`
  : `audio/${String(Number(key) + 1).padStart(2, '0')}.mp3`;
const fingerprint = text => crypto.createHash('sha1').update(text).digest('hex').slice(0, 10);
const sheetKeys = () => P.ISSUES.filter(issue => /^\d{4}-\d{2}$/.test(issue.id)).flatMap(issue => P.flat(issue).map((e, i) => e.s.s ? `${issue.id}:${i}` : null)).filter(Boolean);
const manifestFile = path.join(root, 'audio/sheets/index.js');
function readManifest() {
  if (!fs.existsSync(manifestFile)) return {};
  return new Function(fs.readFileSync(manifestFile, 'utf8') + '\nreturn OT_SHEET_AUDIO;')();
}

module.exports = { textOf, fileOf, fingerprint, sheetKeys, readManifest, counted, numbersToKana };

if (require.main === module) {
  const [mode, ...keys] = process.argv.slice(2);
  if (mode === 'list') {
    const manifest = readManifest();
    const q = questions.map((_, i) => i).filter(i => !narratedQuestions.has(i));
    const s = sheetKeys().filter(k => manifest[k] !== fingerprint(sheetText(k)));
    console.log([...q, ...s].join(' '));
  } else if (mode === 'text') console.log(keys.map(textOf).join(' <long pause> '));
  else if (mode === 'json') console.log(JSON.stringify(Object.fromEntries(keys.map(k => [k, textOf(k)])), null, 1));
  else if (mode === 'file') console.log(keys.map(fileOf).join('\n'));
  else if (mode === 'manifest') {
    // 音声ファイルがあるおはなしだけを、いまの文の指紋といっしょに書き出す（文を直したら、録音しなおすまで外れる）
    const old = readManifest(), next = {};
    for (const k of sheetKeys()) {
      const file = path.join(root, fileOf(k));
      if (!fs.existsSync(file)) continue;
      const fp = fingerprint(sheetText(k));
      if (keys.includes(k) || keys.includes('--all') || old[k] === fp) next[k] = fp;
    }
    fs.mkdirSync(path.dirname(manifestFile), { recursive: true });
    fs.writeFileSync(manifestFile, '// scripts/narration.cjs manifest が書く。録音のある プリントのおはなし（号:まい目）と、録音したときの文の指紋。\nvar OT_SHEET_AUDIO = ' + JSON.stringify(next, null, 1) + ';\n');
    console.log(Object.keys(next).length + ' 件');
  } else { console.error('使い方: node scripts/narration.cjs list | text <キー…> | json <キー…> | file <キー…> | manifest [キー…|--all]'); process.exit(1); }
  if (['text', 'json'].includes(mode)) for (const k of keys) {
    const t = textOf(k);
    if (/[一-龯]/.test(t)) console.error(`読みのない漢字が残っています: ${k} ${t}`);
  }
}
