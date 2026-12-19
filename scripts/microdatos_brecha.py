"""Gender gap in time use over two decades, from the microdata of INE's three Time Use Surveys.

Usage: python3 microdatos_brecha.py <datos_emptiem0203.zip> <datos_emptiem0910.zip> <datos_2425.zip> <output .json>

Downloads (https://www.ine.es/ftp/microdatos/emptiem/): datos_emptiem0203.zip, datos_emptiem0910.zip, datos_2425.zip.

All three editions follow the HETUS guidelines: a 24-hour diary in 144 ten-minute slots, each with a main activity
coded on the same 3-digit list, so the 1- and 2-digit groups can be compared over time.

  2002-03  "datos di.txt" (fixed width, one line per person, 144 blocks of 13 characters starting at position 11,
           main activity = first 3 of 4 digits); sex and age from "datos mh.txt". Weight FACTOR*F.
  2009-10  DIARIO2.TXT (fixed width, one line per slot); sex and age from MHOGAR.TXT. Weight FACTORF.
  2024-25  EETdiario2 and EETmhogar (tab-separated). Weight FACTORF.

The weights of each edition give each day type a different share (2002-03: Mon-Thu half the diaries, 2009-10 and
2024-25: each of Mon-Thu, Fri, Sat, Sun a quarter); here every edition is re-weighted so each day of the week counts
1/7, which is how INE builds its tables, so the figures describe an average day of the week.

Output rows: edition, sex, age group (or 'Lives with a child under 10': people aged 16 and over in a household with a
member under 10), activity code (1 or 2 digits; '01' sleep etc.), with
  m   average minutes per day over everybody (including those who did not do the activity)
  p   % of people who did it at some point in the day
  mp  average minutes per day among those who did it
"""
import collections, csv, io, json, sys, zipfile

z0203, z0910, z2425, out = sys.argv[1:5]
AGES = [('10-15', 10, 15), ('16-24', 16, 24), ('25-44', 25, 44), ('45-64', 45, 64), ('65 and over', 65, 200), ('All ages', 10, 200)]
# Groups of people: the age groups, plus people aged 16 and over living in a household with a child under 10.
KIDS = 'Lives with a child under 10'
GROUPS = [(a, lambda age, kid, lo=lo, hi=hi: lo <= age <= hi) for a, lo, hi in AGES] + [(KIDS, lambda age, kid: age >= 16 and kid)]


def with_kids(ages):
    """Households (ids) with at least one member under 10, from (household id, age) pairs."""
    return {h for h, a in ages if 0 <= a < 10}


def lines(zpath, name):
    with zipfile.ZipFile(zpath).open(name) as f:
        for line in f:
            yield line.decode('latin1').rstrip('\r\n')


def ed0203():
    people = {}
    for ln in lines(z0203, 'datos mh.txt'):
        people[ln[:7]] = (ln[8], int(ln[29:32]))
    kids = with_kids((k[:5], a) for k, (_, a) in people.items())
    for ln in lines(z0203, 'datos di.txt'):
        sex, age = people[ln[:7]]
        w = float(ln[1896:1907]) * float(ln[1907:1913])
        yield ln[:7], sex, age, ln[:5] in kids, ln[9], w, [ln[10 + 13 * i:13 + 13 * i] for i in range(144)]


def ed0910():
    people = {ln[:7]: (ln[7], int(ln[14:17])) for ln in lines(z0910, 'MHOGAR.TXT')}
    kids = with_kids((k[:5], a) for k, (_, a) in people.items())
    cur, acts = None, []
    for ln in lines(z0910, 'DIARIO2.TXT'):
        if ln[:7] != cur:
            if cur: yield cur, *people[cur], cur[:5] in kids, day, w, acts
            cur, acts = ln[:7], []
        day, w = ln[8], float(ln[28:44]) / 1e10
        acts.append(ln[12:15])
    yield cur, *people[cur], cur[:5] in kids, day, w, acts


