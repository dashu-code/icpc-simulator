'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// 被测模块在 Node 下也会自行加载这两个只读文件；这里先加载以便直接使用 MJudge。
require('../cjudge/mini.js');
require('../judge.js');
const MateCheck = require('./teammate-check.js');

const LEVELS = [1, 2, 3, 4, 5];
const TOTALS = [0, 2, 5, 12, 30, 80];

const originalSamples = JSON.stringify(MJudge.samples);
const originalSolution = MJudge.solution;
const originalFlawed = MJudge.flawed;

function assertChinese(value) {
  assert.equal(typeof value, 'string');
  assert.ok(value.length > 0, '字段不应为空');
  assert.match(value, /[\u4e00-\u9fff]/, '字段应包含中文');
}

function assertPureData(result) {
  assert.deepEqual(Object.keys(result).sort(), [
    'actual',
    'checked',
    'expected',
    'intervals',
    'label',
    'message',
    'status',
    'total',
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), result);
}

// 期望从 firstWrongLevel 开始失败，且后续级别在相同位置出现相同反例。
function assertFailsFrom(
  firstWrongLevel,
  source,
  expectedChecked,
  expectedExpected,
  expectedActual,
  labelPattern,
) {
  let first = null;
  for (const level of LEVELS) {
    const result = MateCheck.inspect(source, level);
    assertPureData(result);
    assert.equal(result.total, TOTALS[level]);

    if (level < firstWrongLevel) {
      assert.equal(result.status, 'ok', `level ${level} 应通过`);
      assert.equal(result.checked, TOTALS[level]);
      continue;
    }

    assert.equal(result.status, 'wrong', `level ${level} 应给出 wrong`);
    assert.equal(result.checked, expectedChecked, `level ${level} 的 checked`);
    assert.equal(result.expected, expectedExpected);
    assert.equal(result.actual, expectedActual);
    assertChinese(result.label);
    if (labelPattern) assert.match(result.label, labelPattern);
    assertChinese(result.message);
    assert.match(result.message, expectedActual > expectedExpected ? /偏大|多算/ : /偏小|漏算/);
    assert.ok(Array.isArray(result.intervals));
    assert.ok(result.intervals.length > 0);
    for (const interval of result.intervals) {
      assert.equal(interval.length, 2);
      assert.ok(Number.isInteger(interval[0]) && Number.isInteger(interval[1]));
      assert.ok(interval[0] <= interval[1]);
    }

    if (first === null) {
      first = result;
    } else {
      assert.equal(result.checked, first.checked);
      assert.equal(result.expected, first.expected);
      assert.equal(result.actual, first.actual);
      assert.equal(result.label, first.label);
      assert.deepEqual(result.intervals, first.intervals);
    }
  }
  return first;
}

const BUGS = {
  // 第 1 级：原样例就能抓到的典型错误。
  flawed: MJudge.flawed,
  geInsteadOfGt: ['if (r > best) best = r;', 'if (l >= cur) {', '    ++ans;', '    cur = best;', '}'].join(
    '\n',
  ),

  // 第 2 级：把“右端点变大”误当成“需要新增纪录”；样例里碰巧总数相同。
  highExtensionOr: [
    'if (l > cur || r > best) {',
    '    ++ans;',
    '    best = max(best, r);',
    '    cur = best;',
    '}',
  ].join('\n'),

  // 第 3 级：只在 l > 0 时判断跳转，负坐标链会漏算；同时末尾才跳的用例抓 else-if 漏判。
  positiveOnly: [
    'if (r > best) best = r;',
    'if (l > cur && l > 0) {',
    '    ++ans;',
    '    cur = best;',
    '}',
  ].join('\n'),
  elseIfSkipCheck: [
    'if (r > best) {',
    '    best = r;',
    '} else if (l > cur) {',
    '    ++ans;',
    '    cur = best;',
    '}',
  ].join('\n'),

  // 第 4 级：r 为 0 时当作假，漏掉负零边界处的纪录。
  zeroRightGuard: [
    'if (r > best) best = r;',
    'if (l > cur && r) {',
    '    ++ans;',
    '    cur = best;',
    '}',
  ].join('\n'),

  // 第 5 级：不跳转时直接把 best 改成当前 r，历史最大值会被更小的 r 覆盖。
  bestOverwritten: [
    'if (l > cur) {',
    '    ++ans;',
    '    cur = max(best, r);',
    '    best = cur;',
    '} else {',
    '    best = r;',
    '}',
  ].join('\n'),
};

