// Two decades of change: the gender gap in INE's three Time Use Surveys (2002-03, 2009-10, 2024-25), from microdata.

BG.ED = ['2002-03', '2009-10', '2024-25'];
BG.ED_YEAR = { '2002-03': 2002.5, '2009-10': 2009.5, '2024-25': 2024.5 };
BG.ED_COL = { '2002-03': 'var(--tr-e1)', '2009-10': 'var(--tr-e2)', '2024-25': 'var(--tr-e3)' };
BG.edLabel = (e) => e.replace(/^(\d{4})-(\d{2})$/, '$1-20$2');
BG.TR_SEL = '3';
BG.TR_KIDS = 'Lives with a child under 10';
BG.TR_POP = 'All ages';
BG.TR_NAME = { total: BG.L('Total work'), free: BG.L('Free time'), house: BG.tr('Housework', 'Tareas de casa') };

// One row per survey, age and activity (plus 'total' = paid + household and 'free' = groups 5 to 8), with both sexes side by side.
dash.calc('trend', {
  title: 'Women and men by survey, age and activity: minutes a day, % who do it, gap and change since 2002-03',
  inputs: ['brecha'],
  fn: (brecha) => {
    const idx = new Map(brecha.map((r) => [r.edition + '|' + r.sex + '|' + r.age + '|' + r.code, r]));
    const get = (e, s, a, c, f = 'm') => (idx.get(e + '|' + s + '|' + a + '|' + c) || {})[f] ?? (f === 'm' ? 0 : null);
    const derived = { total: ['1', '3'], free: ['5', '6', '7', '8'], house: ['31', '32', '33', '34', '35', '36', '37'] };
    const min = (e, s, a, c) => derived[c] ? d3.sum(derived[c], (k) => get(e, s, a, k)) : get(e, s, a, c);
    const ages = [...new Set(brecha.map((r) => r.age))], codes = [...new Set(brecha.map((r) => r.code)), ...Object.keys(derived)];
    const out = [];
    for (const age of ages) for (const code of codes) for (const edition of BG.ED) {
      const women = min(edition, 'Women', age, code), men = min(edition, 'Men', age, code);
      const w0 = min('2002-03', 'Women', age, code), m0 = min('2002-03', 'Men', age, code);
      out.push({
        edition, age, code, women: Math.round(women), men: Math.round(men), gap: Math.round(women - men), gap_abs: Math.abs(Math.round(women - men)),
        share: women + men > 0 ? 100 * women / (women + men) : null,
        women_pct: derived[code] ? null : get(edition, 'Women', age, code, 'p'), men_pct: derived[code] ? null : get(edition, 'Men', age, code, 'p'),
        women_less: Math.round(w0 - women), men_more: Math.round(men - m0),
        n_women: get(edition, 'Women', age, '0', 'n'), n_men: get(edition, 'Men', age, '0', 'n')
      });
    }
    return out;
  }
});

BG.trGet = (rows, e, a, c) => rows.find((r) => r.edition === e && r.age === a && r.code === c);
BG.trName = (c) => BG.TR_NAME[c] ?? BG.NAMES[c];

document.querySelectorAll('.bg-trsel').forEach((s) => s.addEventListener('change', () => { BG.TR_SEL = s.value; dash.draw('trend-age'); }));

dash.draw('trend-legend', (el) => {
  el.replaceChildren();
  for (const e of BG.ED) {
    const s = document.createElement('span'), k = document.createElement('span');
    k.className = 'bg-tr-key'; k.style.background = BG.ED_COL[e]; s.append(k, BG.edLabel(e)); el.append(s);
  }
});

