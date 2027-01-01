"""Reproduce the population denominators from UN WPP 2024 or the pinned CSV mirror.

Usage:
    python scripts/check_population.py path/to/WPP2024_Demographic_Indicators_Medium.csv.gz
    python scripts/check_population.py path/to/population-indicators.csv
"""
import csv
from decimal import Decimal
import gzip
import json
from pathlib import Path
import sys

if len(sys.argv) != 2:
    sys.exit(__doc__)

root = Path(__file__).resolve().parent.parent
# Read the frozen, ISO3-keyed records used by the site.
module = (root / "population.js").read_text(encoding="utf-8")
expected = json.loads(module.split("export const POPULATION = ", 1)[1].split(";\n", 1)[0])
path = Path(sys.argv[1])
opener = gzip.open if path.suffix == ".gz" else open
observed = {}

with opener(path, "rt", encoding="utf-8-sig", newline="") as f:
    reader = csv.DictReader(f)
    original = "TPopulation1July" in reader.fieldnames
    for row in reader:
        iso = row["ISO3_code" if original else "iso3"]
        if iso not in expected:
            continue
        year = int(row["Time" if original else "year"])
        if year != expected[iso]["year"]:
            continue
        if original:
            if row["Variant"] != "Medium":
                continue
            # UN uses thousands of persons in its demographic indicators file.
            population = int(Decimal(row["TPopulation1July"]) * 1000)
        else:
            if row["period"] != "projection":
                continue
            population = int(row["population"])
        if iso in observed:
            sys.exit(f"Duplicate population record: {iso} {year}")
        observed[iso] = {"year": year, "people": population}

if observed != expected:
    for iso, record in expected.items():
        if observed.get(iso) != record:
            print(f"{iso}: site {record}; source {observed.get(iso)}")
    sys.exit("Population verification failed.")
print(f"PASS: all {len(observed)} population denominators match the supplied source.")
