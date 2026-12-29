const { practice, enterFromLobby } = require('./entry-helper.cjs');
const { chromium } = require('playwright'),
  path = require('node:path'),
  { pathToFileURL } = require('node:url'),
  a = require('node:assert/strict');
const base = pathToFileURL(path.resolve('outputs/ICPC-全球赛季.html')).href;
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } }),
      p = await ctx.newPage();
    let errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (x) => x.type() === 'error' && errors.push(x.text()));
    p.on('request', (r) => /^https?:/.test(r.url()) && errors.push('unexpected network'));
    await p.goto(base);
    await practice(p);
    await p.click('#toggle');
    const info = await p.evaluate(() => {
      const check = (y, x) => {
        if (!y) throw Error(x);
      };
      let titles = 0,
        total = 0,
        replays = 0,
        venues = new Set(),
        types = {},
        year = 0;
      for (const s of Tour.index) {
        let id = s.id;
        check(!venues.has(id), id + ' duplicate');
        venues.add(id);
        types[s.mode] = (types[s.mode] || 0) + 1;
        year += !['past', 'future', 'pending'].includes(s.extra);
        const { teams, problems, runs, seed } = Tour.make(s),
          n = teams.length,
          k = problems.length;
        check(n === s.size + 1 && teams[9][0] === 'YOU' && k > 0 && k <= 26, id + ' size');
        check(
          problems.every(
            (q) =>
              q.l &&
              /^#[0-9a-f]{6}$/i.test(q.color) &&
              q.level >= 1 &&
              q.level <= 5 &&
              q.rate >= 0 &&
              q.rate <= 1,
          ),
          id + ' invalid problem',
        );
        check(
          runs.every(
            ([ms, t, i, v], j) =>
              ms >= 0 &&
              ms <= 18000000 &&
              t !== 9 &&
              teams[t] &&
              problems[i] &&
              v &&
              (!j || ms >= runs[j - 1][0]),
          ),
          id + ' invalid run',
        );
        total += k;
        titles += problems.filter((q) => q.name).length;
        if (s.mode === 'replay') replays += runs.length;
        const runs2 = runs.map(([ms, team, p, v]) => ({ t: ms / 1000, team, p, v })),
          scores = ContestScore.snapshot(runs2, 18000, n, k);
        check(scores.teams[9].solved === 0 && scores.order.length === n, id + ' player');
        if (s.mode === 'board') {
          const ref = SeasonBook.sources[s.id];
          for (let i = 0; i < n - 1; i++) {
            const r = ref.cells[i],
              u = scores.teams[i >= 9 ? i + 1 : i];
            check(
              u.solved === r.filter((x) => x[1] != null).length &&
                u.penalty ===
                  r.reduce((sum, [w, t]) => sum + (t == null ? 0 : Math.floor(t / 60) + 20 * w), 0),
              id + ' penalty ' + i,
            );
          }
        }
        const order = scores.order.filter((i) => i !== 9);
        for (let size of [12, 24, 48])
          for (let mode of Object.keys(HallPlan.modes)) {
            const layout = HallPlan.place(HallPlan.choose(order, { size, mode }, seed, Tour.rand), size - 1);
            check(
              layout.spots.size === Math.min(size, n) && layout.spots.get(9) === size - 1,
              id + ' hall ' + size + mode,
            );
          }
      }
      return { titles, total, replays, year, venues: venues.size, types };
    });
    console.log(info);
    a.equal(info.venues, 138);
    a.equal(info.year, 129);
    a.equal(info.replays, 64189);
    await p.click('#calendar');
    a.equal(await p.locator('[data-site]').count(), 129);
    await p.click('[data-leveltab=world]');
    a.equal(await p.locator('[data-site]').count(), 2);
    await p.click('[data-leveltab=pending]');
    a.equal(await p.locator('[data-site]').count(), 7);
    await p.keyboard.press('Escape');
    const ids = await p.evaluate(() => Tour.index.map((s) => s.id));
    await p.click('#hallSetup');
    await p.click('[data-hallsize="48"]');
    await p.click('[data-distribution=normal]');
    await p.click('#hallApply');
    await p.click('#squad');
    await p.click('[data-table="47"]');
    await p.click('#teamApply');
    await p.click('#returnLobby');
    // Exercise actual inline scripts and canvas for every site, including numeric and long labels.
    for (let i = 0; i < ids.length; i += 4) {
      await Promise.all(
        ids.slice(i, i + 4).map(async (id) => {
          const t = await p.context().newPage();
          t.on('pageerror', (err) => errors.push(id + ':' + err.message));
          t.on('console', (x) => x.type() === 'error' && errors.push(id + ':' + x.text()));
          await t.goto(base + '#' + id);
          await enterFromLobby(t, id);
          await t.waitForFunction(() => document.getElementById('currentOrb').naturalWidth > 0);
          const out = await t.evaluate(() => ({
            id: Regional.site.id,
            seen: document.querySelectorAll('#desks .seat').length,
            expected: Math.min(48, Regional.teams.length),
            w: document.querySelector('#room').width,
            ready:
              document.querySelector('#currentOrb').naturalWidth > 0 &&
              Array.from(document.querySelectorAll('img[src]')).every((img) => img.naturalWidth > 0),
            team: document.querySelector('.seat.me')?.dataset.seat,
            full: document.body.scrollWidth <= innerWidth,
          }));
          a.equal(out.id, id);
          a.equal(out.team, '9');
          a.equal(out.seen, out.expected, id);
          a.equal(out.w, 1176, id);
          a.ok(out.ready && out.full, JSON.stringify(out));
          await t.close();
        }),
      );
    }
    a.deepEqual(errors, []);
    console.log(
      'PASS 138 individual HTML loads, all 3312 room selections, final-board penalties, sizes and calendar categories',
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
