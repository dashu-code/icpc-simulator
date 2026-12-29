const { practice, enterFromLobby } = require('./entry-helper.cjs');
const { chromium } = require('playwright'),
  path = require('node:path'),
  { pathToFileURL } = require('node:url'),
  a = require('node:assert/strict');
const base = pathToFileURL(path.resolve('outputs/ICPC-全球赛季.html')).href;
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    p.on('pageerror', (e) => {
      console.log(e.stack);
      errors.push(e.message);
    });
    p.on('console', (x) => x.type() === 'error' && errors.push(x.text()));
    p.on('request', (r) => /^https?:/.test(r.url()) && errors.push('unexpected network'));
    p.setDefaultTimeout(8500);
    const click = (s) => p.locator(s).first().click(),
      esc = () => p.keyboard.press('Escape'),
      text = (s) => p.innerText(s),
      get = () => p.evaluate(() => JSON.parse(localStorage.getItem('icpc-tour.2:' + Regional.site.id))),
      count = (s) => p.locator(s).count(),
      wait = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor(),
      val = (s) => p.inputValue(s);
    const desks = () => p.locator('.seat').evaluateAll((xs) => xs.map((x) => +x.dataset.seat)),
      snap = async (id) => p.screenshot({ path: __dirname + '/qa-' + id + '.png' });
    const switchSite = async (id) => {
      await click('#calendar');
      await p.fill('#siteSearch', id);
      await click(`[data-site="${id}"]`);
      await enterFromLobby(p, id);
      await p.waitForFunction(
        (id) => typeof Regional !== 'undefined' && Regional.site.id === id && document.querySelector('.seat'),
        id,
      );
    };
    const change = async (size, mode) => {
      await click('#hallSetup');
      await click(`[data-hallsize="${size}"]`);
      await click(`[data-distribution="${mode}"]`);
      await click('#hallApply');
    };
    const board = async () => {
      await click('#leaders');
      const rows = await p
        .locator('#tbody tr')
        .evaluateAll((rs) =>
          rs.map((r) =>
            [...r.cells].map((c, i) => (i === 1 && r.id === 'myRow' ? 'my seat' : c.textContent)),
          ),
        );
      await esc();
      return rows;
    };
    const verifyHall = async (size, mode) => {
      let ss = await get();
      a.equal(ss.hall.size, size);
      a.equal(ss.hall.mode, mode);
      const ids = await desks();
      a.equal(ids.length, size);
      a.equal(new Set(ids).size, size);
      a.equal(ids[ss.team.table], 9);
      a.equal(await p.locator('#room').evaluate((c) => c.width), { 12: 600, 24: 888, 48: 1176 }[size]);
    };
    await p.goto(base);
    await practice(p);
    await click('#toggle');
    a.deepEqual(
      await desks(),
      Array.from({ length: 12 }, (_, i) => i),
    );
    await click('#hallSetup');
    await click('[data-hallsize="48"]');
    await click('[data-distribution=high]');
    await esc();
    await verifyHall(12, 'featured');
    await change(48, 'high');
    await verifyHall(48, 'high');
    await click('#squad');
    a.equal(await count('#deskOrder button'), 48);
    await click('[data-size="1"]');
    await click('[data-table="40"]');
    await click('[data-slot="0"]');
    await p.fill('#myName', '玩家');
    await click('#teamApply');
    a.equal((await get()).team.table, 40);
    a.match(await text('#chair'), /41 号桌.*左侧/);
    await click('#discuss');
    await wait('#modalHeading', '我的笔记');
    await esc();
    await click('#action');
    a.ok(await p.isHidden('#mateInspect'));
    await p.fill('#code', 'if(l>cur || r>best){++ans;best=max(best,r);cur=best;}');
    await click('#sampleBtn');
    await wait('#console', '2 / 2');
    await click('#squad');
    await click('[data-size="2"]');
    await click('[data-partner="2"]');
    await p.selectOption('[data-preset="2"]', '新手');
    await click('#teamApply');
    a.equal((await get()).team.partner, 2);
    await click('#mateInspect');
    await wait('#modal', '2 组都通过了');
    await esc();
    await click('#squad');
    await click('[data-size="3"]');
    await p.selectOption('[data-preset="0"]', '全能');
    await click('#teamApply');
    await click('#mateInspect');
    await wait('#modal', '最多检查 80 组');
    await wait('#modal', '期望');
    await click('[data-helper="2"]');
    await wait('#modal', '2 组都通过了');
    await esc();
    await click('#action');
    await click('#problems');
    await click('[data-pick="3"]');
    await p.fill('#notes', '考场切换：第一份笔记');
    for (let i = 0; i < 4; i++) await click('#workStep');
    await click('#sendPlan');
    await wait('#flash', 'Accepted');
    await wait('#flash', '送达');
    await p.waitForTimeout(2500);
    await click('#runners');
    await wait('#modal', '41 号桌 · D 题');
    await esc();
    a.equal(await text('#solved'), '1');
    const prev = await get(),
      ranks = await board();
    a.equal(ranks.length, 329);
    console.log(
      'PASS solo, duo, trio, C assistance levels, 8-column real runner delivered to farthest table 41',
    );
    for (const [size, mode] of [
      [24, 'mid'],
      [48, 'low'],
      [12, 'uniform'],
      [24, 'bimodal'],
      [48, 'normal'],
      [48, 'random'],
    ]) {
      await change(size, mode);
      await verifyHall(size, mode);
      const now = await get();
      for (const key of ['time', 'records', 'plans', 'src', 'nick']) a.deepEqual(now[key], prev[key]);
      a.deepEqual(await board(), ranks);
    }
    const ids = await desks();
    await click('#hallSetup');
    await click('#shuffleHall');
    await click('#onlyRoom');
    await click('#hallApply');
    a.notDeepEqual(await desks(), ids);
    a.equal((await get()).hall.local, true);
    const cur = await desks();
    let isLocal = async (s) =>
      (await p.locator(s).evaluateAll((xs) => xs.map((x) => +x.dataset.t))).every((id) => cur.includes(id));
    a.ok(await isLocal('#feed .line'));
    await click('#history');
    a.equal(await val('#what'), 'room');
    a.ok(await isLocal('#loglist .line'));
    await esc();
    await click('#feedScope');
    a.equal((await get()).hall.local, false);
    await click('.seat:not(.me)');
    await wait('#modal', '本教室');
    await esc();
    await p.reload();
    await enterFromLobby(p, 'chengdu-2026', 'resume');
    a.deepEqual(await desks(), cur);
    a.equal((await get()).plans[3].note, '考场切换：第一份笔记');
    console.log(
      'PASS all room sizes and distributions, cancel/shuffle, replay unchanged, feed & history, per-site persistence',
    );
    await click('#demo');
    await p.waitForTimeout(350);
    a.deepEqual(await desks(), cur);
    await click('#demo');
    a.equal((await get()).time, prev.time);
    a.equal(await text('#solved'), '1');
    a.deepEqual(await desks(), cur);
    await switchSite('tajikistan-2026');
    await click('#toggle');
    a.equal(await count('.seat'), 15);
    await click('#hallSetup');
    await click('[data-distribution=high]');
    await wait('#seatNotice', '补入');
    await click('#fillSeats');
    await wait('#seatNotice', '留空');
    await click('#hallApply');
    a.ok((await count('.seat')) <= 5);
    await click('#squad');
    await click('[data-table="47"]');
    await click('#teamApply');
    a.match(await text('#chair'), /48 号桌/);
    await snap('sparse');
    await click('#reset');
    await click('[data-act=zero]');
    await click('#toggle');
    a.equal((await get()).hall.size, 48);
    a.equal((await get()).team.table, 47);
    await switchSite('pakistan-2025');
    await click('#toggle');
    await click('#problems');
    a.equal(await text('[data-pick="0"] .orb b'), '1');
    a.equal(await count('.paperItem'), 12);
    await click('[data-pick="0"]');
    await wait('#modalHeading', 'FFT');
    await p.fill('#notes', '数字题号');
    await esc();
    await switchSite('wf-2026');
    await click('#toggle');
    a.match(await text('.passHead span'), /赛前模拟 · 2027/);
    await change(24, 'normal');
    await click('#problems');
    await click('[data-pick="2"]');
    await p.fill('#notes', '迪拜 · 另一份笔记');
    await click('#workStep');
    await esc();
    await switchSite('wf-2025');
    await click('#toggle');
    await wait('.passHead span', '终榜还原');
    await click('#leaders');
    a.ok((await count('#tbody tr')) > 100);
    await esc();
    await switchSite('wf-2026');
    a.equal((await get()).plans[2].note, '迪拜 · 另一份笔记');
    a.ok((await get()).plans[2].ready);
    await switchSite('chengdu-2026');
    a.deepEqual(await desks(), cur);
    a.deepEqual(await board(), ranks);
    a.equal((await get()).time, prev.time);
    a.equal((await get()).src, prev.src);
    a.equal((await get()).plans[3].note, '考场切换：第一份笔记');
    console.log(
      'PASS walkthrough isolation, sparse field, numeric problems, World Finals, cross-site restoration',
    );
    const task = await p.evaluate(
      () =>
        Regional.problems.find(
          (q) =>
            q.id !== 12 &&
            q.id !== 3 &&
            Tour.rand((Regional.seed + Math.imul(q.id + 1, 7597)) >>> 0)() >
              0.01 * Math.max(8, 75 - 15 * q.level + 7),
        )?.id,
    );
    a.ok(Number.isInteger(task));
    await click('#problems');
    await click(`[data-pick="${task}"]`);
    await click('[data-person="2"]');
    await click('#workStep');
    await click('#workStep');
    await click('[data-person="2"]');
    await click('#workStep');
    await click('#sendPlan');
    await wait('#flash', /WA|RE|TLE/);
    await click('#action');
    await wait('#modal', '调试');
    await click('#workStep');
    await click('#workStep');
    await click('#sendPlan');
    await p.waitForFunction(() => document.querySelector('#flash').innerText.match(/Accepted|WA|TLE|RE/));
    let record = (await get()).records.filter((x) => x.p === task);
    a.equal(record.length, 2);
    console.log(
      'PASS strategy submission failed & re-attempted',
      record.map((x) => x.v),
    );
    a.deepEqual(errors, []);
  } catch (e) {
    await b
      .contexts()[0]
      ?.pages()[0]
      ?.screenshot({ path: __dirname + '/qa-hall-failure.png' })
      .catch(() => {});
    throw e;
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
