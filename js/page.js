dash.calc('by_activity', {
  title: 'Time by activity and sex',
  inputs: ['sexo_edad'],
  fn: (sexo_edad) => {
    const A = 'Actividad principal (1 y 2 dígitos)', K = 'Personas y tiempos (horas y minutos)';
    const num = (v) => { const s = String(v ?? '').trim(); const n = Number(s.replace(',', '.')); return s === '' || !Number.isFinite(n) ? null : n; };
    const names = { '0': 'Personal care', '01': 'Sleep', '02': 'Eating and drinking', '03': 'Other personal care', '1': 'Paid work', '11': 'Main and second job', '12': 'Work-related activities', '2': 'Study', '21': 'School or university', '22': 'Study in free time', '3': 'Household and family', '31': 'Cooking', '32': 'Household upkeep', '33': 'Laundry and clothing care', '34': 'Gardening and pet care', '35': 'Construction and repairs', '36': 'Shopping and services', '37': 'Household management', '38': 'Childcare', '39': 'Help to adult household members', '4': 'Volunteering and meetings', '41': 'Volunteering for an organisation', '42': 'Informal help to other households', '43': 'Civic and religious activities', '5': 'Social life and entertainment', '51': 'Social life', '52': 'Entertainment and culture', '53': 'Resting', '6': 'Sports and outdoor activities', '61': 'Physical exercise', '62': 'Productive exercise', '63': 'Sports-related activities', '7': 'Hobbies and computing', '71': 'Arts and hobbies', '72': 'Computing', '73': 'Games', '8': 'Mass media', '81': 'Reading', '82': 'Watching TV, DVDs or videos', '83': 'Radio and recordings', '9': 'Travel and unspecified time', '90': 'Other travel', '91': 'Commuting to and from work', '92': 'Travel for study', '93': 'Travel for household and family', '94': 'Travel for volunteering and meetings', '95': 'Travel for social life', '96': 'Travel for other leisure', '98': 'Travel to change location' };
    const idx = new Map(); const acts = [];
    for (const r of sexo_edad) {
      if (r.Edad !== 'Total') continue;
      idx.set(r.Sexo + '|' + r[A] + '|' + r[K], num(r.Total));
      if (!acts.includes(r[A])) acts.push(r[A]);
    }
    const mins = (s, a, k) => { const h = idx.get(s + '|' + a + '|' + k + ' (horas)'); const m = idx.get(s + '|' + a + '|' + k + ' (minutos)'); return h == null ? null : h * 60 + (m ?? 0); };
    return acts.map((a) => {
      const code = a.split(' ')[0];
      const h = mins('Hombre', a, 'Tiempo diario'), m = mins('Mujer', a, 'Tiempo diario');
      return { code, activity: BG.L(names[code]) ?? a.slice(a.indexOf(' ') + 1), main_group: code.length === 1, men: h, women: m,
        gap: h == null || m == null ? null : m - h,
        men_pct: idx.get('Hombre|' + a + '|Personas (%)') ?? null, women_pct: idx.get('Mujer|' + a + '|Personas (%)') ?? null,
        men_doers_min: mins('Hombre', a, 'DMD'), women_doers_min: mins('Mujer', a, 'DMD') };
    });
  }
});

dash.calc('summary', {
  title: 'Summary by sex',
  inputs: ['by_activity'],
  fn: (by_activity) => {
    const g = (c, f) => (by_activity.find((r) => r.code === c) || {})[f] ?? 0;
    const sum = (cs, f) => cs.reduce((s, c) => s + g(c, f), 0);
    const row = (f) => ({ paid_work: g('1', f), household: g('3', f), total_work: sum(['1', '3'], f), free_time: sum(['5', '6', '7', '8'], f) });
    const M = row('men'), W = row('women');
    const d = (a, b) => ({ paid_work: a.paid_work - b.paid_work, household: a.household - b.household, total_work: a.total_work - b.total_work, free_time: a.free_time - b.free_time });
    return [{ sex: 'Men', ...M }, { sex: 'Women', ...W }, { sex: 'Women minus men', ...d(W, M) }, { sex: 'Men minus women', ...d(M, W) }];
  }
});

dash.calc('by_age', {
  title: 'Time by sex and age',
  inputs: ['sexo_edad'],
  fn: (sexo_edad) => {
    const A = 'Actividad principal (1 y 2 dígitos)', K = 'Personas y tiempos (horas y minutos)';
    const num = (v) => { const s = String(v ?? '').trim(); const n = Number(s.replace(',', '.')); return s === '' || !Number.isFinite(n) ? null : n; };
    const groups = [['Menos de 25 años: De 10 a 15 años', '10-15'], ['Menos de 25 años: De 16 a 24 años', '16-24'], ['De 25 a 44 años', '25-44'], ['De 45 a 64 años', '45-64'], ['De 65 ó más años', '65 and over']];
    const ind = [['paid_work', ['1']], ['household', ['3']], ['total_work', ['1', '3']], ['free_time', ['5', '6', '7', '8']], ['cooking', ['31']], ['upkeep', ['32']], ['laundry', ['33']], ['childcare', ['38']], ['exercise', ['61']], ['games', ['73']], ['tv', ['82']]];
    const idx = new Map();
    for (const r of sexo_edad) idx.set(r.Sexo + '|' + r[A].split(' ')[0] + '|' + r.Edad + '|' + r[K], num(r.Total));
    const mins = (s, c, e) => { const h = idx.get(s + '|' + c + '|' + e + '|Tiempo diario (horas)'); const m = idx.get(s + '|' + c + '|' + e + '|Tiempo diario (minutos)'); return h == null ? null : h * 60 + (m ?? 0); };
    const sum = (s, cs, e) => { const v = cs.map((c) => mins(s, c, e)); return v.every((x) => x == null) ? null : v.reduce((a, x) => a + (x ?? 0), 0); };
    const out = [];
    for (const [e, age] of groups) for (const [indicator, cs] of ind) {
      const h = sum('Hombre', cs, e), m = sum('Mujer', cs, e);
      out.push({ age, indicator, men: h, women: m, gap: h == null || m == null ? null : m - h });
    }
    return out;
  }
});

dash.calc('household_change', {
  title: 'Change compared with living alone',
  inputs: ['household_age'],
  fn: (household_age) => household_age.map((r) => {
    const base = household_age.find((b) => b.household_type === 'Lives alone' && b.indicator === r.indicator && b.age_group === r.age_group) || {};
    const ch = (v, b) => v == null || b == null ? null : v - b;
    return { household_type: r.household_type, age_group: r.age_group, indicator: r.indicator, men: r.men, women: r.women, gap: r.gap,
      men_change: ch(r.men, base.men), women_change: ch(r.women, base.women), n_men: r.n_men, n_women: r.n_women };
  })
});