// ---------- 1. Small multiples: women and men in each survey ----------
// panels: [code, title, note]; pop: 'All ages' or BG.TR_KIDS; scalePops: populations sharing the y scale,
// so switching between them moves the lines instead of rescaling the axis.
BG.trMulti = (el, rows, panels, pop, scalePops = [pop]) => {
  el.replaceChildren();
  for (const [code, title, note] of panels) {
    const pts = BG.ED.map((e) => BG.trGet(rows, e, pop, code));
    if (pts.some((p) => !p)) continue;
    const box = document.createElement('div'); box.className = 'bg-mini'; el.append(box);
    const h = document.createElement('h3'); h.className = 'bg-mini-t'; h.textContent = title; box.append(h);
    const sub = document.createElement('p'); sub.className = 'bg-mini-s';
    sub.textContent = BG.tr('Gap: ', 'Brecha: ') + pts.map((p) => BG.abs(p.gap)).join(' → ') + ' min' + (pts[2].gap > 0 ? BG.tr(' (women more)', ' (más las mujeres)') : BG.tr(' (men more)', ' (más los hombres)'));
    box.append(sub);
    if (note) { const n = document.createElement('p'); n.className = 'bg-mini-s'; n.textContent = note; box.append(n); }
    const W = Math.max(220, box.clientWidth), H = 170, top = 18, bottom = 22, left = 40, right = 16;
    const svg = d3.select(box).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', title + BG.tr(': minutes a day of women and men in each survey', ': minutos al día de mujeres y hombres en cada encuesta'));
    const x = d3.scaleLinear().domain([2002.5, 2024.5]).range([left, W - right]);
    const max = d3.max(scalePops.flatMap((sp) => BG.ED.map((e) => BG.trGet(rows, e, sp, code))).filter(Boolean), (p) => Math.max(p.women, p.men));
    const ticks = BG.durTicks(0, max, 3);
    if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + (ticks[1] - ticks[0]));
    const y = d3.scaleLinear().domain([0, ticks[ticks.length - 1]]).range([H - bottom, top]);
    svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', left).attr('x2', W - right).attr('y1', (d) => y(d)).attr('y2', (d) => y(d)).style('stroke', (d) => d === 0 ? 'var(--cds-chart-axis)' : 'var(--cds-chart-grid)');
    svg.append('g').selectAll('text').data(ticks).join('text').attr('x', left - 6).attr('y', (d) => y(d)).attr('dy', '0.35em').attr('text-anchor', 'end').text((d) => BG.tickDur(d));
    svg.append('g').selectAll('text').data(BG.ED).join('text').attr('x', (e) => x(BG.ED_YEAR[e])).attr('y', H - 6)
      .attr('text-anchor', (e, i) => ['start', 'middle', 'end'][i]).attr('dx', (e, i) => [-4, 0, 4][i]).text((e) => x(2009.5) - x(2002.5) < 76 ? e.slice(2) : e);
    const series = [['women', BG.C.women], ['men', BG.C.men]];
    for (const [k, col] of series) {
      svg.append('path').datum(pts).attr('d', d3.line().x((p) => x(BG.ED_YEAR[p.edition])).y((p) => y(p[k]))).style('fill', 'none').style('stroke', col).attr('stroke-width', 2);
      svg.append('g').selectAll('circle').data(pts).join('circle').attr('cx', (p) => x(BG.ED_YEAR[p.edition])).attr('cy', (p) => y(p[k])).attr('r', 4).style('fill', col).style('stroke', 'var(--color-panel)').attr('stroke-width', 2);
    }
    // values at both ends; the higher series is labelled above its point, the lower one below
    for (const i of [0, 2]) {
      const p = pts[i], hi = p.women >= p.men ? 'women' : 'men';
      for (const [k] of series) {
        svg.append('text').attr('class', 'bg-strong').attr('x', x(BG.ED_YEAR[p.edition]) + (i ? 4 : -4)).attr('y', y(p[k]) + (k === hi ? -9 : 17))
          .attr('text-anchor', i ? 'end' : 'start').style('font-weight', 600).text(BG.dur(p[k]));
      }
    }
    const cross = svg.append('line').attr('y1', top).attr('y2', H - bottom).style('stroke', 'var(--cds-chart-axis)').style('opacity', 0);
    const tip = BG.tip(box);
    const xs = BG.ED.map((e) => x(BG.ED_YEAR[e]));
    const bounds = [left - 30, (xs[0] + xs[1]) / 2, (xs[1] + xs[2]) / 2, W];
    svg.append('g').selectAll('rect').data(pts).join('rect').attr('x', (p, i) => bounds[i]).attr('width', (p, i) => bounds[i + 1] - bounds[i]).attr('y', 0).attr('height', H).style('fill', 'transparent')
      .on('mousemove', (event, p) => {
        cross.attr('x1', x(BG.ED_YEAR[p.edition])).attr('x2', x(BG.ED_YEAR[p.edition])).style('opacity', 1);
        tip.show(event, title + ' · ' + BG.edLabel(p.edition), [BG.L('Women') + ': ' + BG.dur(p.women) + BG.T.aDay, BG.L('Men') + ': ' + BG.dur(p.men) + BG.T.aDay, BG.L('Gap') + ': ' + BG.mas(p.gap)]);
      })
      .on('mouseleave', () => { cross.style('opacity', 0); tip.hide(); });
  }
};
dash.draw('trend-multiples', (el) => {
  const rows = BG.ready(el, 'trend'); if (!rows) return;
  BG.trMulti(el, rows, [['1', BG.L('Paid work')], ['3', BG.L('Household and family')], ['total', BG.L('Total work')], ['free', BG.L('Free time')]], 'All ages');
});

