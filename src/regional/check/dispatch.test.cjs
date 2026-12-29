const test = require('node:test');
const assert = require('node:assert/strict');
const { create, staff } = require('../dispatch.js');

const TABLE_OF = (id) => id;
const RNG = () => 0.5;
const close = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

test('4/6/8 列（12/24/48 桌）密集队列全部送达，且全程不重复志愿者、不撞过道', () => {
  for (const [cols, tables] of [
    [4, 12],
    [6, 24],
    [8, 48],
  ]) {
    const d = create(RNG);
    const perTeam = 6;
    for (let team = 0; team < tables; team++) {
      for (let p = 0; p < perTeam; p++) d.add(team, p, team * 100 + p);
    }
    const total = tables * perTeam;
    assert.equal(d.waiting.length, total, `${cols} 列队列应全部入队`);

    const counts = { start: 0, arrive: 0, tie: 0 };
    let steps = 0;
    while ((d.jobs.length || d.waiting.length) && steps < 50000) {
      const events = d.advance(0.1, TABLE_OF, 1, cols);
      for (const e of events) counts[e.type] = (counts[e.type] || 0) + 1;

      const workers = d.jobs.map((j) => j.worker);
      assert.equal(new Set(workers).size, workers.length, `${cols} 列：同一志愿者不能同时接两单`);
      assert.ok(d.jobs.length <= staff.length, `${cols} 列：进行中任务不能超过志愿者人数`);

      const aisles = d.jobs.map((j) => TABLE_OF(j.team) % cols);
      assert.equal(new Set(aisles).size, aisles.length, `${cols} 列：同一过道不能同时有两人`);
      steps++;
    }

    assert.ok(steps < 50000, `${cols} 列模拟应在限定步数内完成`);
    assert.equal(d.waiting.length, 0, `${cols} 列等待队列应清空`);
    assert.equal(d.jobs.length, 0, `${cols} 列进行中任务应清空`);
    assert.equal(d.pending.size, 0, `${cols} 列待送达集合应清空`);
    assert.deepEqual(counts, { start: total, arrive: total, tie: total }, `${cols} 列每单各阶段事件数`);
    assert.equal(d.recent.length, Math.min(20, total), `${cols} 列最近送达最多保留 20 条`);
  }
});

test('4 名志愿者同时工作时互不重复', () => {
  const d = create(RNG);
  for (let team = 0; team < 8; team++) d.add(team, team, team);
  for (let i = 0; i < 6; i++) {
    d.advance(0.5, TABLE_OF, 1, 8);
    const workers = d.jobs.map((j) => j.worker);
    assert.equal(new Set(workers).size, workers.length);
  }
  assert.equal(d.jobs.length, 4);
  assert.deepEqual(
    [...d.jobs.map((j) => j.worker)].sort((a, b) => a - b),
    [0, 1, 2, 3],
  );
});

test('过道互斥使用实际列数，并能让不同过道的订单并行', () => {
  const cols = 6;
  const d = create(RNG);
  d.add(0, 0, 1); // 0 号桌：0 列
  d.add(6, 0, 2); // 6 号桌：同为 0 列（在 6 列布局下撞道）
  d.add(1, 0, 3); // 1 号桌：1 列
  const first = d.advance(0.01, TABLE_OF, 1, cols);
  assert.deepEqual(
    first.map((e) => e.type),
    ['start'],
  );
  assert.equal(first[0].team, 0);

  const second = d.advance(0.5, TABLE_OF, 1, cols);
  const starts = second.filter((e) => e.type === 'start');
  assert.equal(starts.length, 1);
  assert.equal(starts[0].team, 1, '应跳过占道的 6 号桌，改派另一条过道的 1 号桌');
  assert.ok(
    d.waiting.some((w) => w.team === 6),
    '6 号桌应仍留在等待队列',
  );

  for (let i = 0; i < 5000 && (d.jobs.length || d.waiting.length); i++) {
    const events = d.advance(0.1, TABLE_OF, 1, cols);
    for (const e of events) {
      if (e.type === 'start' && e.team === 6) {
        assert.ok(!d.jobs.some((j) => j.team === 0), '0 号桌未离开时 6 号桌不能起送');
      }
    }
    const aisles = d.jobs.map((j) => TABLE_OF(j.team) % cols);
    assert.equal(new Set(aisles).size, aisles.length);
  }
  assert.equal(d.jobs.length, 0);
  assert.equal(d.waiting.length, 0);
});

