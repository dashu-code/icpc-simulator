// A site owns its own clock, scratchpad, attempts and in-progress assignments.
const { index: sites, regions, tiers, modes } = Tour;
const inYear = (e) => !['past', 'future', 'pending'].includes(e.extra),
  yearCount = sites.filter(inYear).length;
const difficulty = ['', '入门', '基础', '进阶', '困难', '挑战'];
function shorter(x) {
  if (!x) return '未标注';
  if (x.length <= 13) return x;
  let dict = {
    'Massachusetts Institute of Technology': 'MIT',
    'St. Petersburg State University': 'SPbU',
    'The University of Osaka': 'Osaka U',
    'University of Waterloo': 'Waterloo',
    'University of Maryland': 'Maryland',
    'Karlsruhe Institute of Technology': 'KIT',
    'The University of Tokyo': 'U Tokyo',
  };
  if (dict[x]) return dict[x];
  let s = x
    .replace(/^The /, '')
    .replaceAll(/Universit(y|é|at) of /gi, '')
    .replaceAll(/University|Universit[äé]t?/g, 'U')
    .replaceAll(/Institute of Technology/gi, 'Tech');
  return s.length <= 14 ? s : s.slice(0, 12) + '…';
}
const dateText = (e) =>
  e.local
    ? '校内模拟'
    : e.extra === 'future'
      ? '2027.04.04–09'
      : e.date
        ? e.date.replaceAll('-', '.') + (e.unsure ? ' · 赛历' : '')
        : e.extra === 'pending'
          ? '日期待核'
          : '2026 · 日期未详';
