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
      return { code, activity: names[code] ?? a.slice(a.indexOf(' ') + 1), main_group: code.length === 1, men: h, women: m,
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
      out.push({ region: name(c), indicator, men: h, women: m, gap: h == null || m == null ? null : m - h, spain_total: c === 'Total', small_sample: c === 'Ceuta' || c === 'Melilla' });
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
BG.mas = (dif) => dif == null ? 'no data' : dif === 0 ? 'no difference' : (dif > 0 ? 'women' : 'men') + ' spend ' + Math.abs(Math.round(dif)) + ' min more';
BG.colDif = (dif) => dif == null || dif === 0 ? 'var(--color-fg-muted)' : dif > 0 ? BG.C.women : BG.C.men;
BG.dec = (v) => v == null ? '—' : String(v);

BG.ready = (el, id) => {
  const d = dash.data(id);
  el.classList.toggle('dash-skeleton', d.status === 'loading');
  if (d.status === 'ok' && Array.isArray(d.data)) return d.data;
  el.replaceChildren();
  if (d.status === 'error') { const p = document.createElement('p'); p.className = 'bg-note'; p.textContent = 'This data could not be loaded.'; el.append(p); }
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
  svg.append('text').attr('x', W).attr('y', top - 12).attr('text-anchor', 'end').text('Gap');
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
    'Men: ' + (d.h == null ? 'no data' : Math.round(d.h) + ' min (' + BG.hm(d.h) + ')'),
    'Women: ' + (d.m == null ? 'no data' : Math.round(d.m) + ' min (' + BG.hm(d.m) + ')'),
    'Gap: ' + BG.mas(dif(d))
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
  el.textContent = v == null ? '—' : String(Number.isInteger(v) ? v : Math.round(v * 10) / 10);
});

