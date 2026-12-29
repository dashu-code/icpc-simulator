'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const { snapshot } = require('./score.js');

function cell(overrides) {
  return Object.assign({ wrong: 0, ac: null, first: false, pending: 0, attempts: 0 }, overrides);
}

function assertShape(result) {
  assert.deepStrictEqual(Object.keys(result).sort(), ['log', 'order', 'problems', 'teams']);
  for (const team of result.teams) {
    assert.deepStrictEqual(Object.keys(team).sort(), ['cells', 'id', 'last', 'penalty', 'rank', 'solved']);
    for (const item of team.cells) {
      assert.deepStrictEqual(Object.keys(item).sort(), ['ac', 'attempts', 'first', 'pending', 'wrong']);
    }
  }
  for (const problem of result.problems) {
    assert.deepStrictEqual(Object.keys(problem).sort(), ['attempts', 'first', 'solved']);
  }
  for (const entry of result.log) {
    assert.deepStrictEqual(Object.keys(entry).sort(), ['first', 'p', 't', 'team', 'v']);
  }
}

test('计分：罚时、CE/错误、首过、完成后忽略后续提交', () => {
  const events = [
    { t: 0, team: 0, p: 0, v: 'WA' },
    { t: 5, team: 0, p: 0, v: 'CE' },
    { t: 30, team: 1, p: 1, v: 'AC' },
    { t: 59, team: 0, p: 0, v: 'TLE' },
    { t: 60, team: 0, p: 0, v: 'AC' },
    { t: 61, team: 0, p: 0, v: 'AC' },
    { t: 130, team: 1, p: 0, v: 'RE' },
    { t: 130, team: 1, p: 0, v: 'AC' },
    { t: 200, team: 2, p: 0, v: 'WA' },
    { t: 201, team: 2, p: 0, v: 'CE' },
    { t: 300, team: 2, p: 1, v: 'WA' },
  ];

  const result = snapshot(events, 300, 3, 3);

  assertShape(result);
  assert.deepStrictEqual(result, {
    teams: [
      {
        id: 0,
        solved: 1,
        penalty: 41,
        last: 1,
        rank: 2,
        cells: [cell({ wrong: 2, ac: 60, first: true, attempts: 4 }), cell(), cell()],
      },
      {
        id: 1,
        solved: 2,
        penalty: 22,
        last: 2,
        rank: 1,
        cells: [cell({ wrong: 1, ac: 130, attempts: 2 }), cell({ ac: 30, first: true, attempts: 1 }), cell()],
      },
      {
        id: 2,
        solved: 0,
        penalty: 0,
        last: 0,
        rank: 3,
        cells: [cell({ wrong: 1, attempts: 2 }), cell({ wrong: 1, attempts: 1 }), cell()],
      },
    ],
    order: [1, 0, 2],
    problems: [
      { solved: 2, attempts: 8, first: 0 },
      { solved: 1, attempts: 2, first: 1 },
      { solved: 0, attempts: 0, first: null },
    ],
    log: [
      { t: 0, team: 0, p: 0, v: 'WA', first: false },
      { t: 5, team: 0, p: 0, v: 'CE', first: false },
      { t: 30, team: 1, p: 1, v: 'AC', first: true },
      { t: 59, team: 0, p: 0, v: 'TLE', first: false },
      { t: 60, team: 0, p: 0, v: 'AC', first: true },
      { t: 130, team: 1, p: 0, v: 'RE', first: false },
      { t: 130, team: 1, p: 0, v: 'AC', first: false },
      { t: 200, team: 2, p: 0, v: 'WA', first: false },
      { t: 201, team: 2, p: 0, v: 'CE', first: false },
      { t: 300, team: 2, p: 1, v: 'WA', first: false },
    ],
  });
});

