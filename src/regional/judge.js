(function (g) {
  'use strict';
  const samples = [
    [
      [1, 1],
      [1, 100],
      [20, 20],
      [30, 30],
    ],
    [
      [-3, -1],
      [-5, 4],
      [0, 1],
      [2, 2],
      [1, 8],
      [5, 6],
      [10, 12],
      [12, 12],
    ],
  ];
  const solution = `if (r > best) best = r;
if (l > cur) {
    ++ans;
    cur = best;
}`;
  const flawed = `if (l > cur) {
    ++ans;
    cur = r;
}`;
  // Offline test oracle, using the farthest achievable right endpoint for each budget.
  function minimum(a) {
    let records = 1,
      reachable = a[0][1],
      high = reachable;
    for (let i = 1; i < a.length; i++) {
      let [l, r] = a[i];
      high = Math.max(high, r);
      if (l > reachable) {
        records++;
        reachable = high;
      }
    }
    return records;
  }
  function suite() {
    let t = 83;
    const rnd = (k) => {
      t = (t * 16807) % 2147483647;
      return t % k;
    };
    let cases = [
      [[0, 0]],
      [
        [-4, -4],
        [-4, -4],
      ],
      [
        [-1e9, -1e9],
        [-1e9, 1e9],
        [0, 2],
        [1e9, 1e9],
      ],
      [
        [1, 3],
        [3, 3],
        [3, 9],
        [4, 4],
        [8, 10],
      ],
      [
        [0, 1],
        [2, 4],
        [3, 100],
        [9, 9],
        [200, 204],
      ],
      [
        [1, 2],
        [1, 9],
        [1, 10],
        [1, 15],
      ],
      [
        [7, 7],
        [8, 8],
        [9, 9],
        [10, 10],
      ],
    ];
    for (let i = 0; i < 220; i++) {
      let min = rnd(14) - 9;
      cases.push(
        Array.from({ length: 1 + rnd(37) }, () => {
          min += rnd(7) - 2;
          let l = min - rnd(12),
            r = l + rnd(25);
          return [l, r];
        }),
      );
    }
    cases.push(
      Array.from({ length: 16384 }, (_, i) => [i, i]),
      Array.from({ length: 1024 }, (_, i) => [i - 512, i % 11 === 0 ? i + 1 : i - 510]),
    );
    return cases;
  }
  const cases = samples.concat(suite());
  const expected = cases.map(minimum);
  function evaluate(src, onlySample = false) {
    let run;
    try {
      run = g.MiniC.compile(src);
    } catch (e) {
      return { v: 'CE', error: e.message };
    }
    const out = [],
      n = onlySample ? 2 : cases.length;
    let failed = -1;
    try {
      for (let j = 0; j < n; j++) {
        const a = cases[j],
          env = { l: 0, r: 0, cur: a[0][1], best: a[0][1], ans: 1 };
        for (let k = 1; k < a.length; k++) {
          env.l = a[k][0];
          env.r = a[k][1];
          run(env);
        }
        out.push(env.ans);
        if (env.ans !== expected[j]) {
          if (failed < 0) failed = j;
          if (!onlySample) break;
        }
      }
    } catch (e) {
      return { v: 'RE', error: e.message };
    }
    return {
      v: failed < 0 ? 'AC' : 'WA',
      out,
      expected: expected.slice(0, 2),
      failed,
      limit: n,
      input: failed < 0 ? null : cases[failed].slice(0, 10),
    };
  }
  function cfile(src) {
    return `#include <stdio.h>
static inline int max(int a, int b) { return a > b ? a : b; }
int main(void) {
    int T;
    if (scanf("%d", &T) != 1) return 0;
    while (T--) {
        int n, l, r;
        if (scanf("%d", &n) != 1 || n < 1) return 0;
        if (scanf("%d%d", &l, &r) != 2) return 0;
        int cur = r, best = r, ans = 1;
        for (int i = 1; i < n; ++i) {
            if (scanf("%d%d", &l, &r) != 2) return 0;
${src
  .split('\n')
  .map((s) => '            ' + s)
  .join('\n')}
        }
        printf("%d\\n", ans);
    }
    return 0;
}
`;
  }
  const api = { samples, minimum, evaluate, solution, flawed, cfile, num: cases.length };
  g.MJudge = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
