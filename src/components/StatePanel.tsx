import React, { useMemo, useState } from 'react';
import { ChairGrid } from './ChairGrid';
import {
  FACILITY_KEYS,
  FACILITY_LABELS,
  STAFF_KEYS,
  STAFF_LABELS,
  cellValue,
  nationalData,
  statesData,
} from '../lib/metrics';
import { fmtInt, fmtPct, fmtSignedPct, fmtSignedPp } from '../lib/format';
import { generateStateCardBlob } from '../lib/exportCard';
import { DataCell, StaffKey } from '../types/data';

interface StatePanelProps {
  selectedStateId: string;
  onSelectState: (id: string) => void;
  activeStaffHint?: StaffKey;
}

function fmtCell(cell: DataCell | null | undefined, isShortfall = false): string {
  if (!cell) return '—';
  if (cell.status === 'na') return 'NA';
  if (cell.status === 'napp') return 'NAPP';
  if (cell.status === 'absent') return '—';
  if (cell.status === 'surplus') {
    if (isShortfall && cell.raw && cell.raw !== '*') {
      return `Surplus (${cell.raw})`;
    }
    return 'Surplus';
  }
  return cell.value !== null ? fmtInt(cell.value) : '—';
}

export const StatePanel: React.FC<StatePanelProps> = ({
  selectedStateId,
  onSelectState,
  activeStaffHint = 'specialists',
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [chairStaff, setChairStaff] = useState<StaffKey>(activeStaffHint);
  const [chairYear, setChairYear] = useState<'2005' | '2025'>('2025');
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const state = statesData[selectedStateId] || statesData.INMH;

  const sortedStates = useMemo(
    () => Object.values(statesData).sort((a, b) => a.name.localeCompare(b.name)),
    []
  );

  const filteredStates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedStates;
    return sortedStates.filter(
      (s) => s.name.toLowerCase().includes(q) || s.shortName.toLowerCase().includes(q)
    );
  }, [searchQuery, sortedStates]);

  const caveats = nationalData.stateCaveats[state.id] ?? [];
  const sharpFlags = nationalData.sharpChangeFlags.filter((f) => f.id === state.id);

  const stChair = state.staff[chairStaff];
  const chairYrStats = chairYear === '2005' ? stChair.y05 : stChair.y25;
  const chairSan = cellValue(chairYrStats.san);
  const chairPos = cellValue(chairYrStats.pos);
  const chairRate = chairSan && chairSan > 0 && chairPos !== null ? (chairPos / chairSan) * 100 : null;

  const handleCopyShareLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#state=${state.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      window.location.hash = `state=${state.id}`;
    }
  };

  const handleDownloadCard = async () => {
    setDownloading(true);
    try {
      const blob = await generateStateCardBlob(state, chairStaff);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rural-health-${state.id.toLowerCase()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="state-panel" id="state-detail" aria-labelledby="state-panel-heading">
      {/* Searchable state/UT selector */}
      <div className="state-picker-bar">
        <div className="state-search-group">
          <label htmlFor="state-search-input" className="picker-label">
            Find your state or UT
          </label>
          <div className="picker-controls">
            <input
              id="state-search-input"
              type="search"
              className="state-search-input"
              placeholder="Search (e.g. Odisha, Bihar, Kerala)…"
              value={searchQuery}
              onChange={(e) => {
                const v = e.target.value;
                setSearchQuery(v);
                const exact = sortedStates.find(
                  (s) => s.name.toLowerCase() === v.trim().toLowerCase()
                );
                if (exact) onSelectState(exact.id);
              }}
              aria-label="Filter states and union territories by name"
            />
            <select
              aria-label="Select state or union territory"
              className="state-select"
              value={state.id}
              onChange={(e) => onSelectState(e.target.value)}
            >
              {filteredStates.length > 0 ? (
                filteredStates.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.unitType})
                  </option>
                ))
              ) : (
                <option value={state.id}>No matching state</option>
              )}
            </select>
          </div>
          {searchQuery.trim() && filteredStates.length > 0 && filteredStates.length <= 8 && (
            <div className="search-quick-chips">
              {filteredStates.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`chip-btn ${s.id === state.id ? 'is-active' : ''}`}
                  onClick={() => {
                    onSelectState(s.id);
                    setSearchQuery('');
                  }}
                >
                  {s.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="state-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleCopyShareLink}
          >
            {copiedLink ? 'Link copied ✓' : 'Copy state link'}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={handleDownloadCard}
            disabled={downloading}
          >
            {downloading ? 'Generating PNG…' : "Download my state's card"}
          </button>
        </div>
      </div>

      {/* Selected State Header */}
      <div className="state-header">
        <div>
          <span className="kicker">
            {state.unitType === 'UT' ? 'UNION TERRITORY PROFILE' : 'STATE PROFILE'} · {state.id}
          </span>
          <h3 id="state-panel-heading" className="state-name-heading">
            {state.name}
          </h3>
        </div>
        {state.parent2005 && (
          <div className="boundary-callout">
            Formed after 2005 — see{' '}
            <button
              type="button"
              className="link-btn"
              onClick={() => onSelectState(state.parent2005!)}
            >
              {statesData[state.parent2005].name}
            </button>{' '}
            for the undivided 2005 baseline.
          </div>
        )}
        {state.child2025 && (
          <div className="boundary-callout">
            2025 figures below are for {state.name} only. Compare 2025{' '}
            <button
              type="button"
              className="link-btn"
              onClick={() => onSelectState(state.child2025!)}
            >
              {statesData[state.child2025].name}
            </button>{' '}
            separately (map 2005/Change views combine both).
          </div>
        )}
      </div>

      {/* State Caveats Banner (if any) */}
      {(caveats.length > 0 || sharpFlags.length > 0) && (
        <div className="state-caveats-box" role="note" aria-label="State data caveats">
          <strong>Data notes for {state.name}:</strong>
          <ul>
            {caveats.map((c, idx) => (
              <li key={idx}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      {/* State Chairs Interactive Block */}
      <div className="state-chairs-block">
        <div className="state-chairs-controls">
          <div className="cadre-pills" role="tablist" aria-label={`Staff chairs for ${state.name}`}>
            {STAFF_KEYS.map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={chairStaff === k}
                className={`pill-btn ${chairStaff === k ? 'is-active' : ''}`}
                onClick={() => setChairStaff(k)}
              >
                {STAFF_LABELS[k].short}
              </button>
            ))}
          </div>
          <div className="year-toggle" role="group" aria-label="Select year for state chairs">
            <button
              type="button"
              aria-pressed={chairYear === '2005'}
              className={`seg-btn ${chairYear === '2005' ? 'is-active' : ''}`}
              onClick={() => setChairYear('2005')}
            >
              2005
            </button>
            <button
              type="button"
              aria-pressed={chairYear === '2025'}
              className={`seg-btn ${chairYear === '2025' ? 'is-active' : ''}`}
              onClick={() => setChairYear('2025')}
            >
              2025
            </button>
          </div>
        </div>

        <div className="state-chairs-body">
          {chairRate !== null ? (
            <>
              <ChairGrid
                rate={chairRate}
                label={`${state.name} ${STAFF_LABELS[chairStaff].label} in ${chairYear}`}
                yearTag={chairYear}
                size="sm"
              />
              <div className="state-chairs-summary">
                <p className="strip-headline">
                  Of every 100 sanctioned {STAFF_LABELS[chairStaff].phrase} posts in{' '}
                  {chairYear},{' '}
                  <strong>{Math.min(100, Math.round(chairRate))}</strong> are filled
                  {chairRate > 100 ? ` (actual: ${chairRate.toFixed(1)}%, surplus)` : ''}.
                </p>
                <p className="strip-sub tabular">
                  In position: <strong>{fmtInt(chairPos!)}</strong> · Sanctioned:{' '}
                  <strong>{fmtInt(chairSan!)}</strong> · Vacant:{' '}
                  <strong>{fmtCell(chairYrStats.vac)}</strong>
                  {chairYear === '2025' && chairYrStats.req && (
                    <>
                      {' '}
                      · Required (2025 norm): <strong>{fmtCell(chairYrStats.req)}</strong> ·
                      Shortfall: <strong>{fmtCell(chairYrStats.short, true)}</strong>
                    </>
                  )}
                </p>
                {chairRate > 100 && (
                  <p className="surplus-note">
                    Fill rate exceeds 100% ({chairRate.toFixed(1)}%); chairs and map colour cap at
                    100 while displaying the true rate.
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="chairs-unavailable">
              <strong>
                {chairYrStats.san.status === 'absent'
                  ? `${state.name} did not exist separately in 2005 (-)`
                  : chairYrStats.san.status === 'napp'
                    ? `Not applicable (NAPP) — 0 rural facilities in ${chairYear}`
                    : chairSan === 0
                      ? `0 sanctioned ${STAFF_LABELS[chairStaff].phrase} posts in ${chairYear} (fill rate not defined)`
                      : `Data not available (NA) for ${STAFF_LABELS[chairStaff].phrase} posts in ${chairYear}`}
              </strong>
              <p>Switch to 2025 or choose another staff category to view available chairs.</p>
            </div>
          )}
        </div>
      </div>

      {/* Tables: Facilities, Buildings (with Rented & Rent-free), and Staff */}
      <div className="state-tables-grid">
        {/* 1. Facilities */}
        <div className="state-table-section">
          <h4 className="table-heading">Rural health facilities (2005, 2024, 2025)</h4>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Facility type</th>
                  <th className="num">2005</th>
                  <th className="num">2024</th>
                  <th className="num">2025</th>
                  <th className="num">Change (05→25)</th>
                </tr>
              </thead>
              <tbody className="tabular">
                {FACILITY_KEYS.map((fk) => {
                  const s = state.facilities[fk];
                  const v05 = cellValue(s.y05);
                  const v25 = cellValue(s.y25);
                  const isFlagged = sharpFlags.some((fl) => fl.metric === fk);
                  let chg = '—';
                  if (v05 !== null && v25 !== null) {
                    chg =
                      v05 < 10
                        ? `${fmtInt(v05)} → ${fmtInt(v25)}`
                        : fmtSignedPct(((v25 - v05) / v05) * 100);
                  }
                  return (
                    <tr key={fk}>
                      <td>
                        {FACILITY_LABELS[fk].short}
                        {isFlagged && (
                          <span className="flag-badge" title="Sharp change flagged in Caveat 6">
                            !
                          </span>
                        )}
                      </td>
                      <td className="num">{fmtCell(s.y05)}</td>
                      <td className="num">{fmtCell(s.y24)}</td>
                      <td className="num">
                        <strong>{fmtCell(s.y25)}</strong>
                      </td>
                      <td className="num">{chg}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* 2. Buildings (Govt, Rented, Rent-free) */}
        <div className="state-table-section">
          <h4 className="table-heading">
            Building ownership: Government, rented &amp; rent-free
          </h4>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Facility</th>
                  <th className="num">2005 Govt</th>
                  <th className="num">2005 Rented / Free</th>
                  <th className="num">2024 Govt</th>
                  <th className="num">2025 Govt</th>
                  <th className="num">2025 Rented / Free</th>
                  <th className="num">Govt Δ</th>
                </tr>
              </thead>
              <tbody className="tabular">
                {FACILITY_KEYS.map((fk) => {
                  const b = state.buildings[fk];
                  const t05 = cellValue(b.y05.total);
                  const g05 = cellValue(b.y05.govt);
                  const t24 = cellValue(b.y24.total);
                  const g24 = cellValue(b.y24.govt);
                  const t25 = cellValue(b.y25.total);
                  const g25 = cellValue(b.y25.govt);

                  const p05 = t05 && g05 !== null ? (g05 / t05) * 100 : null;
                  const p24 = t24 && g24 !== null ? (g24 / t24) * 100 : null;
                  const p25 = t25 && g25 !== null ? (g25 / t25) * 100 : null;
                  const pp = p05 !== null && p25 !== null ? fmtSignedPp(p25 - p05) : '—';

                  const formatSplit = (rent: DataCell, free: DataCell, tot: number | null) => {
                    if (rent.status === 'napp') return 'NAPP';
                    if (rent.status === 'na' || free.status === 'na') return 'NA';
                    if (rent.status === 'absent') return '—';
                    const r = rent.value ?? 0;
                    const f = free.value ?? 0;
                    if (!tot) return `${fmtInt(r)} / ${fmtInt(f)}`;
                    const rp = ((r / tot) * 100).toFixed(0);
                    const fp = ((f / tot) * 100).toFixed(0);
                    return `${fmtInt(r)} (${rp}%) / ${fmtInt(f)} (${fp}%)`;
                  };

                  return (
                    <tr key={fk}>
                      <td>{FACILITY_LABELS[fk].short}</td>
                      <td className="num">
                        {p05 !== null ? `${fmtPct(p05)} (${fmtInt(g05!)})` : fmtCell(b.y05.govt)}
                      </td>
                      <td className="num">{formatSplit(b.y05.rented, b.y05.free, t05)}</td>
                      <td className="num">
                        {p24 !== null ? `${fmtPct(p24)} (${fmtInt(g24!)})` : fmtCell(b.y24.govt)}
                      </td>
                      <td className="num">
                        <strong>
                          {p25 !== null ? `${fmtPct(p25)} (${fmtInt(g25!)})` : fmtCell(b.y25.govt)}
                        </strong>
                      </td>
                      <td className="num">{formatSplit(b.y25.rented, b.y25.free, t25)}</td>
                      <td className="num">{pp}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* 3. Staffing (all 6 cadres, 2005 vs 2024 vs 2025 + 2025 shortfall) */}
        <div className="state-table-section">
          <h4 className="table-heading">
            Rural health staff: 2005 vs 2024 vs 2025 (2025 required norm &amp; shortfall)
          </h4>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Staff category</th>
                  <th className="num">2005 Pos / San</th>
                  <th className="num">2005 Filled</th>
                  <th className="num">2024 Pos</th>
                  <th className="num">2025 Pos / San</th>
                  <th className="num">2025 Filled</th>
                  <th className="num">2025 Req / Shortfall</th>
                  <th className="num">Fill Δ</th>
                </tr>
              </thead>
              <tbody className="tabular">
                {STAFF_KEYS.map((sk) => {
                  const s = state.staff[sk];
                  const san05 = cellValue(s.y05.san);
                  const pos05 = cellValue(s.y05.pos);
                  const san25 = cellValue(s.y25.san);
                  const pos25 = cellValue(s.y25.pos);
                  const f05 = san05 && san05 > 0 && pos05 !== null ? (pos05 / san05) * 100 : null;
                  const f25 = san25 && san25 > 0 && pos25 !== null ? (pos25 / san25) * 100 : null;
                  const pp = f05 !== null && f25 !== null ? fmtSignedPp(f25 - f05) : '—';
                  const isFlagged = sharpFlags.some((fl) => fl.metric === sk);

                  return (
                    <tr key={sk}>
                      <td>
                        {STAFF_LABELS[sk].short}
                        {isFlagged && (
                          <span className="flag-badge" title="Sharp change flagged in Caveat 6">
                            !
                          </span>
                        )}
                      </td>
                      <td className="num">
                        {pos05 !== null && san05 !== null
                          ? `${fmtInt(pos05)} / ${fmtInt(san05)}`
                          : fmtCell(s.y05.pos)}
                      </td>
                      <td className="num">
                        {f05 !== null ? fmtPct(f05) : san05 === 0 ? '0 san.' : fmtCell(s.y05.san)}
                      </td>
                      <td className="num">{s.pos24 ? fmtCell(s.pos24) : 'Not in App. A'}</td>
                      <td className="num">
                        <strong>
                          {pos25 !== null && san25 !== null
                            ? `${fmtInt(pos25)} / ${fmtInt(san25)}`
                            : fmtCell(s.y25.pos)}
                        </strong>
                      </td>
                      <td className="num">
                        <strong>
                          {f25 !== null ? fmtPct(f25) : san25 === 0 ? '0 san.' : fmtCell(s.y25.san)}
                        </strong>
                      </td>
                      <td className="num">
                        {s.y25.req
                          ? `${fmtCell(s.y25.req)} / ${fmtCell(s.y25.short, true)}`
                          : 'No norm'}
                      </td>
                      <td className="num">{pp}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="table-note">
            Note: 2005 required norms &amp; shortfalls are omitted because nurse and lab-technician
            norms increased between 2005 and 2025 (Caveat 2). Nursing staff has no 2024 row in
            Appendix A.
          </p>
        </div>
      </div>
    </section>
  );
};
