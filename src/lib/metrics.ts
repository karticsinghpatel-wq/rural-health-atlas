import statesRaw from '../data/states.json';
import mergedRaw from '../data/merged_units.json';
import nationalRaw from '../data/national.json';
import {
  DataCell,
  ExplorerTab,
  FacilityKey,
  NationalDataset,
  StaffKey,
  StaffMeasure,
  StateRecord,
  YearView,
} from '../types/data';
import { fmtInt, fmtPct, fmtSignedPct, fmtSignedPp } from './format';

export const statesData = statesRaw as Record<string, StateRecord>;
export const mergedUnitsData = mergedRaw as Record<string, StateRecord>;
export const nationalData = nationalRaw as NationalDataset;

export const FACILITY_LABELS: Record<FacilityKey, { label: string; short: string }> = {
  sc: { label: 'Sub Centres', short: 'Sub Centres' },
  phc: { label: 'Primary Health Centres (PHCs)', short: 'PHCs' },
  chc: { label: 'Community Health Centres (CHCs)', short: 'CHCs' },
};

export const STAFF_LABELS: Record<
  StaffKey,
  { label: string; short: string; phrase: string; location: string }
> = {
  doctors: {
    label: 'Doctors at PHCs',
    short: 'PHC Doctors',
    phrase: 'PHC doctor',
    location: 'PHCs',
  },
  specialists: {
    label: 'Specialists at CHCs',
    short: 'CHC Specialists',
    phrase: 'CHC specialist',
    location: 'CHCs',
  },
  radiographers: {
    label: 'Radiographers at CHCs',
    short: 'Radiographers',
    phrase: 'radiographer',
    location: 'CHCs',
  },
  pharmacists: {
    label: 'Pharmacists at PHCs & CHCs',
    short: 'Pharmacists',
    phrase: 'pharmacist',
    location: 'PHCs & CHCs',
  },
  labTechs: {
    label: 'Lab technicians at PHCs & CHCs',
    short: 'Lab technicians',
    phrase: 'lab technician',
    location: 'PHCs & CHCs',
  },
  nurses: {
    label: 'Nursing staff at PHCs & CHCs',
    short: 'Nursing staff',
    phrase: 'nursing staff',
    location: 'PHCs & CHCs',
  },
};

export const STAFF_KEYS: StaffKey[] = [
  'specialists',
  'doctors',
  'nurses',
  'pharmacists',
  'labTechs',
  'radiographers',
];

export const FACILITY_KEYS: FacilityKey[] = ['sc', 'phc', 'chc'];

export interface ExplorerQuery {
  tab: ExplorerTab;
  facility: FacilityKey;
  staff: StaffKey;
  staffMeasure: StaffMeasure;
  year: YearView;
}

export type ResolvedStatus =
  | 'ok'
  | 'surplus'
  | 'smallBase'
  | 'noSanctioned'
  | 'na'
  | 'napp';

export interface ResolvedMetric {
  unitId: string;
  displayName: string;
  shortName: string;
  linkedIds: string[];
  mergedNote: string | null;
  status: ResolvedStatus;
  value: number | null;
  colorValue: number | null;
  displayValue: string;
  sublabel: string;
  reason?: string;
  hasSharpFlag: boolean;
  caveatCount: number;
}

export function cellValue(cell: DataCell | null | undefined): number | null {
  return cell && cell.status === 'value' ? cell.value : null;
}