dash.calc('by_region', {
  title: 'Time by sex and autonomous community',
  inputs: ['sexo_ccaa'],
  fn: (sexo_ccaa) => {
    const C = 'Comunidades autónomas', A = 'Actividad principal (1 dígito)', K = 'Tiempo medio (horas y minutos)';
    const num = (v) => { const s = String(v ?? '').trim(); const n = Number(s.replace(',', '.')); return s === '' || !Number.isFinite(n) ? null : n; };
    const ind = [['paid_work', ['1']], ['household', ['3']], ['total_work', ['1', '3']], ['free_time', ['5', '6', '7', '8']], ['sport', ['6']], ['media', ['8']]];
    const name = (c) => { if (c === 'Total') return 'Spain (total)'; const p = c.split(', '); if (p[0] === 'Balears') return 'Balearic Islands'; if (p[0] === 'Canarias') return 'Canary Islands'; if (p[0] === 'Rioja') return 'La Rioja'; if (p[0] === 'País Vasco') return 'Basque Country'; if (p[0] === 'Comunitat Valenciana') return 'Valencia'; if (p[0] === 'Cataluña') return 'Catalonia'; if (p[0] === 'Andalucía') return 'Andalusia'; return p[0]; };
    const idx = new Map(); const regions = [];
    for (const r of sexo_ccaa) { idx.set(r.Sexo + '|' + r[C] + '|' + r[A].split(' ')[0] + '|' + r[K], num(r.Total)); if (!regions.includes(r[C])) regions.push(r[C]); }
    const mins = (s, c, a) => { const h = idx.get(s + '|' + c + '|' + a + '|Horas'); const m = idx.get(s + '|' + c + '|' + a + '|Minutos'); return h == null ? null : h * 60 + (m ?? 0); };
    const sum = (s, c, as) => { const v = as.map((a) => mins(s, c, a)); return v.every((x) => x == null) ? null : v.reduce((t, x) => t + (x ?? 0), 0); };
    const out = [];
    for (const c of regions) for (const [indicator, as] of ind) {
      const h = sum('Hombre', c, as), m = sum('Mujer', c, as);
      out.push({ region: BG.L(name(c)), indicator, men: h, women: m, gap: h == null || m == null ? null : m - h, spain_total: c === 'Total', small_sample: c === 'Ceuta' || c === 'Melilla' });
    }
    return out;
  }
});

window.BG = window.BG || {};
// Palette (palette.css): green for men, purple for women.
// Checked for protanopia/deuteranopia separation and contrast on light and dark surfaces.
BG.C = { men: '#579D2E', women: '#913CC3' };
BG.state = { modo: 'groups', edad: 'household', hogar: 'household', hogarEdad: 'All ages', ccaa: 'household' };
BG.selDraw = { edad: 'dumbbell-edad', hogar: 'dumbbell-hogar', hogarEdad: 'dumbbell-hogar', ccaa: 'dumbbell-ccaa' };
BG.hm = (v) => v == null ? '' : Math.floor(v / 60) + ' h ' + String(Math.round(v % 60)).padStart(2, '0') + ' min';
BG.abs = (v) => v == null ? '—' : String(Math.abs(Math.round(v)));
BG.sgn = (v) => v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v));
BG.mas = (dif) => BG.T.mas(dif);
BG.colDif = (dif) => dif == null || dif === 0 ? 'var(--color-fg-muted)' : dif > 0 ? BG.C.women : BG.C.men;
BG.dec = (v) => v == null ? '—' : BG.n(v);

BG.ready = (el, id) => {
  const d = dash.data(id);
  el.classList.toggle('dash-skeleton', d.status === 'loading');
  if (d.status === 'ok' && Array.isArray(d.data)) return d.data;
  el.replaceChildren();
  if (d.status === 'error') { const p = document.createElement('p'); p.className = 'bg-note'; p.textContent = BG.L('This data could not be loaded.'); el.append(p); }
  else el.append(document.createTextNode('—'));
  return null;
};

BG.tip = (el) => {
  const tt = document.createElement('div'); tt.className = 'bg-tt'; tt.hidden = true; el.append(tt);
  return {
    show(event, title, lines) {
      tt.replaceChildren();
      const t = document.createElement('div'); t.className = 'bg-tt-t'; t.textContent = title; tt.append(t);
      for (const l of lines) { const d = document.createElement('div'); d.textContent = l; tt.append(d); }
      tt.hidden = false;
      const [px, py] = d3.pointer(event, el);
      const w = tt.offsetWidth, W = el.clientWidth;
      tt.style.left = Math.max(0, Math.min(W - w, px + 12)) + 'px';
      tt.style.top = (py + 14) + 'px';
    },
    hide() { tt.hidden = true; }
  };
};

BG.labelWidth = (svg, labels) => {
  const g = svg.append('g'); let w = 0;
  for (const l of labels) { const t = g.append('text').text(l); w = Math.max(w, t.node().getComputedTextLength()); }
  g.remove(); return w;
};

