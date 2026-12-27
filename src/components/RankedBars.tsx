import React from 'react';
import { ResolvedMetric } from '../lib/metrics';
import { MetricScale } from '../lib/scales';

interface RankedBarsProps {
  rows: ResolvedMetric[];
  scale: MetricScale;
  selectedUnitId: string;
  hoveredUnitId: string | null;
  onHoverUnit: (unitId: string | null) => void;
  onSelectUnit: (unitId: string) => void;
}

export const RankedBars: React.FC<RankedBarsProps> = ({
  rows,
  scale,
  selectedUnitId,
  hoveredUnitId,
  onHoverUnit,
  onSelectUnit,
}) => {
  const validRows = rows.filter((r) => r.status === 'ok' || r.status === 'surplus');
  const otherRows = rows.filter((r) => r.status !== 'ok' && r.status !== 'surplus');

  return (
    <div className="ranked-panel" aria-label="State and UT rankings">
      <div className="ranked-header">
        <div>
          <h3 className="ranked-title">All states &amp; UTs ranked</h3>
          <p className="ranked-sub">
            {rows.length} units shown · Hover or tap any row to highlight &amp; inspect
          </p>
        </div>
      </div>

      <div className="ranked-list" role="list">
        {validRows.map((row, idx) => {
          const isSelected = row.unitId === selectedUnitId;
          const isHovered = row.unitId === hoveredUnitId;
          const rawVal = row.value ?? 0;
          const color = scale.getColor(row);

          let barStyle: React.CSSProperties;
          if (scale.isDiverging) {
            const clampedAbs = Math.min(scale.barMaxAbs, Math.abs(rawVal));
            const halfPct = (clampedAbs / scale.barMaxAbs) * 50;
            barStyle =
              rawVal >= 0
                ? { left: '50%', width: `${Math.max(1.5, halfPct)}%`, backgroundColor: color }
                : {
                    left: `${50 - Math.max(1.5, halfPct)}%`,
                    width: `${Math.max(1.5, halfPct)}%`,
                    backgroundColor: color,
                  };
          } else {
            const widthPct = Math.min(100, (Math.max(0, rawVal) / scale.barMaxAbs) * 100);
            barStyle = { left: '0%', width: `${Math.max(1.5, widthPct)}%`, backgroundColor: color };
          }

          return (
            <button
              key={row.unitId}
              type="button"
              role="listitem"
              aria-pressed={isSelected}
              className={`ranked-row ${isSelected ? 'is-selected' : ''} ${isHovered ? 'is-hovered' : ''}`}
              onMouseEnter={() => onHoverUnit(row.unitId)}
              onMouseLeave={() => onHoverUnit(null)}
              onFocus={() => onHoverUnit(row.unitId)}
              onBlur={() => onHoverUnit(null)}
              onClick={() => onSelectUnit(row.unitId)}
            >
              <span className="rank-num tabular">{idx + 1}</span>
              <span className="rank-name">
                {row.shortName}
                {row.mergedNote && <span className="rank-tag" title={row.mergedNote}>*</span>}
                {row.hasSharpFlag && (
                  <span className="flag-badge-sm" title="Sharp change flagged in Caveat 6">
                    !
                  </span>
                )}
              </span>
              <span className="rank-bar-track" aria-hidden="true">
                {scale.isDiverging && <span className="rank-zero-line" />}
                <span className="rank-bar-fill" style={barStyle} />
              </span>
              <span className="rank-val tabular">
                {row.displayValue}
                {row.status === 'ok' && (row.value ?? 0) > 100 && scale.barMaxAbs === 100 && (
                  <span className="cap-note" title="Rate exceeds 100%; bar capped at 100%">
                    ↑
                  </span>
                )}
              </span>
            </button>
          );
        })}

        {otherRows.length > 0 && (
          <div className="ranked-other-group">
            <div className="ranked-other-title">
              Excluded from ranking (small base, no data, or NAPP)
            </div>
            {otherRows.map((row) => {
              const isSelected = row.unitId === selectedUnitId;
              const isHovered = row.unitId === hoveredUnitId;
              return (
                <button
                  key={row.unitId}
                  type="button"
                  role="listitem"
                  aria-pressed={isSelected}
                  className={`ranked-row ranked-row--muted ${isSelected ? 'is-selected' : ''} ${isHovered ? 'is-hovered' : ''}`}
                  onMouseEnter={() => onHoverUnit(row.unitId)}
                  onMouseLeave={() => onHoverUnit(null)}
                  onFocus={() => onHoverUnit(row.unitId)}
                  onBlur={() => onHoverUnit(null)}
                  onClick={() => onSelectUnit(row.unitId)}
                >
                  <span className="rank-num tabular">—</span>
                  <span className="rank-name">{row.shortName}</span>
                  <span className="rank-reason">{row.sublabel}</span>
                  <span className="rank-val tabular">{row.displayValue}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
