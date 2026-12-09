// 類題ドリル（worksheets/drill-NN.js）を作る。例: node scripts/make-drills.cjs 1 2
// 迷路・かくれた数字・推理・へやのなぞ・おかいもの・ビンゴ・時計・数のならびを、たね（号の番号）から自動で作る。
// 答えは worksheets/render.js が同じデータから求めるので、ここでは「答えが1通りに決まるか」だけを確かめて書き出す。
const fs = require('node:fs'), path = require('node:path');
const P = require('../worksheets/render.js');
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const KIDS = ['はるとくん', 'ゆいちゃん', 'そうたくん', 'めいちゃん', 'りくくん', 'さなちゃん', 'かいとくん', 'ひなちゃん', 'あおいくん', 'こはるちゃん', 'みなとくん', 'りおちゃん', 'ゆうまくん', 'つむぎちゃん', 'れんくん', 'あかりちゃん', 'だいちくん', 'ももかちゃん', 'たくみくん', 'ほのかちゃん'];
const SETS = [
  ['が すきな くだものは、', ['りんご', 'みかん', 'ぶどう', 'もも']], ['が かって いる いきものは、', ['いぬ', 'ねこ', 'うさぎ', 'きんぎょ']],
  ['が すきな あそびは、', ['おにごっこ', 'なわとび', 'ドッジボール', 'かくれんぼ']], ['が えらんだ のりものは、', ['バス', 'でんしゃ', 'ふね', 'ひこうき']],
  ['が たべた おやつは、', ['プリン', 'クッキー', 'ゼリー', 'せんべい']], ['が すきな いろは、', ['あか', 'あお', 'きいろ', 'みどり']],
  ['が ならって いるのは、', ['すいえい', 'ピアノ', 'サッカー', 'しゅうじ']], ['が すきな きゅうしょくは、', ['カレー', 'やきそば', 'あげパン', 'からあげ']]
];
const SHOPS = [
  ['やおやさん', [['にんじん', 3], ['トマト', 4], ['かぼちゃ', 7], ['すいか', 9]]], ['パンやさん', [['ロールパン', 2], ['あんパン', 5], ['メロンパン', 6], ['サンドイッチ', 9]]],
  ['おもちゃやさん', [['ビーだま', 2], ['こま', 5], ['けんだま', 8], ['ぬいぐるみ', 9]]], ['おはなやさん', [['たね', 3], ['なえ', 4], ['うえきばち', 7], ['はなたば', 8]]],
  ['ほんやさん', [['しおり', 2], ['ノート', 5], ['えほん', 7], ['ずかん', 9]]], ['おべんとうやさん', [['おにぎり', 3], ['たまごやき', 4], ['からあげ', 6], ['おべんとう', 9]]]
];
const ICONS = [['mikan', 'mochi', 'koma', 'tako'], ['mame', 'yuki', 'heart', 'tebukuro'], ['sakura', 'chou', 'tulip', 'tsukushi'], ['mikan', 'heart', 'sakura', 'koma'], ['yuki', 'tako', 'chou', 'mame'], ['tulip', 'mochi', 'tebukuro', 'tsukushi']];
const MAZE_LEAD = '[左|ひだり][上|うえ]の スタートから、きまりに あう かずの マスを たどって、\n[右|みぎ][下|した]の ゴールまで すすもう！\n（[上|うえ]・[下|した]・[左|ひだり]・[右|みぎ]の となりの マスに すすめます。ななめには すすめません）';

