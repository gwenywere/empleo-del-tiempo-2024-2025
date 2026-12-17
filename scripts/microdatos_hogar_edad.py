"""Time use by sex, household type and age group, from INE Time Use Survey 2024-2025 microdata.

Usage: python3 microdatos_hogar_edad.py <path to datos_2425.zip> <output .json>

Download datos_2425.zip from https://www.ine.es/ftp/microdatos/emptiem/datos_2425.zip
Minutes come from the activity diary (EETdiario2, 144 ten-minute slots per person).
Weights: FACTORF, re-weighted by day type. Each day type (DDIASEM 1 = Mon-Thu, 2 = Fri,
3 = Sat, 4 = Sun) carries 25 % of the weight in the file; the week has 4/7, 1/7, 1/7, 1/7.
With this weighting the published INE tables (83237, 83241) are reproduced exactly.
"""
import collections, csv, io, json, sys, zipfile

src, out = sys.argv[1], sys.argv[2]
outer = zipfile.ZipFile(src)


def table(name):
    inner = zipfile.ZipFile(io.BytesIO(outer.read(f'{name}_2425.zip')))
    with inner.open(f'CSV/{name}_2425.tab') as f:
        yield from csv.DictReader(io.TextIOWrapper(f, encoding='utf-8', newline=''), delimiter='\t')


INDICATORS = {'paid_work': ['1'], 'household': ['3'], 'total_work': ['1', '3'], 'free_time': ['5', '6', '7', '8'],
              'cooking': ['31'], 'upkeep': ['32'], 'laundry': ['33'], 'childcare': ['38'], 'exercise': ['61'], 'tv': ['82']}
DAY_WEIGHT = {'1': 4 / 7 / 0.25, '2': 1 / 7 / 0.25, '3': 1 / 7 / 0.25, '4': 1 / 7 / 0.25}
HOUSEHOLD = {'1': 'Lives alone', '2': 'Couple without children', '3': 'Single parent with children', '4': 'Single parent with children',
             '5': 'Couple with children', '6': 'Couple with children', '7': 'Other household'}


def age_group(age):
    return '10-24' if age < 25 else '25-44' if age < 45 else '45-64' if age < 65 else '65 and over'


minutes = collections.defaultdict(collections.Counter)
weight = {}
for r in table('EETdiario2'):
    key = (r['IDHOGAR'], r['NPERS'])
    code = r['APRIN']
    if code:
        minutes[key][code[0]] += 10
        minutes[key][code[:2]] += 10
    weight[key] = float(r['FACTORF']) * DAY_WEIGHT[r['DDIASEM']]

people = {(r['IDHOGAR'], r['NPERS']): r for r in table('EETmhogar')}
households = {r['IDHOGAR']: HOUSEHOLD[r['TIPOHOG']] for r in table('EETdhogar')}

persons = []
for key, w in weight.items():
    p = people[key]
    persons.append({'sex': 'men' if p['SEXO'] == '1' else 'women', 'age': age_group(int(p['EDAD'])),
                    'htype': households[key[0]], 'w': w,
                    **{ind: sum(minutes[key].get(c, 0) for c in codes) for ind, codes in INDICATORS.items()}})

rows = []
for household in ['Lives alone', 'Couple without children', 'Couple with children', 'Single parent with children', 'Other household', 'All households']:
    in_household = [p for p in persons if household == 'All households' or p['htype'] == household]
    for age in ['All ages', '25-44', '45-64', '65 and over']:
        group = [p for p in in_household if age == 'All ages' or p['age'] == age]
        by_sex = {s: [p for p in group if p['sex'] == s] for s in ('men', 'women')}
        share = {s: round(100 * sum(p['w'] for p in by_sex[s]) / sum(p['w'] for p in in_household if p['sex'] == s), 1) for s in by_sex}
        for ind in INDICATORS:
            mean = {s: round(sum(p['w'] * p[ind] for p in by_sex[s]) / sum(p['w'] for p in by_sex[s])) for s in by_sex}
            rows.append({'household_type': household, 'age_group': age, 'indicator': ind,
                         'men': mean['men'], 'women': mean['women'], 'gap': mean['women'] - mean['men'],
                         'n_men': len(by_sex['men']), 'n_women': len(by_sex['women']),
                         'pct_men_in_age': share['men'], 'pct_women_in_age': share['women']})

meta = [
    {'label': 'microdatos_hogar_edad.py', 'value': open(__file__, encoding='utf-8').read(), 'type': 'code', 'lang': 'python'},
    {'label': 'Input', 'value': 'INE Encuesta de Empleo del Tiempo 2024-2025, microdatos (datos_2425.zip)'},
    {'label': 'Weighting', 'value': 'FACTORF re-weighted by day type (Mon-Thu 4/7, Fri, Sat, Sun 1/7 each)'},
]
json.dump({'rows': rows, 'meta': meta}, open(out, 'w', encoding='utf-8'), ensure_ascii=False)
print(len(rows), 'rows written to', out)
