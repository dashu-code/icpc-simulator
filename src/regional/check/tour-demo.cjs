const { practice, enterFromLobby } = require('./entry-helper.cjs');
const { chromium } = require('playwright');
const path = require('path'),
  url = require('url'),
  assert = require('node:assert/strict');
const target = url.pathToFileURL(path.resolve('outputs/ICPC-全球赛季.html')).href;
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  let fails = [];
  try {
    await Promise.all(
      [
        [1440, 900],
        [390, 844],
        [1024, 768],
        [360, 720],
      ].map(async ([width, height]) => {
        const p = await b.newPage({ viewport: { width, height } });
        p.on('pageerror', (e) => {
          console.log('ERR', e.stack);
          fails.push(e.message);
        });
        p.on('console', (m) => m.type() === 'error' && fails.push(m.text()));
        p.setDefaultTimeout(19000);
        await p.goto(target);
        await practice(p);
        const tap = (s) => p.locator(s).click(),
          wait = (s, t) => p.locator(s).filter({ hasText: t }).first().waitFor({ state: 'visible' });
        const shot = async (name) => {
          await p.screenshot({ path: `${__dirname}/demo-${width}-${name}.png` });
          if (name === 'sample' || name === 'wrong') {
            let reading = await p.evaluate(() => {
              let c = document.querySelector('#code'),
                d = document.querySelector('#talk');
              return {
                c: c.clientHeight,
                s: c.scrollHeight,
                y: d.getBoundingClientRect().bottom,
                maxX: document.documentElement.scrollWidth,
              };
            });
            console.log(width, name, reading);
            if (reading.maxX > width || reading.y > height + 1 || reading.c + 1 < reading.s)
              fails.push(`${width} ${name}: ${JSON.stringify(reading)}`);
          }
        };
        await tap('#audio');
        assert.equal(await p.getAttribute('#audio', 'aria-pressed'), 'true');
        await tap('#demo');
        await wait('#phase', '自动演示');
        await p.waitForTimeout(2620);
        await shot('seats');
        await wait('#console', '不符');
        await shot('wrong');
        await wait('#console', '2 / 2 通过');
        await shot('sample');
        await p.waitForFunction(() => document.querySelector('#submit').innerText.includes('判题中'));
        await wait('#flash', 'Accepted');
        await p.waitForTimeout(1800);
        await shot('runner');
        await wait('#flash', '送达');
        await p.waitForTimeout(760);
        await shot('balloon');
        await wait('#phase', '演示完成');
        await shot('end');
        assert.equal(await p.locator('#solved').innerText(), '1');
        await tap('#action');
        await p.waitForTimeout(200);
        assert.equal(await p.locator('#solved').innerText(), '0');
        assert.equal(await p.locator('#code').evaluate((x) => x.readOnly), false);
        assert(await p.locator('#code').isVisible());
        await shot('mine');
        await p.close();
      }),
    );
    assert.deepEqual(fails, []);
    console.log('demo desktop, mobile OK');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
