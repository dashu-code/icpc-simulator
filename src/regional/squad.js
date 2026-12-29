// A party owns physical seats, not archive IDs. Names are text, never markup.
const seatWord = ['左侧', '中间', '右侧'],
  roles = ['主敲手', '思路手', '验题手'],
  sizes = ['', '单人', '双人', '三人'];
const skillKeys = ['think', 'code', 'check'],
  skillNames = ['读题推理', '编程', '验算'];
const presets = {
  新手: [1, 1, 1],
  均衡: [3, 3, 3],
  思路型: [5, 3, 2],
  编程型: [3, 5, 3],
  验题型: [3, 2, 5],
  强力搭档: [3, 5, 5],
  全能: [5, 5, 5],
};
const freshTeam = () => ({
  count: 3,
  table: 9,
  seat: 1,
  role: 0,
  title: '',
  partner: 0,
  mates: [
    { name: '小林', think: 5, code: 3, check: 2 },
    { name: '阿远', think: 3, code: 5, check: 5 },
  ],
});
const safeName = (v, max, fallback = '') =>
  typeof v === 'string'
    ? Array.from(v.trim().replace(/[\u0000-\u001f\u007f]/g, ''))
        .slice(0, max)
        .join('') || fallback
    : fallback;
function normalizeTeam(t) {
  const z = freshTeam();
  if (!t || typeof t !== 'object') return z;
  for (let [k, min, max] of [
    ['count', 1, 3],
    ['table', 0, 47],
    ['seat', 0, 2],
    ['role', 0, 2],
  ])
    if (Number.isInteger(t[k]) && t[k] >= min && t[k] <= max) z[k] = t[k];
  z.title = safeName(t.title, 10);
  z.partner = t.partner === 2 ? 2 : 0;
  for (let i = 0; i < 2; i++) {
    const m = t.mates?.[i],
      o = z.mates[i];
    if (!m) continue;
    o.name = safeName(m.name, 6, o.name);
    for (let k of skillKeys) if (Number.isInteger(m[k]) && m[k] >= 1 && m[k] <= 5) o[k] = m[k];
  }
  return z;
}
const party = () => state.team;
const participants = (t = party()) => (t.count === 1 ? [] : t.count === 2 ? [t.partner] : [0, 2]);
const ally = (actor, t = party()) => t.mates[actor === 2 ? 1 : 0];
const bestAt = (key, t = party()) =>
  participants(t).sort((a, b) => ally(b, t)[key] - ally(a, t)[key])[0] ?? 1;
const specialty = (m) =>
  skillNames[skillKeys.findIndex((k) => m[k] === Math.max(...skillKeys.map((k) => m[k])))];
function lineSeats(t = party()) {
  const a = [-1, -1, -1];
  a[t.seat] = 1;
  if (t.count === 2) a[t.seat === 1 ? t.partner : 1] = t.partner;
  if (t.count === 3) {
    let p = [0, 2];
    for (let i = 0; i < 3; i++) if (i !== t.seat) a[i] = p.shift();
  }
  return a;
}
const tableName = (t = party()) => `${t.table + 1} 号桌`;
const labelOf = (actor, t = party(), nick = state.nick) =>
  actor === 1 ? nick : actor === -1 ? '空位' : ally(actor, t).name;
const physical = (i) => layout.spots.get(i) ?? -1;
const teamTitle = () => party().title || state.nick;
const solo = () => party().count === 1;
const locationOf = (actor) => seatWord[lineSeats().indexOf(actor)];
const drawTeam = (t = party()) => ({
  slots: lineSeats(t),
  table: t.table,
  seat: t.seat,
  layout: t.table === layout.table ? layout : HallPlan.place(layout, t.table),
});
const tipLimit = (m) => (m.think === 1 ? 1 : m.think <= 3 ? 2 : 3);
const codingLabel = ['', '只会理变量', '能写一行', '能搭框架', '能写到最后一步', '可以写完整草稿'];
const thinkLabel = ['', '能解释题意', '能算样例', '能找出贪心陷阱', '能推出递推式', '能解释为什么最优'];
const inspectLabel = (m) => `${MateCheck.count(m.check)} 组验算`;
let editTeam = null,
  chosenHint = null,
  priorCode = null;
