'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const MiniC = require('./mini.js');
const ENV_NAMES = ['l', 'r', 'cur', 'best', 'ans'];

function makeEnv(l, r, cur, best, ans) {
  return { l: l, r: r, cur: cur, best: best, ans: ans };
}

function runOn(source, env) {
  const target = env || makeEnv(0, 0, 0, 0, 0);
  MiniC.compile(source)(target);
  return target;
}

function assertMiniError(fn, line, pattern) {
  assert.throws(fn, (error) => {
    assert.ok(error instanceof Error, '应该抛出 Error 实例');
    assert.equal(typeof error.message, 'string', '错误消息应为字符串');
    assert.ok(error.message.trim().length > 0, '错误消息不能为空');
    assert.match(error.message, /[\u4e00-\u9fff]/, '错误消息应包含中文：' + error.message);
    assert.match(
      error.message,
      new RegExp('第\\s*' + line + '\\s*行'),
      '错误消息应包含第 ' + line + ' 行，实际：' + error.message,
    );
    assert.equal(error.line, line, 'error.line 应等于 ' + line);
    if (pattern) {
      assert.match(error.message, pattern, '错误消息应匹配 ' + pattern + '，实际：' + error.message);
    }
    return true;
  });
}

test('接口：IIFE 挂到 globalThis.MiniC，同时提供 CommonJS 导出', () => {
  assert.equal(typeof MiniC.compile, 'function');
  assert.equal(globalThis.MiniC, MiniC);
  const run = MiniC.compile('ans += 1;');
  assert.equal(typeof run, 'function');

  const env = makeEnv(7, 8, 9, 10, 41);
  const returned = run(env);
  assert.equal(returned, env);
  assert.deepEqual(env, makeEnv(7, 8, 9, 10, 42));
});

