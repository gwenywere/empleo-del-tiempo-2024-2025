# The gender gap in time use in Spain

A static page on how women and men in Spain split their day between paid work, household and family care and free time,
by age, household type and autonomous community. Data: INE, Encuesta de Empleo del Tiempo 2024-2025.

Open `index.html` through a local server (`python3 -m http.server`), or the GitHub Pages site of this repository.

## Contents

- `data/83237.csv`, `83241.csv`, `83259.csv`: INE tables (tab-separated, as downloaded): sex × activity × age,
  sex × activity × household type, sex × activity × autonomous community.
- `data/hogar_edad_2425.json`: sex × household type × age, computed from the 2024-2025 microdata
  (https://www.ine.es/ftp/microdatos/emptiem/datos_2425.zip) by `scripts/microdatos_hogar_edad.py`.
  Each diary is weighted by `FACTORF` and by day type (Monday–Thursday 4/7; Friday, Saturday, Sunday 1/7 each),
  which reproduces INE's published tables.
- `js/page.js`: calculations and charts (d3 v7, bundled in `js/`); `js/dash.js`: loads the data and redraws.
- `fonts/`: Inter, Space Grotesk and JetBrains Mono (SIL Open Font License).

Rebuild the microdata extract: `python3 scripts/microdatos_hogar_edad.py datos_2425.zip data/hogar_edad_2425.json`