test('6/8 列下同余 4 但不同实际列的桌可并行', () => {
  for (const cols of [6, 8]) {
    const d = create(RNG);
    d.add(0, 0, 1);
    d.add(4, 0, 2); // 与 0 号桌在 %4 下同列，但实际列不同
    const first = d.advance(0.01, TABLE_OF, 1, cols);
    assert.equal(first[0].team, 0);
    const second = d.advance(0.5, TABLE_OF, 1, cols);
    const starts = second.filter((e) => e.type === 'start');
    assert.equal(starts.length, 1, `${cols} 列：4 号桌应可直接起送`);
    assert.equal(starts[0].team, 4);
    assert.equal(d.jobs.length, 2);
    assert.equal(new Set(d.jobs.map((j) => TABLE_OF(j.team) % cols)).size, 2);
  }
});

test('同一队同一题不重复入队、不重复送达，完成后仍去重', () => {
  const d = create(RNG);
  d.add(3, 5, 100);
  d.add(3, 5, 200);
  d.add(3, 5, 300);
  assert.equal(d.waiting.length, 1);
  assert.equal(d.waiting[0].t, 100);
  assert.equal(d.pending.size, 1);
  assert.equal(d.missing(3, 5), true);

  const start = d.advance(0.01, TABLE_OF, 1, 4);
  assert.equal(start[0].type, 'start');
  assert.equal(start[0].t, 100);
  d.add(3, 5, 400); // 进行中再次入队
  assert.equal(d.waiting.length, 0);

  let ties = 0;
  let tieEvent = null;
  for (let i = 0; i < 10000 && d.jobs.length; i++) {
    const events = d.advance(0.1, TABLE_OF, 1, 4);
    for (const e of events) {
      if (e.type === 'start') assert.fail('不应出现第二次开始');
      if (e.type === 'tie') {
        ties++;
        tieEvent = e;
      }
    }
  }
  assert.equal(ties, 1);
  assert.equal(tieEvent.t, 100);
  assert.equal(d.missing(3, 5), false);
  assert.equal(d.pending.size, 0);
  assert.equal(d.recent.length, 1);
  assert.equal(d.recent[0].p, 5);
  assert.equal(d.recent[0].table, 3);

  d.add(3, 5, 999); // 已送达后再次入队
  assert.equal(d.waiting.length, 0);
  assert.equal(d.pending.size, 0);
  assert.equal(d.missing(3, 5), false);
});

test('本人优先，本人过道被占时回退到其他队', () => {
  const d = create(RNG);
  d.add(2, 0, 1);
  d.add(9, 0, 2); // 本人（9 号桌）
  const first = d.advance(0.01, TABLE_OF, 1, 4);
  assert.equal(first.length, 1);
  assert.equal(first[0].team, 9, '本人订单应插到前面先派');
  assert.equal(d.waiting.length, 1);
  assert.equal(d.waiting[0].team, 2);

  d.add(9, 1, 3); // 本人过道此时已被占用
  d.add(3, 0, 4);
  const second = d.advance(0.5, TABLE_OF, 1, 4);
  const starts = second.filter((e) => e.type === 'start');
  assert.equal(starts.length, 1);
  assert.equal(starts[0].team, 2, '本人过道忙时应派最早可派的 2 号桌');
  assert.ok(
    d.waiting.some((w) => w.team === 9 && w.p === 1),
    '本人订单应继续等待过道',
  );
});