test('实现不依赖动态执行、DOM、网络或第三方模块', () => {
  const source = fs.readFileSync(path.join(__dirname, 'mini.js'), 'utf8');
  assert.doesNotMatch(source, /\beval\s*\(/);
  assert.doesNotMatch(source, /\bFunction\s*\(/);
  assert.doesNotMatch(source, /\bnew\s+Function\b/);
  assert.doesNotMatch(source, /\brequire\s*\(/);
  assert.doesNotMatch(source, /\b(fetch|XMLHttpRequest|WebSocket)\s*\(/);
  assert.doesNotMatch(source, /\b(document|window|localStorage|navigator)\b/);
  assert.doesNotMatch(source, /__proto__/);
});

test('题目三个合法示例：if、三目、复合赋值，且同一 run 可重复使用', () => {
  const samples = [
    {
      name: '示例 1',
      source: 'if (r > best) best = r; if (l > cur) { ++ans; cur = best; }',
      cases: [
        [makeEnv(5, 3, 0, 0, 0), makeEnv(5, 3, 3, 3, 1)],
        [makeEnv(2, 4, 5, 1, 7), makeEnv(2, 4, 5, 4, 7)],
        [makeEnv(3, 3, 3, 3, 2), makeEnv(3, 3, 3, 3, 2)],
      ],
    },
    {
      name: '示例 2',
      source: 'best = r > best ? r : best; if(l > cur){ ans += 1; cur = best; }',
      cases: [
        [makeEnv(5, 3, 0, 0, 0), makeEnv(5, 3, 3, 3, 1)],
        [makeEnv(2, 4, 5, 1, 7), makeEnv(2, 4, 5, 4, 7)],
        [makeEnv(4, 4, 1, 9, 2), makeEnv(4, 4, 9, 9, 3)],
      ],
    },
    {
      name: '示例 3',
      source: 'if (l >= cur) {ans++;cur = r;}',
      cases: [
        [makeEnv(3, 9, 3, 1, 2), makeEnv(3, 9, 9, 1, 3)],
        [makeEnv(2, 9, 3, 1, 2), makeEnv(2, 9, 3, 1, 2)],
        [makeEnv(5, 1, 5, 7, 0), makeEnv(5, 1, 1, 7, 1)],
      ],
    },
  ];

  for (const sample of samples) {
    const run = MiniC.compile(sample.source);
    for (const [input, expected] of sample.cases) {
      const env = makeEnv(input.l, input.r, input.cur, input.best, input.ans);
      run(env);
      assert.deepEqual(env, expected, sample.name);
    }
  }
});

test('if/else if/else、悬空 else、空语句与花括号', () => {
  const run = MiniC.compile(`
    // 三路分支
    if (l > r) {
      ans = 1;
    } else if (l == r) {
      ans = 2;
    } else {
      ans = 3;
    }
    ;
  `);

  for (const [l, r, expected] of [
    [5, 3, 1],
    [3, 3, 2],
    [1, 3, 3],
  ]) {
    const env = makeEnv(l, r, 0, 0, 100);
    run(env);
    assert.equal(env.ans, expected);
    assert.equal(env.l, l);
    assert.equal(env.r, r);
  }

  let env = makeEnv(0, 0, 0, 0, 7);
  MiniC.compile('if (0) if (1) ans = 1; else ans = 2;')(env);
  assert.equal(env.ans, 7, 'else 应绑定最近的 if');

  env = makeEnv(0, 0, 0, 0, 7);
  MiniC.compile('if (1) if (0) ans = 1; else ans = 2;')(env);
  assert.equal(env.ans, 2);

  env = makeEnv(0, 0, 0, 0, 7);
  MiniC.compile('if (1); else ans = 5;')(env);
  assert.equal(env.ans, 7);

  env = makeEnv(0, 0, 0, 0, 7);
  MiniC.compile('if (0); else ans += 5;')(env);
  assert.equal(env.ans, 12);

  env = makeEnv(0, 0, 0, 0, 7);
  MiniC.compile('{ ; { ans++; } ; }')(env);
  assert.equal(env.ans, 8);
});

test('跳过 // 与 /* */ 注释，空源码/纯注释源码合法', () => {
  const run = MiniC.compile(`
    // while (l < r) ans = 999;
    ans += 1; // 行尾注释
    /* 多行块注释
       ans = 999;
       // 仍是块注释
    */
    ans /* 行内块注释 */ += 2;
    /**/ans += 3;
  `);
  const env = makeEnv(1, 2, 3, 4, 0);
  run(env);
  assert.deepEqual(env, makeEnv(1, 2, 3, 4, 6));

  for (const source of ['', '   \n\t\r\n', '// 只有行注释', '/* 只有块注释 */', ';']) {
    const untouched = makeEnv(1, 2, 3, 4, 5);
    MiniC.compile(source)(untouched);
    assert.deepEqual(untouched, makeEnv(1, 2, 3, 4, 5));
  }
});

test('错误行号随换行、CRLF 与注释准确递增', () => {
  assertMiniError(
    () => MiniC.compile('// 第一行\n/* 第二行\n   第三行 */\nans = missing;'),
    4,
    /未知变量 "missing"/,
  );
  assertMiniError(() => MiniC.compile('ans = 1;\n/* 未闭合\nans = 2;'), 2, /块注释.*未闭合/);
  assertMiniError(() => MiniC.compile('ans = 1;\n\nans = @;'), 3, /不支持的字符/);
  assertMiniError(() => MiniC.compile('ans = 1;\r\nwhile (1) ;'), 2, /while/);
  assertMiniError(() => MiniC.compile('ans = 1;\nelse ans = 2;'), 2, /else/);
});

test('运算符优先级、一元运算、比较与逻辑结果', () => {
  let env = runOn(`
    ans = 1 + 2 * 3;
    cur = (1 + 2) * 3;
    best = 10 - 4 / 2 + 3 % 2;
  `);
  assert.deepEqual(env, makeEnv(0, 0, 9, 9, 7));

  const cases = [
    ['ans = 1 < 2 == 1;', 1],
    ['ans = 2 >= 2;', 1],
    ['ans = 2 > 3;', 0],
    ['ans = 3 <= 2;', 0],
    ['ans = 3 != 4;', 1],
    ['ans = 3 == 3;', 1],
    ['ans = 0 || 1 && 0;', 0],
    ['ans = 1 || 0 && 0;', 1],
    ['ans = !0;', 1],
    ['ans = !5;', 0],
    ['ans = !!5;', 1],
    ['ans = +5 * -2;', -10],
    ['ans = 10 - -3;', 13],
    ['ans = 5 && 7;', 1],
    ['ans = 0 || 9;', 1],
    ['ans = 0 && 9;', 0],
    ['ans = 0 || 0;', 0],
    ['ans = 1 + 2 > 2 && 4 / 2 == 2;', 1],
    ['ans = 7 - 3 - 2;', 2],
    ['ans = 8 / 4 / 2;', 1],
    ['ans = 0 * -1;', 0],
  ];

  for (const [source, expected] of cases) {
    assert.equal(runOn(source).ans, expected, source);
  }

  env = runOn('ans = -0; cur = 0 * -1; best = -0 + -0;');
  assert.ok(Object.is(env.ans, 0), '-0 应归一化为 0');
  assert.ok(Object.is(env.cur, 0), '0 * -1 应归一化为 0');
  assert.ok(Object.is(env.best, 0), '-0 + -0 应归一化为 0');
});

test('&&、|| 与 ?: 短路求值：不触发未选中的除零和副作用', () => {
  assert.equal(runOn('ans = 0 && (1 / 0);').ans, 0);
  assert.equal(runOn('ans = 1 || (1 / 0);').ans, 1);
  assert.equal(runOn('ans = 0 && (1 % 0);').ans, 0);
  assert.equal(runOn('ans = 1 || (1 % 0);').ans, 1);
  assert.equal(runOn('ans = 5 && 0 || 1;').ans, 1);

  let env = runOn('ans = 0 && (ans = 9);', makeEnv(0, 0, 0, 0, 4));
  assert.equal(env.ans, 0, '左侧为 0 时不执行右侧');

  env = runOn('ans = 7 || (ans = 9);', makeEnv(0, 0, 0, 0, 4));
  assert.equal(env.ans, 1, '左侧非 0 时结果为 1 且不执行右侧');

  env = runOn('cur = 1 && (ans = 9);', makeEnv(0, 0, 0, 0, 4));
  assert.deepEqual(env, makeEnv(0, 0, 1, 0, 9));

  env = runOn('best = 0 || (ans += 4);', makeEnv(0, 0, 0, 0, 10));
  assert.deepEqual(env, makeEnv(0, 0, 0, 1, 14));
});

test('三目运算符右结合、分支短路与分支内赋值', () => {
  const cases = [
    ['ans = 0 ? 1 : 0 ? 2 : 3;', 3],
    ['ans = 1 ? 0 ? 2 : 3 : 4;', 3],
    ['ans = 0 ? 1 : 1 ? 2 : 3;', 2],
    ['ans = 0 ? (1 / 0) : 7;', 7],
    ['ans = 1 ? 8 : (1 / 0);', 8],
  ];
  for (const [source, expected] of cases) {
    assert.equal(runOn(source).ans, expected, source);
  }

  let env = runOn('ans = 0 ? (cur = 99) : 5;');
  assert.equal(env.ans, 5);
  assert.equal(env.cur, 0);

  env = runOn('ans = 1 ? 5 : (cur = 99);');
  assert.equal(env.ans, 5);
  assert.equal(env.cur, 0);

  env = runOn('ans = l > r ? l : r;', makeEnv(2, 9, 0, 0, 0));
  assert.equal(env.ans, 9);

  env = runOn('ans = 1 ? cur = 4 : best = 9;');
  assert.deepEqual(env, makeEnv(0, 0, 4, 0, 4));
});

test('赋值、+=/-= 与前后缀 ++/--', () => {
  let env = runOn('ans = 5; ans += 3; ans -= 2; ans++; ++ans; ans--; --ans;');
  assert.equal(env.ans, 6);

  env = runOn('cur = 10; best = cur++; ans = ++cur;', makeEnv(3, 4, 0, 0, 0));
  assert.deepEqual(env, makeEnv(3, 4, 12, 10, 12));

  env = runOn('ans = cur = 7;');
  assert.deepEqual(env, makeEnv(0, 0, 7, 0, 7));

  env = runOn('ans = 4; ans += cur = 3;');
  assert.deepEqual(env, makeEnv(0, 0, 3, 0, 7));

  env = runOn('cur = 5; cur += 2 * 3; best = cur -= 1;');
  assert.deepEqual(env, makeEnv(0, 0, 10, 10, 0));

  env = runOn('int t = 5;\nans = t++;\ncur = ++t;\nbest = t--;');
  assert.deepEqual(env, makeEnv(0, 0, 7, 7, 5));
});

test('整数除法/取模向零截断；除零报错且不污染 env，同一 run 仍可复用', () => {
  const cases = [
    ['ans = 7 / 2;', 3],
    ['ans = -7 / 2;', -3],
    ['ans = 7 / -2;', -3],
    ['ans = -7 / -2;', 3],
    ['ans = 7 % 2;', 1],
    ['ans = -7 % 2;', -1],
    ['ans = 7 % -2;', 1],
    ['ans = -7 % -2;', -1],
    ['ans = 0 / -5;', 0],
    ['ans = 0 % -5;', 0],
  ];
  for (const [source, expected] of cases) {
    assert.equal(runOn(source).ans, expected, source);
  }

  const runLine = MiniC.compile('ans = ans + l;\ncur = ans / (r - r);');
  const env = makeEnv(3, 4, 0, 6, 5);
  assertMiniError(() => runLine(env), 2, /整数除零/);
  assert.deepEqual(env, makeEnv(3, 4, 0, 6, 5), '运行时错误后 env 不应留下半截修改');

  assertMiniError(() => MiniC.compile('cur = l % 0;')(env), 1, /除零/);
  assert.deepEqual(env, makeEnv(3, 4, 0, 6, 5));

  const divideRun = MiniC.compile('cur = l / r;');
  const bad = makeEnv(7, 0, 0, 0, 0);
  assertMiniError(() => divideRun(bad), 1, /整数除零/);
  assert.deepEqual(bad, makeEnv(7, 0, 0, 0, 0));

  const good = makeEnv(7, 2, 0, 0, 0);
  divideRun(good);
  assert.deepEqual(good, makeEnv(7, 2, 3, 0, 0), '出错后同一 run 仍可处理其他 env');
});

test('安全整数范围与溢出保护', () => {
  let env = runOn('ans = 9007199254740991; ans -= 9007199254740990; ans = ans * -1;');
  assert.equal(env.ans, -1);

  env = runOn('ans = -9007199254740991 + 1;');
  assert.equal(env.ans, -9007199254740990);

  const home = makeEnv(1, 2, 3, 4, 5);
  const overflowRun = MiniC.compile('ans = 9007199254740991 + 1;');
  assertMiniError(() => overflowRun(home), 1, /超出安全范围/);
  assert.deepEqual(home, makeEnv(1, 2, 3, 4, 5));

  assertMiniError(() => MiniC.compile('ans = 9007199254740992;'), 1, /超出安全范围/);

  const up = MiniC.compile('ans++;');
  const maxEnv = makeEnv(0, 0, 0, 0, 9007199254740991);
  assertMiniError(() => up(maxEnv), 1, /超出安全范围/);
  assert.deepEqual(maxEnv, makeEnv(0, 0, 0, 0, 9007199254740991));

  const bigEnv = makeEnv(1, 2, 3, 4, 9007199254740992);
  assertMiniError(() => MiniC.compile('ans++;')(bigEnv), 1, /安全范围内的整数/);
  assert.deepEqual(bigEnv, makeEnv(1, 2, 3, 4, 9007199254740992));
});

test('int 临时变量：初始化、块作用域、遮蔽，且不写回 env', () => {
  const run = MiniC.compile(`
    int t = l + r;
    if (t > best) {
      int bonus = 2;
      best = t;
      ans += bonus;
    } else {
      ans--;
    }
    cur = t;
  `);

  const env1 = { l: 2, r: 3, cur: 0, best: 10, ans: 5, t: 100 };
  run(env1);
  assert.deepEqual(env1, { l: 2, r: 3, cur: 5, best: 10, ans: 4, t: 100 });

  const env2 = { l: 5, r: 6, cur: 0, best: 1, ans: 1, t: -7 };
  run(env2);
  assert.deepEqual(env2, { l: 5, r: 6, cur: 11, best: 11, ans: 3, t: -7 });

  const shadowRun = MiniC.compile('int t = 1; { int t = 2; ans += t; } ans += t;');
  const shadowEnv = makeEnv(0, 0, 0, 0, 0);
  shadowRun(shadowEnv);
  assert.deepEqual(shadowEnv, makeEnv(0, 0, 0, 0, 3));
  assert.equal(Object.getOwnPropertyDescriptor(shadowEnv, 't'), undefined);

  const uninitRun = MiniC.compile('int t;\nif (l > 0) { t = 4; }\nans = t;');
  const u1 = makeEnv(1, 0, 0, 0, 9);
  uninitRun(u1);
  assert.deepEqual(u1, makeEnv(1, 0, 0, 0, 4));

  const u2 = makeEnv(0, 0, 0, 0, 9);
  assertMiniError(() => uninitRun(u2), 3, /尚未初始化/);
  assert.deepEqual(u2, makeEnv(0, 0, 0, 0, 9));

  const u3 = makeEnv(1, 0, 0, 0, 9);
  uninitRun(u3);
  assert.deepEqual(u3, makeEnv(1, 0, 0, 0, 4), '上次运行失败的临时变量不应残留');
});

test('可选语法：max(a,b) 与 int 临时变量声明的边界', () => {
  const run = MiniC.compile(`
    ans = max(l, r);
    cur = max(max(l, r), ans + 1);
    best = max(-3, -7);
  `);
  const env = makeEnv(2, 9, 0, 0, 0);
  run(env);
  assert.deepEqual(env, makeEnv(2, 9, 10, -3, 9));

  assertMiniError(() => MiniC.compile('int t = 1; int t = 2;'), 1, /重复声明/);
  assertMiniError(() => MiniC.compile('int l = 1;'), 1, /环境变量名/);
  assertMiniError(() => MiniC.compile('int r = 1;'), 1, /环境变量名/);
  assertMiniError(() => MiniC.compile('int max = 1;'), 1, /max/);
  assertMiniError(() => MiniC.compile('int while = 1;'), 1, /关键字 "while"/);
  assertMiniError(() => MiniC.compile('if (1) int t = 1;'), 1, /int 声明/);
  assertMiniError(() => MiniC.compile('{ int hidden = 1; } ans = hidden;'), 1, /未知变量 "hidden"/);
  assertMiniError(() => MiniC.compile('ans = t; int t = 1;'), 1, /未知变量 "t"/);
  assertMiniError(() => MiniC.compile('int t = t + 1;'), 1, /未知变量 "t"/);
  assertMiniError(() => MiniC.compile('int t = 1; { int t = 2; int t = 3; }'), 1, /重复声明/);

  assertMiniError(() => MiniC.compile('ans = max(l, r, 3);'), 1, /max/);
  assertMiniError(() => MiniC.compile('ans = max(l);'), 1, /max/);
  assertMiniError(() => MiniC.compile('ans = max;'), 1, /max/);
  assertMiniError(() => MiniC.compile('ans = max(l,);'), 1, /不支持的语法/);
  assertMiniError(() => MiniC.compile('ans = foo(l, r);'), 1, /函数调用 "foo"/);
});

test('l 与 r 只读：任何写入都在编译期报错，包括不可达分支', () => {
  const writes = ['l = 1;', 'r = 2;', 'l += 1;', 'r -= 1;', '++l;', '--r;', 'l++;', 'r--;'];
  for (const source of writes) {
    assertMiniError(() => MiniC.compile(source), 1, /只读/);
  }

  assertMiniError(() => MiniC.compile('ans = 1;\nif (0) {\n  l = 2;\n}'), 3, /只读/);

  const env = runOn('ans = l + r; cur = l > r ? l : r;', makeEnv(4, 9, 0, 0, 0));
  assert.deepEqual(env, makeEnv(4, 9, 9, 0, 13));

  const envBefore = makeEnv(1, 2, 3, 4, 5);
  assertMiniError(() => MiniC.compile('l += 1;')(envBefore), 1, /只读/);
  assert.deepEqual(envBefore, makeEnv(1, 2, 3, 4, 5));
});

test('验收：不支持 while 及外部/原型属性', () => {
  assertMiniError(() => MiniC.compile('ans = 1;\nwhile (l < r) { ans++; }'), 2, /while/);

  const memberSources = [
    'ans = env.ans;',
    'ans = Math.max(l, r);',
    'ans = globalThis.ans;',
    'ans = this.ans;',
  ];
  for (const source of memberSources) {
    assertMiniError(() => MiniC.compile(source), 1, /成员访问|小数点/);
  }

  const prototypeNames = ['toString', 'constructor', '__proto__', 'hasOwnProperty', 'valueOf'];
  for (const name of prototypeNames) {
    assertMiniError(() => MiniC.compile('ans = ' + name + ';'), 1, /未知变量/);
  }

  const env = { l: 1, r: 2, cur: 3, best: 4, ans: 5, extra: 99 };
  assertMiniError(() => MiniC.compile('ans = extra;')(env), 1, /未知变量 "extra"/);
  assert.deepEqual(env, { l: 1, r: 2, cur: 3, best: 4, ans: 5, extra: 99 });
});

test('不支持循环、函数/指针、数组、用户 IO、字符串与完整 C 程序', () => {
  const cases = [
    ['while (l < r) { ans++; }', 1, /while/],
    ['for (l = 0; l < r; l++) { ans++; }', 1, /for/],
    ['do { ans++; } while (l < r);', 1, /do/],
    ['switch (l) { default: break; }', 1, /switch/],
    ['return ans;', 1, /return/],
    ['int main() { return 0; }', 1, /函数定义|函数指针/],
    ['int (*fp)(int);', 1, /函数指针/],
    ['int arr[2];', 1, /数组|下标/],
    ['int arr[2] = {1, 2};', 1, /数组|下标/],
    ['printf(ans, ans);', 1, /函数调用 "printf"/],
    ['scanf(ans);', 1, /函数调用 "scanf"/],
    ['ans = puts;', 1, /未知变量 "puts"/],
    ['ans = "text";', 1, /字符串/],
    ['ans = 1.5;', 1, /成员访问|小数点/],
    ['ans = 0x10;', 1, /不支持的语法/],
    ['ans = 1 << 2;', 1, /不支持的语法/],
    ['ans = 1 & 2;', 1, /不支持的运算符/],
    ['ans = 1 | 2;', 1, /不支持的运算符/],
    ['#include <stdio.h>', 1, /预处理/],
    ['ans++; }', 1, /多余的 "}"/],
  ];

  for (const [source, line, pattern] of cases) {
    assertMiniError(() => MiniC.compile(source), line, pattern);
  }
});

test('env 校验：五个自有整数变量；不读原型，原属性保持不变', () => {
  assertMiniError(() => MiniC.compile('ans++;')(null), 1, /env 必须/);
  assertMiniError(() => MiniC.compile('ans++;')(42), 1, /env 必须/);
  assertMiniError(() => MiniC.compile('ans++;')([]), 1, /env/);

  for (const name of ENV_NAMES) {
    const env = makeEnv(1, 2, 3, 4, 5);
    delete env[name];
    assertMiniError(() => MiniC.compile('ans++;')(env), 1, new RegExp('缺少自有变量 "' + name + '"'));
  }

  const badValues = [1.5, '1', NaN, Infinity, -Infinity, null, undefined, true, 1n, 9007199254740992];
  for (const bad of badValues) {
    const env = makeEnv(1, 2, 3, 4, 5);
    env.ans = bad;
    assertMiniError(() => MiniC.compile('ans = 9;')(env), 1, /安全范围内的整数/);
    assert.ok(Object.is(env.ans, bad), 'env 校验失败时不应修改 env');
  }

  assertMiniError(() => MiniC.compile('ans++;')(makeEnv(1.5, 2, 3, 4, 5)), 1, /安全范围内的整数/);
  assertMiniError(() => MiniC.compile('ans++;')(makeEnv(1, 2, '3', 4, 5)), 1, /安全范围内的整数/);

  const inherited = Object.create(makeEnv(1, 2, 3, 4, 5));
  assertMiniError(() => MiniC.compile('ans++;')(inherited), 1, /缺少自有变量 "l".*原型/);

  const partial = Object.create(makeEnv(1, 2, 3, 4, 5));
  partial.l = 1;
  partial.r = 2;
  partial.cur = 3;
  partial.best = 4;
  assertMiniError(() => MiniC.compile('ans++;')(partial), 1, /缺少自有变量 "ans".*原型/);

  const nullProto = Object.create(null);
  Object.assign(nullProto, makeEnv(1, 2, 3, 4, 5));
  MiniC.compile('ans++;')(nullProto);
  assert.equal(nullProto.ans, 6);

  const shadowed = Object.create({ ans: 100 });
  Object.assign(shadowed, makeEnv(1, 2, 3, 4, 5));
  MiniC.compile('ans++;')(shadowed);
  assert.equal(shadowed.ans, 6);

  const extras = { l: 1, r: 2, cur: 3, best: 4, ans: 5, extra: 6, foo: 7 };
  MiniC.compile('cur += l; ans = best + r;')(extras);
  assert.deepEqual(extras, { l: 1, r: 2, cur: 4, best: 4, ans: 6, extra: 6, foo: 7 });

  const readOnlyDescriptors = makeEnv(1, 2, 3, 4, 5);
  Object.defineProperty(readOnlyDescriptors, 'l', {
    value: 1,
    writable: false,
    enumerable: true,
    configurable: true,
  });
  Object.defineProperty(readOnlyDescriptors, 'r', {
    value: 2,
    writable: false,
    enumerable: true,
    configurable: true,
  });
  const readOnlyRun = MiniC.compile('ans += l + r;');
  readOnlyRun(readOnlyDescriptors);
  assert.equal(readOnlyDescriptors.ans, 8);

  const frozenCur = makeEnv(1, 2, 3, 4, 5);
  Object.defineProperty(frozenCur, 'cur', {
    value: 3,
    writable: false,
    enumerable: true,
    configurable: true,
  });
  assertMiniError(() => MiniC.compile('ans++;')(frozenCur), 1, /必须是可写变量/);
  assert.deepEqual(frozenCur, makeEnv(1, 2, 3, 4, 5));

  const accessor = makeEnv(1, 2, 3, 4, 5);
  Object.defineProperty(accessor, 'cur', {
    get: function () {
      return 3;
    },
    enumerable: true,
    configurable: true,
  });
  assertMiniError(() => MiniC.compile('ans++;')(accessor), 1, /数据属性/);
});

test('源码长度上限：2000 字符可用，2001 字符拒绝，非字符串拒绝', () => {
  const okSource = ' '.repeat(1999) + ';';
  assert.equal(okSource.length, 2000);
  const env = makeEnv(1, 2, 3, 4, 5);
  MiniC.compile(okSource)(env);
  assert.deepEqual(env, makeEnv(1, 2, 3, 4, 5));

  const tooLong = ' '.repeat(2000) + ';';
  assert.equal(tooLong.length, 2001);
  assertMiniError(() => MiniC.compile(tooLong), 1, /2000.*限制/);

  const multi = 'ans++;\n'.repeat(300) + ';';
  assert.ok(multi.length > 2000);
  assertMiniError(() => MiniC.compile(multi), 286, /2000.*限制/);

  for (const bad of [null, undefined, 123, {}, [], new String('ans++;')]) {
    assertMiniError(() => MiniC.compile(bad), 1, /源码必须是字符串/);
  }
});

test('解析深度上限：深层嵌套快速报错，正常嵌套与长扁平输入可用', () => {
  const deepParen = 'ans = ' + '('.repeat(400) + '1' + ')'.repeat(400) + ';';
  assertMiniError(() => MiniC.compile(deepParen), 1, /嵌套过深/);

  const deepUnary = 'ans = ' + '!'.repeat(400) + '1;';
  assertMiniError(() => MiniC.compile(deepUnary), 1, /嵌套过深/);

  const deepIf = 'if (1) '.repeat(150) + 'ans++;';
  assertMiniError(() => MiniC.compile(deepIf), 1, /嵌套过深/);

  const deepTernary = 'ans = ' + '1 ? 1 : '.repeat(150) + '0;';
  assertMiniError(() => MiniC.compile(deepTernary), 1, /嵌套过深/);

  const deepBlock = '{'.repeat(150) + 'ans++;' + '}'.repeat(150);
  assertMiniError(() => MiniC.compile(deepBlock), 1, /嵌套过深/);

  const okParen = 'ans = ' + '('.repeat(20) + 'l + r' + ')'.repeat(20) + ';';
  let env = runOn(okParen, makeEnv(2, 3, 0, 0, 0));
  assert.equal(env.ans, 5);

  const okIf = 'if (1) { '.repeat(20) + 'ans++;' + ' }'.repeat(20);
  env = makeEnv(0, 0, 0, 0, 0);
  MiniC.compile(okIf)(env);
  assert.equal(env.ans, 1);

  const okTernary = 'ans = ' + '1 ? 1 : '.repeat(20) + '7;';
  env = makeEnv(0, 0, 0, 0, 0);
  MiniC.compile(okTernary)(env);
  assert.equal(env.ans, 1);

  const literalChain = 'ans = ' + '1+'.repeat(900) + '1;';
  assert.ok(literalChain.length <= 2000);
  env = runOn(literalChain);
  assert.equal(env.ans, 901);

  const manyStatements = 'ans++;'.repeat(300);
  assert.ok(manyStatements.length <= 2000);
  env = makeEnv(0, 0, 0, 0, 0);
  MiniC.compile(manyStatements)(env);
  assert.equal(env.ans, 300);
});

test('同一 run 可重复用于不同 env，调用间无内部状态', () => {
  const run = MiniC.compile('ans += max(l, r); cur = ans;');
  const a = makeEnv(1, 2, 0, 0, 0);
  const b = makeEnv(10, 20, 0, 0, 0);

  run(a);
  assert.deepEqual(a, makeEnv(1, 2, 2, 0, 2));
  run(b);
  assert.deepEqual(b, makeEnv(10, 20, 20, 0, 20));
  run(a);
  assert.deepEqual(a, makeEnv(1, 2, 4, 0, 4));
  assert.deepEqual(b, makeEnv(10, 20, 20, 0, 20));

  const runOne = MiniC.compile('cur = l + 1;');
  const runTwo = MiniC.compile('cur = r + 1;');
  const e1 = makeEnv(2, 10, 0, 0, 0);
  const e2 = makeEnv(2, 10, 0, 0, 0);
  runOne(e1);
  runTwo(e2);
  assert.equal(e1.cur, 3);
  assert.equal(e2.cur, 11);
});
