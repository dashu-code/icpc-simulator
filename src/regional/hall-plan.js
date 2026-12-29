// Physical audience selection is independent of replay IDs and standings. Percentile 0 is strongest.
(function (root) {
  'use strict';
  const modes = {
    featured: '精选席位',
    high: '高手',
    mid: '中游',
    low: '下游',
    uniform: '均匀分布',
    normal: '正态分布',
    bimodal: '双峰分布',
    random: '随机抽取',
  };
  const shapes = { 12: [4, 3, 600, 342, 82], 24: [6, 4, 888, 495, 101], 48: [8, 6, 1176, 660, 95] };
  function clean(v) {
    return {
      size: [12, 24, 48].includes(v?.size) ? v.size : 12,
      mode: typeof v?.mode === 'string' && Object.hasOwn(modes, v.mode) ? v.mode : 'featured',
      seed: Number.isSafeInteger(v?.seed) ? v.seed >>> 0 : 0,
      fill: v?.fill !== false,
      local: v?.local === true,
    };
  }
  function dimensions(size) {
    const [cols, lines, W, H, gap] = shapes[size] || shapes[12];
    return {
      cols,
      lines,
      W,
      H,
      centers: Array.from({ length: cols }, (_, i) => 74 + 144 * i),
      rows: Array.from({ length: lines }, (_, i) => 101 + gap * i),
    };
  }
  function mix(a, rng) {
    for (let i = a.length - 1; i > 0; i--) {
      let j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // Inverse normal by bisection on a fixed density table, truncated to the actual field.
  function quantile(mu, sigma) {
    let sum = 0;
    const lut = Array.from(
      { length: 1000 },
      (_, i) => (sum += Math.exp(-0.5 * (((i + 0.5) / 1000 - mu) / sigma) ** 2)),
    );
    return (f) => {
      let a = 0,
        b = lut.length - 1;
      while (a < b) {
        let m = (a + b) >> 1;
        if (lut[m] < f * sum) a = m + 1;
        else b = m;
      }
      return (a + 0.5) / 1000;
    };
  }
  const bell = quantile(0.5, 0.167),
    peak = quantile(0.21, 0.088);
  const curve = {
    uniform: (f) => f,
    normal: bell,
    bimodal: (f) => (f < 0.5 ? peak(f * 2) : 1 - peak(2 - 2 * f)),
  };
  function choose(order, config, siteSeed, random, me = 9) {
    const { size, mode, seed, fill } = clean(config),
      rng = random((siteSeed ^ Math.imul(seed + 1, 0x9e3779b1) ^ size) >>> 0);
    const n = order.length,
      want = Math.min(size - 1, n),
      q = (i) => (i + 0.5) / n;
    const ranks = order.map((_, i) => i),
      ranges = { high: [0, 0.25], mid: [0.375, 0.625], low: [0.75, 1] };
    let chosen = [],
      extra = 0,
      shortage = 0;
    if (mode === 'featured') {
      // Preserve the original curated 11 teams; larger rooms add a cross-section of the field.
      const first = ranks.filter((i) => order[i] < 12).sort((i, j) => order[i] - order[j]);
      chosen = first.slice(0, want);
      const others = ranks.filter((i) => order[i] >= 12),
        k = want - chosen.length;
      for (let j = 0; j < k; j++) chosen.push(others[Math.floor(((j + 0.5) * others.length) / k)]);
    } else if (Object.hasOwn(ranges, mode)) {
      const [lo, hi] = ranges[mode],
        inside = ranks.filter((i) => q(i) >= lo && q(i) < hi);
      chosen = mix(inside, rng).slice(0, want);
      shortage = want - chosen.length;
      if (shortage && fill) {
        const center = (lo + hi) / 2;
        const other = mix(
          ranks.filter((i) => q(i) < lo || q(i) >= hi),
          rng,
        ).sort((a, b) => Math.abs(q(a) - center) - Math.abs(q(b) - center));
        chosen.push(...other.slice(0, shortage));
        extra = shortage;
      }
    } else if (mode === 'random') {
      chosen = mix(ranks, rng).slice(0, want);
    } else {
      // Stratified quantiles avoid a lucky sample that looks nothing like the chosen distribution.
      const jitter = want <= 11 && mode !== 'uniform' ? 0.28 : 0.8;
      const targets = Array.from({ length: want }, (_, j) =>
        curve[mode]((j + 0.5 + jitter * (rng() - 0.5)) / want),
      );
      const used = new Set();
      for (const target of mix(targets, rng)) {
        let center = Math.min(n - 1, Math.floor(target * n)),
          a = center,
          b = center;
        while (a >= 0 && used.has(a)) a--;
        while (b < n && used.has(b)) b++;
        const i = a < 0 ? b : b >= n ? a : target - q(a) < q(b) - target ? a : b;
        used.add(i);
        chosen.push(i);
      }
    }
    const bins = Array(10).fill(0);
    for (let i of chosen) bins[9 - Math.floor(q(i) * 10)]++;
    const opponents = chosen.map((i) => order[i]);
    if (mode !== 'featured') mix(opponents, rng);
    const base = Array(size).fill(-1);
    base[9] = me;
    const free = Array.from({ length: size }, (_, i) => i).filter((i) => i !== 9);
    if (opponents.length < free.length && mode !== 'featured') mix(free, rng);
    opponents.forEach((t, i) => (base[free[i]] = t));
    return {
      base,
      opponents,
      bins,
      shortage,
      extra,
      empty: size - 1 - opponents.length,
      ...dimensions(size),
    };
  }
  function place(group, table) {
    const ids = group.base.slice();
    if (!Number.isInteger(table) || table < 0 || table >= ids.length) table = 9;
    [ids[9], ids[table]] = [ids[table], ids[9]];
    const spots = new Map();
    ids.forEach((id, i) => {
      if (id >= 0) spots.set(id, i);
    });
    return { ...group, table, ids, spots };
  }
  const api = { clean, dimensions, modes, choose, place };
  root.HallPlan = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
