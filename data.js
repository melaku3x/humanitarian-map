// INFORM Risk Index, Mid 2026 release (0 to 10), keyed by ISO3.
// Transcribed from Geo-Parity; official JRC workbook comparison pending.
export const RISK = {
  SGP: 0.7, LIE: 0.9, LUX: 1, DNK: 1.5, QAT: 1.5, SYC: 1.5, ISL: 1.6, MLT: 1.6,
  NZL: 1.6, BHR: 1.8, KNA: 1.8, BRB: 1.9, CHE: 1.9, CZE: 1.9, EST: 1.9, PRT: 1.9,
  SVN: 1.9, FIN: 2, JPN: 2, KOR: 2, MUS: 2, NOR: 2, ATG: 2.1, LTU: 2.1,
  NRU: 2.1, GBR: 2.2, HUN: 2.2, MDV: 2.2, PLW: 2.2, ARE: 2.3, BRN: 2.3, BHS: 2.3,
  IRL: 2.3, OMN: 2.3, AUS: 2.4, BLR: 2.4, CPV: 2.4, DEU: 2.4, POL: 2.4, AUT: 2.5,
  ESP: 2.5, HRV: 2.5, LCA: 2.5, NLD: 2.5, STP: 2.5, TUV: 2.5, URY: 2.5, BEL: 2.6,
  CAN: 2.6, DMA: 2.6, KAZ: 2.6, LVA: 2.6, MNE: 2.6, MKD: 2.6, MNG: 2.6, BGR: 2.7,
  FRA: 2.7, SWE: 2.7, WSM: 2.7, BTN: 2.8, GRD: 2.8, ROU: 2.8, SVK: 2.8, TKM: 2.8,
  BWA: 2.9, CHN: 2.9, CYP: 2.9, GRC: 2.9, TON: 2.9, TTO: 2.9, VCT: 2.9, KWT: 3,
  ALB: 3.1, CHL: 3.1, FJI: 3.1, ITA: 3.1, COM: 3.1, PRY: 3.1, SAU: 3.1, SUR: 3.1,
  ARM: 3.2, MYS: 3.2, UZB: 3.2, BIH: 3.3, BLZ: 3.3, ISR: 3.3, USA: 3.3, FSM: 3.4,
  GEO: 3.4, LKA: 3.4, SRB: 3.4, TUN: 3.4, CUB: 3.5, GAB: 3.5, GNQ: 3.5, KGZ: 3.6,
  KIR: 3.6, PRK: 3.6, MHL: 3.6, JAM: 3.7, LAO: 3.7, LSO: 3.7, RUS: 3.8, TLS: 3.8,
  ARG: 3.9, MDA: 3.9, VNM: 3.9, CRI: 4, GUY: 4, PAN: 4, SWZ: 4, JOR: 4.1,
  DZA: 4.2, GMB: 4.2, GNB: 4.2, NAM: 4.2, MAR: 4.3, NIC: 4.3, TJK: 4.3, VUT: 4.3,
  DOM: 4.4, SLV: 4.4, ERI: 4.5, IDN: 4.5, AZE: 4.6, SLB: 4.6, SEN: 4.6, BRA: 4.7,
  MWI: 4.7, GIN: 4.8, SLE: 4.8, BOL: 4.9, LBR: 4.9, MEX: 4.9, PER: 4.9, THA: 4.9,
  ZWE: 4.9, EGY: 5.1, GHA: 5.1, CIV: 5.2, DJI: 5.2, IND: 5.2, TUR: 5.2, ZAF: 5.2,
  COL: 5.3, MRT: 5.3, PHL: 5.3, NPL: 5.4, RWA: 5.4, LBY: 5.5, TGO: 5.5, COG: 5.6,
  IRQ: 5.7, MDG: 5.7, UKR: 5.7, ECU: 5.8, HND: 5.8, IRN: 5.8, ZMB: 5.8, BGD: 5.9,
  GTM: 5.9, AGO: 6, TZA: 6, BEN: 6.1, KEN: 6.1, KHM: 6.1, LBN: 6.4, VEN: 6.4,
  BDI: 6.5, PSE: 6.5, PNG: 6.6, PAK: 6.6, CMR: 6.7, MMR: 6.7, UGA: 6.7, MOZ: 7,
  ETH: 7.1, NGA: 7.2, BFA: 7.3, MLI: 7.3, HTI: 7.6, SYR: 7.6, YEM: 7.7, AFG: 7.8,
  CAF: 7.8, NER: 7.8, SDN: 7.8, TCD: 7.9, COD: 8, SOM: 8.2, SSD: 8.3
};