BG.dumbbell = (el, rows, o) => {
  el.replaceChildren();
  const W = Math.max(280, el.clientWidth);
  const rowH = 28, top = 26, bottom = 6, right = 52;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img').attr('aria-label', o.aria);
  const left = Math.min(BG.labelWidth(svg, rows.map((r) => r.label)) + 14, W * 0.42);
  const H = top + rows.length * rowH + bottom; svg.attr('height', H);
  const max = d3.max(rows, (r) => Math.max(r.h ?? 0, r.m ?? 0)) || 1;
  const x = d3.scaleLinear().domain([0, max]).nice().range([left, W - right]);
  const ticks = x.ticks(Math.max(2, Math.floor((W - left - right) / 70)));
  svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', (d) => x(d)).attr('x2', (d) => x(d)).attr('y1', top - 6).attr('y2', H - bottom).style('stroke', 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(ticks).join('text').attr('x', (d) => x(d)).attr('y', top - 12).attr('text-anchor', 'middle').text((d) => d);
  svg.append('text').attr('x', W).attr('y', top - 12).attr('text-anchor', 'end').text(BG.L('Gap'));
  const tip = BG.tip(el);
  const g = svg.append('g').selectAll('g').data(rows).join('g').attr('transform', (d, i) => `translate(0,${top + i * rowH + rowH / 2})`);
  g.append('rect').attr('x', 0).attr('y', -rowH / 2).attr('width', W).attr('height', rowH).style('fill', 'transparent');
  g.append('text').attr('x', left - 12).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'bg-strong').style('font-weight', (d) => d.strong ? 600 : null).text((d) => d.label);
  g.filter((d) => d.h != null && d.m != null).append('line').attr('x1', (d) => x(d.h)).attr('x2', (d) => x(d.m)).style('stroke', 'var(--cds-chart-muted)').attr('stroke-width', 3);
  g.filter((d) => d.h != null).append('circle').attr('cx', (d) => x(d.h)).attr('r', 6).style('fill', BG.C.men);
  g.filter((d) => d.m != null).append('circle').attr('cx', (d) => x(d.m)).attr('r', 6).style('fill', BG.C.women);
  const dif = (d) => d.h == null || d.m == null ? null : d.m - d.h;
  g.append('text').attr('x', W).attr('dy', '0.35em').attr('text-anchor', 'end').style('fill', (d) => BG.colDif(dif(d))).style('font-weight', 600).style('font-variant-numeric', 'tabular-nums').text((d) => BG.abs(dif(d)));
  g.on('mousemove', (event, d) => tip.show(event, d.label, [
    BG.L('Men') + ': ' + (d.h == null ? BG.L('no data') : Math.round(d.h) + ' min (' + BG.hm(d.h) + ')'),
    BG.L('Women') + ': ' + (d.m == null ? BG.L('no data') : Math.round(d.m) + ' min (' + BG.hm(d.m) + ')'),
    BG.L('Gap') + ': ' + BG.mas(dif(d)), ...(d.more || [])
  ])).on('mouseleave', () => tip.hide());
};

document.querySelectorAll('.bg-modo').forEach((b) => b.addEventListener('click', () => {
  BG.state.modo = b.dataset.modo;
  document.querySelectorAll('.bg-modo').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  dash.draw('diverge');
}));
document.querySelectorAll('.bg-sel').forEach((s) => s.addEventListener('change', () => {
  BG.state[s.dataset.sel] = s.value;
  dash.draw(BG.selDraw[s.dataset.sel]);
}));

dash.draw('num', (el) => {
  const rows = BG.ready(el, el.dataset.source); if (!rows) return;
  const conds = (el.dataset.where || '').split('&').filter(Boolean).map((p) => p.split('=').map(decodeURIComponent));
  const r = rows.find((row) => conds.every(([k, v]) => String(row[k]) === v));
  const v = r ? r[el.dataset.field] : null;
  el.textContent = v == null ? '—' : BG.n(v, el.dataset.dec == null ? 1 : +el.dataset.dec);
});

dash.draw('diverge', (el) => {
  const rows = BG.ready(el, 'by_activity'); if (!rows) return;
  const detail = BG.state.modo === 'detail';
  const data = rows.filter((r) => r.gap != null && (detail ? r.code.length === 2 && Math.abs(r.gap) >= 2 : r.main_group))
    .sort((a, b) => b.gap - a.gap);
  el.replaceChildren();
  const W = Math.max(280, el.clientWidth), rowH = 26, top = 22, bottom = 4;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img')
    .attr('aria-label', BG.L('Gap in minutes a day between women and men by activity'));
  const left = Math.min(BG.labelWidth(svg, data.map((d) => d.activity)) + 14, W * 0.45);
  const H = top + data.length * rowH + bottom; svg.attr('height', H);
  const m = d3.max(data, (d) => Math.abs(d.gap)) || 1;
  const x = d3.scaleLinear().domain([-m, m]).range([left + 34, W - 34]);
  svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', top - 6).attr('y2', H).style('stroke', 'var(--cds-chart-axis)');
  svg.append('text').attr('x', x(0) - 6).attr('y', top - 10).attr('text-anchor', 'end').text(BG.L('← men more'));
  svg.append('text').attr('x', x(0) + 6).attr('y', top - 10).text(BG.L('women more →'));
  const tip = BG.tip(el);
  const g = svg.append('g').selectAll('g').data(data).join('g').attr('transform', (d, i) => `translate(0,${top + i * rowH})`);
  g.append('rect').attr('x', 0).attr('width', W).attr('height', rowH).style('fill', 'transparent');
  g.append('text').attr('x', left - 12).attr('y', rowH / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'bg-strong').text((d) => d.activity);
  g.append('rect').attr('x', (d) => Math.min(x(0), x(d.gap))).attr('y', 5).attr('height', rowH - 10)
    .attr('width', (d) => Math.max(1, Math.abs(x(d.gap) - x(0)))).attr('rx', 2)
    .style('fill', (d) => d.gap >= 0 ? BG.C.women : BG.C.men);
  g.append('text').attr('y', rowH / 2).attr('dy', '0.35em').style('font-variant-numeric', 'tabular-nums')
    .attr('x', (d) => d.gap >= 0 ? x(d.gap) + 5 : x(d.gap) - 5)
    .attr('text-anchor', (d) => d.gap >= 0 ? 'start' : 'end').style('fill', (d) => BG.colDif(d.gap)).style('font-weight', 600).text((d) => BG.abs(d.gap));
  g.on('mousemove', (event, d) => tip.show(event, d.activity, [
    BG.L('Gap') + ': ' + BG.mas(d.gap) + BG.T.aDay,
    BG.L('Men') + ': ' + d.men + BG.T.minDay + ' · ' + BG.dec(d.men_pct) + BG.T.doIt,
    BG.L('Women') + ': ' + d.women + BG.T.minDay + ' · ' + BG.dec(d.women_pct) + BG.T.doIt,
    BG.tr('Those who do it: ', 'Quienes lo hacen: ') + (d.men_doers_min ?? '—') + BG.tr(' min (men) · ', ' min (hombres) · ') + (d.women_doers_min ?? '—') + BG.tr(' min (women)', ' min (mujeres)')
  ])).on('mouseleave', () => tip.hide());
});

dash.draw('tabla-tareas', (el) => {
  const d = dash.data('by_activity');
  el.replaceChildren();
  if (d.status !== 'ok') return;
  const rows = d.data.filter((r) => r.code.length === 2 && r.code[0] === '3').sort((a, b) => (b.women_pct - b.men_pct) - (a.women_pct - a.men_pct));
  for (const r of rows) {
    const tr = document.createElement('tr'); tr.dataset.key = r.code;
    for (const v of [r.activity, BG.dec(r.men_pct), BG.dec(r.women_pct), r.men_doers_min ?? '—', r.women_doers_min ?? '—']) {
      const td = document.createElement('td'); td.textContent = String(v); tr.append(td);
    }
    el.append(tr);
  }
});

