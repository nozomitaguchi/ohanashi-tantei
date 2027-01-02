// プリント（worksheets/*.js）の式・答え・パズルの一意性・ふりがなを確かめる。
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const P = require('../worksheets/render.js');
vm.runInThisContext(fs.readFileSync('worksheets/extra.js', 'utf8'), { filename: 'extra.js' });
const S = require('../speech.js');
for (const f of fs.readdirSync('worksheets').filter(f => /^((pre-)?\d{4}-\d{2}|drill-\d+)\.js$/.test(f)).sort()) vm.runInThisContext(fs.readFileSync('worksheets/' + f, 'utf8'), { filename: f });
// アプリの文章題から作る本（books.js）は、questions.js と learning.js の内容を使う。
vm.runInThisContext(['questions.js', 'learning.js', 'worksheets/books.js'].map(f => fs.readFileSync(f, 'utf8')).join('\n'), { filename: 'books' });
const KANJI = /[一-龯]/;
const NAMES = [...new Set(Object.values(P.ICONS).map(i => i[0]))].filter(n => n.length > 1);
const stripRuby = s => String(s).replace(/\[([^\]|]+)\|[^\]]+\]/g, '');
// 紙に のる 字数（ふりがなは 数えない）
const countText = s => String(s).replace(/\[([^\]|]+)\|[^\]]+\]/g, '$1').replace(/\s/g, '').length;
// 答えの 数と たんいを つづけて 読んだ ときに、ふりがなが 合うか。7日（なのか）・2人（ふたり）は yomi に、本・ひき・ふん などは 答えに 合う 形（3ぼん・10ぽん）で 書く。
const SPECIAL = { 'にち': { 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 14: 'じゅうよっか', 20: 'はつか', 24: 'にじゅうよっか' }, 'にん': { 1: 'ひとり', 2: 'ふたり' } };
const SOUNDS = [['ほん', 'ぼん', 'ぽん'], ['ひき', 'びき', 'ぴき'], ['はい', 'ばい', 'ぱい'], ['ふん', 'ぷん', 'ぷん']];
function checkUnit(n, r, story, where) {
  if (!/^\d+$/.test(String(n))) return;
  n = Number(n);
  const u = String(r.uw || r.u || ''), [, word, yomi] = u.match(/^\[([^|]+)\|([^\]]+)\]$/) || [u, u, u], d = n % 10;
  // 1日は「いちにち」も「ついたち」も あるので、書いた 人が きめる。
  if (SPECIAL[yomi] && !(yomi === 'にち' && n === 1)) assert.equal(r.yomi, SPECIAL[yomi][n], `${where} ${n}${word}の 読み（yomi）`);
  const row = SOUNDS.find(s => s.includes(yomi));
  if (row) assert.equal(yomi, d === 3 || (d === 4 && row[0] === 'ふん') ? row[1] : n && [0, 1, 6, 8].includes(d) ? row[2] : row[0], `${where} ${n} に つづく たんいの 形`);
  // 答えの 線の となりの「日」「人」には ふりがなを つけない（render.js の unit）。そのぶん、問題の 文に 読みが ある こと。
  if (word === '日' || word === '人') assert.ok(story.includes(`なん[${word}|${yomi}]`) || story.includes('何' + word), `${where} 問題の 文に「なん${word}」の 読みが ない`);
}
const ADULT = new Set(['a', 'n', 'alt', 'e', 'checks', 'k', 'note', 'vals', 'short', 'cls', 'g', 'step', 'hints', 'facts', 'b', 'deco', 'pts', 'lines', 'moves', 'start', 'rungs', 'name', 'from', 'to', 'icon', 'type', 'svg']);
function childText(node, out) {
  if (typeof node === 'string') out.push(node);
  else if (Array.isArray(node)) node.forEach(v => childText(v, out));
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) {
    if (ADULT.has(k) || (node.k === 'zu' && k === 'label') || (node.k === 'track' && (k === 'who' || k === 'pics'))) continue;   // 図の 名前と、絵の 名前
    // ○×・ならべかえ・あなうめの items は [子どもが読む文, 答え, おうちの方むけの説明]。
    if (k === 'items' && ['ox', 'order', 'fill'].includes(node.k)) v.forEach(i => out.push(i[0]));
    else if (k === 'items' && node.k === 'trace') v.forEach(i => out.push(i.y ? [...i.w].map((c, n) => `[${c}|${i.y[n]}]`).join('') : i.w));   // なぞる 漢字の 読みは y に 書く
    else childText(v, out);
  }
  return out;
}
// 画面は 問題を 1つずつ 出す。前の 問題の 図や 答えを さす ことばが あるのに see（前の 問題を 上に のこす しるし。README「画面のつくり」）が ないと、画面では とけない。
const POINTS_BACK = /[（(][1-9][)）]|[①-⑥]の とけい|[①-⑥]〜|(なに|何)が でて きましたか|できた (かたち|かお)|(ひだり|みぎ)の えに|[みミ見]つけた (ことば|きまり)|つくった おはなし|この なか(から|の)|○を つけた もの|12この |つないだ |あまった |ぬった え|^なん\S* ?おおいですか|えの ことを|はこに いれた|ついた ますには|だんめも|つなげた|[①-⑥]と [①-⑥]を くらべて/;
function checkSee(s, at) {
  const qs = s.q.filter(b => b.p);
  s.q.forEach(b => {
    if (b.see == null) { if (b.p && qs.indexOf(b) > 0) assert.ok(!POINTS_BACK.test(P.plain(b.p)), `${at} 「${P.plain(b.p)}」は 前の 問題を さすので、see で 番号を 書く`); return; }
    const list = [].concat(b.see), no = qs.indexOf(b) + 1;
    assert.ok(no > 1 && s.q.every(x => x.p || !S.PROMPT[x.k]), at + ' see は、番号の ある 問題に つける');   // 紙の (1) と 画面の「もんだい 1」が 同じに なる こと
    list.forEach((n, i) => { assert.ok(Number.isInteger(n) && n > (list[i - 1] || 0) && n < no, `${at} see: ${b.see} は、前の 問題の 番号（1〜${no - 1}）を 小さい 順に`); assert.ok(!['scene', 'picto'].includes(qs[n - 1].k), `${at} (${n})の 絵は 左の カードに のこるので、see は いらない`); });
    S.seen(b, s).forEach(x => assert.ok(x.text || (x.lines ? x.lines.length : S.modeOf(x.b, s) === '' || x.b.k === 'draw'), `${at} (${x.n})は、画面で 見せる ものが ない`));
    sees++;
  });
}
let sheets = 0, blocks = 0, talks = 0, steps = 0, forParent = 0, sees = 0;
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
  if (issue.was) for (const g of ['', '-guide']) { const pdf = id => `pdf/ohanashi-tantei-print-${id}${g}.pdf`; assert.ok(fs.existsSync(pdf(issue.was)) && fs.readFileSync(pdf(issue.was)).equals(fs.readFileSync(pdf(issue.id))), `${pdf(issue.was)} が、${pdf(issue.id)} と 同じ 中身で ありません（node scripts/build-pdf.cjs ${issue.id}）`); }
  const list = P.flat(issue);
  if (issue.sections) {   // テーマべつの本：となりの まいと 同じ 形に ならない こと（パズルドリルは、1つの レベルに 同じ しゅるいを 2まい 入れない ことも）
    const kindOf = e => e.s.way || e.s.set;
    list.forEach((e, i) => { if (i) assert.notEqual(kindOf(e), kindOf(list[i - 1]), `${issue.id} ${i}まいめと ${i + 1}まいめが 同じ 形「${kindOf(e)}」`); });
    if (issue.id.startsWith('drill-')) issue.sections.forEach(x => { const sets = x.sheets.map(y => y.set); assert.equal(new Set(sets).size, sets.length, `${issue.id} ${x.title} に 同じ しゅるいの パズルが ある`); });
    const from = list.map(e => e.s.from).filter(v => v != null); assert.equal(new Set(from).size, from.length, issue.id + ' from の かさなり');
  }
  for (const entry of list) {
    const s = entry.s, at = `${issue.id}「${P.plain(s.t)}」`;
    sheets++;
    // 文章題50：worksheets/books.js の 問題の 文は、お話の 数に 合わせて 書いて ある。questions.js の 数を 変えたら、books.js の 文と 式の ひかえも 直す
    if (s.qid != null) assert.equal(s.formula, expectedFormula(questions[s.qid]).map(v => v === '＋' ? '+' : v === '−' ? '-' : v).join(''), at + ' お話の 式が かわった（books.js の 文を 直す）');
    assert.ok(s.t && s.aim && !/[\[\]|{}]/.test(s.aim) && Array.isArray(s.q) && s.q.length, at);
    assert.ok(Array.isArray(s.tip) && s.tip.length >= (issue.sections ? 1 : 2) && s.tip.every(Boolean), at + ' 声かけ例');
    if (!issue.autoRuby) checkSee(s, at);   // 文章題50の 本は 画面では とかない
    // 子どもが読むところには、ふりがなのない漢字を残さない。記法の閉じ忘れも見つける。
    // report（お子さんの「ほうこく」のお題）は 子どもが読むので、ふりがなの きまりは 本文と同じ。
    for (const text of childText({ t: s.t, lead: s.lead, s: s.s, letter: s.letter, q: s.q, report: s.report }, [])) {
      const bare = stripRuby(text);
      if (!issue.autoRuby) assert.ok(!KANJI.test(bare), `${at} ふりがなのない漢字: ${bare}`);
      assert.ok(!/[\[\]|]/.test(bare), `${at} ふりがな記法のまちがい: ${text}`);
      for (const m of text.matchAll(/\{(\w+)(?::[ksl])?\}/g)) assert.ok(P.ICONS[m[1]], `${at} アイコン ${m[1]}`);
      assert.ok(!/[{}]/.test(text.replace(/\{\w+(?::[ksl])?\}/g, '')), `${at} アイコン記法のまちがい: ${text}`);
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
        checkUnit(v, r, b.p + s.s, where);
      }
      if (b.k === 'ans') for (const r of b.rows || [b]) { assert.ok(r.a !== undefined && r.a !== '', where); checkUnit(r.a, r, b.p + s.s, where); }
      if (b.k === 'write' || b.k === 'hidden') assert.ok(b.a, where + ' 解答例');
      if (b.k === 'ox' && !b.pick) assert.ok(b.items.some(i => i[1]) && b.items.some(i => !i[1]), where + ' ○と×の両方');
      if (b.k === 'order') assert.deepEqual(b.items.map(i => i[1]).sort(), b.items.map((_, i) => i + 1), where);
      if (b.clues) assert.ok(b.clues.length >= 2 && b.clues.every(c => /。$/.test(c)), where + ' ヒント');
      if (b.k === 'order' && b.clues) assert.deepEqual(P.solveOrder(b), [b.items.map(i => i[1])], where + ' ヒントから じゅんばんが 1つに きまらない');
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
      if (b.k === 'fill') for (const [q, a] of b.items) {
        const parts = String(a).split('、'); let n = 0;
        assert.ok(q.includes('__') && a, where);
        if (b.syms) assert.ok(parts.every(x => b.syms.includes(x)) && parts.length === q.split('__').length - 1, where + ' しるし');
        // 「9 ＋ __ ＝ 12」のような 式は、こたえを 入れて 計算が 合うかを 見る
        const eq = q.replace(/__/g, () => parts[n++]).match(/^([\d＋−\s]+)＝\s*(\d+)$/);
        if (eq) assert.equal(P.evalExpr(eq[1].replace(/＋/g, '+').replace(/−/g, '-').replace(/\s/g, '')), Number(eq[2]), where + ' ' + q);
      }
      if (b.k === 'bars') assert.ok(b.rows.every(r => r[1] >= 0 && r[1] <= b.cells), where);
      if (b.k === 'strips') assert.ok(b.rows.every(r => r[1] <= b.max), where);
      // ---- 入学準備編から ふやした 型 ----
      const iconOK = v => v === '' || P.ICONS[v];
      if (b.k === 'grid') assert.ok(b.g.flat().every(v => iconOK(v) || !KANJI.test(stripRuby(v))), where);
      if (b.k === 'scene') assert.ok(b.items.every(([k, n]) => P.ICONS[k] && n >= 1) && b.items.reduce((a, i) => a + i[1], 0) <= 24, where);
      if (b.k === 'scene' && b.p) assert.ok(b.mark && b.mark[2] && b.items.some(([k, n]) => k === b.mark[0] && n >= b.mark[1]), where + ' ○を つける 絵と かず（mark）');
      if (b.k === 'diff') {
        assert.ok(b.a.length === b.b.length && b.a.every((r, i) => r.length === b.b[i].length) && b.a.flat().concat(b.b.flat()).every(iconOK), where);
        const n = P.diffCells(b).length, said = (P.plain(b.p).match(/(\d+)つ/) || [])[1];
        assert.ok(n >= 1, where + ' ちがいが ない'); if (said) assert.equal(n, Number(said), where + ' ちがいの数');
      }
      // あみだくじの あとの「○○を もって いるのは、だれ？」は、たどった 先と 合う こと
      if (b.k === 'amida') for (const q of s.q) if (q.k === 'pick' && String(q.opts) === String(b.top)) {
        const t = b.bottom.findIndex(x => q.p.includes(P.plain(x)));
        if (t >= 0) assert.equal(P.amidaMap(b)[q.a], t, where + ' つづきの 問題「' + q.p + '」の 答え');
      }
      if (b.k === 'walk') {
        const path = P.walkPath(b); assert.ok(path, where + ' ますの外に出る');
        const end = path[path.length - 1]; assert.ok(P.ICONS[b.g[end[0]][end[1]]], where + ' 着いた先に絵がない');
        assert.ok(path.slice(0, -1).every(([r, c]) => !b.g[r][c]), where + ' とちゅうで ほかの絵を通る');
        assert.equal(new Set(path.map(String)).size, path.length, where + ' 同じますを 2回 通る');
        assert.equal(b.g.flat().filter(v => v === b.g[end[0]][end[1]]).length, 1, where);
      }
      if (b.k === 'paint') for (const r of b.rows || [b]) assert.ok(r.cells >= 2 && (r.a ? r.a.every(i => i >= 0 && i < r.cells) : r.count >= 1 && r.count <= r.cells), where);
      if (b.k === 'trace') assert.ok(b.lines ? b.lines.every(l => P.ICONS[l.from] && P.ICONS[l.to] && ['straight', 'zig', 'wave', 'yama', 'kaku'].includes(l.type)) : (b.items || [...b.chars]).length >= 1 && (b.items || []).every(it => !it.y || it.y.length === [...it.w].length), where);
      if (b.k === 'dots') { assert.ok(b.pts.length >= 4 && b.pts.every(p => p.every(v => v >= 0 && v <= 100)) && b.name, where); for (const [i, p] of b.pts.entries()) for (const q of b.pts.slice(i + 1)) assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) >= 12, where + ' 点が近すぎる'); }
      if (b.k === 'road') { const m = P.roadMaze(b); assert.ok(b.w >= 3 && b.h >= 3 && m.path.length >= b.w + b.h - 1 && P.ICONS[b.from] && P.ICONS[b.to], where); }
      if (b.k === 'amida') {
        const m = P.amidaMap(b); assert.equal(b.top.length, b.bottom.length, where);
        assert.ok(m.some((v, i) => v !== i), where + ' まっすぐ下に着く');
        for (const [c, r] of b.rungs) { assert.ok(c >= 0 && c < b.top.length - 1 && r >= 0 && r < (b.rows || 99), where); assert.ok(!b.rungs.some(x => x[1] === r && Math.abs(x[0] - c) === 1), where + ' よこ線が となりどうしで ならぶ'); }
        assert.equal(new Set(b.rungs.map(String)).size, b.rungs.length, where);
      }
      if (b.k === 'chain') {
        let n = 0; const words = b.seq.map(w => w == null ? b.a[n++] : P.chainText(w));
        assert.equal(n, b.a.length, where); assert.ok(b.a.every(w => b.bank.includes(w)), where + ' えらぶ ことばに ない');
        const norm = ch => ({ 'ゃ': 'や', 'ゅ': 'ゆ', 'ょ': 'よ', 'っ': 'つ' })[ch] || ch;
        for (let i = 1; i < words.length; i++) { const prev = words[i - 1].replace(/ー$/, ''); assert.equal(norm(prev[prev.length - 1]), norm(words[i][0]), where + ` しりとりに なって いない: ${words[i - 1]} → ${words[i]}`); assert.notEqual(words[i].slice(-1), 'ん', where); }
        // ほかの えらび方でも つながって しまわないか
        const blanks = b.seq.map((w, i) => w == null ? i : -1).filter(i => i >= 0);
        for (const [bi, at] of blanks.entries()) for (const w of b.bank) if (w !== b.a[bi]) {
          const before = at > 0 && b.seq[at - 1] != null ? P.chainText(b.seq[at - 1]) : null, after = b.seq[at + 1] != null ? P.chainText(b.seq[at + 1]) : null;
          const fits = (!before || norm(before.slice(-1)) === norm(w[0])) && (!after || norm(w.slice(-1)) === norm(after[0]));
          assert.ok(!(fits && before && after), where + ` 「${w}」でも つながる`);
        }
      }
      if (b.k === 'tens') assert.ok(b.items.every(i => i.ones < 10), where);
      // ---- 2027年1月に ふやした 型 ----
      if (b.k === 'spell') for (const it of b.items) {
        assert.ok((it.icon ? P.ICONS[it.icon] : it.hint) && it.b.length && it.b.every(i => i >= 0 && i < [...it.w].length), where + ' ' + it.w);
        assert.ok(it.b.length < [...it.w].length || it.icon || /\{/.test(it.hint), where + ' 絵も 字も ない ことば: ' + it.w);
        assert.ok(b.bank && it.b.every(i => b.bank.includes([...it.w][i])) && new Set(b.bank).size === b.bank.length, where + ' えらぶ 字に ない: ' + it.w);
      }
      if (b.k === 'bond') for (const it of b.items) {
        const p = P.bondParts(it);
        assert.ok([p.n, p.a, p.b].every(v => Number.isInteger(v) && v >= 0 && v <= 20) && p.a + p.b === p.n, where + ' 分けかた');
        assert.ok(P.bondHoles(it).length, where + ' あなが ない');
        if (it.e) { const o = p.at ? p.x : p.y; assert.ok(p.op === '+' ? o + (p.at ? p.a : p.b) === 10 : p.at ? p.x - p.a === 10 : p.a === 10, `${where} ${it.e} は 10を つくる 分けかたに なって いない`); }
      }
      if (b.k === 'search') {
        assert.ok(b.g.every(r => [...r].length === [...b.g[0]].length), where + ' ますの 大きさ');
        for (const w of b.words) assert.equal(P.searchHits(b, w[0]).length, 1, `${where} 「${w[0]}」が ${P.searchHits(b, w[0]).length}か所`);
      }
      if (b.k === 'nuri') { assert.ok(b.g.length <= 10 && b.g.every(r => /^[.#]+$/.test(r) && r.length === b.g[0].length && r.length <= 10) && P.plain(b.name || ''), where + ' ますの 大きさと 名前'); assert.equal(P.nuriCount(b), 1, where + ' ぬりかたが 1つに きまらない'); }
      if (b.k === 'copy') { const inside = ([x, y]) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < b.n && y < (b.m || b.n); assert.ok(b.n >= 3 && b.n <= 6 && b.paths.length && b.paths.every(p => p.length >= 2 && p.every(inside)) && P.copyLines(b).size >= 3, where);
        if (b.half) { const flip = b.give.map(p => p.map(([x, y]) => [b.n - 1 - x, y])); assert.ok(b.name && b.n % 2 === 1, where + ' まんなかの せん'); assert.deepEqual([...P.copyLines({ paths: flip })].sort(), [...P.copyLines(b)].sort(), where + ' ひだりと みぎが うらがえしで ない'); } }
      if (b.k === 'cubes') for (const it of b.items) assert.ok(it.g.every((row, r) => row.length === it.g[0].length && row.every((h, c) => Number.isInteger(h) && h >= 0 && h <= 4 && (!c || row[c - 1] >= h) && (!r || it.g[r - 1][c] >= h))), where + ' かくれる つみきが ある');
      if (b.k === 'track') assert.ok(b.to > b.from && (b.at == null || (b.at >= b.from && b.at <= b.to)) && Object.entries(b.pics || {}).every(([n, k]) => n >= b.from && n <= b.to && P.ICONS[k]) && P.ICONS[b.who || 'koma'], where);
      if (b.k === 'frames') assert.ok(b.items.every(i => i.n >= 0 && i.n <= 10), where);
      if (b.k === 'zu') assert.ok(b.w > 0 && b.h > 0 && b.svg && b.label && !/[<>"]/.test(b.label), where);
      if (b.k === 'clocks' && b.hours) assert.ok(b.items.every(t => t[1] === 0), where + ' なんじ だけの とけいは、ながい はりが 12');
      // 画面で 答え合わせを しない 問題（こえや 紙で 答える）は、紙に ある 絵や ひょうを 画面にも 出す（play.js の SELF_FIG）。出しかたの ない 型だと、絵を 見ないで 答える ことに なる
      if (b.p && !issue.autoRuby && S.modeOf(b, s) === 'self') assert.ok(S.SELF_BODY.has(b.k), `${where} 画面に 絵が 出ない 型`);
      // 画面（play.js）で 見せる こたえ：子どもが 読む 行には、ふりがなのない漢字も 記法の のこりも 出さない。
      // 手で 書いた 解答例・説明（a・n・note・○×の 3つめ）は、ふりがなを 書けば 子どもむけに、書かなければ「おうちの方へ」に 分かれる（render.js の screenAnswer）。
      // （文章題50の 本は 画面では とかないので、しらべない。）
      if (!issue.autoRuby && (b.p || b.k === 'maze' || b.k === 'rooms')) {
        const ans = P.screenAnswer(b);
        steps++;
        for (const line of ans.kid) {
          const text = line.replace(/<ruby>.*?<\/ruby>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '');
          assert.ok(!KANJI.test(text), `${where} 画面の こたえに ふりがなのない漢字: ${text}`);
          assert.ok(!/[\[\]|{}]|__/.test(text), `${where} 画面の こたえに 記法の のこり: ${text}`);
        }
        for (const line of ans.adult) assert.ok(!/[\[\]|{}]/.test(line), `${where} おうちの方むけの こたえに 記法の のこり: ${line}`);
        assert.ok(ans.kid.length || ans.adult.length || ans.extra || ans.free, where + ' 画面で 見せる こたえが ない');
        if (ans.adult.length) forParent++;
      }
    }
    assert.ok(P.answersOf(s).some(a => a.lines.length || a.extra), at + ' 解答');
    // 絵と なまえを ならべた こたえ（{mikan} みかん）が、ガイドで「みかん みかん」に ならない こと
    for (const l of P.answersOf(s).flatMap(a => a.lines)) assert.ok(!NAMES.some(n => l.includes(n + n) || l.includes(n + ' ' + n)), `${at} 解答に 同じ なまえが 2回: ${l}`);
    // 「1[人|ひとり]」は「いちひとり」と 読めて しまう。「ひとり」と かくか、[1人|ひとり] に する
    assert.ok(!/[0-9０-９]\s*\[人\|(?:ひとり|ふたり)\]/.test(JSON.stringify(s)), at + ' 数字の すぐ うしろの [人|ひとり]');
    // 声かけ：ほうこく（report）と きょうの ひとこと（ask）は 2つで ひと組。おうちの方むけの文には 記法を使わない。
    if (s.report || s.ask) {
      talks++;
      assert.ok(typeof s.report === 'string' && typeof s.ask === 'string' && s.report && s.ask, at + ' report と ask は 両方 書く');
      assert.ok(countText(s.report) <= 40, `${at} ほうこくは 40字まで（紙の下の らんで 2行に おさまる 長さ）。いま ${countText(s.report)}字: ${s.report}`);
      assert.ok(s.ask.length <= 48 && /[？?]$/.test(s.ask), `${at} きょうの ひとことは 48字までの 問いかけに する（${s.ask.length}字）: ${s.ask}`);
    }
    for (const key of ['ask', 'praise', 'know', 'life']) for (const text of [].concat(s[key] || [])) {
      assert.ok(typeof text === 'string' && text.trim(), `${at} ${key}`);
      assert.ok(!/[\[\]|{}]/.test(text), `${at} ${key} に ふりがな・アイコンの記法は 使えません: ${text}`);
    }
    if (s.praise) assert.ok([].concat(s.praise).every(x => x.length <= 60), at + ' ほめどころは 60字まで');
    // set：同じ種類の パズルで 声かけを 順に 使う ときの、種類の 名前（ガイドが まとめて のせる ときの 見出しに なる）
    if (s.set != null) assert.ok(typeof s.set === 'string' && s.set.trim() && !/[\[\]|{}]/.test(s.set) && s.report && s.ask, at + ' set は 記法なしの 名前。report と ask も 書く');
    // 中身を 入れかえた プリントの しるし（play.js が、前の 中身で ついた「とけた」を 引きつがない ために 使う）
    if (s.rev != null) assert.ok(Number.isInteger(s.rev) && s.rev > 1, at + ' rev は 2いじょうの 整数（中身を 入れかえた プリントに つける）');
  }
}
console.log(`${P.ISSUES.length}号・${sheets}まい・${blocks}ブロックの式、答え、パズルの一意性、ふりがなを確認しました。画面の こたえは ${steps}もん（うち、おうちの方むけの 説明つき ${forParent}もん）。ほうこく・きょうの ひとことを 書いたのは ${talks}/${sheets} まい。前の 問題を 上に のこす 問題は ${sees}もん。`);
