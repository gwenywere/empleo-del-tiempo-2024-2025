"""How the day of women and men aged 25 to 54 changed between 2009-10 and 2024-25, by activity, with and without
holding the profile of the population fixed. From the microdata of INE's Time Use Surveys.

Usage: python3 microdatos_perfil.py <datos_emptiem0910.zip> <datos_2425.zip> <output .json>

Every slot of the 24-hour diary goes to one of eleven activities (main activity, travel counted with its purpose), so
the minutes of each sex add up to 1,440 in both editions and the changes add up to zero.

Same profile: the 2024-25 diaries are re-weighted (raking, within each sex) so that their distribution matches
2009-10 on each of: age (5-year groups), job (working or with a job last week), education (low / medium /
university), living with a partner, a child under 16 in the household, born in Spain, region (Ceuta and Melilla
together), municipality size and day of the week. The 'same profile' change is what would have happened if the
population had kept the 2009-10 mix of jobs, education, families, ages and places; the actual change includes the
effect of the mix changing too.

Day of the week: as in INE's tables, each day counts 1/7 (Mon-Thu together 4/7, then Fri, Sat, Sun) in both editions.
"""
import collections, csv, io, json, sys, zipfile

z0910, z2425, out = sys.argv[1:4]
LO, HI = 25, 54

ACTS = ['Sleep', 'Eating', 'Personal care', 'Paid work', 'Housework', 'Childcare',
        'Study, adult care, volunteering and other', 'Social life and going out', 'Sport and walks',
        'Reading, hobbies, games and rest', 'TV, video and radio']


def activity(a):
    """One of ACTS for a 3-digit main activity code (travel goes with its purpose)."""
    if a == '011': return 'Sleep'
    if a == '021': return 'Eating'
    if a[:1] == '0': return 'Personal care'
    if a[:1] == '1' or a == '910': return 'Paid work'
    if a[:2] == '38' or a == '938': return 'Childcare'
    if a[:1] == '3' and a[:2] != '39' or a in ('930', '936'): return 'Housework'
    if a[:2] in ('51', '52') or a in ('950', '960'): return 'Social life and going out'
    if a[:1] == '6': return 'Sport and walks'
    if a in ('531',) or a[:1] == '7' or a[:2] == '81': return 'Reading, hobbies, games and rest'
    if a[:2] in ('82', '83'): return 'TV, video and radio'
    return 'Study, adult care, volunteering and other'   # 2, 39, 4, other travel, unspecified


def edu0910(e):
    return 'low' if e in '1234' else 'medium' if e in '567' else 'university' if e in '89' else None


def edu2425(e):
    return 'low' if e in '012' else 'medium' if e in '345' else 'university' if e in '678' else None


def lines(zpath, name):
    with zipfile.ZipFile(zpath).open(name) as f:
        for line in f:
            yield line.decode('latin1').rstrip('\r\n')


