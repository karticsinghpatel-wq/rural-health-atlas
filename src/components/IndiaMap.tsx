import React, { useMemo } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import type { FeatureCollection, Geometry } from 'geojson';
import indiaStatesRaw from '../data/india-states.json';
import { ExplorerQuery, ResolvedMetric, resolveMetricForFeature } from '../lib/metrics';
import { MetricScale } from '../lib/scales';

const indiaGeo = indiaStatesRaw as unknown as FeatureCollection<
  Geometry,
  { id: string; name: string; source?: string }
>;

const CALLOUT_IDS = [
  'INJK', // keep only small UTs + Goa + Sikkim in callouts!
];
void CALLOUT_IDS;

const SMALL_CALLOUTS: Array<{ id: string; label: string }> = [
  { id: 'INCH', label: 'Chandigarh' },
  { id: 'INDL', label: 'Delhi' },
  { id: 'INDH', label: 'DNH & DD' },
  { id: 'INGA', label: 'Goa' },
  { id: 'INPY', label: 'Puducherry' },
  { id: 'INLD', label: 'Lakshadweep' },
  { id: 'INAN', label: 'A&N Islands' },
  { id: 'INSK', label: 'Sikkim' },
];

interface IndiaMapProps {
  query: ExplorerQuery;
  metricByFeature: Record<string, ResolvedMetric>;
  scale: MetricScale;
  selectedStateId: string;
  hoveredUnitId: string | null;
  onHoverUnit: (unitId: string | null) => void;
  onSelectFeature: (featureId: string) => void;
}

