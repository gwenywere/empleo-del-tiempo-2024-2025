"""What people in Spain are doing at each time of day, from INE Time Use Survey 2024-2025 microdata.

Usage: python3 microdatos_reloj.py <path to datos_2425.zip> <output .json>

Download datos_2425.zip from https://www.ine.es/ftp/microdatos/emptiem/datos_2425.zip
The activity diary (EETdiario2) has 144 ten-minute slots per person, from 04:00 to 04:00 (INTERVALO 001 = 04:00-04:10),
each with a main activity (APRIN). Weights: FACTORF, re-weighted by day type (Mon-Thu 4/7; Fri, Sat, Sun 1/7 each),
which reproduces INE's tables, so the result describes an average day of the week.

Output: one row per sex, age group and slot, with the % of people whose main activity falls in each of the
11 groups of the "A day in Spain" tab: g01 sleep, g0r the rest of personal care (meals, hygiene...),
g1 paid work, g2 study, g3 household and family, g4 volunteering and meetings, g5 social life and entertainment,
g6 sports and outdoor activities, g7 hobbies and computing, g8 mass media, g9 travel. Each row adds up to 100.
"""
import collections, csv, io, json, sys, zipfile

src, out = sys.argv[1], sys.argv[2]
outer = zipfile.ZipFile(src)


def table(name):
    inner = zipfile.ZipFile(io.BytesIO(outer.read(f'{name}_2425.zip')))
    with inner.open(f'CSV/{name}_2425.tab') as f:
        yield from csv.DictReader(io.TextIOWrapper(f, encoding='utf-8', newline=''), delimiter='\t')


DAY_WEIGHT = {'1': 4 / 7 / 0.25, '2': 1 / 7 / 0.25, '3': 1 / 7 / 0.25, '4': 1 / 7 / 0.25}
AGES = [('10-15', 10, 15), ('16-24', 16, 24), ('25-44', 25, 44), ('45-64', 45, 64), ('65 and over', 65, 200), ('All ages', 10, 200)]
GROUPS = ['01', '0r', '1', '2', '3', '4', '5', '6', '7', '8', '9']


def group(code):
    if code.startswith('01'): return '01'
    return '0r' if code[0] == '0' else code[0]


diary = collections.defaultdict(dict)   # person -> slot -> group
weight = {}
for r in table('EETdiario2'):
    key = (r['IDHOGAR'], r['NPERS'])
    weight[key] = float(r['FACTORF']) * DAY_WEIGHT[r['DDIASEM']]
    diary[key][int(r['INTERVALO'])] = group(r['APRIN'])

people = {(r['IDHOGAR'], r['NPERS']): r for r in table('EETmhogar')}
persons = []
for key, w in weight.items():
    p = people[key]
    persons.append({'key': key, 'sex': 'Men' if p['SEXO'] == '1' else 'Women', 'age': int(p['EDAD']), 'w': w})

rows = []
for sex in ('All', 'Women', 'Men'):
    for age, lo, hi in AGES:
        grp = [p for p in persons if lo <= p['age'] <= hi and (sex == 'All' or p['sex'] == sex)]
        for s in range(1, 145):
            tot = collections.Counter()
            for p in grp:
                g = diary[p['key']].get(s)
                if g: tot[g] += p['w']
            sw = sum(tot.values())
            h, mi = divmod((4 * 60 + (s - 1) * 10) % (24 * 60), 60)
            rows.append({'sex': sex, 'age': age, 'slot': s, 'time': f'{h:02d}:{mi:02d}', 'n': len(grp),
                         **{'g' + g: round(100 * tot[g] / sw, 2) for g in GROUPS}})

meta = [
    {'label': 'microdatos_reloj.py', 'value': open(__file__, encoding='utf-8').read(), 'type': 'code', 'lang': 'python'},
    {'label': 'Input', 'value': 'INE Encuesta de Empleo del Tiempo 2024-2025, microdatos (datos_2425.zip)'},
    {'label': 'Weighting', 'value': 'FACTORF re-weighted by day type (Mon-Thu 4/7, Fri, Sat, Sun 1/7 each)'},
]
json.dump({'rows': rows, 'meta': meta}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(rows), 'rows written to', out)