def person(sex, age, job, edu, partner, child, spain, region, town, day, w, acts):
    mins = collections.Counter(activity(a) for a in acts)
    return {'sex': 'Men' if sex == '1' else 'Women', 'w': w, 'mins': {k: 10 * v for k, v in mins.items()},
            'x': {'age': str(age // 5 * 5), 'job': job, 'edu': edu, 'partner': partner, 'child': child,
                  'spain': spain, 'region': region, 'town': town, 'day': day}}


DAY0910 = {'1': '1', '2': '1', '3': '1', '4': '1', '5': '2', '6': '3', '7': '4'}   # to 2024-25 day types


def ed0910():
    mh = {ln[:7]: (ln[7], int(ln[14:17])) for ln in lines(z0910, 'MHOGAR.TXT')}
    child = {k[:5] for k, (_, a) in mh.items() if a < 16}
    ci = {ln[:7]: ln for ln in lines(z0910, 'CINDIV.TXT')}
    dh = {ln[:5]: ln for ln in lines(z0910, 'DHOGAR.TXT')}
    diary = collections.defaultdict(list)
    info = {}
    for ln in lines(z0910, 'DIARIO2.TXT'):
        diary[ln[:7]].append(ln[12:15])
        info[ln[:7]] = (ln[8], float(ln[28:44]) / 1e10)
    for k, acts in diary.items():
        sex, age = mh[k]
        if not LO <= age <= HI: continue
        c, h = ci[k], dh[k[:5]]
        day, w = info[k]
        yield person(sex, age, '1' in (c[7], c[8]), edu0910(c[36]), c[43] == '1', k[:5] in child, c[37] == '1',
                     min(h[5:7], '18'), h[7], DAY0910[day],
                     w, acts)


def tab(name):
    inner = zipfile.ZipFile(io.BytesIO(zipfile.ZipFile(z2425).read(f'{name}_2425.zip')))
    with inner.open(f'CSV/{name}_2425.tab') as f:
        yield from csv.DictReader(io.TextIOWrapper(f, encoding='utf-8', newline=''), delimiter='\t')


def ed2425():
    mh = {(r['IDHOGAR'], r['NPERS']): r for r in tab('EETmhogar')}
    child = {k[0] for k, r in mh.items() if r['EDAD'] and int(r['EDAD']) < 16}
    ci = {(r['IDHOGAR'], r['NPERS']): r for r in tab('EETcindiv')}
    dh = {r['IDHOGAR']: r for r in tab('EETdhogar')}
    diary = collections.defaultdict(dict)
    info = {}
    for r in tab('EETdiario2'):
        k = (r['IDHOGAR'], r['NPERS'])
        diary[k][int(r['INTERVALO'])] = r['APRIN']
        info[k] = (r['DDIASEM'], float(r['FACTORF']))
    for k, slots in diary.items():
        m = mh[k]
        if not m['EDAD'] or not LO <= int(m['EDAD']) <= HI: continue
        c, h = ci[k], dh[k[0]]
        day, w = info[k]
        yield person(m['SEXO'], int(m['EDAD']), '1' in (c['TRABAJO'], c['TRAB_AUS']), edu2425(c['ESTUDIOS']),
                     c['VIV_PAREJA'] == '1', k[0] in child, m['NACTO'] == '1', min(h['CCAA'], '18'), h['TAMUN'], day,
                     w, [slots.get(s, '') for s in range(1, 145)])


def reweight_days(people):
    """Each day counts 1/7: Mon-Thu (day '1') 4/7, Fri, Sat, Sun 1/7 each."""
    tot = collections.Counter()
    for p in people: tot[p['x']['day']] += p['w']
    s = sum(tot.values())
    for p in people: p['w'] *= (4 / 7 if p['x']['day'] == '1' else 1 / 7) * s / tot[p['x']['day']]


def shares(people, var):
    t = collections.Counter()
    for p in people: t[p['x'][var]] += p['w']
    s = sum(t.values())
    return {k: v / s for k, v in t.items()}


def rake(people, target, rounds=100):
    """Adjust weights so each variable's distribution matches target[var] (iterative proportional fitting)."""
    for p in people: p['wa'] = p['w']
    for _ in range(rounds):
        worst = 0
        for var, tg in target.items():
            cur = collections.Counter()
            for p in people: cur[p['x'][var]] += p['wa']
            s = sum(cur.values())
            for p in people:
                k = p['x'][var]
                f = tg.get(k, 0) * s / cur[k]
                p['wa'] *= f
            worst = max(worst, max(abs(cur[k] / s - tg.get(k, 0)) for k in cur))
        if worst < 1e-6: break
    return worst


def mean(people, act, wkey):
    return sum(p[wkey] * p['mins'].get(act, 0) for p in people) / sum(p[wkey] for p in people)


old, new = list(ed0910()), list(ed2425())
for grp in (old, new): reweight_days(grp)
VARS = ['age', 'job', 'edu', 'partner', 'child', 'spain', 'region', 'town', 'day']
rows, profile = [], []
for sex in ('Women', 'Men'):
    o = [p for p in old if p['sex'] == sex and all(v is not None for v in p['x'].values())]
    n = [p for p in new if p['sex'] == sex and all(v is not None for v in p['x'].values())]
    for p in o: p['wa'] = p['w']
    target = {v: shares(o, v) for v in VARS}
    print(sex, len(o), 'and', len(n), 'diaries; raking gap', rake(n, target))
    for v in ('job', 'edu', 'partner', 'child', 'spain'):
        s0, s1 = shares(o, v), shares(n, v)
        for k in sorted(s0, key=str):
            profile.append({'sex': sex, 'var': v, 'value': str(k), 'pct_0910': round(100 * s0[k], 1), 'pct_2425': round(100 * s1.get(k, 0), 1)})
    for a in ACTS:
        m0, m1, ma = mean(o, a, 'w'), mean(n, a, 'w'), mean(n, a, 'wa')
        rows.append({'sex': sex, 'activity': a, 'm_0910': round(m0, 1), 'm_2425': round(m1, 1), 'm_2425_same': round(ma, 1),
                     'change': round(m1 - m0, 1), 'change_same': round(ma - m0, 1), 'n_0910': len(o), 'n_2425': len(n)})

meta = [
    {'label': 'microdatos_perfil.py', 'value': open(__file__, encoding='utf-8').read(), 'type': 'code', 'lang': 'python'},
    {'label': 'Input', 'value': 'INE Encuesta de Empleo del Tiempo 2009-2010 and 2024-2025, microdatos'},
    {'label': 'Profile', 'value': profile},
]
json.dump({'rows': rows, 'meta': meta}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
for r in rows: print(r['sex'], r['activity'], r['m_0910'], r['m_2425'], r['change'], r['change_same'])
