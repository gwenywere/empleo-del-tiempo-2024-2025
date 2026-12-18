// Life course, weekdays vs weekend, common vs intense, heatmap.

BG.NAMES = { '0': 'Personal care', '01': 'Sleep', '02': 'Eating and drinking', '03': 'Other personal care', '1': 'Paid work', '11': 'Main and second job', '12': 'Work-related activities', '2': 'Study', '21': 'School or university', '22': 'Study in free time', '3': 'Household and family', '31': 'Cooking', '32': 'Household upkeep', '33': 'Laundry and clothing care', '34': 'Gardening and pet care', '35': 'Construction and repairs', '36': 'Shopping and services', '37': 'Household management', '38': 'Childcare', '39': 'Help to adult household members', '4': 'Volunteering and meetings', '41': 'Volunteering for an organisation', '42': 'Informal help to other households', '43': 'Civic and religious activities', '5': 'Social life and entertainment', '51': 'Social life', '52': 'Entertainment and culture', '53': 'Resting', '6': 'Sports and outdoor activities', '61': 'Physical exercise', '62': 'Productive exercise', '63': 'Sports-related activities', '7': 'Hobbies and computing', '71': 'Arts and hobbies', '72': 'Computing', '73': 'Games', '8': 'Mass media', '81': 'Reading', '82': 'Watching TV, DVDs or videos', '83': 'Radio and recordings', '9': 'Travel and unspecified time', '90': 'Other travel', '91': 'Commuting to and from work', '92': 'Travel for study', '93': 'Travel for household and family', '94': 'Travel for volunteering and meetings', '95': 'Travel for social life', '96': 'Travel for other leisure', '98': 'Travel to change location' };
for (const k in BG.NAMES) BG.NAMES[k] = BG.L(BG.NAMES[k]);
BG.AGES = ['10-15', '16-24', '25-44', '45-64', '65 and over'];
BG.AGE_MAP = { 'Menos de 25 años: De 10 a 15 años': '10-15', 'Menos de 25 años: De 16 a 24 años': '16-24', 'De 25 a 44 años': '25-44', 'De 45 a 64 años': '45-64', 'De 65 ó más años': '65 and over', 'Total': 'All ages' };
BG.dark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;
BG.dur = (v) => v == null ? '—' : v >= 60 ? Math.floor(v / 60) + 'h' + String(Math.round(v % 60)).padStart(2, '0') : Math.round(v) + ' min';
BG.sdur = (v) => v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '±') + BG.dur(Math.abs(v));
BG.durTicks = (lo, hi, n) => {
  const span = hi - lo, step = [5, 10, 15, 20, 30, 60, 90, 120, 180, 240, 360].find((s) => span / s <= n) || 360;
  return d3.range(Math.ceil(lo / step) * step, Math.ceil(hi / step) * step + 0.001, step);
};
BG.tickDur = (v) => { if (v === 0) return '0'; const a = Math.abs(v), sg = v < 0 ? '−' : ''; return sg + (a % 60 === 0 ? a / 60 + ' h' : a > 60 ? Math.floor(a / 60) + 'h' + String(a % 60).padStart(2, '0') : a + ' min'); };
// Colour of a sub-activity: the colour of its main group in "A day in Spain" (sleep and other personal care split).
BG.groupKey = (code) => code[0] === '0' ? (code === '01' ? '01' : '0r') : code[0];
BG.GROUP_NAME = { '2': 'Study', '1': 'Paid work', '3': 'Household and family', '9': 'Travel', '4': 'Volunteering and meetings', '5': 'Social life and entertainment', '6': 'Sports and outdoor', '7': 'Hobbies and computing', '8': 'Mass media', '0r': 'Meals and personal care', '01': 'Sleep' };
for (const k in BG.GROUP_NAME) BG.GROUP_NAME[k] = BG.L(BG.GROUP_NAME[k]);

{
  const num = (v) => { const s = String(v ?? '').trim(); const n = Number(s.replace(',', '.')); return s === '' || !Number.isFinite(n) ? null : n; };
  const A = 'Actividad principal (1 y 2 dígitos)', K = 'Personas y tiempos (horas y minutos)';
  const pivot = (rows, keyOf) => {
    const out = new Map();
    for (const r of rows) {
      const key = keyOf(r); if (!key) continue;
      const code = r[A].split(' ')[0], o = out.get(key + '|' + code) || out.set(key + '|' + code, { code, activity: BG.NAMES[code] ?? r[A], ...key.split('|').reduce((a, v, i) => (a['k' + i] = v, a), {}) }).get(key + '|' + code);
      o[r[K]] = num(r.Total);
    }
    const mins = (o, k) => o[k + ' (horas)'] == null ? null : o[k + ' (horas)'] * 60 + (o[k + ' (minutos)'] ?? 0);
    return [...out.values()].map((o) => ({ k0: o.k0, k1: o.k1, code: o.code, activity: o.activity, min: mins(o, 'Tiempo diario'), pct: o['Personas (%)'] ?? null, dmd: mins(o, 'DMD') }));
  };

  dash.calc('sub_age', {
    title: 'Every activity by sex and age: minutes a day, % who do it, minutes among those who do it',
    inputs: ['sexo_edad'],
    fn: (sexo_edad) => {
      const S = { 'Ambos sexos': 'All', 'Mujer': 'Women', 'Hombre': 'Men' };
      return pivot(sexo_edad, (r) => S[r.Sexo] && BG.AGE_MAP[r.Edad] ? S[r.Sexo] + '|' + BG.AGE_MAP[r.Edad] : null)
        .map(({ k0, k1, ...r }) => ({ sex: k0, age: k1, ...r }));
    }
  });

  dash.calc('daytype', {
    title: 'Every activity by day type and age',
    inputs: ['dia_edad'],
    fn: (dia_edad) => {
      const D = { 'Lunes a jueves': 'Mon-Thu', 'Viernes a domingo: Viernes': 'Friday', 'Viernes a domingo: Sábado': 'Saturday', 'Viernes a domingo: Domingo': 'Sunday', 'Todos los días': 'All days' };
      return pivot(dia_edad, (r) => D[r['Tipo de día']] && BG.AGE_MAP[r.Edad] ? D[r['Tipo de día']] + '|' + BG.AGE_MAP[r.Edad] : null)
        .map(({ k0, k1, ...r }) => ({ day: k0, age: k1, ...r }));
    }
  });
}

BG.S2 = { life: 'All', wkMode: 'groups', wkAge: 'All ages', wkVal: 'change', scSex: 'All', scAge: 'All ages', scFocus: null, hmMetric: 'min', hmScale: 'row', hmSex: 'All' };
BG.seg = (cls, key, draws) => document.querySelectorAll('.' + cls).forEach((b) => b.addEventListener('click', () => {
  BG.S2[key] = b.dataset.v;
  document.querySelectorAll('.' + cls).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  draws.forEach((d) => dash.draw(d));
}));
BG.sel2 = (cls, key, draws) => document.querySelectorAll('.' + cls).forEach((s) => s.addEventListener('change', () => { BG.S2[key] = s.value; draws.forEach((d) => dash.draw(d)); }));
BG.seg('bg-life', 'life', ['life-multiples']);
BG.seg('bg-wkmode', 'wkMode', ['week-dots']);
BG.seg('bg-wkval', 'wkVal', ['week-dots']);
BG.sel2('bg-wkage', 'wkAge', ['week-dots']);
BG.seg('bg-scsex', 'scSex', ['scatter']);
BG.sel2('bg-scage', 'scAge', ['scatter']);
BG.sel2('bg-hmmetric', 'hmMetric', ['heatmap', 'heat-legend']);
BG.seg('bg-hmscale', 'hmScale', ['heatmap', 'heat-legend']);
BG.seg('bg-hmsex', 'hmSex', ['heatmap']);
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => dash.drawAll());

