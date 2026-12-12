/* Exercises the quiz draw / missed-first block from index.html with stubbed app state. node scripts/test-quiz-draw.js */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('/* ---- quiz: each attempt draws a balanced set');
const end = html.indexOf('/* ---- topic page: gated complete button');
assert(start > 0 && end > start, 'quiz block not found');

const bank = [
  ['E', 'e1', ['a', 'b', 'c', 'd'], 'x. Revisit: What it is'], ['E', 'e2', ['a', 'b', 'c', 'd'], 'x. Revisit: Key terms'],
  ['M', 'm1', ['a', 'b', 'c', 'd'], 'x. Revisit: How it works'], ['M', 'm2', ['a', 'b', 'c', 'd'], 'x'], ['M', 'm3', ['a', 'b', 'c', 'd'], 'x'],
  ['H', 'h1', ['a', 'b', 'c', 'd'], 'x. Revisit: How to defend it'], ['H', 'h2', ['a', 'b', 'c', 'd'], 'x'], ['H', 'h3', ['a', 'b', 'c', 'd'], 'x'],
];
const env = {
  PRG: { quiz: {} }, UI: {}, V13_PASS: 0.6, saved: 0,
  shuffle: a => a.slice().reverse(),
  tk: (n, t) => n + '.' + t,
  esc: s => s,
  redrawQuiz() {},
};
let quizBank = bank;
const A = {
  quizPick(el) { const Q = env.UI.quiz; Q.picked = +el.dataset.j; if (Q.items[Q.i].order[Q.picked] === 0) Q.score++; },
  quizNext() { const Q = env.UI.quiz; Q.i++; Q.picked = null; if (Q.i >= Q.items.length) { const r = env.PRG.quiz[Q.k] || { best: 0, n: 0 }; r.total = Q.items.length; r.best = Math.max(r.best, Q.score); env.PRG.quiz[Q.k] = r; } },
};
let quizHtml = (n, t) => {
  const Q = env.UI.quiz;
  if (!Q) return '<h3>' + quizBank.length + ' questions · knowledge check</h3><p>Score at least 60% (5 of ' + quizBank.length + ')</p>';
  if (Q.i < Q.items.length) return 'Question ' + (Q.i + 1) + ' of ' + quizBank.length + ' · Easy';
  return '<div>result</div><p class="small muted" style="margin:8px 0 16px">msg</p>';
};
const run = new Function('PRG', 'UI', 'V13_PASS', 'shuffle', 'tk', 'esc', 'redrawQuiz', 'quizQuestions', 'A', 'getHtml', 'setHtml',
  'let quizHtml = getHtml();' + html.slice(start, end) + '; setHtml(quizHtml); return {quizDraw, quizDrawSize};');
const api = run(env.PRG, env.UI, env.V13_PASS, env.shuffle, env.tk, env.esc, env.redrawQuiz, () => quizBank, A, () => quizHtml, h => { quizHtml = h; });

// 1. balanced draw of 6, easy -> hard
let d = api.quizDraw(12, 2).map(q => q[1]);
assert.strictEqual(d.length, 6);
assert.deepStrictEqual(d.map(x => x[0]), ['e', 'e', 'm', 'm', 'h', 'h']);
assert(quizHtml(12, 2).includes('6 questions · new mix each attempt') && quizHtml(12, 2).includes('(4 of 6)'), 'start screen should show the draw size');

// 2. play: miss the first two questions, answer the rest correctly
A.quizStart({ dataset: { n: '12', t: '2' } });
const Q = env.UI.quiz;
assert(quizHtml(12, 2).startsWith('Question 1 of 6 · '), 'header counts drawn questions');
for (let i = 0; i < Q.items.length; i++) {
  const it = Q.items[i];
  const correctPos = it.order.indexOf(0);
  A.quizPick({ dataset: { j: String(i < 2 ? (correctPos + 1) % 4 : correctPos) } });
  A.quizNext();
}
const missed = Q.items.slice(0, 2).map(it => it.q);
assert.deepStrictEqual(env.PRG.quiz['12.2'].miss, missed);
const res = quizHtml(12, 2);
assert(res.includes('2 missed') && res.includes('Revisit: '), 'result lists missed count and sections');

// 3. next draw puts missed questions first
d = api.quizDraw(12, 2).map(q => q[1]);
assert.deepStrictEqual(d.slice(0, 2).sort(), missed.slice().sort());
assert.strictEqual(new Set(d).size, 6);

// 4. answering a missed question correctly clears it
A.quizStart({ dataset: { n: '12', t: '2' } });
const Q2 = env.UI.quiz;
for (let i = 0; i < Q2.items.length; i++) { A.quizPick({ dataset: { j: String(Q2.items[i].order.indexOf(0)) } }); A.quizNext(); }
assert.deepStrictEqual(env.PRG.quiz['12.2'].miss, []);

// 5. small banks are used whole
quizBank = bank.slice(0, 3);
env.UI.quiz = null;
assert.strictEqual(api.quizDraw(1, 0).length, 3);
assert(quizHtml(1, 0).includes('3 questions · knowledge check'), 'small bank keeps original wording');

console.log('quiz draw tests passed');
