const groups=['ふえる・へる','ぜんぶと一部','くらべる'];
const narratedQuestions=new Set([0,2,3,4,6,7,8,9,10]);
const levels=["まずは １回の計算","全体と 一部","大事な 数を選ぶ","２回の 出来事","ふえたり へったり"];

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
  const additions = expr => expr.every((value, i) => i % 2 === 0 || value === '＋');
  const numbers = expr => expr.filter((_, i) => i % 2 === 0).sort((a,b) => a-b);
  const actual = numbers(input);
  return additions(expected) && additions(input) &&
    numbers(expected).every((value, i) => value === actual[i]);
}
