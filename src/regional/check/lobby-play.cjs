const { chromium } = require('playwright'),
  path = require('node:path'),
  { pathToFileURL } = require('node:url'),
  a = require('node:assert/strict');
const { signup, enterFromLobby } = require('./entry-helper.cjs'),
  base = pathToFileURL(path.resolve('outputs/ICPC-全球赛季.html')).href;
const profile = 'icpc-passport.1',
  practice = 'icpc-tour.2:',
  career = 'icpc-path.1:北京航空航天大学:',
  campus = career + 'campus-cup',
  cd = practice + 'chengdu-2026';
const errors = [];
function watch(p) {
  p.setDefaultTimeout(12000);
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
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
    watch(p);
    const tap = (s) => p.locator(s).first().click(),
      text = (s) => p.locator(s).first().innerText(),
      val = (s) => p.inputValue(s),
      get = (k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), k),
      fill = (s, v) => p.fill(s, v),
      esc = () => p.keyboard.press('Escape'),
      fixtures = () =>
        p.evaluate(() => Object.keys(localStorage).filter((k) => /icpc-(tour\.2|path\.1):/.test(k))),
      site = () => p.evaluate(() => Regional.site.id),
      shot = (s) => p.screenshot({ path: path.join(__dirname, 'qa-lobby-' + s + '.png') }),
      noRun = async () => {
        a.ok(await p.isHidden('#arena'));
        a.deepEqual(await fixtures(), []);
      };
    await p.goto(base);
    await p.waitForTimeout(1300);
    a.ok(await p.isVisible('#registration'));
    await p.keyboard.press('Space');
    await esc();
    await noRun();
    await p.reload();
    await noRun();
    await tap('#register');
    a.ok(await p.isVisible('#registration'));
    await fill('#schoolName', 'BUAA');
    await p.press('#schoolName', 'ArrowDown');
    await p.press('#schoolName', 'Enter');
    a.equal(await val('#schoolName'), '北京航空航天大学');
    a.equal(await val('#baseCity'), '北京');
    await fill('#playerName', '   ');
    await tap('#register');
    a.ok(await p.isVisible('#registration'));
    await fill('#playerName', '星云');
    await tap('#register');
    a.equal(await text('#idName'), '星云');
    a.equal(await text('#idSchool'), '北京航空航天大学');
    a.equal(await text('#stageCount'), '0 / 5 关');
    a.equal(await site(), 'campus-cup');
    await noRun();
    await tap('#passportEdit');
    await fill('#schoolName', '换一个');
    await fill('#baseCity', '成都');
    await tap('#cancelPassport');
    a.equal((await get(profile)).city, '北京');
    await tap('#pathDetail');
    a.match(await text('#modal'), /不是官方/);
    await esc();
    for (let i = 1; i <= 4; i++) {
      await tap(`[data-stage="${i}"]`);
      a.ok(await p.isDisabled('#depart'));
      a.ok(await p.isVisible('#tryStage'));
    }
    await tap('[data-stage="2"]');
    a.equal(await p.locator('#roundOptions option').count(), 7);
    await p.selectOption('#roundOptions', 'shanghai-2026');
    a.equal(await site(), 'shanghai-2026');
    await tap('#tryStage');
    a.equal(await site(), 'shanghai-2026');
    a.equal(await p.getAttribute('[data-path=practice]', 'aria-pressed'), 'true');
    await noRun();
    await tap('[data-path=career]');
    a.equal(await site(), 'campus-cup');
    await p.reload();
    a.ok(await p.isVisible('#lobby'));
    await noRun();
    console.log(
      'PASS first run, keyboard, nickname validity, route locks, preview -> practice, reload with no contest save',
    );
    await tap('#beforeHall');
    await tap('[data-hallsize="24"]');
    await tap('[data-distribution="normal"]');
    await tap('#hallApply');
    await tap('#beforeTeam');
    await tap('[data-size="2"]');
    await tap('[data-partner="2"]');
    await fill('#teamName', '星云队');
    await fill('[data-friend="2"]', '阿橙');
    await p.selectOption('[data-preset="2"]', '全能');
    await tap('[data-table="22"]');
    await tap('[data-slot="2"]');
    await tap('#teamApply');
    a.match(await text('#squadDetail'), /双人.*23 号桌.*右侧/);
    a.match(await text('#hallDetail'), /24 桌.*正态/);
    await p.reload();
    a.match(await text('#squadDetail'), /双人.*23 号桌.*右侧/);
    await tap('#depart');
    a.ok(await p.isVisible('#travelPage'));
    a.ok(await p.isHidden('#enterMatch'));
    await tap('#cancelTrip');
    await noRun();
    await tap('#depart');
    await tap('#skipTravel');
    await p.waitForTimeout(1080);
    await noRun();
    a.match(await text('#seatInfo'), /星云.*北京航空航天大学.*23 号桌.*右侧/);
    await tap('#enterMatch');
    a.ok(await p.isVisible('#arena'));
    a.ok((await get(campus)).time < 1);
    await tap('#toggle');
    a.equal(await text('#badgeSchool'), '北京航空航天大学');
    a.equal(await text('#nick'), '星云');
    a.match(await text('#chair'), /23 号桌.*右侧/);
    a.equal(await p.locator('.seat').count(), 24);
    a.equal((await get(campus)).team.mates[1].check, 5);
    a.equal((await get(campus)).team.mates[1].name, '阿橙');
    a.equal(
      await p.evaluate(() => Regional.teams.filter((_, i) => i !== 9).every((x) => x[1] === '北京航空航天大学')),
      true,
    );
    await tap('#leaders');
    await fill('#search', '星云队');
    a.equal(await p.locator('#tbody tr').count(), 1);
    await tap('[data-act=close]');
    a.ok(await p.isHidden('#modal'));
    await shot('campus');
    await tap('#reset');
    await tap('#turnIn');
    a.match(await text('#modalHeading'), /未达标/);
    await tap('#nextRound');
    a.equal(await text('#stageCount'), '0 / 5 关');
    a.equal(await val('#beginFrom'), 'zero');
    await tap('#depart');
    await tap('#skipTravel');
    await tap('#enterMatch');
    a.ok(await p.isVisible('#replaceRun'));
    await esc();
    await tap('#cancelTrip');
    a.equal((await get(campus)).time, 18000);
    await tap('#depart');
    await tap('#skipTravel');
    await tap('#enterMatch');
    await tap('#replaceRun');
    await tap('#toggle');
    a.ok((await get(campus)).time < 5);
    console.log(
      'PASS team, ability, desk and hall persisted across reload, campus roster, cancel, retry and overwrite confirmation',
    );
    const solve = async (goal) => {
      let iterations = 0;
      while (+(await text('#solved')) < goal) {
        a.ok(++iterations <= goal + 5, 'too many attempts');
        await tap('#problems');
        await p.selectOption('#sortP', 'rate');
        let item = p.locator('.paperItem:not(.won)').first();
        await item.click();
        let k = 0;
        while (await p.isVisible('#workStep')) {
          a.ok(++k <= 4);
          await tap('#workStep');
        }
        await tap('#sendPlan');
        await p.waitForFunction(() => !document.querySelector('#toggle').disabled);
      }
    };
    await solve(1);
    await tap('#backLobby');
    a.equal(await text('#stageCount'), '0 / 5 关');
    a.equal(await val('#beginFrom'), 'resume');
    a.ok((await get(campus)).time < 18000);
    await tap('#depart');
    a.equal(await text('#solved'), '1');
    a.match(await text('#phase'), /暂停/);
    await tap('#reset');
    await tap('#turnIn');
    a.match(await text('#modalHeading'), /晋级成功/);
    await shot('won');
    await tap('#nextRound');
    a.equal(await text('#stageCount'), '1 / 5 关');
    a.equal(await text('#earned'), '已获 1 枚气球');
    a.equal(await site(), 'asia-east-online-1-2026');
    await tap('[data-stage="0"]');
    await tap('#depart');
    a.match(await text('#modalHeading'), /已通过/);
    await esc();
    await tap('[data-stage="1"]');
    await p.selectOption('#roundOptions', 'asia-east-online-2-2026');
    a.match(await text('#routeTitle'), /校内机房/);
    a.equal(await val('#beginFrom'), 'zero');
    await enterFromLobby(p, 'asia-east-online-2-2026');
    await tap('#toggle');
    await tap('#backLobby');
    a.equal(await val('#beginFrom'), 'resume');
    a.equal(await get(practice + 'asia-east-online-2-2026'), null);
    console.log(
      'PASS real strategy AC, not unlocked until turn-in, unlocked next stage, completed stage protected and online walk',
    );
    await tap('[data-path=practice]');
    await tap('[data-filter=any]');
    a.equal(await p.locator('[data-practice]').count(), 138);
    a.ok(
      await p.evaluate(() => document.querySelector('#depart').getBoundingClientRect().bottom <= innerHeight),
    );
    await fill('#quickFind', 'NoSuchContestXYZ');
    a.equal(await p.locator('[data-practice]').count(), 0);
    await fill('#quickFind', 'Minimum Records');
    await tap('[data-practice="chengdu-2026"]');
    a.match(await text('#routeTitle'), /北京 → 成都/);
    a.equal(await val('#beginFrom'), 'zero');
    await tap('[data-vehicle="rail"]');
    a.equal(await p.getAttribute('[data-vehicle=rail]', 'aria-pressed'), 'true');
    await tap('#depart');
    await tap('#skipTravel');
    a.equal(await get(cd), null);
    await tap('#enterMatch');
    await tap('#toggle');
    await tap('#action');
    await fill('#code', 'if(r>best)best=r;');
    await tap('#returnLobby');
    const before = await get(cd);
    await p.reload();
    a.ok(await p.isVisible('#lobby'));
    await tap('[data-filter=old]');
    a.equal(await p.locator('[data-practice]').count(), 1);
    await tap('[data-practice="chengdu-2026"]');
    a.equal(await val('#beginFrom'), 'resume');
    await tap('#depart');
    a.match(await text('#phase'), /暂停/);
    let time = await text('#elapsed');
    await p.waitForTimeout(800);
    a.equal(await text('#elapsed'), time);
    await tap('#action');
    a.equal(await val('#code'), before.src);
    await tap('#backLobby');
    await p.selectOption('#beginFrom', 'zero');
    await tap('#depart');
    await tap('#skipTravel');
    await tap('#enterMatch');
    await esc();
    await tap('#cancelTrip');
    a.deepEqual(await get(cd), before);
    await tap('#browseAll');
    await p.fill('#siteSearch', 'pakistan-2025');
    await tap('[data-site="pakistan-2025"]');
    a.ok(await p.isHidden('#arena'));
    a.equal(await site(), 'pakistan-2025');
    a.equal(await get(practice + 'pakistan-2025'), null);
    await tap('[data-path=career]');
    a.equal(await site(), 'asia-east-online-2-2026');
    a.equal(await val('#beginFrom'), 'resume');
    a.equal(await text('#stageCount'), '1 / 5 关');
    console.log(
      'PASS practice saved separately, all 138 browsable and filtered, confirm to overwrite, paused resume and draft, no direct start',
    );
    const next = async (i, id, goal) => {
      a.equal(await site(), id);
      a.equal(await text('#stageCount'), `${i} / 5 关`);
      let r = await val('#beginFrom');
      await enterFromLobby(p, id);
      if (r !== 'resume') await tap('#toggle');
      a.equal(await text('#solveGoal'), `目标 ${goal} 题`);
      await solve(goal);
      await tap('#reset');
      await tap('#turnIn');
      a.match(await text('#modalHeading'), i === 4 ? /通关/ : /晋级成功/);
      await tap('#nextRound');
      if (i === 4) {
        a.match(await text('#modalHeading'), /手册/);
        await esc();
      }
      a.equal(await text('#stageCount'), `${i + 1} / 5 关`);
      console.log('PASS real play', id, goal, 'AC');
    };
    await next(1, 'asia-east-online-2-2026', 2);
    await next(2, 'shanghai-2026', 3);
    await next(3, 'aec-2025', 4);
    await next(4, 'wf-2026', 4);
    a.equal(await text('#earned'), '已获 14 枚气球');
    await shot('final');
    await p.reload();
    a.equal(await text('#stageCount'), '5 / 5 关');
    await tap('#passportEdit');
    await fill('#schoolName', '我的模拟学院');
    await fill('#baseCity', '成都');
    await fill('#playerName', '同学');
    await tap('#register');
    a.equal(await text('#stageCount'), '0 / 5 关');
    await tap('[data-path=practice]');
    await tap('[data-practice="chengdu-2026"]');
    a.match(await text('#routeTitle'), /成都校区 → 成都赛场/);
    a.ok(await p.isVisible('[data-vehicle=metro]'));
    a.deepEqual(await get(cd), before);
    await tap('#passportEdit');
    await fill('#schoolName', 'BUAA');
    await tap('[data-uni="0"]');
    await fill('#baseCity', '上海');
    await tap('#register');
    await tap('[data-path=career]');
    a.equal(await text('#stageCount'), '5 / 5 关');
    a.match(await text('#campusHome'), /上海/);
    console.log(
      'PASS full season through five rounds, custom school and campus, switching school and back, achievements restored',
    );
    a.deepEqual(errors, []);
  } catch (e) {
    for (const p of b.contexts().flatMap((c) => c.pages())) {
      await p.screenshot({ path: __dirname + '/qa-lobby-error.png' }).catch(() => {});
      console.error(
        await p
          .locator('body')
          .innerText()
          .then((t) => t.slice(-900))
          .catch(() => ''),
      );
    }
    throw e;
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
