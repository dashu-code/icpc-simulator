'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const api = require('./schools.js');
const SCHOOLS = JSON.parse(fs.readFileSync(path.join(__dirname, 'schools.json'), 'utf8'));
const SOURCE = fs.readFileSync(path.join(__dirname, 'schools.js'), 'utf8');

function names(rows) {
  return rows.map((row) => row[0]);
}

function assertUnique(rows, label) {
  const names = rows.map((row) => row[0]);
  assert.equal(new Set(names).size, names.length, label + ' must not contain duplicate schools');
}

function rowByName(name) {
  return api.rows.find((row) => row[0] === name);
}

test('rows cover the public school list with the documented triple shape', () => {
  assert.equal(api.rows.length, SCHOOLS.length);
  assert.equal(new Set(names(api.rows)).size, SCHOOLS.length, 'school names must be unique');

  assert.deepEqual(
    [...names(api.rows)].sort(),
    [...SCHOOLS].sort(),
    'rows must cover exactly the schools.json names',
  );

  for (const row of api.rows) {
    assert.ok(Array.isArray(row), 'each row must be an array');
    assert.equal(row.length, 3, 'each row must be [name, city, aliases]');
    assert.equal(typeof row[0], 'string');
    assert.equal(typeof row[1], 'string');
    assert.equal(typeof row[2], 'string');

    assert.ok(row[0].length > 0 && row[0] === row[0].trim(), 'name must be trimmed and non-empty');
    assert.equal(row[1], row[1].trim(), 'city must be trimmed');
    assert.equal(row[2], row[2].trim(), 'aliases must be trimmed');
    assert.ok(row[2].length > 0, 'every school needs at least one alias token');

    const aliasTokens = row[2].split(' ');
    assert.ok(aliasTokens.every((token) => token.length > 0 && token === token.trim()));
    assert.equal(
      new Set(aliasTokens.map((token) => token.toLowerCase())).size,
      aliasTokens.length,
      'aliases must be deduplicated within a row: ' + row[0],
    );
  }

  assert.deepEqual(
    api.rows.filter((row) => row[1] === '').map((row) => row[0]),
    ['中国石油大学'],
    'only the genuinely ambiguous bare 中国石油大学 keeps an empty default city',
  );
});

test('documented example rows are present verbatim', () => {
  const examples = [
    ['北京大学', '北京', '北大 PKU'],
    ['清华大学', '北京', '清华 THU'],
    ['北方工业大学', '北京', '北方工大 NCUT'],
    ['哈尔滨工业大学（深圳）', '深圳', '哈工深 HITSZ'],
  ];

  for (const expected of examples) {
    assert.deepEqual(rowByName(expected[0]), expected);
    assert.deepEqual(api.find(expected[0])[0], expected);
  }
});

test('find resolves common Chinese abbreviations and English acronyms case-insensitively', () => {
  const cases = [
    ['北大', '北京大学', '北京'],
    ['清华', '清华大学', '北京'],
    ['北方工大', '北方工业大学', '北京'],
    ['哈工深', '哈尔滨工业大学（深圳）', '深圳'],
    ['PKU', '北京大学', '北京'],
    ['pku', '北京大学', '北京'],
    ['THU', '清华大学', '北京'],
    ['thu', '清华大学', '北京'],
    ['NCUT', '北方工业大学', '北京'],
    ['ncut', '北方工业大学', '北京'],
    ['HITSZ', '哈尔滨工业大学（深圳）', '深圳'],
    ['hitsz', '哈尔滨工业大学（深圳）', '深圳'],
    ['华科', '华中科技大学', '武汉'],
    ['武大', '武汉大学', '武汉'],
    ['西交', '西安交通大学', '西安'],
    ['上交', '上海交通大学', '上海'],
    ['浙大', '浙江大学', '杭州'],
    ['南大', '南京大学', '南京'],
    ['中科大', '中国科学技术大学', '合肥'],
    ['国科大', '中国科学院大学', '北京'],
    ['电子科大', '电子科技大学', '成都'],
    ['西电', '西安电子科技大学', '西安'],
    ['北航', '北京航空航天大学', '北京'],
    ['北理', '北京理工大学', '北京'],
    ['人大', '中国人民大学', '北京'],
    ['北师大', '北京师范大学', '北京'],
    ['华东师大', '华东师范大学', '上海'],
    ['南开', '南开大学', '天津'],
    ['天大', '天津大学', '天津'],
    ['同济', '同济大学', '上海'],
    ['复旦', '复旦大学', '上海'],
    ['中山', '中山大学', ''],
    ['厦大', '厦门大学', '厦门'],
    ['川大', '四川大学', '成都'],
    ['重大', '重庆大学', '重庆'],
    ['湖大', '湖南大学', ''],
    ['中南', '中南大学', '长沙'],
    ['吉大', '吉林大学', '长春'],
    ['山大', '山东大学', '济南'],
    ['华工', '华南理工大学', '广州'],
    ['华理', '华东理工大学', '上海'],
    ['暨大', '暨南大学', '广州'],
    ['深大', '深圳大学', '深圳'],
    ['南科大', '南方科技大学', '深圳'],
    ['哈工大', '哈尔滨工业大学', '哈尔滨'],
    ['哈工程', '哈尔滨工程大学', '哈尔滨'],
    ['河海', '河海大学', '南京'],
    ['江南', '江南大学', ''],
    ['苏大', '苏州大学', '苏州'],
    ['郑大', '郑州大学', '郑州'],
    ['武理工', '武汉理工大学', '武汉'],
  ];

  for (const [query, expected, expectedCity] of cases) {
    const hits = api.find(query, 5);
    assert.ok(hits.length > 0, query + ' must find at least one school');
    assert.equal(hits[0][0], expected, query + ' must rank the expected school first');
    assert.equal(api.city(query), expectedCity, query + ' city lookup must match exact aliases only');
  }
});