dash.draw('apilado-edad', (el) => {
  const rows = BG.ready(el, 'by_age'); if (!rows) return;
  const ages = [...new Set(rows.map((r) => r.age))];
  const get = (e, i) => rows.find((r) => r.age === e && r.indicator === i) || {};
  const data = [];
  for (const e of ages) for (const s of ['men', 'women']) {
    const remNA = get(e, 'paid_work')[s] == null;
    const rem = get(e, 'paid_work')[s] ?? 0, hog = get(e, 'household')[s] ?? 0;
    data.push({ age: e, sex: s, rem, hog, total: rem + hog, remNA });
  }
  el.replaceChildren();
  const W = Math.max(280, el.clientWidth), barH = 14, gapIn = 3, groupH = barH * 2 + gapIn + 14, top = 22;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img')
    .attr('aria-label', BG.L('Minutes a day of paid and household work by age and sex'));
  const left = BG.labelWidth(svg, ages.map(BG.L)) + 14, right = 44;
  const H = top + ages.length * groupH; svg.attr('height', H);
  const x = d3.scaleLinear().domain([0, d3.max(data, (d) => d.total) || 1]).nice().range([left, W - right]);
  const ticks = x.ticks(Math.max(2, Math.floor((W - left - right) / 70)));
  svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', (d) => x(d)).attr('x2', (d) => x(d)).attr('y1', top - 6).attr('y2', H).style('stroke', 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(ticks).join('text').attr('x', (d) => x(d)).attr('y', top - 10).attr('text-anchor', 'middle').text((d) => d);
  const tip = BG.tip(el);
  ages.forEach((e, i) => {
    const y0 = top + i * groupH + 4;
    svg.append('text').attr('x', left - 12).attr('y', y0 + barH + gapIn / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'bg-strong').text(BG.L(e));
  });
  const g = svg.append('g').selectAll('g').data(data).join('g').attr('transform', (d, j) => {
    const i = Math.floor(j / 2), k = j % 2; return `translate(0,${top + i * groupH + 4 + k * (barH + gapIn)})`;
  });
  const col = (d) => d.sex === 'men' ? BG.C.men : BG.C.women;
  g.append('rect').attr('x', x(0)).attr('height', barH).attr('width', (d) => x(d.rem) - x(0)).style('fill', col).style('opacity', 0.4);
  g.append('rect').attr('x', (d) => x(d.rem)).attr('height', barH).attr('width', (d) => x(d.rem + d.hog) - x(d.rem)).style('fill', col);
  g.append('text').attr('x', (d) => x(d.total) + 5).attr('y', barH / 2).attr('dy', '0.35em').style('font-variant-numeric', 'tabular-nums').text((d) => d.total);
  g.append('rect').attr('x', 0).attr('width', W).attr('height', barH + gapIn).style('fill', 'transparent');
  g.on('mousemove', (event, d) => tip.show(event, BG.ageLabel(d.age) + ' · ' + BG.L(d.sex === 'men' ? 'Men' : 'Women'), [
    BG.L('Paid work') + ': ' + (d.remNA ? BG.L('not measured at this age') : d.rem + ' min'), BG.L('Household and family') + ': ' + d.hog + ' min', 'Total: ' + d.total + ' min (' + BG.hm(d.total) + ')'
  ])).on('mouseleave', () => tip.hide());
});

// Couples (microdata): paid and unpaid work of each partner by who has a job. Same shading as the chart by age:
// light = paid work, dark = household and family.
dash.draw('parejas', (el) => {
  const rows = BG.ready(el, 'parejas'); if (!rows) return;
  const groups = ['All couples', 'Both work', 'Only he works', 'Only she works', 'Neither works'];
  const NAME = { 'All couples': BG.tr('All couples', 'Todas las parejas'), 'Both work': BG.tr('Both have a job', 'Trabajan los dos'), 'Only he works': BG.tr('Only he has a job', 'Solo trabaja él'), 'Only she works': BG.tr('Only she has a job', 'Solo trabaja ella'), 'Neither works': BG.tr('Neither has a job', 'No trabaja ninguno') };
  const get = (g, s) => rows.find((r) => r.group === g && r.sex === s);
  el.replaceChildren();
  const W = Math.max(280, el.clientWidth), barH = 20, gapIn = 4, headH = 26, groupH = headH + barH * 2 + gapIn + 18, top = 18;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img')
    .attr('aria-label', BG.tr('Hours a day of paid and unpaid work of each partner in couples, by who has a job', 'Horas al día de trabajo pagado y sin pagar de cada miembro de la pareja, según quién tiene empleo'));
  const sexName = { Women: BG.tr('She', 'Ella'), Men: BG.tr('He', 'Él') };
  const left = BG.labelWidth(svg, Object.values(sexName)) + 12, right = 50;
  const H = top + groups.length * groupH; svg.attr('height', H);
  const x = d3.scaleLinear().domain([0, Math.max(540, d3.max(rows, (r) => r.total))]).range([left, W - right]);
  const ticks = d3.range(0, x.domain()[1] + 1, W < 500 ? 240 : 120);
  svg.append('g').selectAll('text').data(ticks).join('text').attr('x', (d) => x(d)).attr('y', top - 10).attr('text-anchor', 'middle').text((d) => d / 60 + ' h');
  const tip = BG.tip(el);
  const fits = (v, txt) => x(v) - x(0) > txt.length * 7 + 8;
  groups.forEach((gname, i) => {
    const y0 = top + i * groupH + 4, w = get(gname, 'Women');
    // grid only behind the bars, so it never crosses the group titles
    svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', (d) => x(d)).attr('x2', (d) => x(d)).attr('y1', y0 + headH - 4).attr('y2', y0 + headH + barH * 2 + gapIn + 4).style('stroke', (d) => d ? 'var(--cds-chart-grid)' : 'var(--cds-chart-axis)');
    svg.append('text').attr('x', 0).attr('y', y0 + 12).attr('class', 'bg-strong').style('font-weight', 600)
      .text(NAME[gname] + (gname === 'All couples' ? '' : ' · ' + BG.n(w.couples_pct, 0) + BG.tr('% of couples', '% de las parejas')));
    ['Women', 'Men'].forEach((sex, k) => {
      const d = get(gname, sex), col = sex === 'Men' ? BG.C.men : BG.C.women, y = y0 + headH + k * (barH + gapIn);
      const g = svg.append('g').attr('transform', `translate(0,${y})`);
      g.append('text').attr('x', left - 8).attr('y', barH / 2).attr('dy', '0.35em').attr('text-anchor', 'end').text(sexName[sex]);
      g.append('rect').attr('x', x(0)).attr('height', barH).attr('width', Math.max(0, x(d.paid) - x(0))).style('fill', col).style('opacity', 0.4);
      g.append('rect').attr('x', x(d.paid) + (d.paid > 5 ? 2 : 0)).attr('height', barH).attr('width', Math.max(0, x(d.total) - x(d.paid) - (d.paid > 5 ? 2 : 0))).style('fill', col);
      if (fits(d.paid, BG.hhmm(d.paid))) g.append('text').attr('x', x(d.paid / 2)).attr('y', barH / 2).attr('dy', '0.35em').attr('text-anchor', 'middle').attr('class', 'bg-strong').style('font-variant-numeric', 'tabular-nums').text(BG.hhmm(d.paid));
      if (fits(d.unpaid, BG.hhmm(d.unpaid))) g.append('text').attr('x', x(d.paid + d.unpaid / 2)).attr('y', barH / 2).attr('dy', '0.35em').attr('text-anchor', 'middle').style('fill', '#FFFFFF').style('font-variant-numeric', 'tabular-nums').text(BG.hhmm(d.unpaid));
      g.append('text').attr('x', x(d.total) + 6).attr('y', barH / 2).attr('dy', '0.35em').attr('class', 'bg-strong').style('font-weight', 600).style('font-variant-numeric', 'tabular-nums').text(BG.hhmm(d.total));
      g.append('rect').attr('x', 0).attr('width', W).attr('height', barH + gapIn).style('fill', 'transparent')
        .on('mousemove', (event) => tip.show(event, NAME[gname] + ' · ' + (sex === 'Men' ? BG.L('Men') : BG.L('Women')), [
          BG.L('Paid work') + ': ' + BG.hhmm(d.paid), BG.tr('Unpaid (household and family): ', 'Sin pagar (hogar y familia): ') + BG.hhmm(d.unpaid),
          'Total: ' + BG.hhmm(d.total) + ' · ' + BG.n(d.paid_share, 0) + BG.tr('% paid', '% pagado'), BG.tr('Couples in the sample: ', 'Parejas en la muestra: ') + d.n.toLocaleString(BG.LANG === 'es' ? 'es-ES' : 'en-GB')
        ])).on('mouseleave', () => tip.hide());
    });
  });
});

