/*
 * squads.js - deterministic fictional opponent generator for an ICPC simulator.
 *
 * Browser (classic script): globalThis.FictionClubs.make(region, count, seed)
 * Node (CommonJS):          require('./squads.js').make(region, count, seed)
 *
 * No dependencies, no DOM access, no network, no Math.random, no Date.
 * The only global written is FictionClubs, and only in a non-CommonJS browser.
 */
(function (root) {
  'use strict';

  var REGION_NAMES = [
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

  var BASE_REGIONS = [
    'Asia East',
    'Asia West',
    'Asia Pacific',
    'North America',
    'Latin America',
    'Europe',
    'Northern Eurasia',
    'Africa & Arab',
  ];

  // Pixel-label friendly campus abbreviations (<= 6 Han characters or <= 12 Latin characters).
  var CAMPUSES = {
    'Asia East': [
      '雾港大学',
      '澜川理工',
      '松岭师范',
      '星湾科技',
      '青岚学院',
      '赤枫大学',
      '霜原理工',
      '雪桥大学',
      '鹤汀学院',
      '月泉师范',
      '砚山科技',
      '枫屿大学',
      '白栎理工',
      '鹿川学院',
      '澄汐理工',
      '汐港大学',
    ],
    'Asia West': [
      'Kavira U',
      'Zagron Poly',
      'Levantra',
      'Sindara U',
      'Orontia U',
      'Anatolya',
      'Tigrissa',
      'Caucas U',
      'Persara U',
      'Mesopotam',
      'Nabatia U',
      'Deccania',
      'Pamiron',
      'Indara Poly',
      'Aral Camp',
      'Gangara',
    ],
    'Asia Pacific': [
      'Kiwira U',
      'Corallia',
      'Wombat U',
      'Moana Poly',
      'Nusara U',
      'Kooka Tech',
      'Taro Camp',
      'Lagoona U',
      'Emu Ridge',
      'Quokka Poly',
      'Tahuna U',
      'Wallaby Tech',
      'Tarsier U',
      'Aroha U',
      'Banyan U',
      'Monsoon U',
    ],
    'North America': [
      'Mapleford',
      'Pinehaven',
      'Redwood U',
      'Prairie U',
      'Bayou Tech',
      'Tundra U',
      'Canyon Poly',
      'Sierra Poly',
      'Mesa Ridge',
      'Grizzly Poly',
      'Bison Tech',
      'Moose Camp',
      'Loon Tech',
      'Lakecrest',
      'Cascaro U',
      'Mesquite U',
    ],
    'Latin America': [
      'Selvara U',
      'Pampania',
      'Cerralta',
      'Rioclara',
      'Andesina',
      'Cumbre U',
      'Marisma U',
      'Llanura U',
      'Tucano U',
      'Quetzal U',
      'Cacao U',
      'Manglar U',
      'Altiplana',
      'Cordillia',
      'Iguazu U',
      'Sertao U',
    ],
    Europe: [
      'Alpenau',
      'Fjordheim',
      'Vistelia',
      'Karpatia',
      'Pyrenor',
      'Rhenara',
      'Danuvia',
      'Nordvika',
      'Tuscara',
      'Bretona',
      'Hiberna U',
      'Caledon U',
      'Helvetra',
      'Andalor',
      'Baltona U',
      'Lombria',
    ],
    'Northern Eurasia': [
      'Taigara U',
      'Steppora',
      'Uralta',
      'Sibersk',
      'Volgara',
      'Amuria U',
      'Tundria',
      'Karelora',
      'Baikara',
      'Altaia U',
      'Yakuta U',
      'Scythara',
      'Stepnova',
      'Permia U',
      'Obia U',
      'Lenara U',
    ],
    'Africa & Arab': [
      'Sahelia',
      'Savanura',
      'Oasira',
      'Dunecrest',
      'Baobara',
      'Riftwood',
      'Kalahara',
      'Zambeza',
      'Atlasa U',
      'Nubara',
      'Kilima U',
      'Congora',
      'Berberia',
      'Zanzara',
      'Nilia U',
      'Ambaro U',
    ],
  };

  // Han-only algorithm memes for the Chinese-reading Asia East pool.
  var CHINESE_ALGORITHMS = [
    '贪心',
    '动态规划',
    '二分',
    '三分',
    '分治',
    '递归',
    '回溯',
    '搜索',
    '并查集',
    '线段树',
    '树状数组',
    '最短路',
    '最小割',
    '网络流',
    '拓扑排序',
    '字典树',
    '后缀数组',
    '字符串',
    '哈希',
    '高精度',
    '位运算',
    '博弈论',
    '数论',
    '组合数学',
    '计算几何',
    '模拟',
    '枚举',
    '双指针',
    '前缀和',
    '差分',
    '离散化',
    '单调栈',
    '连通块',
    '概率期望',
    '快速幂',
    '矩阵乘法',
    '状态压缩',
    '记忆化',
    '剪枝',
    '构造',
  ];

  // Every suffix is three Han characters, so algorithm+suffix concatenation is unambiguous.
  var CHINESE_SUFFIXES = [
    '小分队',
    '突击队',
    '摸鱼组',
    '不爆零',
    '掉分团',
    '追梦队',
    '打铁铺',
    '蹲坑队',
    '刷题组',
    '重开团',
    '过样例',
    '熬夜组',
    '爆零团',
    '冲省队',
    '冲银队',
    '拿牌组',
    '签到组',
    '罚时团',
    '样例组',
    '特判组',
    '乱搞团',
    '玄学组',
    '对拍组',
    '骗分组',
  ];

  // English algorithm / contest-culture tokens. No apostrophes or HTML-significant characters.
  var ENGLISH_ALGORITHMS = [
    'Greedy',
    'DP',
    'BFS',
    'DFS',
    'Binary',
    'Recursion',
    'Recursive',
    'Backtrack',
    'Bruteforce',
    'Bitmask',
    'Prefix',
    'Suffix',
    'Diff-Array',
    'Two-Pointer',
    'Sliding',
    'Divide',
    'Conquer',
    'Meet-in-Mid',
    'Off-by-One',
    'Zero-Index',
    'Topo',
    'Segment',
    'Trie',
    'Heap',
    'Queue',
    'Stack',
    'Graph',
    'Tree',
    'Hash',
    'Linear',
    'Modulo',
    'Primal',
    'Sieve',
    'Matrix',
    'Merge',
    'Sparse',
    'Sweep',
    'Memo',
    'Iterative',
    'Lazy',
    'Shortest',
    'MST',
    'SCC',
    'LCA',
    'RMQ',
    'Nim',
    'Random',
    'Wrong-Answer',
    'Time-Limit',
    'Memory-Leak',
    'Runtime',
    'Compile',
    'Segfault',
    'Null',
    'Infinite',
    'Overflow',
    'Bitwise',
    'Big-O',
    'Heuristic',
    'Amortized',
    'Pseudo',
    'Cycle',
    'Lazy-Prop',
    'Min-Cost',
    'Max-Flow',
    'Exhaustive',
    'Polynomial',
    'Split',
  ];

  // Pairwise-disjoint local fauna keeps team-name pools distinct between regions.
  var REGION_FAUNA = {
    'Asia West': [
      'Caracals',
      'Jerboas',
      'Vipers',
      'Cobras',
      'Bustards',
      'Hoopoes',
      'Sandgrouse',
      'Dromedaries',
      'Mongooses',
      'Pelicans',
      'Falcons',
      'Jackals',
      'Gazelles',
      'Scorpions',
      'Camels',
      'Hyenas',
    ],
    'Asia Pacific': [
      'Kiwis',
      'Quokkas',
      'Emus',
      'Wombats',
      'Wallabies',
      'Platypuses',
      'Kookaburras',
      'Cockatoos',
      'Echidnas',
      'Cassowaries',
      'Dingos',
      'Possums',
      'Geckos',
      'Tarsiers',
      'Komodos',
      'Lorikeets',
    ],
    'North America': [
      'Grizzlies',
      'Beavers',
      'Raccoons',
      'Bisons',
      'Moose',
      'Wolverines',
      'Opossums',
      'Armadillos',
      'Coyotes',
      'Alligators',
      'Rattlers',
      'Pumas',
      'Skunks',
      'Caribou',
      'Eagles',
      'Jays',
    ],
    'Latin America': [
      'Llamas',
      'Alpacas',
      'Toucans',
      'Coatis',
      'Sloths',
      'Macaws',
      'Tapirs',
      'Jaguars',
      'Capybaras',
      'Iguanas',
      'Anacondas',
      'Piranhas',
      'Quetzals',
      'Condors',
      'Marmosets',
      'Ocelots',
    ],
    Europe: [
      'Storks',
      'Badgers',
      'Otters',
      'Hedgehogs',
      'Ibex',
      'Chamois',
      'Puffins',
      'Swans',
      'Herons',
      'Marmots',
      'Stags',
      'Lynx',
      'Moles',
      'Newts',
      'Finches',
      'Eels',
    ],
    'Northern Eurasia': [
      'Bears',
      'Wolves',
      'Foxes',
      'Owls',
      'Reindeer',
      'Saigas',
      'Yaks',
      'Adders',
      'Cranes',
      'Sables',
      'Stoats',
      'Kites',
      'Pikas',
      'Voles',
      'Elks',
      'Salmon',
    ],
    'Africa & Arab': [
      'Fennecs',
      'Meerkats',
      'Springboks',
      'Okapis',
      'Impalas',
      'Warthogs',
      'Giraffes',
      'Zebras',
      'Hippos',
      'Rhinos',
      'Cheetahs',
      'Ostriches',
      'Flamingos',
      'Baboons',
      'Aardvarks',
      'Pangolins',
    ],
  };

  function isInteger(value) {
    return typeof value === 'number' && isFinite(value) && Math.floor(value) === value;
  }

  function validateInput(region, count, seed) {
    if (typeof region !== 'string') {
      throw new TypeError('region must be a string');
    }
    if (REGION_NAMES.indexOf(region) === -1) {
      throw new RangeError('region must be one of: ' + REGION_NAMES.join(', '));
    }
    if (!isInteger(count)) {
      throw new TypeError('count must be an integer');
    }
    if (count < 12 || count > 420) {
      throw new RangeError('count must be between 12 and 420');
    }
    if (!isInteger(seed)) {
      throw new TypeError('seed must be an integer');
    }
    if (seed < 0 || seed > 4294967295) {
      throw new RangeError('seed must be an unsigned 32-bit integer');
    }
  }

  // Mulberry32: compact, deterministic, and safe for seed 0.
  function createRng(seed) {
    var state = seed >>> 0;
    return function nextRandom() {
      state = (state + 0x6d2b79f5) >>> 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // In-place Fisher-Yates shuffle driven only by the supplied generator.
  function shuffle(items, rng) {
    for (var i = items.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var swap = items[i];
      items[i] = items[j];
      items[j] = swap;
    }
    return items;
  }

  function buildChineseTeamPool() {
    var pool = [];
    var seen = Object.create(null);
    for (var i = 0; i < CHINESE_ALGORITHMS.length; i++) {
      for (var j = 0; j < CHINESE_SUFFIXES.length; j++) {
        var name = CHINESE_ALGORITHMS[i] + CHINESE_SUFFIXES[j];
        if (name.length >= 3 && name.length <= 22 && !seen[name]) {
          seen[name] = true;
          pool.push(name);
        }
      }
    }
    return pool;
  }

  function buildEnglishTeamPool(region) {
    var fauna = REGION_FAUNA[region];
    var pool = [];
    var seen = Object.create(null);
    for (var i = 0; i < ENGLISH_ALGORITHMS.length; i++) {
      for (var j = 0; j < fauna.length; j++) {
        var name = ENGLISH_ALGORITHMS[i] + ' ' + fauna[j];
        if (name.length >= 3 && name.length <= 22 && !seen[name]) {
          seen[name] = true;
          pool.push(name);
        }
      }
    }
    return pool;
  }

  function buildAllTeamPools() {
    var pools = Object.create(null);
    pools['Asia East'] = buildChineseTeamPool();
    for (var i = 0; i < BASE_REGIONS.length; i++) {
      var region = BASE_REGIONS[i];
      if (region !== 'Asia East') {
        pools[region] = buildEnglishTeamPool(region);
      }
    }
    return pools;
  }

  var TEAM_POOLS = buildAllTeamPools();

  // Balanced campus distribution: every campus appears once per shuffled cycle.
  function assignCampuses(region, count, rng) {
    var source = CAMPUSES[region];
    var campuses = [];
    while (campuses.length < count) {
      var cycle = shuffle(source.slice(), rng);
      var take = Math.min(cycle.length, count - campuses.length);
      for (var i = 0; i < take; i++) {
        campuses.push(cycle[i]);
      }
    }
    return campuses;
  }

  // Draw without replacement; the shared used-name map also protects International.
  function takeTeamNames(region, count, rng, usedNames) {
    var pool = TEAM_POOLS[region];
    if (!pool) {
      throw new Error('Missing team pool for region: ' + region);
    }
    var shuffled = shuffle(pool.slice(), rng);
    var picked = [];
    for (var i = 0; i < shuffled.length && picked.length < count; i++) {
      var name = shuffled[i];
      if (!usedNames[name]) {
        usedNames[name] = true;
        picked.push(name);
      }
    }
    if (picked.length !== count) {
      throw new Error('Not enough unique team names for region: ' + region);
    }
    return picked;
  }

  // Entries are [campus, teamName] until final IDs are assigned.
  function buildRegionEntries(region, count, rng, usedNames) {
    var campuses = assignCampuses(region, count, rng);
    var teamNames = takeTeamNames(region, count, rng, usedNames);
    var entries = [];
    for (var i = 0; i < count; i++) {
      entries.push([campuses[i], teamNames[i]]);
    }
    return entries;
  }

  function allocateRegionalCounts(count, rng) {
    var order = [];
    for (var i = 0; i < BASE_REGIONS.length; i++) {
      order.push(i);
    }
    shuffle(order, rng);

    var base = Math.floor(count / BASE_REGIONS.length);
    var extra = count % BASE_REGIONS.length;
    var quotas = [];
    for (var j = 0; j < BASE_REGIONS.length; j++) {
      quotas.push(base);
    }
    for (var k = 0; k < extra; k++) {
      quotas[order[k]] += 1;
    }
    return quotas;
  }

  function buildInternationalEntries(count, rng, usedNames) {
    var quotas = allocateRegionalCounts(count, rng);
    var entries = [];
    for (var i = 0; i < BASE_REGIONS.length; i++) {
      var part = buildRegionEntries(BASE_REGIONS[i], quotas[i], rng, usedNames);
      for (var j = 0; j < part.length; j++) {
        entries.push(part[j]);
      }
    }
    shuffle(entries, rng);
    return entries;
  }

  function formatId(index) {
    var digits = String(index);
    while (digits.length < 3) {
      digits = '0' + digits;
    }
    return 'R' + digits;
  }

  function finalizeEntries(entries) {
    var squads = [];
    for (var i = 0; i < entries.length; i++) {
      squads.push([formatId(i + 1), entries[i][0], 0, entries[i][1]]);
    }
    return squads;
  }

  function make(region, count, seed) {
    validateInput(region, count, seed);

    var rng = createRng(seed);
    var usedNames = Object.create(null);
    var entries;

    if (region === 'International') {
      entries = buildInternationalEntries(count, rng, usedNames);
    } else {
      entries = buildRegionEntries(region, count, rng, usedNames);
    }

    return finalizeEntries(entries);
  }

  var api = { make: make };

  if (typeof module === 'object' && module !== null && module.exports) {
    module.exports = api;
  } else {
    root.FictionClubs = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : this);
