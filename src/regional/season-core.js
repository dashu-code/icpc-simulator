// Build the room before the renderer caches its sprites. Team 9 is an extra, never a replacement.
const Tour = (() => {
  const index = SeasonBook.catalog,
    regions = {
      'Asia East': '东亚',
      'Asia Pacific': '亚太',
      'Asia West': '西亚',
      Europe: '欧洲',
      'Northern Eurasia': '北欧亚',
      'North America': '北美',
      'Latin America': '拉美',
      'Africa & Arab': '非洲与阿拉伯',
      International: '世界',
    },
    tiers = {
      subregional: '地区 / 预选',
      regional: '区域赛',
      championship: '洲际决赛',
      world: '全球总决赛',
      invite: '邀请赛',
    },
    modes = { sim: '赛制模拟', replay: '提交回放', board: '终榜还原' };
  function seedOf(key) {
    let v = 53127;
    for (let i = 0; i < key.length; i++) v = (Math.imul(v, 31) + key.charCodeAt(i)) >>> 0;
    return v;
  }
  function rand(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let x = a;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  const idOf = () => {
    let k = location.hash.slice(1);
    if (!k)
      try {
        k = localStorage.getItem('icpc-global-last.v2');
      } catch {}
    return index.find((x) => x.id === k) || index.find((x) => x.s === 'chengdu');
  };
  function make(site) {
    const seed = seedOf(site.id),
      r = rand(seed),
      raw = SeasonBook.sources[site.id],
      end = 18000;
    const problems = site.problems.map(([name, color, url], i) => ({
      id: i,
      l: site.numbered ? String(i + 1) : String.fromCharCode(65 + i),
      color,
      name,
      url,
    }));
    let runs = [],
      teams = raw?.teams;
    if (site.mode === 'replay') runs = raw.runs;
    else if (site.mode === 'board') {
      // Only the time of each AC and the number of prior rejections are published.
      raw.cells.forEach((row, idx) =>
        row.forEach(([wrong, ac], p) => {
          const t = idx >= 9 ? idx + 1 : idx,
            anchor = ac ?? 1200 + r() * 16799;
          const span = Math.min(anchor, Math.max(320, wrong * 475) * (1 + r() * 1.4));
          for (let j = 0; j < wrong; j++) {
            let sec = anchor - span * (1 - (j + r() * 0.86) / wrong);
            runs.push([Math.max(0, Math.floor(sec * 1000)), t, p, 'RJ']);
          }
          if (ac != null) runs.push([ac * 1000, t, p, 'AC']);
        }),
      );
    } else {
      teams = FictionClubs.make(site.region, site.size, seed);
      teams.splice(9, 0, ['YOU', '我的队伍', 0, '']);
      const stage = { world: 3, championship: 2, regional: 1, invite: 0.6, subregional: 0 }[site.tier];
      const levels = problems.map((_, i) => i / Math.max(1, problems.length - 1));
      for (let i = levels.length - 1; i > 0; i--) {
        let j = Math.floor(r() * (i + 1));
        [levels[i], levels[j]] = [levels[j], levels[i]];
      }
      for (let p of problems) p.level = 1 + Math.min(4, Math.floor((levels[p.id] + 0.047 * stage) * 4.8));
      teams.forEach((team, t) => {
        if (t === 9) return;
        if (site.local) {
          team[0] = 'S' + String(t < 9 ? t + 1 : t).padStart(2, '0');
          team[1] = site.college;
        }
        const ability = ((r() + r() + r()) / 3) * 0.94 + 0.075 * stage,
          form = t === 1 ? 0.96 : ability;
        const jobs = levels
          .map((x, i) => ({ i, weight: x + 0.076 * stage + 0.07 * r(), priority: x + r() * 0.42 }))
          .sort((a, b) => a.priority - b.priority);
        let sec = 50 + 120 * r();
        const push = (p, v) => {
          if (sec < end) runs.push([Math.floor(sec * 1000), t, p, v]);
        };
        for (const job of jobs) {
          let { i, weight } = job,
            gap = form - weight;
          let need = (440 + 2720 * Math.pow(weight, 1.6)) * (1.15 - 0.58 * form) * (0.7 + r() * 0.87);
          sec += need;
          if (sec >= end) break;
          let ready = r() < 1 / (1 + Math.exp(-(gap + 0.075) * 8));
          if (!ready && r() < 0.57) continue;
          let mistakes = 0;
          while (
            mistakes < 5 &&
            sec < end &&
            (!ready || r() < (0.32 + weight * 0.29 - 0.18 * gap) * 0.84 ** mistakes)
          ) {
            let z = r();
            const v = z < 0.63 ? 'WA' : z < 0.82 ? 'TLE' : z < 0.96 ? 'RE' : 'CE';
            push(i, v);
            mistakes++;
            sec += v === 'CE' ? 34 + 90 * r() : 138 + r() * 535 + 190 * weight;
            if (!ready && r() < 0.39) break;
          }
          if (ready) push(i, 'AC');
          sec += 37 + 115 * r();
        }
      });
    }
    if (site.mode !== 'replay') runs.sort((a, b) => a[0] - b[0]);
    const solved = problems.map(() => new Set());
    for (const [, t, p, v] of runs) if (v === 'AC') solved[p].add(t);
    problems.forEach((p, i) => {
      p.rate = solved[i].size / (teams.length - 1);
      if (!p.level)
        p.level = p.rate >= 0.7 ? 1 : p.rate >= 0.42 ? 2 : p.rate >= 0.16 ? 3 : p.rate >= 0.04 ? 4 : 5;
    });
    let easiest = problems.slice().sort((a, b) => b.rate - a.rate)[0].id;
    return { site, problems, teams, runs, seed, easiest: site.s === 'chengdu' ? 12 : easiest };
  }
  return { make, index, rand, regions, tiers, modes, idOf, seedOf };
})();
let Regional = Tour.make(Tour.idOf());