// Household and family care by education, income and occupation (microdata, ages 25-64).
BG.CLASE = 'Education';
BG.CLASE_NAME = {
  'All aged 25-64': BG.tr('All aged 25-64', 'Todos de 25 a 64'),
  Low: BG.tr('Up to lower secondary', 'Hasta la ESO'), Medium: BG.tr('Upper secondary or vocational', 'Bachillerato o FP'), University: BG.tr('University', 'Universitarios'),
  'Quintile 1': BG.tr('Poorest 20%', '20% más pobre'), 'Quintile 2': BG.tr('Second 20%', 'Segundo 20%'), 'Quintile 3': BG.tr('Middle 20%', '20% central'), 'Quintile 4': BG.tr('Fourth 20%', 'Cuarto 20%'), 'Quintile 5': BG.tr('Richest 20%', '20% más rico'),
  'Managers and professionals': BG.tr('Managers and professionals', 'Directivos y profesionales'), 'Technicians and clerical': BG.tr('Technicians and clerical', 'Técnicos y administrativos'),
  'Services and sales': BG.tr('Services and sales', 'Servicios y ventas'), Manual: BG.tr('Manual work', 'Trabajos manuales')
};
// Shorter names on narrow screens, where the label column is limited.
BG.CLASE_SHORT = {
  'All aged 25-64': BG.tr('All 25-64', 'Todos 25-64'), Low: BG.tr('Lower secondary', 'Hasta ESO'), Medium: BG.tr('Upper sec. / VET', 'Bachiller. / FP'), University: BG.tr('University', 'Universidad'),
  'Managers and professionals': BG.tr('Managers, prof.', 'Directivos, prof.'), 'Technicians and clerical': BG.tr('Technicians, clerks', 'Técnicos, admin.'),
  'Services and sales': BG.tr('Services, sales', 'Servicios, ventas'), Manual: BG.tr('Manual work', 'Manuales')
};
BG.claseName = (el, g) => (el.clientWidth < 520 && BG.CLASE_SHORT[g]) || BG.CLASE_NAME[g];
BG.claseRows = (rows) => rows.filter((r) => r.dim === 'All' || r.dim === BG.CLASE);
document.querySelectorAll('.bg-clase').forEach((b) => b.addEventListener('click', () => {
  BG.CLASE = b.dataset.v;
  document.querySelectorAll('.bg-clase').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  dash.draw('clase'); dash.draw('clase-help');
}));
dash.draw('clase', (el) => {
  const rows = BG.ready(el, 'clase'); if (!rows) return;
  BG.dumbbell(el, BG.claseRows(rows).map((r) => ({
    label: BG.claseName(el, r.group), strong: r.dim === 'All', h: r.men, m: r.women,
    more: [BG.L('Paid work') + ': ' + BG.L('Women').toLowerCase() + ' ' + r.women_paid + ' min, ' + BG.L('Men').toLowerCase() + ' ' + r.men_paid + ' min',
      BG.tr('Sample: ', 'Muestra: ') + r.n_women + BG.tr(' women, ', ' mujeres, ') + r.n_men + BG.tr(' men', ' hombres')]
  })), { aria: BG.tr('Minutes a day of household and family care of women and men aged 25 to 64 by ', 'Minutos al día de hogar y familia de mujeres y hombres de 25 a 64 años por ') + BG.CLASE.toLowerCase() });
});
dash.draw('clase-help', (el) => {
  const rows = BG.ready(el, 'clase'); if (!rows) return;
  const data = BG.claseRows(rows);
  el.replaceChildren();
  const W = Math.max(280, el.clientWidth), rowH = 24, top = 4;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img')
    .attr('aria-label', BG.tr('Share of people whose household pays for help with housework', '% de personas en hogares que pagan ayuda para las tareas domésticas'));
  const left = Math.min(BG.labelWidth(svg, data.map((r) => BG.claseName(el, r.group))) + 14, W * 0.42), right = 44;
  const H = top + data.length * rowH; svg.attr('height', H);
  const x = d3.scaleLinear().domain([0, Math.max(15, d3.max(data, (r) => r.help_pct))]).range([left, W - right]);
  const g = svg.append('g').selectAll('g').data(data).join('g').attr('transform', (d, i) => `translate(0,${top + i * rowH})`);
  g.append('text').attr('x', left - 12).attr('y', rowH / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'bg-strong').style('font-weight', (d) => d.dim === 'All' ? 600 : null).text((d) => BG.claseName(el, d.group));
  g.append('rect').attr('x', x(0)).attr('y', 5).attr('height', rowH - 10).attr('width', (d) => Math.max(1, x(d.help_pct) - x(0))).attr('rx', 2).style('fill', 'var(--tr-e2)');
  g.append('text').attr('x', (d) => x(d.help_pct) + 6).attr('y', rowH / 2).attr('dy', '0.35em').style('font-variant-numeric', 'tabular-nums').text((d) => BG.n(d.help_pct, 0) + '%');
});