test('开始、到达、系好、返回与完成清空', () => {
  const d = create(RNG);
  d.add(0, 2, 77);
  const started = d.advance(0.01, TABLE_OF, 1, 4);
  assert.equal(started.length, 1);
  const start = started[0];
  assert.equal(start.type, 'start');
  assert.equal(start.team, 0);
  assert.equal(start.p, 2);
  assert.equal(start.t, 77);
  assert.equal(start.phase, 'walk');
  assert.equal(start.u, 0);
  assert.ok(typeof start.walk === 'number' && start.walk > 0);
  assert.equal(d.jobs.length, 1);
  assert.equal(d.jobs[0].phase, 'walk');
  assert.equal(d.missing(0, 2), true);

  let steps = 0;
  let arrive = null;
  while (!arrive && steps < 5000) {
    const events = d.advance(0.1, TABLE_OF, 1, 4);
    steps++;
    for (const e of events) {
      assert.notEqual(e.type, 'tie', '未到达前不应系好');
      if (e.type === 'arrive') arrive = e;
    }
  }
  assert.ok(arrive, '应产生到达事件');
  assert.equal(arrive.phase, 'tie');
  assert.equal(arrive.u, 0);
  assert.equal(d.jobs[0].phase, 'tie');
  assert.equal(d.missing(0, 2), true, '到达后系好前仍在待送达集合');

  let tie = null;
  while (!tie && steps < 10000) {
    const events = d.advance(0.1, TABLE_OF, 1, 4);
    steps++;
    for (const e of events) if (e.type === 'tie') tie = e;
  }
  assert.ok(tie, '应产生系好事件');
  assert.equal(tie.phase, 'back');
  assert.equal(tie.u, 0);
  assert.equal(d.missing(0, 2), false);
  assert.equal(d.pending.size, 0);
  assert.equal(d.recent.length, 1);
  assert.equal(d.recent[0].team, 0);
  assert.equal(d.recent[0].table, 0);
  assert.equal(d.recent[0].t, 77);
  assert.equal(d.jobs.length, 1);
  assert.equal(d.jobs[0].phase, 'back');

  const backEvents = [];
  while (d.jobs.length && steps < 20000) {
    const events = d.advance(0.1, TABLE_OF, 1, 4);
    backEvents.push(...events);
    steps++;
  }
  assert.equal(d.jobs.length, 0, '返回后任务应清空');
  assert.equal(d.waiting.length, 0);
  assert.equal(d.pending.size, 0);
  assert.deepEqual(backEvents, [], '返回阶段结束不应再发事件');
  assert.deepEqual(d.advance(0.1, TABLE_OF, 1, 4), [], '空队列推进应无事件');
});

test('reset 清空队列、待送、进行中、最近记录、去重历史与门控/上次志愿者', () => {
  const d = create(() => 0);
  d.add(1, 0, 10);
  d.advance(0.01, TABLE_OF, 1, 4);
  assert.equal(d.jobs.length, 1);
  assert.equal(d.jobs[0].worker, 0);
  d.add(2, 1, 20);
  assert.equal(d.waiting.length, 1);
  assert.equal(d.pending.size, 2);

  let tied = false;
  for (let i = 0; i < 5000 && !tied; i++) {
    const events = d.advance(0.1, TABLE_OF, 1, 4);
    if (events.some((e) => e.type === 'tie')) tied = true;
  }
  assert.ok(tied);
  assert.ok(d.recent.length >= 1);

  d.reset();
  assert.equal(d.waiting.length, 0);
  assert.equal(d.jobs.length, 0);
  assert.equal(d.recent.length, 0);
  assert.equal(d.pending.size, 0);
  assert.equal(d.missing(1, 0), false);
  assert.equal(d.missing(2, 1), false);

  d.add(1, 0, 30); // 去重历史应已清空
  assert.equal(d.waiting.length, 1);
  assert.equal(d.pending.size, 1);
  assert.equal(d.missing(1, 0), true);
  const restarted = d.advance(0, TABLE_OF, 1, 4); // gate 归零后应可立即开始
  assert.equal(restarted.length, 1);
  assert.equal(restarted[0].type, 'start');
  assert.equal(restarted[0].worker, 0, 'last 重置后首次仍可选 0 号志愿者');
});

