# Global Humanitarian Needs Tracker

I built this to compare humanitarian need, funding gaps and INFORM risk on one map. Need is shown as a total or relative to population.

[Open the map](https://melaku3x.github.io/humanitarian-map/)

Updated December 2026. The data is manually maintained, not live.

## What you can do

- Explore 23 crisis profiles and 191 INFORM risk scores.
- Switch between people in need, need relative to population, funding gap and risk score.
- Search or click a country to see its figures and what's causing the crisis.
- Play a flyover of the top eight crises in the selected view.
- Compare countries in a table and download the data as a CSV.
- Rotate, zoom or switch to Top view. Press Esc or the compass to reset.

## How the map works

Country boundaries and risk scores are joined by ISO3 country code. I use the Equal Earth projection to preserve relative country area on the ground plane. Three.js draws the 3D countries, with Natural Earth shaded relief on top.

Height represents the selected metric. Color always represents INFORM risk, from 0 to 10. Each line on a country's cliff represents:

- People in need: 5 million people
- Need / population: 10 percentage points
- Funding gap: 20 percentage points
- Risk score: 2 points

The striped top on Ethiopia marks an estimate in both need views.

## Sources

| Data | Source |
| --- | --- |
| People in need | [UN OCHA Global Humanitarian Overview 2027](https://humanitarianaction.info/) |
| Funding | [UN Financial Tracking Service](https://fts.unocha.org/), Dec 29, 2026 |
| Risk | [INFORM Risk Index](https://drmkc.jrc.ec.europa.eu/inform-index/), Mid-2026 |
| Population | [UN World Population Prospects 2024](https://population.un.org/wpp/), medium projection |
| Boundaries and shaded relief | [Natural Earth](https://www.naturalearthdata.com/) |

Ethiopia uses a 2026 estimate from [Sida](https://www.sida.se/) and has no funding figure. Syria uses its 2026 need figure; Lebanon uses its June–August 2026 emergency appeal. Other tracked need figures use the 2027 outlook.

Population denominators come from the [pinned UN WPP-derived CSV](https://github.com/datasets/world-population-prospects/blob/fa90dc98bf2a8f253d2a3249b4c9e349d09d4b0e/data/population-indicators.csv), UN DESA Population Division (2024), licensed [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/). They are July 1 projections in persons for the same year as each need figure.

## A few limitations

- Funding gap means the percentage of the appeal not funded, not the dollar amount.
- Need / population = people in need ÷ projected population × 100. It's a measure of relative burden, not an exact percentage of residents. Displacement and different reporting coverage can affect the result.
- Tall countries can hide smaller ones in 3D. Top view and the country table help; perspective still distorts apparent area.
- These are country-level figures, not the locations of affected people. Missing data does not mean zero need. Not every risk record has a visible polygon at this map resolution.
- The manually entered humanitarian and INFORM figures still need checking against their primary sources. Color-vision accessibility and broader mobile testing are also on the list.

## Run locally

No API key, map service or build step is required. From the repository root:

```sh
python -m http.server 8000
```

Open http://localhost:8000 in a browser with WebGL. The project uses Three.js, d3-geo and topojson-client, and is hosted on GitHub Pages.

## Data and checks

The crisis and risk numbers are in `data.js`. Population figures are in `population.js`. Map rendering is in `app.js` and the interface is in `ui.js`.

```sh
node scripts/check-data.mjs
python scripts/check_population.py path/to/WPP2024_Demographic_Indicators_Medium.csv.gz
```

The Node check needs Node 22+ and checks the country joins, value ranges, reporting years and funding counts. The Python check compares population figures to a downloaded UN WPP CSV or the pinned mirror above, converting the original thousands to persons. These checks do not verify the humanitarian or risk figures against their source publications.

## License

MIT for the code. Data sources retain their own licenses.
