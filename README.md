# The gender gap in time use in Spain

Static pages on how people in Spain spend their day, from INE's Encuesta de Empleo del Tiempo 2024-2025, in seven tabs:
the gender gap (by age, household type and region), a day in Spain by age (24-hour stacked bars), social media, the life course
(small multiples), weekdays vs weekend, common vs intense activities (% who do it against duration), and a heatmap of
every activity by age. Each tab has its own link: `#day`, `#social`, `#life`, `#week`, `#intensity`, `#heatmap`.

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
- `js/page.js` (gender gap, a day in Spain) and `js/more.js` (the other four tabs): calculations and charts (d3 v7, bundled in `js/`); `js/dash.js`: loads the data and redraws.
- `fonts/`: Inter, Space Grotesk and JetBrains Mono (SIL Open Font License).

Rebuild the microdata extract: `python3 scripts/microdatos_hogar_edad.py datos_2425.zip data/hogar_edad_2425.json`
