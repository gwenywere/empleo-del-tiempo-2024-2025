"""Paid and unpaid work of each partner in different-sex couples, by who has a job, from INE Time Use Survey 2024-2025 microdata.

Usage: python3 microdatos_parejas.py <path to datos_2425.zip> <output .json>

Couples: the household's reference person and their spouse or partner (PARENTESCO 00 and 01), one man and one woman,
both aged 25 to 64, both with a diary. Job: worked in the reference week or had a job they were away from
(EETcindiv TRABAJO or TRAB_AUS = 1).
Paid work: activity group 1 (employment and related activities) plus commuting (91).
Unpaid work: group 3 (housework, shopping, care of children and adults of the household) plus its travel (93).
Weights: FACTORF re-weighted by day type (Mon-Thu 4/7; Fri, Sat, Sun 1/7), so figures are an average day of the year.
Each partner's averages use their own weight; the share of couples uses the woman's weight.
"""
import collections, csv, io, json, sys, zipfile

src, out = sys.argv[1], sys.argv[2]
outer = zipfile.ZipFile(src)


def table(name):
    inner = zipfile.ZipFile(io.BytesIO(outer.read(f'{name}_2425.zip')))
    with inner.open(f'CSV/{name}_2425.tab') as f:
        yield from csv.DictReader(io.TextIOWrapper(f, encoding='utf-8', newline=''), delimiter='\t')


DAY_WEIGHT = {'1': 4 / 7 / 0.25, '2': 1 / 7 / 0.25, '3': 1 / 7 / 0.25, '4': 1 / 7 / 0.25}

paid, unpaid, weight = collections.Counter(), collections.Counter(), {}
for r in table('EETdiario2'):
    key = (r['IDHOGAR'], r['NPERS'])
    weight[key] = float(r['FACTORF']) * DAY_WEIGHT[r['DDIASEM']]
    a = r['APRIN']
    if a[:1] == '1' or a[:2] == '91': paid[key] += 10
    elif a[:1] == '3' or a[:2] == '93': unpaid[key] += 10

job = {(r['IDHOGAR'], r['NPERS']): '1' in (r['TRABAJO'], r['TRAB_AUS']) for r in table('EETcindiv')}

homes = collections.defaultdict(dict)   # household -> {'00': member, '01': member}
for r in table('EETmhogar'):
    if r['PARENTESCO'] in ('00', '01') and r['EDAD']:
        homes[r['IDHOGAR']][r['PARENTESCO']] = r

couples = []
for h, m in homes.items():
    if len(m) < 2: continue
    p = {('Men' if x['SEXO'] == '1' else 'Women'): (h, x['NPERS']) for x in m.values()}
    if len(p) < 2: continue                       # same-sex couple
    if not all(25 <= int(x['EDAD']) <= 64 for x in m.values()): continue
    if not all(k in weight and k in job for k in p.values()): continue
    w, mn = p['Women'], p['Men']
    group = {(True, True): 'Both work', (False, True): 'Only he works', (True, False): 'Only she works', (False, False): 'Neither works'}[(job[w], job[mn])]
    couples.append((group, w, mn))

rows = []
total_w = sum(weight[w] for _, w, _ in couples)
for group in ('All couples', 'Both work', 'Only he works', 'Only she works', 'Neither works'):
    sel = [c for c in couples if group == 'All couples' or c[0] == group]
    share = 100 * sum(weight[w] for _, w, _ in sel) / total_w
    for sex, i in (('Women', 1), ('Men', 2)):
        ks = [c[i] for c in sel]; sw = sum(weight[k] for k in ks)
        # whole minutes, with the total as the sum of its parts, so the labels always add up
        pm, um = round(sum(weight[k] * paid[k] for k in ks) / sw), round(sum(weight[k] * unpaid[k] for k in ks) / sw)
        rows.append({'group': group, 'sex': sex, 'paid': pm, 'unpaid': um, 'total': pm + um,
                     'paid_share': round(100 * pm / (pm + um)), 'couples_pct': round(share), 'n': len(sel)})

meta = [
    {'label': 'microdatos_parejas.py', 'value': open(__file__, encoding='utf-8').read(), 'type': 'code', 'lang': 'python'},
    {'label': 'Input', 'value': 'INE Encuesta de Empleo del Tiempo 2024-2025, microdatos (datos_2425.zip)'},
]
json.dump({'rows': rows, 'meta': meta}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
for r in rows: print(r)
