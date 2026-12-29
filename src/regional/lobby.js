// Two ledgers: the practice files are unchanged; a school season has its own qualification results.
const PASS_KEY = 'icpc-passport.1',
  gate = $('#gate'),
  arena = $('#arena'),
  memory = new Map();
let passport = null,
  page = 'id',
  mode = 'career',
  stageAt = 0,
  standing,
  savePoint = null,
  trip = null,
  tripAt = 0,
  tripDone = false,
  tripClock = 0,
  leg = -1,
  localChoice = '',
  squadDraft = null,
  quickFilter = 'picks',
  matchList = [],
  choiceAt = -1;
const isCareer = () => mode === 'career',
  metGoal = () => me().solved >= Journey.stages[stageAt].goal;
function readLocal(k) {
  if (memory.has(k)) return memory.get(k);
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
}
function writeLocal(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    memory.delete(k);
    return true;
  } catch {
    memory.set(k, JSON.parse(JSON.stringify(v)));
    return false;
  }
}
const keyOf = (id, career = isCareer()) =>
  career ? 'icpc-path.1:' + passport.college + ':' + id : 'icpc-tour.2:' + id;
function keepPassport() {
  if (passport) {
    if (location.hash && (mode === 'career' || location.hash.slice(1) !== passport.last)) {
      try {
        history.replaceState(null, '', location.href.split('#')[0]);
      } catch {}
    }
    passport.mode = mode;
    return writeLocal(PASS_KEY, passport);
  }
}
function validRun(v, problems) {
  return (
    !!v &&
    Number.isFinite(v.time) &&
    v.time >= 0 &&
    v.time <= END &&
    typeof v.nick === 'string' &&
    typeof v.src === 'string' &&
    v.src.length <= 2000 &&
    [1, 3, 10, 30, 60, 300].includes(v.speed) &&
    Array.isArray(v.records) &&
    v.records.length <= 6400 &&
    v.records.every(
      (r) =>
        r &&
        r.team === ME &&
        Number.isInteger(r.p) &&
        problems[r.p] &&
        Number.isFinite(r.t) &&
        r.t >= 0 &&
        r.t <= v.time &&
        ['WA', 'AC', 'RE', 'TLE', 'CE'].includes(r.v),
    )
  );
}
function runInfo(id, career = isCareer()) {
  const v = readLocal(keyOf(id, career));
  if (!v) return null;
  const contest = sites.find((e) => e.id === id) || Journey.campus,
    solved = new Set(),
    wrong = new Map();
  let penalty = 0;
  if (!validRun(v, contest.problems)) return null;
  for (let r of v.records) {
    if (solved.has(r.p)) continue;
    if (r.v === 'AC') {
      solved.add(r.p);
      penalty += Math.floor(r.t / 60) + (wrong.get(r.p) || 0) * 20;
    } else if (r.v !== 'CE') wrong.set(r.p, (wrong.get(r.p) || 0) + 1);
  }
  return { id, time: v.time, n: solved.size, penalty };
}
function showGate(kind) {
  page = kind;
  gate.dataset.page = kind;
  gate.hidden = false;
  arena.hidden = true;
  $('#registration').hidden = kind !== 'id';
  $('#lobby').hidden = kind !== 'hub';
  $('#travelPage').hidden = kind !== 'trip';
  $('#welcomeMark').hidden = kind !== 'id';
  $('#passportEdit').hidden = kind === 'id';
  $('#passportEdit').disabled = kind === 'trip';
  if (passport) {
    $('#idName').textContent = passport.nick;
    $('#idSchool').textContent = passport.college;
    $('#campusHome span').textContent = passport.city + ' · 校园';
  }
  document.title = 'ICPC 全球赛季 · ' + { id: '选手报到', hub: '参赛大厅', trip: '出发行程' }[kind];
  $('#notice').hidden = true;
  window.scrollTo(0, 0);
}
function closeChoices() {
  choiceAt = -1;
  $('#schoolName').removeAttribute('aria-activedescendant');
  $('#schoolChoices').hidden = true;
  $('#schoolName').setAttribute('aria-expanded', 'false');
}
function showSchools() {
  const q = $('#schoolName').value.trim(),
    box = $('#schoolChoices');
  matchList = CampusBook.find(q, 7);
  choiceAt = -1;
  if (!matchList.length) {
    closeChoices();
    return;
  }
  box.innerHTML = matchList
    .map(
      ([name, city], i) =>
        `<div role="option" id="uni${i}" data-uni="${i}" aria-selected="false"><b>${esc(name)}</b><small>${esc(city)}</small></div>`,
    )
    .join('');
  box.scrollTop = 0;
  box.hidden = false;
  $('#schoolName').setAttribute('aria-expanded', 'true');
  $('#schoolName').removeAttribute('aria-activedescendant');
}
function pickSchool(i) {
  const hit = matchList[i];
  if (!hit) return;
  $('#schoolName').value = hit[0];
  $('#baseCity').value = hit[1];
  closeChoices();
  $('#schoolName').setCustomValidity('');
  $('#baseCity').setCustomValidity('');
}
function registerScreen() {
  showGate('id');
  const u = readLocal('icpc-tour.profile'),
    a = passport;
  $('#schoolName').value = a?.college || '';
  $('#baseCity').value = a?.city || '';
  $('#playerName').value = a?.nick || safeName(u?.nick, 8).replace(/^我$/, '');
  $('#cancelPassport').hidden = !a;
  $('#registerTitle').textContent = a ? '修改参赛证' : '领取参赛证';
  $('#register span').textContent = a ? '保存参赛证' : '进入参赛大厅';
  $('#passportNote').textContent = a
    ? '不同学校的赛季单独保存，练习存档共用。'
    : '资料只保存在本机。报到不会启动比赛计时。';
  for (let e of $$('#registrationForm input')) e.setCustomValidity('');
  closeChoices();
  TripArt.draw($('#firstArt'));
}
function validPassport(p) {
  return p && ['nick', 'college', 'city'].every((k) => typeof p[k] === 'string' && p[k].trim());
}
function bootLobby() {
  $('#idFace').src = faces[1];
  $('#cityOptions').innerHTML = Journey.cities.map((t) => `<option value="${esc(t)}"></option>`).join('');
  const saved = readLocal(PASS_KEY);
  if (validPassport(saved)) {
    passport = {
      nick: safeName(saved.nick, 8),
      college: safeName(saved.college, 44),
      city: safeName(saved.city, 22),
      last: safeName(saved.last, 70),
      choices: saved.choices && typeof saved.choices === 'object' ? saved.choices : {},
    };
    mode = saved.mode === 'practice' ? 'practice' : 'career';
  }
  if (!passport) {
    registerScreen();
    return;
  }
  const link = sites.find((s) => s.id === location.hash.slice(1));
  if (link) {
    mode = 'practice';
    passport.last = link.id;
  }
  showHub();
}
$('#schoolName').onfocus = showSchools;
$('#schoolName').oninput = (e) => {
  const city = $('#baseCity');
  city.value = CampusBook.city(e.target.value);
  city.setCustomValidity('');
  showSchools();
};
$('#schoolName').onkeydown = (e) => {
  if (e.isComposing) return;
  if (e.key === 'Escape') {
    closeChoices();
    return;
  }
  if (e.key === 'Enter' && choiceAt >= 0) {
    e.preventDefault();
    pickSchool(choiceAt);
    $('#playerName').focus();
    return;
  }
  if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
    e.preventDefault();
    if ($('#schoolChoices').hidden) showSchools();
    if (!matchList.length) return;
    choiceAt =
      (choiceAt + (e.key === 'ArrowDown' ? 1 : choiceAt < 0 ? 0 : -1) + matchList.length) % matchList.length;
    $$('#schoolChoices [role=option]').forEach((el, i) =>
      el.setAttribute('aria-selected', String(i === choiceAt)),
    );
    $('#schoolName').setAttribute('aria-activedescendant', 'uni' + choiceAt);
    $('#uni' + choiceAt).scrollIntoView({ block: 'nearest' });
  }
};
$('#schoolChoices').onpointerdown = (e) => {
  if (e.pointerType === 'mouse') e.preventDefault();
};
$('#schoolChoices').onclick = (e) => {
  let el = e.target.closest('[data-uni]');
  if (el) {
    pickSchool(+el.dataset.uni);
    $('#schoolName').blur();
  }
};
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.campusField')) closeChoices();
});
$('#registrationForm').onfocusin = (e) => {
  if (e.target.id !== 'schoolName') closeChoices();
};
$('#registrationForm').oninput = (e) => e.target.setCustomValidity('');
$('#registrationForm').onsubmit = (e) => {
  e.preventDefault();
  closeChoices();
  let data = {};
  for (let [id, k, max] of [
    ['schoolName', 'college', 44],
    ['baseCity', 'city', 22],
    ['playerName', 'nick', 8],
  ]) {
    const el = $('#' + id);
    data[k] = safeName(el.value, max);
    if (!data[k]) {
      el.setCustomValidity('请填写' + $('label[for="' + id + '"]').textContent);
      el.reportValidity();
      return;
    }
  }
  const found = CampusBook.find(data.college, 2);
  if (
    found.length &&
    CampusBook.city(data.college) &&
    found[0][2].toLowerCase().split(' ').includes(data.college.toLowerCase())
  )
    data.college = found[0][0];
  const initial = !passport,
    change = passport?.college !== data.college;
  const link = initial && sites.find((s) => s.id === location.hash.slice(1));
  if (link) mode = 'practice';
  passport = {
    ...data,
    last: link?.id || passport?.last || Tour.idOf().id,
    choices: change ? {} : passport.choices,
  };
  if (change) squadDraft = null;
  const stored = keepPassport();
  showHub(!initial && !change);
  if (!stored) toast('本机存储不可用，进度仅在本次打开期间有效。');
  else if (initial && isCareer() && sites.some((e) => runInfo(e.id, false)))
    toast('已有比赛保留在「自由练习 → 我的存档」。');
};
$('#passportEdit').onclick = registerScreen;
$('#cancelPassport').onclick = () => showGate('hub');
function releaseArena() {
  if (!inMatch) return;
  save();
  saveProfile();
  inMatch = false;
  running = false;
  marks = [];
  hover = -1;
  resetDispatch();
  auto = null;
  shotStart = null;
  closeView = false;
  writing = false;
  MAIN.classList.remove('coding', 'watching');
  flash('');
  squadDraft = null;
}
function toHub() {
  if (auto || pending) return;
  shut();
  releaseArena();
  showHub();
}
$('#backLobby').onclick = $('#returnLobby').onclick = toHub;
function setPath(m) {
  mode = m;
  keepPassport();
  quickFilter = 'picks';
  $('#quickFind').value = '';
  showHub();
}
$$('[data-path]').forEach(
  (b) =>
    (b.onclick = () => {
      if (mode !== b.dataset.path) setPath(b.dataset.path);
    }),
);
function showHub(keep = false) {
  showGate('hub');
  $('#lobbyHelp span:last-child').textContent = memory.size
    ? '存储不可用，关闭页面将丢失未保存的进度。'
    : '确认入场前，赛钟不会启动。';
  standing = Journey.progress((id) => runInfo(id, true));
  $$('#journeyModes button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.path === mode)));
  $('#careerCard').hidden = !isCareer();
  $('#practiceCard').hidden = isCareer();
  if (isCareer()) {
    if (!keep) stageAt = Math.min(standing.next, Journey.stages.length - 1);
    renderPath();
    chooseStage(stageAt);
  } else {
    const target = sites.find((s) => s.id === passport.last) || Tour.idOf();
    selectRace(target);
    drawPractice();
  }
}
function renderPath() {
  const steps = Journey.stages;
  $('#stageCount').textContent = `${standing.next} / ${steps.length} 关`;
  $('#earned').textContent = `已获 ${standing.total} 枚气球`;
  $('#racePath').innerHTML = steps
    .map((v, i) => {
      const done = i < standing.next,
        unlocked = i === standing.next,
        rec = standing.passed[i];
      const playing = v.options.some((x) => runInfo(x, true)?.time < END);
      return `<button data-stage="${i}" class="${done ? 'done' : unlocked ? 'now' : 'later'}" ${active(i === stageAt)}><span class="stopNum">${done ? '✓' : pad(i + 1)}</span><span><b>${esc(v.title)}</b><small>${done ? `${rec.n} 题 · 罚时 ${rec.penalty} 分` : `目标 ${v.goal} 题 · ${['本校机房', '任选一场', '七站任选', '往届回放', '赛前推演'][i]}`}</small></span><em>${done ? '已通过' : unlocked ? (playing ? '进行中' : '待挑战') : '未解锁'}</em></button>`;
    })
    .join('');
}
$('#racePath').onclick = (e) => {
  const b = e.target.closest('[data-stage]');
  if (b) chooseStage(+b.dataset.stage);
};
function chooseStage(i) {
  stageAt = i;
  $$('#racePath button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
  const opts = Journey.stages[i].options,
    remember = passport.choices?.[i],
    id =
      standing.passed[i]?.id ||
      (opts.includes(remember) ? remember : opts.find((x) => runInfo(x, true)) || opts[0]);
  const e = siteById(id);
  selectRace(e);
}
function siteById(id) {
  return id === 'campus-cup'
    ? { ...Journey.campus, college: passport.college }
    : sites.find((x) => x.id === id);
}
$('#roundOptions').onchange = (e) => {
  if (!isCareer()) return;
  const id = e.target.value;
  passport.choices[stageAt] = id;
  keepPassport();
  selectRace(siteById(id));
};
$('#pathDetail').onclick = () => {
  let rows = Journey.stages
    .map((s, i) => {
      const r = standing.passed[i];
      return `<div class="stageReport"><b>${i + 1}. ${s.title}</b><span>${r ? `${siteById(r.id).title} · ${r.n} AC` : `目标 ${s.goal} 题`}</span></div>`;
    })
    .join('');
  pop(
    '赛季手册',
    'trophy',
    `<p>${esc(passport.college)} · ${esc(passport.nick)}</p><p class="note">这是按中国赛区设计的游戏路线，不是官方名额或晋级规则。使用不同届次的赛题训练，按关卡顺序而非赛历日期推进。</p>${rows}<div class="statement">每一关达到过题目标后，点击「提前交卷」或等到终场，就能解锁下一关。未达标可以再来，也可换同关的其他站。练习不会解锁关卡。</div><p class="note">每次比赛从校区出发，返校过程略过。城市、用时和交通均为模拟，不代表实际班次。存档只在本机当前浏览器里。</p>`,
    btn('返回大厅', 'close', true),
  );
};
function drawPractice() {
  const q = $('#quickFind').value.trim().toLowerCase(),
    fav = [
      'chengdu-2026',
      'wf-2026',
      'wf-2025',
      'aec-2025',
      'nanjing-2026',
      'asia-east-online-1-2026',
      'shanghai-2026',
      'wuhan-2026',
      'nanchang-2026',
      'xian-2026',
      'shenyang-2026',
    ];
  const old = new Map(sites.map((s) => [s.id, runInfo(s.id, false)]));
  let a = sites.filter(
    (s) =>
      (quickFilter !== 'old' || old.get(s.id)) &&
      (q
        ? [
            s.title,
            s.id,
            s.full,
            regions[s.region],
            tiers[s.tier],
            s.region === 'Asia East' ? '中国 国内' : '',
            ...s.problems.map((p) => p[0]),
          ]
            .join(' ')
            .toLowerCase()
            .includes(q)
        : quickFilter !== 'picks' || fav.includes(s.id) || s.id === site.id),
  );
  const rank = (s) => (s.id === site.id && !q ? -1 : fav.includes(s.id) ? fav.indexOf(s.id) : 200);
  a.sort(
    (x, y) => rank(x) - rank(y) || y.date.localeCompare(x.date) || x.title.localeCompare(y.title, 'zh-CN'),
  );
  $$('#quickTabs button').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.filter === quickFilter)),
  );
  $('#practiceList').innerHTML =
    a
      .map((s) => {
        let v = old.get(s.id);
        return `<button data-practice="${esc(s.id)}" ${active(s.id === site.id)}><span><b>${esc(s.title)}</b><small>${esc(dateText(s))} · ${s.problems.length} 题</small></span><em>${v ? `${fmt(v.time)} · ${v.n} AC` : s.s === 'chengdu' ? '含 C 实测' : labelMode(s)}</em></button>`;
      })
      .join('') ||
    `<p class="noMatches">${quickFilter === 'old' && !q ? '还没有练习存档，先去精选挑一场吧。' : '没有匹配的比赛。请换个关键词。'}</p>`;
  $('#practiceList').scrollTop = 0;
}
$('#quickTabs').onclick = (e) => {
  const b = e.target.closest('[data-filter]');
  if (b) {
    quickFilter = b.dataset.filter;
    $('#quickFind').value = '';
    drawPractice();
  }
};
$('#quickFind').oninput = () => {
  if (quickFilter === 'picks' && $('#quickFind').value.trim()) quickFilter = 'any';
  drawPractice();
};
$('#practiceList').onclick = (e) => {
  const b = e.target.closest('[data-practice]');
  if (!b) return;
  const id = b.dataset.practice;
  passport.last = id;
  keepPassport();
  selectRace(siteById(id));
  $$('[data-practice]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  if (innerWidth < 761) $('#checkin').scrollIntoView({ block: 'start' });
};
$('#browseAll').onclick = () => calendar();
function openPractice(id) {
  if (auto || pending) return;
  releaseArena();
  passport.last = id;
  setPath('practice');
}
// Bind a new data source without a reload. Preview state cannot save, advance the contest, or process deliveries.
function selectRace(e) {
  site = e;
  Regional = Tour.make(site);
  T = Regional.teams;
  P = Regional.problems;
  N = T.length;
  ISCD = site.s === 'chengdu';
  KEY = keyOf(site.id);
  Art.changeProblems(P);
  replay = Regional.runs.map(([ms, team, p, v]) => ({ t: ms / 1000, team, p, v }));
  strength = ContestScore.snapshot(replay, END, N, P.length).order.filter((x) => x !== ME);
  savePoint = restore() ? state : null;
  const source = squadDraft?.key === KEY ? squadDraft : savePoint || squadDraft || state;
  state = blank(0, passport.nick, source.team, source.hall);
  snap = ContestScore.snapshot([], 0, N, P.length);
  syncHall();
  const opts = isCareer() ? Journey.stages[stageAt].options : [];
  const select = $('#roundOptions');
  select.hidden = opts.length < 2 || stageAt < standing.next;
  select.innerHTML = opts
    .map(
      (id) =>
        `<option value="${id}">${esc(siteById(id).title)}${runInfo(id, true) ? ' · 已存档' : ''}</option>`,
    )
    .join('');
  select.value = e.id;
  $('#matchName').textContent = e.title;
  $('#matchName').title = e.full;
  $('#formatPill').textContent = e.local ? '校内模拟' : labelMode(e);
  $('#raceMeta').textContent = [
    e.local ? passport.college : dateText(e),
    P.length + ' 道题',
    e.size + ' 支对手',
    ISCD ? 'M 题可写 C' : '策略模拟',
  ].join('　·　');
  $('#lobbyTip').textContent = isCareer()
    ? stageAt < standing.next
      ? `本关已通过，完成 ${standing.passed[stageAt].n} 题。` +
        (standing.next === 5
          ? '赛季已通关，可查看全部成绩。'
          : '点击第 ' + (standing.next + 1) + ' 关继续征程。')
      : `本关目标 ${Journey.stages[stageAt].goal} 题。` + Journey.stages[stageAt].hint
    : '练习不受晋级限制。成都站 M 题支持 C 循环体实测，其他题为策略模拟。';
  $('#beginFrom').innerHTML =
    (savePoint
      ? `<option value="resume">${savePoint.time >= END ? '查看终场' : '继续存档'} · ${fmt(savePoint.time)}</option>`
      : '') +
    '<option value="zero">从头开始 · 00:00:00</option>' +
    (isCareer() ? '' : '<option value="cut">现场切入 · 00:12:08</option>');
  if (isCareer() && savePoint?.time >= END && stageAt === standing.next) $('#beginFrom').value = 'zero';
  localChoice = '';
  paintLineup();
  paintRoute();
  paintLaunch();
}
function paintLineup() {
  const t = party();
  $('#lobbyFaces').innerHTML = lineSeats()
    .filter((i) => i >= 0)
    .map((i) => face(i))
    .join('');
  $('#squadDetail').textContent = `${sizes[t.count]} · ${tableName()} · ${seatWord[t.seat]}`;
  $('#beforeTeam').title =
    (solo()
      ? '独立参赛'
      : roles[t.role] +
        ' · ' +
        participants()
          .map((i) => labelOf(i))
          .join('、')) + '，点击设置队友能力和我的座位';
  $('#hallDetail').textContent = `${state.hall.size} 桌 · ${HallPlan.modes[state.hall.mode]}`;
}
function updateLineup() {
  syncHall();
  squadDraft = { key: KEY, team: normalizeTeam(party()), hall: HallPlan.clean(state.hall) };
  passport.nick = state.nick;
  writeLocal('icpc-tour.profile', { team: squadDraft.team, hall: squadDraft.hall, nick: state.nick });
  $('#idName').textContent = passport.nick;
  keepPassport();
  paintLineup();
  paintRoute();
}
$('#beforeTeam').onclick = configure;
$('#beforeHall').onclick = hallSetup;
function paintRoute() {
  trip = Journey.route(passport.city, site, localChoice);
  localChoice = trip.type;
  $('#routeTitle').textContent =
    trip.type === 'metro' ? trip.from + '校区 → ' + trip.to + '赛场' : trip.from + ' → ' + trip.to;
  $('#routeDesc').textContent = trip.note;
  $('#tripTag').textContent = `模拟行程 · ${trip.duration}`;
  $('#vehicles').innerHTML = trip.list
    .map((x) => `<button data-vehicle="${x}" ${active(x === trip.type)}>${Journey.names[x]}</button>`)
    .join('');
  $('#ridePreview').width = trip.type === 'walk' ? 640 : 480;
  $('#ridePreview').dataset.type = trip.type;
  $('#ridePreview').setAttribute('aria-label', trip.from + '到' + trip.to + '，' + Journey.names[trip.type]);
  TripArt.draw($('#ridePreview'), { ...trip, slots: lineSeats() });
}
$('#vehicles').onclick = (e) => {
  const b = e.target.closest('[data-vehicle]');
  if (!b) return;
  localChoice = b.dataset.vehicle;
  paintRoute();
};
function paintLaunch() {
  const resume = $('#beginFrom').value === 'resume',
    done = savePoint?.time >= END,
    locked = isCareer() && stageAt > standing.next,
    cleared = isCareer() && stageAt < standing.next;
  $('#beginNote').textContent = locked
    ? '先完成第 ' + (standing.next + 1) + ' 关'
    : cleared
      ? '本关已通过'
      : resume
        ? `${runInfo(site.id)?.n || 0} AC · 保留原进度`
        : savePoint
          ? '重开前需确认'
          : '开赛方式';
  $('#tryStage').hidden = !(locked || cleared) || !!site.local;
  $('#beginFrom').hidden = locked || cleared;
  $('#depart').disabled = locked;
  $('#depart span').textContent = locked
    ? '尚未解锁'
    : cleared
      ? '查看战报'
      : resume
        ? done
          ? '查看终场'
          : '回到机位'
        : trip.local
          ? '前往机房'
          : '出发去赛场';
}
$('#tryStage').onclick = () => {
  if (!site.local) openPractice(site.id);
};
$('#beginFrom').onchange = paintLaunch;
$('#depart').onclick = () => {
  if (inMatch || page !== 'hub' || (isCareer() && stageAt > standing.next)) return;
  if (isCareer() && stageAt < standing.next) {
    pathReview(standing.passed[stageAt]);
    return;
  }
  const resume = $('#beginFrom').value === 'resume';
  if (resume && savePoint) {
    startMatch(true);
    return;
  }
  startTrip();
};
function startTrip() {
  showGate('trip');
  tripClock = 0;
  tripAt = performance.now();
  leg = -1;
  tripDone = false;
  $('#tripName').textContent = site.title + ' · ' + (isCareer() ? '赛季征程' : '自由练习');
  $('#fromName').textContent = trip.from + (trip.type === 'metro' ? '校区' : '');
  $('#toName').textContent = trip.to + (trip.type === 'metro' ? '赛场' : '');
  $('#rideType').textContent = Journey.names[trip.type] + ' · ' + trip.duration;
  $('#travelBadge').textContent = '模拟行程 · 赛钟未启动';
  $('#seatInfo').textContent =
    passport.nick + ' · ' + passport.college + ' · ' + tableName() + ' ' + seatWord[party().seat] + '座';
  $('#legLabels').innerHTML = trip.stops.map((x) => `<span>${x}</span>`).join('');
  $('#skipTravel').hidden = false;
  $('#enterMatch').hidden = true;
  drawTrip(0);
}
function drawTrip(f) {
  const final = f >= 1;
  let stops = trip.stops,
    n = stops.length,
    type = trip.type;
  // Give the main ride roughly half the journey, not a fleeting equal-length slide.
  const index = final
    ? n - 1
    : trip.local
      ? Math.floor(f * n)
      : n === 4
        ? f < 0.14
          ? 0
          : f < 0.32
            ? 1
            : f < 0.82
              ? 2
              : 3
        : f < 0.21
          ? 0
          : f < 0.81
            ? 1
            : 2;
  if (!trip.local) {
    if (final || index === 0) type = 'walk';
    else if (n === 4 && (index === 1 || index === n - 1)) type = 'metro';
  }
  if (index !== leg || final !== tripDone) {
    leg = index;
    tripDone = final;
    $$('#legLabels span').forEach((el, j) => (el.className = j < index ? 'past' : j === index ? 'on' : ''));
    $('#legStatus').textContent = final
      ? '已抵达 · ' + site.title
      : index === 0
        ? trip.local
          ? '从教学楼出发，去校内机房。'
          : '在校门口集合，带好参赛证。'
        : type === 'air'
          ? '飞往' + trip.to + '，从舷窗看云层。'
          : type === 'rail'
            ? '高铁驶向' + trip.to + '，窗外的城市渐渐远去。'
            : type === 'bus'
              ? index === n - 1
                ? '大巴驶入赛场，带好随身物品。'
                : '乘大巴前往' + trip.to + '。'
              : type === 'metro'
                ? index === n - 1
                  ? '接驳车驶向比赛场馆。'
                  : trip.type === 'metro'
                    ? '乘校车穿过市区，前往比赛场馆。'
                    : stops[index] + '，准备换乘。'
                : '穿过校园，机房就在前面。';
    $('#ride').setAttribute('aria-label', $('#legStatus').textContent);
    if (final) {
      $('#skipTravel').hidden = true;
      $('#enterMatch').hidden = false;
      $('#travelBadge').textContent = '抵达赛场 · 等待入场';
    }
  }
  $('#dotProgress').style.width = f * 100 + '%';
  $('#movingPin').style.left = f * 100 + '%';
  TripArt.draw($('#ride'), {
    ...trip,
    to: index === 1 && n === 4 ? trip.from : trip.to,
    type,
    t: REDUCED ? 0 : tripClock / 1000,
    moving: !REDUCED && !final,
    slots: lineSeats(),
    landing: final,
  });
}
$('#skipTravel').onclick = () => {
  if (page === 'trip') drawTrip(1);
};
$('#cancelTrip').onclick = () => {
  showGate('hub');
  paintRoute();
};
$('#enterMatch').onclick = () => {
  if (page !== 'trip' || !tripDone) return;
  if (!savePoint) {
    startMatch(false);
    return;
  }
  pop(
    '确认重新开赛？',
    'page',
    `<p>${esc(site.title)} 现有存档：${fmt(savePoint.time)} · ${runInfo(site.id)?.n || 0} AC。</p><p>正式入场会替换本场的代码、笔记与成绩。其他比赛和另一种模式的存档不受影响。</p>`,
    btn('取消', 'close') + `<button class="btn yellow" id="replaceRun">确认重开</button>`,
  );
  $('#replaceRun').onclick = () => {
    shut();
    startMatch(false);
  };
};
function startMatch(resume) {
  if (inMatch || !passport) return;
  const t = normalizeTeam(party()),
    h = HallPlan.clean(state.hall);
  state = resume
    ? { ...savePoint, nick: passport.nick, team: t, hall: h }
    : blank($('#beginFrom').value === 'cut' && !isCareer() ? CUT : 0, passport.nick, t, h);
  inMatch = true;
  gate.hidden = true;
  arena.hidden = false;
  page = 'arena';
  running = !resume && !ended();
  motion = 0;
  stamp = -1;
  lastSpoke = -15;
  closeView = false;
  writing = false;
  leg = -1;
  titleUI();
  init();
  saveProfile();
  save();
  controls();
  window.scrollTo(0, 0);
  if (resume && !ended()) toast('已回到机位，点击播放继续计时。');
  if (!canStore) toast('本机存储不可用，请勿关闭页面。');
}
function finishPath() {
  if (ended()) {
    seasonResult();
    return;
  }
  pop(
    '提前交卷',
    'trophy',
    `<p>本关目标 <b>${Journey.stages[stageAt].goal} 题</b>，已通过 <b>${me().solved} 题</b>。</p><div class="statement">交卷后，其他队伍会继续到终场，你不能再提交。${metGoal() ? '结算后可进入下一关或查看赛季成绩。' : '未达目标，需要重新挑战本关。'}</div>`,
    btn('继续比赛', 'close') + `<button id="turnIn" class="btn yellow">确认交卷</button>`,
  );
  $('#turnIn').onclick = () => {
    shut();
    setTime(END);
    resetDispatch();
    marks = [];
    shotStart = null;
    roomView(false);
    seasonResult();
  };
}
function pathReview(r) {
  if (!r) return;
  pop(
    '已通过 · ' + esc(siteById(r.id).title),
    'trophy',
    `<div class="summaryScore"><b>${r.n} 题通过</b><span>罚时 ${r.penalty} 分</span></div><p>${r.id === 'campus-cup' ? '本校选拔已经通过。下一步，去校内机房参加网络赛。' : '本关已完成。可以去自由练习再次挑战，不会覆盖晋级记录。'}</p>`,
    btn('回到大厅', 'close', true),
  );
}
function seasonResult() {
  const t = me(),
    success = metGoal(),
    last = stageAt === Journey.stages.length - 1;
  const call = success ? (last ? '查看赛季成绩' : '准备下一关') : '重新准备';
  pop(
    success ? (last ? '赛季通关！' : '晋级成功！') : '本轮未达标',
    'trophy',
    `<h3>${esc(site.title)} · ${esc(passport.college)}</h3><div class="summaryScore"><b>通过 ${t.solved} / ${P.length} 题</b><span>罚时 ${t.penalty} 分钟</span><span>${t.solved ? '#' + t.rank : '未排名'} / ${N}</span></div><p>${success ? (last ? '从校赛走到世界赛场，这一季你完成了全部五关。' : '下一关：' + Journey.stages[stageAt + 1].title + '。已为你保留阵容。') : '这一关需要通过 ' + Journey.stages[stageAt].goal + ' 题。可以调整队伍后重试。'}</p><p class="note">模拟赛季 · 成绩不计入真实比赛。</p>`,
    btn('查看榜单', 'board') + `<button class="btn yellow" id="nextRound">${call}</button>`,
  );
  $('#nextRound').onclick = () => {
    toHub();
    if (success && last) $('#pathDetail').click();
  };
}
// The lobby clock drives only the postcards. No match ticks, hidden submissions or saves during check-in.
let lastGateFrame = 0;
function gateFrame(now) {
  if (now - lastGateFrame < 67) return;
  lastGateFrame = now;
  if (page === 'trip' && !tripDone) {
    tripClock += Math.max(0, Math.min(160, now - tripAt));
    tripAt = now;
    drawTrip(Math.min(1, tripClock / (REDUCED ? 700 : trip.local ? 3900 : trip.stops.length * 2000)));
  }
}
