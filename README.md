# Global Humanitarian Needs Tracker

A 3D map of where people need humanitarian aid the most. Each country rises with the number of people in need, and its color is its INFORM risk score.

Live map: https://melaku3x.github.io/humanitarian-map/

## What you can do

- Switch what the height means: people in need, missing funding, or risk score
- Click a country or a name in the list to fly there and see what's driving the crisis
- Press "Play flyover" to visit the eight biggest crises
- Drag to rotate, scroll to zoom, right-click and drag to pan

The lines on the cliffs work like a ruler. In the people in need view, each line is 5 million people.

## How it works

1. Country borders are joined to the risk table by ISO3 country code.
2. Everything is projected to Equal Earth, so country sizes are fair to compare.
3. Each country is extruded into a block and scaled to its value.
4. Shaded relief (real terrain) is draped over the top of each block.

## Files

- `index.html`, `style.css`: the page
- `app.js`: the map, split into numbered sections
- `data.js`: the risk scores and crisis numbers
- `assets/`: borders, terrain and font
- `lib/vendor.js`: Three.js, d3-geo and topojson-client in one file, so the map doesn't depend on another site

## Data

- INFORM Risk Index 2024, European Commission Joint Research Centre
- UN OCHA Global Humanitarian Overview 2025
- UNHCR and ACAPS
- Borders and shaded relief: Natural Earth

The numbers are approximate and typed in by hand, not a live feed. Niger, Mali and Chad share one combined figure.

## License

MIT for the code. Data sources keep their own licenses.