function updatePass() {
  const t = party(),
    a = lineSeats();
  $('#badgeSchool').textContent = passport.college;
  $('#badgeSchool').title = passport.college;
  $('#nick').textContent = state.nick;
  $('#chair').textContent = tableName() + ' · ' + seatWord[t.seat] + '座';
  $('.ticket span').textContent =
    (ISCD
      ? 'CD'
      : site.s
          .replace(/[^A-Za-z]/g, '')
          .slice(0, 3)
          .toUpperCase()) +
    '−' +
    String(t.table + 1).padStart(3, '0');
  $('#closeNames').innerHTML = a
    .map((id) =>
      id === 1
        ? `<b id="myLabel">${esc(state.nick)}</b>`
        : id < 0
          ? '<span class="emptyName"></span>'
          : `<span>${esc(labelOf(id))}</span>`,
    )
    .join('');
  $('#lineup').innerHTML = `<span class="stackFaces">${a
    .filter((v) => v >= 0)
    .map((v) => `<img class="pf actor${v}" src="${faces[v]}" alt="${esc(labelOf(v))}">`)
    .join(
      '',
    )}</span><b>${esc(t.title || sizes[t.count] + (solo() ? '挑战' : '小队'))}</b><small>${solo() ? '独立参赛' : roles[t.role]}</small>${icon('right')}`;
  $('#lineup').setAttribute('aria-label', '队伍配置：' + sizes[t.count] + ' · ' + roles[t.role]);
  $('#room').setAttribute(
    'aria-label',
    `${tableName()}，${seatWord[t.seat]}黄衫选手是你。${a.map((id) => labelOf(id)).join('、')}`,
  );
  $('#paperOwner').textContent = solo() ? '我的草稿纸' : labelOf(bestAt('think')) + '的草稿纸';
  const { W, H, centers, rows, cols } = layout,
    z = (2.42 * W) / 600,
    cx = centers[t.table % cols],
    cy = rows[Math.floor(t.table / cols)];
  $('#scene').style.setProperty('--zoom', z);
  const cropW = W / z,
    cropH = H / z,
    left = Math.max(0, Math.min(W - cropW, cx - 111)),
    top = Math.max(0, Math.min(H - cropH, cy - 66));
  $('#scene').style.transformOrigin = `${(left / (W - cropW)) * 100}% ${(top / (H - cropH)) * 100}%`;
  $('#closeNames').style.left = `${(100 * (cx - left)) / cropW}%`;
  $('#closeNames').style.bottom = `${100 * (1 - (cy + 62 - top) / cropH)}%`;
}
function setTalk(id, text, role) {
  if ((id === 0 || id === 2) && !participants().includes(id)) id = participants()[0] ?? 1;
  const part = [0, 2].includes(id)
    ? `${locationOf(id)} · ${specialty(ally(id))}`
    : id === 1
      ? `${tableName()} · ${solo() ? '独立参赛' : roles[party().role]}`
      : '气球组';
  lastSpoke = motion;
  $('#face').src = faces[id];
  $('.portrait').style.background = ['#ffd9b6', '#ffe286', '#bcddfc', '#a3e5de'][id];
  $('#speaker').innerHTML = `${esc(id === 3 ? '志愿者' : labelOf(id))}<small>${esc(role || part)}</small>`;
  $('#speech').textContent = text;
}
function entrance() {
  const t = party(),
    reader = bestAt('think'),
    at = seatWord[t.seat];
  if (ended()) return speak(1, '结束铃响了。全场已经揭榜，看看这五小时都做了些什么。');
  if (!onC())
    return speak(
      reader,
      (solo() ? '我坐在' + tableName() + at + '。' : '你坐' + at + '，键盘在这儿。') +
        (won()
          ? '这题过了，去题单挑下一道吧！'
          : '先翻到 ' + P[state.pick].l + ' 题，也可以打开全部赛题，分头读题。'),
    );
  if (won())
    return speak(
      reader,
      solo()
        ? 'M 题拿下了！去复盘看看我的做法。'
        : '紫气球还在晃呢。要不要一起看看，刚才那几行为什么是对的？',
    );
  if (ended()) return speak(1, '结束铃响了。打开赛后复盘，对一下 M 题的思路。');
  if (state.records.length) return speak(1, '草稿还在电脑上。先把上一次的结果和样例再核对一下。');
  if (solo()) return speak(1, `我坐在${tableName()}${at}，整台电脑归我一个人。先从 M 题开始吧。`);
  const other =
    physical(10) >= 0 && snap.teams[10].cells[M].ac != null && !dispatch.missing(10, M)
      ? '浙大已经挂上 M 的紫气球了！'
      : snap.problems[M].solved
        ? '已有 ' + snap.problems[M].solved + ' 队过了 M，先看这题。'
        : '开赛了，先翻到最后一页。';
  const lead = [
    `你坐${at}，键盘给你。`,
    `你坐${at}想思路，我把样例写在纸上。`,
    `你坐${at}帮忙验题，先找找贪心的反例。`,
  ][t.role];
  speak(reader, lead + other);
}
function face(id, extra = '') {
  return `<img class="pf actor${id} ${extra}" alt="" src="${faces[id]}">`;
}
const active = (yes) => `aria-pressed="${yes ? 'true' : 'false'}"`;
const presetFor = (m) =>
  Object.keys(presets).find((key) => presets[key].every((v, i) => m[skillKeys[i]] === v)) || '自定义';
