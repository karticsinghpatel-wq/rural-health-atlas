import { scaleThreshold } from 'd3-scale';
import { ExplorerQuery, ResolvedMetric, cellValue, mergedUnitsData, statesData } from '../lib/metrics';
import { fmtInt } from './format';

export interface LegendItem {
  label: string;
  color: string;
  patternId?: string;
}

export interface MetricScale {
  unitLabel: string;
  getColor: (metric: ResolvedMetric) => string;
  legend: LegendItem[];
  barMaxAbs: number;
  isDiverging: boolean;
}

const PCT_COLORS = ['#D1495B', '#E58D70', '#EDA93B', '#64ACA3', '#0F766E'];
const SEQ_TEAL_COLORS = ['#DAE8E5', '#9ECDC6', '#56A99F', '#158277', '#0A524C'];
const DIV_COLORS = ['#D1495B', '#E8969F', '#E6EAE3', '#76BDB5', '#0F766E'];
const SHORTFALL_COLORS = ['#0F766E', '#F2D08B', '#EDA93B', '#E0766B', '#D1495B'];

function niceBreaksFromValues(values: number[]): number[] {
  const sorted = [...values].filter((v) => v > 0).sort((a, b) => a - b);
  if (sorted.length === 0) return [1, 2, 5, 10];
  const max = sorted[sorted.length - 1];
  const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
  const roundNice = (v: number) => {
    if (v <= 10) return Math.max(1, Math.round(v));
    const pow = Math.pow(10, Math.floor(Math.log10(v)));
    const norm = v / pow;
    const step = norm < 1.5 ? 1 : norm < 3.5 ? 2.5 : norm < 7.5 ? 5 : 10;
    return Math.round(step * pow);
  };
  const candidates = [q(0.2), q(0.4), q(0.65), q(0.85)].map(roundNice);
  // Ensure strictly increasing breaks
  const out: number[] = [];
  for (const c of candidates) {
    const prev = out[out.length - 1] ?? 0;
    const val = Math.max(c, prev + Math.max(1, Math.round(max * 0.03)));
    out.push(val);
  }
  return out;
}

