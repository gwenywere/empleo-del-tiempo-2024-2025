"""Household and family care of women and men aged 25 to 64 by education, household income and occupation,
from INE Time Use Survey 2024-2025 microdata.

Usage: python3 microdatos_clase.py <path to datos_2425.zip> <output .json>

Education (EETcindiv ESTUDIOS): low = up to lower secondary (0-2), medium = upper secondary and vocational (3-5),
university (6-8). Income (EETdhogar INGRESOSH): quintile of net monthly household income per consumption unit
('no consta' left out). Occupation (EETcindiv ISCO, people with a job only): managers and professionals (ISCO 1-2),
technicians and clerical (3-4), services and sales (5), manual (6-9); armed forces left out.
Household and family care: main activity group 3; paid work: group 1. Minutes a day, averaged over everybody in the
group. Weights: FACTORF re-weighted by day type (Mon-Thu 4/7; Fri, Sat, Sun 1/7).
help_pct: % of people in the group whose household pays someone for housework (EETdhogar HCON_REC = 1).
"""
import collections, csv, io, json, sys, zipfile

src, out = sys.argv[1], sys.argv[2]
outer = zipfile.ZipFile(src)


def table(name):
    inner = zipfile.ZipFile(io.BytesIO(outer.read(f'{name}_2425.zip')))
    with inner.open(f'CSV/{name}_2425.tab') as f:
        yield from csv.DictReader(io.TextIOWrapper(f, encoding='utf-8', newline=''), delimiter='\t')


DAY_WEIGHT = {'1': 4 / 7 / 0.25, '2': 1 / 7 / 0.25, '3': 1 / 7 / 0.25, '4': 1 / 7 / 0.25}
unpaid, paid, weight = collections.Counter(), collections.Counter(), {}
for r in table('EETdiario2'):
    k = (r['IDHOGAR'], r['NPERS'])
    weight[k] = float(r['FACTORF']) * DAY_WEIGHT[r['DDIASEM']]
    if r['APRIN'][:1] == '3': unpaid[k] += 10
    elif r['APRIN'][:1] == '1': paid[k] += 10

members = {(r['IDHOGAR'], r['NPERS']): r for r in table('EETmhogar')}
indiv = {(r['IDHOGAR'], r['NPERS']): r for r in table('EETcindiv')}
homes = {r['IDHOGAR']: r for r in table('EETdhogar')}

EDU = {**dict.fromkeys('012', 'Low'), **dict.fromkeys('345', 'Medium'), **dict.fromkeys('678', 'University')}
OCC = {**dict.fromkeys('12', 'Managers and professionals'), **dict.fromkeys('34', 'Technicians and clerical'),
       '5': 'Services and sales', **dict.fromkeys('6789', 'Manual')}
people = []
for k, w in weight.items():
    m, c, h = members.get(k), indiv.get(k), homes.get(k[0])
    if not (m and c and h and m['EDAD']) or not 25 <= int(m['EDAD']) <= 64: continue
    job = '1' in (c['TRABAJO'], c['TRAB_AUS'])
    people.append({'sex': 'Men' if m['SEXO'] == '1' else 'Women', 'w': w, 'u': unpaid[k], 'p': paid[k], 'help': h['HCON_REC'] == '1',
                   'All': 'All aged 25-64', 'Education': EDU.get(c['ESTUDIOS']),
                   'Income': 'Quintile ' + h['INGRESOSH'] if h['INGRESOSH'] in ('1', '2', '3', '4', '5') else None,
                   'Occupation': OCC.get(c['ISCO'][:1]) if job and c['ISCO'] else None})

ORDER = {'All': ['All aged 25-64'], 'Education': ['Low', 'Medium', 'University'],
         'Income': [f'Quintile {q}' for q in '12345'],
         'Occupation': ['Managers and professionals', 'Technicians and clerical', 'Services and sales', 'Manual']}
rows = []
for dim, groups in ORDER.items():
    for g in groups:
        sel = [p for p in people if p[dim] == g]
        tw = sum(p['w'] for p in sel)
        row = {'dim': dim, 'group': g, 'help_pct': round(100 * sum(p['w'] for p in sel if p['help']) / tw, 1)}
        for sex in ('Women', 'Men'):
            s = [p for p in sel if p['sex'] == sex]; sw = sum(p['w'] for p in s)
            row[sex.lower()] = round(sum(p['w'] * p['u'] for p in s) / sw)
            row[sex.lower() + '_paid'] = round(sum(p['w'] * p['p'] for p in s) / sw)
            row['n_' + sex.lower()] = len(s)
        row['gap'] = row['women'] - row['men']
        rows.append(row)

meta = [
    {'label': 'microdatos_clase.py', 'value': open(__file__, encoding='utf-8').read(), 'type': 'code', 'lang': 'python'},
    {'label': 'Input', 'value': 'INE Encuesta de Empleo del Tiempo 2024-2025, microdatos (datos_2425.zip)'},
]
json.dump({'rows': rows, 'meta': meta}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
for r in rows: print(r)