test('find prefers exact names and exact aliases, then prefixes and substrings', () => {
  assert.equal(api.find('北京大学')[0][0], '北京大学');
  assert.equal(api.find('北京大学')[1][0], '北京大学附属中学');
  assert.equal(api.find('清华大学')[0][0], '清华大学');
  assert.equal(api.find('清华大学')[1][0], '清华大学附属中学');
  assert.equal(api.find('哈工大')[0][0], '哈尔滨工业大学');

  const hgd = api.find('哈尔滨工业大学', 5);
  assert.deepEqual(names(hgd), ['哈尔滨工业大学', '哈尔滨工业大学（威海）', '哈尔滨工业大学（深圳）']);

  const halfWidth = api.find('哈尔滨工业大学(深圳)');
  assert.equal(halfWidth[0][0], '哈尔滨工业大学（深圳）');

  const trimmed = api.find('  北京大学  ');
  assert.equal(trimmed[0][0], '北京大学');

  const substring = api.find('工业');
  assert.ok(substring.length > 0);
  for (const row of substring) {
    assert.ok(
      row[0].indexOf('工业') !== -1 || row[2].indexOf('工业') !== -1,
      'substring results must actually contain the query: ' + row[0],
    );
  }

  assert.equal(api.find('深圳大学')[0][0], '深圳大学');
  assert.equal(api.find('中国石油大学（华东）')[0][0], '中国石油大学（华东）');
});

test('find deduplicates results and honors the default and explicit limits', () => {
  for (const query of ['大学', '工业', '师范', '北京', '深圳', '哈工大', '华师', '', '   ']) {
    assertUnique(api.find(query, 50), JSON.stringify(query));
    assertUnique(api.find(query), JSON.stringify(query));
  }

  assert.equal(api.find('大学').length, 8, 'default limit is 8');
  assert.equal(api.find('大学', 3).length, 3);
  assert.equal(api.find('大学', '4').length, 4);
  assert.equal(api.find('大学', 2.9).length, 2);
  assert.equal(api.find('大学', 0).length, 0);
  assert.equal(api.find('大学', -2).length, 0);
  assert.equal(api.find('大学', 'not-a-number').length, 8);
  assert.deepEqual(api.find('大学', 3), api.find('大学').slice(0, 3));

  const all = api.find('大学', 1000);
  assertUnique(all, 'large limit');
  assert.ok(all.length <= api.rows.length);

  const allCommon = api.find('', 1000);
  assert.equal(allCommon.length, api.rows.length, 'empty query can fall back to the whole list');
  assertUnique(allCommon, 'empty query with a large limit');
});