test('API 与分级用例数固定', () => {
  assert.equal(typeof MateCheck.count, 'function');
  assert.equal(typeof MateCheck.inspect, 'function');
  assert.equal(globalThis.MateCheck, MateCheck);

  for (const level of LEVELS) {
    assert.equal(MateCheck.count(level), TOTALS[level]);
  }
  assert.equal(MateCheck.count(0), 0);
  assert.equal(MateCheck.count(6), 0);
  assert.equal(MateCheck.count(-1), 0);
  assert.equal(MateCheck.count(1.5), 0);
  assert.equal(MateCheck.count('2'), 0);
});

test('参考解 1..5 级全部通过且结果可复现', () => {
  for (const level of LEVELS) {
    const first = MateCheck.inspect(MJudge.solution, level);
    const second = MateCheck.inspect(MJudge.solution, level);
    assert.deepEqual(first, second);
    assertPureData(first);
    assert.equal(first.status, 'ok');
    assert.equal(first.total, TOTALS[level]);
    assert.equal(first.checked, TOTALS[level]);
    assert.equal(first.label, '');
    assert.equal(first.intervals, null);
    assert.equal(first.expected, null);
    assert.equal(first.actual, null);
    assertChinese(first.message);
    assert.match(first.message, /不能保证/);
    assert.match(first.message, /AC/);
  }
});

test('另一种正确写法也能通过第 5 级', () => {
  const alternative = [
    'int high = max(best, r);',
    'if (l > cur) {',
    '    ++ans;',
    '    cur = high;',
    '}',
    'best = high;',
  ].join('\n');
  const result = MateCheck.inspect(alternative, 5);
  assert.equal(result.status, 'ok');
  assert.equal(result.checked, 80);
});

test('flawed 在第 1 级第 1 组给出首个反例：期望 2 实际 3', () => {
  const result = MateCheck.inspect(MJudge.flawed, 1);
  assertPureData(result);
  assert.equal(result.status, 'wrong');
  assert.equal(result.total, 2);
  assert.equal(result.checked, 1);
  assert.equal(result.expected, 2);
  assert.equal(result.actual, 3);
  assert.match(result.label, /原样例/);
  assert.match(result.label, /偏大/);
  assert.match(result.message, /偏大|多算/);
  assert.deepEqual(result.intervals, MJudge.samples[0]);
  assert.notEqual(result.intervals, MJudge.samples[0]);
  assert.notEqual(result.intervals[0], MJudge.samples[0][0]);
});

test('首个失败即返回，后续层级在相同位置复现同一反例', () => {
  const flawed = assertFailsFrom(1, BUGS.flawed, 1, 2, 3, /原样例一/);
  assert.deepEqual(flawed.intervals, MJudge.samples[0]);

  const ge = assertFailsFrom(1, BUGS.geInsteadOfGt, 2, 4, 5, /原样例二/);
  assert.deepEqual(ge.intervals, MJudge.samples[1]);

  assertFailsFrom(2, BUGS.highExtensionOr, 4, 1, 4, /右端点延伸/);
  assertFailsFrom(3, BUGS.positiveOnly, 7, 4, 1, /负坐标链/);
  assertFailsFrom(3, BUGS.elseIfSkipCheck, 6, 2, 1, /末尾首次跳转/);
  assertFailsFrom(4, BUGS.zeroRightGuard, 25, 2, 1, /负零边界/);
  assertFailsFrom(5, BUGS.bestOverwritten, 54, 2, 3, /上界被覆盖/);
});