const labelMode = (e) => (e.extra === 'future' ? '赛前模拟' : modes[e.mode]);
const pname = (p) => P[p].name || (site.generated ? '模拟题位 ' + P[p].l : '第 ' + P[p].l + ' 题');
const isCode = (p) => ISCD && p === M;
function href(u, text) {
  return /^https:\/\//.test(u || '')
    ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>`
    : '';
}
function titleUI() {
  document.title = 'ICPC · ' + site.title + ' ｜ 全球赛季';
  $('#station').textContent = site.title;
  $('#station').title = site.full;
  $('.passHead span').textContent = labelMode(site) + ' · ' + (site.date?.slice(0, 4) || '2026');
  $('#calendar').title = `全球赛历 · 近一年 ${yearCount} 场，另含跨年及待核场次`;
  $('#runners img').src = Art.icons[P[Regional.easiest].l];
}
function paintPick() {
  const i = state.pick,
    p = P[i],
    n = snap.problems[i].solved - (won(i) ? 1 : 0);
  $('#currentOrb').src = Art.icons[p.l];
  $('#currentTitle').innerHTML = esc(p.l) + ' <span>' + esc(p.name || '当前赛题') + '</span>';
  $('#myProblem').style.setProperty('--tint', p.color);
  $('#progressM').textContent =
    (won(i) ? '你已通过 · ' : isCode(i) ? 'C 实测 · ' : '策略 · ') +
    `${n} / ${N - 1} 队通过${frozen() ? ' · 封榜' : ''}`;
}
function selectPick(p) {
  if (!P[p]) return;
  if (writing && p !== M) roomView(false);
  state.pick = p;
  paintPick();
  controls();
  save();
}
function badgeText(e) {
  return e.extra === 'future'
    ? '未举行 · 赛前模拟'
    : e.extra === 'past'
      ? '上届回顾 · 终榜还原'
      : e.extra === 'pending'
        ? '赛期待核 · 仅模拟'
        : labelMode(e);
}
function calendar() {
  if (pending || auto) return;
  save();
  let page = 'all',
    filter = '',
    area = '',
    kind = '';
  const sums = new Map();
  let done = 0,
    solved = 0;
  for (const e of sites) {
    const rec = runInfo(e.id, false);
    if (rec) {
      sums.set(e.id, rec);
      if (rec.n) {
        done++;
        solved += rec.n;
      }
    }
  }
  const tabs = {
    all: '近一年',
    regional: '区域赛',
    subregional: '地区 / 预选',
    championship: '洲际决赛',
    world: '全球总决赛',
    invite: '邀请赛',
    pending: '待核',
    saved: '我的比赛',
  };
  pop(
    '全球赛历',
    'logo',
    `<div id="season"><div class="seasonCover"><div><b>2025.12.29 — 2026.12.28</b><p>近一年 ${yearCount} 场，涵盖 8 个赛区（含 2 场仅核到年份的越南赛）。跨年和待核另列。</p></div><div class="passport"><strong>${done}</strong> 站过题 <strong>${solved}</strong> 枚气球</div></div>
 <div class="segNav">${Object.entries(tabs)
   .map(([k, n]) => `<button data-leveltab="${k}">${n}</button>`)
   .join('')}</div>
 <div class="catalogQuery"><input type="search" id="siteSearch" placeholder="搜索城市、赛区、英文名、题名…" aria-label="搜索赛站"><select id="area" aria-label="赛区"><option value="">所有赛区</option>${Object.entries(
   regions,
 )
   .map(([k, t]) => `<option value="${esc(k)}">${t}</option>`)
   .join(
     '',
   )}</select><select id="sourceMode" aria-label="数据类型"><option value="">所有数据</option><option value="replay">提交回放</option><option value="board">终榜还原</option><option value="sim">赛制模拟</option></select><strong id="numSites"></strong></div>
 <p class="catalogNote" id="siteNote"></p><div id="siteScroll"><div id="siteGrid"></div></div></div>`,
    `<span class="soft">选择后回到自由练习大厅 · 练习与赛季分别存档</span>` +
      (inMatch ? back : btn('返回大厅', 'close')),
    true,
  );
  modal.classList.add('catalogModal');
  const update = () => {
    let world = page === 'world';
    $('#siteNote').textContent = world
      ? '迪拜第 50 届安排在 2027 年 4 月 4–9 日，仅作赛前推演。巴库第 49 届为上届回顾，两者都不计入最近一年。'
      : page === 'pending'
        ? '这些站点的比赛日期没能核实，不计入年度场数，只提供赛制体验。'
        : page === 'saved'
          ? '各站独立保存。点进任一场，继续自己的进度。'
          : '逐次提交按记录回放；终榜还原保留通过时间，失败时间估算；赛制模拟用虚构对手。';
    $$('.segNav button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.leveltab === page)));
    let a = sites.filter((e) => {
      if ((kind && e.mode !== kind) || (area && e.region !== area)) return false;
      let key = filter.trim().toLowerCase();
      if (
        key &&
        ![
          e.id,
          e.title,
          e.region,
          regions[e.region],
          tiers[e.tier],
          e.full,
          e.date,
          ...e.problems.map((p) => p[0]),
          e.region === 'Asia East' ? '中国 国内' : '',
          e.tier === 'world'
            ? e.extra === 'past'
              ? '世界决赛 WF Final 49 Baku 巴库'
              : '世界决赛 WF Final 50 Dubai 迪拜'
            : '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(key)
      )
        return false;
      return page === 'all'
        ? inYear(e) || !!key
        : page === 'saved'
          ? sums.has(e.id)
          : page === 'pending'
            ? e.extra === 'pending'
            : e.tier === page && (world || inYear(e));
    });
    const order = (e) =>
      e.id === site.id
        ? -100
        : page === 'all' && e.s === 'chengdu'
          ? -80
          : page === 'all' && e.s === 'aec'
            ? -75
            : page === 'all' && e.s === 'nac'
              ? -70
              : page === 'all' && e.s === 'japan'
                ? -65
                : e.mode === 'replay'
                  ? 0
                  : e.mode === 'board'
                    ? 1
                    : 2;
    a.sort((x, y) =>
      world
        ? y.date.localeCompare(x.date)
        : order(x) - order(y) || y.date.localeCompare(x.date) || x.title.localeCompare(y.title, 'zh-CN'),
    );
    $('#numSites').textContent = a.length + ' 场';
    $('#siteScroll').scrollTop = 0;
    $('#siteGrid').innerHTML =
      a
        .map((e) => {
          let here = !isCareer() && e.id === site.id,
            old = sums.get(e.id);
          return `<button class="siteCard ${e.mode}${here ? ' here' : ''}" data-site="${esc(e.id)}" title="${esc(e.full)}"><span class="siteMeta">${esc(dateText(e))}<em>${badgeText(e)}</em></span><strong>${esc(e.title)}${here ? '<small>当前</small>' : ''}</strong><span class="siteArea">${regions[e.region]} · ${tiers[e.tier]} · ${e.generated ? '模拟 ' : ''}${e.problems.length} 题</span><span class="siteBottom"><span>${old ? `${fmt(old.time)} · ${old.n} AC` : e.mode === 'replay' ? e.size + ' 队 · ' + e.attempts.toLocaleString('en-US') + ' 次提交' : e.mode === 'board' ? e.size + ' 队 · 终榜' : e.size + ' 支模拟队'}</span>${icon('arrow')}</span></button>`;
        })
        .join('') ||
      '<div class="emptyCards">没找到匹配的赛站。<button id="clearSite">清除筛选</button></div>';
    if ($('#clearSite')) $('#clearSite').onclick = () => reset('all');
  };
  const reset = (k) => {
    page = k;
    area = kind = filter = '';
    $('#siteSearch').value = $('#area').value = $('#sourceMode').value = '';
    update();
  };
  $$('.segNav button').forEach((b) => (b.onclick = () => reset(b.dataset.leveltab)));
  $('#area').onchange = (e) => {
    area = e.target.value;
    if (area === 'International') {
      page = 'world';
    } else if (page === 'world' && area) page = 'all';
    update();
  };
  $('#sourceMode').onchange = (e) => {
    kind = e.target.value;
    update();
  };
  $('#siteSearch').oninput = (e) => {
    filter = e.target.value;
    update();
  };
  $('#siteGrid').onclick = (e) => {
    let id = e.target.closest('[data-site]')?.dataset.site;
    if (!id) return;
    if (inMatch && !isCareer() && id === site.id) {
      shut();
      return;
    }
    shut();
    openPractice(id);
  };
  update();
}

function progressLabel(i) {
  let c = me().cells[i],
    a = state.plans[i];
  return c.ac != null
    ? 'AC · ' + fmt(c.ac)
    : isCode(i)
      ? 'C 代码实测'
      : a?.compiled
        ? a.checked
          ? '已验算'
          : '待提交'
        : a?.ready
          ? a.ready > state.time
            ? '读题中'
            : '思路就绪'
          : c.wrong
            ? '重做 · ' + c.wrong + ' 次错误'
            : '策略模拟';
}
function paperList() {
  if (auto || pending) return;
  pop(
    `${esc(site.title)} · 全部赛题`,
    'page',
    `<div class="paperBar"><strong>${me().solved} / ${P.length} 题通过</strong><span>比赛用时 ${fmt(state.time)}</span><select id="sortP" aria-label="赛题顺序"><option value="letter">按题号</option><option value="rate">由易到难</option><option value="todo">只看未通过</option></select></div>
 <p class="note">${site.generated ? '本站没有核实到完整题单，使用模拟题位。' : '没有题名的题以原题号显示。'}${site.mode === 'sim' ? '难度和对手进度均为模拟。' : '难度按终场通过比例估算，下面的通过数是当前公开数据。'}${ISCD ? 'M 题可写 C 并本地实测；其余题' : '每道题'}可分工、上机和模拟提交。</p><div id="problemGrid"></div>`,
    btn('本桌战报', 'summary') + btn('全场榜单', 'board') + back,
    true,
  );
  modal.classList.add('papersModal');
  const draw = () => {
    const filter = $('#sortP').value;
    const list = P.slice().filter((p) => filter !== 'todo' || !won(p.id));
    if (filter === 'rate') list.sort((a, b) => a.level - b.level || b.rate - a.rate);
    $('#problemGrid').innerHTML =
      list
        .map((p) => {
          let i = p.id,
            y = won(i),
            n = snap.problems[i].solved - (y ? 1 : 0);
          return `<button data-pick="${i}" class="paperItem ${y ? 'won' : ''} ${i === state.pick ? 'chosen' : ''}" style="--orb:${p.color}"><span class="orb">${pix(p.l)}<b>${p.l}</b></span><span class="paperName"><b>${esc(p.name || '题目 ' + p.l)}</b><small>${difficulty[p.level]} · ${n} 队通过${frozen() ? ' · 封榜' : ''}</small></span><em>${progressLabel(i)}</em>${icon('right')}</button>`;
        })
        .join('') || '<p>全部通过！</p>';
  };
  $('#sortP').onchange = draw;
  draw();
  $('#problemGrid').onclick = (e) => {
    let b = e.target.closest('[data-pick]');
    if (!b) return;
    const p = +b.dataset.pick;
    selectPick(p);
    if (isCode(p)) {
      shut();
      if (won(M) || ended()) review();
      else startRole();
    } else planPage(p);
  };
}
function readPlans(obj) {
  let plans = {};
  if (!obj || typeof obj !== 'object') return plans;
  for (let p of P) {
    let v = obj[p.id];
    if (!v || isCode(p.id) || typeof v !== 'object') continue;
    const a = {};
    for (let k of ['reader', 'coder', 'checker', 'ready', 'idea', 'skill', 'audit', 'fix'])
      if (Number.isFinite(v[k]) && v[k] >= 0 && v[k] <= END) a[k] = v[k];
    a.compiled = !!v.compiled;
    a.checked = !!v.checked;
    a.note = safeName(v.note, 280);
    plans[p.id] = a;
  }
  return plans;
}
const realSkill = (id, k) =>
  id === 1 ? (solo() ? 4 : party().role === [1, 0, 2][k] ? 5 : 3) : ally(id)[skillKeys[k]];
function busyWith(id) {
  return P.find((p) => state.plans[p.id]?.reader === id && state.plans[p.id].ready > state.time);
}
const bestWorker = (k) =>
  [1, ...participants()].sort(
    (a, b) => Number(!!busyWith(a)) - Number(!!busyWith(b)) || realSkill(b, k) - realSkill(a, k),
  )[0];
function cost(p, k, who) {
  let a = state.plans[p] || {},
    d = P[p].level,
    raw = [
      [0, 3, 6, 12, 18, 27],
      [0, 5, 9, 15, 23, 33],
      [0, 2, 3, 5, 8, 12],
    ][k][d];
  return Math.max(
    1,
    Math.round(
      raw * (1.55 - 0.17 * realSkill(who, k)) * (k === 1 && a.fix ? 0.56 : 1) * (1 + ((p % 5) - 2) * 0.044),
    ),
  );
}
function chance(p) {
  let a = state.plans[p] || {},
    d = P[p].level;
  return Math.max(
    8,
    Math.min(
      99,
      Math.round(
        75 - d * 15 + (a.idea || 0) * 3 + (a.skill || 0) * 4 + (a.audit || 0) * 5 + (a.fix || 0) * 13,
      ),
    ),
  );
}
function planPage(p, worker) {
  if (pending || auto || isCode(p)) return;
  const q = P[p];
  if (!q) return;
  const a = (state.plans[p] ??= {}),
    c = me().cells[p],
    y = won(p),
    st = y || ended() ? 4 : !a.ready ? 0 : a.ready > state.time ? 1 : !a.compiled ? 2 : a.checked ? 3 : 2.5;
  const skill = st === 0 ? 0 : st === 2 ? 1 : 2;
  let id = worker ?? bestWorker(skill);
  if (st === 1) id = a.reader;
  const names = [1, ...participants()];
  let eta = st === 1 ? Math.ceil((a.ready - state.time) / 60) : cost(p, skill, id),
    busy = busyWith(id);
  const title =
    st === 0
      ? '读题与推理'
      : st === 1
        ? '正在读题'
        : st === 2
          ? a.fix
            ? '调试程序'
            : '上机编程'
          : st === 2.5
            ? '验算或提交'
            : st === 3
              ? '准备提交'
              : y
                ? '已通过'
                : '比赛结束';
  const opt = (who) =>
    `<button data-person="${who}" ${active(id === who)}>${face(who)}<span><b>${esc(labelOf(who))}${who === 1 && state.nick !== '我' ? '（我）' : ''}</b><small>${busyWith(who) ? '在读 ' + busyWith(who).l + ' 题' : skillNames[skill] + ' ' + realSkill(who, skill) + ' 级'}</small></span></button>`;
  const link = site.local
    ? '校内模拟题'
    : q.url
      ? href(q.url, '查看原题')
      : site.link
        ? href(site.link, '打开本站题集')
        : href(site.source, '赛事资料');
  const notice = y
    ? `通过时间 ${fmt(c.ac)} · 本题罚时 ${~~(c.ac / 60) + 20 * c.wrong} 分`
    : ended()
      ? '本场已结束。'
      : st === 1
        ? `${esc(labelOf(id))}预计在 ${fmt(a.ready)} 读完。可以先去给其他人分题，也可以等到思路就绪。`
        : st === 0
          ? '先定一个读题人。读题在纸上进行，不占电脑，可以分头读不同的题。'
          : st === 2
            ? a.fix
              ? '这份程序还没通过。换人调试也可以，之前的错误留在罚时里。'
              : '思路就绪，指定一人使用全队唯一的电脑。完成后可先验算，也可直接提交。'
            : st === 2.5
              ? '已经写完。多花一点时间查错能提高通过率，也可以直接交题。'
              : '已检查边界。提交会进入本场模拟榜；通过后才结算之前的错题罚时。';
  let acts = btn('换题', 'papers');
  if (st !== 4) {
    if (st === 1) acts += `<button class="btn yellow" id="workStep">等到读完 · ${eta} 分</button>`;
    else if (st !== 3)
      acts += `<button class="btn ${st === 2.5 ? '' : 'yellow'}" id="workStep" ${busy ? 'disabled' : ''}>${busy ? '正在读 ' + busy.l : st === 0 ? '开始读题' : st === 2 ? (a.fix ? '调试' : '上机') : '验算'} · ${eta} 分</button>`;
    if (st >= 2.5) acts += `<button class="btn yellow" id="sendPlan">模拟提交 ${q.l}</button>`;
  } else acts += btn('本桌战报', 'summary', true);
  pop(
    `${q.l} · ${esc(q.name || '题目 ' + q.l)}`,
    q.l,
    `<div class="planLine"><span>${difficulty[q.level]} · ${snap.problems[p].solved - Number(y)} 队已过</span>${link}</div>
 <div class="workbox"><div><b>${title}</b><time>${fmt(state.time)}</time></div><div class="stages">${['读题', '上机', '验算', '提交'].map((x, i) => `<span class="${y || [a.ready && a.ready <= state.time, a.compiled, a.checked, y][i] ? 'done' : !ended() && i === (st === 3 ? 3 : st <= 1 ? 0 : skill) ? 'now' : ''}">${x}</span>`).join('')}</div><p>${notice}</p></div>
 ${st !== 4 && st !== 1 && st !== 3 ? `<div class="helpers planHelpers">${names.map(opt).join('')}</div>` : ''}
 <div class="probStats"><span>${c.wrong} 次错误 · ${c.wrong * 20} 分${y ? '已计入' : '待结算'}</span><strong>${a.compiled && !y ? '预计通过率 ' + chance(p) + '%' : ''}</strong></div>
 <textarea rows="2" maxlength="280" id="notes" placeholder="记下思路、反例或分工，换题时保留…" aria-label="本题个人笔记"></textarea>
 <p class="note">策略模拟，不执行代码。主动推进按比赛时间扣时，其他队同时比赛。${site.generated ? '本场题号为模拟设置。' : ''}</p>`,
    acts,
  );
  modal.classList.add('planModal');
  $('#notes').value = a.note || '';
  $('#notes').oninput = (e) => {
    a.note = e.target.value;
    save();
  };
  $$('[data-person]').forEach((b) => (b.onclick = () => planPage(p, +b.dataset.person)));
  if ($('#workStep'))
    $('#workStep').onclick = () => {
      if (st === 0) {
        a.reader = id;
        a.idea = realSkill(id, 0);
        a.ready = Math.min(END, state.time + eta * 60);
        save();
        planPage(p);
        return;
      }
      if (st === 1) setTime(a.ready);
      else {
        if (st === 2) {
          a.coder = id;
          a.skill = realSkill(id, 1);
          a.compiled = true;
        } else {
          a.checker = id;
          a.audit = realSkill(id, 2);
          a.checked = true;
        }
        setTime(state.time + eta * 60);
      }
      save();
      render();
      if (ended()) summary();
      else planPage(p);
    };
  if ($('#sendPlan'))
    $('#sendPlan').onclick = () => {
      if (ended() || !a.compiled || pending || won(p)) return;
      shut();
      let rng = Tour.rand((Regional.seed + Math.imul(p + 1, 7597) + c.attempts * 8021) >>> 0),
        v = rng() < chance(p) / 100 ? 'AC' : rng() < 0.76 ? 'WA' : rng() < 0.66 ? 'TLE' : 'RE';
      pending = { strategy: true, p, v, t: state.time, dt: 0 };
      speak(1, '提交 ' + q.l + ' 题。等裁判机返回结果……');
      flash(pix(q.l) + q.l + ' · 模拟判题中…', '', 1.6);
      controls();
    };
}
function celebrate(p, t) {
  let letter = P[p].l;
  speak(bestAt('check'), letter + ' 题过了！' + (REDUCED ? '气球已经挂好。' : '气球组收到通知了。'));
  flash(pix(letter) + `${letter} · Accepted　${fmt(t)}`, 'good', 3.35);
}
function strategyVerdict({ v, p, t }) {
  state.records.push({ team: ME, p, t, v });
  rebuild();
  snapshot(true);
  beep(v === 'AC');
  let a = state.plans[p];
  if (v === 'AC') celebrate(p, t);
  else {
    a.fix = (a.fix || 0) + 1;
    a.compiled = false;
    a.checked = false;
    a.audit = 0;
    let l = P[p].l;
    flash(pix(l) + l + ' · ' + v + '　' + V[v], 'err', 3);
    speak(
      bestAt('check'),
      l +
        ' 题' +
        V[v] +
        '。' +
        (v === 'TLE'
          ? '试试换个复杂度更低的写法。'
          : v === 'RE'
            ? '先检查越界和空输入。'
            : '再找一个能卡住当前做法的反例。') +
        '点「做 ' +
        l +
        ' 题」调试。',
    );
  }
  controls();
  save();
}
function summary() {
  if (isCareer() && !auto && ended()) {
    seasonResult();
    return;
  }
  const t = me();
  pop(
    esc(site.title) + ' · 本桌战报',
    'trophy',
    `<div class="summaryScore"><b>${t.solved} / ${P.length} 题</b><span>罚时 ${t.penalty} 分</span><span>${t.solved ? '#' + t.rank : '暂无名次'} / ${N}</span></div><p class="note">${fmt(state.time)} · ${ended() ? '已揭榜' : frozen() ? '封榜中' : '进行中'} · ${labelMode(site)}，不计入真实成绩。</p><div class="myResults">${P.map(
      (q, i) => {
        let c = t.cells[i];
        return `<div>${pix(q.l)}<b>${q.l}</b><span>${esc(q.name || '题目 ' + q.l)}</span><em>${c.ac != null ? fmt(c.ac) + ' · ' + (~~(c.ac / 60) + c.wrong * 20) + ' 分' : c.attempts ? c.attempts + ' 次提交' : '—'}</em></div>`;
      },
    ).join('')}</div>`,
    btn('看榜', 'board') + (ISCD ? btn('M 题复盘', 'reviewC') : '') + btn('切换赛站', 'calendar', true),
  );
}
function help() {
  let source =
    site.mode === 'replay'
      ? `${N - 1} 支原赛队伍，${replay.length.toLocaleString('en-US')} 次逐次提交，保留时间戳、题号和判定。`
      : site.mode === 'board'
        ? `${N - 1} 支参赛队。用公开终榜的通过时间和失败次数还原。RJ 表示失败，失败时刻为估算，未虚构具体错误类型；部分席号、气球颜色为模拟。`
        : `本站没有接入逐次提交或完整的终榜数据。${N - 1} 支虚构队伍按能力、题目难度和独占电脑耗时模拟；不代表真实战绩。`;
  pop(
    '比赛说明与来源',
    'logo',
    `<h3>${esc(site.title)} · ${dateText(site)}</h3><p>${esc(site.full)} · ${regions[site.region]} · ${tiers[site.tier]}</p><div class="statement"><b>${badgeText(site)}</b>　${source} ${site.frozenSource ? '题名和配色取自公开冻结榜，未将冻结榜当成终榜。' : ''}${site.local ? '校内选拔为虚拟关卡，题名、队伍均为模拟。' : site.generated ? '本场题量和题位为模拟设置。' : ''}${site.extra === 'future' ? '这是 2027 年 4 月的赛前推演，不是历史回放。' : ''}</div>
 <p>你在${tableName()}${seatWord[party().seat]}，黄衫是你。当前教室共 ${state.hall.size} 桌，选取 ${layout.opponents.length} 支对手，另加你这一桌。「考场」可改规模与对手分布，不影响全场榜。队友、教室布局、对白和气球组是模拟。在大厅选择比赛与阵容，抵达赛场后确认入场才计时。打开对话框时暂停，读题与上机操作可主动推进赛钟。</p>
 <p><b>全部 ${P.length} 题都能参加。</b> ${ISCD ? 'M 题为原题中文转述，可以用受限 C 写循环体，按样例和自建数据共 ' + MJudge.num + ' 组本地实测，不是官方判题。其余题' : '每一题'}用策略模拟：分配读题、独占电脑上机、验算、交题。笔记不参与判题，也不会上传。</p>
 <p class="note">统一按五小时训练赛、最后一小时封榜。先比过题数，再比罚时和最后通过分钟。通过后每次非 CE 错误罚 20 分钟。结榜前只知道自己的完整结果。时间、题色与规则缺失处按模拟设置。精确回放数据 © XCPCIO，MIT 许可见源码。</p>
 <p class="sourceLinks">${[ISCD ? href(P[M].url, 'M 题原文') : href(site.link, '本站题集'), href(site.board, site.frozenSource ? '公开冻结榜' : '公开榜单'), href(site.source, site.frozenSource ? '赛事日程' : site.mode === 'replay' ? '原始提交数据' : site.extra === 'future' ? '全球总决赛官网' : '赛站档案'), href(site.ref, '主办方资料')].filter(Boolean).join(' · ')}</p>`,
    back,
  );
}
