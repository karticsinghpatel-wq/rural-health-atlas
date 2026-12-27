export type CellStatus = 'value' | 'na' | 'napp' | 'surplus' | 'absent';

export interface DataCell {
  status: CellStatus;
  value: number | null;
  raw: string;
}

export type FacilityKey = 'sc' | 'phc' | 'chc';
export type StaffKey =
  | 'doctors'
  | 'specialists'
  | 'radiographers'
  | 'pharmacists'
  | 'labTechs'
  | 'nurses';

export type ExplorerTab = 'facilities' | 'buildings' | 'staff';
export type YearView = '2005' | '2025' | 'change';
export type StaffMeasure = 'fillRate' | 'headcount' | 'shortfall2025';

export interface FacilitySeries {
  y05: DataCell;
  y24: DataCell;
  y25: DataCell;
}

export interface BuildingSeries {
  y05: {
    total: DataCell;
    govt: DataCell;
    rented: DataCell;
    free: DataCell;
  };
  y24: {
    total: DataCell;
    govt: DataCell;
  };
  y25: {
    total: DataCell;
    govt: DataCell;
    rented: DataCell;
    free: DataCell;
  };
}

export interface StaffYearStats {
  req: DataCell | null;
  san: DataCell;
  pos: DataCell;
  vac: DataCell;
  short: DataCell | null;
}

export interface StaffSeries {
  y05: StaffYearStats;
  y25: StaffYearStats;
  pos24: DataCell | null;
}

export interface StateRecord {
  id: string;
  name: string;
  shortName: string;
  unitType: 'State' | 'UT';
  parent2005: string | null;
  child2025: string | null;
  mergedLabel?: string;
  facilities: Record<FacilityKey, FacilitySeries>;
  buildings: Record<FacilityKey, BuildingSeries>;
  staff: Record<StaffKey, StaffSeries>;
}

export interface StaffNationalSummary {
  key: StaffKey;
  label: string;
  shortLabel: string;
  hasReq: boolean;
  likeForLike: {
    unitCount: number;
    excludedIds: string[];
    san05: number;
    pos05: number;
    san25: number;
    pos25: number;
    fill05: number;
    fill25: number;
    fillChangePp: number;
    posChangePct: number;
  };
  allIndia2005: {
    req: number | null;
    san: number;
    pos: number;
    vacIgnoringSurplus: number;
    shortIgnoringSurplus: number | null;
  };
  allIndia2025: {
    req: number | null;
    san: number;
    pos: number;
    vacIgnoringSurplus: number;
    vacNet: number;
    shortIgnoringSurplus: number | null;
    fillRate: number;
  };
}

export interface BuildingNationalSummary {
  key: FacilityKey;
  label: string;
  likeForLike: {
    unitCount: number;
    excludedIds: string[];
    total05: number;
    govt05: number;
    total25: number;
    govt25: number;
    pct05: number;
    pct25: number;
    changePp: number;
  };
  allIndia2005: { total: number; govt: number; rented: number; free: number };
  allIndia2025: { total: number; govt: number; rented: number; free: number; govtPct: number };
}

export interface FacilityNationalSummary {
  key: FacilityKey;
  label: string;
  unitCount: number;
  total05: number;
  total24: number;
  total25: number;
  changePct: number;
}

export interface SharpChangeFlag {
  id: string;
  metric: string;
  period: string;
  text: string;
}

export interface NationalDataset {
  facilities: Record<FacilityKey, FacilityNationalSummary>;
  buildings: Record<FacilityKey, BuildingNationalSummary>;
  staff: Record<StaffKey, StaffNationalSummary>;
  stateCaveats: Record<string, string[]>;
  sharpChangeFlags: SharpChangeFlag[];
}