test('封榜：达到 freezeAt 的提交只计 pending，日志隐藏结果且不泄露', () => {
  const events = [
    { t: 90, team: 0, p: 0, v: 'WA' },
    { t: 99, team: 0, p: 0, v: 'AC' },
    { t: 100, team: 1, p: 0, v: 'AC' },
    { t: 105, team: 0, p: 0, v: 'WA' },
    { t: 110, team: 1, p: 0, v: 'WA' },
    { t: 120, team: 0, p: 1, v: 'CE' },
    { t: 130, team: 1, p: 1, v: 'AC' },
    { t: 131, team: 0, p: 1, v: 'AC' },
  ];

  const result = snapshot(events, 130, 2, 2, 100);

  assertShape(result);
  assert.deepStrictEqual(result, {
    teams: [
      {
        id: 0,
        solved: 1,
        penalty: 21,
        last: 1,
        rank: 1,
        cells: [cell({ wrong: 1, ac: 99, first: true, attempts: 2 }), cell({ pending: 1, attempts: 1 })],
      },
      {
        id: 1,
        solved: 0,
        penalty: 0,
        last: 0,
        rank: 2,
        cells: [cell({ pending: 2, attempts: 2 }), cell({ pending: 1, attempts: 1 })],
      },
    ],
    order: [0, 1],
    problems: [
      { solved: 1, attempts: 4, first: 0 },
      { solved: 0, attempts: 2, first: null },
    ],
    log: [
      { t: 90, team: 0, p: 0, v: 'WA', first: false },
      { t: 99, team: 0, p: 0, v: 'AC', first: true },
      { t: 100, team: 1, p: 0, v: '?', first: false },
      { t: 110, team: 1, p: 0, v: '?', first: false },
      { t: 120, team: 0, p: 1, v: '?', first: false },
      { t: 130, team: 1, p: 1, v: '?', first: false },
    ],
  });

  assert.equal(
    result.log.some((entry) => entry.v === '?'),
    true,
  );
  assert.equal(
    result.log.every((entry) => entry.v !== '?' || entry.first === false),
    true,
  );
});

test('解榜：freezeAt 为 Infinity 或省略时恢复完整计分与首过', () => {
  const events = [
    { t: 90, team: 0, p: 0, v: 'WA' },
    { t: 99, team: 0, p: 0, v: 'AC' },
    { t: 100, team: 1, p: 0, v: 'AC' },
    { t: 105, team: 0, p: 0, v: 'WA' },
    { t: 110, team: 1, p: 0, v: 'WA' },
    { t: 120, team: 0, p: 1, v: 'CE' },
    { t: 130, team: 1, p: 1, v: 'AC' },
    { t: 131, team: 0, p: 1, v: 'AC' },
  ];

  const expected = {
    teams: [
      {
        id: 0,
        solved: 1,
        penalty: 21,
        last: 1,
        rank: 2,
        cells: [cell({ wrong: 1, ac: 99, first: true, attempts: 2 }), cell({ attempts: 1 })],
      },
      {
        id: 1,
        solved: 2,
        penalty: 3,
        last: 2,
        rank: 1,
        cells: [cell({ ac: 100, attempts: 1 }), cell({ ac: 130, first: true, attempts: 1 })],
      },
    ],
    order: [1, 0],
    problems: [
      { solved: 2, attempts: 3, first: 0 },
      { solved: 1, attempts: 2, first: 1 },
    ],
    log: [
      { t: 90, team: 0, p: 0, v: 'WA', first: false },
      { t: 99, team: 0, p: 0, v: 'AC', first: true },
      { t: 100, team: 1, p: 0, v: 'AC', first: false },
      { t: 120, team: 0, p: 1, v: 'CE', first: false },
      { t: 130, team: 1, p: 1, v: 'AC', first: true },
    ],
  };

  const result = snapshot(events, 130, 2, 2);
  assertShape(result);
  assert.deepStrictEqual(result, expected);
  assert.deepStrictEqual(snapshot(events, 130, 2, 2, Infinity), expected);
});

