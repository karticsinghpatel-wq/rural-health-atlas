import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CSV_DIR = path.join(ROOT, 'data', 'appendix-a');
const OUT_DIR = path.join(ROOT, 'src', 'data');

const DISPLAY_NAMES = {
  INAN: { name: 'Andaman & Nicobar Islands', short: 'A&N Islands', type: 'UT' },
  INAP: { name: 'Andhra Pradesh', short: 'Andhra Pradesh', type: 'State' },
  INAR: { name: 'Arunachal Pradesh', short: 'Arunachal Pradesh', type: 'State' },
  INAS: { name: 'Assam', short: 'Assam', type: 'State' },
  INBR: { name: 'Bihar', short: 'Bihar', type: 'State' },
  INCH: { name: 'Chandigarh', short: 'Chandigarh', type: 'UT' },
  INCT: { name: 'Chhattisgarh', short: 'Chhattisgarh', type: 'State' },
  INDH: { name: 'Dadra & Nagar Haveli and Daman & Diu', short: 'DNH & DD', type: 'UT' },
  INDL: { name: 'Delhi', short: 'Delhi', type: 'UT' },
  INGA: { name: 'Goa', short: 'Goa', type: 'State' },
  INGJ: { name: 'Gujarat', short: 'Gujarat', type: 'State' },
  INHP: { name: 'Himachal Pradesh', short: 'Himachal Pradesh', type: 'State' },
  INHR: { name: 'Haryana', short: 'Haryana', type: 'State' },
  INJH: { name: 'Jharkhand', short: 'Jharkhand', type: 'State' },
  INJK: { name: 'Jammu & Kashmir', short: 'Jammu & Kashmir', type: 'UT' },
  INKA: { name: 'Karnataka', short: 'Karnataka', type: 'State' },
  INKL: { name: 'Kerala', short: 'Kerala', type: 'State' },
  INLA: { name: 'Ladakh', short: 'Ladakh', type: 'UT' },
  INLD: { name: 'Lakshadweep', short: 'Lakshadweep', type: 'UT' },
  INMH: { name: 'Maharashtra', short: 'Maharashtra', type: 'State' },
  INML: { name: 'Meghalaya', short: 'Meghalaya', type: 'State' },
  INMN: { name: 'Manipur', short: 'Manipur', type: 'State' },
  INMP: { name: 'Madhya Pradesh', short: 'Madhya Pradesh', type: 'State' },
  INMZ: { name: 'Mizoram', short: 'Mizoram', type: 'State' },
  INNL: { name: 'Nagaland', short: 'Nagaland', type: 'State' },
  INOR: { name: 'Odisha', short: 'Odisha', type: 'State' },
  INPB: { name: 'Punjab', short: 'Punjab', type: 'State' },
  INPY: { name: 'Puducherry', short: 'Puducherry', type: 'UT' },
  INRJ: { name: 'Rajasthan', short: 'Rajasthan', type: 'State' },
  INSK: { name: 'Sikkim', short: 'Sikkim', type: 'State' },
  INTG: { name: 'Telangana', short: 'Telangana', type: 'State' },
  INTN: { name: 'Tamil Nadu', short: 'Tamil Nadu', type: 'State' },
  INTR: { name: 'Tripura', short: 'Tripura', type: 'State' },
  INUP: { name: 'Uttar Pradesh', short: 'Uttar Pradesh', type: 'State' },
  INUT: { name: 'Uttarakhand', short: 'Uttarakhand', type: 'State' },
  INWB: { name: 'West Bengal', short: 'West Bengal', type: 'State' },
};

function readCsv(filename) {
  const text = fs.readFileSync(path.join(CSV_DIR, filename), 'utf8').trim();
  const lines = text.split(/\r?\n/);
  const headers = lines[0].split(',');
  const byId = {};
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',');
    const row = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = cols[j];
    }
    byId[row.id] = row;
  }
  return byId;
}

/**
 * Parse a cell from Appendix A.
 * Returns { status: 'value' | 'na' | 'napp' | 'surplus' | 'absent', value: number | null, raw: string }
 * Note: Meghalaya 2025 pharmacist shortfall is printed as "-24" (Caveat 5); treat as surplus (0 gap).
 */
