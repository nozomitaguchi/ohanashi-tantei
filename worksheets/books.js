// アプリの文章題（questions.js）を、そのままプリントの形にする。問題文を直せばプリントにも反映される。
// questions.js・learning.js・worksheets/render.js のあとに読みこむ。
(function () {
  // 「本」と「ひき」は、答えの 数と つづけた ときの 形に する（3本＝さんぼん、6本＝ろっぽん、3びき）。
  const shape = (h, b, p) => n => n % 10 === 3 ? b : [0, 1, 6, 8].includes(n % 10) ? p : h;
  const UNIT = { '本': shape('[本|ほん]', '[本|ぼん]', '[本|ぽん]'), 'びき': shape('ひき', 'びき', 'ぴき') };
  const unitOf = q => { const m = q.t.split('\n').pop().match(/何(こ|人|本|わ|まい|さつ|びき|きれ|つう|ページ)/); if (!m) return ''; const by = UNIT[m[1]]; return by ? by(OTPrint.evalExpr(expr(q))) : m[1]; };
  const expr = q => expectedFormula(q).map(v => v === '＋' ? '+' : v === '−' ? '-' : v).join('');
  // レベルごとの「ほうこく」のお題（子どもが読む。下の らんには 自動のふりがなが つかないので 記法で書く）と、おうちの方の「きょうの ひとこと」
  const REPORTS = ['おはなしの じゅんに、ふえたか へったかを おうちの [人|ひと]に はなそう。', 'どの ことばで たしざんか ひきざんかを きめたか、おうちの [人|ひと]に はなそう。', 'わからない かずを どうやって [見|み]つけたかを、おうちの [人|ひと]に はなそう。', 'つかわなかった かずと その わけを、おうちの [人|ひと]に はなそう。', '2つの できごとを じゅんばんに、おうちの [人|ひと]に はなそう。'];
  const ASKS = ['この お話で、数が ふえたのは どこ？ へったのは どこ？', 'この 数字は、何の 数？', 'お話の 中で、分からない 数は どれだった？', '使わなかった 数は どれ？ どうして 使わないの？', '1つめの できごとの あと、数は いくつに なって いた？'];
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
          { k: 'write', p: 'はなして みよう：' + q.talk, a: '自由（話せれば十分です）' }
        ],
        tip: [q.tip], report: REPORTS[i], ask: ASKS[i]
      };
    })
  }));
  OT_ISSUES.push({
    id: 'bunshodai-50', label: '文章題50', title: 'おはなしを よんで\n式を つくろう', autoRuby: true,
    count: '文章題 50まい（レベル1〜5、各10まい）', sections
  });
})();