test('回放：按 now 投影、时间边界包含、同刻顺序稳定且不修改输入', () => {
  const events = [
    { t: 0, team: 0, p: 0, v: 'WA' },
    { t: 10, team: 0, p: 0, v: 'AC' },
    { t: 10, team: 1, p: 0, v: 'AC' },
    { t: 20, team: 1, p: 1, v: 'CE' },
    { t: 30, team: 0, p: 1, v: 'WA' },
    { t: 40, team: 0, p: 1, v: 'AC' },
  ];
  const before = JSON.stringify(events);

  events.forEach((event) => Object.freeze(event));
  Object.freeze(events);

  const at9 = snapshot(events, 9, 2, 2);
  assert.deepStrictEqual(at9.order, [0, 1]);
  assert.deepStrictEqual(
    at9.teams.map((team) => team.rank),
    [1, 1],
  );
  assert.deepStrictEqual(at9.teams[0].cells[0], cell({ wrong: 1, attempts: 1 }));
  assert.equal(at9.teams[1].solved, 0);
  assert.deepStrictEqual(at9.log, [{ t: 0, team: 0, p: 0, v: 'WA', first: false }]);

  const at10 = snapshot(events, 10, 2, 2);
  assert.deepStrictEqual(at10.order, [1, 0]);
  assert.deepStrictEqual(
    at10.teams.map((team) => team.rank),
    [2, 1],
  );
  assert.equal(at10.teams[0].penalty, 20);
  assert.equal(at10.teams[1].penalty, 0);
  assert.equal(at10.problems[0].first, 0);
  assert.deepStrictEqual(at10.log, [
    { t: 0, team: 0, p: 0, v: 'WA', first: false },
    { t: 10, team: 0, p: 0, v: 'AC', first: true },
    { t: 10, team: 1, p: 0, v: 'AC', first: false },
  ]);

  const at19 = snapshot(events, 19, 2, 2);
  assert.deepStrictEqual(at19, at10);

  const at20 = snapshot(events, 20, 2, 2);
  assert.equal(at20.log.length, 4);
  assert.deepStrictEqual(at20.teams[1].cells[1], cell({ attempts: 1 }));
  assert.equal(at20.teams[1].solved, 1);

  const at40 = snapshot(events, 40, 2, 2);
  assert.deepStrictEqual(at40.order, [0, 1]);
  assert.deepStrictEqual(
    at40.teams.map((team) => team.rank),
    [1, 2],
  );
  assert.equal(at40.teams[0].solved, 2);
  assert.equal(at40.teams[0].penalty, 40);
  assert.equal(at40.teams[0].last, 0);
  assert.deepStrictEqual(
    at40.teams[0].cells[1],
    cell({
      wrong: 1,
      ac: 40,
      first: true,
      attempts: 2,
    }),
  );
  assert.deepStrictEqual(at40.problems, [
    { solved: 2, attempts: 3, first: 0 },
    { solved: 1, attempts: 3, first: 0 },
  ]);
  assert.equal(at40.log.length, 6);

  assert.deepStrictEqual(snapshot(events, 10, 2, 2), at10);
  assert.deepStrictEqual(snapshot(events, 40, 2, 2), at40);
  assert.equal(JSON.stringify(events), before);
});

