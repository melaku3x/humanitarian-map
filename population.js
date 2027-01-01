// UN DESA Population Division, World Population Prospects 2024, medium scenario.
// 1 July population (persons); reporting year matched to the need figure.
// Source: https://github.com/datasets/world-population-prospects/blob/fa90dc98bf2a8f253d2a3249b4c9e349d09d4b0e/data/population-indicators.csv
// Source data licensed CC BY 3.0 IGO. See README for attribution and reproduction.
export const POPULATION = {
  "AFG": {
    "year": 2027,
    "people": 46258906
  },
  "BFA": {
    "year": 2027,
    "people": 25130911
  },
  "CAF": {
    "year": 2027,
    "people": 5888123
  },
  "CMR": {
    "year": 2027,
    "people": 31410384
  },
  "COD": {
    "year": 2027,
    "people": 120129746
  },
  "COL": {
    "year": 2027,
    "people": 54422266
  },
  "ETH": {
    "year": 2026,
    "people": 138902185
  },
  "HTI": {
    "year": 2027,
    "people": 12167806
  },
  "LBN": {
    "year": 2026,
    "people": 5897467
  },
  "MLI": {
    "year": 2027,
    "people": 26679170
  },
  "MMR": {
    "year": 2027,
    "people": 55502482
  },
  "MOZ": {
    "year": 2027,
    "people": 37668658
  },
  "NER": {
    "year": 2027,
    "people": 29723696
  },
  "NGA": {
    "year": 2027,
    "people": 247374263
  },
  "PSE": {
    "year": 2027,
    "people": 5800073
  },
  "SDN": {
    "year": 2027,
    "people": 54724218
  },
  "SOM": {
    "year": 2027,
    "people": 20959062
  },
  "SSD": {
    "year": 2027,
    "people": 12687303
  },
  "SYR": {
    "year": 2026,
    "people": 26472497
  },
  "TCD": {
    "year": 2027,
    "people": 22175375
  },
  "UKR": {
    "year": 2027,
    "people": 39245208
  },
  "VEN": {
    "year": 2027,
    "people": 28758567
  },
  "YEM": {
    "year": 2027,
    "people": 44145626
  }
};

export function populationFor(c) {
  if (!c || c.untracked || c.iso.length !== 1) return null;
  return POPULATION[c.iso[0]] ?? null;
}

export function needShare(c) {
  const p = populationFor(c);
  return p && Number.isFinite(c.need) ? c.need * 100000000 / p.people : null;
}