test('empty input returns popular schools first and respects the limit', () => {
  const common = api.find('');
  assert.equal(common.length, 8);
  assert.deepEqual(names(common).slice(0, 5), [
    '北京大学',
    '清华大学',
    '复旦大学',
    '上海交通大学',
    '浙江大学',
  ]);
  assertUnique(common, 'default empty query');

  assert.equal(api.find('', 3).length, 3);
  assert.equal(api.find('   ', 5).length, 5);
  assert.equal(api.find(null, 4).length, 4);
  assert.deepEqual(api.find('', 3), common.slice(0, 3));

  for (const row of common) {
    assert.ok(SCHOOLS.includes(row[0]), 'empty-query result must be a real row');
    assert.ok(row[1] !== '', 'popular schools should have a known default city');
  }
});

test('unknown input returns no rows and an empty city', () => {
  assert.deepEqual(api.find('不存在学校'), []);
  assert.deepEqual(api.find('北京大学昌平校区'), []);
  assert.deepEqual(api.find('北大荒'), []);
  assert.deepEqual(api.find('zzzzzz'), []);
  assert.deepEqual(api.find('!!!'), []);

  assert.equal(api.city('不存在学校'), '');
  assert.equal(api.city('北京大学昌平校区'), '');
  assert.equal(api.city('北大荒'), '');
  assert.equal(api.city(''), '');
  assert.equal(api.city('   '), '');
  assert.equal(api.city(null), '');
  assert.equal(api.city(undefined), '');
  assert.equal(api.city('大学'), '', 'substring matches are not exact name/alias matches');
});

test('city returns default cities for exact names, aliases and multi-campus rows', () => {
  const cases = [
    ['北京大学', '北京'],
    ['北大', '北京'],
    ['PKU', '北京'],
    ['pku', '北京'],
    ['清华大学', '北京'],
    ['清华', '北京'],
    ['哈工深', '深圳'],
    ['HITSZ', '深圳'],
    ['哈尔滨工业大学(深圳)', '深圳'],
    ['哈尔滨工业大学（深圳）', '深圳'],
    ['哈尔滨工业大学（威海）', '威海'],
    ['哈尔滨工业大学', '哈尔滨'],
    ['山东大学（威海）', '威海'],
    ['山东大学', '济南'],
    ['北京交通大学威海校区', '威海'],
    ['北京理工大学珠海学院', '珠海'],
    ['北京师范大学珠海校区', '珠海'],
    ['北师香港浸会大学', '珠海'],
    ['北理珠', '珠海'],
    ['北师港浸大', '珠海'],
    ['广东工业大学揭阳校区', '揭阳'],
    ['广工揭阳', '揭阳'],
    ['大连理工大学盘锦校区', '盘锦'],
    ['东北大学秦皇岛分校', '秦皇岛'],
    ['东秦', '秦皇岛'],
    ['合肥工业大学宣城校区', '宣城'],
    ['香港中文大学（深圳）', '深圳'],
    ['港中深', '深圳'],
    ['香港科技大学（广州）', '广州'],
    ['港科广', '广州'],
    ['香港城市大学（东莞）', '东莞'],
    ['港城大东莞', '东莞'],
    ['厦门大学嘉庚学院', '漳州'],
    ['厦大嘉庚', '漳州'],
    ['厦门大学马来西亚分校', '雪邦'],
    ['中国石油大学（华东）', '青岛'],
    ['中国石油大学', ''],
    ['中国矿业大学', '徐州'],
    ['中国矿业大学（北京）', '北京'],
    ['中国矿业大学徐海学院', '徐州'],
    ['中国地质大学（北京）', '北京'],
    ['中国地质大学（武汉）', '武汉'],
    ['河北工业大学', '天津'],
    ['河北工大', '天津'],
    ['河北农业大学现代科技学院', '沧州'],
    ['东北电力大学', '吉林'],
    ['西北农林科技大学', '杨凌'],
    ['西藏民族大学', '咸阳'],
    ['南京邮电大学通达学院', '扬州'],
    ['苏州工学院', '苏州'],
    ['昆山杜克大学', '苏州'],
    ['燕京理工学院', '廊坊'],
    ['山西工程科技职业大学', '晋中'],
    ['广东东软学院', '佛山'],
    ['电子科技大学中山学院', '中山'],
    ['韩山师范学院', '潮州'],
    ['五邑大学', '江门'],
    ['广东海洋大学', '湛江'],
    ['成都理工大学工程技术学院', '乐山'],
    ['四川农业大学', '雅安'],
    ['西华师范大学', '南充'],
    ['西南科技大学', '绵阳'],
    ['延边大学', '延吉'],
    ['吉林师范大学', '四平'],
    ['北京大学附属中学', '北京'],
    ['华东师范大学第二附属中学临港奉贤分校', '上海'],
    ['哈尔滨师范大学附属中学', '哈尔滨'],
  ];

  for (const [input, expected] of cases) {
    assert.equal(api.city(input), expected, input + ' must resolve to ' + JSON.stringify(expected));
  }

  for (const row of api.rows) {
    assert.equal(api.city(row[0]), row[1], 'exact name must round-trip: ' + row[0]);
    assert.equal(api.find(row[0], 1)[0][0], row[0], 'exact name must rank first: ' + row[0]);
  }
});