export function buildMetricScale(query: ExplorerQuery, rows: ResolvedMetric[]): MetricScale {
  const effectiveYear =
    query.tab === 'staff' && query.staffMeasure === 'shortfall2025' ? '2025' : query.year;

  const patternOrFallback = (m: ResolvedMetric): string | null => {
    if (m.status === 'smallBase') return 'url(#pattern-smallbase)';
    if (m.status === 'na' || m.status === 'napp' || m.status === 'noSanctioned') {
      return 'url(#pattern-nodata)';
    }
    return null;
  };

  // 1. Shortfall 2025 (%)
  if (query.tab === 'staff' && query.staffMeasure === 'shortfall2025') {
    const breaks = [0.001, 20, 40, 60];
    const scale = scaleThreshold<number, string>().domain(breaks).range(SHORTFALL_COLORS);
    return {
      unitLabel: '% shortfall vs 2025 norm',
      isDiverging: false,
      barMaxAbs: 100,
      getColor: (m) => {
        const p = patternOrFallback(m);
        if (p) return p;
        if (m.status === 'surplus') return SHORTFALL_COLORS[0];
        return scale(m.colorValue ?? 0);
      },
      legend: [
        { label: 'Surplus / 0% gap', color: SHORTFALL_COLORS[0] },
        { label: '0.1–20%', color: SHORTFALL_COLORS[1] },
        { label: '20–40%', color: SHORTFALL_COLORS[2] },
        { label: '40–60%', color: SHORTFALL_COLORS[3] },
        { label: '60%+', color: SHORTFALL_COLORS[4] },
        { label: 'No data / NAPP', color: '#C9CED6', patternId: 'pattern-nodata' },
      ],
    };
  }

  // 2. Percentages (Buildings govt % OR Staff fill rate %)
  const isPctLevel =
    (query.tab === 'buildings' || (query.tab === 'staff' && query.staffMeasure === 'fillRate')) &&
    effectiveYear !== 'change';

  if (isPctLevel) {
    const breaks = [40, 60, 75, 90];
    const scale = scaleThreshold<number, string>().domain(breaks).range(PCT_COLORS);
    const unitLabel =
      query.tab === 'buildings'
        ? '% functioning in government buildings'
        : '% of sanctioned posts filled (capped at 100% colour)';

    return {
      unitLabel,
      isDiverging: false,
      barMaxAbs: 100,
      getColor: (m) => patternOrFallback(m) ?? scale(m.colorValue ?? 0),
      legend: [
        { label: '<40%', color: PCT_COLORS[0] },
        { label: '40–60%', color: PCT_COLORS[1] },
        { label: '60–75%', color: PCT_COLORS[2] },
        { label: '75–90%', color: PCT_COLORS[3] },
        { label: '90–100%+', color: PCT_COLORS[4] },
        { label: 'No data / NAPP / 0 san.', color: '#C9CED6', patternId: 'pattern-nodata' },
      ],
    };
  }

  // 3. Change in percentage points (Buildings or Staff fillRate)
  const isPpChange =
    effectiveYear === 'change' &&
    (query.tab === 'buildings' || (query.tab === 'staff' && query.staffMeasure === 'fillRate'));

  if (isPpChange) {
    const breaks = [-20, -5, 5, 20];
    const scale = scaleThreshold<number, string>().domain(breaks).range(DIV_COLORS);
    const maxAbs = Math.max(
      25,
      ...rows.filter((r) => r.status === 'ok').map((r) => Math.min(100, Math.abs(r.value ?? 0)))
    );
    return {
      unitLabel: 'Change in percentage points (pp), 2005 → 2025',
      isDiverging: true,
      barMaxAbs: maxAbs,
      getColor: (m) => patternOrFallback(m) ?? scale(m.colorValue ?? 0),
      legend: [
        { label: '≤ −20 pp', color: DIV_COLORS[0] },
        { label: '−20 to −5 pp', color: DIV_COLORS[1] },
        { label: '−5 to +5 pp', color: DIV_COLORS[2] },
        { label: '+5 to +20 pp', color: DIV_COLORS[3] },
        { label: '> +20 pp', color: DIV_COLORS[4] },
        { label: 'No data / NAPP / 0 san.', color: '#C9CED6', patternId: 'pattern-nodata' },
      ],
    };
  }

  // 4. Change in % (Facilities count or Staff headcount)
  if (effectiveYear === 'change') {
    const breaks = [-25, -5, 5, 25];
    const scale = scaleThreshold<number, string>().domain(breaks).range(DIV_COLORS);
    const maxAbs = Math.max(
      30,
      ...rows.filter((r) => r.status === 'ok').map((r) => Math.min(200, Math.abs(r.value ?? 0)))
    );
    return {
      unitLabel: '% change, 2005 → 2025 (2005 base <10 shown as counts)',
      isDiverging: true,
      barMaxAbs: maxAbs,
      getColor: (m) => patternOrFallback(m) ?? scale(m.colorValue ?? 0),
      legend: [
        { label: '≤ −25%', color: DIV_COLORS[0] },
        { label: '−25% to −5%', color: DIV_COLORS[1] },
        { label: '−5% to +5%', color: DIV_COLORS[2] },
        { label: '+5% to +25%', color: DIV_COLORS[3] },
        { label: '> +25%', color: DIV_COLORS[4] },
        { label: '2005 base < 10', color: '#DCE0E5', patternId: 'pattern-smallbase' },
        { label: 'No data / NAPP', color: '#C9CED6', patternId: 'pattern-nodata' },
      ],
    };
  }

  // 5. Counts in 2005 & 2025 (Facilities or Staff headcount) — SAME breaks across 2005 & 2025!
  let pooledValues: number[] = [];
  if (query.tab === 'facilities') {
    for (const u of Object.values(mergedUnitsData)) {
      const v05 = cellValue(u.facilities[query.facility].y05);
      if (v05 !== null) pooledValues.push(v05);
    }
    for (const u of Object.values(statesData)) {
      const v25 = cellValue(u.facilities[query.facility].y25);
      if (v25 !== null) pooledValues.push(v25);
    }
  } else {
    for (const u of Object.values(mergedUnitsData)) {
      const v05 = cellValue(u.staff[query.staff].y05.pos);
      if (v05 !== null) pooledValues.push(v05);
    }
    for (const u of Object.values(statesData)) {
      const v25 = cellValue(u.staff[query.staff].y25.pos);
      if (v25 !== null) pooledValues.push(v25);
    }
  }

  const breaks =
    query.tab === 'facilities'
      ? query.facility === 'sc'
        ? [500, 2500, 5000, 10000]
        : query.facility === 'phc'
          ? [100, 400, 1000, 1800]
          : [15, 75, 175, 350]
      : niceBreaksFromValues(pooledValues);

  const scale = scaleThreshold<number, string>().domain(breaks).range(SEQ_TEAL_COLORS);
  const maxVal = Math.max(1, ...pooledValues);

  return {
    unitLabel:
      query.tab === 'facilities'
        ? `Number of functioning facilities (same scale for 2005 & 2025)`
        : `Staff in position (headcount; same scale for 2005 & 2025)`,
    isDiverging: false,
    barMaxAbs: maxVal,
    getColor: (m) => patternOrFallback(m) ?? scale(m.colorValue ?? 0),
    legend: [
      { label: `< ${fmtInt(breaks[0])}`, color: SEQ_TEAL_COLORS[0] },
      { label: `${fmtInt(breaks[0])}–${fmtInt(breaks[1] - 1)}`, color: SEQ_TEAL_COLORS[1] },
      { label: `${fmtInt(breaks[1])}–${fmtInt(breaks[2] - 1)}`, color: SEQ_TEAL_COLORS[2] },
      { label: `${fmtInt(breaks[2])}–${fmtInt(breaks[3] - 1)}`, color: SEQ_TEAL_COLORS[3] },
      { label: `${fmtInt(breaks[3])}+`, color: SEQ_TEAL_COLORS[4] },
      { label: 'No data / NAPP', color: '#C9CED6', patternId: 'pattern-nodata' },
    ],
  };
}
