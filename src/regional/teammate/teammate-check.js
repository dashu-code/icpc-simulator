(function (root) {
  'use strict';

  // 1..5 级分别包含的用例数；用例按级累积，前一级的用例也会出现在后一级中。
  var LEVEL_COUNTS = [0, 2, 5, 12, 30, 80];

  function cloneIntervals(intervals) {
    var out = [];
    for (var i = 0; i < intervals.length; i += 1) {
      out.push([intervals[i][0], intervals[i][1]]);
    }
    return out;
  }

  function makeCase(intervals, type) {
    return { a: cloneIntervals(intervals), type: type };
  }

  // Node 下如果调用方还没有加载 mini.js / judge.js，就从项目源码补加载；
  // 浏览器内联时没有 require，只使用已经挂到 globalThis 上的对象。
  function loadFromNode(relativePath) {
    if (typeof require !== 'function') return false;
    try {
      require(relativePath);
      return true;
    } catch (error) {
      return false;
    }
  }

  function getMiniC() {
    if (root.MiniC && typeof root.MiniC.compile === 'function') return root.MiniC;
    loadFromNode('../cjudge/mini.js');
    return root.MiniC;
  }

  function getJudge() {
    if (root.MJudge && typeof root.MJudge.minimum === 'function') return root.MJudge;
    loadFromNode('../judge.js');
    return root.MJudge;
  }

  function errorText(error) {
    if (error && typeof error.message === 'string' && error.message.length > 0) {
      return error.message;
    }
    return String(error);
  }

  function repeatCase(intervals, times) {
    var out = [];
    for (var i = 0; i < times; i += 1) {
      out.push([intervals[0], intervals[1]]);
    }
    return out;
  }

  function touchingStair(length, step) {
    var out = [];
    for (var i = 0; i < length; i += 1) {
      out.push([i * step, (i + 1) * step]);
    }
    return out;
  }

  function separatedStair(length, width, gap) {
    var out = [];
    var stride = width + gap;
    for (var i = 0; i < length; i += 1) {
      out.push([i * stride, i * stride + width]);
    }
    return out;
  }

  function buildCases(judge) {
    var list = [];
    var add = function (intervals, type) {
      list.push(makeCase(intervals, type));
    };

    // 第 1 级（2 组）：原样例，复制后使用，避免改动 MJudge.samples。
    add(judge.samples[0], '原样例一');
    add(judge.samples[1], '原样例二');

    // 第 2 级（+3 = 5 组）：最短边界、只抬高端点、负值重复区间。
    add([[0, 0]], '单区间边界');
    add(
      [
        [0, 0],
        [0, 10],
        [0, 20],
        [0, 30],
      ],
      '右端点延伸',
    );
    add(
      [
        [-4, -4],
        [-4, -4],
      ],
      '负值重复',
    );

    // 第 3 级（+7 = 12 组）：最后一次才跳、负坐标链、相等端点等。
    add(
      [
        [0, 0],
        [1, 10],
      ],
      '末尾首次跳转',
    );
    add(
      [
        [-10, -10],
        [-9, -9],
        [-8, -8],
        [-7, -7],
      ],
      '负坐标链',
    );
    add(
      [
        [0, 0],
        [1, 10],
        [5, 5],
      ],
      '跳转后新上界',
    );
    add(
      [
        [0, 5],
        [5, 5],
        [5, 10],
      ],
      '相等端点',
    );
    add(
      [
        [0, 5],
        [6, 6],
        [6, 10],
      ],
      '贴边跳转',
    );
    add(
      [
        [0, 0],
        [0, 100],
        [50, 60],
        [70, 70],
      ],
      '历史最大值保持',
    );
    add(
      [
        [1, 3],
        [3, 3],
        [3, 9],
        [4, 4],
        [8, 10],
      ],
      '混合边界',
    );

    // 第 4 级（+18 = 30 组）：零值、正负交界、大数、长链和复杂跳转。
    add(
      [
        [1, 2],
        [1, 9],
        [1, 10],
        [1, 15],
      ],
      '共同交点',
    );
    add(
      [
        [-1000000000, -1000000000],
        [-1000000000, 1000000000],
        [0, 2],
        [1000000000, 1000000000],
      ],
      '大数边界',
    );
    add(
      [
        [-1000000000, 0],
        [0, 1000000000],
        [-1000000000, 1000000000],
      ],
      '大数覆盖',
    );
    add(
      [
        [-1000000000, -1000000000],
        [-999999999, -999999998],
        [-999999999, 1000000000],
        [1000000000, 1000000000],
      ],
      '大数阶梯',
    );
    add(
      [
        [7, 7],
        [8, 8],
        [9, 9],
        [10, 10],
      ],
      '严格阶梯',
    );
    add(
      [
        [0, 0],
        [1, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
      ],
      '混合递升',
    );
    add(
      [
        [0, 2],
        [2, 4],
        [4, 6],
        [6, 8],
      ],
      '触边链',
    );
    add(
      [
        [0, 2],
        [3, 4],
        [5, 6],
        [7, 8],
      ],
      '分离链',
    );
    add(
      [
        [0, 5],
        [4, 4],
        [4, 4],
        [6, 6],
        [5, 5],
        [10, 10],
      ],
      '回退区间',
    );
    add(
      [
        [0, 5],
        [5, 10],
        [10, 15],
        [4, 20],
        [21, 21],
      ],
      '高值后跳转',
    );
    add(
      [
        [0, 10],
        [10, 10],
        [11, 11],
        [5, 100],
        [50, 50],
        [101, 101],
      ],
      '大跨区间',
    );
    add(
      [
        [-5, -1],
        [-2, 0],
        [-1, 2],
        [0, 1],
        [2, 2],
      ],
      '负数接近零',
    );
    add(
      [
        [-3, -2],
        [-2, -2],
        [-2, -1],
        [-1, 0],
        [0, 0],
      ],
      '负零边界',
    );
    add(
      [
        [0, 0],
        [0, 0],
        [0, 0],
        [0, 0],
        [1, 1],
        [1, 1],
        [2, 2],
        [2, 2],
      ],
      '重复端点',
    );
    add(
      [
        [1, 3],
        [2, 2],
        [3, 3],
        [4, 4],
        [2, 10],
        [11, 11],
      ],
      '先升后跳',
    );
    add(
      [
        [0, 4],
        [1, 2],
        [2, 3],
        [3, 4],
        [5, 5],
        [4, 10],
        [9, 9],
      ],
      '间隙跳转',
    );
    add(
      [
        [-100, 100],
        [100, 100],
        [101, 101],
        [0, 0],
        [101, 1000],
      ],
      '宽区间覆盖',
    );
    add(
      [
        [0, 1],
        [1, 100],
        [100, 100],
        [101, 101],
        [2, 200],
        [200, 200],
      ],
      '多次跳转',
    );

    // 第 5 级（+50 = 80 组）：更细的边界组合、极值、覆盖陷阱和长链。
    add(
      [
        [0, 0],
        [0, 0],
        [0, 0],
      ],
      '全零重复',
    );
    add(
      [
        [5, 5],
        [5, 5],
        [5, 5],
        [5, 5],
      ],
      '同值重复',
    );
    add(
      [
        [-1, -1],
        [0, 0],
        [1, 1],
        [2, 2],
      ],
      '过零阶梯',
    );
    add(
      [
        [2, 2],
        [1, 1],
        [0, 0],
        [-1, -1],
      ],
      '严格下降',
    );
    add(
      [
        [0, 10],
        [5, 5],
        [6, 6],
        [7, 7],
        [8, 8],
        [9, 9],
        [10, 10],
      ],
      '上界覆盖',
    );
    add(
      [
        [0, 10],
        [11, 11],
      ],
      '上界后越界',
    );
    add(
      [
        [0, 10],
        [11, 11],
        [10, 20],
        [20, 20],
        [21, 21],
      ],
      '越界回落再跳',
    );
    add(
      [
        [0, 1],
        [2, 2],
        [1, 1],
        [3, 3],
        [2, 2],
        [4, 4],
      ],
      '交替跳转',
    );
    add(
      [
        [0, 2],
        [1, 1],
        [3, 3],
        [2, 2],
        [4, 4],
      ],
      '跳转穿插',
    );
    add(
      [
        [0, 1],
        [1, 5],
        [2, 2],
        [5, 5],
        [6, 6],
      ],
      '高位再跳',
    );
    add(
      [
        [0, 1],
        [1, 5],
        [2, 3],
        [4, 4],
        [5, 5],
        [6, 7],
      ],
      '高位多区间',
    );
    add(
      [
        [0, 3],
        [1, 2],
        [3, 100],
        [4, 5],
        [50, 60],
        [101, 101],
      ],
      '区间扩张',
    );
    add(
      [
        [-10, -5],
        [-5, -5],
        [-4, -4],
        [-10, 0],
        [0, 0],
        [-1, 1],
        [2, 2],
      ],
      '负数到正数',
    );
    add(
      [
        [-1000000000, 0],
        [0, 0],
        [1, 1],
        [2, 2],
        [3, 3],
      ],
      '零基准阶梯',
    );
    add(
      [
        [0, 999999999],
        [999999999, 999999999],
        [1000000000, 1000000000],
      ],
      '十亿上界',
    );
    add(
      [
        [-1000000000, -999999999],
        [-999999999, -999999999],
        [-999999998, 0],
        [0, 0],
        [1, 1000000000],
      ],
      '大负数起步',
    );
    add(
      [
        [-1000000000, -1000000000],
        [-1000000000, -1000000000],
        [-999999999, -999999999],
        [-999999998, -999999998],
      ],
      '大负阶梯',
    );
    add(
      [
        [2, 4],
        [4, 4],
        [4, 10],
        [5, 5],
        [9, 11],
      ],
      '四边界变体',
    );
    add(
      [
        [0, 0],
        [2, 3],
        [1, 2],
        [4, 5],
        [3, 4],
        [6, 7],
      ],
      '间隔跳转',
    );
    add(
      [
        [0, 0],
        [1, 1],
        [2, 2],
        [3, 3],
        [4, 4],
        [5, 5],
        [6, 6],
        [7, 7],
        [8, 8],
      ],
      '长严格阶梯',
    );
    add(
      [
        [0, 10],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5],
        [5, 6],
        [6, 7],
        [7, 8],
        [8, 9],
        [10, 11],
      ],
      '宽覆盖下降',
    );
    add(
      [
        [0, 2],
        [2, 4],
        [4, 6],
        [6, 8],
        [8, 10],
        [10, 12],
        [12, 14],
        [14, 16],
        [16, 18],
        [18, 20],
      ],
      '长交错链',
    );
    add(
      [
        [0, 1000],
        [500, 600],
        [700, 800],
        [900, 1000],
        [1001, 1001],
      ],
      '大步长',
    );
    add(
      [
        [0, 0],
        [0, 100],
        [0, 20],
        [50, 60],
        [80, 80],
      ],
      '上界被覆盖',
    );
    add(
      [
        [0, 0],
        [0, 100],
        [0, 20],
        [50, 90],
        [95, 95],
      ],
      '上界被覆盖二',
    );

    // 共同交点：所有区间都含 0，正确结果恒为 1。
    for (var c1 = 2; c1 <= 6; c1 += 1) {
      var common = [];
      for (var j1 = 0; j1 < c1; j1 += 1) {
        common.push([-(j1 + 1), j1 * 2 + 1]);
      }
      add(common, '共同交点链');
    }

    // 触边阶梯：相邻区间只在端点相接。
    var touchSpecs = [
      [5, 1],
      [6, 1],
      [7, 2],
      [8, 3],
      [9, 4],
    ];
    for (var c2 = 0; c2 < touchSpecs.length; c2 += 1) {
      add(touchingStair(touchSpecs[c2][0], touchSpecs[c2][1]), '触边阶梯');
    }

    // 分离阶梯：每个区间都迫使新增一次纪录。
    var sepSpecs = [
      [4, 1, 1],
      [5, 2, 1],
      [6, 1, 2],
      [5, 3, 2],
      [4, 1, 5],
    ];
    for (var c3 = 0; c3 < sepSpecs.length; c3 += 1) {
      add(separatedStair(sepSpecs[c3][0], sepSpecs[c3][1], sepSpecs[c3][2]), '分离阶梯');
    }

    // 重复长块：同一端点连续重复，只有跨块时才可能新增纪录。
    var blockSpecs = [
      [
        [[0, 0], 8],
        [[1, 1], 8],
        [[2, 2], 8],
      ],
      [
        [[7, 7], 10],
        [[8, 8], 10],
      ],
      [
        [[-5, -5], 6],
        [[-4, -4], 6],
        [[-3, -3], 6],
        [[-2, -2], 6],
      ],
      [
        [[0, 0], 32],
        [[1, 1], 32],
      ],
    ];
    for (var c4 = 0; c4 < blockSpecs.length; c4 += 1) {
      var blocks = [];
      for (var b = 0; b < blockSpecs[c4].length; b += 1) {
        var part = repeatCase(blockSpecs[c4][b][0], blockSpecs[c4][b][1]);
        for (var p = 0; p < part.length; p += 1) blocks.push(part[p]);
      }
      add(blocks, '重复长块');
    }

    // 极值配对：正负十亿与 0 的混合。
    add(
      [
        [-1000000000, 1000000000],
        [1000000000, 1000000000],
        [-1000000000, -1000000000],
      ],
      '极值配对',
    );
    add(
      [
        [1000000000, 1000000000],
        [-1000000000, 1000000000],
        [0, 0],
        [1, 2],
      ],
      '极值配对',
    );
    add(
      [
        [-1000000000, -999999999],
        [-999999999, 1000000000],
        [-999999998, -999999998],
      ],
      '极值配对',
    );
    add(
      [
        [0, 1],
        [999999999, 999999999],
        [-1000000000, 0],
        [1000000000, 1000000000],
      ],
      '极值配对',
    );

    // 长链：检验随纪录次数增长的行为。
    var longStair = [];
    for (var c5 = 0; c5 < 128; c5 += 1) longStair.push([c5, c5]);
    add(longStair, '长严格阶梯');

    var longZero = [];
    for (var c6 = 0; c6 < 64; c6 += 1) longZero.push([0, 0]);
    longZero.push([1, 1]);
    add(longZero, '长零链');

    return list;
  }

  var casesCache = null;

  function getCases(judge) {
    if (casesCache === null) casesCache = buildCases(judge);
    return casesCache;
  }

  function wrongMessage(actual, expected) {
    if (actual > expected) {
      return '答案偏大：可能多算了纪录，检查是否只在 l 严格大于 cur 时才新增纪录。';
    }
    return '答案偏小：可能漏算了纪录，检查跳转后 cur 是否应取历史最大右端点 best。';
  }

  function count(level) {
    if (typeof level !== 'number' || !Number.isInteger(level) || level < 1 || level > 5) {
      return 0;
    }
    return LEVEL_COUNTS[level];
  }

  function inspect(source, level) {
    if (typeof level !== 'number' || !Number.isInteger(level) || level < 1 || level > 5) {
      return {
        status: 'ce',
        total: 0,
        checked: 0,
        label: '参数错误',
        intervals: null,
        expected: null,
        actual: null,
        message: 'level 必须是 1 到 5 的整数。',
      };
    }

    var total = LEVEL_COUNTS[level];
    var miniC = getMiniC();
    var judge = getJudge();

    if (
      !miniC ||
      typeof miniC.compile !== 'function' ||
      !judge ||
      typeof judge.minimum !== 'function' ||
      !judge.samples ||
      judge.samples.length < 2
    ) {
      return {
        status: 'ce',
        total: total,
        checked: 0,
        label: '环境错误',
        intervals: null,
        expected: null,
        actual: null,
        message: '缺少 MiniC 或 MJudge 依赖，请先加载 mini.js 与 judge.js。',
      };
    }

    var cases = getCases(judge);
    var run;
    try {
      run = miniC.compile(source);
    } catch (error) {
      return {
        status: 'ce',
        total: total,
        checked: 0,
        label: '编译错误',
        intervals: null,
        expected: null,
        actual: null,
        message: errorText(error),
      };
    }

    for (var i = 0; i < total; i += 1) {
      var item = cases[i];
      var a = item.a;
      var expected = judge.minimum(a);
      var env = { l: 0, r: 0, cur: a[0][1], best: a[0][1], ans: 1 };

      try {
        for (var k = 1; k < a.length; k += 1) {
          env.l = a[k][0];
          env.r = a[k][1];
          run(env);
        }
      } catch (error) {
        return {
          status: 're',
          total: total,
          checked: i + 1,
          label: '运行错误',
          intervals: cloneIntervals(a),
          expected: expected,
          actual: null,
          message: errorText(error),
        };
      }

      var actual = env.ans;
      if (actual !== expected) {
        return {
          status: 'wrong',
          total: total,
          checked: i + 1,
          label: item.type + (actual > expected ? '（答案偏大）' : '（答案偏小）'),
          intervals: cloneIntervals(a),
          expected: expected,
          actual: actual,
          message: wrongMessage(actual, expected),
        };
      }
    }

    return {
      status: 'ok',
      total: total,
      checked: total,
      label: '',
      intervals: null,
      expected: null,
      actual: null,
      message: '已通过本级全部用例，但通过练习用例不能保证正式比赛 AC。',
    };
  }

  var api = { count: count, inspect: inspect };

  // Node 下直接把同目录依赖载入全局，方便调用方只 require 本文件；
  // 浏览器内联时 require 不存在，此步自然跳过。
  if (!root.MiniC || typeof root.MiniC.compile !== 'function') {
    loadFromNode('../cjudge/mini.js');
  }
  if (!root.MJudge || typeof root.MJudge.minimum !== 'function') {
    loadFromNode('../judge.js');
  }

  root.MateCheck = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