function parseCell(raw, { isShortfall = false, id = '', table = '' } = {}) {
  if (raw === undefined || raw === null) {
    return { status: 'na', value: null, raw: '' };
  }
  const s = String(raw).trim();
  if (s === 'NA') return { status: 'na', value: null, raw: s };
  if (s === 'NAPP') return { status: 'napp', value: null, raw: s };
  if (s === '-') return { status: 'absent', value: null, raw: s };
  if (s === '*') return { status: 'surplus', value: 0, raw: s };
  const n = Number(s);
  if (Number.isNaN(n)) {
    throw new Error(`Unexpected cell value "${s}" in ${table} for ${id}`);
  }
  if (isShortfall && n < 0) {
    // Caveat 5: Meghalaya 2025 pharmacist shortfall printed as -24 -> treat as surplus (0 gap)
    return { status: 'surplus', value: 0, raw: s };
  }
  return { status: 'value', value: n, raw: s };
}

function toNum(cell) {
  return cell && cell.status === 'value' ? cell.value : null;
}

function parseBuildingRow(row, id, table) {
  return {
    y05: {
      total: parseCell(row.total_05, { id, table }),
      govt: parseCell(row.govt_05, { id, table }),
      rented: parseCell(row.rented_05, { id, table }),
      free: parseCell(row.free_05, { id, table }),
    },
    y25: {
      total: parseCell(row.total_25, { id, table }),
      govt: parseCell(row.govt_25, { id, table }),
      rented: parseCell(row.rented_25, { id, table }),
      free: parseCell(row.free_25, { id, table }),
    },
  };
}

function parseStaffRow(row, id, table, hasReq = true) {
  return {
    y05: {
      req: hasReq ? parseCell(row.req_05, { id, table }) : null,
      san: parseCell(row.san_05, { id, table }),
      pos: parseCell(row.pos_05, { id, table }),
      vac: parseCell(row.vac_05, { id, table, isShortfall: true }),
      short: hasReq ? parseCell(row.short_05, { id, table, isShortfall: true }) : null,
    },
    y25: {
      req: hasReq ? parseCell(row.req_25, { id, table }) : null,
      san: parseCell(row.san_25, { id, table }),
      pos: parseCell(row.pos_25, { id, table }),
      vac: parseCell(row.vac_25, { id, table, isShortfall: true }),
      short: hasReq ? parseCell(row.short_25, { id, table, isShortfall: true }) : null,
    },
  };
}

const s1 = readCsv('s1_facilities.csv');
const s2 = readCsv('s2_sc_buildings.csv');
const s3 = readCsv('s3_phc_buildings.csv');
const s4 = readCsv('s4_chc_buildings.csv');
const s5 = readCsv('s5_phc_doctors.csv');
const s6 = readCsv('s6_chc_specialists.csv');
const s7 = readCsv('s7_radiographers.csv');
const s8 = readCsv('s8_pharmacists.csv');
const s9 = readCsv('s9_lab_technicians.csv');
const s10 = readCsv('s10_nurses.csv');
const y24Fac = readCsv('y2024_facilities.csv');
const y24Bldg = readCsv('y2024_govt_buildings.csv');
const y24DocSpec = readCsv('y2024_doctors_specialists.csv');
const y24Other = readCsv('y2024_other_staff.csv');

const ids = Object.keys(DISPLAY_NAMES);
const states = {};

