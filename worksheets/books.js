// アプリの文章題（questions.js）を、そのままプリントの形にする。問題文を直せばプリントにも反映される。
// questions.js・learning.js・worksheets/render.js のあとに読みこむ。
(function () {
  const UNIT = { 'こ': 'こ', '人': '人', '本': '本', 'わ': 'わ', 'まい': 'まい', 'さつ': 'さつ', 'びき': 'ひき', 'きれ': 'きれ', 'つう': 'つう', 'ページ': 'ページ' };
  const unitOf = q => { const m = q.t.split('\n').pop().match(/何(こ|人|本|わ|まい|さつ|びき|きれ|つう|ページ)/); return m ? UNIT[m[1]] : ''; };
  const expr = q => expectedFormula(q).map(v => v === '＋' ? '+' : v === '−' ? '-' : v).join('');
  let no = 0;
  const sections = levels.map((name, i) => ({
    title: `レベル${i + 1}『${name}』`, tag: 'レベル' + (i + 1), kind: i === 4 ? 'ch' : i >= 2 ? 'om' : 'ki',
    note: ['話の順に、ふえたか へったかを たどる', 'ぜんぶ・のこり・ちがいを 見分ける', 'はじめの 数や、かわった 数を もとめる', '使わない 数が まざって いる', '2つの 出来事を つないで 考える'][i],
    sheets: sessions(i + 1).flat().map(id => {
      const q = questions[id], lines = q.t.split('\n');
      return {
        t: 'おはなし ' + (++no), aim: 'アプリの「レベル' + (i + 1) + '」と同じ問題です', qid: id,
        s: lines.slice(0, -1).join('\n') + '\n' + lines[lines.length - 1],
        q: [
          { k: 'pick', p: '何を 答えれば いいかな。○で かこみましょう。', opts: q.ask, a: q.target, stack: true },
          { k: 'draw', p: '絵や ○を かいて 考えましょう。', h: 30, a: q.ex.replace(/ /g, '') },
          { k: 'calc', p: '式と 答えを かきましょう。', e: expr(q), u: unitOf(q), n: q.why.replace(/ /g, '') },
          { k: 'write', p: 'はなして みよう：' + q.talk, a: '自由に話せれば十分です。書くのが大変なら、口で答えてもらってください。' }
        ],
        tip: [q.tip, '画面の「おはなし探偵」では、同じ問題を「何を求める？→式をつくる→答え」の3ステップで解けます。']
      };
    })
  }));
  OT_ISSUES.push({
    id: 'bunshodai-50', label: '文章題50', title: 'おはなしを よんで\n式を つくろう', autoRuby: true,
    count: '文章題 50まい（レベル1〜5、各10まい）', sections
  });
})();