dash.draw('dumbbell-edad', (el) => {
  const rows = BG.ready(el, 'by_age'); if (!rows) return;
  const ind = BG.state.edad;
  BG.dumbbell(el, rows.filter((r) => r.indicator === ind).map((r) => ({ label: BG.L(r.age), h: r.men, m: r.women })),
    { aria: BG.L('Minutes a day for men and women by age') });
});

dash.draw('dumbbell-hogar', (el) => {
  const rows = BG.ready(el, 'household_change'); if (!rows) return;
  const ind = BG.state.hogar, age = BG.state.hogarEdad;
  const order = ['Lives alone', 'Couple without children', 'Couple with children', 'Single parent with children', 'Other household'];
  const data = order.map((t) => rows.find((r) => r.indicator === ind && r.age_group === age && r.household_type === t)).filter(Boolean);
  el.replaceChildren();
  const W = Math.max(280, el.clientWidth), barH = 14, gapIn = 3, groupH = barH * 2 + gapIn + 18, top = 28, right = 48;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img')
    .attr('aria-label', BG.L('Change in minutes a day compared with living alone, by household type and sex'));
  const small = (d) => Math.min(d.n_men ?? 0, d.n_women ?? 0) < 100;
  const labels = data.map((d) => BG.L(d.household_type === 'Lives alone' ? 'Lives alone (baseline)' : d.household_type) + (small(d) ? ' †' : ''));
  const left = Math.min(BG.labelWidth(svg, labels) + 14, W * 0.4);
  const H = top + data.length * groupH; svg.attr('height', H);
  const ext = d3.max(data, (d) => Math.max(Math.abs(d.men_change ?? 0), Math.abs(d.women_change ?? 0))) || 1;
  const x = d3.scaleLinear().domain([-ext, ext]).range([left + 34, W - right - 34]);
  svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', top - 8).attr('y2', H).style('stroke', 'var(--cds-chart-axis)');
  svg.append('text').attr('x', x(0) - 6).attr('y', top - 12).attr('text-anchor', 'end').text(BG.L('← fewer min than alone'));
  svg.append('text').attr('x', x(0) + 6).attr('y', top - 12).text(BG.L('more than alone →'));
  svg.append('text').attr('x', W).attr('y', top - 12).attr('text-anchor', 'end').text(BG.L('Gap'));
  const tip = BG.tip(el);
  data.forEach((d, i) => {
    const base = d.household_type === 'Lives alone';
    const grp = svg.append('g').attr('transform', `translate(0,${top + i * groupH + 6})`);
    if (i > 0) grp.append('line').attr('x1', 0).attr('x2', W).attr('y1', -9).attr('y2', -9).style('stroke', 'var(--cds-chart-grid)');
    grp.append('text').attr('x', left - 12).attr('y', barH + gapIn / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'bg-strong').style('font-weight', base ? 600 : null).text(labels[i]);
    grp.append('text').attr('x', W).attr('y', barH + gapIn / 2).attr('dy', '0.35em').attr('text-anchor', 'end').style('fill', BG.colDif(d.gap)).style('font-weight', 600).style('font-variant-numeric', 'tabular-nums').text(BG.abs(d.gap));
    [['men', d.men, d.men_change, BG.C.men], ['women', d.women, d.women_change, BG.C.women]].forEach(([sex, v, c, colr], k) => {
      const row = grp.append('g').attr('transform', `translate(0,${k * (barH + gapIn)})`);
      if (base) {
        row.append('circle').attr('cx', x(0)).attr('cy', barH / 2).attr('r', 4).style('fill', colr);
        row.append('text').attr('x', x(0) + 10).attr('y', barH / 2).attr('dy', '0.35em').style('font-variant-numeric', 'tabular-nums')
          .text(BG.L(sex === 'men' ? 'Men' : 'Women') + ': ' + (v == null ? BG.L('no data') : Math.round(v) + BG.T.minDay));
      } else if (c != null) {
        row.append('rect').attr('x', Math.min(x(0), x(c))).attr('height', barH).attr('width', Math.max(1, Math.abs(x(c) - x(0)))).attr('rx', 2).style('fill', colr);
        row.append('text').attr('x', c >= 0 ? x(c) + 5 : x(c) - 5).attr('y', barH / 2).attr('dy', '0.35em')
          .attr('text-anchor', c >= 0 ? 'start' : 'end').attr('class', 'bg-strong').style('font-variant-numeric', 'tabular-nums').text(BG.sgn(c));
      }
      row.append('rect').attr('x', 0).attr('width', W).attr('height', barH + gapIn).style('fill', 'transparent')
        .on('mousemove', (event) => tip.show(event, labels[i] + ' · ' + BG.L(sex === 'men' ? 'Men' : 'Women'), [
          BG.L('Minutes a day') + ': ' + (v == null ? BG.L('no data') : Math.round(v)),
          base ? BG.L('This is the baseline') : BG.tr('Change from living alone: ', 'Cambio respecto a vivir solo: ') + (c == null ? BG.L('no data') : BG.sgn(c) + ' min'),
          BG.tr('Gap in this household: ', 'Brecha en este hogar: ') + BG.mas(d.gap),
          BG.tr('Sample: ', 'Muestra: ') + (sex === 'men' ? d.n_men : d.n_women) + ' ' + BG.L(sex === 'men' ? 'Men' : 'Women').toLowerCase() + ' (' + BG.L(d.age_group).toLowerCase() + ')'
        ])).on('mouseleave', () => tip.hide());
    });
  });
});

