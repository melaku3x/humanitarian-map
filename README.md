# Global Humanitarian Needs Tracker

An interactive geospatial workspace for exploring humanitarian needs, funding gaps and INFORM risk. The original 3D Equal Earth map remains the core visualization; country height changes with the selected indicator while color always represents INFORM risk.

Live map: https://melaku3x.github.io/humanitarian-map/

## What you can do

- Switch what the height means: people in need, need as a share of population, missing funding, or risk score
- Click a country or a name in the list to fly there and see what's driving the crisis
- Press "Flyover" to visit the eight highest-ranked tracked crises in the selected height mode
- Search and compare the 23 curated crisis profiles, inspect any visible country’s risk profile, and export the crisis dataset as CSV
- Open Data & methods for reporting periods, source portals and limitations
- Use the compass (or Esc) to reset, zoom controls to adjust the view, and Top view to switch to a near-overhead geographic view
- Drag to rotate, scroll to zoom, right-click and drag to pan

The lines on the cliffs work like a ruler. In the people in need view, each line is 5 million people; diagonal hatching identifies Ethiopia’s 2026 estimate without replacing the risk color. The same hatching carries over to the population-normalized view, where each cliff line represents 10 percentage points.

## How it works

1. Country borders are joined to the risk table by ISO3 country code.
2. Everything is projected to Equal Earth, so country sizes are fair to compare.
3. Each country is extruded into a block and scaled to its value.
4. Shaded relief (real terrain) is draped over the top of each block.

## Files

- `index.html`, `style.css`: responsive map workspace and application shell
- `ui.js`: country detail panels, data table, source dialog and CSV export
- `app.js`: the map, split into numbered sections
- `data.js`: the risk scores and crisis numbers
- `population.js`: ISO3-keyed population denominators and the normalized-need calculation
- `assets/`: borders, terrain and font
- `lib/vendor.js`: Three.js, d3-geo and topojson-client in one file, so the map doesn't depend on another site

## Run locally

No build tooling or API keys are required. From the repository root, run:

```sh
python -m http.server 8000
```

Open http://localhost:8000 in a WebGL-capable browser. All map geometry, relief and fonts are bundled locally. The project can still be deployed to any static hosting provider, including GitHub Pages.

## Data

- People in need: UN OCHA Global Humanitarian Overview 2027 (December 2026)
- Funding: UN Financial Tracking Service, 2026 appeals, as of December 29, 2026
- Risk scores: INFORM Risk Index Mid 2026, European Commission Joint Research Centre
- Population: United Nations, DESA, Population Division (2024), [World Population Prospects 2024](https://population.un.org/wpp/), medium variant, total population on 1 July. Values in persons extracted from the [pinned WPP-derived CSV](https://github.com/datasets/world-population-prospects/blob/fa90dc98bf2a8f253d2a3249b4c9e349d09d4b0e/data/population-indicators.csv), commit `fa90dc98bf2a8f253d2a3249b4c9e349d09d4b0e`. Population data licensed [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/).
- Borders and shaded relief: Natural Earth

The map covers the 21 countries with a full UN response plan for 2027, plus Ethiopia and Lebanon. A few things to know:

- Ethiopia: the UN hasn't published a total in almost two years, so I used an estimate from Sida, Sweden's aid agency.
- Lebanon: the number is from the UN's June to August 2026 emergency appeal.
- Syria: the UN is still using its 2026 number.

The numbers are typed in by hand in `data.js`, not a live feed. The original humanitarian and risk values have not been independently revalidated. Missing data is not zero. The funding gap is the share of an appeal not funded (100 − percentage funded), not a dollar figure. The risk table contains 191 entries; not every entry has a visible polygon at this map resolution. The crisis ranking and flyover cover the tracked crisis profiles, rather than every risk record.

## Cartographic decisions and limitations

- Equal Earth preserves relative area on the base plane. A tilted perspective view does not preserve apparent screen area; tall countries may obscure neighbors. Top view reduces that occlusion, and the country table gives exact values.
- Height and color encode different quantities. A nonzero base slab makes the outline visible, even where the selected metric is unavailable. Missing metric values are not zeros.
- The map represents country-level aggregates, not the locations of affected communities. The absolute need metric can favor more populous countries. Need / pop. uses need in people divided by WPP medium-projection population × 100, matching 2027 to the outlook and 2026 to the Ethiopia, Syria and Lebanon figures. This is a relative burden proxy, not a survey-based percentage of residents. Differences in humanitarian reporting coverage and population displacement can affect the numerator and denominator; ratios must not be interpreted as precise shares or capped at 100%.
- Ethiopia has a different source and reporting period. The hatching applies to its estimated humanitarian need and the derived need / population ratio, not its INFORM score. Other reporting-period exceptions are identified in country profiles and CSV.
- The original risk palette is retained; exact scores are also available in the country table. A formal color-vision accessibility audit and primary-source risk workbook reconciliation are still needed.

## Data checks

Run `node scripts/check-data.mjs` (Node 22 or newer) to check ISO3 joins, ranges, population reporting years, missing values and funding counts. This tests internal consistency, not the accuracy of the manually transcribed source figures. The output reports unmatched map and risk IDs for review.

To independently reproduce the population denominators, download the [UN WPP 2024 medium demographic indicators](https://population.un.org/wpp/downloads) CSV or the pinned mirror above. Run:

```sh
python scripts/check_population.py path/to/WPP2024_Demographic_Indicators_Medium.csv.gz
```

This reads the published July population values, converts the original thousand-person units to persons, and compares the ISO3/year pairs against the site's frozen denominators. The mirror may also be supplied directly as a CSV. The original humanitarian and INFORM figures remain manually maintained and require primary-source reconciliation.

## License

MIT for the code. Data sources keep their own licenses.
