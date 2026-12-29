(function () {
  'use strict';
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)],
    MAIN = $('#main'),
    modal = $('#modal'),
    canvas = $('#room'),
    code = $('#code');
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const sym = {
    left: '<path d="M15 5l-7 7 7 7"/>',
    pin: '<path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2"/>',
    path: '<circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/><path d="M7 19h10a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h10"/>',
    grid: '<rect width="8" height="7" x="2" y="3" rx="1"/><rect width="8" height="7" x="14" y="3" rx="1"/><rect width="8" height="7" x="2" y="14" rx="1"/><rect width="8" height="7" x="14" y="14" rx="1"/>',
    globe:
      '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.3" ry="9.5"/><path d="M2 12h20"/>',
    people:
      '<circle cx="9" cy="7" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2H2ZM16 4a3 3 0 0 1 0 6m2 3q4 1 4 7h-3"/>',
    page: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    play: '<path fill="currentColor" stroke="none" d="M5 4q0-2 2-1l13 8q2 1 0 2L7 21q-2 1-2-1Z"/>',
    pause:
      '<rect x="5" y="4" width="5" height="16" stroke="none" rx="1" fill="currentColor"/><rect x="14" y="4" width="5" height="16" stroke="none" rx="1" fill="currentColor"/>',
    next: '<path fill="currentColor" stroke="none" d="M3 5Q3 3.5 5 4.5L15 11q1.5 1 0 2L5 19.5Q3 20.5 3 19Z"/><path stroke-width="3.3" d="M19 5v14"/>',
    muted: '<path d="M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6"/>',
    audio: '<path d="M11 4 5 9H2v6h3l6 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 7v.5"/>',
    reset: '<path d="M3 11a9 9 0 1 1 2.7 7.3M3 4v7h7"/>',
    pen: '<path d="m4 15 11-11a3.5 3.5 0 0 1 5 5L9 20l-6 1zM14 6l4 4"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    expand: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',
    chat: '<path d="M5 4h14q2 0 2 2v9q0 2-2 2h-9l-6 4v-4H3V6q0-2 2-2ZM8 9h8m-8 4h5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12 12 13.5M12 17v.1"/>',
    close: '<path d="m6 6 12 12m0-12L6 18"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    send: '<path d="m21 3-7 18-4-7-7-4zM10 14 21 3"/>',
    stop: '<rect x="5" y="5" width="14" height="14" fill="currentColor" rx="2"/>',
  };
  const icon = (k) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${sym[k]}</svg>`;
  const pix = (k) => `<img src="${Art.icons[k] || Art.icons[P[0].l]}" alt="">`;
  $$('[data-i]').forEach((el) => (el.outerHTML = icon(el.dataset.i)));
  $$('[data-pic]').forEach((el) => (el.src = Art.icons[el.dataset.pic] || Art.icons[Regional.problems[0].l]));
  const fav = document.createElement('link');
  fav.rel = 'icon';
  fav.href = Art.icons.logo;
  document.head.append(fav);
  const pad = (n) => String(~~n).padStart(2, '0'),
    fmt = (t) => [pad(t / 3600), pad((t / 60) % 60), pad(t % 60)].join(':'),
    V = {
      RJ: '未通过（时间估算）',
      OLE: '输出超限',
      NO: '无输出',
      AC: '通过',
      CE: '编译错误',
      WA: '答案错误',
      TLE: '运行超时',
      RE: '运行错误',
      '?': '封榜中',
    };
  const ME = 9,
    M = 12,
    END = 18000,
    LOCK = 14400,
    CUT = 728,
    REDUCED = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let site = Regional.site,
    ISCD = site.s === 'chengdu',
    T = Regional.teams,
    P = Regional.problems,
    N = T.length,
    KEY = '',
    replay = [],
    inMatch = false;
  const faces = [0, 1, 2, 3].map((n) => Art.portrait(n));
  $('#headshot').src = faces[1];
  const schools = {
    北京大学: '北京大学',
    北京交通大学: '北京交大',
    中山大学: '中山大学',
    中国人民大学: '中国人大',
    重庆理工大学: '重庆理工',
    上海交通大学: '上海交大',
    武汉理工大学: '武汉理工',
    北京理工大学: '北京理工',
    中国科学院大学: '国科大',
    合肥工业大学宣城校区: '合工大宣城',
    大连理工大学盘锦校区: '大工盘锦',
  };
  const starter = '// l、r 是当前区间的左右端点\n';
  const blank = (from = 0, name = '我', team, hall) => ({
    hall: HallPlan.clean(hall),
    time: from,
    speed: 3,
    nick: name,
    src: starter,
    records: [],
    hint: 0,
    pick: Regional.easiest,
    plans: {},
    team: normalizeTeam(team),
  });
  let state,
    running = false,
    writing = false,
    hover = -1,
    snap,
    queue = [],
    cursor = 0,
    motion = 0,
    stamp = -1,
    marks = [],
    shotStart = null,
    closeView = false,
    pending = null,
    timeout = 0,
    flashLeft = 0,
    auto = null,
    drawDirty = true,
    prevFrame = 0,
    clk = performance.now(),
    lastStored = 0,
    feedCount = 0,
    lastSpoke = -15,
    canStore = true;
  const frozen = () => state.time >= LOCK && state.time < END,
    ended = () => state.time >= END,
    me = () => snap.teams[ME],
    won = (p = state.pick) => me().cells[p]?.ac != null,
    onC = () => ISCD && state.pick === M;
  const school = (i, short = true) => {
    const t = T[i];
    return i === ME
      ? esc(short ? state.nick : passport.college)
      : esc(short ? (site.local ? t[3] : schools[t[1]] || shorter(t[1])) : t[1]);
  };
  const ident = (i) => (i === ME ? tableName() : esc(T[i][0]));
  function restore() {
    const u = readLocal('icpc-tour.profile');
    state = blank(0, safeName(u?.nick, 8, '我'), u?.team, u?.hall);
    try {
      const o = readLocal(KEY);
      if (!validRun(o, P)) return;
      state = {
        ...state,
        ...o,
        hall: HallPlan.clean(o.hall || u?.hall),
        nick: safeName(o.nick, 8, '我'),
        team: normalizeTeam(o.team),
        pick: Number.isInteger(o.pick) && P[o.pick] ? o.pick : Regional.easiest,
        plans: readPlans(o.plans),
      };
      running = false;
      return true;
    } catch {}
  }
  function saveProfile() {
    if (!inMatch || auto) return;
    passport.nick = state.nick;
    keepPassport();
    writeLocal('icpc-tour.profile', { nick: state.nick, team: party(), hall: state.hall });
  }
  function save() {
    if (!inMatch || auto || pending) return;
    state.src = code.value;
    lastStored = state.time;
    try {
      if (!writeLocal(KEY, state)) throw Error('storage');
      if (!isCareer()) localStorage.setItem('icpc-global-last.v2', site.id);
      canStore = true;
    } catch {
      canStore = false;
    }
  }
  function toast(t) {
    let b = $('#notice');
    b.textContent = t;
    b.hidden = false;
    clearTimeout(timeout);
    timeout = setTimeout(() => (b.hidden = true), 3000);
  }
  function flash(message, type = '', duration = 3) {
    let b = $('#flash');
    b.className = type;
    b.innerHTML = message;
    b.hidden = !message;
    flashLeft = duration;
  }
  function speak(who, text, role) {
    setTalk(who, text, role);
  }
  /*@HALL*/
  /*@SQUAD*/
  /*@VOLUNTEERS*/
  /*@TOUR*/
  /*@LOBBYJS*/
  let soundCtx = null,
    audible = false,
    nb = null,
    keyAt = 0;
  function noise(dur = 0.04, level = 0.03, hz = 1400) {
    if (!audible || !soundCtx) return;
    const x = soundCtx,
      t = x.currentTime,
      src = x.createBufferSource(),
      g = x.createGain(),
      f = x.createBiquadFilter();
    src.buffer = nb;
    f.type = 'bandpass';
    f.frequency.value = hz;
    f.Q.value = 0.75;
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(x.destination);
    src.start(t, Math.random() * 0.12);
    src.stop(t + dur);
  }
  function beep(yes) {
    if (!audible) return;
    let x = soundCtx,
      t = x.currentTime,
      osc = x.createOscillator(),
      g = x.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(yes ? 720 : 235, t);
    osc.frequency.exponentialRampToValueAtTime(yes ? 1080 : 150, t + 0.12);
    g.gain.setValueAtTime(0.035, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.23);
    osc.connect(g).connect(x.destination);
    osc.start();
    osc.stop(t + 0.24);
  }
  function audioUI() {
    const b = $('#audio');
    b.title = audible ? '关闭赛场音效' : '开启赛场音效';
    b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', String(audible));
    b.innerHTML = icon(audible ? 'audio' : 'muted');
  }
  $('#audio').onclick = async () => {
    try {
      soundCtx ??= new AudioContext();
      await soundCtx.resume();
      if (!nb) {
        nb = soundCtx.createBuffer(1, soundCtx.sampleRate, soundCtx.sampleRate);
        let a = nb.getChannelData(0);
        for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      }
      audible = !audible;
      audioUI();
      noise(0.1, 0.15);
    } catch {
      toast('此浏览器无法开启音效');
    }
  };
  function controls() {
    const blocked = !!(pending || auto),
      done = won() || ended(),
      coding = onC();
    MAIN.classList.toggle('watching', !!auto);
    $('#toggle').disabled = !!auto?.done || !!(pending && !auto);
    $('#submit').classList.toggle('judging', !!pending);
    $('#discuss').innerHTML = done
      ? pix('trophy') + '看榜'
      : coding
        ? icon('chat') + (solo() ? '笔记' : '讨论')
        : icon('chat') + (solo() ? '计划' : '分工');
    $('#toggle').innerHTML = icon(ended() ? 'reset' : running ? 'pause' : 'play');
    $('#toggle').title = ended() ? (isCareer() ? '本场战报' : '重新入场') : running ? '暂停计时' : '继续计时';
    $('#toggle').setAttribute('aria-label', $('#toggle').title);
    $('#next').disabled = !!(blocked || ended());
    $('#rate').value = state.speed;
    $('#rate').disabled = blocked;
    $('#demo').innerHTML = icon(auto ? 'stop' : 'play') + (auto ? '退出演示' : '看一遍演示');
    $('#demo').disabled = !!pending && !auto;
    $('#demo').hidden = !ISCD;
    for (const id of [
      'backLobby',
      'returnLobby',
      'reset',
      'discuss',
      'myProblem',
      'nickname',
      'avatar',
      'calendar',
      'feedScope',
      'hallSetup',
      'squad',
      'lineup',
      'problems',
      'mateInspect',
    ])
      $('#' + id).disabled = blocked;
    $('#mateInspect').hidden = solo();
    $('#mateInspect').disabled = blocked || done;
    $('#problems').innerHTML = icon('page') + '全部赛题 ' + P.length;
    const mayTake =
      auto && auto.saved.time < END && !auto.saved.records.some((e) => e.v === 'AC' && e.p === M);
    $('#action').innerHTML =
      (auto
        ? !mayTake
          ? '回到我的比赛'
          : auto.done
            ? '自己上场'
            : '接手操作'
        : writing
          ? '回到赛场'
          : ended()
            ? '赛后复盘'
            : coding
              ? won()
                ? '赛后复盘'
                : code.value.trim() === starter.trim()
                  ? '接过键盘'
                  : '回到键盘'
              : won()
                ? '选下一题'
                : '做 ' + P[state.pick].l + ' 题') + icon('arrow');
    $('#action').disabled = !!pending && !auto;
    $('#submit').disabled = blocked || done;
    $('#sampleBtn').disabled = blocked;
    code.readOnly = blocked || done;
    $('#submit').innerHTML = pending
      ? '判题中…'
      : won(M)
        ? '已通过'
        : ended()
          ? '已结束'
          : icon('send') + '提交 M';
    $('#solveGoal').textContent =
      isCareer() && !auto ? '目标 ' + Journey.stages[stageAt].goal + ' 题' : '过题';
    $('#solveGoal').classList.toggle('seasonGoal', isCareer() && !auto && metGoal());
    $('#reset span').textContent = isCareer() ? (ended() ? '本场战报' : '提前交卷') : '重新入场';
    $('#reset').title = isCareer() ? '结束本场，计算晋级成绩' : '重新入场';
    const phase = $('#phase');
    phase.className = auto ? 'demo' : '';
    phase.textContent = auto
      ? auto.done
        ? '演示完成 · 不计入个人成绩'
        : '自动演示 · 不计入个人成绩'
      : ended()
        ? '比赛结束 · 已揭榜'
        : !running
          ? canStore
            ? '计时暂停 · 进度保存在本机'
            : '计时暂停 · 本机存储不可用'
          : frozen()
            ? '封榜中 · 仅自己能看到本队结果'
            : '●　' + site.title + ' · ' + Tour.modes[site.mode] + ' · 虚拟参赛';
    if (isCareer() && !auto)
      phase.textContent =
        '第 ' +
        (stageAt + 1) +
        ' 关 · ' +
        me().solved +
        ' / ' +
        Journey.stages[stageAt].goal +
        ' 题　' +
        (ended()
          ? metGoal()
            ? '已达标 · 查看战报'
            : '未达标 · 可重试'
          : !running
            ? '计时暂停'
            : frozen()
              ? '封榜中'
              : '赛季征程') +
        (canStore ? '' : ' · 存储不可用');
  }
  // Overhead room and optional seat camera share the same running canvas and hit targets.
  function camera(close, instant = false) {
    const scene = $('#scene');
    if (close === scene.classList.contains('close') && !instant) return;
    scene.classList.toggle('instant', instant);
    scene.classList.toggle('close', close);
    $('#lens span').textContent = close ? '看全场' : '看我的座位';
    $('#lens').setAttribute('aria-pressed', String(close));
    if (instant) {
      void scene.offsetWidth;
      scene.classList.remove('instant');
    }
  }
  $('#lens').onclick = () => {
    closeView = !$('#scene').classList.contains('close');
    shotStart = null;
    camera(closeView);
  };
  function roomView(on) {
    writing = on;
    MAIN.classList.toggle('coding', on);
    $('#desk').hidden = !on;
    $('#roomSlot').hidden = on;
    $('#smallroom').hidden = !on;
    $('#identity').hidden = on;
    $('#roomback').hidden = !on;
    $(on ? '#smallroom' : '#roomSlot').append($('#hall'));
    hover = -1;
    drawDirty = true;
    camera(!on && closeView, true);
    $('#roomback').disabled = !!(auto || pending);
    if (innerWidth <= 1000) window.scrollTo({ top: 0, behavior: 'instant' });
    controls();
    updateFeed();
  }
  function markupSeats() {
    syncHall();
    updatePass();
    const { centers, rows, W, H, cols, ids } = layout;
    $('#desks').innerHTML = ids
      .map((i, pos) => {
        if (i < 0) return '';
        const mine = i === ME,
          label = mine
            ? '我在 ' + tableName() + '，点击进入机位'
            : pos + 1 + ' 号桌 · ' + school(i, false) + ' ' + ident(i);
        return (
          '<button class="seat' +
          (mine ? ' me' : '') +
          '" title="' +
          label +
          '" aria-label="' +
          label +
          '" data-slot-id="' +
          pos +
          '" data-seat="' +
          i +
          '" style="left:' +
          (100 * centers[pos % cols]) / W +
          '%;top:' +
          (100 * (rows[~~(pos / cols)] + (cols > 4 ? 64 : 60))) / H +
          '%"><span class="tag"><span>' +
          school(i) +
          '</span> <small>' +
          ident(i) +
          '</small></span></button>'
        );
      })
      .join('');
  }
  function render() {
    Art.render(canvas, snap, state.time, REDUCED ? 0 : motion, marks, hover, ME, REDUCED, false, false, {
      ...drawTeam(),
      pending: dispatch.pending,
      riders: staffFrames(),
    });
    drawDirty = false;
  }
  function eventLine(e) {
    return `<button class="line${e.team === ME ? ' mine' : ''}" data-t="${e.team}" title="${fmt(e.t)} · ${school(e.team, false)} ${ident(e.team)} · ${P[e.p].l} · ${V[e.v]}"><time>${fmt(e.t)}</time><span class="who"><b>${school(e.team)}</b><small>${ident(e.team)}</small></span><span class="chip" style="--c:${P[e.p].color}">${P[e.p].l}</span><span class="ver v${e.v === '?' ? 'wait' : e.v}">${e.v}</span></button>`;
  }
  function updateFeed() {
    if (!snap || !inMatch) return;
    const box = $('#feed'),
      h = box.clientHeight || 185;
    feedCount = Math.min(12, Math.max(2, Math.floor((h - 8) / (innerWidth > 1500 ? 39 : 34))));
    box.style.gridTemplateRows = `repeat(${feedCount},1fr)`;
    const batch = [];
    for (let i = snap.log.length - 1; i >= 0 && batch.length < feedCount; i--) {
      let e = snap.log[i];
      if (!state.hall.local || physical(e.team) >= 0) batch.push(e);
    }
    const scope = $('#feedScope');
    scope.textContent = state.hall.local ? '本教室' : '全场';
    scope.setAttribute('aria-pressed', String(state.hall.local));
    scope.title = state.hall.local ? '切换为全场动态' : '只看本教室动态';
    box.innerHTML = batch.length
      ? batch.map(eventLine).join('')
      : '<div class="text-center">' + (state.hall.local ? '本教室还没有提交' : '等待第一份提交…') + '</div>';
  }
  function rebuild() {
    queue = replay.concat(state.records).sort((a, b) => a.t - b.t);
  }
  function snapshot(animate = false) {
    const old = snap;
    // During the freeze project only public submissions, retaining our own private results.
    if (frozen()) {
      const visible = queue.filter((e) => e.team === ME || e.t < LOCK);
      snap = ContestScore.snapshot(visible, state.time, N, P.length);
      const hidden = ContestScore.snapshot(queue, state.time, N, P.length, LOCK);
      for (let i = 0; i < N; i++) if (i !== ME) snap.teams[i].cells = hidden.teams[i].cells;
      snap.log = hidden.log
        .filter((e) => e.team !== ME)
        .concat(snap.log.filter((e) => e.team === ME))
        .sort((a, b) => a.t - b.t);
    } else snap = ContestScore.snapshot(queue, state.time, N, P.length);
    if (animate && old) {
      for (const i of layout.spots.keys())
        for (let p = 0; p < P.length; p++) {
          const c = snap.teams[i].cells[p];
          if (c.ac == null || old.teams[i].cells[p].ac != null) continue;
          if (i !== ME && (c.ac < state.time - 55 || ended())) continue;
          marks.push({ team: i, p: -1, time: motion, first: c.first });
          scheduleBalloon(i, p, c);
          if (i !== ME) {
            noise(0.1, 0.04, 520);
            if (
              !auto &&
              !pending &&
              !writing &&
              !ended() &&
              state.speed <= 30 &&
              motion - lastSpoke > 8 &&
              c.ac >= state.time - 6 &&
              c.first
            )
              speak(
                bestAt('think'),
                (site.local ? T[i][3] : shorter(T[i][1])) +
                  ' 拿了 ' +
                  P[p].l +
                  ' 题的一血。看看题单，哪题最有机会？',
              );
          }
        }
    }
    cursor = 0;
    while (cursor < queue.length && queue[cursor].t <= state.time) cursor++;
    $('#rank').textContent = me().solved ? '#' + me().rank : '—';
    $('#rank').title = '模拟榜共 ' + N + ' 席（含打星）。未过题时暂不显示名次';
    $('#solved').textContent = me().solved;
    $('#penalty').textContent = me().penalty;
    paintPick();
    updateFeed();
    drawDirty = true;
    controls();
  }
  function tickUI() {
    const t = state.time;
    stamp = ~~t;
    $('#elapsed').textContent = fmt(t);
    $('#walltime').textContent =
      dateText(site) + '　' + (site.start != null ? fmt(site.start + t) + ' UTC+8' : 'T+ ' + fmt(t));
    $('#progress').style.width = (t * 100) / END + '%';
  }
  function setTime(newT) {
    const old = frozen();
    state.time = Math.min(END, newT);
    const finish = ended();
    if (finish) running = false;
    if ((queue[cursor]?.t ?? Infinity) <= state.time || old !== frozen() || finish) snapshot(true);
    if (stamp !== ~~state.time) tickUI();
    if (finish && !pending) {
      speak(2, '结束铃响了。现在可以看完整榜单和本桌成绩了。');
      flash('比赛结束 · 成绩已公开', '', 4);
      save();
    } else if (!old && frozen()) {
      flash('进入最后一小时 · 封榜', '', 4);
    }
  }
  function init() {
    marks = [];
    resetDispatch();
    priorCode = null;
    pending = null;
    shotStart = null;
    hover = -1;
    flash('');
    $('#scratch').hidden = true;
    lastStored = state.time;
    code.value = state.src;
    code.scrollTop = 0;
    $('#reading').scrollTop = 0;
    $('#notice').hidden = true;
    rebuild();
    markupSeats();
    tickUI();
    snapshot();
    roomView(false);
    entrance();
    result('只写循环体即可。运行样例不计罚时。');
    render();
    clk = performance.now();
  }
  function toggle() {
    if (auto?.done || (pending && !auto)) return;
    if (ended()) {
      if (isCareer()) summary();
      else restart();
      return;
    }
    running = !running;
    clk = performance.now();
    controls();
    save();
  }
  $('#toggle').onclick = toggle;
  $('#next').onclick = () => {
    if (auto || pending || ended()) return;
    let next = queue[cursor];
    setTime(next ? next.t : END);
    if (next) toast(fmt(next.t) + ' · ' + P[next.p].l + ' 题提交');
    save();
  };
  $('#rate').onchange = () => {
    state.speed = +$('#rate').value;
    save();
  };
  $('#desks').addEventListener('pointerover', (e) => {
    const b = e.target.closest('[data-seat]');
    hover = b ? +b.dataset.seat : -1;
    drawDirty = true;
  });
  $('#desks').onpointerleave = () => {
    hover = -1;
    drawDirty = true;
  };
  window.addEventListener('resize', updateFeed);
  new ResizeObserver(updateFeed).observe($('#feed'));
  document.addEventListener('visibilitychange', () => {
    clk = performance.now();
    if (document.hidden) save();
  });
  window.addEventListener('pagehide', save);
  function result(text, c = '') {
    let x = $('#console');
    x.textContent = text;
    x.className = c;
    x.scrollTop = 0;
  }
  $('#sampleIn').textContent =
    '2\n' + MJudge.samples.map((a) => [a.length, ...a.map((s) => s.join(' '))].join('\n')).join('\n');
  $('#copySample').onclick = async () => {
    let sel = window.getSelection();
    try {
      await navigator.clipboard.writeText($('#sampleIn').textContent);
      toast('样例输入已复制');
    } catch {
      sel.selectAllChildren($('#sampleIn'));
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {}
      toast(ok ? '样例输入已复制' : '已选中输入，按 Ctrl+C 复制');
    }
  };
  code.onkeydown = (e) => {
    if (code.readOnly) return;
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      code.setRangeText('    ', code.selectionStart, code.selectionEnd, 'end');
      save();
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      sample();
    }
  };
  code.oninput = () => {
    noise(0.05, 0.105, 1600);
    save();
  };
  function sample() {
    if (pending) return;
    const q = MJudge.evaluate(code.value, true);
    if (q.error) {
      result(q.v + ' · ' + q.error, 'err');
      return;
    }
    onSample(q);
  }
  $('#sampleBtn').onclick = sample;
  $('#export').onclick = exportSource;
  function exportSource() {
    const blob = new Blob([MJudge.cfile(code.value)], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'M-Minimum-Records.c';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
  function submit() {
    if (!onC() || won() || ended() || pending) return;
    if (!running) {
      result('比赛已暂停，请点左下角的播放按钮后再提交。', 'err');
      return;
    }
    if (!code.value.trim() || code.value.trim() === starter.trim()) {
      result('先填入你的循环体，再提交。', 'err');
      return;
    }
    const judged = MJudge.evaluate(code.value);
    pending = { ...judged, t: state.time, dt: 0 };
    result('Judging… 正在本机检查程序。');
    speak(1, '交了。等结果……');
    controls();
  }
  $('#submit').onclick = submit;
  function verdict() {
    const q = pending;
    pending = null;
    if (q.strategy) {
      strategyVerdict(q);
      return;
    }
    const v = q.v;
    state.records.push({ team: ME, p: M, t: q.t, v });
    rebuild();
    snapshot(true);
    beep(v === 'AC');
    if (v === 'AC') {
      roomView(false);
      const c = me().cells[M];
      result('Accepted · 通过 ' + MJudge.num + ' 组本地测试', 'good');
      celebrate(M, q.t);
    } else if (v === 'WA') {
      result(
        `WA · 答案错误。第 ${me().cells[M].wrong} 次错误，本题通过后加罚 ${me().cells[M].wrong * 20} 分钟。`,
        'err',
      );
      speak(
        2,
        q.failed < 2
          ? '咱们先把原题的两组样例跑通。'
          : '还有没想到的边界。试试负数、相等，还有右端点先大后小的情形。',
      );
    } else {
      result(v + ' · ' + q.error, 'err');
      speak(
        0,
        v === 'CE'
          ? '先看下方行号。这里只要循环体，不用写 main 和 scanf。'
          : '运行时出错了。看一下下方的报错，再检查运算。',
      );
    }
    controls();
    save();
  }
  function step(now) {
    requestAnimationFrame(step);
    if (now - prevFrame < 39) return;
    prevFrame = now;
    const dt = Math.max(0, (now - clk) / 1000);
    clk = now;
    if (document.hidden || modal.open || (auto && !running && !auto.done)) return;
    if (!inMatch) {
      gateFrame(now);
      return;
    }
    let span = Math.min(dt, 0.12);
    if (
      running ||
      pending ||
      dispatch.waiting.length ||
      dispatch.jobs.length ||
      shotStart !== null ||
      marks.length ||
      flashLeft > 0
    ) {
      motion += span;
      if (running && !ended()) setTime(state.time + (auto ? span : Math.min(dt, 1)) * state.speed);
      if (pending && (!auto || running || ended())) {
        pending.dt += span;
        if (pending.dt > 1.5) verdict();
      }
      if (auto && running && !auto.done) demoTick(span);
      if (flashLeft > 0) {
        flashLeft -= span;
        if (flashLeft <= 0) $('#flash').hidden = true;
      }
      deliveryUpdate(span);
      marks = marks.filter((m) => motion - m.time < 2.2);
      if (audible && running && motion > keyAt) {
        noise(0.038, 0.011 + Math.random() * 0.014, 1500 + 1200 * Math.random());
        keyAt = motion + Math.random() * 0.19 + 0.06;
      }
      for (const b of $$('.seat'))
        b.classList.toggle(
          'hit',
          marks.some((m) => m.team === +b.dataset.seat),
        );
      if (
        !auto &&
        state.time - lastStored > 10 &&
        (writing || state.records.length || code.value !== starter)
      )
        save();
      if (!REDUCED) drawDirty = true;
    }
    if (drawDirty) render();
  }
  // A separate take of the match: neither time nor submissions from this walkthrough overwrite the user's run.
  function startDemo() {
    if (auto) {
      exitDemo();
      return;
    }
    if (pending) return;
    state.src = code.value;
    save();
    auto = {
      saved: state,
      wasRunning: running,
      wasWriting: writing,
      wasClose: closeView,
      t: 0,
      step: -1,
      done: false,
    };
    state = blank(CUT, state.nick, party(), state.hall);
    state.src = '';
    closeView = false;
    running = true;
    init();
    entrance();
    flash(tableName() + ' · ' + seatWord[party().seat] + '穿黄衫的是你', '', 3.8);
  }
  function exitDemo(take = false) {
    if (!auto) return;
    const old = auto,
      src = code.value;
    state = old.saved;
    running = old.wasRunning;
    auto = null;
    closeView = old.wasClose;
    const hand = take && !state.records.some((e) => e.v === 'AC' && e.p === M) && !ended();
    const personal = state.src.trim() && state.src.trim() !== starter.trim();
    if (hand && !old.done && !personal && src.trim()) state.src = src;
    if (hand || old.wasWriting) state.pick = M;
    init();
    if (hand || old.wasWriting) roomView(true);
    if (hand) {
      running = true;
      controls();
      speak(
        0,
        personal
          ? '你的原稿一直留着，刚才的演示不会覆盖它。接着写吧。'
          : '轮到你了！演示不计成绩，时钟也回到了你自己的那一场。',
      );
      code.focus({ preventScroll: true });
      save();
    }
  }
  function demoTick(dt) {
    const a = auto;
    a.t += dt;
    function scene(k, at, fn) {
      if (a.step < k && a.t >= at) {
        a.step = k;
        fn();
      }
    }
    const type = (s, t, n) => {
      const c = REDUCED ? s : s.slice(0, Math.ceil(Math.min(1, (a.t - t) / n) * s.length));
      if (code.value !== c) {
        code.value = c;
        code.scrollTop = code.scrollHeight;
        noise(0.05, 0.095);
      }
    };
    scene(0, 0.85, () => {
      if (!REDUCED) camera(true);
    });
    scene(1, 4.4, () => {
      roomView(true);
      speak(1, '左端点比当前纪录还高，就必须刷新一次。那我每次被迫刷新时，都直接选这个区间的右端点。');
    });
    if (a.step === 1) type(MJudge.flawed, 4.4, 4.55);
    scene(2, 9.8, () => {
      code.value = MJudge.flawed;
      $('#scratch').hidden = false;
      sample();
      speak(0, '等等！第二个区间可以主动选 100，这样后面的 20 和 30 就都不算新纪录了。');
    });
    scene(3, 14.8, () => {
      speak(2, '用 best 记住见过的最大右端点。真躲不过时，再回头把这次纪录用在能选得最大的地方。');
      result('修改草稿 · 新纪录不一定出现在当前区间。');
    });
    if (a.step === 3) type(MJudge.solution, 14.8, 5.3);
    scene(4, 20.6, () => {
      code.value = MJudge.solution;
      sample();
    });
    scene(5, 23.65, submit);
    if (!dispatch.missing(ME, M))
      scene(6, 32.6, () => {
        a.done = true;
        running = false;
        controls();
        speak(
          0,
          auto.saved.records.some((e) => e.v === 'AC' && e.p === M) || auto.saved.time >= END
            ? '演示结束了，你自己那场的成绩没变。要回去看看吗？'
            : '紫气球到手了！点「自己上场」，这次你来写。演示成绩不会带过去。',
        );
      });
  }
  $('#demo').onclick = startDemo;
  function enter() {
    if (auto || pending) return;
    if (ended()) {
      summary();
      return;
    }
    if (onC()) {
      startRole();
      return;
    }
    if (won()) {
      paperList();
      return;
    }
    planPage(state.pick);
  }
  $('#action').onclick = () => {
    if (auto) {
      exitDemo(true);
      return;
    }
    if (writing) roomView(false);
    else enter();
  };
  $('#myProblem').onclick = () => {
    if (!onC()) planPage(state.pick);
    else enter();
  };
  $('#smallroom').onclick = () => {
    if (!auto && !pending) roomView(false);
  };
  function pop(title, art, body, buttons = '', big = false) {
    $('#notice').hidden = true;
    modal.className = big ? 'big' : '';
    modal.innerHTML = `<div class="modalTitle"><h2 id="modalHeading">${pix(art)}${title}</h2><button data-act="close" class="icon" aria-label="关闭">${icon('close')}</button></div><div class="inside">${body}</div>${buttons ? `<div class="buttons">${buttons}</div>` : ''}`;
    if (!modal.open) modal.showModal();
  }
  function shut() {
    if (modal.open) modal.close();
    modal.innerHTML = '';
    clk = performance.now();
    hover = -1;
    drawDirty = true;
  }
  const btn = (title, key, gold = false) =>
    `<button class="btn${gold ? ' yellow' : ''}" data-act="${key}">${title}</button>`;
  const back = btn('返回赛场', 'close');
  function restart() {
    if (auto || pending) return;
    if (isCareer()) {
      finishPath();
      return;
    }
    pop(
      '重新入场',
      'logo',
      '<p>只清除「' +
        esc(site.title) +
        '」的个人草稿、计划和提交。保留考场、队名、座位及能力，其他站的进度不变。</p><div class="statement"><b>从头开始</b>　00:00:00，所有队伍同时出发。<br><b>从现场切入</b>　00:12:08，继续观察赛场动态。</div>',
      btn('取消', 'close') + btn('从头开始', 'zero') + btn('从现场切入', 'cut', true),
    );
  }
  function rename() {
    if (auto || pending) return;
    pop(
      '我的参赛证',
      'self',
      `<label>昵称<input id="alias" maxlength="8" type="text" value="${esc(state.nick)}" placeholder="我" autocomplete="off"></label><small>你的昵称只显示在本机的座位和模拟榜上。</small>`,
      btn('取消', 'close') + btn('换好名牌', 'name', true),
    );
    $('#alias').focus();
    $('#alias').select();
    $('#alias').onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        e.stopPropagation();
        changeAlias();
      }
    };
  }
  function changeAlias() {
    state.nick = $('#alias').value.trim().slice(0, 8) || '我';
    shut();
    markupSeats();
    updateFeed();
    save();
    saveProfile();
    entrance();
  }
  function syntax() {
    pop(
      '循环体怎么写？',
      'page',
      `<p>这里模拟的是 C 语言的一个小子集。输入输出、测试组数、第一项以及其余区间的循环都已经写好。只在编辑框里填写<b>每轮要做的事情</b>。</p><div class="statement"><b>l、r</b>　当前区间端点，只读。<br><b>ans</b>　目前所需的最少纪录次数，初始为 1。<br><b>cur、best</b>　给你使用的两个变量，都初始化为第一个区间的右端点。</div><p>允许使用 int 临时变量、if / else、花括号、max(a,b)、比较、四则运算、逻辑、赋值与自增。示例：<code>if (r &gt; best) best = r;</code></p><p class="note">不接受 main、输入输出、指针、数组和额外循环。整数按 JS 安全整数范围运算，不模拟 C 的窄整型溢出。Ctrl + Enter 运行样例；导出 C 可在本地编译。</p>`,
      btn('明白了', 'close', true),
    );
  }
  function review() {
    let t = me(),
      ac = t.cells[M].ac;
    const count =
      ac == null
        ? 0
        : 1 + snap.log.filter((e) => e.team !== ME && e.v === 'AC' && e.p === M && e.t < ac).length;
    pop(
      'M · 赛后复盘',
      'M',
      `<h3>${won(M) ? `通过时间 ${fmt(ac)} · 全队罚时 ${t.penalty} 分钟` : '本场未通过 M'}</h3>${won(M) ? `<div class="statement">${ac >= LOCK && frozen() ? '还在封榜，其他队的成绩稍后揭晓。' : `按通过时间插入回放，你是第 ${count} 个通过 M 的席位。`} ${auto ? '（演示成绩）' : ''}</div>` : ''}
 <p><b>关键：</b>之前没有用到的大右端点，可以等到必须增加纪录时再决定采用。</p><p>处理完一个前缀，令 ans 为最少纪录数，cur 为只用这么多次纪录时能达到的最大值，best 为出现过的最大右端点。</p><p>如果 l ≤ cur，选 l 即可，不需要新纪录。否则任何最优前缀都接不上，至少得新增一次。这时可以把出现 best 的那一项改成 best，或者在当前区间选 best。前面至多多一次纪录，后面也不会产生更多，所以恰好多一次就够。</p>
 <h3>参考写法</h3><pre>${esc(MJudge.solution)}</pre><p>每个区间只读一遍，时间 O(n)，额外空间 O(1)。</p>${code.value.trim() && code.value.trim() !== starter.trim() ? `<details><summary>我写的循环体</summary><pre>${esc(code.value)}</pre></details>` : ''}${
   state.records.length
     ? `<h3>本桌提交 · 全部题目</h3>${snap.log
         .filter((e) => e.team === ME)
         .reverse()
         .map(eventLine)
         .join('')}`
     : ''
 }<p class="note">这是本地模拟结果，不是正式比赛判定。</p>`,
      back +
        (code.value.trim() && code.value.trim() !== starter.trim() ? btn('导出我的 C', 'exportMine') : '') +
        btn('查看全场榜单', 'board', true),
    );
  }
  function roster() {
    pop(
      '全场模拟榜',
      'trophy',
      '<div class="qtop"><span>' +
        esc(site.title) +
        ' · ' +
        fmt(state.time) +
        ' · ' +
        (frozen() ? '封榜中' : N - 1 + ' 支对手 + 你') +
        '</span><input id="search" type="search" placeholder="学校 / 队名 / 队号" aria-label="搜索参赛队"></div><p class="note">' +
        Tour.modes[site.mode] +
        ' · 全部 ' +
        P.length +
        ' 题均可参与。星号表示打星队，一同展示，不代表官方名次。</p><table class="ranks"><thead><tr><th>模拟排名</th><th>席位</th><th class="school">单位 / 队名</th><th>过题</th><th>罚时</th><th>气球</th></tr></thead><tbody id="tbody"></tbody></table>',
      btn('定位我', 'locate') + btn('全部赛题', 'papers', true) + back,
      true,
    );
    const renderList = () => {
      let q = $('#search').value.trim().toLowerCase();
      $('#tbody').innerHTML =
        snap.order
          .filter((i) =>
            [
              i === ME ? state.nick + ' ' + passport.college : T[i][1],
              ident(i),
              school(i),
              i === ME ? teamTitle() : T[i][3],
            ]
              .join(' ')
              .toLowerCase()
              .includes(q),
          )
          .map((i) => {
            const t = snap.teams[i];
            let dots = t.cells
              .map((c, j) =>
                c.ac == null
                  ? ''
                  : `<i class="mini" style="background:${P[j].color}" title="${P[j].l} · ${fmt(c.ac)}"></i>`,
              )
              .join('');
            return `<tr${i === ME ? ' id="myRow" class="mine"' : ''}><td>${t.solved ? t.rank : '—'}</td><td>${ident(i)}</td><td class="school"><button class="goTeam" data-t="${i}">${school(i, false)}${T[i][2] ? ' *' : ''}</button><small class="subName">${esc(i === ME ? (party().title ? party().title + ' · ' : '') + state.nick : T[i][3] || '')}</small></td><td class="solve">${t.solved}</td><td>${t.penalty}</td><td>${dots}</td></tr>`;
          })
          .join('') || '<tr><td colspan="6">没有找到匹配的队伍</td></tr>';
    };
    $('#search').oninput = renderList;
    renderList();
  }
  function logPage() {
    pop(
      '提交记录',
      'feed',
      `<div class="qtop"><select id="what" aria-label="筛选提交"><option value="all">全场提交</option><option value="room">只看本教室</option><option value="me">我的提交</option><option value="m">${P[state.pick].l} 题提交</option><option value="ac">只看通过</option></select><small id="count"></small></div><div id="loglist"></div>`,
      back,
    );
    function filter() {
      let which = $('#what').value;
      const list = snap.log
        .filter(
          (e) =>
            ({
              all: true,
              room: physical(e.team) >= 0,
              me: e.team === ME,
              m: e.p === state.pick,
              ac: e.v === 'AC',
            })[which],
        )
        .reverse();
      $('#count').textContent = list.length + ' 条记录';
      let done = 0;
      $('#loglist').innerHTML = list.length ? '' : '<p class="note">还没有符合条件的提交。</p>';
      const more = () => {
        let n = list.slice(done, done + 75);
        done += n.length;
        $('#more')?.remove();
        $('#loglist').insertAdjacentHTML(
          'beforeend',
          n.map(eventLine).join('') +
            (list.length > done ? '<button class="textbtn" id="more">查看更多</button>' : ''),
        );
        if ($('#more')) $('#more').onclick = more;
      };
      more();
    }
    if (state.hall.local) $('#what').value = 'room';
    $('#what').onchange = filter;
    filter();
  }
  function teamPanel(i) {
    const t = snap.teams[i];
    const es = snap.log.filter((e) => e.team === i).reverse();
    pop(
      `${school(i, false)} · ${i === ME ? esc(state.nick) + ' · ' : ''}${ident(i)}`,
      i === ME ? 'self' : 'trophy',
      `<div class="miniScore"><b>${t.solved ? '第 ' + t.rank + ' 名' : '尚未过题'}</b><span>${t.solved} 题</span><span>罚时 ${t.penalty} 分钟</span></div><div class="miniScore">${t.cells.map((c, p) => (c.ac !== null ? pix(P[p].l) + P[p].l : '')).join('')}</div><p class="note">${i === ME ? '我的参赛记录' : (physical(i) >= 0 ? '本教室 ' + (physical(i) + 1) + ' 号桌 · ' : '') + (T[i][3] ? '队名：' + esc(T[i][3]) + ' · ' : '') + Tour.modes[site.mode] + (T[i][2] ? ' · 打星队伍（在此榜展示，不占正式队名额）' : '')}　${es.length} 次提交</p>${es.map(eventLine).join('')}`,
      btn('全场榜单', 'board') + back,
    );
  }
  function action(k) {
    if (k === 'close') {
      shut();
      return;
    }
    if (k === 'name') changeAlias();
    else if (k === 'exportMine') exportSource();
    else if (k === 'board') roster();
    else if (k === 'locate') {
      $('#search').value = '';
      $('#search').oninput();
      $('#myRow').scrollIntoView({ block: 'center', inline: 'nearest' });
    } else if (k === 'zero' || k === 'cut') {
      state = blank(k === 'zero' ? 0 : CUT, state.nick, party(), state.hall);
      shut();
      running = true;
      init();
      save();
    } else if (k === 'prevHint' || k === 'nextHint') {
      let { tab, id, n } = chosenHint;
      openBench(tab, id, n + (k === 'prevHint' ? -1 : 1));
    } else if (k === 'useHint') acceptDraft();
    else if (k === 'backCode') {
      shut();
      roomView(true);
    } else if (k === 'wantCode') openBench(1);
    else if (k === 'papers') paperList();
    else if (k === 'calendar') calendar();
    else if (k === 'summary') summary();
    else if (k === 'goC') {
      shut();
      selectPick(M);
      enter();
    } else if (k === 'reviewC') review();
    else if (k === 'restart') restart();
  }
  $('#squad').onclick = $('#lineup').onclick = configure;
  $('#mateInspect').onclick = () => openBench(2);
  $('#problems').onclick = () => paperList();
  $('#calendar').onclick = () => calendar();
  $('#leaders').onclick = roster;
  $('#history').onclick = logPage;
  $('#reset').onclick = restart;
  $('#avatar').onclick = $('#nickname').onclick = rename;
  $('#discuss').onclick = () => {
    if (won() || ended()) roster();
    else if (onC()) openBench();
    else planPage(state.pick);
  };
  $('#syntax').onclick = syntax;
  $('#original').onclick = $('#help').onclick = help;
  modal.oncancel = (e) => {
    e.preventDefault();
    shut();
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (e.target === modal) {
      let r = modal.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) shut();
    }
    if (!b || b.disabled) return;
    let { seat, t, act } = b.dataset;
    if (act) action(act);
    else if (seat != null) {
      if (+seat === ME) enter();
      else teamPanel(+seat);
    } else if (t != null) teamPanel(+t);
  });
  window.addEventListener('keydown', (e) => {
    if (
      !inMatch ||
      modal.open ||
      e.target.matches('textarea,input,select') ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey
    )
      return;
    if (e.key === 'Escape' && writing && !auto && !pending) roomView(false);
    if (e.code === 'Space' && !e.repeat && e.target === document.body) {
      e.preventDefault();
      toggle();
    }
  });
  audioUI();
  bootLobby();
  requestAnimationFrame(step);
})();