dash.draw('dumbbell-ccaa', (el) => {
  const rows = BG.ready(el, 'by_region'); if (!rows) return;
  const ind = BG.state.ccaa;
  const data = rows.filter((r) => r.indicator === ind).sort((a, b) => (b.gap ?? 0) - (a.gap ?? 0))
    .map((r) => ({ label: r.region + (r.small_sample ? ' *' : ''), h: r.men, m: r.women, strong: r.spain_total }));
  BG.dumbbell(el, data, { aria: BG.L('Minutes a day for men and women by autonomous community') });
});

BG.extremo = (el, which, field) => {
  const rows = BG.ready(el, 'by_region'); if (!rows) return;
  const c = rows.filter((r) => r.indicator === 'household' && !r.spain_total && !r.small_sample);
  if (!c.length) { el.textContent = '—'; return; }
  const r = c.reduce((a, b) => (which === 'min' ? b.gap < a.gap : b.gap > a.gap) ? b : a);
  el.textContent = field === 'region' ? r.region : String(r.gap);
};
dash.draw('ccaa-min-valor', (el) => BG.extremo(el, 'min', 'gap'));
dash.draw('ccaa-min-nombre', (el) => BG.extremo(el, 'min', 'region'));
dash.draw('ccaa-max-valor', (el) => BG.extremo(el, 'max', 'gap'));
dash.draw('ccaa-max-nombre', (el) => BG.extremo(el, 'max', 'region'));

// ---------- A day in Spain, by age ----------

dash.calc('day_by_age', {
  title: 'A day by age: minutes in each main activity group',
  inputs: ['sexo_edad'],
  fn: (sexo_edad) => {
    const A = 'Actividad principal (1 y 2 dígitos)', K = 'Personas y tiempos (horas y minutos)';
    const num = (v) => { const s = String(v ?? '').trim(); const n = Number(s.replace(',', '.')); return s === '' || !Number.isFinite(n) ? null : n; };
    const sexes = [['Ambos sexos', 'All'], ['Mujer', 'Women'], ['Hombre', 'Men']];
    const ages = [['Menos de 25 años: De 10 a 15 años', '10-15'], ['Menos de 25 años: De 16 a 24 años', '16-24'], ['De 25 a 44 años', '25-44'], ['De 45 a 64 años', '45-64'], ['De 65 ó más años', '65 and over'], ['Total', 'All ages']];
    const names = { '01': 'Sleep', '0r': 'Meals and personal care', '1': 'Paid work', '2': 'Study', '3': 'Household and family', '4': 'Volunteering and meetings', '5': 'Social life and entertainment', '6': 'Sports and outdoor activities', '7': 'Hobbies and computing', '8': 'Mass media (mostly TV)', '9': 'Travel' };
    const idx = new Map();
    for (const r of sexo_edad) idx.set(r.Sexo + '|' + r[A].split(' ')[0] + '|' + r.Edad + '|' + r[K], num(r.Total));
    const out = [];
    const mins = (s, code, e) => { const h = idx.get(s + '|' + code + '|' + e + '|Tiempo diario (horas)'), m = idx.get(s + '|' + code + '|' + e + '|Tiempo diario (minutos)'); return h == null ? null : h * 60 + (m ?? 0); };
    for (const [s, sex] of sexes) for (const [e, age] of ages) for (const code of Object.keys(names)) {
      // Meals and personal care = group 0 minus sleep, so each bar still adds up to INE's 24 h.
      const v = code === '0r' ? (mins(s, '0', e) == null || mins(s, '01', e) == null ? null : mins(s, '0', e) - mins(s, '01', e)) : mins(s, code, e);
      out.push({ sex, age, code, activity: BG.L(names[code]), min: v });
    }
    return out;
  }
});

// Stack order: obligations from the left, sleep at the right end (both ends stay aligned, every bar is 24 h).
BG.DAY = {
  order: ['2', '1', '3', '9', '4', '5', '6', '7', '8', '0r', '01'],
  // palette.css steps; adjacent pairs checked for protan/deutan/tritan separation (all >= 8.7 ΔE) and normal vision (>= 23)
  fill: { '2': '#3CB1C3', '1': '#1F6671', '3': '#C34E3C', '9': 'var(--act-travel)', '4': '#EDAEA2', '5': '#B263E5', '6': '#6EC33C', '7': '#407520', '8': '#66288A', '0r': '#7B8285', '01': 'var(--act-sleep)' },
  ink: { '2': '#191B1C', '1': '#FFFFFF', '3': '#FFFFFF', '9': 'var(--act-travel-ink)', '4': '#191B1C', '5': '#191B1C', '6': '#191B1C', '7': '#FFFFFF', '8': '#FFFFFF', '0r': '#191B1C', '01': 'var(--act-sleep-ink)' },
  sex: 'All', focus: null
};
BG.hhmm = (v) => v == null ? '—' : Math.floor(v / 60) + 'h' + String(Math.round(v % 60)).padStart(2, '0');

dash.draw('hm', (el) => {
  const rows = BG.ready(el, el.dataset.source); if (!rows) return;
  const conds = (el.dataset.where || '').split('&').filter(Boolean).map((p) => p.split('=').map(decodeURIComponent));
  const r = rows.find((row) => conds.every(([k, v]) => String(row[k]) === v));
  const v = r ? r[el.dataset.field] : null;
  el.textContent = v == null ? '—' : (v >= 60 ? Math.floor(v / 60) + ' h ' + String(Math.round(v % 60)).padStart(2, '0') + ' min' : Math.round(v) + ' min');
});

dash.draw('day-legend', (el) => {
  el.replaceChildren();
  const d = dash.data('day_by_age'); if (d.status !== 'ok') return;
  const name = Object.fromEntries(d.data.slice(0, 11).map((r) => [r.code, r.activity]));
  for (const c of BG.DAY.order) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'bg-leg-btn';
    b.setAttribute('aria-pressed', String(BG.DAY.focus === c));
    if (BG.DAY.focus && BG.DAY.focus !== c) b.classList.add('bg-dim');
    const sw = document.createElement('span'); sw.className = 'bg-sq'; sw.style.background = BG.DAY.fill[c];
    b.append(sw, document.createTextNode(name[c]));
    b.addEventListener('click', () => { BG.DAY.focus = BG.DAY.focus === c ? null : c; dash.draw('day-legend'); dash.draw('day-stack'); });
    el.append(b);
  }
});

