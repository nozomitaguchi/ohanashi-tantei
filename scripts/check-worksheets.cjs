// プリント（worksheets/*.js）の式・答え・パズルの一意性・ふりがなを確かめる。
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const P = require('../worksheets/render.js');
vm.runInThisContext(fs.readFileSync('worksheets/extra.js', 'utf8'), { filename: 'extra.js' });
for (const f of fs.readdirSync('worksheets').filter(f => /^(\d{4}-\d{2}|drill-\d+)\.js$/.test(f)).sort()) vm.runInThisContext(fs.readFileSync('worksheets/' + f, 'utf8'), { filename: f });
// アプリの文章題から作る本（books.js）は、questions.js と learning.js の内容を使う。
vm.runInThisContext(['questions.js', 'learning.js', 'worksheets/books.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n'), { filename: 'books' });
const KANJI = /[一-龯]/;
const stripRuby = s => String(s).replace(/\[([^\]|]+)\|[^\]]+\]/g, '');
const ADULT = new Set(['a', 'n', 'alt', 'e', 'checks', 'k', 'note', 'vals', 'short', 'cls', 'g', 'step', 'hints']);
function childText(node, out) {
  if (typeof node === 'string') out.push(node);
  else if (Array.isArray(node)) node.forEach(v => childText(v, out));
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) {
    if (ADULT.has(k)) continue;
    // ○×・ならべかえ・あなうめの items は [子どもが読む文, 答え, おうちの方むけの説明]。
    if (k === 'items' && ['ox', 'order', 'fill'].includes(node.k)) v.forEach(i => out.push(i[0]));
    else childText(v, out);
  }
  return out;
}
let sheets = 0, blocks = 0;
assert.ok(P.ISSUES.length >= 1);
for (const issue of P.ISSUES) {
  assert.match(issue.id, /^[a-z0-9-]+$/);
  if (issue.sections) issue.sections.forEach(x => assert.ok(x.title && x.sheets.length, issue.id));
  else {
    assert.equal(issue.weeks.length, 4, issue.id);
    issue.weeks.forEach(w => assert.equal(w.sheets.length, 5, issue.id + ' ' + w.title));
    assert.equal(issue.extra.length, 8, issue.id);
  }
  assert.ok(fs.existsSync(`pdf/ohanashi-tantei-print-${issue.id}.pdf`) && fs.existsSync(`pdf/ohanashi-tantei-print-${issue.id}-guide.pdf`), issue.id + ' の PDF がありません（node scripts/build-pdf.cjs）');
  for (const entry of P.flat(issue)) {
    const s = entry.s, at = `${issue.id}「${P.plain(s.t)}」`;
    sheets++;
    assert.ok(s.t && s.aim && !/[\[\]|{}]/.test(s.aim) && Array.isArray(s.q) && s.q.length, at);
    assert.ok(Array.isArray(s.tip) && s.tip.length >= (issue.sections ? 1 : 2) && s.tip.every(Boolean), at + ' 声かけ例');
    // 子どもが読むところには、ふりがなのない漢字を残さない。記法の閉じ忘れも見つける。
    for (const text of childText({ t: s.t, lead: s.lead, s: s.s, letter: s.letter, q: s.q }, [])) {
      const bare = stripRuby(text);
      if (!issue.autoRuby) assert.ok(!KANJI.test(bare), `${at} ふりがなのない漢字: ${bare}`);
      assert.ok(!/[\[\]|]/.test(bare), `${at} ふりがな記法のまちがい: ${text}`);
      for (const m of text.matchAll(/\{(\w+)\}/g)) assert.ok(P.ICONS[m[1]], `${at} アイコン ${m[1]}`);
    }
    for (const b of s.q) {
      blocks++;
      assert.ok(P.K[b.k], `${at} 不明なブロック ${b.k}`);
      const where = `${at} ${b.k}「${P.plain(b.p || b.label || '')}」`;
      if (b.k === 'calc') for (const r of b.rows || [b]) {
        const t = String(r.e).match(/\d+|[+-]/g); let v = Number(t[0]);
        for (let i = 1; i < t.length; i += 2) { v += t[i] === '+' ? Number(t[i + 1]) : -Number(t[i + 1]); assert.ok(v >= 0 && v <= 100, where + ' とちゅうの数'); }
        assert.equal(v, P.evalExpr(r.e), where);
        if (r.alt) assert.equal(P.evalExpr(r.alt), v, where + ' 別の式');
        assert.ok(r.u || r.uw, where + ' たんい');
      }
      if (b.k === 'ans') for (const r of b.rows || [b]) assert.ok(r.a !== undefined && r.a !== '', where);
      if (b.k === 'write' || b.k === 'hidden') assert.ok(b.a, where + ' 解答例');
      if (b.k === 'ox' && !b.pick) assert.ok(b.items.some(i => i[1]) && b.items.some(i => !i[1]), where + ' ○と×の両方');
      if (b.k === 'order') assert.deepEqual(b.items.map(i => i[1]).sort(), b.items.map((_, i) => i + 1), where);
      if (b.k === 'match') { assert.equal(b.l.length, b.r.length, where); assert.deepEqual(b.a.slice().sort(), b.l.map((_, i) => i), where); assert.ok(b.a.some((v, i) => v !== i), where + ' ならびが そのまま'); }
      if (b.k === 'pick' && b.a != null) assert.ok([].concat(b.a).every(i => i >= 0 && i < b.opts.length), where);
      if (b.k === 'pattern' && !b.free) assert.ok(b.blanks.length && b.blanks.every(i => i >= 0 && i < b.seq.length), where);
      if (b.k === 'logic') { const sol = P.solveLogic(b); assert.equal(sol.length, 1, where + ` 答えが ${sol.length}通り`); }
      if (b.k === 'rooms') { const sol = P.solveRooms(b); assert.equal(sol.length, 1, where + ` 答えが ${sol.length}通り`); }
      if (b.k === 'maze') {
        const sol = P.solveMaze(b); assert.equal(sol.length, 1, where + ` 道が ${sol.length}本`);
        assert.ok(b.g.flat().every(v => Number.isInteger(v) && v >= 0 && v <= 100), where);
      }
      if (b.k === 'combo') assert.ok(P.combos(b).length >= (b.count || 3), where);
      if (b.k === 'hidden') {
        for (const c of b.checks) assert.equal(vm.runInNewContext(c, b.vals), true, where + ' ' + c);
        assert.equal(b.lines.join('').split('__').length - 1, b.checks.length, where + ' かっこの数');
        for (const [name, value] of Object.entries(b.vals)) assert.ok(P.plain(b.a).includes(`${P.ICONS[name][0]}＝${value}`) || !b.lines.join('').includes(`、{${name}} ＝ __`), where + ' ' + name);
      }
      if (b.k === 'bingo') assert.equal(P.K.bingo.lines(b), 1, where + ' そろう列は 1つ');
      if (b.k === 'picto') { assert.ok(b.cards.every(c => b.cols.includes(c)), where); assert.ok(b.cols.every(c => b.cards.filter(x => x === c).length <= b.max), where); }
      if (b.k === 'chart') assert.ok(b.blanks.every(v => v >= b.from && v <= b.to) && new Set(b.blanks).size === b.blanks.length, where);
      if (b.k === 'clocks') assert.ok(b.items.every(t => t[0] >= 1 && t[0] <= 12 && t[1] >= 0 && t[1] < 60 && t[1] % 5 === 0), where);
      if (b.k === 'sort') assert.deepEqual(b.groups.flatMap(g => g[1]).sort(), b.bank.slice().sort(), where);
      if (b.k === 'fill') assert.ok(b.items.every(i => i[0].includes('__') && i[1]), where);
      if (b.k === 'bars') assert.ok(b.rows.every(r => r[1] >= 0 && r[1] <= b.cells), where);
      if (b.k === 'strips') assert.ok(b.rows.every(r => r[1] <= b.max), where);
      if (b.k === 'tens') assert.ok(b.items.every(i => i.ones < 10), where);
    }
    assert.ok(P.answersOf(s).some(a => a.lines.length || a.extra), at + ' 解答');
  }
}
// おはなしの録音：一覧にあるものは ファイルがあり、録音したときと 文が同じであること（文を直したら録音しなおす）
const N = require('./narration.cjs'), manifest = N.readManifest();
for (const [key, fp] of Object.entries(manifest)) {
  assert.ok(fs.existsSync(path.join(__dirname, '..', N.fileOf(key))), key + ' の録音ファイルがない');
  assert.equal(fp, N.fingerprint(N.textOf(key)), key + ' の文が録音したときと変わっている。録音しなおすか、node scripts/narration.cjs manifest で一覧から外す');
}
console.log(`${P.ISSUES.length}号・${sheets}まい・${blocks}ブロックの式、答え、パズルの一意性、ふりがなを確認しました。おはなしの録音は ${Object.keys(manifest).length}/${N.sheetKeys().length} まい。`);
