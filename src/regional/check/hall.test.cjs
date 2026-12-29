const test = require('node:test'),
  a = require('node:assert/strict');
const Hall = require('../hall-plan.js'),
  score = require('../../score/score.js');
const data = require('./data.js');
function rand(seed) {
  let x = seed >>> 0;
  return () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const field = (n) => Array.from({ length: n }, (_, i) => (i < 9 ? i : i + 1)),
  sample = (n, mode, size, seed = 0, fill = true) =>
    Hall.choose(field(n), { mode, size, seed, fill }, 443, rand);
const modes = Object.keys(Hall.modes),
  sizes = [12, 24, 48];
test('三种场地与八种选人模式：边界、人数、去重、所有桌位互换及物理坐标', () => {
  for (const n of [0, 1, 8, 11, 14, 29, 40, 47, 51, 64, 112, 328])
    for (const mode of modes)
      for (const size of sizes) {
        const g = sample(n, mode, size);
        a.equal(g.base.length, size);
        a.equal(g.empty, Math.max(0, size - 1 - n));
        a.equal(
          g.bins.reduce((s, x) => s + x, 0),
          Math.min(n, size - 1),
        );
        a.equal(g.cols * g.lines, size);
        a.equal(g.centers.length, g.cols);
        a.equal(g.rows.length, g.lines);
        a.ok(g.centers.at(-1) + 86 <= g.W && g.rows.at(-1) + 75 <= g.H);
        for (let pos = 0; pos < size; pos++) {
          const x = Hall.place(g, pos);
          a.equal(x.ids[pos], 9);
          a.equal(x.spots.size, 1 + Math.min(n, size - 1));
          a.equal(x.spots.has(-1), false);
          a.equal(x.ids.filter((k) => k < 0).length, g.empty);
          for (const [t, i] of x.spots) {
            a.equal(x.ids[i], t);
            a.ok(t === 9 || field(n).includes(t));
          }
        }
      }
});
test('同种子稳定，与玩家移动解耦；换种子改变选人；默认小教室为原来 11 队', () => {
  a.deepEqual(
    sample(328, 'featured', 12).base,
    Array.from({ length: 12 }, (_, i) => i),
  );
  for (const size of sizes)
    for (const mode of modes) {
      const g = sample(328, mode, size);
      a.deepEqual(g, sample(328, mode, size));
      if (mode !== 'featured')
        a.notDeepEqual(new Set(g.opponents), new Set(sample(328, mode, size, 1).opponents));
      const t = Hall.place(g, size - 1);
      a.deepEqual(new Set(t.ids), new Set(g.base));
      a.equal(g.base[9], 9);
    }
});
test('高手 / 中游 / 下游都严格按完赛档位取样；稀少赛站允许补位或留空', () => {
  for (let [mode, lo, hi] of [
    ['high', 0, 0.25],
    ['mid', 0.375, 0.625],
    ['low', 0.75, 1],
  ])
    for (const size of sizes) {
      for (let seed = 0; seed < 40; seed++) {
        let g = sample(328, mode, size, seed),
          order = field(328);
        a.ok(
          g.opponents.every((t) => {
            const q = (order.indexOf(t) + 0.5) / 328;
            return q >= lo && q < hi;
          }),
        );
      }
      const strict = sample(24, mode, size, 1, false),
        full = sample(24, mode, size);
      a.equal(strict.opponents.length, 6);
      a.equal(strict.empty, size - 7);
      a.equal(full.extra, Math.min(size - 1, 24) - 6);
      a.equal(full.empty, Math.max(0, size - 25));
      a.ok(strict.opponents.every((id) => full.opponents.includes(id)));
    }
});
test('分层均匀、近正态、双峰在多次换批后仍符合选择的分布', () => {
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  for (const size of sizes)
    for (let seed = 0; seed < 200; seed++) {
      let f = sample(328, 'uniform', size, seed);
      let ranks = f.opponents.map((t) => field(328).indexOf(t)).sort((a, b) => a - b);
      a.ok(
        ranks.every(
          (r, j) => Math.abs((r + 0.5) / 328 - (j + 0.5) / (size - 1)) <= 0.5 / (size - 1) + 1 / 328,
        ),
      );
      let bell = sample(328, 'normal', size, seed).bins;
      a.ok(sum(bell.slice(3, 7)) >= 0.64 * (size - 1));
      a.ok(sum(bell.slice(0, 2)) + sum(bell.slice(8)) <= Math.ceil(0.15 * (size - 1)));
      let dual = sample(328, 'bimodal', size, seed).bins;
      a.ok(sum(dual.slice(0, 3)) > 0.29 * (size - 1));
      a.ok(sum(dual.slice(7)) > 0.29 * (size - 1));
      a.ok(sum(dual.slice(4, 6)) <= Math.ceil(0.1 * (size - 1)));
    }
});
test('成都站 328 支历史队不被置换，不删减全场榜；切换教室不改成绩和原始提交', () => {
  const events = data.runs.map(([ms, team, p, v]) => ({ t: ms / 1000, team, p, v })),
    final = score.snapshot(events, 18000, 329, 13),
    order = final.order.filter((t) => t !== 9),
    copy = order.slice();
  const prev = score.snapshot(events, 6789, 329, 13);
  for (const size of sizes)
    for (const mode of modes) {
      const group = Hall.choose(order, { mode, size }, 1312, rand);
      a.equal(Hall.place(group, 0).spots.get(9), 0);
    }
  a.deepEqual(order, copy);
  a.deepEqual(score.snapshot(events, 6789, 329, 13), prev);
  a.equal(prev.teams.length, 329);
});
test('旧存档、无效参数不产生非法场地和桌号', () => {
  for (const x of [null, {}, { size: 96, mode: 'toString', seed: 1.2 }, { mode: '__proto__', size: -23 }]) {
    a.equal(Hall.clean(x).mode, 'featured');
    a.equal(Hall.clean(x).size, 12);
    a.equal(Hall.clean(x).seed, 0);
  }
  a.equal(Hall.place(sample(328, 'random', 12), 47).ids[9], 9);
});