// ---------- 1. Life course: small multiples ----------
dash.draw('life-multiples', (el) => {
  const rows = BG.ready(el, 'sub_age'); if (!rows) return;
  el.replaceChildren();
  const acts = [['01', 'Sleep'], ['82', 'Watching TV'], ['38', 'Childcare'], ['73', 'Games'], ['51', 'Social life'], ['61', 'Physical exercise']].map(([c, t]) => [c, BG.L(t)]);
  const mode = BG.S2.life;
  const series = mode === 'All' ? [['All', 'var(--lc-line)', BG.L('Everyone')]] : [['Women', BG.C.women, BG.L('Women')], ['Men', BG.C.men, BG.L('Men')]];
  const get = (sex, code, age) => (rows.find((r) => r.sex === sex && r.code === code && r.age === age) || {}).min ?? null;
  for (const [code, title] of acts) {
    const box = document.createElement('div'); box.className = 'bg-mini'; el.append(box);
    const h = document.createElement('h3'); h.className = 'bg-mini-t'; h.textContent = title; box.append(h);
    const all = BG.AGES.map((a) => get('All', code, a));
    const peak = BG.AGES[all.indexOf(Math.max(...all.map((v) => v ?? -1)))];
    const sub = document.createElement('p'); sub.className = 'bg-mini-s'; sub.textContent = BG.T.peaksAt(peak, BG.dur(Math.max(...all))); box.append(sub);
    const W = Math.max(220, box.clientWidth), H = 150, top = 14, bottom = 22, left = 44, right = 14;
    const svg = d3.select(box).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', title + BG.tr(': minutes a day by age', ': minutos al día por edad'));
    const x = d3.scalePoint().domain(BG.AGES).range([left, W - right]).padding(0.25);
    const vals = series.flatMap(([s]) => BG.AGES.map((a) => get(s, code, a))).filter((v) => v != null);
    const ticks = BG.durTicks(0, (d3.max(vals) || 1), 3);
    if (ticks[ticks.length - 1] < d3.max(vals)) ticks.push(ticks[ticks.length - 1] + (ticks[1] - ticks[0]));
    const y = d3.scaleLinear().domain([0, ticks[ticks.length - 1]]).range([H - bottom, top]);
    svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', left).attr('x2', W - right).attr('y1', (d) => y(d)).attr('y2', (d) => y(d)).style('stroke', (d) => d === 0 ? 'var(--cds-chart-axis)' : 'var(--cds-chart-grid)');
    svg.append('g').selectAll('text').data(ticks).join('text').attr('x', left - 6).attr('y', (d) => y(d)).attr('dy', '0.35em').attr('text-anchor', 'end').text((d) => BG.tickDur(d));
    svg.append('g').selectAll('text').data(BG.AGES).join('text').attr('x', (d) => x(d)).attr('y', H - 6).attr('text-anchor', 'middle').text((d) => d === '65 and over' ? '65+' : d);
    const cross = svg.append('line').attr('y1', top).attr('y2', H - bottom).style('stroke', 'var(--cds-chart-axis)').style('opacity', 0);
    for (const [s, col] of series) {
      const pts = BG.AGES.map((a) => [a, get(s, code, a)]).filter(([, v]) => v != null);
      svg.append('path').datum(pts).attr('d', d3.line().x((d) => x(d[0])).y((d) => y(d[1]))).style('fill', 'none').style('stroke', col).attr('stroke-width', 2);
      svg.append('g').selectAll('circle').data(pts).join('circle').attr('cx', (d) => x(d[0])).attr('cy', (d) => y(d[1])).attr('r', 4).style('fill', col).style('stroke', 'var(--color-panel)').attr('stroke-width', 2);
    }
    if (mode === 'All') {
      const lab = BG.AGES.map((a) => [a, get('All', code, a)]).filter(([a]) => a === peak || a === '10-15' || a === '65 and over');
      svg.append('g').selectAll('text').data(lab).join('text').attr('class', 'bg-strong').attr('x', (d) => x(d[0])).attr('y', (d) => y(d[1]) - 9)
        .attr('text-anchor', (d) => d[0] === '10-15' ? 'start' : d[0] === '65 and over' ? 'end' : 'middle').style('font-weight', 600).text((d) => BG.dur(d[1]));
    }
    const tip = BG.tip(box);
    svg.append('g').selectAll('rect').data(BG.AGES).join('rect').attr('x', (d) => x(d) - x.step() / 2).attr('width', x.step()).attr('y', 0).attr('height', H).style('fill', 'transparent')
      .on('mousemove', (event, a) => { cross.attr('x1', x(a)).attr('x2', x(a)).style('opacity', 1); tip.show(event, title + ' · ' + BG.ageLabel(a).toLowerCase(), series.map(([s, , n]) => n + ': ' + BG.dur(get(s, code, a)) + BG.T.aDay)); })
      .on('mouseleave', () => { cross.style('opacity', 0); tip.hide(); });
  }
});

// ---------- 2. Weekdays vs weekend: connected dots ----------
BG.WK = [['Mon-Thu', BG.L('Monday to Thursday'), 'var(--wk-mon)'], ['Saturday', BG.L('Saturday'), 'var(--wk-sat)'], ['Sunday', BG.L('Sunday'), 'var(--wk-sun)']];
dash.draw('week-dots', (el) => {
  const rows = BG.ready(el, 'daytype'); if (!rows) return;
  const detail = BG.S2.wkMode === 'detail', age = BG.S2.wkAge;
  const byCode = new Map();
  for (const r of rows) if (r.age === age && (detail ? r.code.length === 2 : r.code.length === 1)) (byCode.get(r.code) || byCode.set(r.code, { code: r.code, activity: r.activity }).get(r.code))[r.day] = r.min;
  let data = [...byCode.values()].filter((d) => BG.WK.some(([k]) => d[k] != null));
  data.forEach((d) => { d.change = (d.Sunday ?? 0) - (d['Mon-Thu'] ?? 0); d.span = Math.max(...BG.WK.map(([k]) => d[k] ?? 0)) - Math.min(...BG.WK.map(([k]) => d[k] ?? 0)); });
  if (detail) data = data.filter((d) => d.span >= 5);
  data.sort((a, b) => b.change - a.change);
  const chg = BG.S2.wkVal === 'change';
  const pos = (d, k) => d[k] == null ? null : chg ? d[k] - (d['Mon-Thu'] ?? 0) : d[k];
  el.replaceChildren();
  const W = Math.max(300, el.clientWidth), rowH = 28, top = 44, right = 110;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img').attr('aria-label', BG.L('Minutes a day by activity on weekdays, Saturday and Sunday'));
  const left = Math.min(BG.labelWidth(svg, data.map((d) => d.activity)) + 14, W * 0.42);
  const H = top + data.length * rowH + 4; svg.attr('height', H);
  const lo = chg ? Math.min(0, d3.min(data, (d) => Math.min(...BG.WK.map(([k]) => pos(d, k) ?? 0)))) : 0;
  const hi = d3.max(data, (d) => Math.max(...BG.WK.map(([k]) => pos(d, k) ?? 0))) || 1;
  const ticks = BG.durTicks(lo, hi, Math.max(2, Math.floor((W - left - right) / 70)));
  const x = d3.scaleLinear().domain([Math.min(lo, ticks[0]), Math.max(hi, ticks[ticks.length - 1])]).range([left + 8, W - right]);
  svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', (d) => x(d)).attr('x2', (d) => x(d)).attr('y1', top - 6).attr('y2', H).style('stroke', (d) => chg && d === 0 ? 'var(--cds-chart-axis)' : 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(ticks).join('text').attr('x', (d) => x(d)).attr('y', top - 12).attr('text-anchor', 'middle').text((d) => chg && d > 0 ? '+' + BG.tickDur(d) : BG.tickDur(d));
  svg.append('text').attr('x', W).attr('y', top - 30).attr('text-anchor', 'end').text(BG.L('Sun vs Mon–Thu'));
  const tip = BG.tip(el);
  const g = svg.append('g').selectAll('g').data(data).join('g').attr('transform', (d, i) => `translate(0,${top + i * rowH + rowH / 2})`);
  g.append('rect').attr('x', 0).attr('y', -rowH / 2).attr('width', W).attr('height', rowH).style('fill', 'transparent');
  g.append('text').attr('x', left - 12).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'bg-strong').text((d) => d.activity);
  g.append('line').attr('x1', (d) => x(Math.min(...BG.WK.map(([k]) => pos(d, k) ?? 0)))).attr('x2', (d) => x(Math.max(...BG.WK.map(([k]) => pos(d, k) ?? 0))))
    .style('stroke', 'var(--cds-chart-muted)').attr('stroke-width', 3);
  for (const [k, , col] of BG.WK) {
    g.filter((d) => d[k] != null).append('circle').attr('cx', (d) => x(pos(d, k))).attr('r', 6).style('fill', col).style('stroke', 'var(--color-panel)').attr('stroke-width', 2);
  }
  g.append('text').attr('x', W).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'bg-strong').style('font-weight', 600).text((d) => BG.sdur(d.change));
  g.on('mousemove', (event, d) => tip.show(event, d.activity + (age === 'All ages' ? '' : ' · ' + BG.ageLabel(age).toLowerCase()), [
    ...BG.WK.map(([k, n]) => n + ': ' + BG.dur(d[k])),
    BG.L('Friday') + ': ' + BG.dur((rows.find((r) => r.age === age && r.code === d.code && r.day === 'Friday') || {}).min),
    BG.tr('Sunday compared with Monday to Thursday: ', 'Domingo respecto a lunes a jueves: ') + BG.sdur(d.change)
  ])).on('mouseleave', () => tip.hide());
});

