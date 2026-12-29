const assert = require('node:assert/strict'),
  path = require('path'),
  fs = require('fs'),
  { execFileSync } = require('child_process');
process.chdir(__dirname);
require('../cjudge/mini.js');
const j = require('../judge.js'),
  board = require('./data.js'),
  score = require('../../score/score.js');
assert.equal(j.num, 231);
assert.equal(j.evaluate(j.flawed).v, 'WA');
assert.deepEqual(j.evaluate(j.flawed, true).out.slice(0, 1), [3]);
assert.deepEqual(j.evaluate(j.solution, true).out, [2, 4]);
assert.equal(j.evaluate(j.solution).v, 'AC');
assert.equal(j.evaluate('ans = l/(r-r);').v, 'RE');
assert.equal(j.evaluate('while(1){}').v, 'CE');
assert.equal(j.evaluate('best=max(best,r);if(l>cur){ans+=1;cur=best;}').v, 'AC');
// Compute the true optimum independently, choosing each permissible integer, no greedy state.
function exhaustive(a, k = 0, m = -Infinity) {
  if (k === a.length) return 0;
  let [l, r] = a[k],
    v = Infinity;
  for (let x = l; x <= r; x++) v = Math.min(v, +(x > m) + exhaustive(a, k + 1, Math.max(x, m)));
  return v;
}
const options = [];
for (let l = -1; l <= 1; l++) for (let r = l; r <= 1; r++) options.push([l, r]);
let checked = 0;
const pool = [];
function check(a) {
  if (a.length) {
    let v = exhaustive(a);
    assert.equal(j.minimum(a), v, JSON.stringify(a));
    checked++;
    if (checked < 9000) pool.push({ a, v });
  }
  if (a.length < 6) for (const interval of options) check([...a, interval]);
}
check([]);
const input = (tests) =>
  tests.length +
  '\n' +
  tests.map((a) => a.length + '\n' + a.map((v) => v.join(' ')).join('\n')).join('\n') +
  '\n';
fs.writeFileSync('standalone.c', j.cfile(j.solution));
execFileSync('gcc', ['-O2', '-Wall', '-std=c11', 'standalone.c', '-o', 'test-m.exe']);
const native = (tests) =>
  execFileSync(path.resolve('test-m.exe'), [], { input: input(tests), encoding: 'utf8' })
    .trim()
    .split(/\s+/g)
    .map(Number);
assert.deepEqual(native(j.samples), [2, 4]);
assert.deepEqual(
  native(pool.map((x) => x.a)),
  pool.map((x) => x.v),
);
const events = board.runs.map(([ms, team, p, v]) => ({ t: ms / 1000, team, p, v }));
const run = (now, lock = Infinity) => score.snapshot(events, now, 329, 13, lock);
assert.deepEqual([board.teams.length, board.runs.length, board.problems.length], [329, 4004, 13]);
assert.equal(board.teams.filter((x) => x[2] === 1).length, 9);
assert.equal(board.problems[12].color, '#D8BFD8');
assert.deepEqual(board.runs[0], [308885, 7, 12, 'WA']);
assert.deepEqual(
  board.runs.find((v) => v[3] === 'AC'),
  [390649, 10, 12, 'AC'],
);
assert.equal(run(728).problems[12].solved, 14);
assert.equal(run(18000).problems[12].solved, 292);
assert.equal(
  run(18000).log.some((v) => v.v === '?'),
  false,
);
assert(run(16000, 14400).log.filter((v) => v.v === '?').length > 0);
assert.equal(
  run(18000).problems.reduce((t, c) => t + c.solved, 0),
  new Set(board.runs.filter((r) => r[3] === 'AC').map((r) => r[1] + '-' + r[2])).size,
);
console.log(
  'OK: ' +
    checked +
    ' tiny exhaustive tests, ' +
    pool.length +
    ' gcc C11 cross-checks, both actual samples, custom judge, records and scoring data',
);