dash.draw('day-stack', (el) => {
  const rows = BG.ready(el, 'day_by_age'); if (!rows) return;
  const sex = BG.DAY.sex, focus = BG.DAY.focus;
  const ages = ['10-15', '16-24', '25-44', '45-64', '65 and over', 'All ages'];
  el.replaceChildren();
  const W = Math.max(300, el.clientWidth), barH = 34, rowGap = 14, top = 24, sep = 16;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img')
    .attr('aria-label', BG.L('Stacked bars of 24 hours for each age group, split into ten activity groups'));
  const left = BG.labelWidth(svg, ages.map((a) => BG.L(a === 'All ages' ? 'All, 10 and over' : a))) + 14, right = 4;
  const yOf = (i) => top + i * (barH + rowGap) + (i === ages.length - 1 ? sep : 0);
  const H = yOf(ages.length - 1) + barH + 4; svg.attr('height', H);
  const x = d3.scaleLinear().domain([0, 1440]).range([left, W - right]);
  const hours = d3.range(0, 25, W < 600 ? 6 : 3);
  svg.append('g').selectAll('line').data(hours).join('line').attr('x1', (h) => x(h * 60)).attr('x2', (h) => x(h * 60)).attr('y1', top - 6).attr('y2', H).style('stroke', 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(hours).join('text').attr('x', (h) => x(h * 60)).attr('y', top - 10)
    .attr('text-anchor', (h) => h === 0 ? 'start' : h === 24 ? 'end' : 'middle').text((h) => h + ' h');
  svg.append('line').attr('x1', 0).attr('x2', W).attr('y1', yOf(ages.length - 1) - sep / 2 - rowGap / 2).attr('y2', yOf(ages.length - 1) - sep / 2 - rowGap / 2).style('stroke', 'var(--color-border-line)');
  const tip = BG.tip(el);
  ages.forEach((age, i) => {
    const y = yOf(i);
    svg.append('text').attr('x', left - 10).attr('y', y + barH / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'bg-strong')
      .style('font-weight', age === 'All ages' ? 600 : null).text(BG.L(age === 'All ages' ? 'All, 10 and over' : age));
    const segs = BG.DAY.order.map((c) => rows.find((r) => r.sex === sex && r.age === age && r.code === c)).filter(Boolean);
    let acc = 0;
    const prev = i > 0 && i < ages.length - 1 ? ages[i - 1] : null;
    for (const s of segs) {
      const v = s.min ?? 0, x0 = x(acc), x1 = x(acc + v); acc += v;
      if (v <= 0) continue;
      const g = svg.append('g').style('opacity', focus && focus !== s.code ? 0.22 : 1);
      g.append('rect').attr('x', x0).attr('y', y).attr('width', Math.max(0.5, x1 - x0 - 2)).attr('height', barH).attr('rx', 2).style('fill', BG.DAY.fill[s.code]);
      const w = x1 - x0 - 2, lab = BG.hhmm(v);
      if (w >= 40 || (focus === s.code && w >= 26)) {
        g.append('text').attr('x', x0 + w / 2).attr('y', y + barH / 2).attr('dy', '0.35em').attr('text-anchor', 'middle')
          .style('fill', BG.DAY.ink[s.code]).style('font-weight', 600).style('font-size', w >= 40 ? '11.5px' : '10px').text(lab);
      }
      const pv = prev ? (rows.find((r) => r.sex === sex && r.age === prev && r.code === s.code) || {}).min : null;
      g.append('rect').attr('x', x0).attr('y', y - rowGap / 2).attr('width', Math.max(4, x1 - x0)).attr('height', barH + rowGap).style('fill', 'transparent')
        .on('mousemove', (event) => tip.show(event, BG.ageLabel(age) + ' · ' + s.activity, [
          BG.hm(v) + BG.T.aDay + ' (' + Math.round(v / 14.4) + BG.tr('% of the day)', '% del día)'),
          ...(prev && pv != null ? [(v - pv === 0 ? BG.tr('Same as age ', 'Igual que a los ') : BG.sgn(v - pv) + BG.tr(' min compared with age ', ' min respecto a los ')) + BG.L(prev) + BG.tr('', ' años')] : []),
          ...(s.code === '1' && age === '10-15' ? [BG.L('Paid work is not measured at this age')] : [])
        ])).on('mouseleave', () => tip.hide())
        .on('click', () => { BG.DAY.focus = BG.DAY.focus === s.code ? null : s.code; dash.draw('day-legend'); dash.draw('day-stack'); });
    }
  });
});

dash.draw('day-table', (el) => {
  const d = dash.data('day_by_age'); el.replaceChildren(); if (d.status !== 'ok') return;
  const sex = BG.DAY.sex, ages = ['10-15', '16-24', '25-44', '45-64', '65 and over', 'All ages'];
  const thead = document.createElement('thead'), hr = document.createElement('tr');
  for (const h of ['Activity', ...ages].map(BG.L)) { const th = document.createElement('th'); th.textContent = h; hr.append(th); }
  thead.append(hr);
  const tb = document.createElement('tbody');
  for (const c of BG.DAY.order) {
    const tr = document.createElement('tr');
    const r0 = d.data.find((r) => r.code === c);
    const td0 = document.createElement('td'); const sw = document.createElement('span'); sw.className = 'bg-sq'; sw.style.background = BG.DAY.fill[c];
    td0.append(sw, document.createTextNode(r0.activity)); tr.append(td0);
    for (const a of ages) { const r = d.data.find((x) => x.sex === sex && x.age === a && x.code === c); const td = document.createElement('td'); td.textContent = r && r.min != null ? BG.hhmm(r.min) : '—'; tr.append(td); }
    tb.append(tr);
  }
  el.append(thead, tb);
});

document.querySelectorAll('.bg-daysex').forEach((b) => b.addEventListener('click', () => {
  BG.DAY.sex = b.dataset.sex;
  document.querySelectorAll('.bg-daysex').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  dash.draw('day-stack'); dash.draw('day-table');
}));

// ---------- Tabs ----------
BG.showTab = (id, push) => {
  document.querySelectorAll('.bg-tab').forEach((t) => {
    const on = t.dataset.tab === id;
    t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  if (push) history.replaceState(null, '', id === 'gap' ? location.pathname : '#' + id);
  document.querySelectorAll('.bg-lang').forEach((a) => { a.hash = id === 'gap' ? '' : id; });
  // On phones the tabs are one scrolling row: bring the selected one into view.
  const nav = document.querySelector('.bg-tabs'), sel = document.querySelector('.bg-tab[aria-selected="true"]');
  if (nav && sel && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = sel.offsetLeft - nav.offsetLeft - 16;
  dash.drawAll();
};
document.querySelectorAll('.bg-tab').forEach((t, i, all) => {
  t.addEventListener('click', () => BG.showTab(t.dataset.tab, true));
  t.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const n = all[(i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length]; n.focus(); BG.showTab(n.dataset.tab, true);
  });
});