export function resolveUnitForYear(featureId: string, year: YearView): {
  unit: StateRecord;
  linkedIds: string[];
  mergedNote: string | null;
  displayName: string;
  shortName: string;
} {
  if (year === '2025') {
    const u = statesData[featureId];
    return {
      unit: u,
      linkedIds: [featureId],
      mergedNote: null,
      displayName: u.name,
      shortName: u.shortName,
    };
  }
  if (featureId === 'INAP' || featureId === 'INTG') {
    const u = mergedUnitsData.INAP;
    return {
      unit: u,
      linkedIds: ['INAP', 'INTG'],
      mergedNote: 'Undivided Andhra Pradesh (AP + Telangana combined for 2005 comparison)',
      displayName: 'Andhra Pradesh + Telangana',
      shortName: 'AP + Telangana',
    };
  }
  if (featureId === 'INJK' || featureId === 'INLA') {
    const u = mergedUnitsData.INJK;
    return {
      unit: u,
      linkedIds: ['INJK', 'INLA'],
      mergedNote: 'Undivided Jammu & Kashmir (J&K + Ladakh combined for 2005 comparison)',
      displayName: 'Jammu & Kashmir + Ladakh',
      shortName: 'J&K + Ladakh',
    };
  }
  const u = mergedUnitsData[featureId] || statesData[featureId];
  return {
    unit: u,
    linkedIds: [featureId],
    mergedNote: null,
    displayName: u.name,
    shortName: u.shortName,
  };
}

function hasFlag(ids: string[], metricKey: string): boolean {
  return nationalData.sharpChangeFlags.some(
    (f) => ids.includes(f.id) && f.metric === metricKey
  );
}

function countCaveats(ids: string[]): number {
  const seen = new Set<string>();
  for (const id of ids) {
    for (const c of nationalData.stateCaveats[id] ?? []) {
      seen.add(c);
    }
  }
  return seen.size;
}