// ---------- 3. % who do it vs minutes among those who do it ----------
BG.scColor = (code) => BG.DAY.fill[BG.groupKey(code)];
dash.draw('scatter-legend', (el) => {
  el.replaceChildren();
  for (const k of BG.DAY.order) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'bg-leg-btn';
    b.setAttribute('aria-pressed', String(BG.S2.scFocus === k));
    if (BG.S2.scFocus && BG.S2.scFocus !== k) b.classList.add('bg-dim');
    const sw = document.createElement('span'); sw.className = 'bg-dot'; sw.style.background = BG.DAY.fill[k];
    b.append(sw, document.createTextNode(BG.GROUP_NAME[k]));
    b.addEventListener('click', () => { BG.S2.scFocus = BG.S2.scFocus === k ? null : k; dash.draw('scatter-legend'); dash.draw('scatter'); });
    el.append(b);
  }
});
dash.draw('scatter', (el) => {
  const rows = BG.ready(el, 'sub_age'); if (!rows) return;
  const { scSex: sex, scAge: age, scFocus: focus } = BG.S2;
  const data = rows.filter((r) => r.sex === sex && r.age === age && r.code.length === 2 && r.pct > 0 && r.dmd != null)
    .map((r) => ({ ...r, avg: r.min ?? r.pct * r.dmd / 100 })).sort((a, b) => b.avg - a.avg);
  el.replaceChildren();
  const W = Math.max(300, el.clientWidth), H = W < 600 ? 420 : 520, rmax = W < 600 ? 22 : 32, m = { t: 30, r: rmax + 6, b: 44, l: 54 };
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', BG.L('Bubble chart: share of people who do each activity against minutes among those who do it; bubble area is the average minutes a day'));
  const x = d3.scaleLog().domain([Math.max(0.1, d3.min(data, (d) => d.pct) * 0.8), 100]).range([m.l, W - m.r]);
  const y = d3.scaleLinear().domain([0, d3.max(data, (d) => d.dmd) * 1.05]).nice().range([H - m.b, m.t]);
  const r = d3.scaleSqrt().domain([0, d3.max(data, (d) => d.avg)]).range([0, rmax]);
  const xt = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].filter((t) => t >= x.domain()[0]);
  const yt = d3.range(0, y.domain()[1] + 1, y.domain()[1] > 360 ? 120 : 60);
  svg.append('g').selectAll('line').data(xt).join('line').attr('x1', (d) => x(d)).attr('x2', (d) => x(d)).attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-grid)');
  svg.append('g').selectAll('line').data(yt).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', (d) => y(d)).attr('y2', (d) => y(d)).style('stroke', (d) => d === 0 ? 'var(--cds-chart-axis)' : 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(xt).join('text').attr('x', (d) => x(d)).attr('y', H - m.b + 16).attr('text-anchor', 'middle').text((d) => BG.n(d) + '%');
  svg.append('g').selectAll('text').data(yt).join('text').attr('x', m.l - 8).attr('y', (d) => y(d)).attr('dy', '0.35em').attr('text-anchor', 'end').text((d) => BG.tickDur(d));
  svg.append('text').attr('x', W - m.r).attr('y', H - 6).attr('text-anchor', 'end').text(BG.L('% of people who do it on an average day (log scale) →'));
  svg.append('text').attr('x', 0).attr('y', 10).text(BG.L('↑ Time among those who do it'));
  const mx = d3.median(data, (d) => d.pct), my = d3.median(data, (d) => d.dmd);
  svg.append('line').attr('x1', x(mx)).attr('x2', x(mx)).attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-axis)').style('stroke-dasharray', '4 4');
  svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(my)).attr('y2', y(my)).style('stroke', 'var(--cds-chart-axis)').style('stroke-dasharray', '4 4');
  const corner = (tx, ty, anchor, text) => svg.append('text').attr('x', tx).attr('y', ty).attr('text-anchor', anchor).attr('class', 'bg-corner').text(BG.L(text));
  corner(m.l + 8, m.t + 14, 'start', 'RARE AND INTENSE');
  corner(W - m.r - 4, H - m.b - 10, 'end', 'COMMON AND SHORT');
  corner(W - m.r - 4, m.t + 14, 'end', 'COMMON AND LONG');
  corner(m.l + 8, H - m.b - 10, 'start', 'RARE AND SHORT');
  const tip = BG.tip(el);
  const dim = (d) => focus && BG.groupKey(d.code) !== focus;
  svg.append('g').selectAll('circle').data(data).join('circle').attr('cx', (d) => x(d.pct)).attr('cy', (d) => y(d.dmd)).attr('r', (d) => Math.max(3, r(d.avg)))
    .style('fill', (d) => BG.scColor(d.code)).style('fill-opacity', (d) => dim(d) ? 0.15 : 0.9).style('stroke', 'var(--color-panel)').attr('stroke-width', 1.5)
    .on('mousemove', (event, d) => tip.show(event, d.activity, [
      BG.n(d.pct) + BG.tr('% of people do it on an average day', '% de las personas lo hace en un día medio'),
      BG.hm(d.dmd) + BG.tr(' among those who do it', ' entre quienes lo hacen'),
      BG.hm(d.avg) + BG.tr(' a day averaged over everyone', ' al día de media entre todos')
    ])).on('mouseleave', () => tip.hide());
  // Labels: biggest bubbles first, skip any label that would overlap one already placed.
  const placed = [], lg = svg.append('g').style('pointer-events', 'none');
  const discs = data.map((d) => { const rr = Math.max(3, r(d.avg)); return { d, x: x(d.pct) - rr, y: y(d.dmd) - rr, width: 2 * rr, height: 2 * rr }; });
  const hit = (b, o) => b.x < o.x + o.width && b.x + b.width > o.x && b.y < o.y + o.height && b.y + b.height > o.y;
  const medianLines = [{ x: x(mx) - 1, y: m.t, width: 2, height: H - m.b - m.t }];
  for (const d of data) {
    if (dim(d)) continue;
    const rr = Math.max(3, r(d.avg)), cx = x(d.pct), cy = y(d.dmd);
    if (placed.length >= (W < 600 ? 8 : 16)) break;
    for (const side of ['right', 'left']) {
      const t = lg.append('text').attr('x', side === 'right' ? cx + rr + 4 : cx - rr - 4).attr('y', cy).attr('dy', '0.35em').attr('text-anchor', side === 'right' ? 'start' : 'end').attr('class', 'bg-strong').text(d.activity);
      const b = t.node().getBBox();
      const bad = b.x < m.l || b.x + b.width > W || placed.some((p) => hit(b, p)) || discs.some((o) => o.d !== d && hit(b, o)) || medianLines.some((o) => hit(b, o));
      if (bad) t.remove(); else { placed.push(b); break; }
    }
  }
});

