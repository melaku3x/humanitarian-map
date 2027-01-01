// Presentation and data utilities. No network calls: the original data.js is the source of truth.
import { CRISES, RISK } from './data.js';
import { populationFor, needShare } from './population.js';
const $ = id => document.getElementById(id);
const number = value => value == null ? '—' : value.toFixed(1);
const needPeriod = c => c?.estimate ? '2026 estimate · Sida' : c?.iso[0] === 'SYR' ? '2026 figure · UN' : c?.iso[0] === 'LBN' ? 'Jun–Aug 2026 emergency appeal' : '2027 outlook · UN GHO';
const escapeText = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const earlier = c => c.estimate || c.iso[0] === 'SYR' || c.iso[0] === 'LBN';
const riskOf = c => RISK[c.iso[0]];
const homeProfile = $('profile-content').innerHTML;
let current = null;

function fillCounts() {
  const below = CRISES.filter(c => c.funded !== null && c.funded < 50).length;
  const above = CRISES.filter(c => c.funded !== null && c.funded >= 50).length;
  const missing = CRISES.length-below-above;
  $('funding-observed').textContent = (below+above)+' appeals';
  $('funding-distribution').innerHTML = [[below,'#ce955d','Below 50%'],[above,'#b6b4a4','50% or more'],[missing,'#514d47','No data']].map(([v,col,label])=>`<span style="flex:${v};background:${col}" title="${label}: ${v}" aria-label="${label}: ${v}">${v}</span>`).join('');
  $('crisis-count').textContent = CRISES.length;
  $('risk-count').textContent = Object.keys(RISK).length;
  if ($('coverage-crises')) $('coverage-crises').textContent = CRISES.length;
  if ($('coverage-risk')) $('coverage-risk').textContent = Object.keys(RISK).length;
}
function meter(value, color) {
  return value == null ? '' : `<div class="profile-meter"><i style="width:${Math.max(0, Math.min(value,100))}%;background:${color}"></i></div>`;
}

export function showProfile(c, riskColor) {
  current = c;
  $('profile-panel').classList.toggle('has-selection', !!c);
  $('explore').classList.toggle('has-profile', !!c);
  $('profile-close').hidden = !c;
  if (!c) { $('profile-content').innerHTML = homeProfile; fillCounts(); return; }
  const tracked = !c.untracked;
  const risk = riskOf(c);
  const funded = tracked ? c.funded : null;
  const population = populationFor(c), share = needShare(c);
  $('profile-content').innerHTML = `
    <div class="profile-country"><h2>${escapeText(c.name)}</h2></div>
    <div class="profile-metric"><span>People in need</span><strong>${tracked ? number(c.need) + 'M' : '—'}</strong><small>${tracked ? escapeText(needPeriod(c)) : 'No estimate in this dataset'}</small>${share === null ? '' : `<small>${number(share)}% of projected population (${population.year})</small>`}</div>
    <div class="profile-metric"><span>2026 appeal funded</span><strong>${funded == null ? '—' : number(funded)+'%'}</strong>${meter(funded,'#b6b4a4')}<small>${funded == null ? 'No funding figure available' : number(100-funded)+'% funding gap · Dec 29, 2026'}</small></div>
    <div class="profile-metric"><span>INFORM risk</span><strong>${risk === undefined ? '—' : number(risk)+' / 10'}</strong>${meter(risk === undefined ? null : risk*10,riskColor(risk))}<small>Mid-2026 · EU JRC</small></div>
    ${tracked ? `<div class="profile-section"><h3>What’s causing it</h3><p>${escapeText(c.drivers)}</p></div>` : '<div class="profile-section"><h3>Coverage</h3><p>No crisis profile for this country. This does not mean there is no need.</p></div>'}
    ${c.note ? `<div class="profile-section source-note"><h3>Reporting note</h3><p>${escapeText(c.note)}</p></div>` : ''}
    <div class="profile-section"><button class="text-button" data-open-data>Sources &amp; methodology →</button></div>`;
  $('profile-content').scrollTop = 0;
}

export function initializeUI({onSelect,onClear}) {
  fillCounts();
  function open(dialog) {
    if (dialog.open) return;
    dialog.showModal();
  }
  $('countries-nav').onclick = () => open($('countries-dialog'));
  $('data-nav').onclick = () => open($('data-dialog'));
  document.addEventListener('click', e => {
    if (e.target.closest('[data-open-data]')) open($('data-dialog'));
    if (e.target.closest('[data-close]')) e.target.closest('dialog')?.close();
  });
  $('profile-close').onclick = onClear;
  function table() {
    const q = $('table-search').value.trim().toLowerCase();
    const rows = CRISES.filter(c => c.name.toLowerCase().includes(q) || c.iso.some(x => x.toLowerCase().includes(q)));
    $('country-table').innerHTML = rows.map(c => `<tr><td><button class="country-link" data-country="${c.iso[0]}" aria-label="Explore ${escapeText(c.name)}">${escapeText(c.name)}${earlier(c) ? ' *' : ''}</button></td><td>${number(c.need)}M</td><td>${needShare(c) === null ? '—' : number(needShare(c))+'%'}</td><td>${c.funded == null ? '—' : number(c.funded)+'%'}</td><td>${number(riskOf(c))}</td></tr>`).join('') || '<tr><td colspan="5">No matching countries.</td></tr>';
  }
  table();
  $('table-search').oninput = table;
  $('country-table').onclick = e => {
    const id = e.target.closest('[data-country]')?.dataset.country;
    if (!id) return;
    $('countries-dialog').close();
    onSelect(CRISES.find(c => c.iso.includes(id)));
  };
  $('export').onclick = () => {
    const csvCell = v => '"' + String(v ?? '').replace(/"/g,'""') + '"';
    const lines = [
      ['country','iso3','people_in_need_millions','need_reporting_period','population_projection_year','population_projection_persons','need_share_percent','funded_percent_2026','funding_gap_percent_2026','inform_risk_mid_2026','drivers','notes','snapshot'],
      ...CRISES.map(c => [c.name,c.iso.join(';'),c.need,needPeriod(c),populationFor(c)?.year,populationFor(c)?.people,needShare(c)?.toFixed(1),c.funded,c.funded == null ? null : (100-c.funded).toFixed(1),riskOf(c),c.drivers,c.note,'December 2026'])
    ];
    const blob = new Blob([lines.map(row => row.map(csvCell).join(',')).join('\r\n')], {type:'text/csv;charset=utf-8'});
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href=url; link.download='ghnt-crises-december-2026.csv'; document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
}
