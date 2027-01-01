// Shared export function: UTF-8 BOM for Excel; CRLF and quoted fields.
import { CRISES, RISK } from './data.js';
import { populationFor, needShare } from './population.js';

export const needPeriod = c => c?.estimate ? 'Mar 2026 estimate · Sida' : c?.iso[0] === 'LBN' ? 'Mar–Aug 2026 flash appeal' : '2027 outlook · UN GHO';

export function crisesCsv() {
  const csvCell = v => '"' + String(v ?? '').replace(/"/g,'""') + '"';
  const lines = [
    ['country','iso3','people_in_need_millions','need_reporting_period','need_is_estimate','population_projection_year','population_projection_persons','need_share_percent','funded_percent_2026','funding_gap_percent_2026','inform_risk_mid_2026','drivers','notes','funding_snapshot_date','inform_primary_source_checked'],
    ...CRISES.map(c => [c.name,c.iso.join(';'),c.need,needPeriod(c),c.estimate ? 'yes' : 'no',populationFor(c)?.year,populationFor(c)?.people,needShare(c)?.toFixed(1),c.funded,c.funded == null ? null : (100-c.funded).toFixed(1),RISK[c.iso[0]],c.drivers,c.note,'2027-01-01','no'])
  ];
  return '\ufeff' + lines.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
