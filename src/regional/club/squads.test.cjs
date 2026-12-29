'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const api = require('./squads.js');
const SOURCE = fs.readFileSync(path.join(__dirname, 'squads.js'), 'utf8');

const REGIONS = [
  'Asia East',
  'Asia West',
  'Asia Pacific',
  'North America',
  'Latin America',
  'Europe',
  'Northern Eurasia',
  'Africa & Arab',
  'International',
];
const BASE_REGIONS = REGIONS.slice(0, 8);

const CJK_ONLY = /^[\u4e00-\u9fff]+$/;
const LATIN_CAMPUS = /^[A-Za-z][A-Za-z ]*$/;
const LATIN_TEAM = /^[A-Za-z][A-Za-z -]*$/;
const HTML_SPECIAL = /[&<>"']/;
const DIGIT = /[0-9]/;

function codePointLength(value) {
  return Array.from(value).length;
}

function assertFieldShape(region, count, seed) {
  const squads = api.make(region, count, seed);

  assert.ok(Array.isArray(squads), 'result must be an array');
  assert.equal(squads.length, count, 'result must contain exactly count squads, with no player gap');

  const ids = new Set();
  const teams = new Set();
  let chineseStyle = 0;
  let latinStyle = 0;

  for (let i = 0; i < squads.length; i++) {
    const entry = squads[i];
    assert.ok(Array.isArray(entry), 'each squad must be an array');
    assert.equal(entry.length, 4, 'each squad must be [id, campus, 0, team]');

    const [id, campus, score, team] = entry;

    assert.equal(id, 'R' + String(i + 1).padStart(3, '0'), 'IDs must be sequential and gap-free');
    assert.equal(typeof campus, 'string');
    assert.equal(score, 0, 'third field must be the number 0');
    assert.equal(typeof team, 'string');
    assert.ok(!ids.has(id), 'IDs must be unique');
    assert.ok(!teams.has(team), 'team names must be unique within a field');
    ids.add(id);
    teams.add(team);

    assert.ok(campus.length > 0 && campus === campus.trim(), 'campus label must be non-empty and trimmed');
    assert.ok(team === team.trim(), 'team name must be trimmed');
    assert.ok(!HTML_SPECIAL.test(campus), 'campus label must not contain HTML special characters: ' + campus);
    assert.ok(!HTML_SPECIAL.test(team), 'team name must not contain HTML special characters: ' + team);
    assert.ok(!DIGIT.test(campus), 'campus labels must not use numeric padding: ' + campus);
    assert.ok(!DIGIT.test(team), 'team names must not use numeric padding: ' + team);

    const campusLength = codePointLength(campus);
    const teamLength = codePointLength(team);
    assert.ok(teamLength >= 3 && teamLength <= 22, 'team name length must be 3..22: ' + team);

    if (region === 'Asia East') {
      assert.match(campus, CJK_ONLY, 'Asia East campus must be Han characters');
      assert.match(team, CJK_ONLY, 'Asia East team name must be readable Chinese');
      assert.ok(campusLength <= 6, 'Han campus label must be at most 6 characters');
      chineseStyle++;
    } else if (region === 'International') {
      if (CJK_ONLY.test(campus)) {
        assert.match(team, CJK_ONLY, 'Chinese campus must be paired with a Chinese team name');
        assert.ok(campusLength <= 6, 'Han campus label must be at most 6 characters');
        chineseStyle++;
      } else {
        assert.match(campus, LATIN_CAMPUS, 'International campus must be Latin script');
        assert.match(team, LATIN_TEAM, 'International campus must be paired with an English team name');
        assert.ok(campusLength <= 12, 'Latin campus label must be at most 12 characters');
        latinStyle++;
      }
    } else {
      assert.match(campus, LATIN_CAMPUS, region + ' campus must be Latin script');
      assert.match(team, LATIN_TEAM, region + ' team name must be English Latin script');
      assert.ok(campusLength <= 12, 'Latin campus label must be at most 12 characters');
      latinStyle++;
    }
  }

  if (region === 'International') {
    assert.ok(chineseStyle > 0, 'International must include the Chinese-reading region');
    assert.ok(latinStyle > 0, 'International must include English-reading regions');
  }

  return squads;
}

test('every region satisfies the output contract at boundary and split counts', () => {
  const seed = 0xc0ffee;
  for (const region of REGIONS) {
    for (const count of [12, 13, 17, 420]) {
      assertFieldShape(region, count, seed);
    }
  }
});

test('input validation rejects bad region, count and seed values', () => {
  assert.equal(typeof api.make, 'function');

  assert.doesNotThrow(() => api.make('Asia East', 12, 0));
  assert.doesNotThrow(() => api.make('Africa & Arab', 420, 4294967295));
  assert.equal(api.make('Europe', 12, 0).length, 12);
  assert.equal(api.make('Europe', 420, 4294967295).length, 420);

  const regionCases = [
    ['europe', RangeError],
    ['Europe ', RangeError],
    [' Asia East', RangeError],
    ['', RangeError],
    ['Asia', RangeError],
    [null, TypeError],
    [undefined, TypeError],
    [42, TypeError],
    [{}, TypeError],
  ];
  for (const [region, ErrorType] of regionCases) {
    assert.throws(() => api.make(region, 12, 1), ErrorType, 'invalid region: ' + String(region));
  }

  const countCases = [
    [11, RangeError],
    [421, RangeError],
    [-12, RangeError],
    [12.5, TypeError],
    [420.1, TypeError],
    [NaN, TypeError],
    [Infinity, TypeError],
    ['12', TypeError],
    [null, TypeError],
    [undefined, TypeError],
  ];
  for (const [count, ErrorType] of countCases) {
    assert.throws(() => api.make('Europe', count, 1), ErrorType, 'invalid count: ' + String(count));
  }

  const seedCases = [
    [-1, RangeError],
    [4294967296, RangeError],
    [1.5, TypeError],
    [NaN, TypeError],
    [Infinity, TypeError],
    ['1', TypeError],
    [null, TypeError],
    [undefined, TypeError],
  ];
  for (const [seed, ErrorType] of seedCases) {
    assert.throws(() => api.make('Europe', 12, seed), ErrorType, 'invalid seed: ' + String(seed));
  }
});

test('same seed is reproducible and returned data is isolated', () => {
  const seed = 0xdeadbeef;
  const count = 37;

  for (const region of REGIONS) {
    const first = api.make(region, count, seed);
    const second = api.make(region, count, seed);

    assert.notEqual(first, second, 'each call must return a fresh outer array');
    assert.notEqual(first[0], second[0], 'each call must return fresh entry arrays');
    assert.deepEqual(first, second, region + ' must be deterministic for a fixed seed');

    const snapshot = JSON.stringify(second);
    first[0][1] = 'MUTATED';
    first[0][3] = 'MUTATED';
    first.length = 0;

    const third = api.make(region, count, seed);
    assert.equal(JSON.stringify(third), snapshot, 'mutating a returned field must not affect later calls');
  }
});

test('different seeds produce different fields for every region', () => {
  const seeds = [0, 1, 0x12345678, 0x9e3779b9, 0xfffffffe, 0xffffffff];

  for (const region of REGIONS) {
    const fingerprints = new Set();
    for (const seed of seeds) {
      const fingerprint = JSON.stringify(api.make(region, 13, seed));
      assert.ok(!fingerprints.has(fingerprint), region + ' did not change for seed ' + seed);
      fingerprints.add(fingerprint);
    }
    assert.equal(fingerprints.size, seeds.length, region + ' should vary across seeds');
  }

  assert.notEqual(
    JSON.stringify(api.make('International', 420, 0)),
    JSON.stringify(api.make('International', 420, 1)),
    'large International fields should also react to the seed',
  );
});

test('regional campus pools are distinct, reusable and exceed the 36-pair floor', () => {
  const campusesByRegion = new Map();
  let campusRegionPairs = 0;

  for (const region of BASE_REGIONS) {
    const squads = api.make(region, 16, 2026);
    const campuses = Array.from(new Set(squads.map((entry) => entry[1])));
    assert.ok(campuses.length >= 12, region + ' should expose at least 12 distinct campuses');
    campusesByRegion.set(region, campuses);
    campusRegionPairs += campuses.length;
  }

  assert.ok(campusRegionPairs >= 36, 'dataset must offer at least 36 campus/region combinations');

  for (let i = 0; i < BASE_REGIONS.length; i++) {
    const left = campusesByRegion.get(BASE_REGIONS[i]);
    for (let j = i + 1; j < BASE_REGIONS.length; j++) {
      const right = new Set(campusesByRegion.get(BASE_REGIONS[j]));
      for (const campus of left) {
        assert.ok(!right.has(campus), 'campus labels must distinguish regions: ' + campus);
      }
    }
  }

  const many = api.make('Europe', 420, 3141592653);
  const usedCampuses = new Set(many.map((entry) => entry[1]));
  assert.ok(usedCampuses.size >= 12);
  assert.ok(usedCampuses.size < many.length, 'a campus may host multiple teams');
  assert.equal(new Set(many.map((entry) => entry[3])).size, many.length);
});

test('International mixes all eight base regions with balanced quotas', () => {
  const regionByCampus = new Map();

  for (const region of BASE_REGIONS) {
    const campuses = new Set(api.make(region, 16, 7).map((entry) => entry[1]));
    for (const campus of campuses) {
      assert.ok(!regionByCampus.has(campus), 'campus lookup must be unambiguous: ' + campus);
      regionByCampus.set(campus, region);
    }
  }

  for (const count of [12, 13, 17, 420]) {
    for (const seed of [0, 0xdeadbeef, 0xffffffff]) {
      const squads = api.make('International', count, seed);
      assert.equal(squads.length, count);

      const counts = new Map(BASE_REGIONS.map((region) => [region, 0]));
      for (const entry of squads) {
        const region = regionByCampus.get(entry[1]);
        assert.ok(region, 'unknown campus in International output: ' + entry[1]);
        counts.set(region, counts.get(region) + 1);
      }

      const base = Math.floor(count / BASE_REGIONS.length);
      for (const region of BASE_REGIONS) {
        const found = counts.get(region);
        assert.ok(found >= 1, 'International must include ' + region);
        assert.ok(found === base || found === base + 1, region + ' quota should be balanced');
      }
    }
  }
});

test('browser IIFE and Node CommonJS expose the same API without Node global pollution', () => {
  assert.equal(typeof api.make, 'function');
  assert.equal(
    Object.prototype.hasOwnProperty.call(globalThis, 'FictionClubs'),
    false,
    'requiring the module must not add FictionClubs to the Node global',
  );

  const context = vm.createContext({});
  vm.runInContext(SOURCE, context, { filename: 'squads.js' });

  const browser = vm.runInContext(
    '(function () {' +
      '  var f = globalThis.FictionClubs;' +
      '  return {' +
      '    type: typeof f,' +
      '    make: typeof f.make,' +
      '    json: JSON.stringify(f.make("International", 17, 4294967295))' +
      '  };' +
      '})()',
    context,
  );

  assert.equal(browser.type, 'object');
  assert.equal(browser.make, 'function');
  assert.equal(
    browser.json,
    JSON.stringify(api.make('International', 17, 4294967295)),
    'browser IIFE and CommonJS must generate identical data',
  );

  api.make('Asia East', 12, 1);
  assert.equal(
    Object.prototype.hasOwnProperty.call(globalThis, 'FictionClubs'),
    false,
    'calling make must not add FictionClubs to the Node global',
  );
});
