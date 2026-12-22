# The gender gap in time use in Spain

Static pages on how people in Spain spend their day, from INE's Encuesta de Empleo del Tiempo 2024-2025, in nine tabs:
the gender gap (by age, household type and region), two decades of change (the gap in the 2002-03, 2009-10 and
2024-25 surveys), a day in Spain by age (24-hour stacked bars), hour by hour
(an animated clock of what people are doing at each time of day), social media, the life course
(small multiples), weekdays vs weekend, common vs intense activities (% who do it against duration), and a heatmap of
every activity by age. Each tab has its own link: `#trend`, `#day`, `#clock`, `#social`, `#life`, `#week`, `#intensity`, `#heatmap`.

The site is in English (`index.html`) and Spanish (`es/index.html`); the EN · ES link at the top switches language and keeps the tab.

Open `index.html` through a local server (`python3 -m http.server`), or the GitHub Pages site of this repository.

## Contents

- `data/83237.csv`, `83239.csv`, `83241.csv`, `83259.csv`: INE tables (tab-separated, as downloaded): sex × activity × age,
  day type × activity × age, sex × activity × household type, sex × activity × autonomous community.
- `data/hogar_edad_2425.json`: sex × household type × age, computed from the 2024-2025 microdata
  (https://www.ine.es/ftp/microdatos/emptiem/datos_2425.zip) by `scripts/microdatos_hogar_edad.py`.
  Each diary is weighted by `FACTORF` and by day type (Monday–Thursday 4/7; Friday, Saturday, Sunday 1/7 each),
  which reproduces INE's published tables.
- `data/redes_2425.json`: social media (activity 516), TV, streaming, online video and digital device time by sex and age,
  social media through the day and what people do while on it; built from the same microdata by `scripts/microdatos_redes.py`.
- `data/reloj_2425.json`: % of people in each of the 11 activity groups (main activity) in each ten-minute slot,
  by sex and age; built from the same microdata by `scripts/microdatos_reloj.py`.
- `data/parejas_2425.json`: paid and unpaid work of each partner in different-sex couples aged 25 to 64, by who has a job;
  built from the 2024-2025 microdata by `scripts/microdatos_parejas.py`.
- `data/clase_2425.json`: household and family care and paid work of women and men aged 25 to 64 by education, household
  income quintile and occupation, and % living in a household that pays for help with housework; built from the
  2024-2025 microdata by `scripts/microdatos_clase.py`.
- `data/perfil_eet.json`: minutes a day in eleven activities of women and men aged 25 to 54 in 2002-03 or 2009-10 and
  in 2024-25, with the 2024-25 figures also re-weighted to the earlier profile (age, job, education, partner, children,
  origin, region, municipality size, day), plus the profile itself in the three surveys; built by
  `scripts/microdatos_perfil.py` (`#trend-profile` and `#trend-who` in the Two decades tab).
- `data/brecha_eet.json`: minutes a day, % who do it and minutes among those who do it, by survey (2002-03, 2009-10,
  2024-25), sex, age (and people living with a child under 10) and activity (1 and 2 digits); built from the microdata of the three surveys by
  `scripts/microdatos_brecha.py`. Every survey is re-weighted so each day of the week counts 1/7; the 2009-10 and
  2024-25 results match INE's tables.
- `js/page.js` (gender gap, a day in Spain), `js/trend.js` (two decades of change) and `js/more.js` (the other tabs): calculations and charts (d3 v7, bundled in `js/`); `js/dash.js`: loads the data and redraws.
- `fonts/`: Inter, Space Grotesk and JetBrains Mono (SIL Open Font License).

Rebuild the microdata extracts: `python3 scripts/microdatos_hogar_edad.py datos_2425.zip data/hogar_edad_2425.json`
(and the same for `microdatos_redes.py` → `data/redes_2425.json`, `microdatos_reloj.py` → `data/reloj_2425.json`).
The three-survey extract: `python3 scripts/microdatos_brecha.py datos_emptiem0203.zip datos_emptiem0910.zip datos_2425.zip data/brecha_eet.json`
(all from https://www.ine.es/ftp/microdatos/emptiem/).

## Two languages

- `index.html` is the source. After changing its text, run `python3 scripts/build_es.py` to regenerate `es/index.html`:
  it translates every text fragment with the table in the script and stops, listing them, if a fragment has no translation.
- Text drawn by the charts (activity names, axes, legends, tooltips) is translated in `js/i18n.js`, keyed by the English text.
  The page language comes from `<html lang>`; Spanish uses decimal commas.

## Video (9:16, for Reels)

`python3 scripts/video_reloj.py --lang es --age 16-24` renders the "Hour by hour" clock as a 1080x1920 MP4 in `video/`
(not tracked). Options: `--lang en|es`, `--age`, `--sex All|Women|Men`, `--seconds`, `--dark`. Needs Playwright and ffmpeg.
It opens the page in video mode (`?video#clock`), which shows only the clock inside the safe area of the frame.
The clock stops for 1.2 s at the moments of the page's "jump to" buttons (08:00 waking up, 11:50 work, 14:40 lunch,
18:00 rush hour, 22:20 television, 23:30 bedtime), slowing down into each one, so a default video lasts about 37 s.
`--pause` sets the stop length (`--pause 0`: no stops, 30 s), `--stops` the slots (1 = 04:00, one per 10 minutes)
and `--ease` the time spent slowing down and speeding up.
