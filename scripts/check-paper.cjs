// pdf/ の PDF が、いまの データと 合って いるかを 確かめる。
//   node scripts/check-paper.cjs
// 号ごとに、その PDF を 最後に 作った コミットの 紙面（プリントと ガイドの HTML）と、いまの 紙面を くらべる。
// 同じなら PDF は そのままで よい。ちがう 号が あれば、作り直す コマンドを 出す。
// 画面だけの 変更（play.js・style.css・画面の こたえ）では 紙面は 変わらないので、PDF を 作り直さずに すむ。
// 紙の 見た目を 決める print.css が、最後に PDF を 作った ときから 変わって いれば、知らせる（どの 号の 見た目が 変わるかは 分からないので、人が 決める）。
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const ISSUE_FILE = /^worksheets\/((pre-)?\d{4}-\d{2}|drill-\d+)\.js$/;

// ref が null なら いまの フォルダ、そうでなければ その コミットの ファイルを 読む
const read = (ref, file) => ref ? git('show', `${ref}:${file}`) : fs.readFileSync(path.join(root, file), 'utf8');
const list = ref => ref ? git('ls-tree', '--name-only', ref, 'worksheets/').split('\n') : fs.readdirSync(path.join(root, 'worksheets')).map(f => 'worksheets/' + f);

// 紙面の HTML を 号ごとに 作る（check-worksheets.cjs と 同じ 順で 読みこむ）
const papers = new Map();
function paper(ref) {
  if (papers.has(ref)) return papers.get(ref);
  const ctx = vm.createContext({ console });
  const files = ['worksheets/render.js', 'worksheets/extra.js', ...list(ref).filter(f => ISSUE_FILE.test(f)).sort(), 'questions.js', 'learning.js', 'worksheets/books.js'];
  const out = {};
  try {
    for (const f of files) vm.runInContext(read(ref, f), ctx, { filename: f });
    for (const issue of ctx.OTPrint.ISSUES) out[issue.id] = { work: ctx.OTPrint.workHTML(issue), guide: ctx.OTPrint.guideHTML(issue) };
  } catch (e) { out.error = e.message; }
  papers.set(ref, out);
  return out;
}
// 紙の 見た目に かかわらない ちがい（コメント・フォントの 読みこみ方・空白）は のぞいて くらべる
const cssOf = ref => read(ref, 'print.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@import\s+url\([^)]*\)[^;]*;/g, '').replace(/\s+/g, ' ').trim();

const now = paper(null);
if (now.error) { console.error('いまの データを 読めませんでした: ' + now.error); process.exit(1); }
const stale = new Map(), missing = [], unknown = [];
for (const id of Object.keys(now)) for (const doc of ['work', 'guide']) {
  const file = `pdf/ohanashi-tantei-print-${id}${doc === 'guide' ? '-guide' : ''}.pdf`;
  const commit = git('log', '-1', '--format=%H', '--', file).trim();
  if (!commit || !fs.existsSync(path.join(root, file))) { missing.push(file); continue; }
  const then = paper(commit);
  if (then.error || !then[id]) { unknown.push(file); continue; }
  if (then[id][doc] !== now[id][doc]) stale.set(id, [...(stale.get(id) || []), doc === 'guide' ? 'ガイド' : 'プリント']);
}
let cssChanged = false;
const lastBuild = git('log', '-1', '--format=%H', '--', 'pdf/').trim();
if (lastBuild) { try { cssChanged = cssOf(lastBuild) !== cssOf(null); } catch { cssChanged = true; } }

const ids = [...new Set([...stale.keys(), ...missing.map(f => f.replace(/^pdf\/ohanashi-tantei-print-|(-guide)?\.pdf$/g, ''))])];
if (!ids.length && !unknown.length) console.log(`${Object.keys(now).length}号の 紙面は、PDF を 作った ときと 同じです。PDF の 作り直しは いりません。`);
if (stale.size) console.log('紙面が 変わった 号: ' + [...stale].map(([id, docs]) => `${id}（${docs.join('・')}）`).join('、'));
if (missing.length) console.log('PDF が まだ ない: ' + missing.join('、'));
if (unknown.length) console.log('PDF を 作った ときの 紙面を 再現できず、くらべられなかった: ' + unknown.join('、'));
if (ids.length) console.log('作り直す: node scripts/build-pdf.cjs ' + ids.join(' '));
if (cssChanged) console.log('print.css が、最後に PDF を 作った ときから 変わって います。紙の 見た目が 変わる 号は、node scripts/build-pdf.cjs <id> で 作り直して ください。');
process.exit(ids.length || unknown.length ? 1 : 0);
