"""Social media, TV and digital devices by sex and age, from INE Time Use Survey 2024-2025 microdata.

Usage: python3 microdatos_redes.py <path to datos_2425.zip> <output .json>

Download datos_2425.zip from https://www.ine.es/ftp/microdatos/emptiem/datos_2425.zip
The activity diary (EETdiario2) has 144 ten-minute slots per person, from 04:00 to 04:00, each with a
main activity (APRIN), a secondary activity (ASECU) and whether a digital device was used (DISPO).
Social media is activity code 516 ("Tiempo dedicado a redes sociales", inside 51 Social life).
Weights: FACTORF, re-weighted by day type (Mon-Thu 4/7; Fri, Sat, Sun 1/7 each), which reproduces INE's tables.

Output rows (field "table"):
  by_age     minutes a day averaged over everyone, by sex and age
  by_slot    % of people on social media (main or secondary activity) in each ten-minute slot
  alongside  what people were mainly doing while using social media as a secondary activity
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
SOCIAL = '516'

minutes = collections.defaultdict(collections.Counter)
slots = collections.defaultdict(set)          # slots with social media (main or secondary)
beside = collections.defaultdict(collections.Counter)  # main activity (2 digits) while social media is secondary
weight = {}
for r in table('EETdiario2'):
    key = (r['IDHOGAR'], r['NPERS'])
    weight[key] = float(r['FACTORF']) * DAY_WEIGHT[r['DDIASEM']]
    main, sec, m = r['APRIN'], r['ASECU'], minutes[key]
    if main == SOCIAL: m['social_main'] += 10
    if sec == SOCIAL:
        m['social_secondary'] += 10
        if main: beside[key][main[:2]] += 10
    if SOCIAL in (main, sec):
        m['social_any'] += 10
        slots[key].add(int(r['INTERVALO']))
    for code, field in (('821', 'tv'), ('822', 'streaming'), ('823', 'online_video'), ('514', 'calls'), ('515', 'messages')):
        if main == code: m[field] += 10
    if r['DISPO'] == '1': m['device'] += 10

people = {(r['IDHOGAR'], r['NPERS']): r for r in table('EETmhogar')}
persons = []
for key, w in weight.items():
    p = people[key]
    persons.append({'key': key, 'sex': 'Men' if p['SEXO'] == '1' else 'Women', 'age': int(p['EDAD']), 'w': w})

FIELDS = ['social_main', 'social_secondary', 'social_any', 'tv', 'streaming', 'online_video', 'calls', 'messages', 'device']
rows = []
for sex in ('All', 'Women', 'Men'):
    for age, lo, hi in AGES:
        grp = [p for p in persons if lo <= p['age'] <= hi and (sex == 'All' or p['sex'] == sex)]
        sw = sum(p['w'] for p in grp)
        users = [p for p in grp if minutes[p['key']]['social_any'] > 0]
        su = sum(p['w'] for p in users)
        row = {'table': 'by_age', 'sex': sex, 'age': age, 'n': len(grp),
               **{f: round(sum(p['w'] * minutes[p['key']][f] for p in grp) / sw, 1) for f in FIELDS},
               'pct_users': round(100 * su / sw, 1),
               'users_min': round(sum(p['w'] * minutes[p['key']]['social_any'] for p in users) / su) if su else None}
        rows.append(row)
        for s in range(1, 145):
            on = sum(p['w'] for p in grp if s in slots[p['key']])
            h, mi = divmod((4 * 60 + (s - 1) * 10) % (24 * 60), 60)
            rows.append({'table': 'by_slot', 'sex': sex, 'age': age, 'slot': s, 'time': f'{h:02d}:{mi:02d}', 'pct': round(100 * on / sw, 2)})
        if sex == 'All':
            tot = collections.Counter()
            for p in grp:
                for c, v in beside[p['key']].items(): tot[c] += p['w'] * v
            all_min = sum(tot.values())
            for c, v in tot.most_common():
                rows.append({'table': 'alongside', 'sex': sex, 'age': age, 'code': c, 'share': round(100 * v / all_min, 1)})

meta = [
    {'label': 'microdatos_redes.py', 'value': open(__file__, encoding='utf-8').read(), 'type': 'code', 'lang': 'python'},
    {'label': 'Input', 'value': 'INE Encuesta de Empleo del Tiempo 2024-2025, microdatos (datos_2425.zip)'},
    {'label': 'Weighting', 'value': 'FACTORF re-weighted by day type (Mon-Thu 4/7, Fri, Sat, Sun 1/7 each)'},
]
json.dump({'rows': rows, 'meta': meta}, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
print(len(rows), 'rows written to', out)
