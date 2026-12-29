(function (root) {
  'use strict';
  // All artwork uses integral logical pixels. Static surfaces and character poses are cached.
  const rand = Tour.rand;
  let problems = Regional.problems;
  function make(w, h) {
    let c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  let ctx;
  function set(c) {
    ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
  }
  function sprite(w, h, fn) {
    const prev = ctx,
      canvas = make(w, h);
    set(canvas);
    fn();
    ctx = prev;
    return canvas;
  }
  const ink = '#273046',
    outline = '#332b3b',
    woodInk = '#69412e',
    wallLine = '#9f7453';
  const R = Math.round;
  function box(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(R(x), R(y), R(w), R(h));
  }
  function dot(x, y, c) {
    box(x, y, 1, 1, c);
  }
  function line(x, y, X, Y, c, k = 1) {
    x = R(x);
    y = R(y);
    X = R(X);
    Y = R(Y);
    let a = Math.abs(X - x),
      b = -Math.abs(Y - y),
      dx = x < X ? 1 : -1,
      dy = y < Y ? 1 : -1,
      e = a + b;
    for (;;) {
      box(x, y, k, k, c);
      if (x === X && y === Y) break;
      let t = 2 * e;
      if (t >= b) {
        e += b;
        x += dx;
      }
      if (t <= a) {
        e += a;
        y += dy;
      }
    }
  }
  function oval(x, y, w, h, c) {
    x = R(x);
    y = R(y);
    w = R(w);
    h = R(h);
    for (let j = -h; j <= h; j++) {
      let n = R(w * Math.sqrt(Math.max(0, 1 - (j * j) / ((h + 0.12) * (h + 0.12)))));
      box(x - n, y + j, n * 2 + 1, 1, c);
    }
  }
  function sq(x, y, w, h, c, k = 1) {
    box(x + k, y, w - 2 * k, h, c);
    box(x, y + k, w, h - 2 * k, c);
    if (k > 1) {
      box(x + 1, y + 1, w - 2, h - 2, c);
    }
  }
  function frame(x, y, w, h, c, f, k = 1) {
    box(x, y, w, h, c);
    box(x + k, y + k, w - k * 2, h - k * 2, f);
  }
  function tri(x, y, w, h, c) {
    for (let i = 0; i < h; i++) {
      const b = R((w * (h - i)) / h);
      box(x - b, y + i, b * 2 + 1, 1, c);
    }
  }
  function draw(c, x = 0, y = 0) {
    ctx.drawImage(c, R(x), R(y));
  }
  function tint(hex, f) {
    let x = parseInt(hex.slice(1), 16);
    function channel(n) {
      let q = n & 255;
      return (Math.max(0, Math.min(255, R(f >= 0 ? q + (255 - q) * f : q * (1 + f)))) + 256)
        .toString(16)
        .slice(-2);
    }
    return '#' + channel(x >> 16) + channel(x >> 8) + channel(x);
  }
  function map(x, y, p, s, unit = 1) {
    s.trim()
      .split(/\s+/)
      .forEach((row, i) =>
        [...row].forEach((a, j) => {
          if (p[a]) box(x + j * unit, y + i * unit, unit, unit, p[a]);
        }),
      );
  }
  const colors = {
    k: ink,
    b: '#72c4ff',
    B: '#4277cf',
    w: '#fffdf1',
    y: '#ffda49',
    Y: '#f79b35',
    o: '#ed7f32',
    r: '#f46458',
    R: '#b4424e',
    p: '#f792aa',
    P: '#cc617c',
    l: '#bba3ff',
    L: '#8067ce',
    g: '#72d994',
    G: '#349475',
    a: '#a9b5c5',
    A: '#637695',
    f: '#f8c78e',
    F: '#d29458',
    c: '#875448',
    s: '#ffedd8',
  };
  const patterns = {
    trophy: `.....kkkkkkk..... ....kyyyyyyyk.... .kkkkwwyyyyYkkkk. kyYYkywyyyyYkYYyk kYkkkwwyyyyYkkkYk kYk.kyyyyyyYk.kYk kYykkyyyyyyYkkyYk .kYYkYyyyyYykYYk. ..kkkYYYYYYYkkk.. .....kkYYYkk..... .......kyk....... ......kyYYk...... .....kkkkkkk..... ....kAAAAAAAk.... ....kkkyyykkk.... ....kAAAAAAAk.... ....kkkkkkkkk....`,
    page: `...kkkkkkkkkkkk.. ...kbbbbbbbbbbk.. .kkkkkkkkkkkkbk.. .kwwwwwwwwwskbk.. .kwrwwkkkkwskbk.. .kwwwwwwwwwskbk.. .kwgwkkkkkwskbk.. .kwwwwwwwwwskbk.. .kwbwkkkkkwskbk.. .kwwwwwwwwwskbk.. .kwlwkkkkkwskbk.. .kwwwwwwwwwskbk.. .kwwwwwwwwwskbk.. .ksssssssssskkk.. .kkkkkkkkkkkk....`,
    feed: `...k.........k... ..krk..kkk..krk.. .krk..kyyyk..krk. krk..kyyyyyk..krk krk..kyyyyyk..krk krk...kyyyk...krk .krk...kkk...krk. ..krk..kbk..krk.. ...k..kbybk..k... ......kbkbk...... .....kbbybbk..... .....kbkkkbk..... ....kbbbkbbbk.... ....kbkkkkkbk.... ...kkk.....kkk...`,
    pad: `...kkkk.....kkkk... ..kwwwwkkkkkwwwwk.. .kwwwwwwwwwwwwwwwk. .kwwwkwwwwwwwrwwwk. kwwwkkkwwwwwrwrwwwk kwwwwkwwwwwwwgwwwwk kwwwwwwwkkkwwwwwwwk kwwwkkkkAAAk kkwwwwk kwwk....kkk....kwwk kAAk...........kAAk .kk.............kk.`.replace(
      'k kk',
      'kkk',
    ),
    cup: `....kkkkkkkk.... ...kwwwwwwwak... ..kwwwwwwwwwak.. ..kkkkkkkkkkkk.. ..kffffffffffk.. ..kfyffffffFkk.. ...kfFffffFk.... ...kffFccFFk.... ...kffffccFk.... ...kcffcffFk.... ...kfffffcFk.... ....kfcfffk..... ....kccfcck..... ....kffffFk..... .....kkkkk......`,
    star: `.......kk....... ......kyyk...... ......kyyk...... .....kywyyk..... ....kYwwyyYk.... .kkkyyyyyyyykkk. kywyyyyyyyyyyyyk kyyyykyyyykyyyYk .kYyykyyyykyyYk. ..kYyyyyyyyyYk.. ...kyyyyyyyYk... ..kyyyyyyyyYYk.. ..kyyyyYYyyyYk.. .kYyyYkkkkYyyYk. .kYYkk....kkYYk. ..kk........kk..`,
    bird: `.....kkkkk...... ...kkwwwwwkk.... ..kwwwwwwwwwk... .kwwwwwkwwkwk... .kwwwwwkwwkwkkk. kwwwwpwwwwyyYYyk kwwwwwwwwwkkkkk. kwwwwwwwwwwwk... kwwwakwwwwwwk... kawaakwwwwwak... .kaakwwwwwak.... ..kkwwwwaak..... ...kkkkkkk...... ....kYk.kYk..... ...kkkk.kkkk....`,
    fire: `.......kk....... ......krk....... ......kork...... .....kroork..... .kk..kryyrk..k.. .krkkrooyyrkkrk. krrorooyoyrorork krrroooyyoorrork krrooyywwyooorrk krrooywwwyyorrRk .kroywwwwwyyoRk. .kRyywwwwwyyRRk. ..kRyyyyyyyRRk.. ...kkRRRRRRkk... .....kkkkkk.....`,
    cat: `..kk........kk.. .kffk......kffk. .kFffkkkkkkffFk. .kFpffffffffpFk. kffffFffffFffffk kfffFffffffFfffk kffffffffffffffk kfffkkffffkkfffk kfffkkffffkkfffk kfppfffkkfffppfk kffffwffffwffffk .kfwwwkkkkwwwfk. .kkwwwwwwwwwwkk. ...kkkkkkkkkk...`,
    alien: `..kk........kk.. ...kk......kk... ..kkkkkkkkkkkk.. .kggggggggggggk. kggwwggggggwwggk kgwwwwggggwwwwgk kggkkggggggkkggk kggkkggggggkkggk kggggggggggggggk kgkkggkkkkggkkgk kgk.kggggggk.kgk kGk.kkkkkkkk.kGk .k..kGk..kGk..k. ...kkk....kkk...`,
    toast: `...kkkkkkkkkk... .kkFFFFFFFFFFkk. kFffssssssssffFk kFfswwwwwwwwsfFk kFsswwwwwwwwssFk kFsswwwwwwwwssFk .kFswkwwwwkwsFk. .kFswkwwwwkwsFk. .kFsppwwwwppsFk. .kFswwkkkkwwsFk. .kFswwwwwwwwsFk. .kFssssssssssFk. .kFFFFFFFFFFFFk. ..kkkkkkkkkkkk..`,
    soda: `..........kkkk.. .........krrrk.. ........krkkk... .......krk...... ...kkkkkkkkkk... ..kwwwwwwwwwwk.. ..kkkkkkkkkkkk.. ..kbwbbwwbbbBk.. ..kbbwbbbbbbBk.. ...kwbbbwbbBk... ...kbbbbbwbBk... ...kbwbbwbbBk... ...kbbbbbbbBk... ....kbbbbbBk.... ....kBBBBBBk.... .....kkkkkk.....`,
    ghost: `.....kkkkkk..... ...kkwwwwwwkk... ..kwwwwwwwwwwk.. .kwwwwwwwwwwwlk. .kwwkkwwwwkkwlk. kwwwkkwwwwkkwwLk kwwwkkwwwwkkwwLk kwppwwwwwwwwppLk kwwwwwwkkwwwwwLk kwwwwwwwwwwwwwLk kwwwwwwwwwwwwlLk kwwwwwwwwwwwllLk kwwllwwwwwllllLk kwlkkllwwllkkllk klk..klwwlk..klk .k....kkkk....k.`,
    flower: `......kkkk...... ..kk.kyyyyk.kk.. .kyykkYYYYkkyyk. .kyYYYkkkkYYYyk. .kYYkkFFFFkkYYk. .kkkFFFFFFFFkkk. kyykFFkFFkFFkyyk kyykFFkFFkFFkyyk kyykFFFFFFFFkyyk kYYkkFkkkkFkkYYk .kkYYkFFFFkYYkk. .kyyYYkkkkYYyyk. .kyyyyYYYYyyyyk. ..kkkkyyyykkkk.. .....kyyyyk..... ......kkkk......`,
    frog: `..kkkk....kkkk.. .kggggk..kggggk. kggwwggkkggwwggk kgwkkwggggwkkwgk kgwkkwggggwkkwgk kggwwggggggwwggk kggggggggggggggk kgppggggggggppgk kggggkkkkkkggggk .kggggggggggggk. .kggwwwwwwwwggk. ..kkwwwwwwwwkk.. ....kkkkkkkk....`,
    bolt: `.......kkkkkk... ......kyyyYk.... .....kyyyYk..... ....kyyyYk...... ....kyyYk....... ...kyyyYkkkkkk.. ..kyyyyyyyyyYk.. .kYYYYYyyyyYk... .kkkkkYyyyYk.... .....kYyyYk..... ....kYyyYk...... ....kyyYk....... ...kyyYk........ ..kyyYk......... ..kYkk.......... ..kk............`,
    self: `...kkkk..kkkk... ..krrrrkkrrrrk.. .krwwrrrrrrrrrk. krwwrrrrrrrrrrrk krwrrrrrrrrrrrRk krrrrrrrrrrrrrRk krrrrrrrrrrrrrRk .krrrrrrrrrrrRk. ..krrrrrrrrrRk.. ...krrrrrrrRk... ....krrrrrRk.... .....krrrRk..... ......krRk...... .......kk.......`,
  };
  const assets = {};
  for (const [key, data] of Object.entries(patterns)) {
    const rows = data.trim().split(/\s+/),
      w = Math.max(...rows.map((x) => x.length)),
      h = rows.length,
      n = Math.max(w, h);
    assets[key] = sprite(n, n, () => map((n - w) >> 1, (n - h) >> 1, colors, data));
  }
  function balloon(x, y, col, small = false) {
    const p = {
      x: '#352c40',
      m: col,
      o: tint(col, -0.16),
      s: tint(col, -0.32),
      h: tint(col, 0.32),
      w: '#fffbee',
    };
    if (small) {
      map(
        x - 6,
        y - 7,
        p,
        `....xxxxx.... ..xxhhmmmxx.. .xhhmmmmmmox. .xhwmmmmmmox. xhwwmmmmmmmox xhwmmmmmmmmox xhmmmmmmmmmos xhmmmmmmmmmox xmmmmmmmmmmsx .xmmmmmmmmox. .xommmmmmosx. ..xommmmoox.. ...xooooox... ....xxsxx.... .....xmx..... ....xxxxx....`,
      );
      return;
    }
    map(
      x - 8,
      y - 9,
      p,
      `.....xxxxxxx..... ...xxhhhhhmmxx... ..xhhhhhmmmmmox.. .xhhwwhmmmmmmmox. .xhwWhmmmmmmmmox. xhhwwmmmmmmmmmmsx xhwWhmmmmmmmmmmox xhwhmmmmmmmmmmmox xhhmmmmmmmmmmmmox xhhmmmmmmmmmmmmox xhmmmmmmmmmmmmoox xhmmmmmmmmmmmmoox .xmmmmmmmmmmmoox. .xommmmmmmmmooox. ..xommmmmmmooox.. ...xommmmooosx... ....xooooossx.... .....xxssxx...... .......xmx....... ......xmmmx...... ......xxxxx......`.replaceAll(
        'W',
        'w',
      ),
    );
  }
  function medal(n) {
    const col = ['#ffcc37', '#c3d3e2', '#ef9c63'][n - 1];
    return sprite(20, 22, () => {
      box(4, 1, 5, 11, ink);
      box(11, 1, 5, 11, ink);
      box(5, 2, 3, 9, '#f16e57');
      box(12, 2, 3, 9, '#f16e57');
      sq(3, 6, 14, 14, ink, 2);
      box(5, 5, 10, 16, ink);
      box(2, 8, 16, 10, ink);
      sq(4, 7, 12, 12, col, 2);
      box(6, 6, 8, 14, col);
      box(3, 9, 14, 8, col);
      box(5, 8, 2, 1, '#fffceb');
      box(7, 7, 5, 1, '#fffceb');
      box(6, 18, 8, 1, tint(col, -0.24));
      map(
        8,
        10,
        { x: ink },
        ['.xx. xxx. .xx. .xx. .xx. xxxx', 'xxxx ...x ...x xxxx x... xxxx', 'xxxx ...x .xxx ...x ...x xxxx'][
          n - 1
        ],
      );
    });
  }
  for (let n = 1; n <= 3; n++) assets['medal' + n] = medal(n);
  for (const p of problems)
    assets[p.l] = sprite(19, 27, () => {
      box(9, 20, 1, 3, ink);
      box(10, 23, 1, 2, ink);
      box(9, 25, 1, 2, ink);
      balloon(9, 9, p.color);
    });
  assets.logo = sprite(46, 45, () => {
    line(11, 22, 23, 39, ink);
    line(34, 22, 23, 39, ink);
    line(23, 25, 23, 40, ink);
    box(20, 38, 6, 2, ink);
    line(23, 39, 19, 43, ink);
    line(23, 39, 26, 43, ink);
    balloon(22, 9, '#ffcf36');
    balloon(10, 17, '#fa5350');
    balloon(34, 17, '#4592fa');
  });
  const icons = Object.fromEntries(Object.entries(assets).map(([x, c]) => [x, c.toDataURL()]));
  let W, H, cols, centers, rows;
  function plant(x, y, h, rng) {
    const greens = ['#226456', '#31835c', '#57a958', '#8cca58', '#bbd964'];
    const sc = h / 34;
    for (let i = 0; i < 11; i++) {
      const sign = i % 2 ? 1 : -1,
        dx = R(sign * (4 + 8 * rng()) * sc),
        dy = R((7 + rng() * 13) * sc);
      const X = x + dx,
        Y = y - R(sc * 9) - dy;
      line(x, y - 5, X, Y, greens[0], 2);
      for (let t = 0; t < 7; t++) {
        const u = t / 6,
          w = R((1 - Math.abs(u - 0.5)) * 4.5 * sc);
        const cx = R(X + sign * sc * (t - 2)),
          cy = R(Y + sc * (2 - t + (u - 0.5) ** 2 * 26));
        box(cx - w, cy, 1 + w * 2, R(4 * sc), greens[0]);
        box(cx - w, cy, 1 + w * 2, R(2 * sc), greens[1 + (i % 3)]);
        if (i % 3 === 2) box(cx - w, cy, w, 1, greens[4]);
      }
    }
    const d = R(7 * sc);
    sq(x - d, y - d - 2, 2 * d + 1, d + 3, '#704132');
    sq(x - d + 1, y - d - 1, 2 * d - 1, d + 1, '#ca6940');
    box(x - d + 2, y - d, 3, d - 1, '#f7985a');
    frame(x - d - 1, y - d - 4, 2 * d + 3, 5, '#7b3d2c', '#ffad6a');
    box(x + 2, y - d - 3, d - 1, 3, '#e67849');
  }
  function windowDay(x, y, w, h, random) {
    frame(x - 2, y - 1, w + 5, h + 5, '#b18d70', '#ead5af');
    frame(x, y, w, h, '#846958', '#fff0ce', 1);
    box(x + 3, y + 3, w - 6, h - 5, '#77cef6');
    box(x + 3, y + 19, w - 6, h - 22, '#a4e2f6');
    box(x + 3, y + 30, w - 6, h - 32, '#daf1ea');
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 3, y + 3, w - 6, h - 6);
    ctx.clip();
    for (let i = 0; i < 8; i++) {
      let X = x + R(random() * w),
        Y = y + R(random() * 19) + 5;
      for (let j = 0; j < 4; j++)
        sq(X - 14 + R(random() * 14), Y + R(random() * 4), 7 + R(random() * 13), 5, '#fffef3', 2);
    }
    for (let i = 0; i < w; i += 10) {
      let a = R(random() * 12) + 25;
      box(x + i, y + a, 12, h - a, '#73b6d1');
      box(x + i, y + a, 9, h - a, '#a1cee2');
      for (let yy = a + 3; yy < h; yy += 6) {
        box(x + i + 2, y + yy, 2, 3, '#73b6d1');
        box(x + i + 6, y + yy, 2, 3, '#73b6d1');
      }
    }
    for (let i = 0; i < 5; i++) {
      const cx = x + R(w * random()),
        cy = y + R(random() * 20) + 20;
      line(cx, y + h, cx - 3, cy, '#668760', 3);
      line(cx, cy + 16, cx - 12, cy + 3, '#668760', 2);
      for (let j = 0; j < 11; j++) {
        const xx = cx + R(24 * random()) - 12,
          yy = cy + R(16 * random());
        oval(xx, yy, 9, 6, '#428f69');
        oval(xx - 1, yy - 2, 8, 5, '#6fb85f');
        for (let k = 0; k < 6; k++)
          sq(xx - 6 + R(10 * random()), yy - 6 + R(random() * 3), 4, 3, k % 3 ? '#9ed65d' : '#cde96c');
      }
    }
    for (let i = 0; i < w; i += 5) {
      let a = R(random() * 9) + 37;
      oval(x + i, y + a, 8, 6, '#499b6d');
      oval(x + i, y + a - 3, 7, 4, '#82c968');
    }
    for (let i = -20; i < w + 20; i += 49) {
      for (let j = 0; j < h; j++) {
        box(x + i - R(j * 0.57), y + j, 8, 1, 'rgba(255,255,242,.18)');
        box(x + i + 11 - R(j * 0.57), y + j, 2, 1, 'rgba(255,255,242,.28)');
      }
    }
    ctx.restore();
    for (let i = 1; i < 4; i++) {
      let dx = x + R((w * i) / 4);
      box(dx - 3, y + 1, 6, h - 2, '#7295a2');
      box(dx - 2, y + 1, 4, h - 2, '#f7ebb9');
      box(dx - 2, y + 1, 2, h - 2, '#ffffe5');
    }
    box(x + 1, y + 15, w - 2, 4, '#829fa5');
    box(x + 1, y + 15, w - 2, 3, '#fff4c9');
    box(x - 3, y + h, w + 6, 5, '#b87747');
    box(x - 3, y + h, w + 6, 3, '#fff6d9');
    for (let side of [0, 1]) {
      for (let j = 0; j <= h + 6; j++) {
        let v = R(j < 37 ? 15 - j * 0.31 : 5 + (j - 37) * 0.35) + 1;
        let xx = side ? x + w - v + 4 : x - 4;
        box(xx - 1, y + j, v + 2, 1, '#426688');
        box(xx, y + j, v, 1, '#71acd0');
        box(xx + R(v * 0.2), y + j, R(v * 0.23), 1, '#a6d7e2');
        box(xx + R(v * 0.69), y + j, R(v * 0.19), 1, '#528ab6');
      }
      frame(side ? x + w - 4 : x - 5, y + 37, 10, 5, '#a15f3a', '#fcd162');
    }
  }
  const letters = {
    I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
    C: ['01111', '11001', '10000', '10000', '10000', '11001', '01111'],
    P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  };
  function sparkle(x, y, c, w = 2) {
    box(x - w, y, 2 * w + 1, 1, c);
    box(x, y - w, 1, 2 * w + 1, c);
    if (w >= 3) sq(x - 1, y - 1, 3, 3, c);
  }
  function board(random) {
    const x = 177,
      y = 7,
      w = 246,
      h = 57;
    box(x + 2, y + 4, w + 2, h + 2, '#b88e60');
    frame(x - 1, y - 1, w + 2, h + 2, '#875539', '#e9a45f');
    box(x + 1, y, w - 2, 1, '#ffe198');
    box(x + 1, y + 2, w - 2, h - 3, '#c27e4d');
    frame(x + 3, y + 3, w - 6, h - 6, '#533e35', '#1c4d48');
    box(x + 6, y + 6, w - 11, h - 11, '#28635a');
    box(x + 8, y + 7, w - 16, h - 12, '#29655a');
    for (let i = 0; i < 90; i++) {
      let X = x + 7 + R(random() * (w - 43)),
        Y = y + 7 + R(random() * (h - 14));
      box(X, Y, R(random() * 30), 2, random() > 0.5 ? '#ffffff06' : '#062b2c0b');
    }
    const white = '#fff7d6',
      chalk = '#daebca',
      blue = '#87d8e9',
      yellow = '#ffda69',
      pink = '#ff9380';
    // Block chalk lettering with a second layer of uneven chalk dust.
    const title = 'ICPC';
    for (let k = 0; k < 4; k++) {
      const X = 251 + k * 26,
        Y = 20;
      letters[title[k]].forEach((row, i) =>
        [...row].forEach((bit, j) => {
          if (bit === '1') {
            box(X + j * 4 + 1, Y + i * 4 + 1, 4, 4, '#19463c');
            box(X + j * 4, Y + i * 4, 4, 4, white);
          }
        }),
      );
    }
    for (let j = 0; j < 110; j++) dot(251 + R(random() * 96), 20 + R(random() * 27), '#29655a42');
    line(247, 54, 306, 52, yellow);
    line(261, 54, 350, 52, yellow);
    line(276, 55, 342, 53, '#eaba5d');
    function star(x, y, c) {
      let points = [
        [-6, -1],
        [-2, -2],
        [0, -6],
        [2, -2],
        [6, -1],
        [3, 2],
        [4, 6],
        [0, 4],
        [-4, 6],
        [-3, 2],
        [-6, -1],
      ];
      for (let i = 0; i < 10; i++)
        line(x + points[i][0], y + points[i][1], x + points[i + 1][0], y + points[i + 1][1], c);
    }
    star(197, 22, yellow);
    star(405, 46, yellow);
    sparkle(204, 50, pink, 2);
    sparkle(361, 23, pink, 2);
    sparkle(238, 21, blue, 2);
    sparkle(383, 51, white);
    sparkle(407, 21, blue, 2);
    // Chalk graph, arrows and brackets
    let nodes = [
      [209, 35],
      [220, 24],
      [233, 35],
      [218, 49],
      [239, 47],
    ];
    for (let [i, j] of [
      [0, 1],
      [1, 2],
      [0, 3],
      [2, 3],
      [3, 4],
      [2, 4],
    ])
      line(...nodes[i], ...nodes[j], chalk);
    nodes.forEach(([x, y], i) => {
      oval(x, y, 3, 3, [blue, pink, yellow, white, blue][i]);
      oval(x, y, 2, 2, '#29655a');
    });
    line(375, 28, 366, 35, blue, 2);
    line(366, 35, 375, 42, blue, 2);
    line(387, 24, 379, 45, white, 2);
    line(392, 28, 400, 34, pink, 2);
    line(400, 34, 392, 41, pink, 2);
    [
      [233, 44],
      [236, 43],
      [239, 41],
      [241, 39],
    ].forEach(([a, b]) => dot(a, b, white));
    box(x - 2, y + h - 2, w + 4, 4, '#7e543d');
    box(x - 2, y + h - 2, w + 4, 2, '#f2be75');
    box(330, 60, 6, 2, '#fffad9');
    box(341, 60, 5, 2, pink);
    box(352, 60, 6, 2, blue);
    frame(378, 57, 18, 5, '#79473e', '#ffc85c');
    box(379, 60, 16, 2, '#62372c');
  }
  function flagLine(x0, x1, dy, sag) {
    let Y = (x) => R(dy + Math.sin((Math.PI * (x - x0)) / (x1 - x0)) * sag);
    for (let x = x0; x <= x1; x++) dot(x, Y(x), '#714d42');
    let j = 0;
    for (let x = x0 + 9; x < x1; x += 16) {
      let y = Y(x);
      const col = ['#ff6a54', '#ffca40', '#479bd9', '#66c28f', '#fe9074'][j++ % 5];
      tri(x, y, 6, 11, '#8b553b');
      tri(x, y + 1, 5, 9, col);
      line(x - 3, y + 2, x + 1, y + 2, tint(col, 0.36));
    }
  }
  function floor(random) {
    box(0, 74, W, H - 74, '#eeb975');
    let shades = ['#edb675', '#f4c080', '#f6c685', '#edb67a', '#f2bf7b', '#f6c989'];
    for (let y = 74; y < H; y += 14) {
      let x = -R(random() * 80);
      while (x < W) {
        const w = R(random() * 46) + 67,
          c = shades[~~(random() * shades.length)];
        box(x, y, w, 14, c);
        box(x, y, w, 1, '#ce955d');
        box(x, y, 1, 14, '#da9f67');
        box(x + 1, y + 1, w - 1, 1, '#ffdb985e');
        box(x + 1, y + 2, 1, 12, '#ffda9145');
        for (let k = 0; k < 5; k++) {
          let len = R(random() * 22) + 4,
            px = x + 2 + R(random() * (w - len - 3));
          box(px, y + 3 + R(random() * 8), len, 1, random() < 0.7 ? '#91513419' : '#fff5b933');
        }
        if (random() < 0.29) {
          let u = x + R(random() * (w - 21)) + 6;
          line(u, y + 6, u + 8, y + 6, '#c8874c41');
          box(u + 2, y + 5, 4, 1, '#c8874c41');
        }
        x += w;
      }
    }
    box(0, 74, W, 6, '#64291420');
    function ray(x1, x2, beg, end, alpha) {
      for (let y = beg; y < end; y++) {
        let n = R((y - beg) * 1.12);
        box(x1 + n, y, x2 - x1, 1, `rgba(255,247,180,${alpha})`);
      }
    }
    for (let j = 0; j < 3; j++) {
      for (let i = -1; i < 4; i++) {
        let left = -110 + 61 * i + 86 * j;
        ray(left, left + 55, 76 + 86 * j, 154 + 86 * j, 0.27 - j * 0.05);
      }
    }
    ray(-90, -66, 90, H, 0.09);
    ray(-62, -58, 90, H, 0.08);
  }
  function bookshelf(x, y, w, random) {
    box(x + 3, y + 4, w, 33, '#8c47254a');
    frame(x, y, w, 34, '#764530', '#ab613c');
    [2, 17].forEach((q) => {
      frame(x + 2, y + q, w - 4, 15, '#8e5738', '#663b30');
      let dx = x + 5;
      while (dx < x + w - 9) {
        let bw = 2 + R(random() * 3),
          bh = 6 + R(random() * 5);
        const col = ['#d96653', '#ffbd51', '#418989', '#efcfac', '#6e8cc3', '#609c68'][~~(random() * 6)];
        if (random() > 0.1) {
          box(dx, y + q + 13 - bh, bw, bh, col);
          box(dx, y + q + 15 - bh, bw, 1, '#fff2c0a6');
          box(dx, y + q + 12, bw, 1, '#45273666');
          box(dx + bw - 1, y + q + 13 - bh, 1, bh, '#4a2c3655');
        }
        dx += bw;
      }
      box(x + 2, y + q + 13, w - 4, 2, '#dc9357');
    });
    frame(x - 2, y - 3, w + 4, 5, '#754131', '#f6b060');
    box(x - 1, y - 2, w + 2, 1, '#ffe3a7');
    box(x + R(w * 0.6), y + 2, 2, 30, '#bc7045');
  }
  function background() {
    const random = rand(776);
    box(0, 0, W, H, '#ffe2ac');
    floor(random);
    box(0, 1, W, 4, '#edc285');
    box(0, 5, W, 1, '#f7cf95');
    box(0, 48, W, 27, '#d69963');
    box(0, 52, W, 20, '#e3ad70');
    for (let x = 1; x < W; x += 10) {
      box(x, 52, 1, 20, '#bd784b');
      box(x + 1, 52, 1, 20, '#f7bc7a');
    }
    box(0, 48, W, 1, '#976145');
    box(0, 49, W, 1, '#ffd484');
    box(0, 70, W, 6, '#975733');
    box(0, 71, W, 2, '#c7834b');
    const shift = (W - 600) / 2;
    windowDay(-9, -1, 142, 54, random);
    for (let s = 0; s < shift; s += 144) {
      windowDay(145 + s, -1, 131, 54, random);
      windowDay(436 + shift + s, -1, 127, 54, random);
      if (s % 288 === 0) {
        plant(160 + s, 75, 28, random);
        plant(546 + shift + s, 76, 30, random);
      } else {
        bookshelf(162 + s, 49, 87, random);
        bookshelf(452 + shift + s, 48, 77, random);
      }
    }
    ctx.save();
    ctx.translate(shift, 0);
    board(random);
    // Round wall clock with minute marks, contest starts at 09:00
    oval(152, 29, 14, 14, '#d0a268');
    oval(152, 27, 14, 14, '#694839');
    oval(152, 27, 13, 13, '#9a6950');
    oval(152, 27, 12, 12, '#513832');
    oval(152, 27, 11, 11, '#fff9dc');
    for (let n = 0; n < 12; n++) {
      let t = (n / 6) * Math.PI;
      box(152 + R(Math.sin(t) * 9), 27 - R(Math.cos(t) * 9), n % 3 ? 1 : 2, n % 3 ? 1 : 2, '#704f48');
    }
    ctx.translate(shift, 0);
    // Notice board, trophy shelf and half-glazed classroom door
    frame(442, 9, 80, 37, '#945b34', '#f8b861');
    frame(444, 11, 76, 33, '#b47746', '#cf8954');
    for (let i = 0; i < 260; i++) dot(445 + R(random() * 73), 12 + R(random() * 30), '#96463542');
    for (let [x, y, w, h, c] of [
      [450, 17, 14, 23, '#fff0be'],
      [467, 14, 20, 14, '#addce6'],
      [486, 23, 16, 18, '#ffd66c'],
      [469, 30, 14, 9, '#ffafa1'],
      [504, 16, 11, 22, '#fff3cc'],
    ]) {
      box(x + 1, y + 1, w, h, '#a46042');
      box(x, y, w, h, c);
      box(x + 2, y + 3, w - 5, 2, '#885754');
      for (let a = 7; a < h - 1; a += 3) box(x + 2, y + a, w - 4 - ~~(random() * 3), 1, '#913f484d');
      box(x + ~~(w / 2), y - 1, 2, 2, '#dd5340');
    }
    box(538, 5, 54, 71, '#ae6d46');
    frame(540, 7, 50, 69, '#714736', '#e6a768', 2);
    frame(544, 10, 42, 65, '#905439', '#c47f48');
    frame(548, 13, 34, 30, '#824333', '#f8bf7b');
    frame(550, 15, 30, 26, '#6b4937', '#63939d');
    box(552, 17, 26, 23, '#97c7ca');
    for (let i = 0; i < 22; i++) {
      box(562 + R((21 - i) * 0.48), 17 + i, 5, 1, '#fffbd942');
      box(558 + R((21 - i) * 0.48), 17 + i, 2, 1, '#fffbd942');
    }
    box(552, 28, 26, 2, '#916047');
    frame(550, 52, 30, 18, '#935838', '#d9965a');
    box(546, 47, 6, 5, '#744432');
    box(547, 48, 8, 2, '#ffcd65');
    bookshelf(436, 49, 83, random);
    plant(511, 45, 24, random);
    draw(assets.trophy, 445, 30);
    for (let t = 0; t < 3; t++) {
      frame(473 + R(random() * 4), 42 - 4 * t, 18, 4, '#785043', ['#75acbe', '#f3dc9c', '#b9ceed'][t]);
    }
    ctx.translate(-shift, 0);
    bookshelf(109, 56, 53, random);
    plant(123, 52, 19, random);
    for (let i = 0; i < 2; i++) frame(140 + i, 48 - 4 * i, 13, 4, '#946240', '#fcde9f');
    ctx.restore();
    plant(18, 84, 48, random);
    plant(W - 16, 88, 36, random);
    // Flags above the windows and on the far side of the hall.
    flagLine(-15, 161, -5, 11);
    for (let i = 0; i < shift; i += 144) {
      flagLine(161 + i, 305 + i, -5, 12);
      flagLine(417 + shift + i, 561 + shift + i, -5, 11);
    }
    flagLine(W - 183, W - 49, -6, 12);
    flagLine(W - 51, W + 27, -4, 8);
  }
  const shirts = [
    '#5095ef',
    '#e86654',
    '#36b69f',
    '#ffbd47',
    '#9f82ec',
    '#f88794',
    '#56b8e3',
    '#86bf61',
    '#ee9650',
    '#dddded',
    '#3b6cca',
    '#5fb4b9',
  ];
  const hairColors = [
    '#28283a',
    '#52343b',
    '#744331',
    '#32324b',
    '#4b2e36',
    '#2f2d36',
    '#a35a34',
    '#42303a',
    '#6b483b',
    '#593a32',
    '#282634',
    '#392a38',
  ];
  const skins = ['#ffcd98', '#ffbc83', '#ffd6a2', '#edaa78', '#ffc089'];
  function table(id) {
    const r = rand(400 + id * 52);
    ctx.save();
    ctx.translate(62, 20);
    // Cast shadow on the floor, table legs, maple rim, veneer.
    sq(-48, 16, 108, 31, '#87442138', 2);
    sq(-43, 30, 96, 20, '#84462929', 2);
    for (let dx of [-48, 42]) {
      frame(dx, 18, 7, 26, '#553c33', '#ae6741');
      box(dx + 1, 23, 2, 18, '#f0aa61');
      box(dx + 1, 40, 5, 3, '#784c3c');
    }
    frame(-49, 25, 98, 12, '#60332c', '#a15836');
    box(-45, 31, 90, 3, '#83432b');
    sq(-53, -1, 106, 33, outline, 2);
    box(-52, 1, 104, 29, '#84462e');
    box(-51, 0, 102, 26, '#ffd985');
    box(-50, 2, 100, 23, '#e99c53');
    box(-50, 3, 100, 20, '#f7b666');
    for (let i = 0; i < 26; i++)
      box(-49 + ~~(r() * 82), 4 + ~~(r() * 18), 2 + ~~(r() * 12), 1, r() > 0.5 ? '#e5904b91' : '#ffe5987a');
    box(-51, 24, 102, 2, '#ffe294');
    box(-51, 27, 102, 2, '#c97a3e');
    // Problem statements, sticky notes and pencils.
    const paper = (x, y, w, h) => {
      box(x + 2, y + 2, w, h, '#ad6644');
      box(x, y, w, h, '#fff3c9');
      box(x + 1, y + 1, w - 2, h - 3, '#fffbde');
      for (let j = 0; j < 4; j++)
        box(x + 2, y + 2 + j * 2, w - 4 - ~~(r() * 4), 1, j ? '#bbaba0' : '#8a8690');
    };
    paper(-39, 3, 15, 11);
    paper(-35, 6, 15, 11);
    paper(24, 4, 15, 12);
    line(22, 12, 26, 5, '#43455a', 2);
    line(23, 12, 27, 5, '#e36438');
    frame(-19, 6, 5, 6, '#da8542', id % 3 ? '#fff163' : '#95e3ad');
    if (id % 4 !== 2) {
      let x = id % 3 === 1 ? -46 : 45;
      if (id % 2 === 0) {
        sq(x - 4, 0, 8, 12, '#593b36');
        frame(x - 1, -3, 3, 4, outline, '#62a7ec');
        box(x - 3, 1, 6, 10, '#8ddaee');
        box(x - 3, 4, 6, 5, '#3584bc');
        box(x - 2, 2, 1, 5, '#cdfbff');
        box(x - 2, -3, 4, 2, '#326197');
      } else {
        frame(x - 3, 1, 7, 9, '#6a3931', '#fff3c6');
        frame(x - 4, 0, 9, 4, outline, '#8b4734');
        box(x - 2, 6, 5, 2, '#ff7360');
      }
    }
    // Computer & stand
    sq(-15, 8, 32, 6, '#bc7244', 1);
    sq(-9, 6, 18, 6, '#31303d', 1);
    box(-7, 9, 14, 2, '#646176');
    box(-4, 5, 8, 5, '#3d3d50');
    sq(-20, -14, 40, 24, '#24202e', 2);
    sq(-19, -13, 38, 22, '#474458');
    box(-18, -12, 36, 18, '#17243b');
    box(-17, -11, 34, 2, '#384366');
    for (let i = 0; i < 3; i++) box(-16 + i * 2, -11, 1, 1, ['#ff7778', '#ffcf62', '#83d99c'][i]);
    box(-17, -8, 5, 14, '#243050');
    box(-17, 4, 34, 1, '#435680');
    let cols = ['#66cefb', '#f286a5', '#fdcd61', '#79e3a9', '#97aaff', '#a7c2e1'];
    for (let i = 0; i < 6; i++) {
      let x = -10 + (i === 0 || i === 5 ? 0 : 2) + ~~(r() * 3);
      dot(-14, -8 + i * 2, '#6f7997');
      for (let j = 0; j < 3; j++) {
        let w = 2 + ~~(r() * 5);
        box(x, -8 + i * 2, w, 1, cols[~~(r() * cols.length)]);
        x += w + 1;
      }
    }
    box(15, 7, 2, 1, '#80ef9d');
    box(-2, 7, 4, 1, '#938795');
    frame(-12, 13, 23, 7, outline, '#555968');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) box(-11 + i * 3, 14 + j * 2, 2, 1, '#cbc3ae');
    box(-4, 18, 8, 1, '#ffebc2');
    sq(13, 12, 5, 7, '#533d3b');
    box(14, 13, 3, 4, '#777680');
    ctx.restore();
  }
  const hairStyles = [
    [1, 0, 4],
    [3, 2, 1],
    [6, 1, 5],
    [1, 7, 0],
    [4, 3, 1],
    [2, 0, 6],
    [7, 5, 2],
    [0, 4, 3],
    [5, 1, 7],
    [7, 0, 1],
    [3, 2, 0],
    [4, 0, 5],
  ];
  function person(id, i, bob, joy, slot = i) {
    const m = id * 3 + i,
      j = slot - 1,
      style = hairStyles[id % 12][i],
      rd = rand(m * 37 + 814),
      h = hairColors[(m * 7 + ~~(rd() * 5)) % 12];
    const color =
        id === 9
          ? ['#ed6571', '#ffc122', '#5298ee'][i]
          : shirts[(id * 5 + i * 3 + ~~(rd() * 3)) % shirts.length],
      dark = tint(color, -0.27),
      light = tint(color, 0.32),
      shadow = tint(h, -0.27),
      shine = tint(h, 0.29),
      skin = skins[~~(rd() * 5)],
      tan = tint(skin, -0.18);
    const right = j === 1;
    ctx.save();
    ctx.translate(25, 27);
    if (right) ctx.scale(-1, 1);
    ctx.save();
    const side = j !== 0;
    // A seated figure facing the screen. Legs/seat behind the jumper, arms above it.
    for (let dx of [-9, 5]) {
      sq(dx, 12, 5, 17, '#44343a');
      box(dx + 1, 23, 2, 5, '#89848a');
      box(dx + 1, 15, 3, 8, '#aca29b');
    }
    sq(-12, 9, 24, 15, outline, 2);
    sq(-11, 10, 22, 13, '#535671', 2);
    box(-9, 22, 18, 1, '#343745');
    for (let a of [-1, 1]) {
      const x = a * 10;
      if (joy) {
        line(x, 9, x + a * 6, -5, outline, 5);
        line(x + 1, 10, x + 1 + a * 6, -5, color, 3);
        sq(x + a * 6, -9, 6, 7, outline);
        sq(x + a * 6 + 1, -8, 4, 5, skin);
      } else {
        let u = side ? (a < 0 ? -9 : 17) : a * 10,
          dy = (side ? -9 : -15) + (a === 1 ? bob : 0);
        line(x - 3, 7, u - 2, dy + 3, outline, 6);
        line(x - 2, 7, u - 1, dy + 4, color, 4);
        if (side && a === 1) {
          line(11, 7, 16, -3, light, 2);
        }
        sq(u - 2, dy, 6, 6, outline);
        sq(u - 1, dy + 1, 4, 4, skin);
        if (side && a === 1 && m % 2) {
          line(u + 1, dy + 1, u + 5, dy - 5, '#573c3b');
          line(u + 1, dy, u + 4, dy - 4, '#cf6947');
        }
      }
    }
    ctx.translate(0, joy ? -3 : bob);
    sq(-11, 4, 23, 17, outline, 3);
    sq(-10, 5, 21, 14, color, 2);
    box(-9, 7, 3, 9, dark);
    box(8, 6, 2, 6, light);
    sq(-7, 6, 15, 9, dark, 2);
    sq(-7, 6, 15, 7, light, 2);
    box(-4, 12, 9, 2, dark);
    box(-3, 8, 7, 3, shadow);
    // Hair outline & ear; a side profile remains visible on the outer seats.
    ctx.translate(side ? 1 : 0, 0);
    if (side) {
      sq(0, -11, 13, 17, outline, 3);
      sq(1, -10, 11, 15, skin, 2);
      box(8, 3, 3, 2, tan);
      box(10, -4, 2, 3, outline);
      box(10, 0, 2, 1, '#f17c57');
      if (m % 4 === 0 || m % 7 === 2) {
        box(7, -5, 7, 2, ink);
        box(12, -4, 1, 4, ink);
        box(9, -1, 4, 1, ink);
      }
    } else {
      sq(-13, -6, 26, 8, outline, 2);
      sq(-12, -5, 24, 6, skin, 2);
      sq(-6, 1, 12, 6, outline);
      box(-5, 2, 10, 4, tan);
    }
    const cx = side ? -4 : 0;
    const base = (x, y, w, yh) => {
      sq(x - 1, y - 1, w + 2, yh + 2, '#261f2d', 3);
      sq(x, y, w, yh, h, 3);
    };
    if (style === 4) {
      sq(cx - 12, -6, 24, 22, outline, 3);
      sq(cx - 11, -6, 22, 20, shadow, 3);
    }
    if (style === 3) {
      sq(cx - 5, -20, 12, 9, outline, 3);
      sq(cx - 4, -19, 10, 8, h, 2);
      box(cx - 2, -18, 4, 1, shine);
      box(cx - 3, -14, 8, 2, color);
    }
    if (style === 6) {
      for (let a of [-1, 1]) {
        sq(cx + a * 9 - 5, -13, 10, 10, outline, 3);
        sq(cx + a * 9 - 4, -12, 8, 8, h, 2);
        box(cx + a * 9 - 2, -11, 4, 1, shine);
      }
    }
    sq(cx - 11, -12, 22, 18, '#271f2b', 3);
    sq(cx - 9, -14, 18, 21, '#271f2b', 3);
    sq(cx - 12, -10, 24, 13, '#271f2b', 3);
    sq(cx - 10, -11, 20, 16, shadow, 3);
    sq(cx - 8, -13, 16, 19, shadow, 3);
    sq(cx - 11, -9, 22, 12, shadow, 3);
    sq(cx - 10, -10, 20, 12, h, 3);
    sq(cx - 8, -12, 16, 16, h, 3);
    sq(cx - 11, -7, 22, 7, h, 3);
    if (style === 1 || style === 7) {
      for (let [x, y, w, hh] of [
        [-10, -12, 5, 5],
        [-6, -15, 6, 6],
        [-1, -14, 5, 3],
        [4, -13, 4, 5],
        [7, -11, 4, 5],
        [-12, -6, 4, 6],
      ])
        base(cx + x, y, w, hh);
      box(cx - 10, -9, 18, 9, h);
      box(cx - 7, -12, 14, 7, h);
    }
    if (style === 5) {
      base(cx - 10, -10, 19, 14);
      sq(cx - 11, -8, 22, 16, outline, 2);
      sq(cx - 10, -8, 20, 15, h, 2);
      box(cx - 8, 5, 16, 2, shadow);
      box(cx - 8, -12, 15, 9, h);
    }
    if (style === 4 || style === 3) {
      sq(cx - 12, -3, 21, 13, outline, 2);
      sq(cx - 11, -3, 19, 12, shadow, 2);
      box(cx - 10, -4, 17, 10, h);
      const len = style === 4 ? 8 : 4;
      for (let k = 0; k < 5; k++) {
        let dy = ~~(rd() * 3);
        box(cx - 10 + 4 * k, 5, 3, len + dy, outline);
        box(cx - 10 + 4 * k, 4, 3, len + dy, shadow);
        box(cx - 9 + 4 * k, 1, 1, len + dy, shine);
      }
      box(cx - 8, 3, 13, 4, h);
    }
    if (style === 7) {
      sq(cx - 13, -3, 10, 17, outline, 3);
      sq(cx - 12, -2, 8, 14, h, 2);
      box(cx - 10, -1, 3, 2, shine);
      box(cx - 12, 1, 7, 2, color);
      box(cx - 12, 10, 5, 2, shadow);
    }
    // Broken highlight band and strands, cap or hair clips.
    box(cx - 7, -9, 4, 2, shine);
    box(cx - 5, -10, 4, 1, shine);
    box(cx, -9, 2, 1, shine);
    box(cx + 4, -8, 3, 1, shine);
    box(cx - 9, -7, 3, 1, shine);
    for (let n = 0; n < 4; n++) {
      let x = cx - 8 + n * 5;
      box(x, -2 + ~~(rd() * 4), 2, 2, shadow);
      if (style !== 4 && style !== 3) box(x + 1, 3, 2, 2, shadow);
    }
    if (style === 2) {
      sq(cx - 12, -13, 23, 11, outline, 3);
      sq(cx - 9, -15, 17, 10, outline, 3);
      sq(cx - 11, -12, 21, 9, color, 3);
      sq(cx - 8, -14, 15, 10, color, 2);
      box(cx - 11, -6, 21, 2, dark);
      box(cx - 6, -13, 5, 1, light);
      box(cx - 1, -14, 1, 8, dark);
      box(cx - 4, -6, 8, 2, outline);
      if (side) {
        sq(cx + 8, -8, 10, 4, outline);
        box(cx + 9, -7, 8, 2, dark);
      }
    } else if (style === 6 || style === 5) {
      box(cx + 4, -6, 5, 2, '#ffe76d');
      box(cx + 5, -3, 4, 1, '#f9986d');
    }
    if (side) {
      sq(5, -2, 5, 6, outline);
      sq(6, -1, 3, 4, skin);
      box(6, 0, 1, 2, tan);
    }
    ctx.restore();
    // Low-backed classroom chair, chrome feet.
    sq(-12, 15, 24, 10, '#353144', 2);
    sq(-11, 16, 22, 8, '#45516d', 2);
    box(-10, 16, 20, 2, '#8498ae');
    box(-10, 18, 20, 4, '#60799b');
    box(-8, 19, 1, 1, '#b3c5c6');
    box(7, 19, 1, 1, '#b3c5c6');
    ctx.restore();
  }
  let desks = [],
    pupils = [],
    packs = [];
  const scenery = new Map();
  function prepare() {
    for (let i = 0; i < 64; i++) {
      desks.push(sprite(126, 74, () => table(i)));
      pupils.push(
        [0, 1, 2].map((q) =>
          [0, 1, 2].map((state) => sprite(52, 58, () => person(i, q, state === 1 ? 1 : 0, state === 2))),
        ),
      );
    }
    packs = problems.map((p) => [false, true].map((s) => sprite(21, 25, () => balloon(10, 10, p.color, s))));
  }
  const layouts = [
    [],
    [[60, -6]],
    [
      [54, -9],
      [70, -3],
    ],
    [
      [49, -4],
      [77, -3],
      [63, -16],
    ],
    [
      [47, -7],
      [78, -5],
      [62, 1],
      [64, -20],
    ],
    [
      [47, -7],
      [78, -6],
      [62, 2],
      [56, -23],
      [72, -21],
    ],
    [
      [48, -3],
      [62, 4],
      [76, -2],
      [55, -16],
      [69, -15],
      [63, -28],
    ],
    [
      [47, -4],
      [61, 4],
      [75, -3],
      [54, -17],
      [68, -15],
      [81, -16],
      [62, -29],
    ],
    [
      [44, -3],
      [58, 5],
      [72, 0],
      [51, -16],
      [65, -14],
      [79, -14],
      [58, -28],
      [72, -27],
    ],
    [
      [45, -4],
      [59, 4],
      [73, -1],
      [51, -17],
      [65, -14],
      [79, -14],
      [44, -29],
      [58, -29],
      [72, -27],
    ],
    [
      [45, -4],
      [59, 4],
      [73, 0],
      [51, -17],
      [65, -14],
      [79, -14],
      [45, -29],
      [59, -28],
      [73, -27],
      [66, -40],
    ],
  ];
  function bouquet(x, y, ids, sec, t, active) {
    if (!ids.length) return;
    let small = ids.length > 5,
      coords = layouts[ids.length].map(([a, b], j) => {
        const age = active.get(ids[j]);
        let d = age == null ? 1 : Math.min(1, Math.max(0, age) / 0.86);
        let X = x + a + R(Math.sin(sec * 1.6 + t + j * 0.5) * 1.55),
          Y = y + b + R(Math.sin(sec * 2.2 + j * 2 + t) * 0.8);
        if (d < 1) {
          Y += R((1 - d) ** 2 * 34 - 5 * Math.sin(Math.PI * d));
          X += R((1 - d) * 6);
        }
        return [X, Y];
      });
    for (const [X, Y] of coords) {
      let n = R((x + 49 + X) / 2) + 2,
        m = R((y + 21 + Y) / 2) + 2;
      line(x + 49, y + 21, n, m, '#6a4938');
      line(n, m, X, Y + 6, '#664736');
    }
    box(x + 48, y + 20, 4, 2, '#5b3638');
    box(x + 49, y + 22, 1, 5, '#503839');
    for (let i = coords.length - 1; i >= 0; i--) {
      let [X, Y] = coords[i];
      draw(packs[ids[i]][small ? 1 : 0], X - 10, Y - 10);
    }
  }
  for (let size = 11; size <= Math.max(26, problems.length); size++)
    layouts[size] = Array.from({ length: size }, (_, j) => [
      41 + (j % 4) * 13 + (Math.floor(j / 4) % 2) * 4,
      3 - Math.floor(j / 4) * 12 - (j % 2) * 3,
    ]);
  /*@RUNNER*/
  const acPattern = `..xxx....xxxx. .xx.xx..xx.... xx...xx.xx.... xx...xx.xx.... xxxxxxx.xx.... xx...xx..xx... xx...xx..xxxx.`;
  function cheers(x, y, time, first) {
    if (time > 2.1) return;
    x -= 48;
    let dy = -13 - R(Math.min(time * 13, 5));
    ctx.save();
    ctx.globalAlpha = Math.min(1, (2.1 - time) * 2.4);
    sq(x - 15, y + dy, 30, 14, '#28323f', 2);
    sq(x - 14, y + dy + 1, 28, 12, first ? '#fbca43' : '#38c879', 2);
    tri(x, y + dy + 14, 3, 4, '#28323f');
    tri(x, y + dy + 13, 2, 3, first ? '#fbca43' : '#38c879');
    const col = first ? '#372c35' : '#fffce3';
    map(x - 8, y + dy + 3, { x: col }, acPattern);
    box(x + 7, y + dy + 3, 2, 4, col);
    box(x + 7, y + dy + 8, 2, 2, col);
    let r = rand(475);
    for (let i = 0; i < 22; i++) {
      let x1 = R(x + 27 + (r() - 0.5) * 82 * Math.min(1, time * 2)),
        y1 = R(y - 10 - 11 * Math.sin(Math.min(Math.PI, time * 3)) + (r() - 0.5) * 49 + 19 * time);
      if (Math.abs(x1 - x) < 16 && y1 < y - 10) continue;
      let c = ['#fffcd7', '#ffdb43', '#59fbce', '#ff6c5c', '#68a1fd'][i % 5];
      box(x1, y1, 2, 2, c);
      if (i % 6 === 0) sparkle(x1, y1, c, 2);
    }
    ctx.restore();
  }
  function clock(sec) {
    let v = sec / 3600 + 9;
    for (let [z, d, w, c] of [
      [v / 12, 5, 2, '#463d3c'],
      [v % 1, 8, 1, ink],
      [sec / 60, 8, 1, '#d35d41'],
    ])
      line(152, 27, 152 + R(Math.sin(z * 2 * Math.PI) * d), 27 - R(Math.cos(z * 2 * Math.PI) * d), c, w);
    dot(152, 27, outline);
  }
  function render(
    canvas,
    score,
    time,
    secs,
    marks,
    hover,
    player,
    reduced,
    solo = false,
    alone = false,
    extras = {},
  ) {
    const hall = extras.layout;
    ({ W, H, cols, centers, rows } = hall);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    if (!desks.length) prepare();
    if (!scenery.has(W)) scenery.set(W, sprite(W, H, background));
    set(canvas);
    draw(scenery.get(W));
    ctx.save();
    ctx.translate((W - 600) / 2, 0);
    clock(time + (Regional.site.start ?? 32400) - 32400);
    ctx.restore();
    if (!reduced) {
      let rr = rand(217);
      for (let k = 0; k < 35; k++) {
        let z = secs * 0.38 + rr() * 15;
        let dx = R(rr() * 250 + Math.cos(z) * 6),
          dy = R(rr() * 220 + Math.sin(z) * 8);
        if (dx < dy + 80 && Math.sin(z * 2) > 0.3) box(dx, dy, 1, 1, '#fffee5de');
      }
    }
    for (let spot = 0; spot < hall.ids.length; spot++) {
      const id = hall.ids[spot],
        x = centers[spot % cols],
        y = rows[Math.floor(spot / cols)];
      if (id < 0) {
        ctx.save();
        ctx.globalAlpha = 0.76;
        draw(desks[spot], x - 62, y - 20);
        ctx.restore();
        box(x - 18, y - 12, 36, 18, '#273041');
        box(x + 15, y + 7, 2, 1, '#77767b');
        continue;
      }
      const look = id < 64 ? id : 12 + (id % 52);
      const team = score.teams[id],
        solved = team.cells
          .map((c, p) => ({ ac: c.ac, p }))
          .filter((c) => c.ac != null && !extras.pending?.has(id * 64 + c.p))
          .sort((a, b) => a.ac - b.ac)
          .map((c) => c.p);
      const active = new Map();
      let age = Infinity,
        first = false;
      for (const m of marks)
        if (m.team === id) {
          let dt = secs - m.time;
          active.set(m.p, dt);
          if (dt < age) {
            age = dt;
            first = m.first;
          }
        }
      const hot = hover === id;
      if (hot || player === id) {
        sq(x - 57, y - 6, 114, 66, hot ? '#fff9c6d8' : '#fff1a273', 3);
        for (let a of [-1, 1])
          for (let b of [-1, 1]) {
            let xx = x + a * 56,
              yy = y + 27 + b * 32;
            const c = hot ? '#fffdf1' : '#fff59b';
            line(xx, yy, xx - a * 10, yy, c, 2);
            line(xx, yy, xx, yy - b * 10, c, 2);
          }
      }
      draw(desks[look], x - 62, y - 20);
      if (alone && player !== id) {
        box(x - 18, y - 12, 36, 18, '#202636');
        continue;
      }
      if ((secs * 2 + id * 0.64) % 2 < 1) {
        box(x + 8, y, 2, 2, '#ffffdc');
      }
      if (age >= 0 && age < 2 && !reduced) {
        box(x - 18, y - 12, 36, 18, '#173d39');
        map(x - 7, y - 7, { x: '#67f7a3' }, acPattern);
      }
      if (!alone || player === id)
        for (let i of solo ? [1] : [0, 2, 1]) {
          let X = x + (i - 1) * 31,
            Y = y + (i === 1 ? 26 : 22);
          let f =
            !reduced && age < 1.58 && Math.sin(age * 8 - i * 0.7) > 0.03
              ? 2
              : (secs * (2 + i * 0.51) + id + i) % 6 < 1.45
                ? 1
                : 0;
          if (id === player) {
            const actor = extras.slots?.[i] ?? i;
            if (actor >= 0) draw(customPupil(actor, i, f), X - 25, Y - 27);
          } else draw(pupils[look][i][f], X - 25, Y - 27);
        }
      if (id === player) {
        const seat = extras.seat ?? 1;
        myMark(x + (seat - 1) * 31, y + (seat === 1 ? 0 : -4), secs, reduced, age < 2);
      }
      bouquet(x, y, solved, secs, id, active);
    }
    if (extras.riders) for (const j of extras.riders) runner(j);
    if (!reduced) {
      const seen = new Set();
      for (let j = marks.length - 1; j >= 0; j--) {
        const m = marks[j],
          dt = secs - m.time;
        if (dt < 2.1 && !seen.has(m.team)) {
          seen.add(m.team);
          const spot = hall.spots.get(m.team);
          if (spot != null) cheers(centers[spot % cols], rows[~~(spot / cols)], dt, m.first);
        }
      }
    }
  }
  function changeProblems(data) {
    if (problems === data) return;
    for (const p of problems) delete icons[p.l];
    problems = data;
    for (const p of problems)
      icons[p.l] = sprite(19, 27, () => {
        box(9, 20, 1, 3, ink);
        box(10, 23, 1, 2, ink);
        box(9, 25, 1, 2, ink);
        balloon(9, 9, p.color);
      }).toDataURL();
    packs = problems.map((p) => [false, true].map((s) => sprite(21, 25, () => balloon(10, 10, p.color, s))));
  }
  root.Art = { render, icons, portrait, changeProblems };
})(globalThis);