// ---------- 1b. Housework and childcare, for everyone or for people living with a child under 10 ----------
document.querySelectorAll('.bg-trpop').forEach((b) => b.addEventListener('click', () => {
  BG.TR_POP = b.dataset.v;
  document.querySelectorAll('.bg-trpop').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  dash.draw('trend-care');
}));
dash.draw('trend-care', (el) => {
  const rows = BG.ready(el, 'trend'); if (!rows) return;
  const pct = (c) => { const r = BG.trGet(rows, '2024-25', BG.TR_POP, c); if (!r) return ''; return BG.tr('In 2024-25, ', 'En 2024-25, ') + BG.n(r.women_pct, 0) + BG.tr('% of women and ', '% de las mujeres y ') + BG.n(r.men_pct, 0) + BG.tr('% of men did it', '% de los hombres lo hicieron'); };
  BG.trMulti(el, rows, [
    ['house', BG.tr('Housework', 'Tareas de casa'), BG.tr('Cooking, cleaning, laundry, shopping, repairs, garden and pets', 'Cocina, limpieza, ropa, compras, reparaciones, jardín y animales')],
    ['38', BG.L('Childcare'), pct('38')],
    ['1', BG.L('Paid work'), BG.tr('Including second jobs and related activities', 'Incluye segundos empleos y actividades relacionadas')]
  ], BG.TR_POP, ['All ages', BG.TR_KIDS]);
});

// Rows of three dots (one per survey) joined by a line, on a shared x scale.
BG.trDots = (el, data, o) => {
  el.replaceChildren();
  const W = Math.max(280, el.clientWidth), top = 24, bottom = 6, right = o.rightW;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img').attr('aria-label', o.aria);
  const lw = BG.labelWidth(svg, data.map((d) => d.label)) + 14, stack = lw > W * 0.4, rowH = stack ? 44 : 30, dy = stack ? 8 : 0;
  const left = stack ? 8 : lw;
  const H = top + data.length * rowH + bottom; svg.attr('height', H);
  const x = d3.scaleLinear().domain(o.domain).range([left + 6, W - right - 6]);
  const ticks = x.ticks(Math.max(2, Math.floor((W - left - right) / 70)));
  svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', (d) => x(d)).attr('x2', (d) => x(d)).attr('y1', top - 6).attr('y2', H - bottom)
    .style('stroke', (d) => d === o.ref ? 'var(--cds-chart-axis)' : 'var(--cds-chart-grid)').style('stroke-dasharray', (d) => d === o.ref && o.refDash ? '4 3' : null);
  svg.append('g').selectAll('text').data(ticks).join('text').attr('x', (d) => x(d)).attr('y', top - 12).attr('text-anchor', 'middle').text(o.tick);
  svg.append('text').attr('x', W).attr('y', top - 12).attr('text-anchor', 'end').text(o.rightHead);
  const tip = BG.tip(el);
  const g = svg.append('g').selectAll('g').data(data).join('g').attr('transform', (d, i) => `translate(0,${top + i * rowH + rowH / 2})`);
  g.append('rect').attr('x', 0).attr('y', -rowH / 2).attr('width', W).attr('height', rowH).style('fill', 'transparent');
  g.append('text').attr('x', stack ? 0 : left - 12).attr('y', stack ? -11 : 0).attr('dy', '0.35em').attr('text-anchor', stack ? 'start' : 'end').attr('class', 'bg-strong').style('font-weight', (d) => d.strong ? 600 : null).text((d) => d.label);
  g.append('line').attr('y1', dy).attr('y2', dy).attr('x1', (d) => x(d3.min(d.v))).attr('x2', (d) => x(d3.max(d.v))).style('stroke', 'var(--cds-chart-muted)').attr('stroke-width', 3);
  BG.ED.forEach((e, i) => g.append('circle').attr('cy', dy).attr('cx', (d) => x(d.v[i])).attr('r', i === 2 ? 7 : 6).style('fill', BG.ED_COL[e]).style('stroke', 'var(--color-panel)').attr('stroke-width', 2));
  g.append('text').attr('x', W).attr('y', dy).attr('dy', '0.35em').attr('text-anchor', 'end').style('font-weight', 600).style('font-variant-numeric', 'tabular-nums').style('fill', (d) => o.rightCol(d)).text((d) => o.right(d));
  g.on('mousemove', (event, d) => tip.show(event, d.label, d.tip)).on('mouseleave', () => tip.hide());
};

