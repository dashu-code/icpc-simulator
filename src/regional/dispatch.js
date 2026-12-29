// Separate the public verdict from the physical balloon: one order, one runner, one handoff.
(function (root) {
  'use strict';
  const staff = [
    { name: '小满', shirt: '#2ec4a7', cap: '#1aa58d', shade: '#14695f' },
    { name: '阿哲', shirt: '#5589e6', cap: '#477cde', shade: '#32529a' },
    { name: '小夏', shirt: '#ec7855', cap: '#ef795a', shade: '#a34a39' },
    { name: '小纪', shirt: '#9870dc', cap: '#905ed3', shade: '#6c439b' },
  ];
  const key = (i, p) => i * 64 + p;
  function create(rng = Math.random) {
    const waiting = [],
      pending = new Set(),
      jobs = [],
      recent = [],
      seen = new Set();
    let last = -1,
      gate = 0;
    function reset() {
      waiting.length = 0;
      pending.clear();
      jobs.length = 0;
      recent.length = 0;
      seen.clear();
      last = -1;
      gate = 0;
    }
    function add(team, p, t) {
      const id = key(team, p);
      if (seen.has(id)) return;
      seen.add(id);
      pending.add(id);
      waiting.push({ team, p, t });
    }
    function advance(dt, tableOf, speed = 1, cols = 4) {
      const columns = Number.isFinite(cols) && cols >= 1 ? Math.floor(cols) : 4;
      const events = []; // Large replay speeds compress walking, never the player's own celebration.
      const base = Math.min(8, Math.max(1, Math.sqrt(speed / 5)));
      // Compress busy fast-forward intervals without skipping a runner or shortening our own delivery.
      const rate =
        speed < 10 ? base : Math.max(base, Math.min(36, base + Math.max(0, waiting.length - 2) * 2.8));
      gate -= dt * rate;
      for (let i = jobs.length - 1; i >= 0; i--) {
        const j = jobs[i];
        const duration = j.phase === 'walk' ? j.walk : j.phase === 'tie' ? 0.6 : j.walk * 0.83;
        j.u += (dt * (j.team === 9 ? 1 : rate)) / duration;
        if (j.u < 1) continue;
        j.u = 0;
        if (j.phase === 'walk') {
          j.phase = 'tie';
          events.push({ type: 'arrive', ...j });
        } else if (j.phase === 'tie') {
          pending.delete(key(j.team, j.p));
          j.phase = 'back';
          recent.unshift({ ...j, table: tableOf(j.team) });
          if (recent.length > 20) recent.pop();
          events.push({ type: 'tie', ...j });
        } else jobs.splice(i, 1);
      }
      if (gate <= 0 && waiting.length && jobs.length < staff.length) {
        // One person per aisle: if it is occupied, get another aisle's oldest order moving.
        const busy = new Set(jobs.map((j) => tableOf(j.team) % columns));
        let idx = waiting.findIndex((w) => w.team === 9 && !busy.has(tableOf(9) % columns));
        if (idx < 0) idx = waiting.findIndex((w) => !busy.has(tableOf(w.team) % columns));
        if (idx >= 0) {
          const active = jobs.map((j) => j.worker),
            available = staff.map((_, i) => i).filter((i) => !active.includes(i));
          const pool = available.length > 1 ? available.filter((i) => i !== last) : available;
          const worker = pool[Math.floor(rng() * pool.length)],
            o = waiting.splice(idx, 1)[0],
            spot = tableOf(o.team);
          const walk = Math.min(
            6.2,
            1.45 + (columns - 1 - (spot % columns)) * 0.32 + Math.floor(spot / columns) * 0.46 + rng() * 0.27,
          );
          const j = { ...o, worker, phase: 'walk', u: 0, walk };
          jobs.push(j);
          events.push({ type: 'start', ...j });
          last = worker;
          gate = 0.34 + rng() * 0.24;
        }
      }
      return events;
    }
    return { reset, add, advance, waiting, jobs, recent, pending, missing: (t, p) => pending.has(key(t, p)) };
  }
  const api = { create, staff };
  root.BalloonDesk = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
