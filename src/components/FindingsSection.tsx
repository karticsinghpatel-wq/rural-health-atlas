import React from 'react';
import { nationalData } from '../lib/metrics';
import { fmtInt, fmtSignedPct, fmtSignedPp } from '../lib/format';
import { FacilityKey, StaffKey } from '../types/data';

const STAFF_ORDER_GROWTH: StaffKey[] = [
  'nurses',
  'radiographers',
  'labTechs',
  'pharmacists',
  'doctors',
  'specialists',
];

const STAFF_ORDER_FILL: StaffKey[] = [
  'nurses',
  'labTechs',
  'pharmacists',
  'doctors',
  'radiographers',
  'specialists',
];

const BLDG_ORDER: FacilityKey[] = ['sc', 'phc', 'chc'];

export const FindingsSection: React.FC = () => {
  // Chart 1 bounds (-20% to +120%)
  const minPct = -25;
  const maxPct = 120;
  const toX1 = (val: number) => ((val - minPct) / (maxPct - minPct)) * 100;
  const zeroX1 = toX1(0);

  return (
    <section className="findings-section" aria-label="Three core findings">
      <div className="section-intro">
        <span className="section-number">01</span>
        <div>
          <h2 className="section-heading">What changed in twenty years</h2>
          <p className="section-lead">
            Like-for-like national comparisons include only states and UTs with complete data in both
            2005 and 2025 (with Telangana combined into Andhra Pradesh and Ladakh into Jammu &amp;
            Kashmir).
          </p>
        </div>
      </div>

      {/* Finding 1: Most staff numbers rose, specialists fell */}
      <article className="finding-block">
        <div className="finding-copy">
          <span className="finding-tag">Finding 1 · Headcount</span>
          <h3 className="finding-title">Most staff numbers rose—specialists were the exception</h3>
          <p className="finding-desc">
            Between 2005 and 2025, rural nursing staff more than doubled (+109.0%), radiographers
            nearly doubled (+95.6%), and lab technicians jumped 72.4%. Only CHC specialists
            shrank, falling 6.5% across 25 comparable states and UTs.
          </p>
        </div>

        <div className="finding-chart" role="img" aria-label="Horizontal bar chart of percentage change in staff in position from 2005 to 2025 across six cadres">
          <div className="chart-caption-row">
            <span>% change in staff in position, 2005 → 2025 (like-for-like)</span>
          </div>
          <div className="diverging-chart">
            {STAFF_ORDER_GROWTH.map((key) => {
              const s = nationalData.staff[key];
              const chg = s.likeForLike.posChangePct;
              const isNeg = chg < 0;
              const barLeft = isNeg ? toX1(chg) : zeroX1;
              const barWidth = Math.abs(toX1(chg) - zeroX1);

              return (
                <div className="chart-row" key={key}>
                  <div className="chart-row-label">
                    <span className="row-name">{s.shortLabel}</span>
                    <span className="row-units tabular">{s.likeForLike.unitCount} units</span>
                  </div>
                  <div className="chart-track">
                    <div className="zero-axis" style={{ left: `${zeroX1}%` }} />
                    <div
                      className={`chart-bar ${isNeg ? 'bar-neg' : 'bar-pos'}`}
                      style={{ left: `${barLeft}%`, width: `${barWidth}%` }}
                    />
                  </div>
                  <div className="chart-row-value tabular">
                    <strong className={isNeg ? 'num-vermilion' : 'num-teal'}>
                      {fmtSignedPct(chg)}
                    </strong>
                    <span className="row-sub">
                      {fmtInt(s.likeForLike.pos05)} → {fmtInt(s.likeForLike.pos25)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </article>

      {/* Finding 2: Share of sanctioned posts filled fell for all six staff types */}
      <article className="finding-block">
        <div className="finding-copy">
          <span className="finding-tag">Finding 2 · Posts filled</span>
          <h3 className="finding-title">
            The share of sanctioned posts filled fell for all six staff types
          </h3>
          <p className="finding-desc">
            Sanctioned posts expanded faster than hiring. Across every cadre, a smaller fraction of
            sanctioned posts had someone in position in 2025 than in 2005—even where total
            headcount doubled.
          </p>
        </div>

        <div className="finding-chart" role="img" aria-label="Comparison chart showing 2005 versus 2025 percentage of sanctioned posts filled for all six staff types">
          <div className="chart-caption-row">
            <span>Posts filled (in position / sanctioned), 2005 vs 2025</span>
            <span className="dumbbell-legend">
              <span>
                <i className="dot-05" /> 2005
              </span>
              <span>
                <i className="dot-25" /> 2025
              </span>
            </span>
          </div>
          <div className="dumbbell-chart">
            {STAFF_ORDER_FILL.map((key) => {
              const s = nationalData.staff[key];
              const f05 = s.likeForLike.fill05;
              const f25 = s.likeForLike.fill25;
              const pp = Number(f25.toFixed(1)) - Number(f05.toFixed(1));
              const left = Math.min(f05, f25);
              const width = Math.abs(f05 - f25);

              return (
                <div className="chart-row" key={key}>
                  <div className="chart-row-label">
                    <span className="row-name">{s.shortLabel}</span>
                    <span className="row-units tabular">{s.likeForLike.unitCount} units</span>
                  </div>
                  <div className="chart-track dumbbell-track">
                    <div className="grid-tick tick-start" style={{ left: '0%' }}>
                      <span>0%</span>
                    </div>
                    <div className="grid-tick tick-mid" style={{ left: '50%' }}>
                      <span>50%</span>
                    </div>
                    <div className="grid-tick tick-end" style={{ left: '100%' }}>
                      <span>100%</span>
                    </div>
                    <div
                      className="dumbbell-span"
                      style={{ left: `${left}%`, width: `${width}%` }}
                    />
                    <span
                      className="dumbbell-dot dot-25"
                      style={{ left: `${f25}%` }}
                      title={`2025: ${f25.toFixed(1)}%`}
                    />
                    <span
                      className="dumbbell-dot dot-05"
                      style={{ left: `${f05}%` }}
                      title={`2005: ${f05.toFixed(1)}%`}
                    />
                  </div>
                  <div className="chart-row-value tabular">
                    <strong className="num-vermilion">{fmtSignedPp(pp)}</strong>
                    <span className="row-sub">
                      {f05.toFixed(1)}% → {f25.toFixed(1)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="chart-footnote">
            Note: Endpoints only (no trend assumed between 2005 and 2025). “Posts filled” nets
            small state surpluses against vacancies; published national vacancy sums ignore surplus
            (Caveat 4).
          </p>
        </div>
      </article>

      {/* Finding 3: Government-building share rose */}
      <article className="finding-block">
        <div className="finding-copy">
          <span className="finding-tag">Finding 3 · Infrastructure</span>
          <h3 className="finding-title">Government-building share rose across all three tiers</h3>
          <p className="finding-desc">
            In 2005, more than half of Sub Centres in comparable states operated from rented or
            rent-free rooms. By 2025, three in four Sub Centres—and nearly all PHCs and CHCs—sat in
            government buildings.
          </p>
        </div>

        <div className="finding-chart" role="img" aria-label="Comparison chart showing 2005 versus 2025 share of facilities in government buildings">
          <div className="chart-caption-row">
            <span>Facilities in government buildings (%), like-for-like</span>
            <span className="dumbbell-legend">
              <span>
                <i className="dot-05" /> 2005
              </span>
              <span>
                <i className="dot-25-teal" /> 2025
              </span>
            </span>
          </div>
          <div className="dumbbell-chart">
            {BLDG_ORDER.map((key) => {
              const b = nationalData.buildings[key];
              const p05 = b.likeForLike.pct05;
              const p25 = b.likeForLike.pct25;
              const pp = Number(p25.toFixed(1)) - Number(p05.toFixed(1));
              const left = Math.min(p05, p25);
              const width = Math.abs(p05 - p25);

              return (
                <div className="chart-row" key={key}>
                  <div className="chart-row-label">
                    <span className="row-name">{b.label}</span>
                    <span className="row-units tabular">{b.likeForLike.unitCount} units</span>
                  </div>
                  <div className="chart-track dumbbell-track">
                    <div className="grid-tick tick-start" style={{ left: '0%' }}>
                      <span>0%</span>
                    </div>
                    <div className="grid-tick tick-mid" style={{ left: '50%' }}>
                      <span>50%</span>
                    </div>
                    <div className="grid-tick tick-end" style={{ left: '100%' }}>
                      <span>100%</span>
                    </div>
                    <div
                      className="dumbbell-span dumbbell-span--teal"
                      style={{ left: `${left}%`, width: `${width}%` }}
                    />
                    <span
                      className="dumbbell-dot dot-05"
                      style={{ left: `${p05}%` }}
                      title={`2005: ${p05.toFixed(1)}%`}
                    />
                    <span
                      className="dumbbell-dot dot-25-teal"
                      style={{ left: `${p25}%` }}
                      title={`2025: ${p25.toFixed(1)}%`}
                    />
                  </div>
                  <div className="chart-row-value tabular">
                    <strong className="num-teal">{fmtSignedPp(pp)}</strong>
                    <span className="row-sub">
                      {p05.toFixed(1)}% → {p25.toFixed(1)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="chart-footnote">
            Published All-India 2025 totals (all 36 states &amp; UTs):{' '}
            <strong>{fmtInt(nationalData.facilities.sc.total25)}</strong> Sub Centres (
            {nationalData.buildings.sc.allIndia2025.govtPct.toFixed(1)}% govt),{' '}
            <strong>{fmtInt(nationalData.facilities.phc.total25)}</strong> PHCs (
            {nationalData.buildings.phc.allIndia2025.govtPct.toFixed(1)}% govt), and{' '}
            <strong>{fmtInt(nationalData.facilities.chc.total25)}</strong> CHCs (
            {nationalData.buildings.chc.allIndia2025.govtPct.toFixed(1)}% govt).
          </p>
        </div>
      </article>
    </section>
  );
};