// ---------- 2. Women's share of each household task ----------
dash.draw('trend-share', (el) => {
  const rows = BG.ready(el, 'trend'); if (!rows) return;
  const codes = ['3', '31', '32', '33', '34', '35', '36', '38', '39'];
  const pct = (v) => v == null ? '—' : BG.n(v, 0) + '%';
  const data = codes.map((c) => {
    const p = BG.ED.map((e) => BG.trGet(rows, e, 'All ages', c));
    return {
      label: BG.NAMES[c], strong: c === '3', code: c, v: p.map((r) => r.share), d: p[2].share - p[0].share,
      tip: p.map((r) => BG.edLabel(r.edition) + ': ' + pct(r.share) + BG.tr(' by women · ', ' las mujeres · ') + BG.L('Women') + ' ' + r.women + ' min (' + BG.n(r.women_pct) + '%), ' + BG.L('Men').toLowerCase() + ' ' + r.men + ' min (' + BG.n(r.men_pct) + '%)')
        .concat(BG.tr('Minutes a day over everyone; (%) who do it.', 'Minutos al día sobre el total; (%) quienes lo hacen.'))
    };
  });
  const top = data.shift();
  data.sort((a, b) => b.v[2] - a.v[2]);
  BG.trDots(el, [top, ...data], {
    aria: BG.tr("Women's share of the time spent on each household task in 2002-03, 2009-10 and 2024-25", 'Parte del tiempo de cada tarea del hogar que hacen las mujeres en 2002-03, 2009-10 y 2024-25'),
    domain: [0, 100], ref: 50, refDash: true, tick: (d) => d + '%', rightW: 64,
    rightHead: BG.tr('Change', 'Cambio'), right: (d) => { const r = Math.round(d.d); return (r > 0 ? '+' : r < 0 ? '−' : '±') + Math.abs(r) + BG.tr(' pts', ' p.'); },
    rightCol: () => 'var(--color-fg)'
  });
});

// ---------- 3. The gap by age in each survey ----------
dash.draw('trend-age', (el) => {
  const rows = BG.ready(el, 'trend'); if (!rows) return;
  const c = BG.TR_SEL, ages = [...BG.AGES, 'All ages'];
  const data = ages.map((a) => {
    const p = BG.ED.map((e) => BG.trGet(rows, e, a, c));
    return {
      label: a === 'All ages' ? BG.L('All ages') : BG.LANG === 'es' ? BG.L(a) : a, strong: a === 'All ages', v: p.map((r) => r.gap), last: p[2].gap,
      tip: p.map((r) => BG.edLabel(r.edition) + ': ' + BG.mas(r.gap) + ' · ' + BG.L('Women') + ' ' + r.women + ' min, ' + BG.L('Men').toLowerCase() + ' ' + r.men + ' min')
    };
  });
  const m = Math.max(10, d3.max(data, (d) => d3.max(d.v.map(Math.abs))));
  BG.trDots(el, data, {
    aria: BG.trName(c) + BG.tr(': gap between women and men by age in each survey', ': brecha entre mujeres y hombres por edad en cada encuesta'),
    domain: d3.min(data, (d) => d3.min(d.v)) < 0 && d3.max(data, (d) => d3.max(d.v)) > 0 ? [-m, m] : d3.max(data, (d) => d3.max(d.v)) > 0 ? [0, m] : [-m, 0],
    ref: 0, tick: (d) => d < 0 ? '−' + Math.abs(d) : String(d), rightW: 52,
    rightHead: '2024-25', right: (d) => BG.abs(d.last), rightCol: (d) => BG.colDif(d.last)
  });
});