// ---------- 4. Heatmap: every sub-activity by age ----------
BG.ramp = () => d3.interpolateRgbBasis(BG.dark()
  ? ['#132326', '#104047', '#1F6671', '#2E8C9B', '#3CB1C3', '#4CDBF0', '#CCF5FC']
  : ['#F2FBFC', '#CCF5FC', '#4CDBF0', '#3CB1C3', '#2E8C9B', '#1F6671', '#104047']);
BG.inkFor = (c) => { const k = d3.rgb(c); const l = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * l(k.r) + 0.7152 * l(k.g) + 0.0722 * l(k.b) > 0.3 ? '#191B1C' : '#FFFFFF'; };
BG.HM = { min: [BG.L('Minutes a day'), (v) => BG.dur(v)], pct: [BG.L('% who do it'), (v) => BG.n(v) + '%'], dmd: [BG.L('Minutes among those who do it'), (v) => BG.dur(v)] };
dash.draw('heat-legend', (el) => {
  el.replaceChildren();
  const ramp = BG.ramp(), bar = document.createElement('span'); bar.className = 'bg-ramp';
  bar.style.background = 'linear-gradient(90deg,' + d3.range(0, 1.01, 0.1).map((t) => ramp(t)).join(',') + ')';
  const a = document.createElement('span'), b = document.createElement('span');
  a.textContent = BG.L('Less'); b.textContent = BG.L(BG.S2.hmScale === 'row' ? 'More (each row on its own scale)' : 'More (one scale for all rows)');
  el.append(a, bar, b);
});
dash.draw('heatmap', (el) => {
  const rows = BG.ready(el, 'sub_age'); if (!rows) return;
  const { hmMetric: metric, hmScale: scale, hmSex: sex } = BG.S2;
  const [, fmt] = BG.HM[metric], ramp = BG.ramp();
  const cell = (code, age) => rows.find((r) => r.sex === sex && r.age === age && r.code === code);
  const groups = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const lines = [];
  for (const gc of groups) {
    lines.push({ header: true, code: gc, activity: BG.NAMES[gc] });
    for (const r of rows) if (r.sex === 'All' && r.age === 'All ages' && r.code.length === 2 && r.code[0] === gc) lines.push({ code: r.code, activity: r.activity });
  }
  const gmax = d3.max(rows.filter((r) => r.sex === sex && r.code.length === 2 && BG.AGES.includes(r.age)), (r) => r[metric]) || 1;
  el.replaceChildren();
  const W = Math.max(300, el.clientWidth), cellH = 22, headH = 26, top = 24;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img').attr('aria-label', BG.tr('Heatmap of ', 'Mapa de calor de ') + BG.HM[metric][0].toLowerCase() + BG.tr(' for every activity by age', ' por actividad y edad'));
  const left = Math.min(BG.labelWidth(svg, lines.map((l) => l.activity)) + 16, W * 0.45);
  const cw = (W - left) / BG.AGES.length;
  let yy = top; lines.forEach((l) => { l.y = yy; yy += l.header ? headH : cellH; });
  svg.attr('height', yy + 4);
  svg.append('g').selectAll('text').data(BG.AGES).join('text').attr('x', (d, i) => left + i * cw + cw / 2).attr('y', top - 10).attr('text-anchor', 'middle').attr('class', 'bg-strong').style('font-weight', 600).text((d) => BG.L(d));
  const tip = BG.tip(el);
  for (const l of lines) {
    if (l.header) {
      svg.append('text').attr('x', 0).attr('y', l.y + headH - 8).attr('class', 'bg-strong').style('font-weight', 700).style('font-family', 'var(--f-display)').style('font-size', '12.5px').text(l.activity);
      continue;
    }
    svg.append('text').attr('x', left - 10).attr('y', l.y + cellH / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'bg-strong').text(l.activity);
    const vals = BG.AGES.map((a) => (cell(l.code, a) || {})[metric] ?? null);
    const rmax = d3.max(vals) || 1;
    BG.AGES.forEach((a, i) => {
      const v = vals[i], c = cell(l.code, a) || {};
      const t = v == null ? null : scale === 'row' ? v / rmax : Math.sqrt(v / gmax);
      const fill = t == null ? 'var(--cds-chart-grid)' : ramp(t);
      const gx = left + i * cw;
      const faint = scale === 'row' && metric !== 'pct' && rmax < 5;
      svg.append('rect').attr('x', gx + 1).attr('y', l.y + 1).attr('width', cw - 2).attr('height', cellH - 2).attr('rx', 2).style('fill', fill).style('opacity', faint ? 0.35 : 1);
      if (cw >= 44) svg.append('text').attr('x', gx + cw / 2).attr('y', l.y + cellH / 2).attr('dy', '0.35em').attr('text-anchor', 'middle')
        .style('fill', t == null || faint ? 'var(--color-fg-muted)' : BG.inkFor(fill)).style('font-size', '11px').text(v == null ? '—' : fmt(v));
      svg.append('rect').attr('x', gx).attr('y', l.y).attr('width', cw).attr('height', cellH).style('fill', 'transparent')
        .on('mousemove', (event) => tip.show(event, l.activity + ' · ' + BG.ageLabel(a).toLowerCase(), [
          BG.tr('Minutes a day (everyone): ', 'Minutos al día (todos): ') + BG.dur(c.min),
          BG.L('% who do it') + ': ' + (c.pct == null ? '—' : BG.n(c.pct) + '%'),
          BG.L('Minutes among those who do it') + ': ' + BG.dur(c.dmd)
        ])).on('mouseleave', () => tip.hide());
    });
  }
});

// ---------- 5. Social media (microdata) ----------
dash.calc('social_age', { title: 'Social media, TV and digital devices by sex and age (minutes a day, everyone)', inputs: ['redes'], fn: (r) => r.filter((x) => x.table === 'by_age') });
dash.calc('social_slot', { title: '% of people on social media in each ten-minute slot', inputs: ['redes'], fn: (r) => r.filter((x) => x.table === 'by_slot') });
dash.calc('social_alongside', { title: 'Main activity while using social media as a secondary activity (% of that time)', inputs: ['redes'], fn: (r) => r.filter((x) => x.table === 'alongside') });
Object.assign(BG.S2, { smSex: 'All', smSlotAge: '16-24', smSlotSex: 'All', smAlongAge: '16-24' });
BG.seg('bg-smsex', 'smSex', ['social-bars']);
BG.sel2('bg-smslotage', 'smSlotAge', ['social-slot']);
BG.seg('bg-smslotsex', 'smSlotSex', ['social-slot']);
BG.sel2('bg-smalongage', 'smAlongAge', ['social-alongside']);

