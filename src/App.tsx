import React, { useEffect, useMemo, useRef, useState } from 'react';
import { HeroSection } from './components/HeroSection';
import { FindingsSection } from './components/FindingsSection';
import { IndiaMap } from './components/IndiaMap';
import { RankedBars } from './components/RankedBars';
import { StatePanel } from './components/StatePanel';
import { AboutDataSection } from './components/AboutDataSection';
import {
  FACILITY_KEYS,
  FACILITY_LABELS,
  STAFF_KEYS,
  STAFF_LABELS,
  ExplorerQuery,
  getRankedRows,
  resolveMetricForFeature,
  statesData,
} from './lib/metrics';
import { buildMetricScale } from './lib/scales';
import { ExplorerTab, StaffMeasure, YearView } from './types/data';
import indiaStatesRaw from './data/india-states.json';
import type { FeatureCollection, Geometry } from 'geojson';

const indiaGeo = indiaStatesRaw as unknown as FeatureCollection<Geometry, { id: string }>;

function readStateFromHash(): string {
  const raw = window.location.hash.replace(/^#/, '');
  const match = raw.match(/(?:^|&)state=([A-Z]{4})(?:&|$)/i);
  const id = match ? match[1].toUpperCase() : raw.toUpperCase();
  return statesData[id] ? id : 'INMH';
}

export const App: React.FC = () => {
  const [query, setQuery] = useState<ExplorerQuery>({
    tab: 'staff',
    facility: 'sc',
    staff: 'specialists',
    staffMeasure: 'fillRate',
    year: '2025',
  });

  const [selectedStateId, setSelectedStateId] = useState<string>(() => readStateFromHash());
  const [hoveredUnitId, setHoveredUnitId] = useState<string | null>(null);
  const explorerRef = useRef<HTMLElement | null>(null);
  const statePanelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      const id = readStateFromHash();
      setSelectedStateId(id);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleSelectState = (id: string, scrollToDetail = false) => {
    if (!statesData[id]) return;
    setSelectedStateId(id);
    const nextHash = `#state=${id}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
    if (scrollToDetail && statePanelRef.current) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      statePanelRef.current.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const handleTabChange = (tab: ExplorerTab) => {
    setQuery((prev) => ({
      ...prev,
      tab,
      // Reset shortfall2025 if leaving staff
      staffMeasure: tab !== 'staff' && prev.staffMeasure === 'shortfall2025' ? 'fillRate' : prev.staffMeasure,
    }));
  };

  const handleStaffMeasureChange = (measure: StaffMeasure) => {
    setQuery((prev) => ({
      ...prev,
      staffMeasure: measure,
      year: measure === 'shortfall2025' ? '2025' : prev.year,
    }));
  };

  const handleYearChange = (year: YearView) => {
    if (query.tab === 'staff' && query.staffMeasure === 'shortfall2025') return;
    setQuery((prev) => ({ ...prev, year }));
  };

  const metricByFeature = useMemo(() => {
    const map: Record<string, ReturnType<typeof resolveMetricForFeature>> = {};
    for (const feat of indiaGeo.features) {
      const id = feat.properties.id;
      map[id] = resolveMetricForFeature(id, query);
    }
    return map;
  }, [query]);

  const rankedRows = useMemo(() => getRankedRows(query), [query]);
  const scale = useMemo(() => buildMetricScale(query, rankedRows), [query, rankedRows]);

  const selectedUnitId = metricByFeature[selectedStateId]?.unitId ?? selectedStateId;
  const isShortfallLocked = query.tab === 'staff' && query.staffMeasure === 'shortfall2025';

  const activeMetricSummary = useMemo(() => {
    const yr = isShortfallLocked ? '2025' : query.year === 'change' ? '2005 → 2025 change' : query.year;
    if (query.tab === 'facilities') {
      return `${FACILITY_LABELS[query.facility].label} · ${yr}`;
    }
    if (query.tab === 'buildings') {
      return `${FACILITY_LABELS[query.facility].short} in government buildings (%) · ${yr}`;
    }
    const measureLabel =
      query.staffMeasure === 'fillRate'
        ? '% sanctioned posts filled'
        : query.staffMeasure === 'headcount'
          ? 'In position (headcount)'
          : '2025 shortfall vs required norm';
    return `${STAFF_LABELS[query.staff].label} · ${measureLabel} · ${yr}`;
  }, [query, isShortfallLocked]);

  return (
    <div className="page-shell">
      <a href="#explorer" className="skip-link">
        Skip to interactive map explorer
      </a>

      <main className="main-container">
        <HeroSection
          onJumpToExplorer={() => {
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            explorerRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
          }}
        />

        <FindingsSection />

        {/* Section 3 & 4 & 5: Map Explorer + Ranked Bars + State Panel */}
        <section
          id="explorer"
          ref={explorerRef}
          className="explorer-section"
          aria-labelledby="explorer-heading"
        >
          <div className="section-intro">
            <span className="section-number">02</span>
            <div>
              <h2 id="explorer-heading" className="section-heading">
                Explore by state &amp; union territory
              </h2>
              <p className="section-lead">
                Select a category, metric and year below. Tap any state, UT callout, or bar to
                inspect its full 2005 vs 2025 record and download a state summary card.
              </p>
            </div>
          </div>

          {/* Explorer Controls */}
          <div className="explorer-controls" role="region" aria-label="Map and chart controls">
            <div className="control-row-top">
              <div className="tab-group" role="tablist" aria-label="Metric category">
                {(['facilities', 'buildings', 'staff'] as ExplorerTab[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={query.tab === t}
                    className={`tab-btn ${query.tab === t ? 'is-active' : ''}`}
                    onClick={() => handleTabChange(t)}
                  >
                    {t === 'facilities' ? 'Facilities' : t === 'buildings' ? 'Buildings' : 'Staff'}
                  </button>
                ))}
              </div>

              <div className="year-group">
                <div className="year-toggle" role="group" aria-label="Year view">
                  {(['2005', '2025', 'change'] as YearView[]).map((y) => {
                    const active = (isShortfallLocked ? '2025' : query.year) === y;
                    const disabled = isShortfallLocked && y !== '2025';
                    return (
                      <button
                        key={y}
                        type="button"
                        aria-pressed={active}
                        disabled={disabled}
                        className={`seg-btn ${active ? 'is-active' : ''}`}
                        onClick={() => handleYearChange(y)}
                      >
                        {y === 'change' ? 'Change' : y}
                      </button>
                    );
                  })}
                </div>
                {isShortfallLocked && (
                  <span className="year-lock-note">
                    2025 only: required norms changed since 2005 (Caveat 2)
                  </span>
                )}
              </div>
            </div>

            <div className="control-row-metrics">
              {query.tab !== 'staff' ? (
                <div className="metric-pills" role="group" aria-label="Facility type">
                  {FACILITY_KEYS.map((fk) => (
                    <button
                      key={fk}
                      type="button"
                      aria-pressed={query.facility === fk}
                      className={`pill-btn ${query.facility === fk ? 'is-active' : ''}`}
                      onClick={() => setQuery((p) => ({ ...p, facility: fk }))}
                    >
                      {FACILITY_LABELS[fk].label}
                      {query.tab === 'buildings' ? ' (% govt)' : ''}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="staff-controls-stack">
                  <div className="metric-pills" role="group" aria-label="Staff category">
                    {STAFF_KEYS.map((sk) => (
                      <button
                        key={sk}
                        type="button"
                        aria-pressed={query.staff === sk}
                        className={`pill-btn ${query.staff === sk ? 'is-active' : ''}`}
                        onClick={() => setQuery((p) => ({ ...p, staff: sk }))}
                      >
                        {STAFF_LABELS[sk].short}
                      </button>
                    ))}
                  </div>
                  <div className="measure-pills" role="group" aria-label="Staff measure">
                    <button
                      type="button"
                      aria-pressed={query.staffMeasure === 'fillRate'}
                      className={`measure-btn ${query.staffMeasure === 'fillRate' ? 'is-active' : ''}`}
                      onClick={() => handleStaffMeasureChange('fillRate')}
                    >
                      % Sanctioned filled
                    </button>
                    <button
                      type="button"
                      aria-pressed={query.staffMeasure === 'headcount'}
                      className={`measure-btn ${query.staffMeasure === 'headcount' ? 'is-active' : ''}`}
                      onClick={() => handleStaffMeasureChange('headcount')}
                    >
                      Headcount (in position)
                    </button>
                    <button
                      type="button"
                      aria-pressed={query.staffMeasure === 'shortfall2025'}
                      className={`measure-btn ${query.staffMeasure === 'shortfall2025' ? 'is-active' : ''}`}
                      onClick={() => handleStaffMeasureChange('shortfall2025')}
                    >
                      2025 Shortfall vs norm
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="active-metric-banner">
              <strong>Showing:</strong> {activeMetricSummary}
              {((!isShortfallLocked && query.year !== '2025') || query.year === 'change') && (
                <span className="merge-banner-note">
                  {' '}
                  · 2005 &amp; Change views combine Telangana into Andhra Pradesh and Ladakh into
                  Jammu &amp; Kashmir.
                </span>
              )}
            </div>
          </div>

          {/* Map + Linked Ranked Bars */}
          <div className="explorer-grid">
            <IndiaMap
              query={query}
              metricByFeature={metricByFeature}
              scale={scale}
              selectedStateId={selectedStateId}
              hoveredUnitId={hoveredUnitId}
              onHoverUnit={setHoveredUnitId}
              onSelectFeature={(id) => handleSelectState(id)}
            />
            <RankedBars
              rows={rankedRows}
              scale={scale}
              selectedUnitId={selectedUnitId}
              hoveredUnitId={hoveredUnitId}
              onHoverUnit={setHoveredUnitId}
              onSelectUnit={(id) => handleSelectState(id)}
            />
          </div>

          {/* State Detail Panel */}
          <div ref={statePanelRef}>
            <StatePanel
              selectedStateId={selectedStateId}
              onSelectState={(id) => handleSelectState(id)}
              activeStaffHint={query.staff}
            />
          </div>
        </section>

        <AboutDataSection />
      </main>

      <footer className="site-footer">
        <p>
          Rural Health Atlas · Source: Health Dynamics of India (Infrastructure and Human
          Resources) 2024–25, Ministry of Health &amp; Family Welfare · Map boundaries:{' '}
          <a href="https://simplemaps.com" target="_blank" rel="noreferrer">
            simplemaps.com
          </a>
        </p>
      </footer>
    </div>
  );
};

export default App;