dash.draw('diverge', (el) => {
  const rows = BG.ready(el, 'by_activity'); if (!rows) return;
  const detail = BG.state.modo === 'detail';
  const data = rows.filter((r) => r.gap != null && (detail ? r.code.length === 2 && Math.abs(r.gap) >= 2 : r.main_group))
    .sort((a, b) => b.gap - a.gap);
  el.replaceChildren();
  const W = Math.max(280, el.clientWidth), rowH = 26, top = 22, bottom = 4;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img')
    .attr('aria-label', 'Gap in minutes a day between women and men by activity');
  const left = Math.min(BG.labelWidth(svg, data.map((d) => d.activity)) + 14, W * 0.45);
  const H = top + data.length * rowH + bottom; svg.attr('height', H);
  const m = d3.max(data, (d) => Math.abs(d.gap)) || 1;
  const x = d3.scaleLinear().domain([-m, m]).range([left + 34, W - 34]);
  svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', top - 6).attr('y2', H).style('stroke', 'var(--cds-chart-axis)');
  svg.append('text').attr('x', x(0) - 6).attr('y', top - 10).attr('text-anchor', 'end').text('← men more');
  svg.append('text').attr('x', x(0) + 6).attr('y', top - 10).text('women more →');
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
    'Gap: ' + BG.mas(d.gap) + ' a day',
    'Men: ' + d.men + ' min/day · ' + BG.dec(d.men_pct) + '% do it',
    'Women: ' + d.women + ' min/day · ' + BG.dec(d.women_pct) + '% do it',
    'Those who do it: ' + (d.men_doers_min ?? '—') + ' min (men) · ' + (d.women_doers_min ?? '—') + ' min (women)'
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
    .attr('aria-label', 'Minutes a day of paid and household work by age and sex');
  const left = BG.labelWidth(svg, ages) + 14, right = 44;
  const H = top + ages.length * groupH; svg.attr('height', H);
  const x = d3.scaleLinear().domain([0, d3.max(data, (d) => d.total) || 1]).nice().range([left, W - right]);
  const ticks = x.ticks(Math.max(2, Math.floor((W - left - right) / 70)));
  svg.append('g').selectAll('line').data(ticks).join('line').attr('x1', (d) => x(d)).attr('x2', (d) => x(d)).attr('y1', top - 6).attr('y2', H).style('stroke', 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(ticks).join('text').attr('x', (d) => x(d)).attr('y', top - 10).attr('text-anchor', 'middle').text((d) => d);
  const tip = BG.tip(el);
  ages.forEach((e, i) => {
    const y0 = top + i * groupH + 4;
    svg.append('text').attr('x', left - 12).attr('y', y0 + barH + gapIn / 2).attr('dy', '0.35em').attr('text-anchor', 'end').attr('class', 'bg-strong').text(e);
  });
  const g = svg.append('g').selectAll('g').data(data).join('g').attr('transform', (d, j) => {
    const i = Math.floor(j / 2), k = j % 2; return `translate(0,${top + i * groupH + 4 + k * (barH + gapIn)})`;
  });
  const col = (d) => d.sex === 'men' ? BG.C.men : BG.C.women;
  g.append('rect').attr('x', x(0)).attr('height', barH).attr('width', (d) => x(d.rem) - x(0)).style('fill', col).style('opacity', 0.4);
  g.append('rect').attr('x', (d) => x(d.rem)).attr('height', barH).attr('width', (d) => x(d.rem + d.hog) - x(d.rem)).style('fill', col);
  g.append('text').attr('x', (d) => x(d.total) + 5).attr('y', barH / 2).attr('dy', '0.35em').style('font-variant-numeric', 'tabular-nums').text((d) => d.total);
  g.append('rect').attr('x', 0).attr('width', W).attr('height', barH + gapIn).style('fill', 'transparent');
  g.on('mousemove', (event, d) => tip.show(event, 'Age ' + d.age + ' · ' + (d.sex === 'men' ? 'Men' : 'Women'), [
    'Paid work: ' + (d.remNA ? 'not measured at this age' : d.rem + ' min'), 'Household and family: ' + d.hog + ' min', 'Total: ' + d.total + ' min (' + BG.hm(d.total) + ')'
  ])).on('mouseleave', () => tip.hide());
});

dash.draw('dumbbell-edad', (el) => {
  const rows = BG.ready(el, 'by_age'); if (!rows) return;
  const ind = BG.state.edad;
  BG.dumbbell(el, rows.filter((r) => r.indicator === ind).map((r) => ({ label: r.age, h: r.men, m: r.women })),
    { aria: 'Minutes a day for men and women by age' });
});

dash.draw('dumbbell-hogar', (el) => {
  const rows = BG.ready(el, 'household_change'); if (!rows) return;
  const ind = BG.state.hogar, age = BG.state.hogarEdad;
  const order = ['Lives alone', 'Couple without children', 'Couple with children', 'Single parent with children', 'Other household'];
  const data = order.map((t) => rows.find((r) => r.indicator === ind && r.age_group === age && r.household_type === t)).filter(Boolean);
  el.replaceChildren();
  const W = Math.max(280, el.clientWidth), barH = 14, gapIn = 3, groupH = barH * 2 + gapIn + 18, top = 28, right = 48;
  const svg = d3.select(el).append('svg').attr('width', W).attr('role', 'img')
    .attr('aria-label', 'Change in minutes a day compared with living alone, by household type and sex');
  const small = (d) => Math.min(d.n_men ?? 0, d.n_women ?? 0) < 100;
  const labels = data.map((d) => (d.household_type === 'Lives alone' ? 'Lives alone (baseline)' : d.household_type) + (small(d) ? ' †' : ''));
  const left = Math.min(BG.labelWidth(svg, labels) + 14, W * 0.4);
  const H = top + data.length * groupH; svg.attr('height', H);
  const ext = d3.max(data, (d) => Math.max(Math.abs(d.men_change ?? 0), Math.abs(d.women_change ?? 0))) || 1;
  const x = d3.scaleLinear().domain([-ext, ext]).range([left + 34, W - right - 34]);
  svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', top - 8).attr('y2', H).style('stroke', 'var(--cds-chart-axis)');
  svg.append('text').attr('x', x(0) - 6).attr('y', top - 12).attr('text-anchor', 'end').text('← fewer min than alone');
  svg.append('text').attr('x', x(0) + 6).attr('y', top - 12).text('more than alone →');
  svg.append('text').attr('x', W).attr('y', top - 12).attr('text-anchor', 'end').text('Gap');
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
          .text((sex === 'men' ? 'Men: ' : 'Women: ') + (v == null ? 'no data' : Math.round(v) + ' min/day'));
      } else if (c != null) {
        row.append('rect').attr('x', Math.min(x(0), x(c))).attr('height', barH).attr('width', Math.max(1, Math.abs(x(c) - x(0)))).attr('rx', 2).style('fill', colr);
        row.append('text').attr('x', c >= 0 ? x(c) + 5 : x(c) - 5).attr('y', barH / 2).attr('dy', '0.35em')
          .attr('text-anchor', c >= 0 ? 'start' : 'end').attr('class', 'bg-strong').style('font-variant-numeric', 'tabular-nums').text(BG.sgn(c));
      }
      row.append('rect').attr('x', 0).attr('width', W).attr('height', barH + gapIn).style('fill', 'transparent')
        .on('mousemove', (event) => tip.show(event, labels[i] + ' · ' + (sex === 'men' ? 'Men' : 'Women'), [
          'Minutes a day: ' + (v == null ? 'no data' : Math.round(v)),
          base ? 'This is the baseline' : 'Change from living alone: ' + (c == null ? 'no data' : BG.sgn(c) + ' min'),
          'Gap in this household: ' + BG.mas(d.gap),
          'Sample: ' + (sex === 'men' ? d.n_men : d.n_women) + ' ' + sex + ' (' + d.age_group.toLowerCase() + ')'
        ])).on('mouseleave', () => tip.hide());
    });
  });
});

dash.draw('dumbbell-ccaa', (el) => {
  const rows = BG.ready(el, 'by_region'); if (!rows) return;
  const ind = BG.state.ccaa;
  const data = rows.filter((r) => r.indicator === ind).sort((a, b) => (b.gap ?? 0) - (a.gap ?? 0))
    .map((r) => ({ label: r.region + (r.small_sample ? ' *' : ''), h: r.men, m: r.women, strong: r.spain_total }));
  BG.dumbbell(el, data, { aria: 'Minutes a day for men and women by autonomous community' });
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
