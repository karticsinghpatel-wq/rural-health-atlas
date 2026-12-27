import React, { useState } from 'react';
import { ChairGrid } from './ChairGrid';
import { STAFF_KEYS, STAFF_LABELS, nationalData } from '../lib/metrics';
import { fmtInt } from '../lib/format';
import { StaffKey } from '../types/data';

interface HeroSectionProps {
  onJumpToExplorer: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onJumpToExplorer }) => {
  const [activeStaff, setActiveStaff] = useState<StaffKey>('specialists');
  const [toggleYear, setToggleYear] = useState<'2005' | '2025'>('2025');

  const specLfl = nationalData.staff.specialists.likeForLike;
  const specAll25 = nationalData.staff.specialists.allIndia2025;
  const spec05Rounded = Math.round(specLfl.fill05); // 50
  const spec25Rounded = Math.round(specLfl.fill25); // 44
  const specAll25Rounded = Math.round(specAll25.fillRate); // 42

  const selectedCadre = nationalData.staff[activeStaff];
  const selectedRate =
    toggleYear === '2005'
      ? selectedCadre.likeForLike.fill05
      : selectedCadre.likeForLike.fill25;
  const selectedRounded = Math.round(selectedRate);
  const selectedPos =
    toggleYear === '2005'
      ? selectedCadre.likeForLike.pos05
      : selectedCadre.likeForLike.pos25;
  const selectedSan =
    toggleYear === '2005'
      ? selectedCadre.likeForLike.san05
      : selectedCadre.likeForLike.san25;

  return (
    <header className="hero-section">
      <div className="hero-topbar">
        <span className="kicker">RURAL INDIA · 2005 VS 2025 · MOHFW HEALTH DYNAMICS</span>
        <button type="button" className="text-jump-btn" onClick={onJumpToExplorer}>
          Explore your state ↓
        </button>
      </div>

      <h1 className="hero-title">Buildings came up. Did the staff?</h1>
      <p className="hero-standfirst">
        Over 20 years, rural India moved far more clinics into government buildings and added
        many staff—with specialists the lone exception—yet a smaller share of sanctioned posts
        is now filled.
      </p>

      {/* Opening signature visual: Specialists 2005 beside 2025 */}
      <section className="hero-chairs-stage" aria-labelledby="hero-chairs-heading">
        <div className="hero-chairs-header">
          <div>
            <h2 id="hero-chairs-heading" className="section-eyebrow">
              CHC Specialists · Like-for-like across {specLfl.unitCount} states &amp; UTs
            </h2>
            <p className="hero-chairs-sentence">
              Of every 100 sanctioned specialist posts,{' '}
              <strong className="num-teal">{spec05Rounded}</strong> were filled in 2005, falling to{' '}
              <strong className="num-vermilion">{spec25Rounded}</strong> in 2025.
            </p>
          </div>
          <div className="chairs-legend-inline" aria-hidden="true">
            <span className="legend-pill">
              <span className="swatch-chair swatch-chair--filled" /> Filled (in position)
            </span>
            <span className="legend-pill">
              <span className="swatch-chair swatch-chair--empty" /> Unfilled (vacant)
            </span>
          </div>
        </div>

        <div className="side-by-side-chairs">
          <div className="chair-panel">
            <div className="chair-panel-top">
              <span className="chair-year-badge">2005</span>
              <span className="chair-stat-big num-teal">
                {spec05Rounded}
                <span className="chair-stat-denom">/100</span>
              </span>
            </div>
            <ChairGrid
              rate={specLfl.fill05}
              label="Specialists at CHCs in 2005"
              yearTag="2005"
              size="sm"
            />
            <p className="chair-panel-meta tabular">
              {specLfl.fill05.toFixed(1)}% ({fmtInt(specLfl.pos05)} of {fmtInt(specLfl.san05)} posts)
            </p>
          </div>

          <div className="chair-panel-arrow" aria-hidden="true">
            <span>−6.0 pp</span>
            <span className="arrow-glyph">→</span>
          </div>

          <div className="chair-panel">
            <div className="chair-panel-top">
              <span className="chair-year-badge chair-year-badge--2025">2025</span>
              <span className="chair-stat-big num-vermilion">
                {spec25Rounded}
                <span className="chair-stat-denom">/100</span>
              </span>
            </div>
            <ChairGrid
              rate={specLfl.fill25}
              label="Specialists at CHCs in 2025"
              yearTag="2025"
              size="sm"
            />
            <p className="chair-panel-meta tabular">
              {specLfl.fill25.toFixed(1)}% ({fmtInt(specLfl.pos25)} of {fmtInt(specLfl.san25)} posts)
            </p>
          </div>
        </div>

        <p className="hero-all-india-note">
          <strong>All-India 2025 snapshot (all 36 states &amp; UTs):</strong> Including Uttar Pradesh,
          Bihar, Assam, Jharkhand, Odisha and Himachal Pradesh—which lack 2005 specialist data—only{' '}
          <strong>{specAll25Rounded} of every 100</strong> specialist posts are filled (
          {specAll25.fillRate.toFixed(1)}%: {fmtInt(specAll25.pos)} in position out of{' '}
          {fmtInt(specAll25.san)} sanctioned; {fmtInt(specAll25.vacIgnoringSurplus)} vacant).{' '}
          <a href="#about-data" className="inline-caveat-link">
            See Caveats 1 &amp; 4
          </a>
        </p>

        {/* Interactive toggle across all 6 staff cadres */}
        <div className="interactive-chairs-strip">
          <div className="strip-controls">
            <div className="cadre-pills" role="tablist" aria-label="Staff category for interactive chair view">
              {STAFF_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={activeStaff === key}
                  className={`pill-btn ${activeStaff === key ? 'is-active' : ''}`}
                  onClick={() => setActiveStaff(key)}
                >
                  {STAFF_LABELS[key].short}
                </button>
              ))}
            </div>
            <div className="year-toggle" role="group" aria-label="Toggle year for interactive chairs">
              <button
                type="button"
                aria-pressed={toggleYear === '2005'}
                className={`seg-btn ${toggleYear === '2005' ? 'is-active' : ''}`}
                onClick={() => setToggleYear('2005')}
              >
                2005
              </button>
              <button
                type="button"
                aria-pressed={toggleYear === '2025'}
                className={`seg-btn ${toggleYear === '2025' ? 'is-active' : ''}`}
                onClick={() => setToggleYear('2025')}
              >
                2025
              </button>
            </div>
          </div>

          <div className="strip-display">
            <div className="strip-grid-wrap">
              <ChairGrid
                rate={selectedRate}
                label={`${STAFF_LABELS[activeStaff].label} in ${toggleYear}`}
                yearTag={toggleYear}
                size="sm"
              />
            </div>
            <div className="strip-copy">
              <p className="strip-headline">
                {STAFF_LABELS[activeStaff].label} ({toggleYear}):{' '}
                <strong>
                  {selectedRounded} of every 100
                </strong>{' '}
                posts filled
              </p>
              <p className="strip-sub tabular">
                {selectedRate.toFixed(1)}% ({fmtInt(selectedPos)} in position / {fmtInt(selectedSan)}{' '}
                sanctioned) across {selectedCadre.likeForLike.unitCount} comparable states &amp; UTs.
                {activeStaff !== 'specialists' &&
                  ` All-India 2025 (all 36 units): ${selectedCadre.allIndia2025.fillRate.toFixed(1)}%.`}
              </p>
              <p className="strip-hint">
                Toggle <strong>2005 / 2025</strong> to watch the chairs change.
              </p>
            </div>
          </div>
        </div>
      </section>
    </header>
  );
};