for (const id of ids) {
  const meta = DISPLAY_NAMES[id];
  const f = s1[id];
  const f24 = y24Fac[id];
  const b24 = y24Bldg[id];
  const ds24 = y24DocSpec[id];
  const o24 = y24Other[id];

  states[id] = {
    id,
    name: meta.name,
    shortName: meta.short,
    unitType: meta.type,
    parent2005: id === 'INTG' ? 'INAP' : id === 'INLA' ? 'INJK' : null,
    child2025: id === 'INAP' ? 'INTG' : id === 'INJK' ? 'INLA' : null,
    facilities: {
      sc: {
        y05: parseCell(f.sc_05, { id, table: 's1' }),
        y24: parseCell(f24.sc_24, { id, table: 'y24Fac' }),
        y25: parseCell(f.sc_25, { id, table: 's1' }),
      },
      phc: {
        y05: parseCell(f.phc_05, { id, table: 's1' }),
        y24: parseCell(f24.phc_24, { id, table: 'y24Fac' }),
        y25: parseCell(f.phc_25, { id, table: 's1' }),
      },
      chc: {
        y05: parseCell(f.chc_05, { id, table: 's1' }),
        y24: parseCell(f24.chc_24, { id, table: 'y24Fac' }),
        y25: parseCell(f.chc_25, { id, table: 's1' }),
      },
    },
    buildings: {
      sc: {
        ...parseBuildingRow(s2[id], id, 's2'),
        y24: {
          total: parseCell(b24.sc_total, { id, table: 'y24Bldg' }),
          govt: parseCell(b24.sc_govt, { id, table: 'y24Bldg' }),
        },
      },
      phc: {
        ...parseBuildingRow(s3[id], id, 's3'),
        y24: {
          total: parseCell(b24.phc_total, { id, table: 'y24Bldg' }),
          govt: parseCell(b24.phc_govt, { id, table: 'y24Bldg' }),
        },
      },
      chc: {
        ...parseBuildingRow(s4[id], id, 's4'),
        y24: {
          total: parseCell(b24.chc_total, { id, table: 'y24Bldg' }),
          govt: parseCell(b24.chc_govt, { id, table: 'y24Bldg' }),
        },
      },
    },
    staff: {
      doctors: {
        ...parseStaffRow(s5[id], id, 's5', true),
        pos24: parseCell(ds24.doctors_24, { id, table: 'y24DocSpec' }),
      },
      specialists: {
        ...parseStaffRow(s6[id], id, 's6', false),
        pos24: parseCell(ds24.specialists_24, { id, table: 'y24DocSpec' }),
      },
      radiographers: {
        ...parseStaffRow(s7[id], id, 's7', true),
        pos24: parseCell(o24.radiographers_24, { id, table: 'y24Other' }),
      },
      pharmacists: {
        ...parseStaffRow(s8[id], id, 's8', true),
        pos24: parseCell(o24.pharmacists_24, { id, table: 'y24Other' }),
      },
      labTechs: {
        ...parseStaffRow(s9[id], id, 's9', true),
        pos24: parseCell(o24.lab_techs_24, { id, table: 'y24Other' }),
      },
      nurses: {
        ...parseStaffRow(s10[id], id, 's10', true),
        pos24: null,
      },
    },
  };
}

// Compute merged 34-unit records (INTG -> INAP, INLA -> INJK) for 2005 & Change & national like-for-like
function mergeCellPair(a, b) {
  if (!a || !b) return { status: 'na', value: null, raw: 'NA' };
  if (a.status === 'value' && b.status === 'value') {
    return { status: 'value', value: a.value + b.value, raw: String(a.value + b.value) };
  }
  if (a.status === 'napp' && b.status === 'napp') return { status: 'napp', value: null, raw: 'NAPP' };
  if (a.status === 'value' && b.status === 'napp') return a;
  if (b.status === 'value' && a.status === 'napp') return b;
  return { status: 'na', value: null, raw: 'NA' };
}

const mergedUnits = {};
for (const id of ids) {
  if (id === 'INTG' || id === 'INLA') continue;
  const base = structuredClone(states[id]);
  const childId = id === 'INAP' ? 'INTG' : id === 'INJK' ? 'INLA' : null;
  if (childId) {
    const child = states[childId];
    base.mergedLabel = id === 'INAP'
      ? 'Andhra Pradesh + Telangana (undivided AP boundary)'
      : 'Jammu & Kashmir + Ladakh (undivided J&K boundary)';
    for (const fac of ['sc', 'phc', 'chc']) {
      base.facilities[fac].y25 = mergeCellPair(base.facilities[fac].y25, child.facilities[fac].y25);
      base.facilities[fac].y24 = mergeCellPair(base.facilities[fac].y24, child.facilities[fac].y24);
      for (const k of ['total', 'govt', 'rented', 'free']) {
        base.buildings[fac].y25[k] = mergeCellPair(base.buildings[fac].y25[k], child.buildings[fac].y25[k]);
      }
      base.buildings[fac].y24.total = mergeCellPair(base.buildings[fac].y24.total, child.buildings[fac].y24.total);
      base.buildings[fac].y24.govt = mergeCellPair(base.buildings[fac].y24.govt, child.buildings[fac].y24.govt);
    }
    for (const st of ['doctors', 'specialists', 'radiographers', 'pharmacists', 'labTechs', 'nurses']) {
      for (const k of ['req', 'san', 'pos']) {
        if (base.staff[st].y25[k]) {
          base.staff[st].y25[k] = mergeCellPair(base.staff[st].y25[k], child.staff[st].y25[k]);
        }
      }
      if (base.staff[st].pos24) {
        base.staff[st].pos24 = mergeCellPair(base.staff[st].pos24, child.staff[st].pos24);
      }
    }
  }
  mergedUnits[id] = base;
}