function build(vol, level) {
  let seed = 9000 + vol * 7919;
  const easy = level === 'A', mid = level === 'B';   // A: 4〜5月（10までの数）、B: 6〜7月（10までの たし算・ひき算）
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = a => a[Math.floor(rnd() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---- めいろ ---- */
  function maze(n, start, step, len) {
    for (let attempt = 0; attempt < 4000; attempt++) {
      const seen = Array.from({ length: n }, () => Array(n).fill(false)), path = [[0, 0]]; seen[0][0] = true; let budget = 60000;
      const go = (r, c) => {
        if (--budget < 0) return false;
        if (path.length === len) return r === n - 1 && c === n - 1;
        if (r === n - 1 && c === n - 1) return false;
        for (const [dr, dc] of shuffle(DIRS)) { const nr = r + dr, nc = c + dc; if (nr < 0 || nc < 0 || nr >= n || nc >= n || seen[nr][nc]) continue; seen[nr][nc] = true; path.push([nr, nc]); if (go(nr, nc)) return true; path.pop(); seen[nr][nc] = false; }
        return false;
      };
      if (!go(0, 0)) continue;
      const g = Array.from({ length: n }, () => Array(n).fill(null));
      path.forEach(([r, c], i) => g[r][c] = start + i * step);
      const lo = Math.min(start, start + (len - 1) * step), hi = Math.max(start, start + (len - 1) * step);
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        if (g[r][c] !== null) continue;
        const near = DIRS.map(([dr, dc]) => g[r + dr]?.[c + dc]).filter(v => v != null);
        let v = near.length && rnd() < .6 ? pick(near) + step * (rnd() < .7 ? 1 : 2) : int(lo, hi);
        if (rnd() < .25) v += rnd() < .5 ? 1 : -1;
        g[r][c] = Math.min(100, Math.abs(v));
      }
      if (P.solveMaze({ g, step }).length === 1) return g;
    }
    throw new Error(`maze ${n} ${start} ${step} ${len}`);
  }
  const MAZES = easy ? [[1, 1, 3, 5, 4, 7], [1, 1, 4, 7, 5, 9], [-1, 10, 3, 5, 4, 7], [2, 0, 3, 5, 4, 7]] : mid ? [[1, 3, 4, 7, 5, 11], [2, 0, 4, 7, 5, 9], [-1, 12, 4, 7, 5, 11], [-2, 20, 4, 7, 5, 9]] : [[2, 0, 4, 7, 5, 11], [5, 0, 4, 7, 5, 13], [3, 0, 4, 7, 5, 11], [-2, 30, 4, 7, 5, 13], [10, 0, 4, 7, 5, 11], [-5, 60, 4, 7, 5, 13], [4, 0, 4, 7, 6, 15], [-3, 60, 4, 7, 6, 17], [2, 1, 5, 9, 6, 19], [-10, 100, 4, 7, 5, 11]];
  const mazeSheets = shuffle(MAZES).map(([step, start, n1, len1, n2, len2], i) => {
    const s2 = step < 0 ? Math.max(start, -step * (len2 - 1)) : start, word = `${Math.abs(step)}ずつ ${step > 0 ? 'ふえる' : 'へる'}`;
    return { t: `かずの めいきゅう ${i + 1}`, aim: `算数：${Math.abs(step)}ずつ${step > 0 ? 'ふえる' : 'へる'}数`, lead: `「${word}」きまりの めいろです。\n` + MAZE_LEAD,
      q: [{ k: 'maze', label: '【れんしゅう】', step, g: maze(n1, start, step, len1) }, { k: 'maze', label: '【ほんばん】', step, g: maze(n2, s2, step, len2) }],
      tip: [`「いまの数より ${Math.abs(step)} ${step > 0 ? '大きい' : '小さい'}数は？」「その数は、となりに ある？」の二つを順に確かめます。`, '行き止まりは失敗ではありません。分かれ道までもどって、別の道をためします。'] };
  });

  /* ---- かくれた すうじ ---- */
  function hidden(names) {
    const [A, B] = names, a = mid ? int(3, 6) : int(5, 15), b = mid ? int(1, 4) : int(3, 9), x = mid ? int(1, 3) : int(2, 8), n = k => P.ICONS[k][0];
    const first = rnd() < .5 ? [`{${A}} ＋ ${x} ＝ ${a + x} なら、{${A}} ＝ __ です。`, `${A}+${x}==${a + x}`] : [`${a + x} − {${A}} ＝ ${x} なら、{${A}} ＝ __ です。`, `${a + x}-${A}==${x}`];
    const dbl = rnd() < .5;
    const second = dbl ? [`{${B}} ＋ {${B}} ＝ ${b * 2} なので、{${B}} ＝ __ です。`, `${B}+${B}==${b * 2}`] : [`{${A}} ＋ {${B}} ＝ ${a + b} なので、{${B}} ＝ __ です。`, `${A}+${B}==${a + b}`];
    const third = dbl ? [`だから、{${A}} ＋ {${B}} ＝ __ です。`, `${A}+${B}==${a + b}`, `${n(A)}＋${n(B)}＝${a + b}`] : [`だから、{${B}} ＋ {${B}} ＝ __ です。`, `${B}+${B}==${b * 2}`, `${n(B)}＋${n(B)}＝${b * 2}`];
    const sub = a >= b ? [A, B, a - b] : [B, A, b - a];
    return { k: 'hidden', p: `${n(A)}と ${n(B)}に かくれた すうじは？`, lines: [first[0], second[0], third[0], `また、{${sub[0]}} − {${sub[1]}} ＝ __ です。`],
      vals: { [A]: a, [B]: b }, checks: [first[1], second[1], third[1], `${sub[0]}-${sub[1]}==${sub[2]}`], a: `${n(A)}＝${a}、${n(B)}＝${b}、${third[2]}、${n(sub[0])}−${n(sub[1])}＝${sub[2]}` };
  }
  const hiddenSheets = ICONS.map((set, i) => ({ t: `かくれた すうじ ${i + 1}`, aim: '算数：□を つかった式の 考え方',
    lead: 'えの [下|した]に、すうじが かくれて います。かくれた すうじを つきとめよう！\n（おなじ えには、おなじ すうじが かくれて いるよ）',
    q: [hidden(set.slice(0, 2)), hidden(set.slice(2))], tip: ['分からない絵が 1つだけの式から考えます。', '分かった数を式に入れて、本当に合っているか確かめる習慣をつけましょう。'] }));

  /* ---- すいり ---- */
  function logic(n, table) {
    for (;;) {
      const who = shuffle(KIDS).slice(0, n), [subj, all] = pick(SETS), what = shuffle(all).slice(0, n), sol = shuffle(what.map((_, i) => i));
      let hints = who.map((_, w) => ({ w, not: shuffle(what.map((_, i) => i).filter(i => i !== sol[w])).slice(0, int(1, 2)).sort() }));
      if (n === 4) { const w = int(0, 3); hints[w] = { w, is: sol[w] }; }   // 4人の ときは、1人だけ「〜です」と 決まる ヒントに する
      hints = shuffle(hints).sort((x, y) => (x.is !== undefined) - (y.is !== undefined));
      const b = { k: 'logic', p: table ? 'ひょうを つかって かんがえましょう。' : `だれが どれか、すいり しよう。`, who, what, subj, hints };
      if (table) b.table = true;
      const solved = P.solveLogic(b);
      if (solved.length === 1 && !who.every((_, w) => hints.find(h => h.w === w && (h.is !== undefined || h.not.length === n - 1)))) return b;
    }
  }
  const logicSheets = Array.from({ length: 8 }, (_, i) => i < 4
    ? { t: `だれが どれ？ すいり ${i + 1}`, aim: '論理：ちがう ものを けして、のこりを 見つける', lead: '3[人|にん]は、それぞれ ちがう ものを 1つずつ えらびました。\nヒントを よんで、だれが どれか、すいり しよう。', q: [logic(3), logic(3)],
        tip: ['2つ消せる人、または ほかの人が決まると のこりが 1つになる人から考えます。', 'ヒントは上から順に使わなくてもかまいません。'] }
    : { t: `ひょうで すいり ${i - 3}`, aim: '論理：ひょうに ○× を かいて せいりする', lead: '4[人|にん]は、それぞれ ちがう ものを 1つずつ えらびました。\nヒントを よんで、だれが どれか、すいり しよう。', q: [logic(4, true)],
        tip: ['「〜です」と決まっているヒントから ○ をつけ、同じ列・同じ行に × を入れます。', '×が 3つならんだ行は、のこりの 1マスが ○ です。'] });

  /* ---- へやの なぞ ---- */
  function rooms(floors, cols, count) {
    for (;;) {
      const names = shuffle(KIDS).slice(0, count), cells = shuffle(Array.from({ length: floors * cols }, (_, i) => i)).slice(0, count);
      const pos = i => [Math.floor(i / cols) + 1, i % cols], placed = [0], hints = [{ w: 0, at: pos(cells[0]) }];
      let guard = 0;
      while (placed.length < count && guard++ < 200) {
        const w = [...Array(count).keys()].filter(i => !placed.includes(i)).find(i => placed.some(o => { const [f, c] = pos(cells[i]), [of, oc] = pos(cells[o]); return Math.abs(f - of) + Math.abs(c - oc) === 1; }));
        if (w === undefined) { const i = [...Array(count).keys()].find(i => !placed.includes(i)); hints.push({ w: i, at: pos(cells[i]) }); placed.push(i); continue; }
        const of = pick(placed.filter(o => { const [f, c] = pos(cells[w]), [a, b] = pos(cells[o]); return Math.abs(f - a) + Math.abs(c - b) === 1; }));
        const [f, c] = pos(cells[w]), [a, b] = pos(cells[of]);
        hints.push({ w, rel: f > a ? '上' : f < a ? '下' : c > b ? '右' : '左', of }); placed.push(w);
      }
      const b = { k: 'rooms', floors, cols, who: names, short: names.map(n => n.replace(/(くん|ちゃん)$/, '')), hints: [hints[0]].concat(shuffle(hints.slice(1))) };
      if (hints.filter(h => h.at).length <= 2 && P.solveRooms(b).length === 1) return b;
    }
  }
  const roomSheets = [[2, 3, 5], [2, 3, 5], [3, 3, 6], [3, 3, 7], [3, 3, 7], [3, 3, 8]].map(([f, c, n], i) => ({ t: `へやの なぞ ${i + 1}`, aim: '論理：上下左右の ことばで ばしょを きめる',
    lead: `${f}かいだての アパートに、${n}[人|にん]の ともだちが すんで います。\nヒントを よんで、だれが どの へやに いるか、なまえを かこう！\n1つの へやに ひとりです。だれも いない へやには ×を かこう。`, q: [rooms(f, c, n)],
    tip: ['へやがはっきり分かるヒントから書きはじめ、分かった名前を手がかりに次のへやを見つけます。', '右・左は、紙を見ている人から見た向きです。最後に、全部のヒントに合っているか確かめてください。'] }));

  /* ---- おかいもの ---- */
  const shopSheets = shuffle(SHOPS).map(([shop, items], i) => {
    let total, a, b;
    for (;;) { total = int(13, 20); [a, b] = shuffle(items).slice(0, 2); const n = P.combos({ items, total }).length; if (a[1] + b[1] < total && n >= 3 && n <= 7) break; }
    return { t: `${shop}で おかいもの`, aim: '算数：たし算・ひき算、ぴったりの くみあわせ', lead: `あなたは ${total}[円|えん] もって、${shop}に きました。\nねだんの ひょうを [見|み]て、かいものを しよう。`,
      q: [{ k: 'table', head: ['しなもの', 'ねだん'], rows: items.map(([n, p]) => [n, `${p}[円|えん]`]) },
        { k: 'calc', p: `${a[0]}と ${b[0]}を かいました。あわせて いくらですか。`, e: `${a[1]}+${b[1]}`, u: '[円|えん]' },
        { k: 'calc', p: `${total}[円|えん] はらうと、おつりは いくらですか。`, e: `${total}-${a[1] + b[1]}`, u: '[円|えん]' },
        { k: 'combo', p: `こんどは、${total}[円|えん]を ぴったり つかう かいかたを 3つ かんがえましょう。`, hint: '（おなじ ものを いくつ かっても いいよ）', items, total, count: 3 }],
      tip: ['一つ品物を決めて、「あと なん円 つかえる？」と考えると探しやすくなります。', 'ねだんは 20までの計算を練習するための、お話の中だけの数です。'] };
  });

  /* ---- けいさん ビンゴ ---- */
  function exprFor(v) { for (;;) { if (mid) { if (rnd() < .5 && v >= 2) { const a = int(1, v - 1); return `${a}+${v - a}`; } const t = int(1, 10 - v); if (v + t <= 10 && t >= 1) return `${v + t}-${t}`; continue; } if (rnd() < .5) { const a = int(Math.max(1, v - 9), Math.min(9, v - 1)); if (a >= 1 && v - a >= 1 && v - a <= 9) return `${a}+${v - a}`; } else { const s = int(1, 9); if (v + s <= 20) return `${v + s}-${s}`; } } }
  function bingo() {
    for (;;) {
      const target = mid ? int(5, 9) : int(7, 14), g = Array.from({ length: 3 }, () => Array(3).fill(null)), line = int(0, 7);
      const cells = line < 3 ? [0, 1, 2].map(c => [line, c]) : line < 6 ? [0, 1, 2].map(r => [r, line - 3]) : line === 6 ? [[0, 0], [1, 1], [2, 2]] : [[0, 2], [1, 1], [2, 0]];
      cells.forEach(([r, c]) => g[r][c] = exprFor(target));
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (!g[r][c]) g[r][c] = exprFor(rnd() < .25 ? target : target + pick([-2, -1, 1, 2]));
      const b = { k: 'bingo', p: `こたえが ${target}に なる マスに、いろを ぬりましょう。`, target, g };
      if (P.K.bingo.lines(b) === 1 && new Set(g.flat()).size === 9) return b;
    }
  }
  const bingoSheets = Array.from({ length: 6 }, (_, i) => ({ t: `けいさん ビンゴ ${i + 1}`, aim: '算数：くり上がり・くり下がりの計算', lead: 'けいさんを して、こたえが あう マスに いろを ぬろう。\nたて・よこ・ななめの どこか 1れつが そろったら、ビンゴ！', q: [bingo(), bingo()],
    tip: ['全部のマスを計算して、答えを小さく書きこんでから色をぬると、まちがいが少なくなります。', 'そろわないときは、いっしょに計算を見直してください。'] }));

  /* ---- とけい ---- */
  const clockSheets = [[0, 30], [0, 30, 15, 45], [0, 5, 10, 20, 25, 35, 40, 50, 55], [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]].map((mins, i) => {
    const items = []; while (items.length < 6) { const t = [int(1, 12), pick(mins)]; if (!items.some(x => x[0] === t[0] && x[1] === t[1])) items.push(t); }
    const m = items[0][1];
    return { t: `とけい めいじん ${i + 1}`, aim: 'とけい：' + ['なんじ・なんじはん', '15ふん・45ふん', '5ふんごと', 'なんじ なんぷん'][i], lead: 'とけいを よんで、なんじ なんぷんかを かこう。',
      q: [{ k: 'clocks', p: 'とけいを よみましょう。', items }, { k: 'ans', p: '①の とけいの ながい はりは、どの すうじを さして いますか。', a: String(m ? m / 5 : 12), n: `長いはりが ${m ? m / 5 : 12} をさすと、${m}分です。` }],
      tip: ['まず短いはりで「なんじ」、次に長いはりで「なんぷん」。長いはりは、数字 1つで 5ふんです。', '短いはりが次の数字に近づいていても、まだ その時刻にはなっていません。'] };
  });

  /* ---- かずの ならび ---- */
  const seqSheets = Array.from({ length: 6 }, (_, i) => {
    const steps = shuffle(easy ? [[1, 1, 3], [-1, 8, 10], [1, 0, 2], [-1, 9, 10], [2, 0, 2]] : mid ? [[1, 4, 12], [-1, 12, 20], [2, 0, 4], [-2, 14, 20], [5, 0, 5]] : [[2, 0, 20], [5, 0, 30], [10, 0, 20], [-2, 20, 40], [-5, 40, 60], [-10, 80, 100], [3, 0, 12], [4, 0, 10], [-3, 24, 30]]).slice(0, 4);
    const q = steps.map(([d, lo, hi]) => { const s = d > 0 ? int(lo, hi) : int(Math.max(lo, -d * 7), hi), seq = Array.from({ length: 8 }, (_, n) => s + d * n); return { k: 'pattern', p: 'きまりを [見|み]つけて、あいて いる ところに かずを かきましょう。', noidx: true, seq, blanks: shuffle([2, 3, 4, 5, 6, 7]).slice(0, 3).sort(), note: `${Math.abs(d)}ずつ ${d > 0 ? 'ふえて' : 'へって'} います。` }; });
    return { t: `かずの ならびかた ${i + 1}`, aim: '算数：数の ならびの きまりを 見つける', lead: 'かずが、ある きまりで ならんで います。\nきまりを [見|み]つけて、あいて いる ところに かずを かこう。', q,
      tip: ['となりどうしの数を見て、「いくつ ふえた？」「いくつ へった？」を調べます。', 'きまりを言葉で説明できたら、数のならびを見る力がついています。'] };
  });

  if (level) {   // 月ごとの号の「おまけ」8まい
    const m = mazeSheets, l = logicSheets, r = roomSheets, q = seqSheets, list = easy
      ? [m[0], m[1], m[2], l[0], l[1], r[0], q[0], q[1]]
      : [m[0], m[1], hiddenSheets[0], l[0], l[4], r[0], q[0], bingoSheets[0]];
    const count = {};
    return list.map(sh => { const base = sh.t.replace(/ \d+$/, ''); count[base] = (count[base] || 0) + 1; return { ...sh, t: base + (list.filter(x => x.t.replace(/ \d+$/, '') === base).length > 1 ? ' ' + '①②③'[count[base] - 1] : '') }; });
  }
  return {
    id: 'drill-' + String(vol).padStart(2, '0'), label: 'パズル' + vol, title: 'パズルドリル ' + vol, count: `パズル ${mazeSheets.length + hiddenSheets.length + logicSheets.length + roomSheets.length + shopSheets.length + bingoSheets.length + clockSheets.length + seqSheets.length}まい`,
    sections: [
      { title: 'かずの めいきゅう', tag: 'めいろ', kind: 'om', sheets: mazeSheets }, { title: 'かくれた すうじ', tag: 'すうじ', kind: 'om', sheets: hiddenSheets },
      { title: 'すいり', tag: 'すいり', kind: 'ki', sheets: logicSheets }, { title: 'へやの なぞ', tag: 'へや', kind: 'ki', sheets: roomSheets },
      { title: 'おかいもの', tag: 'かいもの', kind: 'ch', sheets: shopSheets }, { title: 'けいさん ビンゴ', tag: 'ビンゴ', kind: 'ch', sheets: bingoSheets },
      { title: 'とけい', tag: 'とけい', kind: 'om', sheets: clockSheets }, { title: 'かずの ならびかた', tag: 'ならび', kind: 'ki', sheets: seqSheets }
    ]
  };
}
// node scripts/make-drills.cjs --extra 2027-04:A 2027-05:A 2027-06:B … → worksheets/extra.js（月ごとの号の おまけ）
if (process.argv[2] === '--extra') {
  const out = {};
  for (const spec of process.argv.slice(3)) { const [id, level] = spec.split(':'); out[id] = build(Number(id.replace('-', '')) % 9973, level); }
  const file = path.join(__dirname, '..', 'worksheets', 'extra.js');
  fs.writeFileSync(file, `// scripts/make-drills.cjs --extra ${process.argv.slice(3).join(' ')} で作った、月ごとの号の「おまけ」。手で直さず作り直してください。\nvar OT_EXTRA = ${JSON.stringify(out)};\n`);
  console.log('extra.js', Object.keys(out).join(' '), (fs.statSync(file).size / 1024).toFixed(0) + ' KB');
  process.exit(0);
}
for (const vol of process.argv.slice(2).map(Number)) {
  const issue = build(vol), file = path.join(__dirname, '..', 'worksheets', issue.id + '.js');
  fs.writeFileSync(file, `// scripts/make-drills.cjs ${vol} で作った類題ドリル。手で直さず、スクリプトを直して作り直してください。\nOT_ISSUES.push(${JSON.stringify(issue)});\n`);
  console.log(path.basename(file), issue.count, (fs.statSync(file).size / 1024).toFixed(0) + ' KB');
}
