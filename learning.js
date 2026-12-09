const groups=['ふえる・へる','ぜんぶと一部','くらべる'];
const narratedQuestions=new Set([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49]);
const levels = ["ふえた？ へった？","ぜんぶ・のこり・ちがい","はじめはいくつ？ かわったのはいくつ？","使う 数を えらぼう","２つの 出来事を たどろう"];

function sessions(level) {
  const ids = questions.map((q, id) => ({q, id})).filter(({q}) => q.level === level)
    .sort((a, b) => a.q.order - b.q.order).map(({id}) => id);
  return Array.from({length: Math.ceil(ids.length / 5)}, (_, i) => ids.slice(i * 5, i * 5 + 5));
}

function nextQuestions(saved, lastSet) {
  const sets = levels.flatMap((_, i) => sessions(i + 1));
  const first = Math.max(0, sets.findIndex(ids => String(ids[0]) === lastSet));
  for (let offset = 0; offset < sets.length; offset++) {
    const pending = sets[(first + offset) % sets.length].filter(id => !saved[id]);
    if (pending.length) return pending;
  }
  return [];
}

function expectedFormula(q) {
  return q.expr || [q.n, ['plus','total'].includes(q.type) ? '＋' : '−', q.b];
}

function validFormula(q, input) {
  const expected = expectedFormula(q);
  if (expected.length !== input.length) return false;
  if (expected.every((value, i) => value === input[i])) return true;
  // Removing two separate groups gives the same remainder in either order.
  if (expected.length === 5 && expected[1] === '−' && expected[3] === '−' &&
      input[0] === expected[0] && input[1] === '−' && input[3] === '−') {
    return input[2] === expected[4] && input[4] === expected[2];
  }
  const additions = expr => expr.every((value, i) => i % 2 === 0 || value === '＋');
  const numbers = expr => expr.filter((_, i) => i % 2 === 0).sort((a,b) => a-b);
  const actual = numbers(input);
  return additions(expected) && additions(input) &&
    numbers(expected).every((value, i) => value === actual[i]);
}
