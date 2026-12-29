const { test } = require('node:test'),
  a = require('node:assert/strict'),
  J = require('../journey.js'),
  book = require('../campuses/schools.js'),
  sites = require('../../season/pack.json').catalog;
const journey = (city, s, c) =>
  J.route(
    city,
    sites.find((x) => x.s === s),
    c,
  );
test('five stages, all official catalogue keys exist and campus cup stays separate', () => {
  a.equal(J.stages.length, 5);
  a.equal(sites.length, 138);
  a.ok(!sites.some((x) => x.id === J.campus.id));
  a.equal(J.campus.problems.length, 10);
  a.deepEqual(
    J.stages.map((s) => s.options.length),
    [1, 2, 7, 1, 1],
  );
  for (let s of J.stages)
    for (let id of s.options) {
      let e = sites.find((x) => x.id === id) || J.campus;
      a.equal(id, e.id);
      a.ok(s.goal >= 1 && s.goal <= e.problems.length);
    }
});
test('passing requires a finished game, enough ACs and all earlier rounds, counts one best choice', () => {
  const r = {},
    get = () => J.progress((id) => r[id]);
  let add = (i, n, time = 18000, penalty = 77, k = 0) => {
    const id = J.stages[i].options[k];
    r[id] = { id, n, time, penalty };
  };
  a.equal(get().next, 0);
  add(0, 3, 17999.99);
  a.equal(get().next, 0);
  add(0, 0);
  a.equal(get().next, 0);
  add(2, 3);
  a.equal(get().total, 0);
  add(0, 1);
  a.equal(get().next, 1);
  add(1, 2);
  a.equal(get().next, 3);
  add(1, 3, 18000, 21, 1);
  a.equal(get().total, 7);
  a.equal(get().passed[1].id, J.stages[1].options[1]);
  add(1, 3, 18000, 20, 0);
  a.equal(get().passed[1].id, J.stages[1].options[0]);
  add(3, 4);
  add(4, 4);
  a.equal(get().next, 5);
  a.equal(get().total, 15);
});
test('walk for online or campus; local shuttle, nearby coach, mid-range rail, air or rail for Beijing to Chengdu', () => {
  a.equal(J.route('南京', J.campus).type, 'walk');
  a.equal(journey('成都', 'asia-east-online-2').type, 'walk');
  a.deepEqual(journey('成都市', 'chengdu').list, ['metro']);
  a.equal(journey('苏州', 'shanghai').type, 'bus');
  a.equal(journey('北京', 'nanjing').type, 'rail');
  a.equal(journey('北京', 'shenyang').type, 'rail');
  let r = journey('北京', 'chengdu');
  a.deepEqual(r.list, ['air', 'rail']);
  a.equal(journey('北京', 'chengdu', 'bus').type, 'air');
  a.equal(journey('北京', 'chengdu', 'rail').type, 'rail');
  a.ok(r.km > 1400 && r.km < 1650 && r.minutes < journey('北京', 'chengdu', 'rail').minutes);
  a.equal(journey('北京', 'dubai').type, 'air');
  a.equal(journey('迪拜', 'dubai').type, 'metro');
  a.equal(journey('乌鲁木齐', 'shanghai').type, 'air');
  a.equal(journey('海口', 'shenzhen-invitational').type, 'air');
  a.equal(journey('东京', 'japan').type, 'bus');
  a.equal(journey('东京', 'nanjing').type, 'air');
});
test('custom campus does not synthesize a precise length or unavailable tickets', () => {
  for (let origin of ['小镇', 'constructor', '__proto__', '不在表中的大学城']) {
    let r = journey(origin, 'chengdu');
    a.equal(r.km, null);
    a.equal(r.minutes, null);
    a.equal(r.from, origin);
    a.equal(r.list.length, 3);
    a.equal(journey(origin, 'dubai').type, 'air');
  }
  a.ok(journey('北京', 'greece').area);
  a.equal(journey('北京', 'greece').to, '希腊赛区');
});
test('every school city × every event can plan a route and make a valid transport selection', () => {
  const origins = new Set(book.rows.map((v) => v[1]).filter(Boolean));
  a.ok(origins.size >= 130);
  for (let origin of origins) {
    a.ok(J.cities.includes(origin), origin);
    for (let e of sites) {
      let r = J.route(origin, e);
      a.ok(r.from && r.to && r.note && r.duration && r.stops.length >= 3 && J.names[r.type]);
      a.ok(r.minutes == null || (Number.isFinite(r.minutes) && r.minutes > 0));
      a.ok(!r.to.includes('赛区赛区'));
      for (let type of r.list) {
        a.ok(J.names[type]);
        a.equal(J.route(origin, e, type).type, type);
      }
    }
  }
});