dash.draw('social-bars', (el) => {
  const rows = BG.ready(el, 'social_age'); if (!rows) return;
  const data = BG.AGES.concat('All ages').map((a) => rows.find((r) => r.sex === BG.S2.smSex && r.age === a)).filter(Boolean);
  el.replaceChildren();
  const W = Math.max(300, el.clientWidth), rowH = 34, barH = 20, top = 24, sep = 14;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img').attr('aria-label', BG.L('Minutes a day on social media by age, as main and as secondary activity'));
  const lab = (a) => BG.L(a === 'All ages' ? 'All, 10 and over' : a);
  const left = BG.labelWidth(svg, data.map((d) => lab(d.age))) + 14, right = 110;
  const yOf = (i) => top + i * rowH + (i === data.length - 1 ? sep : 0);
  const H = yOf(data.length - 1) + rowH; svg.attr('height', H);
  const ticks = BG.durTicks(0, d3.max(data, (d) => d.social_any) || 1, Math.max(2, Math.floor((W - left - right) / 70)));
  const x = d3.scaleLinear().domain([0, ticks[ticks.length - 1]]).range([left, W - right]);
  svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', (d) => x(d)).attr('x2', (d) => x(d)).attr('y1', top - 6).attr('y2', H).style('stroke', (d) => d === 0 ? 'var(--cds-chart-axis)' : 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(ticks).join('text').attr('x', (d) => x(d)).attr('y', top - 10).attr('text-anchor', 'middle').text((d) => BG.tickDur(d));
  svg.append('text').attr('x', W).attr('y', top - 10).attr('text-anchor', 'end').text(BG.L('% who use it'));
  const tip = BG.tip(el);
  data.forEach((d, i) => {
    const y = yOf(i) + (rowH - barH) / 2, g = svg.append('g');
    g.append('text').attr('x', left - 10).attr('y', y + barH / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'bg-strong').style('font-weight', d.age === 'All ages' ? 600 : null).text(lab(d.age));
    g.append('rect').attr('x', x(0)).attr('y', y).attr('height', barH).attr('width', Math.max(0, x(d.social_main) - x(0) - 1)).attr('rx', 2).style('fill', 'var(--sm-main)');
    g.append('rect').attr('x', x(d.social_main) + 1).attr('y', y).attr('height', barH).attr('width', Math.max(0, x(d.social_any) - x(d.social_main) - 1)).attr('rx', 2).style('fill', 'var(--sm-sec)');
    g.append('text').attr('x', x(d.social_any) + 6).attr('y', y + barH / 2).attr('dy', '0.35em').attr('class', 'bg-strong').style('font-weight', 600).text(BG.dur(d.social_any));
    g.append('text').attr('x', W).attr('y', y + barH / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'bg-strong').text(Math.round(d.pct_users) + '%');
    g.append('rect').attr('x', 0).attr('y', yOf(i)).attr('width', W).attr('height', rowH).style('fill', 'transparent')
      .on('mousemove', (event) => tip.show(event, BG.ageLabel(d.age) + (BG.S2.smSex === 'All' ? '' : ' · ' + BG.L(BG.S2.smSex)), [
        BG.tr('Social media as main activity: ', 'Redes como actividad principal: ') + BG.dur(d.social_main),
        BG.tr('While doing something else: ', 'Mientras se hace otra cosa: ') + BG.dur(d.social_secondary),
        BG.tr('Total, averaged over everyone: ', 'Total, media de todos: ') + BG.dur(d.social_any) + BG.T.aDay,
        Math.round(d.pct_users) + BG.tr('% use it on an average day, for ', '% las usa en un día medio, ') + BG.dur(d.users_min) + BG.tr(' each', ' cada uno'),
        BG.tr('Sample: ', 'Muestra: ') + BG.n(d.n, 0) + BG.tr(' diaries', ' diarios')
      ])).on('mouseleave', () => tip.hide());
  });
});

BG.SCREENS = [['social_any', 'Social media', 'var(--sm-line)'], ['tv', 'Television', 'var(--sm-tv)'], ['streaming', 'Streaming platforms', 'var(--sm-stream)'], ['online_video', 'Online video', 'var(--sm-video)']].map(([f, n, c]) => [f, BG.L(n), c]);
dash.draw('social-screens', (el) => {
  const rows = BG.ready(el, 'social_age'); if (!rows) return;
  const get = (a, f) => (rows.find((r) => r.sex === 'All' && r.age === a) || {})[f] ?? null;
  el.replaceChildren();
  const W = Math.max(300, el.clientWidth), H = 300, m = { t: 14, r: 140, b: 26, l: 50 };
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', BG.L('Minutes a day on social media, television, streaming and online video by age'));
  const x = d3.scalePoint().domain(BG.AGES).range([m.l, W - m.r]).padding(0.2);
  const ticks = BG.durTicks(0, d3.max(BG.AGES.flatMap((a) => BG.SCREENS.map(([f]) => get(a, f)))) || 1, 4);
  const y = d3.scaleLinear().domain([0, ticks[ticks.length - 1]]).range([H - m.b, m.t]);
  svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', (d) => y(d)).attr('y2', (d) => y(d)).style('stroke', (d) => d === 0 ? 'var(--cds-chart-axis)' : 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(ticks).join('text').attr('x', m.l - 8).attr('y', (d) => y(d)).attr('dy', '0.35em').attr('text-anchor', 'end').text((d) => BG.tickDur(d));
  svg.append('g').selectAll('text').data(BG.AGES).join('text').attr('x', (d) => x(d)).attr('y', H - 6).attr('text-anchor', 'middle').text((d) => d === '65 and over' ? '65+' : d);
  const cross = svg.append('line').attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-axis)').style('opacity', 0);
  const ends = [];
  for (const [f, name, col] of BG.SCREENS) {
    const pts = BG.AGES.map((a) => [a, get(a, f)]);
    svg.append('path').datum(pts).attr('d', d3.line().x((d) => x(d[0])).y((d) => y(d[1]))).style('fill', 'none').style('stroke', col).attr('stroke-width', f === 'social_any' ? 3 : 2);
    svg.append('g').selectAll('circle').data(pts).join('circle').attr('cx', (d) => x(d[0])).attr('cy', (d) => y(d[1])).attr('r', 4).style('fill', col).style('stroke', 'var(--color-panel)').attr('stroke-width', 2);
    ends.push({ name, col, y: y(pts[pts.length - 1][1]), v: pts[pts.length - 1][1] });
  }
  // Direct labels at the right end, nudged apart so they do not overlap.
  ends.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;
  for (const e of ends) {
    svg.append('circle').attr('cx', W - m.r + 12).attr('cy', e.y).attr('r', 4).style('fill', e.col);
    svg.append('text').attr('x', W - m.r + 20).attr('y', e.y).attr('dy', '0.35em').attr('class', 'bg-strong').text(e.name);
  }
  const tip = BG.tip(el);
  svg.append('g').selectAll('rect').data(BG.AGES).join('rect').attr('x', (d) => x(d) - x.step() / 2).attr('width', x.step()).attr('y', 0).attr('height', H).style('fill', 'transparent')
    .on('mousemove', (event, a) => { cross.attr('x1', x(a)).attr('x2', x(a)).style('opacity', 1); tip.show(event, BG.ageLabel(a), BG.SCREENS.map(([f, n]) => n + ': ' + BG.dur(get(a, f)) + BG.T.aDay)); })
    .on('mouseleave', () => { cross.style('opacity', 0); tip.hide(); });
});

dash.draw('social-slot', (el) => {
  const rows = BG.ready(el, 'social_slot'); if (!rows) return;
  const { smSlotAge: age, smSlotSex: sex } = BG.S2;
  const series = (a, s) => {
    const raw = rows.filter((r) => r.age === a && r.sex === s).sort((p, q) => p.slot - q.slot);
    // 30-minute moving average (three slots) to smooth the ten-minute noise.
    return raw.map((r, i) => ({ ...r, v: d3.mean(raw.slice(Math.max(0, i - 1), i + 2), (q) => q.pct) }));
  };
  const main = series(age, sex), ref = age === 'All ages' && sex === 'All' ? null : series('All ages', 'All');
  el.replaceChildren();
  const W = Math.max(300, el.clientWidth), H = 260, m = { t: 14, r: 12, b: 26, l: 40 };
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', BG.L('Share of people on social media through the day'));
  const x = d3.scaleLinear().domain([1, 144]).range([m.l, W - m.r]);
  const ymax = d3.max(main.concat(ref || []), (d) => d.v) || 1;
  const y = d3.scaleLinear().domain([0, ymax]).nice(4).range([H - m.b, m.t]);
  const hours = d3.range(1, 145, W < 600 ? 36 : 18).concat(144);
  svg.append('g').selectAll('line').data(y.ticks(4)).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', (d) => y(d)).attr('y2', (d) => y(d)).style('stroke', (d) => d === 0 ? 'var(--cds-chart-axis)' : 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(y.ticks(4)).join('text').attr('x', m.l - 8).attr('y', (d) => y(d)).attr('dy', '0.35em').attr('text-anchor', 'end').text((d) => BG.n(d) + '%');
  svg.append('g').selectAll('text').data(hours).join('text').attr('x', (d) => x(d)).attr('y', H - 6).attr('text-anchor', (d, i) => i === 0 ? 'start' : d === 144 ? 'end' : 'middle')
    .text((d) => d === 144 ? '04:00' : main[d - 1].time);
  if (ref) svg.append('path').datum(ref).attr('d', d3.line().x((d) => x(d.slot)).y((d) => y(d.v))).style('fill', 'none').style('stroke', 'var(--sm-tv)').attr('stroke-width', 2).style('stroke-dasharray', '5 4');
  const col = sex === 'Women' ? BG.C.women : sex === 'Men' ? BG.C.men : 'var(--sm-line)';
  svg.append('path').datum(main).attr('d', d3.area().x((d) => x(d.slot)).y0(y(0)).y1((d) => y(d.v))).style('fill', col).style('opacity', 0.15);
  svg.append('path').datum(main).attr('d', d3.line().x((d) => x(d.slot)).y((d) => y(d.v))).style('fill', 'none').style('stroke', col).attr('stroke-width', 2);
  const peak = main.reduce((a, b) => (b.v > a.v ? b : a));
  svg.append('circle').attr('cx', x(peak.slot)).attr('cy', y(peak.v)).attr('r', 4).style('fill', col).style('stroke', 'var(--color-panel)').attr('stroke-width', 2);
  svg.append('text').attr('x', x(peak.slot)).attr('y', y(peak.v) - 10).attr('text-anchor', peak.slot > 120 ? 'end' : 'middle').attr('class', 'bg-strong').style('font-weight', 600)
    .text(BG.T.peak(peak.time, BG.n1(peak.v)));
  const cross = svg.append('line').attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-axis)').style('opacity', 0);
  const tip = BG.tip(el);
  svg.append('rect').attr('x', m.l).attr('y', 0).attr('width', W - m.l - m.r).attr('height', H).style('fill', 'transparent')
    .on('mousemove', (event) => {
      const [px] = d3.pointer(event); const s = Math.max(1, Math.min(144, Math.round(x.invert(px))));
      const d = main[s - 1], end = s === 144 ? '04:00' : main[s].time;
      cross.attr('x1', x(s)).attr('x2', x(s)).style('opacity', 1);
      tip.show(event, d.time + '–' + end, [
        BG.T.who(sex, age) + ': ' + BG.n1(d.v) + BG.tr('% on social media', '% en redes sociales'),
        ...(ref ? [BG.T.who('All', 'All ages') + ': ' + BG.n1(ref[s - 1].v) + '%'] : [])
      ]);
    }).on('mouseleave', () => { cross.style('opacity', 0); tip.hide(); });
});

