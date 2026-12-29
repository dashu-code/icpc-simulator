// The shirt, pointer and face in the dialogue identify the actual keyboard seat.
function myMark(x, y, s, reduced, cheering) {
  const j = !reduced && Math.sin(s * 3.4) > 0.1 ? 1 : 0;
  const Y = y - 8 + j;
  if (!cheering) {
    tri(x, Y, 7, 10, '#312840');
    tri(x, Y + 1, 5, 7, '#ffcc27');
    box(x - 3, Y + 2, 6, 1, '#fff6a1');
  }
  sq(x - 6, y + 36, 13, 6, '#ffd43c', 1);
  box(x - 5, y + 36, 11, 1, '#ffe284');
  map(x - 5, y + 37, { k: '#73442e' }, 'k.k.kk..k.k .k..k.k.k.k .k..k.k.k.k .k..kk..kkk');
}
function portrait(who, staff = null) {
  return sprite(40, 40, () => {
    const shirt = staff?.shirt || ['#fa637a', '#ffc436', '#5698ef', '#54b9a4'][who],
      hair = ['#663529', '#292639', '#3a2f32', '#734026'][who],
      skin = '#ffcf94',
      edge = '#302638';
    sq(3, 32, 34, 13, edge, 3);
    sq(5, 33, 30, 10, shirt, 3);
    box(8, 34, 3, 6, tint(shirt, -0.2));
    box(29, 34, 3, 6, tint(shirt, -0.2));
    if (!who) {
      sq(0, 15, 9, 20, edge, 2);
      sq(1, 16, 7, 18, hair, 2);
      sq(1, 9, 9, 9, edge, 2);
      sq(2, 10, 7, 7, hair, 2);
      box(2, 17, 6, 2, '#ffc130');
    }
    sq(4, 8, 32, 19, edge, 3);
    sq(6, 4, 28, 27, edge, 3);
    sq(10, 2, 20, 31, edge, 2);
    sq(5, 9, 30, 16, hair, 3);
    sq(7, 5, 26, 21, hair, 2);
    sq(11, 3, 18, 16, hair, 2);
    sq(4, 20, 32, 8, edge, 2);
    sq(5, 21, 30, 5, skin, 2);
    sq(8, 14, 24, 16, edge, 2);
    sq(11, 19, 18, 14, edge);
    sq(9, 14, 22, 15, skin, 2);
    box(12, 18, 16, 13, skin);
    box(14, 31, 12, 1, '#d78b62');
    box(8, 10, 23, 6, hair);
    box(10, 14, 4, 4, hair);
    box(13, 15, 3, 2, hair);
    box(18, 13, 4, 5, hair);
    box(22, 15, 2, 2, hair);
    box(28, 14, 4, 5, hair);
    if (who === 1 || who === 2) {
      sq(12, 0, 7, 6, edge);
      box(14, 1, 4, 5, hair);
      box(25, 3, 7, 4, hair);
    }
    box(9, 9, 3, 3, tint(hair, 0.33));
    box(11, 7, 6, 2, tint(hair, 0.3));
    box(18, 7, 2, 2, tint(hair, 0.28));
    box(24, 8, 4, 2, tint(hair, 0.22));
    for (const x of [14, 25]) {
      box(x, 20, 2, 4, edge);
      box(x - 1, 20, 3, 1, edge);
      box(x - 3, 25, 4, 2, '#fb9375');
      if (who === 2) {
        box(x - 4, 18, 10, 1, edge);
        box(x - 4, 19, 1, 5, edge);
        box(x + 5, 19, 1, 5, edge);
        box(x - 3, 24, 8, 1, edge);
      }
    }
    box(18, 27, 4, 1, edge);
    box(17, 26, 1, 1, edge);
    box(22, 26, 1, 1, edge);
    box(15, 32, 10, 2, edge);
    box(17, 34, 6, 2, '#fff3de');
    box(19, 36, 2, 4, tint(shirt, -0.32));
    if (who === 3) {
      sq(4, 2, 32, 14, edge, 3);
      sq(5, 3, 30, 12, staff?.cap || '#219f92', 3);
      box(6, 13, 28, 2, staff?.shade || '#197566');
      box(17, 6, 6, 5, '#fff8d3');
    }
  }).toDataURL();
}
const costumeCache = new Map();
function customPupil(actor, slot, f) {
  const k = actor * 9 + slot * 3 + f;
  if (!costumeCache.has(k))
    costumeCache.set(
      k,
      sprite(52, 58, () => person(9, actor, f === 1 ? 1 : 0, f === 2, slot)),
    );
  return costumeCache.get(k);
}
function runner(j) {
  // From the front-right door to the correct aisle, then to the right edge of the desk.
  const done = j.phase === 'back',
    walking = j.phase !== 'tie',
    walk = done ? 1 - j.u : walking ? j.u : 1;
  const endX = centers[j.spot % cols] + 68,
    endY = rows[Math.floor(j.spot / cols)] + 34,
    turnY = 74,
    startX = W - 42;
  const width = Math.abs(endX - startX),
    distance = (width + endY - turnY) * walk;
  const x = R(startX + Math.sign(endX - startX) * Math.min(width, distance)),
    y = R(turnY + Math.max(0, distance - width)),
    phase = walking ? R(distance / 10) % 2 : 0;
  const h = '#42313b',
    s = ['#ffce99', '#e3a270', '#ffcb99', '#efb17b'][j.worker],
    shirt = j.staff.shirt,
    c = j.staff.shade;
  oval(x + 2, y, 12, 3, '#63291844');
  for (let i of [-1, 1]) {
    let f = phase === (i > 0 ? 1 : 0) ? 1 : 0;
    sq(x + 4 * i - 3, y - 10, 6, 9 + f, outline);
    box(x + 4 * i - 2, y - 9, 4, 6, '#425372');
    box(x + 4 * i - 2, y - 3 + f, 5, 2, '#f7ebd2');
  }
  sq(x - 9, y - 21, 19, 15, h, 2);
  sq(x - 8, y - 20, 17, 13, shirt, 2);
  box(x - 7, y - 9, 15, 2, c);
  box(x - 5, y - 20, 2, 9, '#f0d353');
  box(x + 3, y - 20, 2, 9, '#f0d353');
  frame(x - 3, y - 15, 7, 6, outline, '#fff7db');
  for (let i of [-1, 1]) {
    sq(x + 9 * i - 2, y - 18, 5, 8, outline);
    box(x + 9 * i - 1, y - 17, 3, 6, s);
  }
  sq(x - 10, y - 38, 21, 20, h, 3);
  sq(x - 9, y - 34, 19, 15, s, 3);
  box(x - 5, y - 27, 2, 3, outline);
  box(x + 4, y - 27, 2, 3, outline);
  box(x - 1, y - 22, 3, 1, '#b66453');
  sq(x - 11, y - 39, 23, 12, outline, 3);
  sq(x - 10, y - 38, 21, 9, j.staff.cap, 3);
  box(x - 10, y - 31, 21, 2, c);
  box(x - 2, y - 36, 5, 4, '#ffffdd');
  if (j.worker === 1 || j.worker === 3) {
    frame(x - 7, y - 29, 6, 5, '#392f3a', '#deb58d');
    frame(x + 2, y - 29, 6, 5, '#392f3a', '#deb58d');
    box(x - 1, y - 28, 3, 1, outline);
    box(x - 4, y - 27, 1, 2, ink);
    box(x + 4, y - 27, 1, 2, ink);
  }
  if (j.worker === 2 || j.worker === 0) {
    sq(x + 9, y - 32, 5, 12, outline);
    sq(x + 10, y - 31, 3, 9, '#694033');
  }
  if (!done) {
    const bx = x - 10,
      by = y - 45 + phase;
    line(x - 9, y - 14, bx, by + 8, outline);
    balloon(bx, by, problems[j.p].color);
  } else if (distance > width) {
    sq(x - 9, y - 30, 19, 11, outline, 2);
    sq(x - 8, y - 30, 17, 10, '#563d38', 2);
    box(x - 4, y - 18, 9, 5, '#fef4de');
    box(x - 2, y - 17, 5, 3, c);
  }
}