function mateCard(id) {
  const m = ally(id, editTeam),
    preset = presetFor(m);
  return `<section class="matePanel actor${id}" data-mate="${id}">
 <div class="mateHeader">${face(id)}<input data-friend="${id}" maxlength="6" aria-label="队友 ${id === 0 ? '一' : '二'} 昵称" value="${esc(m.name)}" autocomplete="off"><select data-preset="${id}" aria-label="${esc(m.name)} 能力预设">${[...Object.keys(presets), '自定义'].map((k) => `<option ${preset === k ? 'selected' : ''} ${k === '自定义' ? 'disabled' : ''}>${k}</option>`).join('')}</select></div>
 ${skillKeys.map((k, i) => `<label class="statRow"><span>${skillNames[i]}</span><input type="range" min="1" max="5" step="1" data-level="${k}" value="${m[k]}" aria-label="${esc(m.name)} ${skillNames[i]}"><output>${m[k]}</output></label>`).join('')}
 <p class="effect"></p></section>`;
}
function refreshStat(id) {
  const m = ally(id, editTeam),
    box = $(`[data-mate="${id}"]`);
  if (!box) return;
  box.querySelector('select').value = presetFor(m);
  box.querySelectorAll('[data-level]').forEach((el) => {
    const v = m[el.dataset.level];
    el.value = v;
    el.style.setProperty('--power', (v - 1) * 25 + '%');
    el.nextElementSibling.textContent = v;
  });
  box.querySelector('.effect').textContent = ISCD
    ? `${thinkLabel[m.think]} · ${codingLabel[m.code]} · ${inspectLabel(m)}`
    : `读题 ${m.think} 级 · 上机 ${m.code} 级 · 查错 ${m.check} 级`;
}
function mapSeats() {
  const t = editTeam,
    a = lineSeats(t),
    name = safeName($('#myName').value, 8, '我');
  const c = $('#mapCanvas');
  Art.render(c, snap, state.time, 0, [], -1, ME, true, false, false, drawTeam(t));
  $('#placeCaption').textContent = `${tableName(t)} · 第 ${1 + Math.floor(t.table / layout.cols)} 排`;
  $$('#seatPicker button').forEach((b, i) => {
    b.setAttribute('aria-pressed', String(i === t.seat));
    b.querySelector('.seatFace').innerHTML = a[i] === -1 ? '<span class="spare">···</span>' : face(a[i]);
    b.querySelector('.memberName').textContent = a[i] === 1 ? name : labelOf(a[i], t, name);
  });
  $('#positionHint').textContent = `黄衫是你 · ${seatWord[t.seat]}座`;
  $$('#deskOrder button').forEach((b, i) => {
    b.setAttribute('aria-pressed', String(i === t.table));
  });
  $$('#squadSize button').forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === t.count)));
  $$('#duty button').forEach((b, i) => b.setAttribute('aria-pressed', String(t.role === i)));
  $('#dutyEffect').textContent =
    t.count === 1
      ? '自己读题、编码和验算，不会有队友代写。'
      : [
          '你接过键盘写代码，队友帮忙推理和验算。',
          '你负责想算法，上机先看队友能写到哪一步。',
          '你负责找反例，上机先验算草稿，再决定是否提交。',
        ][t.role];
  $('#duty').hidden = t.count === 1;
  $('#roleCaption').hidden = t.count === 1;
  $('#friendChoice').hidden = t.count !== 2;
  $$('#friendChoice button').forEach((b) => {
    b.setAttribute('aria-pressed', String(+b.dataset.partner === t.partner));
    b.textContent = ally(+b.dataset.partner, t).name;
  });
  $('#teamApply').textContent = inMatch ? '确认入座' : '保存阵容';
}
function rebuildCards() {
  const t = editTeam;
  $('#mateCards').innerHTML =
    t.count === 1
      ? `<div class="independent">${face(1)}<div><b>单人挑战</b><p>只留下你的座位。其他队伍照常比赛，队友讨论换成个人笔记。</p></div></div>`
      : participants(t).map(mateCard).join('');
  $('#mateCards').className = 'party' + t.count;
  $('#mateIntro').hidden = t.count === 1;
  participants(t).forEach(refreshStat);
  mapSeats();
}
function configure() {
  if (auto || pending) return;
  editTeam = normalizeTeam(party());
  const t = editTeam,
    { cols, centers, rows, W, H } = layout;
  const picks = (data, names, first = 0) =>
    names.map((v, i) => `<button data-${data}="${i + first}">${v}</button>`).join('');
  pop(
    '组队入场',
    'logo',
    `<div id="setupPage">
  <div class="buildLine"><div id="squadSize" class="segments">${picks('size', ['单人', '双人', '三人'], 1)}</div><label>队名<input id="teamName" maxlength="10" autocomplete="off" placeholder="默认用我的昵称" value="${esc(t.title)}"></label><label>我的昵称<input id="myName" maxlength="8" autocomplete="off" value="${esc(state.nick)}"></label></div>
  <div class="setupGrid"><section class="classMap"><h3>选一张桌子 <small id="placeCaption"></small></h3>
   <div id="roomMap"><canvas id="mapCanvas" width="600" height="342" aria-label="前方是黑板，点击桌号选座"></canvas><div id="deskOrder" data-cols="${cols}" style="--hitW:${13000 / W}%;--hitH:${7400 / H}%">${Array.from({ length: state.hall.size }, (_, i) => `<button data-table="${i}" aria-label="${i + 1} 号桌" style="left:${(100 * centers[i % cols]) / W}%;top:${(100 * (rows[Math.floor(i / cols)] + 24)) / H}%"><span>${String(i + 1).padStart(2, '0')}</span></button>`).join('')}</div></div>
  </section><section class="position"><h3>我的位置 <small id="positionHint"></small></h3><div id="seatPicker">${seatWord.map((s, i) => `<button data-slot="${i}" aria-label="我坐${s}"><span class="seatFace"></span><span class="memberName"></span><small>${s}</small></button>`).join('')}</div>
   <h3 id="roleCaption">我的分工</h3><div id="duty" class="segments">${picks('role', roles)}</div><p id="dutyEffect"></p></section></div>
  <div id="mateIntro"><h3>队友能力 <small>拖动调节 · 1—5 级</small></h3><div id="friendChoice" class="segments"><button data-partner="0"></button><button data-partner="2"></button></div></div>
  <div id="mateCards"></div></div>`,
    `<span id="keepRun">保留当前时间、草稿和成绩</span><button class="btn" id="defaultTeam">恢复默认</button><button class="btn yellow" id="teamApply">确认入座</button>`,
    true,
  );
  modal.classList.add('squadModal');
  if (!inMatch) {
    $('#modalHeading').innerHTML = pix('logo') + '队伍、队友能力与座位';
    $('#keepRun').textContent = '保存后返回赛前准备';
  }
  rebuildCards();
  $('#setupPage').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.size) {
      t.count = +d.size;
      rebuildCards();
      return;
    }
    if (d.partner != null) {
      t.partner = +d.partner;
      rebuildCards();
      return;
    }
    if (d.table != null) t.table = +d.table;
    if (d.slot != null) t.seat = +d.slot;
    if (d.role != null) t.role = +d.role;
    mapSeats();
  };
  $('#setupPage').oninput = (e) => {
    const el = e.target,
      d = el.dataset;
    if (d.level) {
      let id = +el.closest('[data-mate]').dataset.mate;
      ally(id, t)[d.level] = +el.value;
      refreshStat(id);
      return;
    }
    if (d.friend != null) ally(+d.friend, t).name = safeName(el.value, 6, +d.friend === 0 ? '小林' : '阿远');
    if (el.id === 'myName' || d.friend != null) mapSeats();
  };
  $('#setupPage').onchange = (e) => {
    const el = e.target,
      id = +el.dataset.preset;
    if ((id === 0 || id === 2) && presets[el.value]) {
      skillKeys.forEach((k, i) => (ally(id, t)[k] = presets[el.value][i]));
      refreshStat(id);
    }
  };
  $('#defaultTeam').onclick = () => {
    const nickname = $('#myName').value;
    Object.assign(t, freshTeam());
    $('#myName').value = nickname;
    $('#teamName').value = '';
    rebuildCards();
  };
  $('#teamApply').onclick = () => {
    t.title = safeName($('#teamName').value, 10);
    state.team = normalizeTeam(t);
    state.nick = safeName($('#myName').value, 8, '我');
    state.hint = 0;
    chosenHint = null;
    const wasWriting = writing;
    shut();
    if (!inMatch) {
      updateLineup();
      return;
    }
    marks = [];
    shotStart = null;
    focusedAt = null;
    flash('');
    closeView = false;
    markupSeats();
    requeue();
    updateFeed();
    controls();
    camera(false, true);
    render();
    save();
    saveProfile();
    entrance();
    if (wasWriting) speak(1, '座位和分工已调整。刚才的代码还在，继续写吧。');
    toast(
      `${tableName()} · ${seatWord[t.seat]}座 · ${sizes[t.count]}${t.count === 1 ? '挑战' : '队'}${canStore ? '' : ' · 仅本次有效'}`,
    );
  };
}
// The table's notebook never submits a program. Each teammate can be consulted separately.
const papers = [
  [
    '先弄清楚什么算纪录。第一项一定算，之后必须严格超过之前的最大值。相等就不算。',
    '把第一组写下来：第二个区间可以选 100，这样后面的 20、30 都不会刷新。',
  ],
  [
    '第一组试试 1、100、20、30。第二项明明可以不刷新，为什么主动刷新反而更好？',
    '只在被迫刷新时取当前的右端点，可能会漏掉更早出现过的好机会。',
  ],
  [
    '第一组可以主动选 100，来挡住后面的 20 和 30。',
    '用 cur 记下只花目前这么多次纪录能达到的最大值。只有 l > cur，才必须多花一次纪录。',
    '每轮先用 best 记下出现过的最大右端点。如果 l > cur，就把 ans 加一，再令 cur = best。',
  ],
];
const codeDraft = [
  '',
  '',
  'if (r > best) best = r;\n// 再判断是否需要新增一次纪录',
  'if (r > best) best = r;\nif (l > cur) {\n    // 更新纪录次数和能达到的最大值\n}',
  'if (r > best) best = r;\nif (l > cur) {\n    ++ans;\n    // cur 应该更新成什么？\n}',
  MJudge.solution,
];
const guide = (level, n) => {
  let line =
    level === 1 ? papers[0][0] : level === 2 ? papers[0][n] : level === 3 ? papers[1][n] : papers[2][n];
  if (n === 2 && level === 5)
    line += ' 因为把以前某一项改成当时的最大右端点，至多多算这一次纪录，后面反而更容易接上。';
  return line;
};
const haveSource = () => code.value.trim() && code.value.trim() !== starter.trim();
function benchHeader(tab, id) {
  return `<div class="toolsRow">${['讨论思路', '写份草稿', '帮我验算'].map((s, i) => `<button data-topic="${i}" ${active(i === tab)}>${s}</button>`).join('')}</div><div class="helpers">${participants()
    .map(
      (a) =>
        `<button data-helper="${a}" ${active(a === id)}>${face(a)}<span><b>${esc(labelOf(a))}</b><small>${skillNames[tab]} ${ally(a)[skillKeys[tab]]} 级</small></span></button>`,
    )
    .join('')}</div>`;
}
function openBench(tab = 0, id = bestAt(skillKeys[tab]), n = 0) {
  if (auto || pending) return;
  if (won() || ended()) {
    review();
    return;
  }
  if (solo()) {
    n = Math.min(2, Math.max(0, n));
    pop(
      `我的笔记 · ${n + 1} / 3`,
      'page',
      `<p>${guide(5, n)}</p><p class="note">单人练习 · 独立写代码，运行样例不计罚时。</p>`,
      btn('合上笔记', 'close') +
        (n ? btn('上一页', 'prevHint') : '') +
        (n < 2 ? btn('下一页', 'nextHint', true) : ''),
    );
    chosenHint = { tab: 0, id: 1, n };
    return;
  }
  if (!participants().includes(id)) id = bestAt(skillKeys[tab]);
  const m = ally(id),
    name = esc(m.name),
    level = m[skillKeys[tab]],
    max = tipLimit(m);
  n = Math.min(max - 1, Math.max(0, n));
  const coder = bestAt('code'),
    coderName = esc(labelOf(coder)),
    coding = ally(coder).code;
  let head,
    body = '',
    buttons = btn('回去想想', 'close');
  if (tab === 0) {
    head = `${name}的草稿 · ${n + 1} / ${max}`;
    body = `<p class="spoken">${guide(level, n)}</p>`;
    if (n === 0 && level >= 2)
      body +=
        '<div class="statement">[1, 1]　[1, 100]　[20, 20]　[30, 30]<br>只顾眼前：1 → 1 → 20 → 30　共 3 次<br>换个选法：1 → 100 → 20 → 30　共 2 次</div>';
    if (n > 0) buttons += btn('上一条', 'prevHint');
    if (n < max - 1) buttons += btn('再说一点', 'nextHint', true);
    else if (coding > 1) {
      body += `<details><summary>展开${coderName}的 C 草稿 · ${codingLabel[coding]}</summary><pre>${esc(codeDraft[coding])}</pre></details>`;
      buttons += btn(coding === 5 ? '借用这份草稿' : '借用部分草稿', 'useHint', true);
    } else body += '<p class="note">大家暂时只能理清变量，剩下的代码得自己来写。</p>';
  } else if (tab === 1) {
    head = name + '的 C 草稿';
    body = `<p>${codingLabel[level]}。${['', 'l、r 是当前左右端点，ans 统计纪录次数。先把这三个变量分清楚。', '我先替你记下最大的右端点，剩下你来。', '我先把判断搭出来，里面的两步交给你。', '只差最后一行了。别忘了之前见过的大右端点。', '我写完了。你先验算一下，确定没问题再交。'][level]}</p>`;
    if (level > 1) {
      body += `<pre>${esc(codeDraft[level])}</pre>`;
      buttons += btn('接过草稿', 'useHint', true);
    }
  } else {
    head = name + '的验算单';
    body = `<p class="note">验算 ${level} 级 · 最多检查 ${MateCheck.count(level)} 组 · 不提交，不计罚时</p>`;
    if (!haveSource()) {
      body += `<p class="spoken">还没写代码。要不先让${coderName}把思路写在纸上？</p>`;
      buttons += btn('去看草稿', 'wantCode', true);
    } else {
      const q = MateCheck.inspect(code.value, level),
        ok = q.status === 'ok';
      body += `<div class="checkResult ${ok ? 'good' : 'bad'}"><b>${ok ? `${q.checked} 组都通过了` : q.status === 'ce' ? '编译错误' : `第 ${q.checked} 组 · ${esc(q.label)}`}</b><p>${esc(q.message)}</p></div>`;
      if (q.intervals)
        body += `<div class="counterexample"><b>期望 ${q.expected}　${q.actual == null ? '运行出错' : '你的输出 ' + q.actual}</b><pre>${q.intervals.map(([l, r]) => '[' + l + ', ' + r + ']').join(' ')}</pre></div>`;
      buttons += btn('回到代码', 'backCode', true);
    }
  }
  if (tab !== 2 && buttons.includes('useHint') && haveSource())
    body += '<p class="note">采用草稿会替换编辑区内容，可立即撤回。</p>';
  chosenHint = { tab, id, n };
  pop(head, 'page', benchHeader(tab, id) + `<section id="advice">${body}</section>`, buttons);
  modal.classList.add('bench');
  $$('.toolsRow button').forEach((b) => (b.onclick = () => openBench(+b.dataset.topic)));
  $$('.helpers button').forEach((b) => (b.onclick = () => openBench(tab, +b.dataset.helper, 0)));
}
function acceptDraft() {
  if (!chosenHint || auto || pending || won() || ended() || solo()) return;
  const id = chosenHint.tab === 1 ? chosenHint.id : bestAt('code'),
    level = ally(id).code;
  if (level < 2) return;
  const src = codeDraft[level];
  if (code.value !== src) priorCode = code.value;
  shut();
  roomView(true);
  code.value = src;
  code.scrollTop = 0;
  result(
    `${labelOf(id)}的${level === 5 ? '完整' : '部分'}草稿已放进编辑器。${level === 5 ? '先验算，再决定是否提交。' : '还要自己补完。'}`,
  );
  if (priorCode !== null) {
    let b = document.createElement('button');
    b.id = 'undoDraft';
    b.textContent = '撤回';
    $('#console').append(b);
    b.onclick = () => {
      if (pending || auto || won() || ended()) return;
      code.value = priorCode;
      priorCode = null;
      result('已恢复自己的代码。');
      save();
      code.focus();
    };
  }
  speak(
    id,
    level === 5
      ? '先跑一遍样例，再点「队友验算」看看边界。提交得你自己来。'
      : '这只是部分草稿，注释标出的地方还得你来补。',
  );
  save();
}
function startRole() {
  if (auto || pending) return;
  if (won() || ended()) {
    review();
    return;
  }
  roomView(true);
  if (solo()) {
    speak(1, '没有队友，键盘和草稿纸都归我。先试试样例吧。');
    return;
  }
  const t = party();
  speak(
    bestAt('check'),
    `输入输出都准备好了。你来写循环体，我可以帮你验算 ${MateCheck.count(ally(bestAt('check')).check)} 组数据。`,
  );
  if (t.role === 1 && !haveSource()) openBench(1);
  if (t.role === 2) openBench(2);
}
function onSample(q) {
  const id = bestAt('check');
  if (q.v === 'AC') {
    result('样例 2 / 2 通过 · 输出 2、4。可以提交了。', 'good');
    if (!auto && !solo() && ally(id).check > 1) {
      const m = ally(id),
        z = MateCheck.inspect(code.value, m.check);
      if (z.status !== 'ok') {
        result(`样例 2 / 2 通过 · ${m.name}在第 ${z.checked} 组发现问题，点「队友验算」看反例。`, 'err');
        speak(id, '先别交！我试了组样例之外的数据，结果不太对。');
        return;
      }
      speak(id, `我又核对了边界，一共 ${z.total} 组都没发现问题。交不交，你来定。`);
      return;
    }
    speak(
      id,
      solo()
        ? '两组都过了。再检查一下，相等的时候不能算新纪录。'
        : '两组都对了！再确认一下，相等的时候不能算新纪录。',
    );
  } else {
    result(
      `样例 ${q.failed + 1} 不符 · 你的输出 ${q.out[q.failed]}，期望 ${q.expected[q.failed]}。\n样例运行不计罚时。`,
      'err',
    );
    const reader = bestAt('think');
    if (solo() || ally(reader).think === 1)
      speak(reader, '样例没过。先把所有区间写在纸上，再从第一项开始推。');
    else
      speak(
        reader,
        q.failed === 0
          ? '第一组里试试第二个区间直接选 100。这样后面两个数还算新纪录吗？'
          : '再看第二组，最后两个数可以取成一样的。相等不算刷新。',
      );
  }
}