export function resolveMetricForFeature(featureId: string, query: ExplorerQuery): ResolvedMetric {
  const effectiveYear: YearView =
    query.tab === 'staff' && query.staffMeasure === 'shortfall2025' ? '2025' : query.year;

  const { unit, linkedIds, mergedNote, displayName, shortName } = resolveUnitForYear(
    featureId,
    effectiveYear
  );

  const metricKey = query.tab === 'staff' ? query.staff : query.facility;
  const flagged = hasFlag(linkedIds, metricKey);
  const caveatCount = countCaveats(linkedIds);

  const base = {
    unitId: unit.id,
    displayName,
    shortName,
    linkedIds,
    mergedNote,
    hasSharpFlag: flagged,
    caveatCount,
  };

  if (query.tab === 'facilities') {
    const series = unit.facilities[query.facility];
    const v05 = cellValue(series.y05);
    const v25 = cellValue(series.y25);

    if (effectiveYear === '2005') {
      if (v05 === null) {
        return { ...base, status: 'na', value: null, colorValue: null, displayValue: 'NA', sublabel: 'Not available', reason: '2005 figure not available' };
      }
      return {
        ...base,
        status: 'ok',
        value: v05,
        colorValue: v05,
        displayValue: fmtInt(v05),
        sublabel: `${FACILITY_LABELS[query.facility].short} in 2005`,
      };
    }

    if (effectiveYear === '2025') {
      if (v25 === null) {
        return { ...base, status: 'na', value: null, colorValue: null, displayValue: 'NA', sublabel: 'Not available', reason: '2025 figure not available' };
      }
      return {
        ...base,
        status: 'ok',
        value: v25,
        colorValue: v25,
        displayValue: fmtInt(v25),
        sublabel: `${FACILITY_LABELS[query.facility].short} in 2025`,
      };
    }

    // Change
    if (v05 === null || v25 === null) {
      return { ...base, status: 'na', value: null, colorValue: null, displayValue: 'NA', sublabel: 'Missing year', reason: 'Data missing in 2005 or 2025' };
    }
    if (v05 < 10) {
      return {
        ...base,
        status: 'smallBase',
        value: null,
        colorValue: null,
        displayValue: `${fmtInt(v05)} → ${fmtInt(v25)}`,
        sublabel: '2005 base < 10 (counts shown)',
        reason: `2005 base is ${v05} (<10), so counts are shown instead of %`,
      };
    }
    const pct = ((v25 - v05) / v05) * 100;
    return {
      ...base,
      status: 'ok',
      value: pct,
      colorValue: pct,
      displayValue: fmtSignedPct(pct),
      sublabel: `${fmtInt(v05)} → ${fmtInt(v25)}`,
    };
  }

  if (query.tab === 'buildings') {
    const b = unit.buildings[query.facility];
    const calcYear = (y: '05' | '25') => {
      const yr = y === '05' ? b.y05 : b.y25;
      if (yr.govt.status === 'napp' || yr.total.status === 'napp' || yr.total.value === 0) {
        return { kind: 'napp' as const };
      }
      if (yr.govt.status !== 'value' || yr.total.status !== 'value' || yr.govt.value === null || yr.total.value === null) {
        return { kind: 'na' as const };
      }
      return {
        kind: 'ok' as const,
        pct: (yr.govt.value / yr.total.value) * 100,
        govt: yr.govt.value,
        total: yr.total.value,
      };
    };

    if (effectiveYear === '2005' || effectiveYear === '2025') {
      const r = calcYear(effectiveYear === '2005' ? '05' : '25');
      if (r.kind === 'napp') {
        return { ...base, status: 'napp', value: null, colorValue: null, displayValue: 'NAPP', sublabel: '0 facilities functioning', reason: `No rural ${FACILITY_LABELS[query.facility].short} in ${effectiveYear}` };
      }
      if (r.kind === 'na') {
        return { ...base, status: 'na', value: null, colorValue: null, displayValue: 'NA', sublabel: 'Not available', reason: `${effectiveYear} building ownership not available` };
      }
      return {
        ...base,
        status: 'ok',
        value: r.pct,
        colorValue: r.pct,
        displayValue: fmtPct(r.pct),
        sublabel: `${fmtInt(r.govt)} of ${fmtInt(r.total)} in govt bldgs`,
      };
    }

    const r05 = calcYear('05');
    const r25 = calcYear('25');
    if (r05.kind === 'napp' || r25.kind === 'napp') {
      return { ...base, status: 'napp', value: null, colorValue: null, displayValue: 'NAPP', sublabel: '0 facilities in one or both years', reason: 'Not applicable where 0 facilities functioned' };
    }
    if (r05.kind === 'na' || r25.kind === 'na') {
      return { ...base, status: 'na', value: null, colorValue: null, displayValue: 'NA', sublabel: 'Missing 2005 or 2025 data', reason: '2005 building ownership missing' };
    }
    const pp = r25.pct - r05.pct;
    return {
      ...base,
      status: 'ok',
      value: pp,
      colorValue: pp,
      displayValue: fmtSignedPp(pp),
      sublabel: `${fmtPct(r05.pct)} → ${fmtPct(r25.pct)}`,
    };
  }

  // Staff tab
  const st = unit.staff[query.staff];

  if (query.staffMeasure === 'shortfall2025') {
    if (query.staff === 'specialists') {
      return {
        ...base,
        status: 'napp',
        value: null,
        colorValue: null,
        displayValue: 'No norm',
        sublabel: 'Required norm not published in Table 6',
        reason: 'Appendix A Table 6 (Specialists) reports sanctioned, in-position, and vacant posts without a required norm column',
      };
    }
    const req = st.y25.req;
    const pos = st.y25.pos;
    const short = st.y25.short;

    if (!req || req.status === 'napp' || pos.status === 'napp' || req.value === 0) {
      return { ...base, status: 'napp', value: null, colorValue: null, displayValue: 'NAPP', sublabel: '0 facilities required', reason: 'Not applicable (0 rural PHCs/CHCs)' };
    }
    if (req.status !== 'value' || pos.status !== 'value' || !short || short.status === 'na' || req.value === null || pos.value === null) {
      return { ...base, status: 'na', value: null, colorValue: null, displayValue: 'NA', sublabel: 'Not available', reason: '2025 shortfall data not available' };
    }
    if (short.status === 'surplus') {
      return {
        ...base,
        status: 'surplus',
        value: 0,
        colorValue: 0,
        displayValue: 'Surplus',
        sublabel: `${fmtInt(pos.value)} in position vs ${fmtInt(req.value)} norm`,
      };
    }
    const gap = short.value ?? 0;
    const pctShort = (gap / req.value) * 100;
    return {
      ...base,
      status: 'ok',
      value: pctShort,
      colorValue: pctShort,
      displayValue: `${pctShort.toFixed(1)}% short`,
      sublabel: `${fmtInt(gap)} short of ${fmtInt(req.value)} norm`,
    };
  }

  if (query.staffMeasure === 'headcount') {
    const p05 = st.y05.pos;
    const p25 = st.y25.pos;

    if (effectiveYear === '2005') {
      if (p05.status === 'napp') return { ...base, status: 'napp', value: null, colorValue: null, displayValue: 'NAPP', sublabel: 'Not applicable', reason: '0 facilities in 2005' };
      if (p05.status !== 'value' || p05.value === null) return { ...base, status: 'na', value: null, colorValue: null, displayValue: 'NA', sublabel: 'Missing 2005 data', reason: '2005 staffing data not available' };
      return { ...base, status: 'ok', value: p05.value, colorValue: p05.value, displayValue: fmtInt(p05.value), sublabel: `${STAFF_LABELS[query.staff].short} in position (2005)` };
    }

    if (effectiveYear === '2025') {
      if (p25.status === 'napp') return { ...base, status: 'napp', value: null, colorValue: null, displayValue: 'NAPP', sublabel: '0 facilities in 2025', reason: 'Not applicable (0 rural PHCs/CHCs)' };
      if (p25.status !== 'value' || p25.value === null) return { ...base, status: 'na', value: null, colorValue: null, displayValue: 'NA', sublabel: 'Not available', reason: '2025 staffing data not available' };
      return { ...base, status: 'ok', value: p25.value, colorValue: p25.value, displayValue: fmtInt(p25.value), sublabel: `${STAFF_LABELS[query.staff].short} in position (2025)` };
    }

    if (p05.status === 'napp' || p25.status === 'napp') {
      return { ...base, status: 'napp', value: null, colorValue: null, displayValue: 'NAPP', sublabel: '0 facilities in one or both years', reason: 'Not applicable where 0 facilities functioned' };
    }
    if (p05.status !== 'value' || p25.status !== 'value' || p05.value === null || p25.value === null) {
      return { ...base, status: 'na', value: null, colorValue: null, displayValue: 'NA', sublabel: 'Missing 2005 data', reason: '2005 staffing data not available' };
    }
    if (p05.value < 10) {
      return {
        ...base,
        status: 'smallBase',
        value: null,
        colorValue: null,
        displayValue: `${fmtInt(p05.value)} → ${fmtInt(p25.value)}`,
        sublabel: '2005 base < 10 (counts shown)',
        reason: `2005 base is ${p05.value} (<10), so counts are shown instead of %`,
      };
    }
    const pct = ((p25.value - p05.value) / p05.value) * 100;
    return {
      ...base,
      status: 'ok',
      value: pct,
      colorValue: pct,
      displayValue: fmtSignedPct(pct),
      sublabel: `${fmtInt(p05.value)} → ${fmtInt(p25.value)}`,
    };
  }

  // Default: fillRate = pos / san
  const calcFill = (y: '05' | '25') => {
    const yr = y === '05' ? st.y05 : st.y25;
    if (yr.san.status === 'napp' || yr.pos.status === 'napp') {
      return { kind: 'napp' as const };
    }
    if (yr.san.status !== 'value' || yr.pos.status !== 'value' || yr.san.value === null || yr.pos.value === null) {
      return { kind: 'na' as const };
    }
    if (yr.san.value === 0) {
      return { kind: 'zeroSan' as const };
    }
    const rate = (yr.pos.value / yr.san.value) * 100;
    return {
      kind: 'ok' as const,
      rate,
      capped: Math.min(100, rate),
      pos: yr.pos.value,
      san: yr.san.value,
    };
  };

  if (effectiveYear === '2005' || effectiveYear === '2025') {
    const r = calcFill(effectiveYear === '2005' ? '05' : '25');
    if (r.kind === 'napp') {
      return { ...base, status: 'napp', value: null, colorValue: null, displayValue: 'NAPP', sublabel: '0 facilities functioning', reason: `Not applicable in ${effectiveYear}` };
    }
    if (r.kind === 'na') {
      return { ...base, status: 'na', value: null, colorValue: null, displayValue: 'NA', sublabel: 'Not available', reason: `${effectiveYear} staffing data not available` };
    }
    if (r.kind === 'zeroSan') {
      return { ...base, status: 'noSanctioned', value: null, colorValue: null, displayValue: '0 san.', sublabel: '0 sanctioned posts', reason: `0 sanctioned posts in ${effectiveYear} (fill rate not defined)` };
    }
    return {
      ...base,
      status: 'ok',
      value: r.rate,
      colorValue: r.capped,
      displayValue: fmtPct(r.rate),
      sublabel: `${fmtInt(r.pos)} / ${fmtInt(r.san)} posts${r.rate > 100 ? ' (>100%)' : ''}`,
    };
  }

  const r05 = calcFill('05');
  const r25 = calcFill('25');
  if (r05.kind === 'napp' || r25.kind === 'napp') {
    return { ...base, status: 'napp', value: null, colorValue: null, displayValue: 'NAPP', sublabel: '0 facilities in one or both years', reason: 'Not applicable where 0 facilities functioned' };
  }
  if (r05.kind === 'na' || r25.kind === 'na') {
    return { ...base, status: 'na', value: null, colorValue: null, displayValue: 'NA', sublabel: 'Missing 2005 data', reason: '2005 staffing data not available' };
  }
  if (r05.kind === 'zeroSan' || r25.kind === 'zeroSan') {
    return { ...base, status: 'noSanctioned', value: null, colorValue: null, displayValue: '0 san.', sublabel: '0 sanctioned in one or both years', reason: '0 sanctioned posts in 2005 or 2025' };
  }
  const pp = r25.rate - r05.rate;
  return {
    ...base,
    status: 'ok',
    value: pp,
    colorValue: pp,
    displayValue: fmtSignedPp(pp),
    sublabel: `${fmtPct(r05.rate)} → ${fmtPct(r25.rate)}`,
  };
}

