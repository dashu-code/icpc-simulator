// A training itinerary, not an official qualification rule or a public transport timetable.
(function (root) {
  'use strict';
  const stages = [
    {
      title: '校内选拔赛',
      short: '校内选拔',
      goal: 1,
      options: ['campus-cup'],
      hint: '和同校队伍比赛，争取代表学校出线。',
    },
    {
      title: '东亚网络预选赛',
      short: '网络预选',
      goal: 2,
      options: ['asia-east-online-1-2026', 'asia-east-online-2-2026'],
      hint: '两场选一场，在学校机房参加网络赛。',
    },
    {
      title: '亚洲区域现场赛',
      short: '区域现场赛',
      goal: 3,
      options: [
        'chengdu-2026',
        'xian-2026',
        'wuhan-2026',
        'nanjing-2026',
        'shenyang-2026',
        'shanghai-2026',
        'nanchang-2026',
      ],
      hint: '七个现场站任选一个，和队友一起去比赛。',
    },
    {
      title: '东亚区总决赛',
      short: '东亚决赛',
      goal: 4,
      options: ['aec-2025'],
      hint: '借用杭州站往届赛题与提交记录，模拟晋级后的决赛。',
    },
    {
      title: '全球总决赛',
      short: '全球决赛',
      goal: 4,
      options: ['wf-2026'],
      hint: '迪拜赛前推演。完成最后一场，领取你的赛季战报。',
    },
  ];
  const campus = {
    id: 'campus-cup',
    s: 'school',
    full: '校内程序设计选拔赛 · 虚拟训练场',
    title: '校内选拔赛',
    region: 'Asia East',
    mode: 'sim',
    date: '',
    tier: 'subregional',
    size: 47,
    local: true,
    problems: [
      '开学签到',
      '机房排班',
      '相邻座位',
      '限时送餐',
      '最远的教学楼',
      '校队组建',
      '路灯与晚归',
      '环形跑道',
      '图书馆的书架',
      '最后一班校车',
    ].map((name, i) => [
      name,
      [
        '#e05c50',
        '#f1b630',
        '#638aea',
        '#589668',
        '#7d5abe',
        '#a65074',
        '#d17927',
        '#65c7cc',
        '#d55388',
        '#ababac',
      ][i],
      '',
    ]),
  };
  function progress(get) {
    const passed = stages.map(
      (s) =>
        s.options
          .map((id) => get(id))
          .filter((v) => v && v.time >= 18000 && v.n >= s.goal)
          .sort((a, b) => b.n - a.n || a.penalty - b.penalty)[0] || null,
    );
    let next = passed.findIndex((x) => !x);
    if (next < 0) next = stages.length;
    return { passed, next, total: passed.slice(0, next).reduce((n, r) => n + r.n, 0) };
  }
  // Approximate city centres for trip length bands. No real trains, airports or reservations are asserted.
  const locations = {};
  for (const row of `北京 39.9 116.4|天津 39.1 117.2|上海 31.2 121.5|重庆 29.6 106.5|石家庄 38 114.5|保定 38.9 115.5|沧州 38.3 116.8|邯郸 36.6 114.5|唐山 39.6 118.2|秦皇岛 39.9 119.6|衡水 37.7 115.7|廊坊 39.5 116.7|太原 37.9 112.5|晋中 37.7 112.8|呼和浩特 40.8 111.7|沈阳 41.8 123.4|大连 38.9 121.6|鞍山 41.1 123|抚顺 41.9 123.9|阜新 42 121.7|盘锦 41.1 122.1|长春 43.8 125.3|吉林 43.8 126.6|四平 43.2 124.3|延吉 42.9 129.5|哈尔滨 45.8 126.6|威海 37.5 122.1|南京 32.1 118.8|苏州 31.3 120.6|无锡 31.5 120.3|常州 31.8 120|镇江 32.2 119.4|扬州 32.4 119.4|南通 32 120.9|徐州 34.2 117.2|连云港 34.6 119.2|盐城 33.4 120.2|杭州 30.3 120.2|宁波 29.9 121.5|温州 28 120.7|嘉兴 30.7 120.8|湖州 30.9 120.1|绍兴 30 120.6|金华 29.1 119.6|台州 28.7 121.4|丽水 28.5 119.9|合肥 31.8 117.2|马鞍山 31.7 118.5|淮南 32.6 117|芜湖 31.3 118.4|安庆 30.5 117|阜阳 32.9 115.8|淮北 34 116.8|宣城 30.9 118.8|福州 26.1 119.3|厦门 24.5 118.1|泉州 24.9 118.6|漳州 24.5 117.6|南昌 28.7 115.9|赣州 25.8 114.9|吉安 27.1 115|九江 29.7 116|宜春 27.8 114.4|济南 36.7 117|青岛 36.1 120.4|烟台 37.5 121.4|临沂 35.1 118.4|济宁 35.4 116.6|淄博 36.8 118|东营 37.4 118.7|潍坊 36.7 119.2|郑州 34.7 113.6|开封 34.8 114.3|洛阳 34.6 112.5|新乡 35.3 113.9|焦作 35.2 113.2|南阳 33 112.5|商丘 34.4 115.6|信阳 32.1 114.1|武汉 30.6 114.3|宜昌 30.7 111.3|黄石 30.2 115|黄冈 30.5 114.9|十堰 32.6 110.8|荆州 30.3 112.2|长沙 28.2 113|株洲 27.8 113.1|湘潭 27.8 112.9|衡阳 26.9 112.6|岳阳 29.4 113.1|益阳 28.6 112.4|怀化 27.6 110|吉首 28.3 109.7|广州 23.1 113.3|深圳 22.5 114.1|珠海 22.3 113.6|东莞 23 113.8|佛山 23 113.1|中山 22.5 113.4|惠州 23.1 114.4|汕头 23.4 116.7|江门 22.6 113.1|湛江 21.3 110.4|潮州 23.7 116.6|韶关 24.8 113.6|梅州 24.3 116.1|揭阳 23.5 116.4|南宁 22.8 108.3|柳州 24.3 109.4|桂林 25.3 110.3|钦州 22 108.6|来宾 23.7 109.2|海口 20 110.3|成都 30.6 104.1|绵阳 31.5 104.7|乐山 29.6 103.8|南充 30.8 106.1|雅安 30 103|阿坝 31.5 103.6|贵阳 26.6 106.7|凯里 26.6 108|昆明 25 102.7|昭通 27.3 103.7|西安 34.3 108.9|咸阳 34.3 108.7|渭南 34.5 109.5|杨凌 34.3 108.1|兰州 36.1 103.8|西宁 36.6 101.8|银川 38.5 106.2|乌鲁木齐 43.8 87.6|香港 22.3 114.2|澳门 22.2 113.5|雪邦 2.7 101.7|拉萨 29.7 91.1|三亚 18.3 109.5|包头 40.7 109.8|大庆 46.6 125.1|大同 40.1 113.3|汶川 31.5 103.6|迪拜 25.2 55.3|巴库 40.4 49.9|横滨 35.4 139.6|首尔 37.6 127|雅加达 -6.2 106.8|达卡 23.8 90.4|莫斯科 55.8 37.6|桃园 25 121.3|云林 23.7 120.5|卢克索 25.7 32.6|华沙 52.2 21|德黑兰 35.7 51.4|纽约 40.7 -74|东京 35.7 139.7|新加坡 1.3 103.8|巴黎 48.9 2.4|伦敦 51.5 -.1|台北 25 121.5|悉尼 -33.9 151.2|喀布尔 34.5 69.2|金奈 13.1 80.3|坎普尔 26.5 80.3|马图拉 27.5 77.7|布拉格 50.1 14.4|托皮 34.1 72.6|佩拉德尼亚 7.3 80.6|阿姆里塔 9.1 76.5|胡志明市 10.8 106.7|奥兰多 28.5 -81.4|阿布扎比 24.5 54.4|京都 35 135.8|大阪 34.7 135.5|釜山 35.2 129.1|高雄 22.6 120.3|台中 24.1 120.7`.split(
    '|',
  )) {
    const [name, x, y] = row.split(' ');
    locations[name] = [+x, +y];
  }
  function distance(a, b) {
    let p = locations[a],
      q = locations[b];
    if (!Array.isArray(p) || !Array.isArray(q)) return null;
    const r = Math.PI / 180,
      h =
        Math.sin(((p[0] - q[0]) * r) / 2) ** 2 +
        Math.cos(p[0] * r) * Math.cos(q[0] * r) * Math.sin(((p[1] - q[1]) * r) / 2) ** 2;
    return Math.round(12742 * Math.asin(Math.min(1, Math.sqrt(h))));
  }
  const hosts = {
    chengdu: '成都',
    xian: '西安',
    wuhan: '武汉',
    nanjing: '南京',
    shenyang: '沈阳',
    shanghai: '上海',
    nanchang: '南昌',
    shenzhen: '深圳',
    jiangxi: '南昌',
    aec: '杭州',
    'hong-kong-chapter': '香港',
    wf: '巴库',
    dubai: '迪拜',
    japan: '横滨',
    korea: '首尔',
    acpc: '卢克索',
    apc: '台北',
    euc: '华沙',
    vietnam: '胡志明市',
    dhaka: '达卡',
    jakarta: '雅加达',
    tehran: '德黑兰',
    taiwan: '云林',
    kabul: '喀布尔',
    kanpur: '坎普尔',
    chennai: '金奈',
    mathura: '马图拉',
    moscow: '莫斯科',
    gny: '纽约',
    ctuo: '布拉格',
    pakistan: '托皮',
    amritapuri: '阿姆里塔',
    peradeniya: '佩拉德尼亚',
  };
  // Course destinations are travel settings. Do not infer a specific venue from a multi-site or region-only listing.
  const areas = {
    awc: '西亚',
    nerc: '北欧亚',
    nac: '北美',
    lac: '拉美',
    bapc: '比荷卢',
    'bapc-prelims': '比荷卢',
    ukiepc: '英国与爱尔兰',
    'taiwan-ncpc': '台湾',
    'taiwan-ncpc-preliminary': '台湾',
  };
  const sameNetwork = (a, b) =>
    [
      ['台北', '桃园', '云林', '高雄', '台中'],
      ['东京', '横滨', '大阪', '京都'],
      ['首尔', '釜山'],
      ['迪拜', '阿布扎比'],
      ['金奈', '马图拉', '坎普尔', '阿姆里塔'],
    ].some((group) => group.includes(a) && group.includes(b));
  const names = { walk: '校园步行', bus: '大巴', rail: '高铁', air: '飞机', metro: '校车' };
  const far = new Set(
    '雪邦 迪拜 巴库 横滨 首尔 雅加达 达卡 莫斯科 桃园 云林 卢克索 华沙 德黑兰 纽约 东京 新加坡 巴黎 伦敦 台北 悉尼 喀布尔 金奈 坎普尔 马图拉 布拉格 托皮 佩拉德尼亚 阿姆里塔 胡志明市 奥兰多 阿布扎比 京都 大阪 釜山 高雄 台中'.split(
      ' ',
    ),
  );
  function route(from, site, choice) {
    from = from.trim();
    if (!Object.hasOwn(locations, from)) from = from.replace(/市$/, '') || from;
    const key = site.s.replace(/-invitational$/, '');
    const online = site.s.startsWith('asia-east-online') || site.s === 'naq',
      campus = online || site.local;
    const host = hosts[key],
      area =
        areas[key] ||
        site.title.replace(
          /(赛区|分区|站|全国赛|锦标赛|地区赛|资格赛|联赛|决赛|第一阶段|预选赛|公开赛|预赛|复活赛|大奖赛.*)$/,
          '',
        );
    const to = campus ? '校内机房' : host || area.replace(/区$/, '') + '赛区';
    const km = campus ? 0 : distance(from, to),
      isLocal = from === to;
    const long =
      !host ||
      (!sameNetwork(from, to) && (far.has(to) || far.has(from))) ||
      ['海口', '三亚', '拉萨'].includes(from);
    let list = campus
      ? ['walk']
      : isLocal
        ? ['metro']
        : long
          ? ['air']
          : km == null
            ? ['rail', 'bus', 'air']
            : km < 135
              ? ['bus', 'rail']
              : km < 300
                ? ['rail', 'bus']
                : km < 580
                  ? ['rail']
                  : km < 1100
                    ? ['rail', 'air']
                    : km < 2100
                      ? ['air', 'rail']
                      : ['air'];
    if (!campus && !isLocal) {
      if (from === '澳门' && !long) list = km < 210 ? ['bus'] : ['air'];
      if (
        sameNetwork(from, to) &&
        ['迪拜', '阿布扎比', '金奈', '马图拉', '坎普尔', '阿姆里塔'].includes(from)
      )
        list = km < 400 ? ['bus'] : ['air'];
    }
    const type = list.includes(choice) ? choice : list[0];
    const mins =
      type === 'walk'
        ? 12
        : type === 'metro'
          ? 45
          : km == null
            ? null
            : Math.round({ rail: 80 + km * 0.31, air: 205 + km * 0.084, bus: 35 + km * 0.96 }[type] / 10) *
              10;
    const duration =
      mins == null
        ? '含市内接驳'
        : (mins >= 60 ? Math.floor(mins / 60) + ' 小时' : '') +
          (mins % 60 ? ' ' + (mins % 60) + ' 分钟' : '');
    const stops =
      type === 'walk'
        ? ['教学楼前', '穿过校园', online ? '网络赛机房' : '校赛机房']
        : type === 'metro'
          ? ['校门集合', '市内接驳', '赛场报到']
          : type === 'rail'
            ? ['学校出发', '抵达车站', '高铁途中', '接驳到场']
            : type === 'air'
              ? ['校门集合', '前往机场', '飞往赛区', '落地接驳']
              : ['校门集合', '大巴途中', '抵达赛场'];
    const note = online
      ? '线上参赛，在本校机房签到'
      : campus
        ? '在本校集合，步行去机房'
        : isLocal
          ? '同城比赛，赛前从学校出发'
          : !host
            ? '按赛区模拟出行，落地后接驳'
            : type === 'air'
              ? '提前出发，抵达后乘接驳车'
              : type === 'rail'
                ? '赛前一天出发，抵达后统一接驳'
                : '从学校集合，乘大巴去赛场';
    return {
      from,
      to,
      type,
      list,
      km,
      minutes: mins,
      duration: mins ? '约 ' + duration.trim() : duration,
      stops,
      note,
      online,
      local: !!campus,
      area: !campus && !host,
    };
  }
  const api = { campus, progress, stages, route, names, cities: Object.keys(locations) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Journey = api;
})(globalThis);
