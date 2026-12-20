// Minimal stand-in for the dashboard runtime: loads the data files, runs the
// calculations in dependency order and (re)draws every [data-draw] element.
window.dash = (() => {
  const SOURCES = {
    sexo_edad: ['data/83237.csv', 'tsv'],
    sexo_hogar: ['data/83241.csv', 'tsv'],
    sexo_ccaa: ['data/83259.csv', 'tsv'],
    dia_edad: ['data/83239.csv', 'tsv'],
    household_age: ['data/hogar_edad_2425.json', 'json'],
    redes: ['data/redes_2425.json', 'json'],
    reloj: ['data/reloj_2425.json', 'json'],
    brecha: ['data/brecha_eet.json', 'json'],
    parejas: ['data/parejas_2425.json', 'json'],
    clase: ['data/clase_2425.json', 'json'],
    perfil: ['data/perfil_eet.json', 'json']
  };
  const DATA_V = '32';
  const calcs = new Map(), draws = new Map(), store = new Map(), listeners = [];
  let state = 'loading';

  const run = (name) => {
    const fn = draws.get(name); if (!fn) return;
    document.querySelectorAll(`[data-draw="${name}"]`).forEach((el) => {
      try { fn(el); } catch (e) { console.error(name, e); }
    });
  };
  const runAll = () => { listeners.forEach((f) => f()); draws.forEach((_, n) => run(n)); };

  const load = async ([url, kind]) => {
    // DATA_V changes whenever a data file is rebuilt, so browsers never mix new code with old cached data.
    const r = await fetch((window.BG_ROOT || '') + url + '?v=' + DATA_V); if (!r.ok) throw new Error(url + ': ' + r.status);
    if (kind === 'json') { const j = await r.json(); return Array.isArray(j) ? j : j.rows; }
    return d3.tsvParse((await r.text()).replace(/^﻿/, ''));
  };

  const start = async () => {
    try {
      const ids = Object.keys(SOURCES);
      const vals = await Promise.all(ids.map((id) => load(SOURCES[id])));
      ids.forEach((id, i) => store.set(id, vals[i]));
      const pending = new Map(calcs);
      while (pending.size) {
        let progressed = false;
        for (const [id, spec] of pending) {
          if (!spec.inputs.every((i) => store.has(i))) continue;
          store.set(id, spec.fn(...spec.inputs.map((i) => store.get(i))));
          pending.delete(id); progressed = true;
        }
        if (!progressed) throw new Error('Unresolved inputs: ' + [...pending.keys()].join(', '));
      }
      state = 'ok';
    } catch (e) { console.error(e); state = 'error'; }
    runAll();
  };

  let w = window.innerWidth, t;
  window.addEventListener('resize', () => {
    if (window.innerWidth === w) return; w = window.innerWidth;
    clearTimeout(t); t = setTimeout(() => { if (state !== 'loading') draws.forEach((_, n) => run(n)); }, 150);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else queueMicrotask(start);

  return {
    calc(id, spec) { calcs.set(id, spec); },
    data(id) {
      if (store.has(id)) return { status: 'ok', data: store.get(id) };
      return { status: state === 'loading' ? 'loading' : 'error', data: null };
    },
    draw(name, fn) { if (fn) { draws.set(name, fn); if (state !== 'loading') run(name); } else if (state !== 'loading') run(name); },
    onData(fn) { listeners.push(fn); if (state !== 'loading') fn(); },
    drawAll() { if (state !== 'loading') draws.forEach((_, n) => run(n)); }
  };
})();