/**
 * Returns one row per comparable unit for the Ranked Bars:
 * 34 units for 2005 / Change (AP+TG and JK+LA combined)
 * 36 units for 2025
 */
export function getRankedRows(query: ExplorerQuery): ResolvedMetric[] {
  const effectiveYear: YearView =
    query.tab === 'staff' && query.staffMeasure === 'shortfall2025' ? '2025' : query.year;

  const ids =
    effectiveYear === '2025'
      ? Object.keys(statesData)
      : Object.keys(mergedUnitsData);

  const rows = ids.map((id) => resolveMetricForFeature(id, query));

  // Sort: valid values (plus surplus=0 for shortfall) first descending, then smallBase, then missing/napp/zeroSan
  const rankBucket = (r: ResolvedMetric) => {
    if (r.status === 'ok' || r.status === 'surplus') return 0;
    if (r.status === 'smallBase') return 1;
    if (r.status === 'noSanctioned') return 2;
    if (r.status === 'na') return 3;
    return 4;
  };

  rows.sort((a, b) => {
    const ba = rankBucket(a);
    const bb = rankBucket(b);
    if (ba !== bb) return ba - bb;
    if (ba === 0) {
      const va = a.value ?? 0;
      const vb = b.value ?? 0;
      if (vb !== va) return vb - va;
    }
    return a.displayName.localeCompare(b.displayName);
  });

  return rows;
}
