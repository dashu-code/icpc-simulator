// Pixel-art postcards. The same scene is used for the trip preview and moving through its legs.
(function (root) {
  'use strict';
  const W = 480,
    R = Math.round,
    edge = '#30364b';
  let c, rand;
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(R(x), R(y), R(w), R(h));
  }
  function frame(x, y, w, h, color, o = edge) {
    rect(x, y, w, h, o);
    rect(x + 1, y + 1, w - 2, h - 2, color);
  }
  function dot(x, y, color) {
    rect(x, y, 1, 1, color);
  }
  function oval(x, y, w, h, col) {
    for (let i = -h; i <= h; i++) {
      let t = R(w * Math.sqrt(1 - (i / (h + 0.1)) ** 2));
      rect(x - t, y + i, 2 * t + 1, 1, col);
    }
  }
  function line(x, y, X, Y, col, t = 1) {
    const n = Math.max(1, Math.abs(X - x), Math.abs(Y - y));
    for (let i = 0; i <= n; i++) rect(x + ((X - x) * i) / n, y + ((Y - y) * i) / n, t, t, col);
  }
  function place(x, y, f, s = 1) {
    c.save();
    c.translate(R(x), R(y));
    c.scale(s, s);
    f();
    c.restore();
  }
  const font = {
    I: '11111001000010000100001000010011111',
    C: '01110100011000010000100001000101110',
    P: '11110100011000111110100001000010000',
  };
  function word(x, y, col, k = 2) {
    [...'ICPC'].forEach((ch, i) =>
      [...font[ch]].forEach((v, j) => {
        if (+v) rect(x + (i * 7 + (j % 5)) * k, y + Math.floor(j / 5) * k, k, k, col);
      }),
    );
  }
  function cloud(x, y, s = 1) {
    place(
      x,
      y,
      () => {
        for (const [x0, w, h] of [
          [0, 13, 4],
          [13, 12, 9],
          [23, 14, 17],
          [34, 12, 12],
          [45, 10, 6],
          [54, 9, 3],
        ]) {
          oval(x0, 0, w, h, '#d6f1ff');
          oval(x0, -2, w - 1, h - 1, '#fffef1');
        }
        rect(-12, 0, 75, 4, '#fffef1');
        rect(-9, 4, 71, 3, '#d6f1ff');
        rect(0, 7, 52, 3, '#d6f1ff');
        rect(12, 9, 27, 5, '#d6f1ff');
        rect(15, 13, 16, 5, '#d6f1ff');
        rect(4, 5, 28, 1, '#f8fffd');
      },
      s,
    );
  }
  function sky(H, t, speed) {
    for (let y = 0; y < H; y += 3) {
      let f = y / H;
      rect(0, y, W, 3, `rgb(${R(91 + 151 * f)},${R(175 + 62 * f)},${R(235 - 35 * f)})`);
    }
    oval(384, 47, 27, 27, '#fff8ad45');
    oval(384, 47, 21, 21, '#fffbe09c');
    oval(384, 47, 18, 18, '#fff8b9');
    for (let [x, y, k] of [
      [-10, 70, 1],
      [150, 34, 1],
      [353, 77, 1],
      [26, 22, 0.55],
      [259, 56, 0.52],
      [468, 33, 0.8],
      [198, 107, 0.62],
    ])
      cloud(((((x + 150 - t * speed * k) % 660) + 660) % 660) - 150, y + (H > 240 ? 12 : 0), k);
    for (let i = 0; i < 5; i++) {
      let x = 51 + i * 17 + Math.sin(t * 0.7) * 3,
        y = 43 - (i % 3) * 7 + Math.cos(t * 0.6 + i) * 2,
        d = Math.sin(t * 4 + i) > 0 ? 2 : -1;
      line(x - 3, y - d, x, y, '#49687c');
      line(x, y, x + 3, y - d, '#49687c');
    }
  }
  function mountains(h, t) {
    for (let i = 0; i < 3; i++) {
      for (let x = 0; x < 480; x += 2) {
        const a = x + t * (3 + i * 5);
        let k = R(
          17 + 8 * Math.sin(a * 0.019 + i) + 8 * Math.cos(a * 0.042 + i * 3) + 3 * Math.cos(a * 0.078),
        );
        rect(x, h - k, 2, k + 34, ['#91bdc9', '#7aadac', '#62a48b'][i]);
      }
      h += 12;
    }
  }
  function tuft(x, y, s, light) {
    let pal = light
      ? ['#376e56', '#519346', '#75b64a', '#afcf54', '#d9e779']
      : ['#225255', '#31775b', '#46965b', '#70b653', '#9bd560'];
    oval(x, y, s, s, pal[0]);
    oval(x, y - 2, s, s - 1, pal[1]);
    for (let j = 0; j < 14; j++) {
      const a = R((rand() - 0.5) * s * 1.6),
        b = R((rand() - 0.5) * s * 1.5);
      oval(x + a, y + b - 2, 2 + R(rand() * 3), 2 + R(rand() * 2), pal[1 + ~~(rand() * 2)]);
      if (b <= 2) {
        rect(x + a - 2, y + b - 5, 5, 2, pal[3]);
        rect(x + a - 1, y + b - 6, 3, 1, pal[4]);
      }
    }
  }
  function tree(x, y, s, light = 0) {
    place(
      x,
      y,
      () => {
        frame(-4, -55, 9, 56, '#955a3e', '#643e35');
        rect(-3, -46, 2, 44, '#cd8a50');
        line(1, -16, 18, -40, '#634335', 4);
        line(-1, -20, -19, -41, '#78503a', 3);
        for (let [x, y, k] of [
          [-18, -45, 16],
          [16, -45, 15],
          [0, -44, 18],
          [-9, -60, 17],
          [12, -61, 14],
          [0, -73, 13],
        ])
          tuft(x, y, k, light);
      },
      s,
    );
  }
  function pennants(a, b, y, drop) {
    const Y = (x) => R(y + drop * Math.sin(((x - a) / (b - a)) * Math.PI));
    for (let x = a; x <= b; x++) dot(x, Y(x), '#585257');
    for (let x = a + 9, j = 0; x < b; x += 15, j++) {
      let top = Y(x),
        col = ['#ee6350', '#ffc534', '#3c93ee', '#ff976a', '#7dcf99'][j % 5];
      for (let h = 0; h < 11; h++) {
        let k = R(5 - h / 2);
        rect(x - k, top + h, k * 2 + 1, 1, h === 0 ? '#885b46' : col);
      }
      rect(x - 2, top + 2, 4, 1, '#fff6b6');
    }
  }
  function lamp(x, y) {
    place(x, y, () => {
      frame(-3, -6, 7, 7, '#58758a');
      frame(-1, -53, 3, 48, '#8397a6');
      frame(-5, -62, 11, 13, '#ffec9c');
      rect(-6, -63, 13, 2, edge);
      rect(-4, -65, 9, 2, edge);
      rect(-1, -68, 3, 3, edge);
      rect(-3, -60, 3, 8, '#fffde6');
      rect(0, -60, 1, 10, '#816b57');
      rect(-3, -49, 7, 2, edge);
    });
  }
  function arch(x, y, w, h, color) {
    oval(x, y, w, w, color);
    rect(x - w, y, w * 2 + 1, h, color);
  }
  function clockTower(x, y) {
    place(x, y, () => {
      const brick = '#b9684c',
        cream = '#fff0c9',
        rim = '#784339';
      for (let k of [-1, 1]) {
        const X = k < 0 ? -145 : 49;
        frame(X, -83, 97, 84, brick, rim);
        rect(X, -85, 97, 7, cream);
        rect(X, -87, 98, 3, '#75392e');
        for (let j = 0; j < 11; j++) rect(X + 3, -72 + j * 7, 90, 1, '#d17b56');
        for (let n = 0; n < 3; n++)
          for (let i = 0; i < 5; i++) {
            let xx = X + 6 + 18 * i,
              yy = -73 + n * 24;
            frame(xx, yy, 12, 17, cream, rim);
            frame(xx + 2, yy + 2, 8, 13, '#5a8597', '#435669');
            rect(xx + 3, yy + 3, 6, 3, '#8fbdc3');
            rect(xx + 6, yy + 2, 1, 13, '#efc99c');
            rect(xx + 2, yy + 7, 8, 1, '#e6c192');
            rect(xx - 1, yy + 16, 14, 2, '#f8db9e');
          }
        rect(X, -52, 97, 3, '#ebaf7a');
      }
      frame(-25, -130, 51, 65, brick, rim);
      rect(-21, -127, 43, 44, '#c87e57');
      for (let i = 0; i < 5; i++) frame(-18 + i * 8, -91, 5, 12, '#426074', rim);
      frame(-28, -134, 57, 6, cream, rim);
      for (let i = 0; i < 18; i++) rect(-28 + i, -135 - i, 57 - 2 * i, 1, i % 4 ? '#456074' : '#364761');
      rect(-9, -155, 19, 4, edge);
      rect(-7, -156, 15, 2, '#fbd58d');
      frame(-2, -178, 4, 23, '#c5ad72');
      rect(1, -177, 23, 12, '#c3413a');
      rect(1, -177, 15, 10, '#ef5b41');
      rect(4, -175, 3, 3, '#ffe872');
      oval(0, -111, 15, 15, rim);
      oval(0, -111, 14, 14, '#f4cc86');
      oval(0, -111, 12, 12, edge);
      oval(0, -111, 11, 11, '#fff9d6');
      for (let i = 0; i < 12; i++)
        rect(9 * Math.cos((i * Math.PI) / 6), -111 + 9 * Math.sin((i * Math.PI) / 6), 1, 2, '#7b5035');
      line(0, -111, 6, -117, edge, 2);
      line(0, -111, -5, -115, edge, 2);
      frame(-53, -79, 107, 77, '#e9aa74', rim);
      frame(-58, -83, 117, 6, '#fff0ca', rim);
      for (let i = 0; i < 20; i++) {
        let w = 56 - i * 2.8;
        rect(-w, -84 - i, 2 * w + 1, 1, i % 4 ? '#f3d39c' : '#fff0c1');
      }
      line(-58, -84, 0, -105, rim, 3);
      line(0, -105, 58, -84, rim, 3);
      oval(0, -92, 5, 5, '#a16340');
      oval(0, -92, 3, 3, '#f5b93c');
      frame(-49, -77, 99, 20, '#2b5a72', rim);
      word(-25, -74, cream);
      for (let k of [-1, 1]) {
        rect(k * 36 - 5, -68, 11, 2, '#ffce5e');
        rect(k * 36 - 1, -70, 3, 6, '#ffce5e');
      }
      for (let j of [-30, 0, 30]) {
        arch(j, -33, 12, 32, rim);
        arch(j, -33, 10, 32, '#2b4151');
        rect(j - 8, -30, 17, 28, '#517084');
        rect(j, -30, 1, 27, '#ffda95');
        rect(j - 7, -28, 5, 14, '#80b8c4');
        rect(j + 3, -28, 5, 14, '#75a2b3');
      }
      for (let j of [-46, -15, 15, 46]) {
        frame(j - 5, -57, 11, 53, '#d69a60', rim);
        rect(j - 3, -54, 5, 48, cream);
        frame(j - 7, -57, 15, 5, cream, rim);
        frame(j - 7, -10, 15, 9, cream, rim);
      }
      for (let i = 0; i < 4; i++) frame(-58 - i * 3, -3 + i * 3, 117 + i * 6, 4, '#fce2b3', '#ad7956');
    });
  }
  function student(x, y, id, active, t = 0, walk = false) {
    place(x, y, () => {
      const cloth = ['#e3636b', '#ffc331', '#5287db'][id],
        hair = ['#75422c', '#323040', '#4d3537'][id],
        bag = ['#25676e', '#a75132', '#3a4676'][id];
      oval(0, 0, 13, 3, '#6e543344');
      const step = walk ? R(Math.sin(t * 11) * 2) : 0;
      for (let k of [-1, 1]) {
        frame(k * 4 - 3, -13, 7, 11, '#41475d');
        frame(k * 4 - 3, -4 + step * k, 8, 5, '#fff8d9');
        frame(k * 10 - 3, -27 + step * k, 7, 14, cloth);
        frame(k * 10 - 2, -16 + step * k, 5, 5, '#f9b780');
      }
      frame(-10, -29, 21, 19, cloth);
      rect(-8, -27, 2, 13, '#fff4a477');
      frame(-8, -26, 17, 17, bag);
      frame(-6, -18, 13, 7, bag);
      rect(-5, -17, 11, 1, '#ffe0a2');
      rect(0, -15, 2, 3, '#e2ab48');
      rect(-2, -23, 5, 3, '#ffe29f');
      frame(-12, -40, 25, 12, '#ffca8b');
      frame(-11, -47, 23, 19, hair);
      frame(-13, -44, 27, 11, hair);
      rect(-10, -45, 21, 13, hair);
      rect(-9, -49, 18, 5, edge);
      rect(-8, -48, 16, 5, hair);
      rect(-8, -45, 7, 2, '#fff4c435');
      rect(-4, -46, 5, 1, '#fff4c435');
      if (id === 0) {
        frame(-15, -40, 7, 16, hair);
        rect(-14, -39, 5, 3, '#f8c35a');
      }
      if (id === 1) {
        rect(3, -51, 5, 4, edge);
        rect(7, -52, 4, 2, edge);
        rect(-9, -30, 19, 3, '#ffda68');
      }
      if (id === 2) {
        rect(-8, -48, 4, 3, hair);
        rect(-13, -38, 5, 2, '#4e79db');
      }
      if (active) {
        for (let j = 0; j < 7; j++) {
          rect(-7 + j, -66 + j, 15 - 2 * j, 1, edge);
          if (j > 0 && j < 6) rect(-5 + j, -66 + j, 11 - 2 * j, 1, '#ffcf35');
        }
      }
    });
  }
  function campus(H, t, team, move = false, arrival = false) {
    const ground = H - 69,
      sh = H < 245;
    sky(H, t, 2);
    mountains(ground - 57, t * 0.05);
    rect(0, ground - 16, W, H - ground + 16, '#82b959');
    for (let i = 0; i < 13; i++) tree(i * 42 + ~~(rand() * 18), ground - 16, 0.72 + rand() * 0.45, i % 2);
    place(240, ground - 7, () => clockTower(0, 0), sh ? 0.59 : 1);
    for (let y = 0; y <= H - ground + 8; y++) {
      let w = (sh ? 52 : 74) + y * 1.48;
      rect(240 - w, ground - 5 + y, w * 2, 1, '#dfab74');
      rect(245 - w, ground - 5 + y, w * 2 - 10, 1, '#f6ce90');
      if (y % 17 === 0) rect(245 - w, ground - 5 + y, w * 2 - 10, 1, '#e9b47a');
    }
    for (let i = -4; i <= 4; i++) line(240 + i * 16, ground + 5, 240 + i * 43, H, '#dea76b');
    for (let x = 0; x < 480; x += 8) {
      if (Math.abs(x - 240) > 86) tuft(x, ground - 4, 9, 1);
    }
    for (let k of [-1, 1]) {
      let x = k < 0 ? 0 : 339;
      frame(x, ground - 18, 142, 31, '#c0794e', '#724839');
      rect(x, ground - 20, 142, 5, '#ffdf9e');
      for (let i = 0; i < 3; i++) {
        rect(x, ground - 10 + i * 8, 141, 1, '#9e603d');
        for (let j = 0; j < 7; j++) rect(x + 6 + (i % 2) * 10 + j * 20, ground - 17 + i * 8, 1, 7, '#ad6542');
      }
      const base = k < 0 ? 135 : 345;
      frame(base - 11, ground - 37, 23, 51, '#ca8655', '#78483e');
      frame(base - 13, ground - 40, 27, 6, '#fff1be', '#78483e');
      frame(base - 9, ground - 33, 19, 42, '#ffdea2', '#9d6542');
      frame(base - 6, ground - 30, 13, 36, '#33536a');
      for (let z = 0; z < 3; z++) {
        rect(base - 3, ground - 25 + z * 9, 7, 2, '#ffde6f');
        rect(base - 1, ground - 27 + z * 9, 2, 6, '#ffde6f');
      }
      lamp(240 + k * 87, ground + 14);
      tree(240 + k * 191, ground + 24, sh ? 1.45 : 1.9, 0);
      tree(240 + k * 237, ground + 13, sh ? 1.75 : 2.35, 1);
    }
    for (let x = 0; x < 480; x += 5) {
      if (Math.abs(x - 240) > 134 + rand() * 6) {
        tuft(x, ground + 34, 9, x % 2);
        for (let j = 0; j < 2; j++) {
          let y = ground + 40 + rand() * 23;
          rect(x, y, 4, 3, ['#fff7b0', '#ffd443', '#f68c60'][~~(rand() * 3)]);
          rect(x + 1, y - 1, 2, 5, '#fffddd');
        }
      }
    }
    for (let k of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const x = 240 + k * (125 + j * 22);
        tuft(x, H - 1, 12, j % 2);
        rect(x, H - 10 - (j % 3), 4, 3, '#ffda5d');
      }
    }
    if (sh) {
      pennants(-4, 159, 2, 18);
      pennants(321, 486, 2, 18);
    } else {
      pennants(-4, 174, 13, 30);
      pennants(306, 486, 13, 30);
    }
    const slots = team || [0, 1, 2];
    for (let j of [0, 2, 1])
      if (slots[j] >= 0) {
        let id = slots[j],
          x = 240 + (j - 1) * (sh ? 33 : 42);
        student(
          x,
          H - (j === 1 ? 10 : 16) + (move ? Math.sin(t * 12 + j) : 0),
          id,
          id === 1 && (move || arrival),
          t + j,
          move,
        );
      }
  }
  function city(t, H, dest) {
    const y = H - 59;
    mountains(y - 24, t);
    for (let j = 0; j < 22; j++) {
      let x = ((((j * 28 - ~~(t * 9) + 1200) % 616) + 616) % 616) - 56,
        h = R(13 + rand() * 52);
      let col = ['#78a2b8', '#7893a4', '#689298', '#91adbd'][j % 4];
      rect(x, y - h, 25, h, col);
      rect(x, y - h, 4, h, '#b5cbd0');
      rect(x + 5, y - h - 3, 15, 3, col);
      for (let yy = y - h + 3; yy < y - 3; yy += 6)
        for (let a = 6; a < 23; a += 5) rect(x + a, yy, 3, 3, rand() > 0.42 ? '#bde1ea' : '#ffe0a5');
    }
    const x = 415 - (R(t * 4) % 265);
    if (dest === '迪拜') {
      for (let i = 0; i < 10; i++) {
        let w = 23 - i * 2;
        rect(x - w, y - i * 13, w * 2, i * 13, '#477f9c');
        rect(x - w, y - i * 13, 4, i * 13, '#cde6de');
      }
      rect(x, y - 137, 1, 28, '#536481');
    }
    if (dest === '上海') {
      rect(x - 4, y - 100, 8, 98, '#e7dedc');
      rect(x - 1, y - 115, 2, 23, '#cd6960');
      for (let k of [36, 80]) {
        oval(x, y - k, 11, 10, '#834e64');
        oval(x, y - k - 2, 10, 7, '#f88179');
        rect(x - 5, y - k - 6, 3, 3, '#fff0c6');
      }
    }
    if (['西安', '杭州', '成都', '南京', '武汉', '南昌', '北京'].includes(dest)) {
      for (let i = 0; i < 5; i++) {
        const w = 21 - i * 2;
        rect(x - w + 7, y - i * 15 - 14, w * 2 - 14, 14, '#dd9254');
        for (let j = -1; j < 2; j++) rect(x - 2 + 7 * j, y - i * 15 - 12, 4, 9, '#9e4934');
        for (let k = 0; k < 5; k++) rect(x - w - k, y - i * 15 - 18 + k, 2 * (w + k), 1, '#315465');
        rect(x - w - 4, y - i * 15 - 14, 2 * w + 9, 1, '#c6954c');
      }
      line(x, y - 91, x, y - 75, '#8c5642', 2);
    }
    for (let i = 0; i < 39; i++) {
      let x = ((((i * 15 - R(t * 39)) % 585) + 585) % 585) - 30;
      tuft(x, y - 3, 10, i % 2);
    }
  }
  function train(x, y) {
    place(x, y, () => {
      for (let j = 0; j < 5; j++) {
        let left = -j * 120;
        frame(left - 119, -39, 118, 39, '#f8f9e9');
        rect(left - 119, -35, 118, 4, '#d4e8f3');
        rect(left - 118, -31, 116, 15, '#2c4864');
        for (let i = 0; i < 8; i++) {
          let xx = left - 114 + i * 14;
          rect(xx, -29, 10, 10, '#74b5d6');
          line(xx, -20, xx + 7, -29, '#abdbed');
        }
        rect(left - 119, -13, 118, 5, '#3490d1');
        rect(left - 119, -7, 118, 2, '#e8ac42');
        rect(left - 119, -4, 118, 4, '#8897ab');
        frame(left - 24, -35, 14, 32, '#bbd8e6');
        rect(left - 21, -30, 8, 13, '#305673');
        rect(left - 77, -1, 50, 3, edge);
      }
      for (let j = 0; j < 38; j++) {
        let w = R(2 + Math.sqrt(j) * 10 + j * 0.74);
        rect(-4, -39 + j, w + 1, 1, edge);
        if (j > 0 && j < 37) rect(-5, -39 + j, w - 1, 1, j >= 34 ? '#95aabd' : '#f8f9ef');
        if (j > 6 && j < 18) rect(-5, -39 + j, w - 4, 1, '#315373');
        if (j > 7 && j < 14) rect(7, -39 + j, w - 22, 1, '#79adce');
        if (j > 24 && j < 30) rect(-6, -39 + j, w - 1, 1, '#398dd0');
        if (j > 30 && j < 33) rect(-5, -39 + j, w - 3, 1, '#e8ac42');
      }
      rect(63, -14, 8, 3, '#fff998');
      word(1, -19, '#304b78', 1);
    });
  }
  function bus(x, y, small) {
    place(x, y, () => {
      let paint = small ? '#ffa934' : '#417dc9';
      frame(-75, -54, 147, 52, paint);
      frame(-66, -58, 119, 5, '#fbf8ec');
      frame(-58, -61, 36, 4, '#9caebe');
      rect(-73, -53, 143, 33, '#fffbdf');
      frame(-71, -48, 140, 25, '#305073');
      for (let i = 0; i < 9; i++) {
        let xx = -68 + i * 15;
        rect(xx, -46, 12, 20, '#75b5c9');
        line(xx, -31, xx + 9, -45, '#b6e4e1', 2);
        if (i < 7) {
          oval(xx + 6, -33, 4, 4, ['#3b3641', '#643e36', '#503937'][i % 3]);
          rect(xx + 3, -29, 7, 3, ['#ffc037', '#ee805e', '#5091da'][i % 3]);
        }
      }
      rect(-74, -22, 145, 3, '#ffc64a');
      frame(36, -46, 16, 43, '#83b3c2');
      rect(43, -45, 2, 42, edge);
      rect(-75, -7, 146, 3, '#294c76');
      word(-12, -17, '#ffffda', 1);
      rect(64, -15, 7, 5, '#fff755');
      rect(-74, -14, 4, 6, '#cd4d3c');
      frame(71, -5, 5, 3, '#848fa1');
      for (let xx of [-47, 52]) {
        oval(xx, -4, 10, 10, edge);
        oval(xx, -4, 6, 6, '#bdcbd5');
        oval(xx, -4, 3, 3, '#44465a');
      }
    });
  }
  function plane(x, y, t) {
    place(x, y, () => {
      for (let j = 0; j < 3; j++) rect(-165 - j * 27, j * 3 - 4, 54 + j * 12, 1, '#f9ffffa0');
      for (let i = 0; i < 47; i++) {
        rect(-107 + R(i * 0.5), -44 + i, 17 + R(i * 0.27), 1, edge);
        if (i) rect(-105 + R(i * 0.5), -44 + i, 13 + R(i * 0.27), 1, i < 10 ? '#ffcf47' : '#3a7bcb');
      }
      for (let k = -13; k < 14; k++) {
        const dx = R(Math.sqrt(1 - (k / 14) ** 2) * 28);
        rect(-75 - dx, k, 149 + 2 * dx, 1, edge);
        if (k > -13 && k < 13)
          rect(
            -74 - dx,
            k,
            147 + 2 * dx,
            1,
            k > 7 ? '#b7d8e5' : k > 3 ? '#4d8bd2' : k === 3 ? '#ffca45' : '#fffdf1',
          );
      }
      for (let z = -12; z < 13; z++) {
        rect(-80 + z, -2, 2, 1, '#f6fafd');
      }
      for (let i = 0; i < 18; i++) frame(-65 + i * 7, -6, 4, 6, '#5c97af');
      frame(65, -9, 8, 12, '#e4f1f5');
      rect(79, -8, 11, 5, '#284967');
      line(89, -8, 95, -4, '#284967', 2);
      for (let j = 0; j < 31; j++) {
        const left = -20 - j * 2;
        rect(left, 4 + j, 57 - j, 1, edge);
        if (j > 0 && j < 30)
          rect(left + 2, 4 + j, 53 - j, 1, j > 24 ? '#367bcf' : j > 21 ? '#ffce54' : '#d9e6ee');
      }
      frame(6, 12, 30, 11, '#4882c4');
      oval(35, 17, 3, 5, edge);
      rect(11, 13, 18, 2, '#6eaddd');
      frame(-89, -30, 6, 5, '#ffc644');
      if (R(t * 3) % 2) rect(-85, 34, 4, 2, '#ff5b3d');
    });
  }
  // A separate check-in hall at the destination. Campus computer rooms retain the red school buildings.
  function venue(H, to, slots) {
    sky(H, 0, 2);
    city(0, H, to);
    const y = H - 68;
    rect(0, y, W, 70, '#e7c698');
    for (let j = 0; j < 6; j++) {
      rect(0, y + 5 + j * j * 3, 480, 1, '#d4b589');
    }
    for (let i = -10; i < 11; i++) line(240 + i * 30, y, 240 + i * 52, H, '#d6b688');
    place(240, y, () => {
      for (let d of [-1, 1]) {
        let x = d === -1 ? -151 : 78;
        frame(x, -66, 74, 67, '#d29b6f', '#875946');
        rect(x + 2, -65, 69, 4, '#fff2b8');
        for (let row = 0; row < 2; row++)
          for (let j = 0; j < 5; j++) {
            let left = x + 6 + 13 * j,
              top = -55 + 26 * row;
            frame(left, top, 9, 22, '#5182a1', '#473d43');
            rect(left + 1, top + 1, 7, 6, '#99d3e7');
            rect(left, top + 9, 9, 1, '#efdbb2');
          }
        frame(x - 3, -70, 80, 5, '#f4eade');
      }
      frame(-87, -74, 175, 75, '#305375');
      for (let i = 0; i < 13; i++) {
        let x = -82 + i * 13;
        frame(x, -68, 10, 65, '#659eb4');
        rect(x + 1, -65, 8, 21, '#98cfdd');
        line(x + 1, -50, x + 7, -58, '#dff8f2');
        rect(x, -20, 10, 1, '#263d55');
      }
      for (let h = 0; h < 25; h++) {
        const w = R(Math.sqrt(1 - (h / 25) ** 2) * 90);
        rect(-w, -72 - h, w * 2, 1, h > 21 ? '#fff3cf' : h > 18 ? '#536f8d' : h % 5 ? '#386183' : '#608da4');
      }
      frame(-99, -76, 199, 6, '#fff2cc');
      frame(-90, -72, 181, 4, '#ecb45a');
      frame(-49, -66, 99, 25, '#21364c');
      word(-25, -61, '#fffaf0');
      for (let d of [-1, 1]) {
        for (let i = 0; i < 3; i++) oval(d * (33 + i * 5), -54, 2, 2, ['#f76b60', '#ffca4b', '#69adf4'][i]);
        frame(d * 80 - 3, -67, 7, 68, '#ecf1e4');
        frame(d * 51 - 3, -40, 7, 41, '#fff1d0');
      }
      frame(-61, -39, 123, 6, '#f6da9a');
      for (let j = -2; j < 3; j++) {
        frame(j * 18 - 8, -32, 17, 33, '#29516c');
        rect(j * 18 - 6, -30, 12, 21, '#80bcca');
        rect(j * 18, -31, 1, 29, '#f0dbae');
      }
      for (let i = 0; i < 4; i++) frame(-92 - i * 3, -2 + i * 3, 185 + i * 6, 4, '#ffedc5', '#9b7e63');
    });
    for (const k of [-1, 1]) {
      tree(240 + k * 198, y + 2, 1.15, k === 1);
      tree(240 + k * 225, y + 10, 1.37, k === -1);
      lamp(240 + k * 153, y + 12);
      for (let j = 0; j < 9; j++) tuft(240 + k * (144 + j * 13), y + 25, 10, j % 2);
      const x = 240 + k * 105;
      for (let j = 0; j < 5; j++) {
        const u = x + ((j % 3) - 1) * 9,
          v = y - 44 - (j % 2) * 13 - (j === 4 ? 22 : 0);
        line(u, v, x, y + 15, '#495467');
        oval(u, v, 7, 9, edge);
        oval(u, v - 1, 6, 8, ['#3f94f5', '#e86560', '#ffc442', '#75ba66', '#bc8bdb'][j]);
        rect(u - 4, v - 5, 2, 4, '#ffe9c2');
      }
      frame(x - 10, y + 6, 21, 14, '#356590');
      rect(x - 7, y + 9, 15, 3, '#ffc14e');
    }
    pennants(-10, 137, 0, 19);
    pennants(343, 490, 0, 19);
    for (let j of [0, 2, 1])
      if (slots[j] >= 0) student(240 + (j - 1) * 34, H - (j === 1 ? 9 : 15), slots[j], slots[j] === 1);
  }
  function draw(
    canvas,
    { type = 'campus', to = '', t = 0, moving = false, slots, landing = false, local = false } = {},
  ) {
    if (!canvas) return;
    let H = canvas.height;
    c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    let seed = 179;
    rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    if (landing && !local) {
      venue(H, to, slots || [0, 1, 2]);
      return;
    }
    if (type === 'campus' || type === 'walk') {
      // Wider previews show extra tree cover instead of stretching the students or cutting off their feet.
      const margin = (canvas.width - W) / 2;
      c.save();
      c.translate(margin, 0);
      campus(H, t, slots, moving && !landing, landing);
      c.restore();
      if (margin > 0) {
        c.save();
        c.scale(-1, 1);
        c.drawImage(canvas, margin, 0, margin, H, -margin, 0, margin, H);
        c.drawImage(canvas, W, 0, margin, H, -canvas.width, 0, margin, H);
        c.restore();
      }
      return;
    }
    sky(H, t, type === 'air' ? 27 : 5);
    const s = moving ? t : 0,
      y = H - 50;
    if (type === 'air') {
      city(s * 0.35, H, to);
      for (let i = 0; i < 9; i++)
        cloud(((((i * 91 + 900 - R(s * 43)) % 819) + 819) % 819) - 130, H - 30 + R(Math.cos(i) * 12), 1.75);
      rect(0, H - 9, W, 9, '#dbf2fc');
      plane(236 + R(Math.sin(t * 0.6) * 12), H * 0.44 + Math.sin(t * 1.8) * 3, t);
    } else {
      city(s, H, to);
      rect(0, y - 2, W, 70, '#719d56');
      if (type === 'rail') {
        rect(0, y - 65, W, 1, '#6d787a');
        rect(0, y - 61, W, 1, '#546677');
        for (let i = 0; i < 4; i++) {
          const a = ((((i * 185 - R(s * 109)) % 740) + 740) % 740) - 91;
          rect(a, y - 78, 3, 80, '#62677a');
          line(a, y - 74, a + 19, y - 66, '#505565');
          rect(a, y - 68, 22, 2, '#80899b');
        }
        rect(0, y, W, 7, '#554d50');
        rect(0, y + 2, W, 2, '#bbcadd');
        frame(-2, y + 6, W + 4, 17, '#afbdc3');
        rect(0, y + 10, W, 5, '#748395');
        for (let i = 0; i < 5; i++) {
          let a = ((((i * 141 - R(s * 113)) % 705) + 705) % 705) - 68;
          frame(a, y + 22, 21, 30, '#9aa3a7');
        }
        train(289 + Math.sin(t * 0.64) * 28, y);
      } else {
        rect(0, y, W, 39, '#51596d');
        rect(0, y + 1, W, 3, '#ffeac5');
        for (let j = 0; j < 13; j++)
          rect(((((j * 51 - R(s * 116)) % 663) + 663) % 663) - 51, y + 25, 30, 3, '#ffefa4');
        rect(0, y + 33, W, 5, '#cbc0a1');
        bus(236 + R(20 * Math.sin(t * 0.72)), y + 10 + R(Math.sin(t * 9)), type === 'metro');
      }
      for (let i = 0; i < 39; i++) {
        let x = ((((i * 16 - R(s * 176)) % 624) + 624) % 624) - 30;
        tuft(x, H + 4, 11, i % 3);
        if (i % 4 === 1) rect(x, H - 8, 4, 4, '#ffd14e');
      }
    }
  }
  root.TripArt = { draw };
})(globalThis);
