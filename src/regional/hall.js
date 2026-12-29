// The audience is sampled once from this site's field, not reshuffled on live rank changes.
let strength = [];
const hallNames = { 12: '小考场', 24: '中考场', 48: '大考场' };
const hallNotes = {
  featured: '保留默认的 11 支对手，扩场时分层补入其他队伍',
  high: '前 25% 的队伍',
  mid: '正中间的 25%',
  low: '后 25% 的队伍',
  uniform: '从弱到强，分层均匀抽取',
  normal: '中游密集，强弱两端少',
  bimodal: '强队和弱队多，中游少',
  random: '所有对手等概率入选',
};
let layout;
const selectGroup = (opts) => HallPlan.choose(strength, opts, Regional.seed, Tour.rand, ME);
const fitTable = (size) => (party().table < size ? party().table : size - 1);
function syncHall() {
  const opts = state.hall;
  party().table = fitTable(opts.size);
  layout = HallPlan.place(selectGroup(opts), party().table);
  const root = $('#hall');
  root.dataset.size = opts.size;
  root.style.setProperty('--hitW', 13000 / layout.W + '%');
  root.style.setProperty('--hitH', 7400 / layout.H + '%');
  $('#hallSize').textContent = opts.size + ' 桌';
  $('#hallMode').textContent = HallPlan.modes[opts.mode];
  $('#hallSetup').title =
    `${hallNames[opts.size]} · ${HallPlan.modes[opts.mode]} · ${layout.opponents.length} 支对手，点击更换规模与分布`;
}
function setHall(opts) {
  const old = state.hall,
    different = ['size', 'mode', 'fill', 'seed'].some((k) => old[k] !== opts[k]);
  state.hall = HallPlan.clean(opts);
  shut();
  if (!inMatch) {
    updateLineup();
    return;
  }
  if (different) {
    marks = [];
    shotStart = focusedAt = null;
    closeView = false;
    flash('');
    markupSeats();
    requeue();
    camera(false, true);
    render();
    entrance();
  }
  updateFeed();
  save();
  saveProfile();
  controls();
  toast(
    `${hallNames[opts.size]} · ${HallPlan.modes[opts.mode]} · 你在 ${tableName()}${layout.empty ? ' · ' + layout.empty + ' 张空桌' : ''}`,
  );
}
function hallSetup() {
  if (auto || pending) return;
  const opt = { ...state.hall };
  const sizeCards = [12, 24, 48]
    .map((n) => {
      const { cols, lines } = HallPlan.dimensions(n);
      return `<button data-hallsize="${n}"><span class="deskGlyph" aria-hidden="true" style="--gridCols:${cols}">${'<i></i>'.repeat(n)}</span><span>${hallNames[n]}<small>${n} 桌 · ${lines} 排 ${cols} 列</small></span></button>`;
    })
    .join('');
  const modes = Object.entries(HallPlan.modes)
    .map(
      ([key, title]) =>
        `<button data-distribution="${key}"><b>${title}</b><small>${key === 'featured' ? '固定原有席位' : hallNotes[key]}</small></button>`,
    )
    .join('');
  pop(
    '选择考场',
    'logo',
    `<div id="hallForm">
 <div id="sizeChoices">${sizeCards}</div>
 <div class="hallGrid"><section><h3>同场对手 <small>按本站的完赛表现分层</small></h3><div id="groupChoices">${modes}</div>
 <label class="hallOption" id="fillLine"><input type="checkbox" id="fillSeats">同档不足时，按实力就近补位</label>
 <label class="hallOption"><input type="checkbox" id="onlyRoom">赛场动态只看本教室</label></section>
 <section class="hallPreview"><h3>入座预览 <small id="previewNumbers"></small></h3>
 <canvas id="hallPreview" aria-label="考场预览，黄衫是你"></canvas>
 <div class="chartTitle"><b>对手分布</b><small>每格代表全场的 10%</small></div>
 <div id="hallBins" role="img"></div><div class="binAxis"><span>下游</span><span>中游</span><span>高手</span></div>
 <p id="seatNotice" role="status"></p></section></div></div>`,
    `<button class="btn" id="shuffleHall">${icon('reset')}<span>换一批</span></button><span id="keepHall">时间、草稿与全场成绩不变</span>` +
      btn('取消', 'close') +
      `<button class="btn yellow" id="hallApply">确认入场</button>`,
    true,
  );
  modal.classList.add('hallModal');
  if (!inMatch) {
    $('#keepHall').textContent = '确认后返回赛前准备';
    $('#hallApply').textContent = '保存考场';
  }
  const paint = () => {
    const hall = HallPlan.place(selectGroup(opt), fitTable(opt.size)),
      t = { ...party(), table: hall.table },
      n = hall.opponents.length;
    $$('#sizeChoices button').forEach((b) =>
      b.setAttribute('aria-pressed', String(+b.dataset.hallsize === opt.size)),
    );
    $$('#groupChoices button').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.distribution === opt.mode)),
    );
    $('#fillLine').hidden = !['high', 'mid', 'low'].includes(opt.mode);
    $('#fillSeats').checked = opt.fill;
    $('#onlyRoom').checked = opt.local;
    $('#previewNumbers').textContent = `${n} 支对手 + 你 · ${tableName(t)}`;
    Art.render($('#hallPreview'), snap, state.time, 0, [], -1, ME, true, false, false, {
      slots: lineSeats(t),
      seat: t.seat,
      layout: hall,
      pending: dispatch.pending,
    });
    const max = Math.max(1, ...hall.bins);
    $('#hallBins').innerHTML = hall.bins
      .map(
        (v, i) =>
          `<span title="全场前 ${90 - 10 * i}%–${100 - 10 * i}%：${v} 队"><b>${v || ''}</b><i style="height:${(v / max) * 70}%"></i></span>`,
      )
      .join('');
    $('#hallBins').setAttribute('aria-label', '从弱到强，各档队数：' + hall.bins.join('、'));
    const info = [];
    if (['normal', 'bimodal'].includes(opt.mode) && n > 0.6 * (N - 1) && n < N - 1)
      info.push('可选对手较少，分布以实际入座为准');
    if (n === N - 1 && !hall.empty && opt.mode !== 'featured')
      info.push('本站对手已全部入座，换批只调整位置');
    if (hall.extra) info.push(`同档只有 ${n - hall.extra} 队，另补入 ${hall.extra} 支相邻队伍`);
    if (hall.empty) info.push(`本${n < N - 1 ? '档' : '站'}有 ${n} 支对手，留空 ${hall.empty} 桌`);
    if (!info.length)
      info.push(opt.mode === 'featured' ? hallNotes.featured : '按完赛分位抽取，不随实时排名换座');
    if (party().table !== hall.table) info.push('你将移至 ' + tableName(t));
    $('#seatNotice').textContent = info.join('。') + '。';
    $('#seatNotice').classList.toggle('caution', !!(hall.empty || hall.extra));
    const fixed = opt.mode === 'featured';
    $('#shuffleHall').disabled = fixed;
    $('#shuffleHall span').textContent = fixed
      ? '固定席位'
      : hall.opponents.length === N - 1 || (['high', 'mid', 'low'].includes(opt.mode) && hall.shortage > 0)
        ? '重排座位'
        : '换一批';
  };
  $('#hallForm').onclick = (e) => {
    const d = e.target.closest('button')?.dataset;
    if (!d) return;
    if (d.hallsize) opt.size = +d.hallsize;
    if (d.distribution) opt.mode = d.distribution;
    paint();
  };
  $('#fillSeats').onchange = (e) => {
    opt.fill = e.target.checked;
    paint();
  };
  $('#onlyRoom').onchange = (e) => (opt.local = e.target.checked);
  $('#shuffleHall').onclick = () => {
    opt.seed = (opt.seed + 1) >>> 0;
    paint();
  };
  $('#hallApply').onclick = () => setHall(opt);
  paint();
}
$('#hallSetup').onclick = hallSetup;
$('#feedScope').onclick = () => {
  state.hall.local = !state.hall.local;
  updateFeed();
  save();
  if (!auto) saveProfile();
};