def tab(name):
    inner = zipfile.ZipFile(io.BytesIO(zipfile.ZipFile(z2425).read(f'{name}_2425.zip')))
    with inner.open(f'CSV/{name}_2425.tab') as f:
        yield from csv.DictReader(io.TextIOWrapper(f, encoding='utf-8', newline=''), delimiter='\t')


def ed2425():
    people = {(r['IDHOGAR'], r['NPERS']): ('1' if r['SEXO'] == '1' else '6', int(r['EDAD'] or -1)) for r in tab('EETmhogar')}
    kids = with_kids((k[0], a) for k, (_, a) in people.items())
    diary = collections.defaultdict(dict)
    info = {}
    for r in tab('EETdiario2'):
        key = (r['IDHOGAR'], r['NPERS'])
        info[key] = (r['DDIASEM'], float(r['FACTORF']))
        diary[key][int(r['INTERVALO'])] = r['APRIN']
    for key, (day, w) in info.items():
        yield key, *people[key], key[0] in kids, day, w, [diary[key].get(s, '') for s in range(1, 145)]


# share of the weights each day of the week should have (2024-25 codes day types: 1 Mon-Thu, 2 Fri, 3 Sat, 4 Sun)
TARGET = {'0203': {d: 1 / 7 for d in '1234567'}, '2425': {'1': 4 / 7, '2': 1 / 7, '3': 1 / 7, '4': 1 / 7}}


def codes(a):
    """Activity codes a slot counts towards: 1 digit, 2 digits, and '01' style codes for personal care."""
    a = a.strip()
    if not a or not a[0].isdigit(): return ()
    return (a[0], a[:2]) if len(a) >= 2 and a[1].isdigit() else (a[0],)


rows = []
for ed, label, gen in (('0203', '2002-03', ed0203), ('0910', '2009-10', ed0910), ('2425', '2024-25', ed2425)):
    persons = list(gen())
    daysum = collections.Counter()
    for *_, day, w, _ in persons: daysum[day] += w
    tot = sum(daysum.values())
    # 2009-10 day codes are days of the week, but its weights were built per day type like 2024-25 (Mon-Thu together)
    if ed == '0910':
        mt = sum(daysum[d] for d in '1234')
        scale = {d: (4 / 7) * tot / mt for d in '1234'} | {d: (1 / 7) * tot / daysum[d] for d in '567'}
    else:
        scale = {d: TARGET[ed][d] * tot / daysum[d] for d in daysum}
    print(label, len(persons), 'diaries; day shares', {d: round(v / tot, 3) for d, v in sorted(daysum.items())})

    stats = []   # (sex, age, w, minutes per code, lives with a child under 10)
    for _, sex, age, kid, day, w, acts in persons:
        mins = collections.Counter()
        for a in acts:
            for c in codes(a): mins[c] += 10
        stats.append(('Men' if sex == '1' else 'Women', age, w * scale[day], mins, kid))

    allcodes = sorted({c for s in stats for c in s[3]})
    for sex in ('All', 'Women', 'Men'):
        for age, keep in GROUPS:
            grp = [s for s in stats if keep(s[1], s[4]) and sex in ('All', s[0])]
            sw = sum(s[2] for s in grp)
            for c in allcodes:
                tm = sum(s[2] * s[3][c] for s in grp)
                wp = sum(s[2] for s in grp if s[3][c])
                rows.append({'edition': label, 'sex': sex, 'age': age, 'code': c, 'n': len(grp),
                             'm': round(tm / sw, 1), 'p': round(100 * wp / sw, 1), 'mp': round(tm / wp, 1) if wp else None})

meta = [
    {'label': 'microdatos_brecha.py', 'value': open(__file__, encoding='utf-8').read(), 'type': 'code', 'lang': 'python'},
    {'label': 'Input', 'value': 'INE Encuesta de Empleo del Tiempo 2002-2003, 2009-2010 and 2024-2025, microdatos'},
    {'label': 'Weighting', 'value': 'Each edition re-weighted so every day of the week counts 1/7'},
]
json.dump({'rows': rows, 'meta': meta}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(rows), 'rows written to', out)