test('city returns empty for ambiguous aliases shared by different cities', () => {
  const ambiguous = [
    '东大',
    '华师',
    '华农',
    '湖大',
    '河大',
    '长大',
    '西大',
    '江大',
    '海大',
    '矿大',
    '地大',
    '石大',
    '湖工大',
    '河工大',
  ];

  for (const alias of ambiguous) {
    assert.equal(api.city(alias), '', alias + ' must be treated as ambiguous');
    const hits = api.find(alias, 50).map((row) => row[0]);
    assert.ok(hits.length >= 2, alias + ' must match multiple schools');
  }

  // Multiple schools in the same city still have an unambiguous city.
  const hunanTech = api.find('湖南理工', 10);
  assert.ok(hunanTech.length >= 2);
  assert.ok(hunanTech.every((row) => row[1] === '岳阳'));
  assert.equal(api.city('湖南理工'), '岳阳');
});

test('every declared alias resolves to its own school', () => {
  for (const row of api.rows) {
    for (const alias of row[2].split(' ')) {
      const hits = api.find(alias, 500).map((hit) => hit[0]);
      assert.ok(hits.includes(row[0]), alias + ' from ' + row[0] + ' must resolve to that school');
    }
  }
});

test('browser IIFE works in an isolated context without Node globals, DOM, network or storage', () => {
  assert.equal(
    Object.prototype.hasOwnProperty.call(globalThis, 'CampusBook'),
    false,
    'requiring the module must not add CampusBook to the Node global',
  );

  const context = vm.createContext({});
  vm.runInContext(SOURCE, context, { filename: 'schools.js' });

  const browser = vm.runInContext(
    '(function () {' +
      '  var cb = globalThis.CampusBook;' +
      '  return {' +
      '    type: typeof cb,' +
      '    rows: cb.rows.length,' +
      '    rowsJson: JSON.stringify(cb.rows),' +
      '    find: JSON.stringify(cb.find("北大", 5)),' +
      '    findEmpty: JSON.stringify(cb.find("", 3)),' +
      '    city: cb.city("哈工深"),' +
      '    aliasCity: cb.city("PKU"),' +
      '    halfWidthCity: cb.city("哈尔滨工业大学(深圳)"),' +
      '    unknownCity: cb.city("不存在学校"),' +
      '    limit: cb.find("大学", 2).length' +
      '  };' +
      '})()',
    context,
  );

  assert.equal(browser.type, 'object');
  assert.equal(browser.rows, api.rows.length);
  assert.equal(browser.rowsJson, JSON.stringify(api.rows), 'browser and Node rows must match');
  assert.equal(browser.find, JSON.stringify(api.find('北大', 5)));
  assert.equal(browser.findEmpty, JSON.stringify(api.find('', 3)));
  assert.equal(browser.city, '深圳');
  assert.equal(browser.aliasCity, '北京');
  assert.equal(browser.halfWidthCity, '深圳');
  assert.equal(browser.unknownCity, '');
  assert.equal(browser.limit, 2);

  const guarded = vm.createContext({});
  for (const key of [
    'document',
    'window',
    'fetch',
    'XMLHttpRequest',
    'localStorage',
    'sessionStorage',
    'indexedDB',
  ]) {
    Object.defineProperty(guarded, key, {
      configurable: true,
      get: function () {
        throw new Error('unexpected access to ' + key);
      },
    });
  }
  vm.runInContext(SOURCE, guarded, { filename: 'schools.js' });
  assert.equal(vm.runInContext('CampusBook.city("北大")', guarded), '北京');
  assert.equal(vm.runInContext('CampusBook.find("哈工深")[0][0]', guarded), '哈尔滨工业大学（深圳）');

  assert.equal(
    Object.prototype.hasOwnProperty.call(globalThis, 'CampusBook'),
    false,
    'browser-style loading must not pollute the Node global',
  );
  assert.equal(typeof context.CampusBook, 'object', 'the isolated sandbox receives CampusBook');
});
