'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { catalog, sources } = require('../../season/pack.json');

test('公开赛季包：赛事 ID、赛站来源、队伍占位与数据口径一致', () => {
  assert.equal(new Set(catalog.map((s) => s.id)).size, catalog.length);
  const ids = catalog.filter((s) => s.mode !== 'sim').map((s) => s.id);
  assert.deepEqual(Object.keys(sources).sort(), ids.sort());
  let replays = 0;
  let namedBoardTeams = 0;
  for (const site of catalog) {
    const { id, mode, size } = site;
    assert.match(id, /^[a-z0-9-]+$/);
    assert.ok(['replay', 'board', 'sim'].includes(mode), id);
    const links = [site.link, site.board, site.source, site.ref, ...site.problems.map((p) => p[2])];
    for (const href of links.filter(Boolean)) {
      const url = new URL(href);
      assert.match(url.protocol, /^https?:$/);
      assert.equal(url.username + url.password, '', id);
    }
    if (mode === 'sim') continue;
    const { teams, cells, runs } = sources[id];
    assert.equal(teams.length, size + 1, id);
    assert.equal(teams[9][0], 'YOU', id);
    assert.ok(
      teams.every((t) => t.length === 4),
      id,
    );
    if (mode === 'board') {
      assert.ok(site.board, id);
      assert.equal(cells.length, size, id);
      assert.ok(
        cells.every((row) => row.length === site.problems.length),
        id,
      );
      assert.ok(teams.every((team) => typeof team[3] === 'string'), id);
      namedBoardTeams += teams.filter((team) => team[3] !== '').length;
      continue;
    }
    assert.ok(site.source.startsWith('https://github.com/xcpcio/board-data/'), id);
    assert.equal(runs.length, site.attempts, id);
    for (const [ms, team, problem, verdict] of runs) {
      assert.ok(
        ms >= 0 && ms <= 18000000 && team !== 9 && teams[team] && site.problems[problem] && verdict,
        id,
      );
    }
    replays += runs.length;
  }
  assert.equal(replays, 64189);
  assert.equal(namedBoardTeams, 1438, '保留终榜中的原队名');
});

test('离线构建：许可、引用、脚本语法与模板占位符', () => {
  const root = path.resolve(__dirname, '../../..');
  const html = fs.readFileSync(path.join(root, 'outputs/ICPC-全球赛季.html'), 'utf8');
  for (const file of ['LICENSE', 'src/regional/archive/LICENSE']) {
    const notice = fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n').trim();
    assert.ok(html.includes(notice), file);
  }
  assert.doesNotMatch(html, /\/\*@[A-Z]+\*\//);
  assert.doesNotMatch(
    html,
    /<(?:script|img|audio|video|link)\b[^>]*\s(?:src|href)=["'](?:https?:|file:|\/\/)/i,
  );
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 8);
  for (const [, source] of scripts) new vm.Script(source);
});