export const IndiaMap: React.FC<IndiaMapProps> = ({
  query,
  metricByFeature,
  scale,
  selectedStateId,
  hoveredUnitId,
  onHoverUnit,
  onSelectFeature,
}) => {
  const effectiveYear =
    query.tab === 'staff' && query.staffMeasure === 'shortfall2025' ? '2025' : query.year;

  const { paths, centroids } = useMemo(() => {
    const width = 560;
    const height = 620;
    const projection = geoMercator().fitExtent(
      [
        [16, 14],
        [width - 16, height - 14],
      ],
      indiaGeo
    );
    const pathGen = geoPath(projection);
    const pList = indiaGeo.features.map((feature) => ({
      id: feature.properties.id,
      d: pathGen(feature) || '',
      centroid: pathGen.centroid(feature),
    }));
    const cMap: Record<string, [number, number]> = {};
    for (const item of pList) {
      cMap[item.id] = item.centroid;
    }
    return { paths: pList, centroids: cMap };
  }, []);

  const activeFeatureMetric = useMemo(() => {
    if (hoveredUnitId) {
      const match = Object.values(metricByFeature).find((m) => m.unitId === hoveredUnitId);
      if (match) return match;
    }
    return metricByFeature[selectedStateId] || Object.values(metricByFeature)[0];
  }, [hoveredUnitId, metricByFeature, selectedStateId]);

  const activeLinkedIds = useMemo(() => {
    if (hoveredUnitId) {
      const match = Object.values(metricByFeature).find((m) => m.unitId === hoveredUnitId);
      return new Set(match?.linkedIds ?? []);
    }
    return new Set<string>();
  }, [hoveredUnitId, metricByFeature]);

  const selectedLinkedIds = useMemo(() => {
    const sel = metricByFeature[selectedStateId];
    return new Set(sel?.linkedIds ?? [selectedStateId]);
  }, [metricByFeature, selectedStateId]);

  return (
    <div className="map-card">
      {/* Anchored readout strip (never clips on mobile!) */}
      <div className="map-readout" aria-live="polite">
        <div className="map-readout-left">
          <span className="map-readout-eyebrow">
            {hoveredUnitId ? 'Previewing' : 'Selected'} ·{' '}
            {effectiveYear === 'change' ? '2005 → 2025' : effectiveYear}
          </span>
          <strong className="map-readout-name">
            {activeFeatureMetric.displayName}
            {activeFeatureMetric.hasSharpFlag && (
              <span className="flag-badge" title="Sharp change flagged in Caveat 6">
                !
              </span>
            )}
          </strong>
          {activeFeatureMetric.mergedNote && (
            <span className="map-readout-merged">{activeFeatureMetric.mergedNote}</span>
          )}
        </div>
        <div className="map-readout-right tabular">
          <strong className="map-readout-val">{activeFeatureMetric.displayValue}</strong>
          <span className="map-readout-sub">
            {activeFeatureMetric.reason ?? activeFeatureMetric.sublabel}
          </span>
        </div>
      </div>

      {/* SVG Map */}
      <div className="map-svg-wrap">
        <svg
          viewBox="0 0 560 620"
          className="india-map-svg"
          role="region"
          aria-label="Interactive map of Indian states and union territories"
        >
          <defs>
            <pattern
              id="pattern-nodata"
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="7" height="7" fill="#C9CED6" />
              <line x1="0" y1="0" x2="0" y2="7" stroke="#8F98A8" strokeWidth="2.1" />
            </pattern>
            <pattern
              id="pattern-smallbase"
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
            >
              <rect width="6" height="6" fill="#E3E6EC" />
              <circle cx="3" cy="3" r="1.1" fill="#7D8799" />
            </pattern>
          </defs>

          <g>
            {paths.map(({ id, d }) => {
              const m = metricByFeature[id];
              const fill = scale.getColor(m);
              const isSelected = selectedLinkedIds.has(id);
              const isHovered = activeLinkedIds.has(id);

              return (
                <path
                  key={id}
                  d={d}
                  fill={fill}
                  stroke={isSelected ? '#14213D' : isHovered ? '#14213D' : '#F6F8F5'}
                  strokeWidth={isSelected ? 2.1 : isHovered ? 1.6 : 0.75}
                  strokeLinejoin="round"
                  className={`map-polygon ${isSelected ? 'is-selected' : ''} ${isHovered ? 'is-hovered' : ''}`}
                  tabIndex={0}
                  role="button"
                  aria-label={`${m.displayName}: ${m.displayValue}. ${m.reason ?? m.sublabel}`}
                  onMouseEnter={() => onHoverUnit(m.unitId)}
                  onMouseLeave={() => onHoverUnit(null)}
                  onFocus={() => onHoverUnit(m.unitId)}
                  onBlur={() => onHoverUnit(null)}
                  onClick={() => onSelectFeature(id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectFeature(id);
                    }
                  }}
                />
              );
            })}
          </g>

          {/* Subtle selection pulse ring on tiny UTs so selection is always visible on the map */}
          {SMALL_CALLOUTS.map(({ id }) => {
            const c = centroids[id];
            if (!c || Number.isNaN(c[0]) || Number.isNaN(c[1])) return null;
            const isHighlighted = selectedLinkedIds.has(id) || activeLinkedIds.has(id);
            if (!isHighlighted) return null;
            return (
              <circle
                key={`ring-${id}`}
                cx={c[0]}
                cy={c[1]}
                r={10}
                fill="none"
                stroke="#EDA93B"
                strokeWidth="2.5"
                pointerEvents="none"
              />
            );
          })}
        </svg>
      </div>

      {/* Clickable Callouts for small UTs, Goa & Sikkim (easy tapping on 390px phone) */}
      <div className="map-callouts" aria-label="Quick select for small UTs and Goa">
        <span className="callouts-label">Small UTs &amp; states:</span>
        <div className="callouts-grid">
          {SMALL_CALLOUTS.map(({ id, label }) => {
            const m = metricByFeature[id] || resolveMetricForFeature(id, query);
            const isSelected = selectedLinkedIds.has(id);
            const isHovered = activeLinkedIds.has(id);
            const swatchFill =
              m.status === 'na' || m.status === 'napp' || m.status === 'noSanctioned'
                ? '#C9CED6'
                : m.status === 'smallBase'
                  ? '#DCE0E5'
                  : scale.getColor(m);

            return (
              <button
                key={id}
                type="button"
                className={`callout-pill ${isSelected ? 'is-selected' : ''} ${isHovered ? 'is-hovered' : ''}`}
                onMouseEnter={() => onHoverUnit(m.unitId)}
                onMouseLeave={() => onHoverUnit(null)}
                onFocus={() => onHoverUnit(m.unitId)}
                onBlur={() => onHoverUnit(null)}
                onClick={() => onSelectFeature(id)}
                aria-pressed={isSelected}
              >
                <span
                  className={`callout-swatch ${m.status === 'na' || m.status === 'napp' || m.status === 'noSanctioned' ? 'is-hatched' : ''}`}
                  style={{ backgroundColor: swatchFill }}
                  aria-hidden="true"
                />
                <span className="callout-name">{label}</span>
                <span className="callout-val tabular">{m.displayValue}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Legend with units */}
      <div className="map-legend">
        <div className="legend-unit">{scale.unitLabel}</div>
        <div className="legend-items">
          {scale.legend.map((item) => (
            <div className="legend-item" key={item.label}>
              <span
                className={`legend-swatch ${item.patternId === 'pattern-nodata' ? 'swatch-hatch' : item.patternId === 'pattern-smallbase' ? 'swatch-dots' : ''}`}
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
        <p className="map-credit">
          Boundary geometry: <a href="https://simplemaps.com" target="_blank" rel="noreferrer">simplemaps.com</a>{' '}
          (simplified without altering J&amp;K or Ladakh boundaries). Display names updated for Odisha and Uttarakhand.
        </p>
      </div>
    </div>
  );
};