// National like-for-like & All-India 2025 totals
const staffKeys = [
  { key: 'doctors', label: 'Doctors at PHCs', shortLabel: 'PHC Doctors', hasReq: true },
  { key: 'specialists', label: 'Specialists at CHCs', shortLabel: 'CHC Specialists', hasReq: false },
  { key: 'radiographers', label: 'Radiographers at CHCs', shortLabel: 'Radiographers', hasReq: true },
  { key: 'pharmacists', label: 'Pharmacists at PHCs & CHCs', shortLabel: 'Pharmacists', hasReq: true },
  { key: 'labTechs', label: 'Lab technicians at PHCs & CHCs', shortLabel: 'Lab technicians', hasReq: true },
  { key: 'nurses', label: 'Nursing staff at PHCs & CHCs', shortLabel: 'Nursing staff', hasReq: true },
];

const staffNational = {};
for (const { key, label, shortLabel, hasReq } of staffKeys) {
  const included = [];
  const excluded = [];
  for (const unit of Object.values(mergedUnits)) {
    const s05 = toNum(unit.staff[key].y05.san);
    const p05 = toNum(unit.staff[key].y05.pos);
    const s25 = toNum(unit.staff[key].y25.san);
    const p25 = toNum(unit.staff[key].y25.pos);
    if (s05 !== null && p05 !== null && s25 !== null && p25 !== null) {
      included.push({ id: unit.id, s05, p05, s25, p25 });
    } else {
      excluded.push(unit.id);
    }
  }
  const san05 = included.reduce((a, b) => a + b.s05, 0);
  const pos05 = included.reduce((a, b) => a + b.p05, 0);
  const san25 = included.reduce((a, b) => a + b.s25, 0);
  const pos25 = included.reduce((a, b) => a + b.p25, 0);

  // All-India 2025 totals (all 36 states/UTs as published)
  let all25Req = 0;
  let all25San = 0;
  let all25Pos = 0;
  let all25VacPublished = 0;
  let all25ShortPublished = 0;
  let all05Req = 0;
  let all05San = 0;
  let all05Pos = 0;
  let all05VacPublished = 0;
  let all05ShortPublished = 0;
  for (const st of Object.values(states)) {
    const y05 = st.staff[key].y05;
    const y25 = st.staff[key].y25;
    all05San += toNum(y05.san) ?? 0;
    all05Pos += toNum(y05.pos) ?? 0;
    all05VacPublished += toNum(y05.vac) ?? 0;
    if (hasReq) {
      all05Req += toNum(y05.req) ?? 0;
      all05ShortPublished += toNum(y05.short) ?? 0;
    }
    all25San += toNum(y25.san) ?? 0;
    all25Pos += toNum(y25.pos) ?? 0;
    all25VacPublished += toNum(y25.vac) ?? 0;
    if (hasReq) {
      all25Req += toNum(y25.req) ?? 0;
      all25ShortPublished += toNum(y25.short) ?? 0;
    }
  }

  const fill05 = (pos05 / san05) * 100;
  const fill25 = (pos25 / san25) * 100;
  const posChangePct = ((pos25 - pos05) / pos05) * 100;
  const all25FillRate = (all25Pos / all25San) * 100;

  staffNational[key] = {
    key,
    label,
    shortLabel,
    hasReq,
    likeForLike: {
      unitCount: included.length,
      excludedIds: excluded,
      san05,
      pos05,
      san25,
      pos25,
      fill05,
      fill25,
      fillChangePp: fill25 - fill05,
      posChangePct,
    },
    allIndia2005: {
      req: hasReq ? all05Req : null,
      san: all05San,
      pos: all05Pos,
      vacIgnoringSurplus: all05VacPublished,
      shortIgnoringSurplus: hasReq ? all05ShortPublished : null,
    },
    allIndia2025: {
      req: hasReq ? all25Req : null,
      san: all25San,
      pos: all25Pos,
      vacIgnoringSurplus: all25VacPublished,
      vacNet: all25San - all25Pos,
      shortIgnoringSurplus: hasReq ? all25ShortPublished : null,
      fillRate: all25FillRate,
    },
  };
}