test('4 列行走时间保持旧公式，6/8 列随距离增加且单程不超过 6.2 秒', () => {
  const startWalk = (spot, cols, jitter, passCols) => {
    const seq = [0, jitter, 0];
    let call = 0;
    const d = create(() => {
      const value = seq[call++];
      return value === undefined ? 0 : value;
    });
    d.add(spot, 0, 1);
    const events = passCols ? d.advance(0.01, TABLE_OF, 1, cols) : d.advance(0.01, TABLE_OF);
    assert.equal(events.length, 1);
    assert.equal(events[0].type, 'start');
    return events[0].walk;
  };

  for (let spot = 0; spot < 12; spot++) {
    const expected = 1.45 + (3 - (spot % 4)) * 0.32 + Math.floor(spot / 4) * 0.46 + 0.27 * 0.5;
    assert.ok(close(startWalk(spot, 4, 0.5, true), expected), `4 列第 ${spot} 桌应保持旧值`);
    assert.ok(close(startWalk(spot, 4, 0.5, false), expected), `省略 cols 时第 ${spot} 桌应等同于 4 列`);
  }
  assert.ok(close(startWalk(0, 4, 1, true), 1.45 + 3 * 0.32 + 0.27), '4 列最远单程旧值不变');

  for (const cols of [6, 8]) {
    const total = cols === 6 ? 24 : 48;
    let maxWalk = 0;
    for (let spot = 0; spot < total; spot++) {
      const walk = startWalk(spot, cols, 1, true);
      const expected = Math.min(
        6.2,
        1.45 + (cols - 1 - (spot % cols)) * 0.32 + Math.floor(spot / cols) * 0.46 + 0.27,
      );
      assert.ok(close(walk, expected), `${cols} 列第 ${spot} 桌行走时间`);
      assert.ok(walk <= 6.2 + 1e-9, `${cols} 列第 ${spot} 桌不能超过 6.2 秒`);
      maxWalk = Math.max(maxWalk, walk);
    }
    const nearest = startWalk(cols - 1, cols, 1, true);
    assert.ok(maxWalk > nearest, `${cols} 列最远桌应比最近桌更久`);
    assert.ok(maxWalk <= 6.2 + 1e-9);
  }
  assert.ok(close(startWalk(40, 8, 1, true), 6.2), '8 列最远角落封顶 6.2 秒');
});

test('本人不随回放倍速加速，其他志愿者会加速', () => {
  const dt = 0.5;
  const speed = 80;
  const rate = Math.min(8, Math.max(1, Math.sqrt(speed / 5)));
  assert.ok(rate > 1);
  const tableOf = () => 0;
  const progress = (team) => {
    const d = create(RNG);
    d.add(team, 0, 1);
    const started = d.advance(0.001, tableOf, speed, 4);
    assert.equal(started[0].type, 'start');
    const walk = started[0].walk;
    d.advance(dt, tableOf, speed, 4);
    return { u: d.jobs[0].u, walk };
  };
  const me = progress(9);
  const other = progress(0);
  assert.ok(close(me.walk, other.walk));
  assert.ok(close(me.u, dt / me.walk), '本人进度不乘 rate');
  assert.ok(close(other.u, (dt * rate) / other.walk), '其他志愿者进度乘 rate');
});

test('48 桌 300 倍速密集回放能及时消化积压，全部任务仍逐单送达', () => {
  const d = create(RNG);
  let sent = 0,
    arrived = 0,
    tied = 0;
  for (let frame = 0; frame < 600; frame++) {
    if (frame < 450 && frame % 3 === 0) {
      const k = frame / 3;
      d.add(100 + (k % 48), Math.floor(k / 48), frame * 12);
      sent++;
    }
    for (let e of d.advance(0.04, (id) => id - 100, 300, 8)) {
      if (e.type === 'arrive') arrived++;
      if (e.type === 'tie') tied++;
    }
    assert.ok(d.waiting.length < 22, '快速回放不应积压几十张单');
  }
  assert.equal(sent, 150);
  assert.equal(sent, arrived);
  assert.equal(sent, tied);
  assert.equal(d.pending.size, 0);
});