test('不同强度能逐步查出不同错误', () => {
  assert.equal(MateCheck.inspect(BUGS.flawed, 1).status, 'wrong');
  assert.equal(MateCheck.inspect(BUGS.highExtensionOr, 1).status, 'ok');
  assert.equal(MateCheck.inspect(BUGS.highExtensionOr, 2).status, 'wrong');
  assert.equal(MateCheck.inspect(BUGS.positiveOnly, 2).status, 'ok');
  assert.equal(MateCheck.inspect(BUGS.positiveOnly, 3).status, 'wrong');
  assert.equal(MateCheck.inspect(BUGS.zeroRightGuard, 3).status, 'ok');
  assert.equal(MateCheck.inspect(BUGS.zeroRightGuard, 4).status, 'wrong');
  assert.equal(MateCheck.inspect(BUGS.bestOverwritten, 4).status, 'ok');
  assert.equal(MateCheck.inspect(BUGS.bestOverwritten, 5).status, 'wrong');
});

test('第 5 级长链能查出把 ans 截断在 5 的错误', () => {
  const capped = [
    'if (r > best) best = r;',
    'if (l > cur) {',
    '    ++ans;',
    '    cur = best;',
    '    if (ans > 5) ans = 5;',
    '}',
  ].join('\n');
  assert.equal(MateCheck.inspect(capped, 4).status, 'ok');
  const result = MateCheck.inspect(capped, 5);
  assert.equal(result.status, 'wrong');
  assert.ok(result.expected > 5);
  assert.equal(result.actual, 5);
  assert.ok(result.checked > 30);
});

test('编译错误返回 ce，checked 为 0 且不泄露区间信息', () => {
  const sources = ['if (l > cur) { ++ans;', 'while (true) {}', null, 123, {}];
  for (const source of sources) {
    const result = MateCheck.inspect(source, 3);
    assertPureData(result);
    assert.equal(result.status, 'ce');
    assert.equal(result.total, 12);
    assert.equal(result.checked, 0);
    assert.equal(result.label, '编译错误');
    assert.equal(result.intervals, null);
    assert.equal(result.expected, null);
    assert.equal(result.actual, null);
    assertChinese(result.message);
  }

  const syntax = MateCheck.inspect('if (l > cur) { ++ans;', 1);
  assert.match(syntax.message, /不支持|期望|花括号/);
  const badType = MateCheck.inspect(null, 1);
  assert.match(badType.message, /源码必须是字符串/);
});

test('只交给 MiniC 编译，不执行源码里的任意 JavaScript', () => {
  delete globalThis.__mateCheckPwned;
  const result = MateCheck.inspect('globalThis.__mateCheckPwned = 1;', 2);
  assert.equal(result.status, 'ce');
  assert.equal(result.checked, 0);
  assert.equal(globalThis.__mateCheckPwned, undefined);

  const whileResult = MateCheck.inspect('while (true) { ans = 1; }', 1);
  assert.equal(whileResult.status, 'ce');
  assert.equal(whileResult.checked, 0);
});

