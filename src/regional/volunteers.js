const dispatch = BalloonDesk.create(),
  crew = BalloonDesk.staff;
const staffFaces = crew.map((m) => Art.portrait(3, m));
function requeue() {
  let tasks = [...dispatch.jobs.filter((x) => x.phase !== 'back'), ...dispatch.waiting];
  dispatch.reset();
  for (let j of tasks) if (physical(j.team) >= 0) dispatch.add(j.team, j.p, j.t);
  refreshDispatch();
}
let lastDispatch = '',
  focusedAt = null;
const currentTable = (i) => physical(i);
function staffFrames() {
  return dispatch.jobs.map((j) => ({ ...j, spot: physical(j.team), staff: crew[j.worker] }));
}
function refreshDispatch() {
  const active = dispatch.jobs.filter((j) => j.phase !== 'back').length,
    back = dispatch.jobs.length - active;
  const text = active
    ? `配送中 ${active}${dispatch.waiting.length ? ' · 排队 ' + dispatch.waiting.length : ''}`
    : back
      ? '返回中'
      : `气球组 · ${crew.length} 人`;
  if (text !== lastDispatch) {
    lastDispatch = text;
    $('#runners span').textContent = text;
    $('#runners').classList.toggle('busy', active > 0);
  }
}
function resetDispatch() {
  dispatch.reset();
  lastDispatch = '';
  focusedAt = null;
  refreshDispatch();
}
function scheduleBalloon(i, p, c) {
  if (!REDUCED) dispatch.add(i, p, c.ac);
}
function deliveryUpdate(span) {
  if (focusedAt != null && motion - focusedAt >= 2.17) {
    camera(closeView);
    focusedAt = null;
    shotStart = null;
  }
  if (!writing && shotStart != null && focusedAt == null && motion - shotStart >= 0.78) camera(true);
  if (!dispatch.jobs.length && !dispatch.waiting.length) return;
  const events = dispatch.advance(span, currentTable, state.speed, layout.cols);
  for (const e of events) {
    const mine = e.team === ME,
      person = crew[e.worker],
      l = P[e.p].l,
      ball = ISCD && e.p === M ? '紫气球' : l + ' 题气球';
    if (e.type === 'start' && mine) {
      shotStart = motion;
      speak(
        bestAt('check'),
        solo()
          ? `过了！${person.name}正拿着我的${ball}往这边走。`
          : `过了！看过道，${person.name}拿着${ball}往咱们这桌来了！`,
      );
    }
    if (e.type !== 'tie') continue;
    marks.push({ team: e.team, p: e.p, time: motion, first: false, delivered: true });
    if (mine) {
      focusedAt = motion;
      noise(0.23, 0.16, 880);
      speak(
        3,
        `${tableName()}，${l} 题！气球系在右手边了，${solo() ? '恭喜你！' : '恭喜你们！'}`,
        `气球组 · ${person.name}`,
      );
      $('#face').src = staffFaces[e.worker];
      flash(pix(l) + ball + '送达 · ' + tableName(), 'good', 2.2);
    }
  }
  refreshDispatch();
  drawDirty = true;
}
function shiftLog() {
  const work = (j) => `${physical(j.team) + 1} 号桌 · ${P[j.p].l} 题`;
  const note = { walk: '送往', tie: '正在系球', back: '返回补给点' };
  pop(
    '气球组 · 现场调度',
    P[state.pick].l,
    `<div class="staffList">${crew
      .map((person, i) => {
        const j = dispatch.jobs.find((j) => j.worker === i);
        return `<div><img src="${staffFaces[i]}" alt=""><b>${person.name}</b><span>${j ? note[j.phase] + (j.phase === 'back' ? '' : ' · ' + work(j)) : '门口待命'}</span>${j && j.phase !== 'back' ? pix(P[j.p].l) : ''}</div>`;
      })
      .join('')}</div>
 <p class="note">${REDUCED ? '已开启减少动态效果，气球直接到桌。' : '每次通过后，随机派一名空闲志愿者从前门出发。同一条过道只进一人，系好气球再返回。'}判题与送达分开计时，不影响成绩。</p>
 ${dispatch.waiting.length ? `<h3>待送 ${dispatch.waiting.length} 单</h3><p>${dispatch.waiting.map(work).join('、')}</p>` : ''}
 <h3>本教室最近送达</h3>${dispatch.recent.length ? dispatch.recent.map((j) => `<div class="lastTie">${pix(P[j.p].l)}<b>${j.table + 1} 号桌 · ${P[j.p].l} 题</b><time>${fmt(j.t)} AC</time><span>${crew[j.worker].name}</span></div>`).join('') : '<p class="note">还没有新送达的气球。入场前通过的题目已挂好。</p>'}`,
    back,
  );
}
$('#runners').onclick = shiftLog;