dash.draw('social-alongside', (el) => {
  const rows = BG.ready(el, 'social_alongside'); if (!rows) return;
  const all = rows.filter((r) => r.age === BG.S2.smAlongAge).sort((a, b) => b.share - a.share);
  const top = all.slice(0, 8), rest = all.slice(8).reduce((s, r) => s + r.share, 0);
  const data = top.map((r) => ({ name: BG.NAMES[r.code] ?? r.code, share: r.share })).concat(rest > 0 ? [{ name: BG.L('Everything else'), share: Math.round(rest * 10) / 10, other: true }] : []);
  el.replaceChildren();
  const W = Math.max(300, el.clientWidth), rowH = 26, top0 = 6;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img').attr('aria-label', BG.L('Main activity while using social media as a secondary activity'));
  const left = Math.min(BG.labelWidth(svg, data.map((d) => d.name)) + 14, W * 0.45), right = 50;
  const H = top0 + data.length * rowH; svg.attr('height', H);
  const x = d3.scaleLinear().domain([0, d3.max(data, (d) => d.share) || 1]).range([left, W - right]);
  const g = svg.append('g').selectAll('g').data(data).join('g').attr('transform', (d, i) => `translate(0,${top0 + i * rowH})`);
  g.append('text').attr('x', left - 10).attr('y', rowH / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'bg-strong').text((d) => d.name);
  g.append('rect').attr('x', left).attr('y', 5).attr('height', rowH - 10).attr('width', (d) => Math.max(1, x(d.share) - left)).attr('rx', 2).style('fill', (d) => d.other ? 'var(--sm-tv)' : 'var(--sm-main)');
  g.append('text').attr('x', (d) => x(d.share) + 6).attr('y', rowH / 2).attr('dy', '0.35em').attr('class', 'bg-strong').style('font-weight', 600).text((d) => BG.n(d.share) + '%');
});

// ---------- 6. Hour by hour (microdata) ----------
// Same 11 groups and colours as "A day in Spain"; the stack keeps that tab's order (sleep at the bottom),
// so the adjacent colour pairs are the ones already checked there.
BG.CLOCK = {
  names: { '01': 'Sleep', '0r': 'Meals and personal care', '1': 'Paid work', '2': 'Study', '3': 'Household and family', '4': 'Volunteering and meetings', '5': 'Social life and entertainment', '6': 'Sports and outdoors', '7': 'Hobbies and computing', '8': 'TV and other media', '9': 'Travel' },
  stack: ['01', '0r', '8', '7', '6', '5', '4', '9', '3', '1', '2'],
  short: { '01': 'Sleep', '0r': 'Meals and care', '1': 'Paid work', '2': 'Study', '3': 'Household', '4': 'Volunteering', '5': 'Social life', '6': 'Sports', '7': 'Hobbies', '8': 'TV and media', '9': 'Travel' },
  slot: 91, age: 'All ages', sex: 'All', timer: null, rowH: 38
};
for (const k in BG.CLOCK.names) { BG.CLOCK.names[k] = BG.L(BG.CLOCK.names[k]); BG.CLOCK.short[k] = BG.L(BG.CLOCK.short[k]); }
// Line pictograms (24x24, drawn with the text colour) for the 11 groups.
BG.ICONS = {
  '01': '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  '0r': '<path d="M5 3v5a2 2 0 0 0 4 0V3M7 3v18M17 21V3c-2 1.5-3 4-3 7v3h3"/>',
  '1': '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18"/>',
  '2': '<path d="M2 9l10-5 10 5-10 5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6"/>',
  '3': '<path d="M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-6h4v6"/>',
  '4': '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5a3 3 0 0 1 0 6M17.5 14c2 .6 3.5 2.9 3.5 6"/>',
  '5': '<path d="M4 4h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM19 8h1a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-1v3l-4-3h-4"/>',
  '6': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3 3 3 9.8 0 12.8M18.4 5.6c-3 3-3 9.8 0 12.8"/>',
  '7': '<rect x="5" y="5" width="14" height="10" rx="1"/><path d="M2.5 18.5h19M10 18.5h4"/>',
  '8': '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M8 3l4 4 4-4M9 22h6"/>',
  '9': '<path d="M3 13l2-6h14l2 6v4H3zM3 13h18"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/>'
};
BG.icon = (g) => {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'bg-ico');
  svg.innerHTML = BG.ICONS[g] || ''; return svg;
};
dash.calc('clock', { title: '% of people doing each group of activities (main activity), every ten minutes from 04:00', inputs: ['reloj'], fn: (r) => r });
BG.clockTime = (s) => { const t = (4 * 60 + (s - 1) * 10) % 1440; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
BG.clockTimeF = (s) => { const t = Math.floor(240 + (s - 1) * 10) % 1440; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
BG.clockPct = (v) => v > 0 && v < 0.5 ? '<1%' : Math.round(v) + '%';
BG.clockData = (el) => {
  const rows = BG.ready(el, 'clock'); if (!rows) return null;
  return rows.filter((r) => r.age === BG.CLOCK.age && r.sex === BG.CLOCK.sex).sort((a, b) => a.slot - b.slot);
};
BG.clockWho = () => {
  const { age, sex } = BG.CLOCK;
  return BG.T.who(sex, age);
};
BG.clockSet = (slot, announce) => {
  const C = BG.CLOCK; C.slot = Math.max(1, Math.min(144, slot));
  const t = BG.clockTime(C.slot);
  document.querySelectorAll('.bg-clk-time').forEach((e) => { e.textContent = t; });
  document.querySelectorAll('.bg-clk-range').forEach((r) => { r.value = C.slot; r.setAttribute('aria-valuetext', t); });
  document.querySelectorAll('[data-draw="clock-list"], [data-draw="clock-stream"]').forEach((e) => e._update && e._update(C.slot));
  if (announce) {
    const d = (dash.data('clock').data || []).find((r) => r.age === C.age && r.sex === C.sex && r.slot === C.slot);
    const live = document.getElementById('clock-live');
    if (d && live) live.textContent = BG.T.at(t) + C.stack.slice().sort((a, b) => d['g' + b] - d['g' + a]).slice(0, 4).map((g) => C.names[g] + ' ' + BG.clockPct(d['g' + g])).join(', ') + '.';
  }
};
BG.clockPlay = (on) => {
  const C = BG.CLOCK, btn = document.querySelector('.bg-clk-play');
  clearInterval(C.timer); C.timer = null;
  if (on) {
    if (C.slot >= 144) BG.clockSet(1);
    C.timer = setInterval(() => {
      if (document.getElementById('panel-clock').hidden || C.slot >= 144) { BG.clockPlay(false); return; }
      BG.clockSet(C.slot + 1);
    }, 180);
  }
  if (btn) { btn.setAttribute('aria-pressed', String(on)); btn.querySelector('span').textContent = BG.L(on ? 'Pause' : 'Play'); btn.dataset.state = on ? 'pause' : 'play'; }
  if (!on) BG.clockSet(C.slot, true);
};
document.querySelector('.bg-clk-play')?.addEventListener('click', () => BG.clockPlay(!BG.CLOCK.timer));
document.querySelectorAll('.bg-clk-range').forEach((r) => {
  r.addEventListener('input', () => { if (BG.CLOCK.timer) BG.clockPlay(false); BG.clockSet(+r.value); });
  r.addEventListener('change', () => BG.clockSet(+r.value, true));
});
document.querySelectorAll('.bg-clk-jump').forEach((b) => b.addEventListener('click', () => { BG.clockPlay(false); BG.clockSet(+b.dataset.slot, true); }));
const clockRedraw = () => { document.querySelectorAll('.bg-clk-who').forEach((e) => { e.textContent = BG.clockWho(); }); dash.draw('clock-list'); dash.draw('clock-stream'); BG.clockSet(BG.CLOCK.slot, true); };
document.querySelectorAll('.bg-clkage').forEach((s) => s.addEventListener('change', () => { BG.CLOCK.age = s.value; clockRedraw(); }));
document.querySelectorAll('.bg-clksex').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.bg-clksex').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  BG.CLOCK.sex = b.dataset.v; clockRedraw();
}));