const buildingNational = {};
for (const { key, label } of [
  { key: 'sc', label: 'Sub Centres' },
  { key: 'phc', label: 'Primary Health Centres' },
  { key: 'chc', label: 'Community Health Centres' },
]) {
  const included = [];
  const excluded = [];
  for (const unit of Object.values(mergedUnits)) {
    const t05 = toNum(unit.buildings[key].y05.total);
    const g05 = toNum(unit.buildings[key].y05.govt);
    const t25 = toNum(unit.buildings[key].y25.total);
    const g25 = toNum(unit.buildings[key].y25.govt);
    if (t05 !== null && g05 !== null && t25 !== null && g25 !== null) {
      included.push({ id: unit.id, t05, g05, t25, g25 });
    } else {
      excluded.push(unit.id);
    }
  }
  const total05 = included.reduce((a, b) => a + b.t05, 0);
  const govt05 = included.reduce((a, b) => a + b.g05, 0);
  const total25 = included.reduce((a, b) => a + b.t25, 0);
  const govt25 = included.reduce((a, b) => a + b.g25, 0);

  let all05Total = 0;
  let all05Govt = 0;
  let all05Rented = 0;
  let all05Free = 0;
  let all25Total = 0;
  let all25Govt = 0;
  let all25Rented = 0;
  let all25Free = 0;
  for (const st of Object.values(states)) {
    all05Total += toNum(st.buildings[key].y05.total) ?? 0;
    all05Govt += toNum(st.buildings[key].y05.govt) ?? 0;
    all05Rented += toNum(st.buildings[key].y05.rented) ?? 0;
    all05Free += toNum(st.buildings[key].y05.free) ?? 0;
    all25Total += toNum(st.buildings[key].y25.total) ?? 0;
    all25Govt += toNum(st.buildings[key].y25.govt) ?? 0;
    all25Rented += toNum(st.buildings[key].y25.rented) ?? 0;
    all25Free += toNum(st.buildings[key].y25.free) ?? 0;
  }

  const pct05 = (govt05 / total05) * 100;
  const pct25 = (govt25 / total25) * 100;

  buildingNational[key] = {
    key,
    label,
    likeForLike: {
      unitCount: included.length,
      excludedIds: excluded,
      total05,
      govt05,
      total25,
      govt25,
      pct05,
      pct25,
      changePp: pct25 - pct05,
    },
    allIndia2005: { total: all05Total, govt: all05Govt, rented: all05Rented, free: all05Free },
    allIndia2025: {
      total: all25Total,
      govt: all25Govt,
      rented: all25Rented,
      free: all25Free,
      govtPct: (all25Govt / all25Total) * 100,
    },
  };
}

const facilitiesNational = {};
for (const { key, label } of [
  { key: 'sc', label: 'Sub Centres' },
  { key: 'phc', label: 'Primary Health Centres' },
  { key: 'chc', label: 'Community Health Centres' },
]) {
  let sum05 = 0;
  let sum24 = 0;
  let sum25 = 0;
  for (const st of Object.values(states)) {
    sum05 += toNum(st.facilities[key].y05) ?? 0;
    sum24 += toNum(st.facilities[key].y24) ?? 0;
    sum25 += toNum(st.facilities[key].y25) ?? 0;
  }
  facilitiesNational[key] = {
    key,
    label,
    unitCount: Object.keys(mergedUnits).length,
    total05: sum05,
    total24: sum24,
    total25: sum25,
    changePct: ((sum25 - sum05) / sum05) * 100,
  };
}