test('并列：按过题/罚时/last/id 排序，前三项相同并列并跳名次', () => {
  const events = [
    { t: 10, team: 0, p: 0, v: 'WA' },
    { t: 10, team: 1, p: 0, v: 'WA' },
    { t: 20, team: 2, p: 0, v: 'WA' },
    { t: 30, team: 4, p: 0, v: 'AC' },
    { t: 40, team: 0, p: 0, v: 'AC' },
    { t: 40, team: 1, p: 0, v: 'AC' },
    { t: 60, team: 2, p: 0, v: 'AC' },
    { t: 1260, team: 3, p: 0, v: 'AC' },
  ];

  const result = snapshot(events, 1260, 7, 1);

  assert.deepStrictEqual(result.order, [4, 0, 1, 2, 3, 5, 6]);
  assert.deepStrictEqual(
    result.teams.map((team) => team.rank),
    [2, 2, 4, 5, 1, 6, 6],
  );
  assert.deepStrictEqual(
    result.teams.map((team) => [team.solved, team.penalty, team.last]),
    [
      [1, 20, 0],
      [1, 20, 0],
      [1, 21, 1],
      [1, 21, 21],
      [1, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ],
  );
  assert.deepStrictEqual(result.problems, [{ solved: 5, attempts: 8, first: 4 }]);
});

test('边界：空数据、零队伍/零题、t=0 与 now/freezeAt 阈值', () => {
  assert.deepStrictEqual(snapshot([], 0, 0, 0), {
    teams: [],
    order: [],
    problems: [],
    log: [],
  });

  assert.deepStrictEqual(snapshot([], 0, 2, 0), {
    teams: [
      { id: 0, solved: 0, penalty: 0, last: 0, rank: 1, cells: [] },
      { id: 1, solved: 0, penalty: 0, last: 0, rank: 1, cells: [] },
    ],
    order: [0, 1],
    problems: [],
    log: [],
  });

  assert.deepStrictEqual(snapshot([], 0, 0, 2), {
    teams: [],
    order: [],
    problems: [
      { solved: 0, attempts: 0, first: null },
      { solved: 0, attempts: 0, first: null },
    ],
    log: [],
  });

  const atZero = [
    { t: 0, team: 0, p: 0, v: 'WA' },
    { t: 0, team: 0, p: 0, v: 'AC' },
    { t: 1, team: 0, p: 1, v: 'AC' },
  ];

  assert.deepStrictEqual(snapshot(atZero, 0, 1, 2), {
    teams: [
      {
        id: 0,
        solved: 1,
        penalty: 20,
        last: 0,
        rank: 1,
        cells: [cell({ wrong: 1, ac: 0, first: true, attempts: 2 }), cell()],
      },
    ],
    order: [0],
    problems: [
      { solved: 1, attempts: 2, first: 0 },
      { solved: 0, attempts: 0, first: null },
    ],
    log: [
      { t: 0, team: 0, p: 0, v: 'WA', first: false },
      { t: 0, team: 0, p: 0, v: 'AC', first: true },
    ],
  });

  assert.deepStrictEqual(snapshot(atZero, 0, 1, 2, 0), {
    teams: [
      {
        id: 0,
        solved: 0,
        penalty: 0,
        last: 0,
        rank: 1,
        cells: [cell({ pending: 2, attempts: 2 }), cell()],
      },
    ],
    order: [0],
    problems: [
      { solved: 0, attempts: 2, first: null },
      { solved: 0, attempts: 0, first: null },
    ],
    log: [
      { t: 0, team: 0, p: 0, v: '?', first: false },
      { t: 0, team: 0, p: 0, v: '?', first: false },
    ],
  });
});

test('导出：Node require 可用，浏览器环境挂载 globalThis.ContestScore', () => {
  assert.equal(typeof snapshot, 'function');
  assert.equal(globalThis.ContestScore.snapshot, snapshot);

  const source = fs.readFileSync(require.resolve('./score.js'), 'utf8');
  const sandbox = {};
  vm.runInNewContext(source, sandbox, { filename: 'score.js' });

  assert.equal(typeof sandbox.ContestScore, 'object');
  assert.deepStrictEqual(Object.keys(sandbox.ContestScore), ['snapshot']);
  assert.equal(typeof sandbox.ContestScore.snapshot, 'function');

  const result = sandbox.ContestScore.snapshot([{ t: 0, team: 0, p: 0, v: 'AC' }], 0, 1, 1);
  assert.equal(result.teams[0].solved, 1);
  assert.equal(result.problems[0].first, 0);
});
