// Check the same question bank and grading logic used by the static page.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({});
vm.runInContext(fs.readFileSync('questions.js', 'utf8') + fs.readFileSync('learning.js', 'utf8'), context);
const {questions, levels, sessions, expectedFormula, validFormula, recorded} = vm.runInContext(
  '({questions,levels,sessions,expectedFormula,validFormula,recorded:[...narratedQuestions]})', context
);
const ids = levels.flatMap((_, i) => sessions(i+1).flat());
assert.equal(new Set(ids).size, questions.length);
assert.equal(ids.length, questions.length);
for (const [id, q] of questions.entries()) {
  const expr = expectedFormula(q);
  assert.ok([3,5].includes(expr.length));
  assert.ok(Number.isInteger(q.target) && q.target >= 0 && q.target < q.ask.length);
  assert.equal(new Set(q.ask).size, q.ask.length);
  assert.ok(validFormula(q, expr));
  assert.equal(validFormula(q, [...expr, '＋', 0]), false);
  assert.equal(validFormula(q, expr.map((value,i) => i === 1 ? (value === '＋' ? '−' : '＋') : value)), false);
  let value = expr[0];
  for (let i=1; i<expr.length; i+=2) {
    assert.ok(['＋','−'].includes(expr[i]) && Number.isInteger(expr[i+1]));
    value += expr[i] === '＋' ? expr[i+1] : -expr[i+1];
  }
  assert.equal(value, q.a, 'Question ID ' + id);
  assert.ok(Number.isInteger(q.a) && q.a >= 0 && q.a <= (q.level >= 3 ? 20 : 10));
  if (expr.every((v,i) => i % 2 === 0 || v === '＋')) assert.ok(validFormula(q, [...expr].reverse()));
}
for (const id of recorded) assert.ok(fs.existsSync('audio/' + String(id+1).padStart(2,'0') + '.wav'));
for (const [i, name] of levels.entries()) {
  const sets = sessions(i+1);
  assert.deepEqual(Array.from(sets, ids => ids.length), [5,5], name);
}
for (const q of questions.filter(q => q.level === 4)) {
  assert.ok(q.extra.some(value => !expectedFormula(q).includes(value)));
}
for (const q of questions.filter(q => q.level === 5)) assert.equal(expectedFormula(q).length, 5);
// 録音は scripts/narration.cjs の文（いまの問題文）から作りなおしたので、全問に音声がある。
assert.equal([...recorded].length, questions.length);
const last = sessions(4)[0][0];
const nextQuestions = vm.runInContext('nextQuestions',context);
assert.deepEqual(nextQuestions({[last]: {helped:false}}, String(last)), sessions(4)[0].slice(1));
assert.deepEqual(nextQuestions({}, null), sessions(1)[0]);
assert.equal(nextQuestions(Object.fromEntries(ids.map(id => [id, {helped:false}])), null).length, 0);
console.log(questions.length + '問の式・正答・選択肢・出題範囲、録音、続きの出題を確認しました。');
