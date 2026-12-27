import React from 'react';

interface ChairGridProps {
  /** Percentage of posts filled (0..100+); rendered filled chairs cap at 100 */
  rate: number;
  label: string;
  size?: 'sm' | 'md';
  yearTag?: string;
}

/**
 * 100 inline SVG chairs (10x10):
 * - Filled teal (#0F766E): posts in position (capped at 100)
 * - Hollow vermilion (#D1495B): unfilled/vacant posts
 */
export const ChairGrid: React.FC<ChairGridProps> = ({
  rate,
  label,
  size = 'md',
  yearTag,
}) => {
  const rounded = Math.round(rate);
  const filledCount = Math.max(0, Math.min(100, rounded));
  const cell = size === 'sm' ? 14 : 18;
  const gap = size === 'sm' ? 2 : 3;
  const totalPx = 10 * cell + 9 * gap;

  return (
    <svg
      viewBox={`0 0 ${totalPx} ${totalPx}`}
      className={`chair-grid chair-grid--${size}`}
      role="img"
      aria-label={`${label}${yearTag ? ` (${yearTag})` : ''}: ${filledCount} of 100 chairs filled${rate > 100 ? ` (actual rate ${rate.toFixed(1)}%, capped at 100)` : ''}`}
    >
      {Array.from({ length: 100 }, (_, idx) => {
        const col = idx % 10;
        const row = Math.floor(idx / 10);
        const x = col * (cell + gap);
        const y = row * (cell + gap);
        const isFilled = idx < filledCount;
        // Stagger delay only along subtle diagonal wave so toggling 2005/2025 animates smoothly
        const delayMs = ((col + row) * 14);
        const s = cell / 16;

        return (
          <g
            key={idx}
            transform={`translate(${x}, ${y}) scale(${s})`}
            className={isFilled ? 'chair-icon chair-icon--filled' : 'chair-icon chair-icon--empty'}
            style={{ transitionDelay: `${delayMs}ms` }}
          >
            {/* Chair backrest */}
            <rect
              x="3.5"
              y="1.8"
              width="9"
              height="6.2"
              rx="1.6"
              strokeWidth="1.45"
            />
            {/* Chair seat */}
            <rect
              x="2.5"
              y="9.2"
              width="11"
              height="2.7"
              rx="1"
              strokeWidth="1.35"
            />
            {/* Chair legs */}
            <line x1="4.4" y1="12" x2="4.4" y2="14.6" strokeWidth="1.45" strokeLinecap="round" />
            <line x1="11.6" y1="12" x2="11.6" y2="14.6" strokeWidth="1.45" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
};
