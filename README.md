# The gender gap in time use in Spain

Static pages on how people in Spain spend their day, from INE's Encuesta de Empleo del Tiempo 2024-2025, in eight tabs:
the gender gap (by age, household type and region), a day in Spain by age (24-hour stacked bars), hour by hour
(an animated clock of what people are doing at each time of day), social media, the life course
(small multiples), weekdays vs weekend, common vs intense activities (% who do it against duration), and a heatmap of
every activity by age. Each tab has its own link: `#day`, `#clock`, `#social`, `#life`, `#week`, `#intensity`, `#heatmap`.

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
- `js/page.js` (gender gap, a day in Spain) and `js/more.js` (the other tabs): calculations and charts (d3 v7, bundled in `js/`); `js/dash.js`: loads the data and redraws.
- `fonts/`: Inter, Space Grotesk and JetBrains Mono (SIL Open Font License).

Rebuild the microdata extracts: `python3 scripts/microdatos_hogar_edad.py datos_2425.zip data/hogar_edad_2425.json`
(and the same for `microdatos_redes.py` → `data/redes_2425.json`, `microdatos_reloj.py` → `data/reloj_2425.json`)

## Two languages

- `index.html` is the source. After changing its text, run `python3 scripts/build_es.py` to regenerate `es/index.html`:
  it translates every text fragment with the table in the script and stops, listing them, if a fragment has no translation.
- Text drawn by the charts (activity names, axes, legends, tooltips) is translated in `js/i18n.js`, keyed by the English text.
  The page language comes from `<html lang>`; Spanish uses decimal commas.

## Video (9:16, for Reels)

`python3 scripts/video_reloj.py --lang es --age 16-24` renders the "Hour by hour" clock as a 1080x1920 MP4 in `video/`
(not tracked). Options: `--lang en|es`, `--age`, `--sex All|Women|Men`, `--seconds`, `--dark`. Needs Playwright and ffmpeg.
It opens the page in video mode (`?video#clock`), which shows only the clock inside the safe area of the frame.
