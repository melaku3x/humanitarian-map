// Check local data integrity; this is not validation against the source publications.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CRISES, RISK } from '../data.js';
import { POPULATION, populationFor, needShare } from '../population.js';
import { crisesCsv } from '../csv.js';
const map = JSON.parse(readFileSync(new URL('../assets/countries.json', import.meta.url), 'utf8'));
const ids = new Set(map.objects.countries.geometries.map(g => g.id));
const valid = (value, max) => Number.isFinite(value) && value >= 0 && value <= max;
const used = new Set();
for (const [iso, score] of Object.entries(RISK)) {
  assert.match(iso, /^[A-Z]{3}$/, 'Invalid risk ISO3 code');
  assert(valid(score, 10), `Invalid risk score for ${iso}`);
}
for (const c of CRISES) {
  assert(c.name && c.iso.length && Number.isFinite(c.need) && c.need >= 0, 'Invalid crisis record');
  const population = populationFor(c);
  assert(population && Number.isInteger(population.people) && population.people > 0, `Invalid population for ${c.name}`);
  assert.equal(population.year, ['ETH','LBN'].includes(c.iso[0]) ? 2026 : 2027, `Population reporting-year mismatch for ${c.name}`);
  assert(Number.isFinite(needShare(c)) && needShare(c) >= 0, `Invalid need/population ratio for ${c.name}`);
  assert(c.funded === null || valid(c.funded, 100), `Invalid funding for ${c.name}`);
  assert(valid(c.lat + 90, 180) && valid(c.lon + 180, 360), `Invalid coordinates for ${c.name}`);
  for (const iso of c.iso) {
    assert.match(iso, /^[A-Z]{3}$/);
    assert(!used.has(iso), `Duplicate crisis ISO3: ${iso}`);
    used.add(iso);
    assert(ids.has(iso), `No country geometry for ${iso}`);
    assert(Object.hasOwn(RISK, iso), `No risk score for tracked crisis ${iso}`);
  }
}
assert.equal(Object.keys(POPULATION).length, CRISES.length, 'Population coverage mismatch');
const below = CRISES.filter(c => c.funded !== null && c.funded < 50).length;
const above = CRISES.filter(c => c.funded !== null && c.funded >= 50).length;
const missing = CRISES.filter(c => c.funded === null).length;
assert.equal(below + above + missing, CRISES.length);
const unjoined = Object.keys(RISK).filter(iso => !ids.has(iso));
console.log(`PASS: ${CRISES.length} unique crisis profiles, ${Object.keys(RISK).length} risk records; all tracked crises join to geometry and risk.`);
console.log(`Population: ${Object.keys(POPULATION).length} matched reporting-year denominators; ratio = need / projected population × 100.`);
console.log(`Funding: ${below} below 50%, ${above} at least 50%, ${missing} missing.`);
console.log(`Risk records without corresponding polygon at this map resolution: ${unjoined.join(', ') || 'none'}.`);
console.log(`Polygon IDs without corresponding risk score: ${[...ids].filter(iso => !Object.hasOwn(RISK, iso)).length}.`);
console.log('Local consistency only; does not independently verify against external publications.');

const csv = crisesCsv();
assert(csv.startsWith('\ufeff'), 'CSV must include UTF-8 BOM for Excel');
const csvRows = csv.trimEnd().split('\r\n');
assert.equal(csvRows.length, CRISES.length + 1, 'CSV row count mismatch');
assert(csvRows[0].includes('"need_is_estimate"'));
assert(csvRows.find(row => row.startsWith('"Ethiopia","ETH",')).includes('"Mar 2026 estimate · Sida","yes"'));
console.log('CSV: all 23 crisis rows; Ethiopia estimate flag and Excel UTF-8 encoding present.');