// Full screen: only the clock, sized to the window, for watching or recording on a phone.
BG.clockLayout = () => {
  const C = BG.CLOCK; C.rowH = 38; C.chartH = null; C.inline = false;
  if (!C.full) return;
  const grid = document.querySelector('#clock-chart .bg-clock'); if (!grid) return;
  const sec = document.getElementById('clock-chart'), src = sec.querySelector('.bg-clk-vsrc');
  const below = parseFloat(getComputedStyle(sec).paddingBottom) + (src && src.offsetHeight ? src.offsetHeight + 8 : 4);
  const avail = window.innerHeight - grid.getBoundingClientRect().top - below, n = C.stack.length;
  if (window.innerWidth < 900) {
    // Chart on top, then the list with one line per activity.
    C.inline = true;
    const chartH = Math.max(130, Math.round(avail * (BG.isVideo ? 0.47 : 0.4)));
    C.rowH = Math.max(20, Math.min(34, Math.floor((avail - chartH - 12) / n)));
    C.chartH = Math.max(130, avail - 12 - n * C.rowH);
  } else {
    C.rowH = Math.max(24, Math.min(54, Math.floor(avail / n)));
    C.chartH = n * C.rowH;
  }
};
BG.clockFull = (on) => {
  const C = BG.CLOCK, sec = document.getElementById('clock-chart'); if (!sec) return;
  C.full = on;
  sec.classList.toggle('bg-clk-isfull', on);
  document.documentElement.classList.toggle('bg-noscroll', on);
  const b = sec.querySelector('.bg-clk-full');
  b.setAttribute('aria-pressed', String(on)); b.querySelector('span').textContent = BG.L(on ? 'Close' : 'Full screen');
  try {
    if (on && sec.requestFullscreen && !document.fullscreenElement) sec.requestFullscreen().catch(() => {});
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  } catch (e) { /* no Fullscreen API (iPhone): the fixed overlay is enough */ }
  BG.clockRefit();
};
BG.clockRefit = () => { BG.clockLayout(); dash.draw('clock-list'); dash.draw('clock-stream'); BG.clockSet(BG.CLOCK.slot); };
document.querySelector('.bg-clk-full')?.addEventListener('click', () => BG.clockFull(!BG.CLOCK.full));
document.addEventListener('fullscreenchange', () => { if (BG.CLOCK.full) { if (!document.fullscreenElement) BG.clockFull(false); else setTimeout(BG.clockRefit, 50); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && BG.CLOCK.full) BG.clockFull(false); });
window.addEventListener('resize', () => { if (BG.CLOCK.full) setTimeout(BG.clockRefit, 50); });

// Ranked list: one row per group, re-ordered (with a slide) as the clock moves.
dash.draw('clock-list', (el) => {
  const rows = BG.clockData(el); if (!rows) return;
  const C = BG.CLOCK;
  if (C.full) BG.clockLayout();
  el.replaceChildren(); el.style.height = C.stack.length * C.rowH + 'px';
  el.classList.toggle('bg-clk-inline', !!C.inline);
  const items = {};
  for (const g of C.stack) {
    const r = document.createElement('div'); r.className = 'bg-clk-row'; r.setAttribute('role', 'listitem'); r.style.height = C.rowH + 'px';
    const name = document.createElement('span'); name.className = 'bg-clk-name';
    const label = document.createElement('span'); label.textContent = C.names[g]; name.append(BG.icon(g), label);
    const val = document.createElement('span'); val.className = 'bg-clk-val';
    const track = document.createElement('span'); track.className = 'bg-clk-track';
    const bar = document.createElement('span'); bar.className = 'bg-clk-bar'; bar.style.background = BG.DAY.fill[g];
    track.append(bar); r.append(name, val, track); el.append(r);
    items[g] = { r, val, bar };
  }
  el._update = (slot) => {
    const d = rows[slot - 1]; if (!d) return;
    C.stack.slice().sort((a, b) => d['g' + b] - d['g' + a]).forEach((g, i) => {
      const it = items[g], v = d['g' + g];
      it.r.style.transform = `translateY(${i * C.rowH}px)`;
      it.bar.style.width = v > 0 ? `max(${v}%, 3px)` : '0';
      it.val.textContent = BG.clockPct(v);
    });
  };
  // Video frames: t is a fractional slot. Values are interpolated between slots; each row glides towards its
  // new place (a fixed share of the distance per frame), so frames must be drawn in order.
  // Video: the same 50-minute smoothing as the chart (weights 1-2-3-2-1), so list and chart agree and near-ties
  // do not flicker. Two rows only swap when the lower one leads by more than 0.3 points.
  const W5 = [1, 2, 3, 2, 1];
  const sm = rows.map((r, i) => {
    const o = {};
    for (const g of C.stack) { let sum = 0, wt = 0; W5.forEach((w, j) => { const q = rows[i + j - 2]; if (q) { sum += w * q['g' + g]; wt += w; } }); o[g] = sum / wt; }
    return o;
  });
  el._pos = null; el._order = null;
  el._frame = (t) => {
    const i0 = Math.max(1, Math.min(144, Math.floor(t))), i1 = Math.min(144, i0 + 1), f = Math.max(0, t - i0);
    const v = {}; for (const g of C.stack) v[g] = sm[i0 - 1][g] * (1 - f) + sm[i1 - 1][g] * f;
    let order = el._order || C.stack.slice().sort((a, b) => v[b] - v[a]);
    for (let pass = 0, moved = true; moved && pass < 20; pass++) {
      moved = false;
      for (let k = 0; k < order.length - 1; k++) if (v[order[k + 1]] > v[order[k]] + 0.3) { [order[k], order[k + 1]] = [order[k + 1], order[k]]; moved = true; }
    }
    el._order = order;
    if (!el._pos) el._pos = Object.fromEntries(order.map((g, k) => [g, k]));
    order.forEach((g, k) => {
      const it = items[g], step = (k - el._pos[g]) * 0.3;
      el._pos[g] += step;
      it.r.style.transform = `translateY(${el._pos[g] * C.rowH}px)`;
      it.r.style.zIndex = step < -0.01 ? 2 : 1;
      it.bar.style.width = v[g] > 0 ? `max(${v[g]}%, 3px)` : '0';
      it.val.textContent = BG.clockPct(v[g]);
    });
  };
  el._update(C.slot);
  if (BG.isVideo) BG.videoReady = true;
});

