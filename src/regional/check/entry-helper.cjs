const a = require('node:assert/strict');
async function signup(p, name = '参赛者') {
  if (!(await p.isVisible('#registration'))) return;
  await p.fill('#schoolName', 'BUAA');
  await p.click('[data-uni="0"]');
  a.equal(await p.inputValue('#baseCity'), '北京');
  await p.fill('#playerName', name);
  await p.click('#register');
  await p.waitForSelector('#lobby');
}
async function enterFromLobby(p, id, option = 'default') {
  await p.waitForSelector('#lobby');
  a.ok(await p.isHidden('#arena'));
  a.equal(await p.evaluate(() => Regional.site.id), id);
  a.ok(await p.isVisible('#depart'));
  if (option !== 'default') await p.selectOption('#beginFrom', option);
  const restart = (await p.inputValue('#beginFrom')) !== 'resume';
  await p.click('#depart');
  if (restart) {
    a.ok(await p.isHidden('#arena'));
    await p.click('#skipTravel');
    a.ok(await p.isVisible('#enterMatch'));
    await p.click('#enterMatch');
  }
  await p.waitForSelector('#arena');
  a.equal(await p.evaluate(() => Regional.site.id), id);
  a.ok(await p.isHidden('#gate'));
}
async function practice(p, id = 'chengdu-2026', option = 'cut') {
  await signup(p);
  if ((await p.getAttribute('[data-path=practice]', 'aria-pressed')) !== 'true')
    await p.click('[data-path=practice]');
  if ((await p.evaluate(() => Regional.site.id)) !== id) await p.fill('#quickFind', id);
  await p.click(`[data-practice="${id}"]`);
  await enterFromLobby(p, id, option);
}
module.exports = { signup, practice, enterFromLobby };