// ---------- 4. How the day changed since 2002-03 and 2009-10, with the same profile ----------
BG.PF_SAME = true;
BG.PF_BASE = '2002-03';
BG.PF_NAME = {
  'Sleep': BG.tr('Sleep', 'Dormir'), 'Eating': BG.tr('Eating', 'Comer'), 'Personal care': BG.tr('Personal care', 'Aseo y cuidado personal'),
  'Paid work': BG.tr('Paid work', 'Trabajo remunerado'), 'Housework': BG.tr('Housework', 'Tareas de casa'), 'Childcare': BG.tr('Childcare', 'Cuidado de hijos'),
  'Study, adult care, volunteering and other': BG.tr('Study, adult care, volunteering and other', 'Estudios, cuidado de adultos, voluntariado y otros'),
  'Social life and going out': BG.tr('Social life and going out', 'Vida social y salir'), 'Sport and walks': BG.tr('Sport and walks', 'Deporte y paseos'),
  'Reading, hobbies, games and rest': BG.tr('Reading, hobbies, games and rest', 'Lectura, aficiones, juegos y descanso'),
  'TV, video and radio': BG.tr('TV, video and radio', 'Televisión, vídeo y radio')
};
const pfSeg = (cls, set) => document.querySelectorAll(cls).forEach((b) => b.addEventListener('click', () => {
  set(b.dataset.v);
  document.querySelectorAll(cls).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  dash.draw('trend-profile');
}));
pfSeg('.bg-pfmode', (v) => { BG.PF_SAME = v === 'same'; });
pfSeg('.bg-pfbase', (v) => { BG.PF_BASE = v; });
dash.draw('trend-profile', (el) => {
  const all = BG.ready(el, 'perfil'); if (!all) return;
  const rows = all.filter((r) => r.kind === 'change');
  if (!rows.length) return;
  el.replaceChildren();
  const key = BG.PF_SAME ? 'change_same' : 'change', base = BG.PF_BASE;
  const get = (b, a, s) => rows.find((r) => r.base === b && r.activity === a && r.sex === s);
  // fixed order (by women's same-profile change over the longer period), so switching only moves the dots
  const data = [...new Set(rows.map((r) => r.activity))].map((a) => ({ a, label: BG.PF_NAME[a] || a, w: get(base, a, 'Women'), m: get(base, a, 'Men'), o: get('2002-03', a, 'Women').change_same }))
    .sort((p, q) => p.o - q.o);
  const sexes = [['w', BG.C.women], ['m', BG.C.men]];
  const W = Math.max(280, el.clientWidth), top = 24, bottom = 6;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img')
    .attr('aria-label', BG.tr('Change in minutes a day spent on each activity by women and men aged 25 to 54, ', 'Cambio en los minutos al día dedicados a cada actividad por mujeres y hombres de 25 a 54 años, de ') + base + BG.tr(' to 2024-25', ' a 2024-25'));
  const lw = BG.labelWidth(svg, data.map((d) => d.label)) + 14, stack = lw > W * 0.38;
  const rowH = stack ? 50 : 36, left = stack ? 8 : lw, lab = 34;
  const H = top + data.length * rowH + bottom; svg.attr('height', H);
  // one scale for both periods and both modes, so every switch is a fair comparison
  const m = Math.max(10, d3.max(rows, (r) => Math.max(Math.abs(r.change), Math.abs(r.change_same))));
  const x = d3.scaleLinear().domain([-m, m]).nice().range([left + lab, W - lab]);
  const ticks = x.ticks(Math.max(2, Math.floor((W - left - 2 * lab) / 60)));
  svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', (d) => x(d)).attr('x2', (d) => x(d)).attr('y1', top - 6).attr('y2', H - bottom)
    .style('stroke', (d) => d === 0 ? 'var(--cds-chart-axis)' : 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(ticks).join('text').attr('x', (d) => x(d)).attr('y', top - 12).attr('text-anchor', 'middle').text((d) => d === 0 ? '0' : BG.sgn(d));
  const tip = BG.tip(el);
  const g = svg.append('g').selectAll('g').data(data).join('g').attr('transform', (d, i) => `translate(0,${top + i * rowH})`);
  g.append('rect').attr('width', W).attr('height', rowH).style('fill', 'transparent');
  g.append('text').attr('x', stack ? 0 : left - 12).attr('y', stack ? 10 : rowH / 2).attr('dy', '0.35em').attr('text-anchor', stack ? 'start' : 'end').attr('class', 'bg-strong').text((d) => d.label);
  sexes.forEach(([s, col], i) => {
    const y = stack ? 24 + i * 14 : rowH / 2 - 6 + i * 12;
    g.append('line').attr('y1', y).attr('y2', y).attr('x1', x(0)).attr('x2', (d) => x(d[s][key])).style('stroke', col).attr('stroke-width', 2);
    g.append('circle').attr('cy', y).attr('cx', (d) => x(d[s][key])).attr('r', 5).style('fill', col).style('stroke', 'var(--color-panel)').attr('stroke-width', 2);
    g.append('text').attr('y', y).attr('dy', '0.35em').style('font-variant-numeric', 'tabular-nums')
      .attr('x', (d) => x(d[s][key]) + (d[s][key] < 0 ? -9 : 9)).attr('text-anchor', (d) => d[s][key] < 0 ? 'end' : 'start')
      .text((d) => { const r = Math.round(d[s][key]); return r === 0 ? '0' : BG.sgn(r); });
  });
  const lines = (r, s) => [BG.L(s) + ': ' + BG.n(r.m_base, 0) + ' → ' + BG.n(r.m_2425, 0) + ' min (' + BG.sgn(r.change) + ')',
    BG.tr('  same profile: ', '  mismo perfil: ') + BG.n(r.m_2425_same, 0) + ' min (' + BG.sgn(r.change_same) + ')'];
  g.on('mousemove', (event, d) => tip.show(event, d.label, [...lines(d.w, 'Women'), ...lines(d.m, 'Men'), BG.tr('Minutes a day, ', 'Minutos al día, ') + base + ' → 2024-25.']))
    .on('mouseleave', () => tip.hide());
});

// ---------- 5. Who the 25 to 54 year olds are in each survey ----------
BG.PF_VAR = {
  'With a job': BG.tr('with a job', 'con empleo'), 'University degree': BG.tr('with a university degree', 'con estudios universitarios'),
  'Living with a partner': BG.tr('living with a partner', 'que viven en pareja'), 'Child under 16 at home': BG.tr('with a child under 16 at home', 'con hijos menores de 16 en casa'),
  'Foreign nationality': BG.tr('of foreign nationality', 'de nacionalidad extranjera')
};
dash.draw('trend-who', (el) => {
  const all = BG.ready(el, 'perfil'); if (!all) return;
  const rows = all.filter((r) => r.kind === 'profile');
  if (!rows.length) return;
  const get = (e, s, v) => rows.find((r) => r.edition === e && r.sex === s && r.var === v);
  const data = Object.keys(BG.PF_VAR).flatMap((v) => ['Women', 'Men'].map((s) => {
    const p = BG.ED.map((e) => get(e, s, v));
    return {
      label: BG.L(s) + ' ' + BG.PF_VAR[v], v: p.map((r) => r.pct), d: p[2].pct - p[0].pct,
      tip: p.map((r) => BG.edLabel(r.edition) + ': ' + BG.n(r.pct, 0) + '%')
    };
  }));
  BG.trDots(el, data, {
    aria: BG.tr('Share of women and men aged 25 to 54 with each characteristic in 2002-03, 2009-10 and 2024-25', 'Porcentaje de mujeres y hombres de 25 a 54 años con cada característica en 2002-03, 2009-10 y 2024-25'),
    domain: [0, 100], tick: (d) => d + '%', rightW: 64,
    rightHead: BG.tr('Change', 'Cambio'), right: (d) => { const r = Math.round(d.d); return (r > 0 ? '+' : r < 0 ? '−' : '±') + Math.abs(r) + BG.tr(' pts', ' p.'); },
    rightCol: () => 'var(--color-fg)'
  });
});