// need = millions of people in need (UN Global Humanitarian Overview 2027)
// funded = % of the 2026 UN appeal received (UN Financial Tracking Service, Jan 1, 2027)
export const CRISES = [
  { name: "Sudan", iso: ['SDN'], lat: 15.5, lon: 30.5, need: 34.3, funded: 56.2, drivers: "Civil war, famine risk, mass displacement" },
  { name: "DR Congo", iso: ['COD'], lat: -3, lon: 23.5, need: 22.3, funded: 60.0, drivers: "Conflict in the east, an Ebola outbreak, mass displacement" },
  { name: "Yemen", iso: ['YEM'], lat: 15.6, lon: 47.5, need: 21.7, funded: 26.4, drivers: "Renewed fighting, hunger, displacement" },
  { name: "Ethiopia", iso: ['ETH'], lat: 8.8, lon: 39.5, need: 19.3, funded: null, estimate: true, drivers: "Conflict in the north, drought, aid cuts",
    note: "Sida's March 2026 report estimates 19.3 million people in need from unofficial partner reports. No comparable UN appeal funding figure is available." },
  { name: "Afghanistan", iso: ['AFG'], lat: 33.9, lon: 66, need: 16.3, funded: 36.3, drivers: "Hunger, natural disasters, economic stress, people returning" },
  { name: "Syria", iso: ['SYR'], lat: 35, lon: 38.5, need: 15.6, funded: 36.1, drivers: "Recovery after the war, displacement, poverty, drought",
    note: "The UN's 2027 plan lists the same 15.6 million figure as its 2026 plan." },
  { name: "Myanmar", iso: ['MMR'], lat: 21.2, lon: 96.2, need: 14.8, funded: 58.6, drivers: "Conflict, displacement, floods" },
  { name: "South Sudan", iso: ['SSD'], lat: 7.4, lon: 30.2, need: 11.7, funded: 43.9, drivers: "Fighting, refugees from Sudan, drought, disease" },
  { name: "Ukraine", iso: ['UKR'], lat: 49, lon: 31.4, need: 8.4, funded: 80.5, drivers: "Full-scale war, attacks on power and heating" },
  { name: "Venezuela", iso: ['VEN'], lat: 7.2, lon: -66, need: 7.9, funded: 53.3, drivers: "June 2026 earthquakes, economic hardship" },
  { name: "Colombia", iso: ['COL'], lat: 3.8, lon: -73, need: 7.8, funded: 53.1, drivers: "Armed conflict, displacement, an August 2026 earthquake" },
  { name: "Haiti", iso: ['HTI'], lat: 18.9, lon: -72.4, need: 6.5, funded: 64.6, drivers: "Gang violence, displacement, hunger" },
  { name: "Nigeria", iso: ['NGA'], lat: 9.6, lon: 8, need: 5.9, funded: 77.4, drivers: "Insurgency in the northeast, displacement, hunger" },
  { name: "Somalia", iso: ['SOM'], lat: 4.5, lon: 45.8, need: 5.8, funded: 38.2, drivers: "Drought, floods, conflict, aid cuts" },
  { name: "Chad", iso: ['TCD'], lat: 15.3, lon: 18.7, need: 5.4, funded: 48.3, drivers: "Refugees from Sudan, conflict around Lake Chad, hunger" },
  { name: "Mali", iso: ['MLI'], lat: 17.5, lon: -2.5, need: 5.0, funded: 32.2, drivers: "Armed conflict, displacement" },
  { name: "Gaza and West Bank", iso: ['PSE'], lat: 31.9, lon: 35.2, need: 3.8, funded: 40.6, drivers: "Hostilities in Gaza, violence and movement limits in the West Bank" },
  { name: "Burkina Faso", iso: ['BFA'], lat: 12.3, lon: -1.7, need: 3.7, funded: 28.3, drivers: "Armed conflict, displacement" },
  { name: "Niger", iso: ['NER'], lat: 17.4, lon: 9.4, need: 3.0, funded: 23.4, drivers: "Armed conflict, displacement, hunger" },
  { name: "Mozambique", iso: ['MOZ'], lat: -16.5, lon: 37, need: 3.0, funded: 46.1, drivers: "Insurgency in Cabo Delgado, cyclones" },
  { name: "Cameroon", iso: ['CMR'], lat: 5.6, lon: 12.7, need: 2.6, funded: 41.2, drivers: "Conflict in the west and Far North, displacement" },
  { name: "Central African Republic", iso: ['CAF'], lat: 6.6, lon: 20.7, need: 1.9, funded: 62.8, drivers: "Armed conflict, displacement" },
  { name: "Lebanon", iso: ['LBN'], lat: 33.9, lon: 35.8, need: 1.4, funded: 59.2, drivers: "Hostilities since March 2026, displacement",
    note: "The figure comes from the June 2026 revision of the UN flash appeal for March–August 2026." }
];
