const { practice, enterFromLobby } = require('./entry-helper.cjs');
const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('fs'),
  url = require('url'),
  path = require('path'),
  { execFileSync } = require('child_process');
const dst = url.pathToFileURL(path.resolve('outputs/ICPC-全球赛季.html')).href,
  judge = require('../judge.js');
const key = 'icpc-tour.2:chengdu-2026';
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const errors = [];
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 }, acceptDownloads: true });
    p.on('pageerror', (err) => {
      console.log(err.stack);
      errors.push(err.message);
    });
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text());
    });
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push('unexpected online request ' + r.url());
    });
    p.setDefaultTimeout(5200);
    await p.addInitScript((k) => {
      let src = sessionStorage.getItem('fixture');
      if (src) {
        localStorage.setItem(k, src);
        sessionStorage.removeItem('fixture');
      }
    }, key);
    await p.goto(dst);
    await practice(p);
    const tap = (s) => p.locator(s).first().click(),
      fill = (s, t) => p.locator(s).fill(t),
      val = (s) => p.inputValue(s),
      text = (s) => p.locator(s).first().innerText(),
      wait = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor({ state: 'visible' }),
      img = (name) => p.screenshot({ path: path.join(__dirname, 'play-' + name + '.png') }),
      get = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key),
      set = async (extras) => {
        await p.evaluate(
          ({ k, extra }) => {
            const o = JSON.parse(localStorage.getItem(k));
            Object.assign(o, extra);
            sessionStorage.setItem('fixture', JSON.stringify(o));
          },
          { k: key, extra: extras },
        );
        await p.reload();
        await enterFromLobby(p, 'chengdu-2026', 'resume');
      };
    assert.equal(await p.locator('.seat').count(), 12);
    await tap('#toggle');
    await tap('#nickname');
    await fill('#alias', '橘子');
    await p.press('#alias', 'Enter');
    assert.equal(await text('#nick'), '橘子');
    assert.match(await text('.me'), /橘子/);
    await tap('#lens');
    await p.waitForTimeout(1120);
    await wait('#myLabel', '橘子');
    await tap('.me');
    assert(await p.isVisible('#code'));
    assert(await p.isVisible('#smallroom'));
    await tap('#submit');
    await wait('#console', '暂停');
    await tap('#syntax');
    await wait('#modal', '小子集');
    await p.keyboard.press('Escape');
    await fill('#code', 'if (l>cur) ans += 1;');
    const previous = await get();
    await p.reload();
    await enterFromLobby(p, 'chengdu-2026', 'resume');
    await wait('#phase', '暂停');
    assert.equal(await text('#nick'), '橘子');
    await tap('#action');
    assert.equal(await val('#code'), previous.src);
    await tap('#demo');
    await p.waitForTimeout(590);
    await tap('#toggle');
    let t = await text('#elapsed');
    await p.waitForTimeout(805);
    assert.equal(await text('#elapsed'), t);
    await tap('#toggle');
    await p.locator('#code').waitFor({ state: 'visible', timeout: 7500 });
    await p.waitForTimeout(710);
    await tap('#action');
    assert.equal(await val('#code'), previous.src);
    assert.equal((await get()).records.length, 0);
    console.log('OK identity, seat, persistence, demo pause + interrupted handoff preserves code');
    await p.selectOption('#rate', '1');
    await fill('#code', judge.flawed);
    await tap('#sampleBtn');
    await wait('#console', '期望 2');
    assert.equal((await get()).records.length, 0);
    await tap('#submit');
    await wait('#console', 'WA');
    await img('wrong');
    assert.equal(await text('#penalty'), '0');
    await fill('#code', 'ans ++');
    await tap('#submit');
    await wait('#console', 'CE');
    assert.equal(await text('#penalty'), '0');
    await tap('#discuss');
    await wait('#modal', '1 / 3');
    await tap('[data-act=nextHint]');
    await wait('#modal', '2 / 3');
    await tap('[data-act=nextHint]');
    await wait('#modal', '3 / 3');
    await tap('summary');
    await tap('[data-act=useHint]');
    assert.equal(await val('#code'), judge.solution);
    await p.press('#code', 'Control+Enter');
    await wait('#console', '2 / 2');
    const got = p.waitForEvent('download');
    await tap('#export');
    const file = await got;
    assert.equal(file.suggestedFilename(), 'M-Minimum-Records.c');
    const cpath = path.join(__dirname, file.suggestedFilename());
    await file.saveAs(cpath);
    assert.equal(fs.readFileSync(cpath, 'utf8').replace(/\r/g, ''), judge.cfile(judge.solution));
    const exe = path.join(__dirname, 'test-export.exe');
    execFileSync('gcc', ['-std=c11', cpath, '-o', exe]);
    assert.deepEqual(
      execFileSync(exe, { input: (await text('#sampleIn')) + '\n', encoding: 'utf8' })
        .trim()
        .split(/\s+/),
      ['2', '4'],
    );
    await tap('#submit');
    await wait('#console', 'Judging');
    assert(await p.isDisabled('#toggle'));
    await wait('#flash', 'Accepted');
    assert.equal(await text('#solved'), '1');
    assert(!(await p.isVisible('#desk')));
    const mine = await get();
    assert.deepEqual(
      mine.records.map((r) => r.v),
      ['WA', 'CE', 'AC'],
    );
    assert.equal(+(await text('#penalty')), Math.floor(mine.records[2].t / 60) + 20);
    assert.match(await text('#rank'), /^#\d+/);
    await wait('#flash', '送达');
    await p.waitForTimeout(815);
    await img('won');
    await tap('#action');
    await wait('#modalHeading', '复盘');
    assert.equal(await p.locator('#modal .line').count(), 3);
    await tap('#modal summary');
    assert.equal(await text('#modal details pre'), judge.solution);
    const exported = p.waitForEvent('download');
    await tap('[data-act=exportMine]');
    const secondPath = await (await exported).path();
    assert.equal(fs.readFileSync(secondPath, 'utf8'), fs.readFileSync(cpath, 'utf8'));
    await tap('[data-act=board]');
    assert.equal(await p.locator('#tbody tr').count(), 329);
    await fill('#search', '橘子');
    assert.equal(await p.locator('#tbody tr').count(), 1);
    await fill('#search', 'A41');
    await wait('#tbody', '浙江大学');
    await tap('[data-act=locate]');
    await img('rank');
    await tap('#myRow button');
    await wait('#modalHeading', '橘子');
    await p.keyboard.press('Escape');
    await tap('#history');
    await p.selectOption('#what', 'me');
    assert.equal(await p.locator('#loglist .line').count(), 3);
    await p.keyboard.press('Escape');
    await p.reload();
    await enterFromLobby(p, 'chengdu-2026', 'resume');
    await wait('#phase', '暂停');
    assert.equal(await text('#solved'), '1');
    console.log(
      'OK samples, WA/CE/AC, +20 penalty, GCC export, celebration, review, leaderboard, filter and restore',
    );
    await tap('#reset');
    await tap('[data-act=zero]');
    await tap('#toggle');
    assert.equal(await text('#nick'), '橘子');
    await wait('#feed', '等待');
    await tap('#next');
    assert.equal(await text('#elapsed'), '00:05:08');
    await wait('#feed', '上海大学');
    await tap('#next');
    await tap('#next');
    assert.equal(await text('#elapsed'), '00:06:30');
    await wait('#feed', '浙江大学');
    await tap('[data-seat="10"]');
    await wait('#modal', '第 1 名');
    await p.keyboard.press('Escape');
    await tap('#reset');
    await tap('[data-act=cut]');
    await tap('#toggle');
    await wait('#progressM', '14 / 328');
    console.log('OK reset, first actual WA/first AC/early board');
    await set({ time: 14439, speed: 1, records: [], src: judge.solution });
    await wait('#progressM', '封榜');
    await wait('#feed', '?');
    await tap('#toggle');
    await tap('#action');
    await tap('#submit');
    await wait('#flash', 'Accepted');
    await wait('#progressM', '你已通过');
    await tap('#history');
    let late = await p
      .locator('#loglist .line')
      .evaluateAll((nodes) =>
        nodes
          .filter((e) => e.querySelector('time').innerText.startsWith('04:'))
          .map((e) => [e.dataset.t, e.querySelector('.ver').innerText]),
      );
    assert(late.some((r) => r[0] === '9' && r[1] === 'AC'));
    assert(late.every(([id, v]) => id === '9' || v === '?'));
    await tap('#more');
    assert.equal(await p.locator('#loglist .line').count(), 150);
    await p.keyboard.press('Escape');
    await tap('#toggle');
    await set({ time: 17999, speed: 10 });
    await tap('#toggle');
    await wait('#phase', '比赛结束');
    await wait('#progressM', '292 / 328');
    assert.equal(await p.locator('#feed .vwait').count(), 0);
    await img('end');
    await tap('#leaders');
    assert.equal(await p.locator('#tbody tr').count(), 329);
    assert.equal(await p.locator('#tbody tr:first-child .mini').count(), 11);
    await p.keyboard.press('Escape');
    await tap('#original');
    assert.equal(await p.locator('#modal a').count(), 3);
    console.log('OK freeze, private submission, public reveal, max 11 solved and provenance');
    assert.deepEqual(errors, []);
    console.log('ALL MANUAL PATHS PASS, no console errors or network needed');
  } catch (e) {
    for (const p of b.contexts().flatMap((c) => c.pages())) {
      await p.screenshot({ path: path.join(__dirname, 'failure.png') }).catch(() => {});
    }
    throw e;
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
