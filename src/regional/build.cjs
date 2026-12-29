'use strict';

// Bundle the game as a self-contained file. No network, framework, or npm install needed.
const fs = require('node:fs');
const path = require('node:path');
const resolve = (file) => path.join(__dirname, file);
const read = (file) => fs.readFileSync(resolve(file), 'utf8').replace(/\r\n/g, '\n').trim();
const concat = (...files) => files.map(read).join('\n');
function inject(file, slots) {
  const used = new Set();
  const result = read(file).replace(/\/\*@([A-Z]+)\*\//g, (_, name) => {
    if (!Object.hasOwn(slots, name) || used.has(name)) {
      throw new Error(`Unexpected or duplicate slot ${name} in ${file}`);
    }
    used.add(name);
    return slots[name];
  });
  for (const name of Object.keys(slots)) {
    if (!used.has(name)) throw new Error(`Missing slot ${name} in ${file}`);
  }
  return result;
}

const pack = JSON.parse(read('../season/pack.json'));
// '<' must not end an inline script when it occurs in a team name, title, or link.
const inlineData = JSON.stringify(pack).replaceAll('<', '\\u003c');
const meta = `/* ICPC 全球赛季 · https://github.com/dashu-code/icpc-simulator
Game code and original pixel art:
${read('../../LICENSE')}

Submission replays: https://github.com/xcpcio/board-data
${read('archive/LICENSE')}

Other contest facts, titles and links are not relicensed. See THIRD_PARTY_NOTICES.md
and the site-specific URLs in SeasonBook. Unofficial simulator, not an ICPC product.
*/
const SeasonBook=${inlineData};
${concat('club/squads.js', 'season-core.js')}`;

const output = inject('page.html', {
  LOBBY: read('lobby.html'),
  CSS: concat('regional.css', 'squad.css', 'tour.css', 'hall.css', 'lobby.css'),
  META: meta,
  ART: inject('art.js', { RUNNER: read('runner.js') }),
  SCORE: read('../score/score.js'),
  MINI: read('cjudge/mini.js'),
  JUDGE: read('judge.js'),
  DISPATCH: concat('dispatch.js', 'hall-plan.js', 'campuses/schools.js', 'journey.js', 'trip-art.js'),
  CHECK: read('teammate/teammate-check.js'),
  APP: inject('live.js', {
    LOBBYJS: read('lobby.js'),
    HALL: read('hall.js'),
    TOUR: read('tour.js'),
    SQUAD: read('squad.js'),
    VOLUNTEERS: read('volunteers.js'),
  }),
});

// Share the same Chengdu fixture between the room tests and the C cross-check.
const cd = pack.catalog.find((s) => s.s === 'chengdu');
const fixture = {
  ...pack.sources[cd.id],
  problems: cd.problems.map(([name, color]) => ({ name, color })),
};
fs.writeFileSync(resolve('check/data.js'), 'module.exports=' + JSON.stringify(fixture));
const dest = resolve('../../outputs/ICPC-全球赛季.html');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, output);
console.log(`outputs/${path.basename(dest)} (${Buffer.byteLength(output)} bytes)`);
