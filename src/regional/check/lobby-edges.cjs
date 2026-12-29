const { chromium } = require('playwright'),
  path = require('node:path'),
  { pathToFileURL } = require('node:url'),
  a = require('node:assert/strict');
const { signup, enterFromLobby } = require('./entry-helper.cjs'),
  base = pathToFileURL(path.resolve('outputs/ICPC-全球赛季.html')).href;
const errors = [];
function watch(p) {
  p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => {
    errors.push(e.stack);
    console.log(e.stack);
  });
  p.on('console', (e) => e.type() === 'error' && errors.push(e.text()));
  p.on('request', (r) => /^https?:/.test(r.url()) && errors.push('a network request: ' + r.url()));
}
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
    watch(p);
    await p.goto(base + '#chengdu-2026');
    a.ok(await p.isVisible('#registration'));
    const oldKey = 'icpc-tour.2:chengdu-2026';
    const old = {
      time: 999.5,
      nick: '小赵',
      speed: 3,
      pick: 12,
      src: '// 旧代码',
      records: [{ team: 9, p: 1, t: 280, v: 'AC' }],
      plans: { 1: { note: '旧笔记' } },
      team: { table: 19, count: 2, seat: 2, partner: 0 },
      hall: { size: 24, mode: 'normal' },
    };
    await p.evaluate(
      ([k, v]) => {
        localStorage.setItem(k, JSON.stringify(v));
        localStorage.setItem('icpc-tour.profile', JSON.stringify({ nick: v.nick }));
        localStorage.setItem('icpc-tour.2:shanghai-2026', '{"time":0,"records":[]}');
        localStorage.setItem('icpc-passport.1', 'not-json');
        localStorage.setItem(
          'icpc-path.1:北京航空航天大学:campus-cup',
          JSON.stringify({ ...v, time: 18000, records: [{ team: 9, p: 32, t: 1, v: 'AC' }] }),
        );
      },
      [oldKey, old],
    );
    await p.reload();
    a.ok(await p.isVisible('#registration'));
    a.equal(await p.inputValue('#playerName'), old.nick);
    await signup(p, old.nick);
    a.equal(await p.inputValue('#beginFrom'), 'resume');
    a.equal(await p.locator('#arena').isHidden(), true);
    await p.click('[data-filter=old]');
    a.equal(await p.locator('[data-practice]').count(), 1);
    await p.click('#depart');
    a.match(await p.innerText('#phase'), /暂停/);
    a.equal(await p.innerText('#elapsed'), '00:16:39');
    a.equal(await p.innerText('#solved'), '1');
    a.match(await p.innerText('#chair'), /20 号桌.*右侧/);
    await p.click('#action');
    a.equal(await p.inputValue('#code'), old.src);
    await p.click('#backLobby');
    await p.click('[data-path=career]');
    a.equal(await p.innerText('#stageCount'), '0 / 5 关');
    await p.reload();
    a.equal(await p.evaluate(() => Regional.site.id), 'campus-cup');
    await p.click('#depart');
    await p.locator('#enterMatch').waitFor({ state: 'visible' });
    a.ok(await p.isHidden('#arena'));
    await p.click('#cancelTrip');
    await p.close();
    console.log(
      'PASS authentic legacy save fields, corrupt saves rejected, site links do not bypass first registration, reduced motion still waits for confirmation',
    );
    const q = await b.newPage({ viewport: { width: 360, height: 720 }, isMobile: true, hasTouch: true });
    watch(q);
    await q.goto(base);
    await q.fill('#schoolName', 'BUAA');
    await q.tap('[data-uni="0"]');
    a.equal(await q.inputValue('#baseCity'), '北京');
    await q.fill('#schoolName', 'X'.repeat(44));
    await q.fill('#baseCity', 'Y'.repeat(22));
    await q.fill('#playerName', 'Nickname');
    await q.tap('#register');
    const checkWidth = async () => {
      let d = await q.evaluate(() => [window.innerWidth, document.documentElement.scrollWidth]);
      a.deepEqual(d, [360, 360]);
    };
    await checkWidth();
    await q.tap('[data-path=practice]');
    await q.tap('[data-filter=any]');
    await checkWidth();
    await q.fill('#quickFind', 'gran-premio-mexico-repechaje');
    await q.locator('[data-practice]').first().tap();
    await checkWidth();
    await q.tap('#depart');
    await q.tap('#skipTravel');
    await checkWidth();
    await q.screenshot({ path: __dirname + '/qa-narrow-arrive.png' });
    await q.tap('#enterMatch');
    await checkWidth();
    await q.tap('#backLobby');
    await q.close();
    console.log('PASS 360px touch phone, long custom school, city, country destination and nickname');
    const t = await b.newPage({ viewport: { width: 1000, height: 760 } });
    watch(t);
    await t.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('storage blocked for test');
        },
      });
    });
    await t.goto(base);
    await signup(t);
    await enterFromLobby(t, 'campus-cup', 'zero');
    await t.click('#toggle');
    await t.click('#next');
    let saved = await t.innerText('#elapsed');
    await t.click('#backLobby');
    a.equal(await t.inputValue('#beginFrom'), 'resume');
    await t.click('#depart');
    a.equal(await t.innerText('#elapsed'), saved);
    a.match(await t.innerText('#phase'), /存储不可用/);
    await t.click('#backLobby');
    await t.click('[data-path=practice]');
    await t.click('#browseAll');
    a.ok(await t.isVisible('#siteGrid'));
    await t.close();
    console.log('PASS blocked storage: session-only save and restoration');
    a.deepEqual(errors, []);
  } catch (e) {
    for (const p of b.contexts().flatMap((c) => c.pages()))
      await p.screenshot({ path: __dirname + '/qa-edge-error.png' }).catch(() => {});
    throw e;
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
