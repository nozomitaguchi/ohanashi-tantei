// 読み上げる文を、アプリの ぜんぶの画面から集める。録音づくり（record.py）と点検（check-voice.cjs）が使う。
//   node scripts/voice/lines.cjs          … まだ録音のない文と、その場所
//   node scripts/voice/lines.cjs all      … ぜんぶの文
//   node scripts/voice/lines.cjs json     … record.py に渡す形（録音のない文だけ。all をつけると全部）
// 文は speech.js が組み立てる。画面（app.js・play.js）と同じ関数を呼ぶので、画面と台本はずれない。
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const issueFiles = fs.readdirSync(path.join(root, 'worksheets')).filter(f => /^(?:pre-)?\d{4}-\d{2}\.js$|^drill-\d+\.js$/.test(f)).sort((a, b) => a.startsWith('drill') - b.startsWith('drill') || a.replace('pre-', '').localeCompare(b.replace('pre-', '')));

global.window = global;
for (const f of ['worksheets/render.js', 'worksheets/extra.js', ...issueFiles.map(f => 'worksheets/' + f)]) (0, eval)(read(f));
(0, eval)(read('readings.js').replace(/^const /gm, 'var '));
const { questions, levels, sessions, expectedFormula, validFormula } = new Function(read('questions.js') + read('learning.js') + '\nreturn { questions, levels, sessions, expectedFormula, validFormula };')();
const S = require(path.join(root, 'speech.js')), P = global.OTPrint;

// 声のモデルへの渡し方。say.txt に「台本の文 => 渡す文」を1行ずつ書く（漢字や数字にする、句点で区切る）
const SAY = Object.fromEntries(read('scripts/voice/say.txt').split('\n').filter(l => l.includes(' => ')).map(l => l.trim().split(' => ')));
const say = text => SAY[text] || (text.startsWith('れい、') ? '例' + text.slice(2) : '');   // 文のはじめの「れい、」は、かなだと「で、」のように弱くなることがある

function lines() {
  const all = new Map();
  const add = (from, segs) => segs.forEach(s => {
    if (s.no) add(from, [S.seg(s.no + 'ばん')]);
    const text = S.kana(s.m); if (!text.replace(/[、。\s「」]/g, '')) return;
    const key = S.key(s.m), old = all.get(key);
    if (old) { if (!old.from.includes(from)) old.from.push(from); } else all.set(key, { key, text, ...(say(text) ? { say: say(text) } : {}), from: [from] });
  });
  const issues = P.ISSUES.filter(i => !i.autoRuby), at = m => S.seg(m);

  // 画面の案内と、一覧
  add('案内', [at(S.READ_ALOUD)]);
  add('ホーム', S.homePage({ today: issues[0].weeks[0].sheets?.[0]?.t || P.flat(issues[0])[0].s.t, levels, shelves: P.shelves(issues).map(s => ({ id: s.id, name: s.plain || s.name, issues: s.issues.map(i => [i.id, i.title]) })) }));
  levels.forEach((name, i) => add('一覧 レベル' + (i + 1), S.listPage(S.mark(name), 'level', sessions(i + 1).map((ids, k) => ['チャレンジ ' + (k + 1), '']))));

  // 文章題：3つのステップと、答え合わせ（正しいとき・まちがえたとき）。式は、正しいと みとめる 書きかたを ぜんぶ
  const formulas = q => {
    const e = expectedFormula(q), nums = [...new Set([...e.filter(Number.isInteger), ...(q.extra || [])])], out = [];
    const grow = f => { if (f.length === e.length) { if (validFormula(q, f)) out.push(f); return; } (f.length % 2 ? ['＋', '−'] : nums).forEach(x => grow([...f, x])); };
    grow([]); return out;
  };
  questions.forEach((q, i) => {
    const id = '文章題' + (i + 1); add(id, S.wordStory(q)); add(id, S.wordStep(q, 0)); add(id, S.wordStep(q, 1));
    for (const f of formulas(q)) { add(id, S.wordStep(q, 2, f)); for (const step of [0, 1, 2]) for (const ok of [true, false]) add(id, S.wordDialog(q, step, f, ok)); }
  });
  add('文章題 ほうこく', S.wordReport());
  for (let n = 0; n <= 20; n++) add('文章題 数', [at(String(n))]);
  add('文章題 記号', [at('＋'), at('−')]);

  // プリント：おはなし、問題、答え合わせ、ほうこくタイム
  for (const issue of issues) {
    const L = P.flat(issue); add(issue.id + ' 一覧', S.listPage(issue.title, 'issue', L.map(e => [e.s.t, ''])));
    L.forEach((e, i) => {
      const id = `${issue.id}:${i + 1}`; add(id, S.story(e.s));
      e.s.q.filter(b => b.p || S.PROMPT[b.k]).forEach(b => {
        add(id, S.question(b, e.s)); add(id + ' 答え', S.sheetDialog(b, true));
        for (const why of [...S.RETRY, ...(b.k === 'combo' ? S.comboWhy(b) : [])]) add(id + ' 答え', S.sheetDialog(b, false, why));
        if (b.k === 'pattern') [...(b.seq || []), ...S.freeSymbols(b, e.s)].forEach(v => { if (v !== '' && !/^\d+$/.test(String(v))) add(id, [at(String(v))]); });
        if (b.k === 'ox') add(id, [at('○'), at('×')]);
        if (b.k === 'spell') b.bank.forEach(c => add(id, [at(S.letterName(c))]));
      });
      for (let n = 1; n <= P.WAZA.length; n++) add(id + ' ほうこく', S.sheetReport(e.s, i + 2));
    });
  }
  return [...all.values()];
}
const recorded = () => { const f = path.join(root, 'audio/v/index.js'); return new Set(fs.existsSync(f) ? new Function(read('audio/v/index.js') + '\nreturn OT_VOICE;')() : []); };

module.exports = { lines, recorded, root, S, P };
if (require.main === module) {
  const args = process.argv.slice(2), has = recorded(), list = lines().filter(x => args.includes('all') || !has.has(x.key));
  if (args.includes('json')) console.log(JSON.stringify(list));
  else {
    for (const x of list) console.log(`${x.key}  ${x.text}  〔${x.from.slice(0, 3).join('、')}${x.from.length > 3 ? ` ほか${x.from.length - 3}` : ''}〕`);
    console.error(`${args.includes('all') ? 'ぜんぶの文' : '録音のない文'} ${list.length}、${list.reduce((n, x) => n + (x.say || x.text).length + 2, 0)}字`);
  }
}