// Caveats metadata (from prompt Caveats 1-7)
const stateCaveats = {
  INAS: ['Missing most 2005 staffing figures (doctors, specialists, radiographers, pharmacists, lab technicians, nurses).'],
  INBR: ['Missing 2005 building ownership breakdown and all 2005 staffing figures.'],
  INJH: ['Missing 2005 building ownership breakdown and all 2005 staffing figures.'],
  INUP: [
    'Missing all 2005 staffing figures.',
    'Sharp 2024 → 2025 changes (cause not given in source): PHC doctors fell 2,827 → 1,682 while CHC specialists rose 976 → 1,519.',
  ],
  INAR: ['Missing 2005 building ownership breakdown (Sub Centres, PHCs, CHCs).'],
  INDL: ['Missing 2005 Sub Centre building breakdown. In 2025, Delhi had 2 rural Sub Centres and 0 rural PHCs/CHCs (staffing marked NAPP).'],
  INCH: ['In 2025, Chandigarh had 0 rural Sub Centres, PHCs, and CHCs (building & staffing marked NAPP).'],
  INJK: [
    'Missing 2005 building ownership breakdown.',
    'Boundary change (Aug 2019): J&K and Ladakh were bifurcated into two UTs. 2005 and Change views combine Ladakh into J&K.',
  ],
  INLA: [
    'Boundary change (Aug 2019): Ladakh became a separate UT; 2005 figures do not exist separately ("-"). 2005 and Change views combine Ladakh with Jammu & Kashmir.',
  ],
  INAP: ['Boundary change (2014): Telangana was formed from Andhra Pradesh. 2005 and Change views combine Telangana into Andhra Pradesh.'],
  INTG: ['Boundary change (2014): Telangana did not exist in 2005 ("-"). 2005 and Change views combine Telangana with Andhra Pradesh.'],
  INDH: [
    'Boundary change (Jan 2020): Dadra & Nagar Haveli and Daman & Diu merged into one UT (2005 figures are already summed here).',
    'Sharp 2024 → 2025 change (cause not given in source): rural CHCs went from 3 → 0 (2025 CHC staffing/buildings marked NAPP).',
  ],
  INMN: ['Missing 2005 PHC and CHC building ownership breakdowns.'],
  INNL: ['Missing 2005 Sub Centre building ownership breakdown. In 2025, 0 sanctioned radiographer posts (no fill rate).'],
  INHP: [
    'Missing 2005 CHC specialists figures.',
    'Sharp 2005 → 2025 change (cause not given in source): nursing staff fell from 1,259 → 214.',
  ],
  INOR: ['Missing 2005 CHC specialists in-position & vacancy counts.'],
  INMP: [
    'Missing 2005 radiographer figures.',
    'Sharp 2024 → 2025 change (cause not given in source): pharmacists fell from 2,015 → 1,193.',
  ],
  INMZ: ['Missing 2005 radiographer figures. 0 sanctioned CHC specialist posts in 2005 and 2025 (no fill rate).'],
  INML: ['Source quirk: 2025 pharmacist shortfall is printed as -24 in the report; treated here as surplus (0 gap).'],
  INWB: ['Sharp 2024 → 2025 change (cause not given in source): lab technicians fell from 1,619 → 1,139.'],
  INKL: ['Sharp 2005 → 2025 change (cause not given in source): sanctioned CHC specialist posts fell from 424 → 38.'],
  INTN: ['Sharp 2005 → 2025 change (cause not given in source): rural CHCs rose from 35 → 388.'],
  INGA: ['In 2025, 0 sanctioned CHC specialist posts (no fill rate).'],
};

const sharpChangeFlags = [
  { id: 'INUP', metric: 'doctors', period: '2024 → 2025', text: '2,827 → 1,682 PHC doctors (2024 → 2025; cause not given in source)' },
  { id: 'INUP', metric: 'specialists', period: '2024 → 2025', text: '976 → 1,519 CHC specialists (2024 → 2025; cause not given in source)' },
  { id: 'INMP', metric: 'pharmacists', period: '2024 → 2025', text: '2,015 → 1,193 pharmacists (2024 → 2025; cause not given in source)' },
  { id: 'INWB', metric: 'labTechs', period: '2024 → 2025', text: '1,619 → 1,139 lab technicians (2024 → 2025; cause not given in source)' },
  { id: 'INDH', metric: 'chc', period: '2024 → 2025', text: '3 → 0 rural CHCs (2024 → 2025; cause not given in source)' },
  { id: 'INHP', metric: 'nurses', period: '2005 → 2025', text: '1,259 → 214 nursing staff (2005 → 2025; cause not given in source)' },
  { id: 'INKL', metric: 'specialists', period: '2005 → 2025', text: '424 → 38 sanctioned specialists (2005 → 2025; cause not given in source)' },
  { id: 'INTN', metric: 'chc', period: '2005 → 2025', text: '35 → 388 rural CHCs (2005 → 2025; cause not given in source)' },
];

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'states.json'), JSON.stringify(states, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'merged_units.json'), JSON.stringify(mergedUnits, null, 2));
fs.writeFileSync(
  path.join(OUT_DIR, 'national.json'),
  JSON.stringify(
    {
      facilities: facilitiesNational,
      buildings: buildingNational,
      staff: staffNational,
      stateCaveats,
      sharpChangeFlags,
    },
    null,
    2
  )
);

console.log('Generated src/data/states.json, merged_units.json, national.json');