// The whole day as a 100% stacked area, with a cursor that can be dragged.
dash.draw('clock-stream', (el) => {
  const rows = BG.clockData(el); if (!rows) return;
  const C = BG.CLOCK;
  el.replaceChildren();
  const W = Math.max(300, el.clientWidth), H = C.chartH || (window.matchMedia('(min-width: 900px)').matches ? C.stack.length * C.rowH : 250);
  const m = { t: 26, r: 10, b: 24, l: 38 };
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', BG.L('Share of people doing each group of activities through the day, from 04:00 to 04:00'));
  const x = d3.scaleLinear().domain([1, 145]).range([m.l, W - m.r]);
  const y = d3.scaleLinear().domain([0, 100]).range([H - m.b, m.t]);
  // Points at the middle of each ten-minute slot, plus both ends of the day.
  // Diaries are filled in ten-minute slots and people round to the hour, so the raw shares jump in steps.
  // The chart uses a 50-minute weighted moving average (weights 1-2-3-2-1, which keeps every column at 100%)
  // drawn with a B-spline, which keeps the layers in order; the list and the tooltip keep the exact values.
  const W5 = [1, 2, 3, 2, 1], keys = C.stack.map((g) => 'g' + g);
  const smooth = rows.map((r, i) => {
    const o = { slot: r.slot };
    for (const k of keys) {
      let sum = 0, wt = 0;
      W5.forEach((w, j) => { const q = rows[i + j - 2]; if (q) { sum += w * q[k]; wt += w; } });
      o[k] = sum / wt;
    }
    return o;
  });
  const pts = [{ ...smooth[0], at: 1 }, ...smooth.map((r) => ({ ...r, at: r.slot + 0.5 })), { ...smooth[smooth.length - 1], at: 145 }];
  const layers = d3.stack().keys(C.stack.map((g) => 'g' + g))(pts);
  svg.append('g').selectAll('path').data(layers).join('path')
    .attr('d', d3.area().curve(d3.curveBasis).x((d) => x(d.data.at)).y0((d) => y(d[0])).y1((d) => y(d[1])))
    .style('fill', (l) => BG.DAY.fill[l.key.slice(1)]).style('stroke', 'var(--color-panel)').attr('stroke-width', 0.75);
  // Direct labels inside the layers that are thick enough, along the whole width of the text.
  const dx = x(2) - x(1), lab = svg.append('g').style('pointer-events', 'none');
  for (const l of layers) {
    const g = l.key.slice(1), t = lab.append('text').attr('text-anchor', 'middle').attr('dy', '0.35em').style('font-weight', 600).style('fill', BG.DAY.ink[g]).text(C.short[g]);
    const half = Math.ceil((t.node().getComputedTextLength() / 2 + 6) / dx);
    let best = null;
    for (let i = half; i < l.length - half; i++) {
      let top = -Infinity, bot = Infinity;
      for (let j = i - half; j <= i + half; j++) { top = Math.max(top, y(l[j][1])); bot = Math.min(bot, y(l[j][0])); }
      const lo = bot - top;
      if (lo >= 16 && (!best || lo > best.lo)) best = { i, lo, mid: (top + bot) / 2 };
    }
    if (best) t.attr('x', x(l[best.i].data.at)).attr('y', best.mid); else t.remove();
  }
  svg.append('g').selectAll('text').data([0, 50, 100]).join('text').attr('x', m.l - 8).attr('y', (d) => y(d)).attr('dy', '0.35em').attr('text-anchor', 'end').text((d) => d + '%');
  const hours = d3.range(1, 146, W < 560 ? 36 : 18);
  svg.append('g').selectAll('text').data(hours).join('text').attr('x', (d) => x(d)).attr('y', H - 6)
    .attr('text-anchor', (d, i) => i === 0 ? 'start' : d === 145 ? 'end' : 'middle').text((d) => BG.clockTime(d === 145 ? 1 : d));
  const cur = svg.append('g').style('pointer-events', 'none');
  cur.append('line').attr('y1', m.t - 4).attr('y2', H - m.b).style('stroke', 'var(--color-fg)').attr('stroke-width', 2);
  cur.append('circle').attr('cy', m.t - 4).attr('r', 5).style('fill', 'var(--color-fg)').style('stroke', 'var(--color-panel)').attr('stroke-width', 2);
  const curT = cur.append('text').attr('y', m.t - 14).attr('class', 'bg-strong').style('font-weight', 600);
  lab.raise();
  el._update = (slot) => {
    const cx = x(slot + 0.5);
    cur.attr('transform', `translate(${cx},0)`);
    curT.attr('text-anchor', cx < m.l + 30 ? 'start' : cx > W - m.r - 30 ? 'end' : 'middle').attr('x', cx < m.l + 30 ? -6 : cx > W - m.r - 30 ? 6 : 0).text(BG.clockTimeF(slot));
  };
  el._update(C.slot);
  const tip = BG.tip(el);
  const slotAt = (event) => Math.max(1, Math.min(144, Math.floor(x.invert(d3.pointer(event, svg.node())[0]))));
  svg.append('rect').attr('x', m.l).attr('y', 0).attr('width', W - m.l - m.r).attr('height', H).style('fill', 'transparent').style('cursor', 'ew-resize').style('touch-action', 'pan-y')
    .on('pointerdown', function (event) { this.setPointerCapture(event.pointerId); BG.clockPlay(false); BG.clockSet(slotAt(event)); })
    .on('pointermove', (event) => {
      const s = slotAt(event), d = rows[s - 1];
      if (event.buttons) { BG.clockSet(s); tip.hide(); return; }
      tip.show(event, BG.clockTime(s) + '–' + BG.clockTime(s + 1), C.stack.slice().sort((a, b) => d['g' + b] - d['g' + a]).slice(0, 4).map((g) => C.names[g] + ': ' + BG.clockPct(d['g' + g])).concat(BG.L('Click or drag to move the clock')));
    })
    .on('pointerup', (event) => BG.clockSet(slotAt(event), true))
    .on('pointerleave', () => tip.hide());
});

// ---------- Video mode (?video&age=..&sex=..#clock), used by scripts/video_reloj.py ----------
// Only the clock, with a title, inside the safe area of a 9:16 frame; the script calls BG.clockFrame(t) per frame.
BG.isVideo = new URLSearchParams(location.search).has('video');
if (BG.isVideo) {
  const q = new URLSearchParams(location.search), C = BG.CLOCK;
  C.age = q.get('age') || C.age; C.sex = q.get('sex') || C.sex; C.full = true;
  document.documentElement.classList.add('bg-video', 'bg-noscroll');
  document.getElementById('clock-chart')?.classList.add('bg-clk-isfull');
  document.querySelectorAll('.bg-clk-who').forEach((e) => { e.textContent = BG.clockWho(); });
  document.querySelectorAll('.bg-clk-range').forEach((r) => { r.step = 'any'; });
}
BG.clockFrame = (t) => {
  t = Math.max(1, Math.min(144.99, t));
  document.querySelectorAll('.bg-clk-time').forEach((e) => { e.textContent = BG.clockTimeF(t); });
  document.querySelectorAll('.bg-clk-range').forEach((r) => { r.value = t; });
  document.querySelectorAll('[data-draw="clock-list"]').forEach((e) => e._frame && e._frame(t));
  document.querySelectorAll('[data-draw="clock-stream"]').forEach((e) => e._update && e._update(t));
};

// ---------- Tabs (generalised) ----------
BG.TABS = [...document.querySelectorAll('.bg-tab')].map((t) => t.dataset.tab);
BG.fromHash = () => { const h = location.hash.slice(1); return BG.TABS.includes(h) ? h : 'gap'; };
BG.showTab(BG.fromHash(), false);
window.addEventListener('hashchange', () => BG.showTab(BG.fromHash(), false));