test('运行错误返回 re，首个运行错误所在组号计入 checked', () => {
  const firstCaseRe = ['int z = 0;', 'ans = ans / z;'].join('\n');
  const first = MateCheck.inspect(firstCaseRe, 1);
  assertPureData(first);
  assert.equal(first.status, 're');
  assert.equal(first.total, 2);
  assert.equal(first.checked, 1);
  assert.equal(first.label, '运行错误');
  assert.equal(first.expected, 2);
  assert.equal(first.actual, null);
  assert.deepEqual(first.intervals, MJudge.samples[0]);
  assertChinese(first.message);
  assert.match(first.message, /除零/);

  // 样例 1、2 以及前几个生成用例都正常，直到第 6 组 [[0,0],[1,10]] 才触发。
  const laterRe = [
    'if (l == 1 && r == 10) {',
    '    int z = 0;',
    '    ans = ans / z;',
    '}',
    'if (r > best) best = r;',
    'if (l > cur) {',
    '    ++ans;',
    '    cur = best;',
    '}',
  ].join('\n');
  const later = MateCheck.inspect(laterRe, 3);
  assert.equal(later.status, 're');
  assert.equal(later.total, 12);
  assert.equal(later.checked, 6);
  assert.equal(later.label, '运行错误');
  assert.equal(later.expected, 2);
  assert.equal(later.actual, null);
  assert.deepEqual(later.intervals, [
    [0, 0],
    [1, 10],
  ]);
  assert.match(later.message, /除零/);

  // 运行错误之后仍能从第 1 组开始重跑，不残留状态。
  assert.equal(MateCheck.inspect(laterRe, 2).status, 'ok');
  assert.equal(MateCheck.inspect(MJudge.solution, 5).status, 'ok');
});

test('inspect 只依赖 MJudge.minimum 核对，不调用 MJudge.evaluate', () => {
  const savedEvaluate = MJudge.evaluate;
  const savedMinimum = MJudge.minimum;
  let minimumCalls = 0;
  delete MJudge.evaluate;
  MJudge.minimum = function (intervals) {
    minimumCalls += 1;
    assert.ok(Array.isArray(intervals));
    return savedMinimum(intervals);
  };

  try {
    const ok = MateCheck.inspect(MJudge.solution, 2);
    assert.equal(ok.status, 'ok');
    assert.equal(minimumCalls, 5);

    minimumCalls = 0;
    const bad = MateCheck.inspect(MJudge.flawed, 3);
    assert.equal(bad.status, 'wrong');
    assert.equal(bad.checked, 1);
    assert.equal(minimumCalls, 1, '首个失败后应立即返回');
  } finally {
    MJudge.evaluate = savedEvaluate;
    MJudge.minimum = savedMinimum;
  }
});

test('不修改 MJudge.samples 等原始数据，返回的 intervals 可安全修改', () => {
  const before = JSON.stringify(MJudge.samples);
  const first = MateCheck.inspect(MJudge.flawed, 1);
  first.intervals[0][0] = 123456;
  first.intervals.push([9, 9]);

  const second = MateCheck.inspect(MJudge.flawed, 1);
  assert.deepEqual(second.intervals, MJudge.samples[0]);
  assert.equal(JSON.stringify(MJudge.samples), before);
  assert.equal(MJudge.solution, originalSolution);
  assert.equal(MJudge.flawed, originalFlawed);
  assert.equal(JSON.stringify(MJudge.samples), originalSamples);
});

test('浏览器内联 IIFE 在没有 module/require 时挂载 globalThis.MateCheck', () => {
  const context = vm.createContext({});
  for (const file of ['../cjudge/mini.js', '../judge.js', 'teammate-check.js']) {
    const code = fs.readFileSync(path.join(__dirname, file), 'utf8');
    vm.runInContext(code, context, { filename: file });
  }

  assert.equal(typeof context.MateCheck, 'object');
  assert.equal(typeof context.MateCheck.count, 'function');
  assert.equal(typeof context.MateCheck.inspect, 'function');
  assert.equal(context.MateCheck.count(5), 80);

  const ok = context.MateCheck.inspect(context.MJudge.solution, 2);
  assert.equal(ok.status, 'ok');
  assert.equal(ok.total, 5);
  assert.equal(ok.checked, 5);

  const bad = context.MateCheck.inspect(context.MJudge.flawed, 1);
  assert.equal(bad.status, 'wrong');
  assert.equal(bad.expected, 2);
  assert.equal(bad.actual, 3);
  assert.equal(JSON.stringify(bad.intervals), JSON.stringify(context.MJudge.samples[0]));
});
