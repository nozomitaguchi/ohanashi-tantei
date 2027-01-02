// パズルドリル（scripts/make-drills.cjs）の 中身のうち、絵・ことば・かたち・じゅんばんの パズルを つくる。
// 1つの 関数が プリント 1まいぶんの データ（題・リード・問題・声かけの もと）を 返す。ことばや 絵の もとは ここに 手で 書き、ならべかたは たねから きめる。
// 答えが 1つに きまるかは、つくる ときと scripts/check-worksheets.cjs の 両方で 確かめる。
module.exports = function kinds(P, seed) {
  const rnd = P.rng(seed);
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[Math.floor(rnd() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const range = n => Array.from({ length: n }, (_, i) => i), DIRS = { '→': [0, 1], '↓': [1, 0], '←': [0, -1], '↑': [-1, 0] };
  const again = (make, ok) => { for (let i = 0; i < 20000; i++) { const x = make(); if (x && ok(x)) return x; } throw new Error('つくれない: ' + make); };

  /* ---- わたしは だれ？（3つの ヒントに ぜんぶ あう ものを えらぶ） ---- */
  const riddle = (t, list) => ({ t, set: 'わたしは だれ？', aim: 'こくご：いくつかの 手がかりに 合う ものを えらぶ', lead: 'ヒントを ぜんぶ よんで、あう ものを 1つ えらぼう。',
    q: list.map(([clues, opts, a]) => typeof opts === 'string' ? { k: 'ans', p: 'わたしは いくつでしょう。', clues, a: opts } : { k: 'pick', p: 'わたしは だれでしょう。', clues, opts: opts.map(o => o[0] === '{' ? `${o} ${P.ICONS[o.slice(1, -1)][0]}` : o), a }),
    tip: ['ヒントを一つ読むたびに、「あてはまるのは どれ？」と、残りをしぼっていきます。', '一つのヒントだけで決めずに、全部のヒントと合うかを最後に確かめます。'] });

  /* ---- ことばさがし ---- */
  // あきの ますに 入れる 字。たまたま できて しまう よくない ことばは、つくりなおす。
  const FILL = [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわ'];
  const BAD = ['しね', 'ばか', 'あほ', 'ぶす', 'でぶ', 'くそ', 'うんこ', 'うんち', 'しっこ', 'ちんこ', 'ちんち', 'おしり', 'おっぱい', 'えろ', 'げろ', 'ころす', 'ころし', 'きもい', 'うざ', 'へたくそ', 'しぬ', 'かす', 'いじめ', 'まぬけ', 'のろま', 'ちび', 'はげ', 'けつ', 'きえろ'];
  function letters(n, words) {
    return again(() => {
      const g = range(n).map(() => Array(n).fill('')); let down = 0;
      for (const w of words.slice().sort((a, b) => b.length - a.length)) {
        const spots = [];
        for (const [dr, dc] of [[0, 1], [1, 0]]) for (let r = 0; r + dr * (w.length - 1) < n; r++) for (let c = 0; c + dc * (w.length - 1) < n; c++)
          if ([...w].every((ch, i) => { const v = g[r + dr * i][c + dc * i]; return !v; })) spots.push([r, c, dr, dc]);
        if (!spots.length) return null;
        const [r, c, dr, dc] = pick(spots); down += dr;
        [...w].forEach((ch, i) => { g[r + dr * i][c + dc * i] = ch; });
      }
      if (down < 2 || words.length - down < 2) return null;   // たてと よこの 両方に
      return g.map(row => row.map(v => v || pick(FILL)).join(''));
    }, g => {
      const lines = g.concat(range(n).map(c => g.map(r => r[c]).join('')));
      return words.every(w => P.searchHits({ g }, w).length === 1) && !BAD.some(b => lines.some(l => l.includes(b) || [...l].reverse().join('').includes(b)));
    });
  }
  const search = (t, n, words, p, more) => ({ t, set: 'ことばさがし', aim: 'こくご：ことばの まとまりを 見つける', lead: 'よこは [左|ひだり]から [右|みぎ]へ、たては [上|うえ]から [下|した]へ よむよ。', q: [{ k: 'search', p, g: letters(n, words.map(w => w[0])), words }, ...more],
    tip: ['さがすことばの「はじめの文字」を見つけて、その右と下を確かめると早く見つかります。', '見つけたことばから順に、線で消していきます。'] });

  /* ---- じゅんばん すいり（3人・4人を くらべる） ---- */
  const KIDS = ['はるとくん', 'ゆいちゃん', 'そうたくん', 'めいちゃん', 'りくくん', 'さなちゃん', 'かいとくん', 'ひなちゃん', 'あおいくん', 'こはるちゃん', 'みなとくん', 'りおちゃん'];
  // [きく 文, くらべる ことば（大きい ほう）, その はんたい, いちばん 上の いいかた]
  const SCALES = {
    tall: ['せの たかい じゅんに', 'せが たかい', 'せが ひくい'], run: ['はやく ゴールした じゅんに', 'はやく ゴールしました', 'あとに ゴールしました'],
    acorn: ['どんぐりの おおい じゅんに', 'どんぐりを おおく ひろいました', 'ひろった どんぐりが すくないです'], ribbon: ['リボンの ながい じゅんに', 'リボンが ながい', 'リボンが みじかい'],
    early: ['はやく おきた じゅんに', 'はやく おきました', 'おそく おきました'], book: ['ほんを たくさん よんだ じゅんに', 'たくさん ほんを よみました', 'よんだ ほんが すくないです']
  };
  const say = s => /い$/.test(s) ? s + 'です。' : s + '。';
  function rankOne(n, scale) {
    const [ask, hi, lo] = SCALES[scale];
    return again(() => {
      const who = shuffle(KIDS).slice(0, n), rank = shuffle(range(n).map(i => i + 1)), pairs = [], next = [], not = [];   // rank[i] = i ばんめの 子の じゅんばん
      for (const i of range(n)) for (const j of range(n)) { if (rank[i] < rank[j]) pairs.push([i, j]); if (rank[i] + 1 === rank[j]) next.push(['next', i, j]); }
      for (const i of range(n)) for (const r of [1, n]) if (rank[i] !== r) not.push(['not', i, r]);
      // 3人は くらべた こと 2つ。4人は、くらべた こと 2つに「すぐ つぎ」や「○ばんめでは ない」を まぜる
      const facts = shuffle(n === 3 ? shuffle(pairs).slice(0, 2) : [...shuffle(pairs).slice(0, 2), pick(next), ...(rnd() < .6 ? [pick(not)] : [])]);
      const clues = facts.map(f => f[0] === 'next' ? `${who[f[1]]}の すぐ つぎは、${who[f[2]]}です。` : f[0] === 'not' ? `${who[f[1]]}は、${f[2]}ばんめでは ありません。` :
        rnd() < .5 ? `${who[f[0]]}は、${who[f[1]]}より ${say(hi)}` : `${who[f[1]]}は、${who[f[0]]}より ${say(lo)}`);
      return { k: 'order', p: `${ask}、1から ${n}の かずを かきましょう。`, clues, facts, items: who.map((w, i) => [w, rank[i]]) };
    }, b => P.solveOrder(b).length === 1 && b.facts.every((_, i) => P.solveOrder({ items: b.items, facts: b.facts.filter((_, j) => j !== i) }).length > 1)   // どの ヒントも いる
      && b.items.some((x, i) => x[1] !== i + 1));
  }
  const rank = (t, n, scales) => ({ t, set: 'じゅんばん すいり', aim: '論理：くらべた ことを つないで、じゅんばんを きめる', lead: `${n}[人|にん]を くらべました。ヒントを よんで、じゅんばんを きめよう。`, q: scales.map(s => rankOne(n, s)),
    tip: ['名前を線の上にならべて書きながら読むと、順番がはっきりします。', '二人ずつの「どっちが」をつなげて、全員の順番にします。'] });

  /* ---- まちがいさがし ---- */
  const diffOne = (rows, cols, n, icons, p) => again(() => {
    const a = range(rows).map(() => range(cols).map(() => pick(icons))), c = a.map(r => r.slice());
    shuffle(range(rows * cols)).slice(0, n).forEach(i => { const r = Math.floor(i / cols), x = i % cols; c[r][x] = pick(icons.filter(k => k !== a[r][x])); });
    return { k: 'diff', p, a, b: c };
  }, b => { const d = P.diffCells(b); return d.length === n && d.every(([r, c]) => !d.some(([y, x]) => Math.abs(y - r) + Math.abs(x - c) === 1)) && new Set(b.a.flat()).size >= Math.min(icons.length, 6); });
  const diff = (t, list) => ({ t, set: 'まちがいさがし', aim: '観察：じゅんじょよく 見くらべる', lead: 'ひだりと みぎの えを、よく みくらべよう。',
    q: list.map(([rows, cols, n, icons], i) => diffOne(rows, cols, n, icons, i ? `こんどは、${n}つ あるよ。みつけられるかな。` : `みぎの えの ちがう ところに、○を つけよう。${n}つ あるよ。`)),
    tip: ['左上から1だんずつ、左右を指でおさえながら見くらべます。', '見つけたら、すぐに印をつけておきます。'] });

  /* ---- あみだくじ ---- */
  const amida = (t, top, bottom, rows, rungs, ask) => {
    const b = again(() => {
      const list = [];
      for (let i = 0; i < 200 && list.length < rungs; i++) { const c = int(0, top.length - 2), r = int(0, rows - 1); if (!list.some(x => x[1] === r && Math.abs(x[0] - c) <= 1)) list.push([c, r]); }
      return { k: 'amida', p: 'だれに、なにが あたりますか。', top, bottom, rungs: list.sort((x, y) => x[1] - y[1] || x[0] - y[0]), rows };
    }, b => b.rungs.length === rungs && P.amidaMap(b).filter((v, i) => v !== i).length >= top.length - 1 && range(top.length - 1).every(c => b.rungs.filter(x => x[0] === c).length >= 2));
    const m = P.amidaMap(b), to = ask, away = range(top.length).find(i => m[i] !== i && i !== m.indexOf(to));
    return { t, set: 'あみだくじ', aim: '論理：きまりの とおりに 道を たどる', lead: 'うえから したへ すすみます。よこの せんが あったら、かならず まがるよ。',
      q: [b, { k: 'pick', see: 1, p: `${P.plain(bottom[to])}が あたるのは、だれですか。`, opts: top, a: m.indexOf(to) },
        { k: 'pick', see: 1, seeFig: true, p: `よこの せんが 1ぽんも なかったら、${P.plain(top[away])}さんは どこに つきますか。`, opts: bottom, a: away }], tip: ['線の交わるところで、いったん止まって向きをたしかめます。', '一人ずつ色をかえてなぞると、まちがえにくくなります。'] };
  };

  /* ---- やじるしの みち ---- */
  const walkOne = (n, steps, icons, no) => again(() => {
    const start = [0, int(0, n - 1)], path = [start], seen = new Set([String(start)]); let moves = '';
    while (path.length <= steps) {
      const [r, c] = path[path.length - 1], next = shuffle(Object.entries(DIRS)).find(([, [dr, dc]]) => { const y = r + dr, x = c + dc; return y >= 0 && x >= 0 && y < n && x < n && !seen.has([y, x].join()); });
      if (!next) return null;
      const q = [r + next[1][0], c + next[1][1]]; moves += next[0]; seen.add(q.join()); path.push(q);
    }
    const g = range(n).map(() => Array(n).fill('')), end = path[path.length - 1], free = shuffle(range(n * n).map(i => [Math.floor(i / n), i % n]).filter(q => !seen.has(q.join()))), ks = shuffle(icons);
    g[end[0]][end[1]] = ks[0]; ks.slice(1).forEach((k, i) => { if (free[i]) g[free[i][0]][free[i][1]] = k; });
    return { k: 'walk', p: no, g, start, moves };
  }, b => b.g.flat().filter(Boolean).length === icons.length && new Set(b.moves).size >= (steps > 5 ? 3 : 2) && !/(.)\1\1/.test(b.moves) && Math.abs(P.walkEnd(b)[0] - b.start[0]) + Math.abs(P.walkEnd(b)[1] - b.start[1]) >= 2);
  const walk = (t, n, steps, sets) => ({ t, set: 'やじるしの みち', aim: '論理：めいれいの とおりに じゅんに すすむ', lead: 'やじるし ひとつで、1ます すすむよ。\n「スタート」から じゅんに すすもう。', q: sets.map((s, i) => walkOne(n, steps, s, i ? 'こんどは、どこに つくかな。' : 'すすみかたの とおりに いくと、どこに つくかな。○を つけよう。')),
    tip: ['矢印を一つ読むたびに、指やおはじきを1マス動かします。', '矢印は、紙を見ている人から見た向きです。'] });

  /* ---- つみきの かず ---- */
  const pile = (R, C, top, n) => again(() => { const g = range(R).map(() => Array(C).fill(0)); for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) g[r][c] = int(0, Math.min(top, r ? g[r - 1][c] : top, c ? g[r][c - 1] : top)); return g; },
    g => g.flat().reduce((a, b) => a + b, 0) === n && g[0][0] >= Math.min(2, top) && g[R - 1].some(Boolean) && g.every(r => r[0]) && g[0][C - 1]);
  const cubes = (t, shapes, ask) => {
    const items = shapes.map(([R, C, top, n], i) => ({ l: 'あいう'[i], g: pile(R, C, top, n) })), sum = shapes.map(s => s[3]), best = ask === 'min' ? Math.min(...sum) : Math.max(...sum);
    return { t, set: 'つみきの かず', aim: '算数：見えない ところも 考えて 数える', lead: 'つみきを つみました。みえない ところにも、つみきが あるよ。',
      q: [{ k: 'cubes', items }, { k: 'ans', p: 'つみきは、それぞれ いくつですか。', rows: items.map((it, i) => ({ l: it.l, a: String(sum[i]), u: 'こ' })) },
        { k: 'pick', p: `つみきが いちばん ${ask === 'min' ? 'すくない' : 'おおい'}のは どれですか。`, opts: items.map(i => i.l), a: sum.indexOf(best) },
        { k: 'calc', p: 'いちばん おおい ものと、いちばん すくない ものの ちがいは いくつですか。', e: `${Math.max(...sum)}-${Math.min(...sum)}`, u: 'こ' },
        { k: 'calc', p: `あを ${sum[0] < 10 ? 10 : 15}こに するには、あと なんこ いりますか。`, e: `${sum[0] < 10 ? 10 : 15}-${sum[0]}`, u: 'こ' }],
      tip: ['1だんめ、2だんめと、だんごとに数えて合わせます。', '上に積み木がのっているところには、その下にも必ず積み木があります。'] };
  };

  /* ---- しりとり ---- */
  const chain = (t, list) => ({ t, set: 'しりとり', aim: 'こくご：前と 後ろの ことばに 合う ことばを さがす', lead: 'まえの ことばの さいごの おとから、つぎの ことばが はじまるよ。', q: list.map(([words, blanks, extra], i) => {
    const seq = words.map((w, n) => blanks.includes(n) ? null : w), a = blanks.map(n => P.chainText(words[n]));
    return { k: 'chain', p: i ? (i === list.length - 1 ? 'さいごの しりとりです。よく かんがえよう。' : 'もう ひとつ やって みよう。') : 'あいて いる ところに はいる ことばを、したから えらんで かこう。', seq, bank: shuffle(a.concat(extra)), a };
  }), tip: ['空いている所の、前のことばの最後の音と、後ろのことばの最初の音を、両方確かめます。', '使ったことばに線を引くと、残りが分かりやすくなります。'] });

  /* ---- なかまわけ ---- */
  const sort = (t, list) => ({ t, set: 'なかまわけ', aim: 'こくご・算数：きまりに 合わせて 分ける', lead: 'どの なかまに はいるか、1つずつ かんがえよう。', q: list.map(([p, groups]) => ({ k: 'sort', p, bank: shuffle(groups.flatMap(g => g[1])), groups })),
    tip: ['一つ分けるごとに、ことばに線を引いて消していきます。', '「どうして その仲間？」とたずねると、分け方のきまりが言葉になります。'] });

  /* ---- ＋と −の なぞ ---- */
  const signs = (t, one, two) => {
    const op = () => rnd() < .5 ? '＋' : '−', val = e => P.evalExpr(e.replace(/＋/g, '+').replace(/−/g, '-').replace(/ /g, ''));
    const made = n => { const out = []; while (out.length < n) { const s = again(() => [`${int(4, 12)} __ ${int(2, 9)}`, [op()]], ([x, [o]]) => { const v = val(x.replace('__', o)); return v >= 1 && v <= 18 && v !== val(x.replace('__', o === '＋' ? '−' : '＋')); }); if (!out.some(x => x[0].startsWith(s[0]))) out.push([`${s[0]} ＝ ${val(s[0].replace('__', s[1][0]))}`, s[1][0]]); } return out; };
    const pair = n => { const out = []; while (out.length < n) { const [x, o] = again(() => [`${int(6, 12)} __ ${int(1, 5)} __ ${int(1, 5)}`, [op(), op()]], ([x, o]) => { const all = ['＋＋', '＋−', '−＋', '−−'].map(s => { let i = 0; const parts = x.replace(/__/g, () => s[i++]); const t = parts.split(' '); const mid = val(t.slice(0, 3).join(' ')); return [s, mid < 0 ? null : val(parts)]; }); const v = all.find(a => a[0] === o.join(''))[1]; return v != null && v >= 1 && v <= 18 && all.filter(a => a[1] === v).length === 1; }); let i = 0; const q = `${x} ＝ ${val(x.replace(/__/g, () => o[i++]))}`; if (!out.some(y => y[0] === q)) out.push([q, o.join('、')]); } return out; };
    return { t, set: '＋と −の なぞ', aim: '算数：答えの 大きさから 計算を 見当づける', lead: 'しきの なかの「＋」と「−」が きえて しまいました。\nただしい しきに なるように、もどして あげよう。', q: [{ k: 'fill', p: 'かっこに ＋か −を いれましょう。', syms: ['＋', '−'], items: made(one) }, { k: 'fill', p: 'こんどは、2つ いれましょう。', syms: ['＋', '−'], items: pair(two) },
      { k: 'write', p: 'じぶんで「＋と −の なぞ」を つくって、おうちの [人|ひと]に だしましょう。', a: '例：9 （　）4 ＝ 5（こたえは −）', lines: 1 }],
      tip: ['答えが、はじめの数より大きければ「＋」、小さければ「−」です。', '入れたあとに、計算して確かめます。'] };
  };

  /* ---- ものごとの じゅんばん ---- */
  const order = (t, lead, list) => ({ t, set: 'ものごとの じゅんばん', aim: 'こくご：ものごとの じゅんじょを とらえる', lead, q: list.map(([p, items, clues, facts]) => { const at = shuffle(range(items.length)); return { k: 'order', p, ...(clues ? { clues, facts: facts.map(f => f[0] === 'not' ? ['not', at.indexOf(f[1]), f[2]] : f[0] === 'next' ? ['next', at.indexOf(f[1]), at.indexOf(f[2])] : f.map(i => at.indexOf(i))) } : {}), items: at.map(i => [items[i], i + 1]) }; }),
    tip: ['はじめに「いちばん さいしょ」と「いちばん さいご」を見つけます。', '決まったら、順番に声に出して読んで、つながりを確かめます。'] });

  /* ---- へんしんの はこ（かずの きまりを 見つける） ---- */
  const machine = (t, list) => ({ t, set: 'へんしんの はこ', aim: '算数：2つの 数の かわりかたから きまりを 見つける', lead: 'はこに かずを いれると、きまりの とおりに へんしんして でて きます。\nどんな きまりか みつけて、あいて いる ところに かずを かこう。',
    q: [...list.map(([f, , nums], i) => ({ k: 'table', p: `${i + 1}つめの はこです。でて くる かずを かきましょう。`, head: ['いれた かず', ...nums.map(String)], rows: [['でて きた かず', ...nums.map((n, j) => j < 2 ? String(f(n)) : { a: String(f(n)) })]], cls: 'full' })),
      { k: 'write', see: list.length, p: `${list.length}つめの はこの きまりを、ことばで かきましょう。`, a: '例：' + list[list.length - 1][1], lines: 1 },
      { k: 'write', p: 'じぶんの はこの きまりを きめて、いれた かずと でて きた かずを 3つ かきましょう。', a: '例：（きまりは 4 ふえる）1と 5、3と 7、6と 10', lines: 2 }],
    tip: ['入れた数と出てきた数を、たてに見くらべます。', '一つめで見つけたきまりが、二つめでも合うかを確かめます。'] });

  /* ---- かずの ピラミッド ---- */
  const pyramid = (t, list) => {
    const one = ([base, show], n) => {   // base = いちばん 下の 数、show = 見せて おく ところ（だん×10＋ばんめ。下から 0だんめ）
      const rows = [base]; while (rows[0].length > 1) rows.unshift(rows[0].slice(1).map((v, i) => rows[0][i] + v));
      const H = rows.length, W = 26, h = 17, blanks = []; let svg = '';
      rows.forEach((row, r) => row.forEach((v, c) => {
        const lv = H - 1 - r, x = (H - row.length) * W / 2 + c * W + 1, y = r * h + 1, on = show.includes(lv * 10 + c), name = on ? '' : 'あいうえおか'[blanks.length]; if (!on) blanks.push([name, v]);
        svg += `<rect x="${x}" y="${y}" width="${W}" height="${h}" fill="${on ? '#FBF1DA' : '#fff'}" stroke="#1E2430" stroke-width=".9"/><text x="${x + W / 2}" y="${y + h / 2 + 2.6}" text-anchor="middle" font-size="${on ? 8 : 6}">${on ? v : name}</text>`;
      }));
      return [{ k: 'zu', w: H * W + 2, h: H * h + 2, mm: H * W * .9, label: `${'①②'[n]}の かずの ピラミッド`, svg: svg + `<text x="4" y="9" font-size="7">${'①②'[n]}</text>` }, { k: 'ans', p: `${'①②'[n]}の ${blanks.map(b => b[0]).join('・')}に はいる かずを かきましょう。`, rows: blanks.map(([l, a]) => ({ l, a: String(a) })) }];
    };
    return { t, set: 'かずの ピラミッド', aim: '算数：たし算と ひき算を つかって、あいた 数を 見つける', lead: 'したの となりどうしの かずを たすと、その うえの かずに なります。\nれい：したが 2と 3なら、うえは 5です。', q: list.flatMap(one),
      tip: ['すぐ下の二つが分かっている所は、たし算で決まります。', '上と、下の片方が分かっている所は、ひき算で決まります。'] };
  };

  /* ---- おなじ こたえを さがせ ---- */
  const same = (t, sets) => ({ t, set: 'おなじ こたえ', aim: '算数：同じ 答えに なる 式を 見つける', lead: 'ひだりの しきと こたえが おなじに なる しきを、みぎから さがそう。', q: sets.map(([n, max], i) => again(() => {
    const vals = shuffle(range(max - 4).map(v => v + 4)).slice(0, n), plus = v => { const a = int(Math.max(1, v - 9), Math.min(9, v - 1)); return `${a} ＋ ${v - a}`; }, minus = v => { const s = int(1, 9); return `${v + s} − ${s}`; };
    const l = vals.map(plus), at = shuffle(range(n)), r = at.map(x => rnd() < .6 ? minus(vals[x]) : plus(vals[x]));
    return { k: 'match', p: i ? 'こんどは、おおきい かずです。' : 'こたえが おなじ しきを、せんで むすびましょう。', l, r, a: range(n).map(x => at.indexOf(x)), fit: true };
  }, b => b.a.some((v, x) => v !== x) && b.l.every((e, x) => e !== b.r[b.a[x]] && !/ ＋ 0|^0/.test(e)))).concat({ k: 'write', p: 'こたえが 12に なる しきを、3つ つくりましょう。', a: '例：6 ＋ 6、9 ＋ 3、15 − 3', lines: 3, labels: ['①', '②', '③'] }), tip: ['先に全部の答えを小さく書いておくと、相手がすぐに見つかります。', '同じ答えになる式は、ほかにもたくさんあります。'] });

  /* ---- ことばづくり ---- */
  const spellOne = ([p, list, extra]) => { const items = list.map(([icon, b]) => { const w = P.ICONS[icon][0]; return { icon, w, b: b || range([...w].length) }; }); const need = items.flatMap(i => i.b.map(n => [...i.w][n])), bank = shuffle([...new Set(need.concat(extra))]); return { k: 'spell', p, ...(new Set(need).size < need.length ? { hint: '（おなじ じを 2かい つかっても いいよ）' } : {}), items, bank }; };
  const spell = (t, list, more) => ({ t, set: 'ことばづくり', aim: 'こくご：ことばを つくる おとと 文字を むすびつける', lead: 'えの なまえに なるように、あいて いる ところへ じを いれよう。',
    q: [...list.map(spellOne), ...more], tip: ['名前をゆっくり言って、音の数を指で数えてから文字を選びます。', 'まよったら、先にほかの絵を終わらせます。'] });

  /* ---- すうじの ぬりえ ---- */
  const nuri = (t, list, more = []) => { const gs = list.map(([name, rows]) => ({ name, g: rows.trim().split(/\s+/) })), zero = gs.some(({ g }) => g.some(r => !r.includes('#')) || range(g[0].length).some(c => g.every(r => r[c] !== '#')));
    return { t, set: 'すうじの ぬりえ', aim: '論理：たてと よこの すうじから ぬる ところを きめる', lead: 'すうじは、その だんや れつで つづけて ぬる ますの かずだよ。\nすうじが 2つ ある ところは、あいだを あけて ぬるよ。' + (zero ? '\n「0」の ところは、ぬらないよ。' : ''),
    q: [...gs.map(({ name, g }, i) => ({ k: 'nuri', p: i ? 'こんどは、なにが でて くるかな。' : 'すうじの とおりに ぬると、なにが でて くるかな。', g, name })), ...more],
    tip: ['いちばん大きい数字の列から考えます。ますの数と同じ数字なら、全部ぬれます。', 'ぬらないと分かったますに、小さく「・」をつけておくと考えやすくなります。'] }; };

  /* ---- おなじ かたち・てんつなぎ・めいろ・カレンダー ---- */
  const copy = (t, n, list) => ({ t, set: 'おなじ かたち', aim: '図形：点の ばしょを 読みとって うつす', lead: 'てんの ばしょを よく みて、おなじ かたちを かこう。', q: list.map(([name, paths], i) => ({ k: 'copy', p: `${i ? 'こんどは、' : ''}${name}の かたちを かきましょう。`, n, paths })), tip: ['角になる点が、左からいくつめ、上からいくつめかを数えます。', '一度に全部かかずに、点から点まで1本ずつかきます。'] });
  const half = (t, n, list) => ({ t, set: 'おなじ かたち', aim: '図形：おった 紙を ひらいた かたちを 思いうかべる', lead: 'まんなかの てんせんで おった かみを、ひらきます。\nはんたいがわにも、おなじ かたちが でて くるよ。', q: list.map(([name, give], i) => ({ k: 'copy', p: i ? 'こんどは、なにが できるかな。' : 'てんせんの みぎがわを かいて、かたちを かんせい させましょう。', n, half: true, give, paths: give.map(l => l.map(([x, y]) => [n - 1 - x, y])), name })), tip: ['おり目からいくつはなれた点か、左がわを数えてから右がわにかきます。', 'かき終わったら、紙をおり目で折って、重なるか透かして確かめられます。'] });
  const dots = (t, name, step, pts) => ({ t, set: 'てんつなぎ', aim: `算数：${step}とびの かずの ならび`, lead: `${step}から はじめて、${step}とびで てんを つなごう。`, q: [{ k: 'dots', p: `${step}、${step * 2}、${step * 3}…と、${pts.length * step}まで つなごう。さいごは ${step}に もどろう。`, pts, name, step }, { k: 'ans', p: `${pts.length * step}の つぎは、いくつに なりますか。`, a: String((pts.length + 1) * step) }], tip: ['つぎの数を声に出してから、点をさがします。', `${step}とびの数は、時計やお金を数えるときにも使います。`] });
  const road = (t, list) => ({ t, set: 'みちの めいろ', aim: '観察：先を 見とおして 道を えらぶ', lead: 'かべに ぶつからない ように、ゴールまで すすもう。', q: list.map(([p, w, h, sd, from, to]) => ({ k: 'road', p, w, h, seed: sd, from, to })), tip: ['えんぴつで書く前に、指で道をたどって見通しを立てます。', '行き止まりに入ったら、分かれ道までもどります。'] });
  const DAY = { 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 14: 'じゅうよっか', 20: 'はつか', 24: 'にじゅうよっか' };
  const dayAns = (p, d) => ({ k: 'ans', p, a: String(d), u: '[日|にち]', ...(DAY[d] ? { yomi: DAY[d] } : {}) });
  const WD = ['[日|にち]', '[月|げつ]', '[火|か]', '[水|すい]', '[木|もく]', '[金|きん]', '[土|ど]'];
  const cal = (t, y, m, day, kth, from) => { const first = new Date(y, m - 1, 1).getDay(), last = new Date(y, m, 0).getDate(), wd = d => (first + d - 1) % 7, [w, k] = kth, hits = range(last).map(i => i + 1).filter(d => wd(d) === w), opts = [0, 2, 3, 5].map(i => (wd(day) + i) % 7).sort();
    return { t, set: 'カレンダーの なぞ', aim: '生活・算数：カレンダーの よみかた', lead: 'ある [月|つき]の カレンダーです。よく みて こたえよう。', q: [{ k: 'cal', y, m, title: 'ある [月|つき]' }, { k: 'pick', p: `${day}[日|にち]は、なんようびですか。`, opts: opts.map(i => WD[i] + 'ようび'), a: opts.indexOf(wd(day)) },
      { k: 'ans', p: `${WD[w]}ようびは、ぜんぶで なんかい ありますか。`, a: String(hits.length), u: 'かい' }, dayAns(`${k}かいめの ${WD[w]}ようびは、なん[日|にち]ですか。`, hits[k - 1]), dayAns(`${from}[日|にち]の 1しゅうかん あとは、なん[日|にち]ですか。`, from + 7)],
      tip: ['1しゅうかんあとは、カレンダーのすぐ下の数です。たてに見ると7ずつふえています。', 'たてと横の見方を、指でたどって確かめます。'] }; };

  return { riddle, search, rank, diff, amida, walk, cubes, chain, sort, signs, order, machine, pyramid, same, spell, nuri, copy, half, dots, road, cal };
};
