import { useState } from 'react';

interface SwissBarShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  isPeak?: boolean;
  capColor?: string;
}

/**
 * Custom Swiss Bar Shape: crisp solid or diagonal-hatched orange fill with horizontal top cap.
 */
export function SwissCappedBar({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  fill = '#D5CCB9',
  isPeak = false,
  capColor = '#24231F',
}: SwissBarShapeProps) {
  if (height <= 0 || width <= 0) return null;

  return (
    <g>
      <rect x={x} y={y} width={width} height={height} fill={isPeak ? 'url(#swissOrangeHatch)' : fill} />
      <line x1={x} y1={y} x2={x + width} y2={y} stroke={capColor} strokeWidth={1.75} />
    </g>
  );
}

interface SwissGrowthShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  isCurrent?: boolean;
  capColor?: string;
}

/**
 * Dual-hatched period comparison bar shape for Readiness Growth.
 */
export function SwissGrowthBar({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  isCurrent = false,
  capColor = '#24231F',
}: SwissGrowthShapeProps) {
  if (height <= 0 || width <= 0) return null;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={isCurrent ? 'url(#swissOrangeHatch)' : 'url(#swissNeutralHatch)'}
      />
      <line x1={x} y1={y} x2={x + width} y2={y} stroke={capColor} strokeWidth={1.75} />
    </g>
  );
}

/**
 * Semi-circular arc gauge displaying live Career Readiness percentage.
 */
export function ReadinessArcGauge({
  score,
  target,
  trackColor,
}: {
  score: number;
  target: number;
  trackColor: string;
}) {
  const gaugeRadius = 46;
  const circumference = Math.PI * gaugeRadius;
  const offset = circumference * (1 - score / 100);

  return (
    <div className="relative flex h-[64px] w-[112px] items-end justify-center">
      <svg viewBox="0 0 112 62" className="h-full w-full overflow-visible" aria-hidden="true">
        <path
          d="M 10 56 A 46 46 0 0 1 102 56"
          fill="none"
          stroke={trackColor}
          strokeWidth="10"
          strokeLinecap="butt"
        />
        <path
          d="M 10 56 A 46 46 0 0 1 102 56"
          fill="none"
          stroke="#E87543"
          strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="butt"
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute bottom-0 text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
        {score >= target ? 'Ready' : `${target - score}% to bar`}
      </span>
    </div>
  );
}

/**
 * Interactive 30-day execution cadence micro-matrix.
 */
export function ActivityCadenceMatrix({
  matrix,
  completedCount,
  totalCount,
  activeColor,
  idleColor,
}: {
  matrix: number[];
  completedCount: number;
  totalCount: number;
  activeColor: string;
  idleColor: string;
}) {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  return (
    <div className="flex flex-1 flex-col justify-between bg-[var(--bg-surface)] p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-primary)]">
            Completed Milestones
          </p>
          <p className="text-xs text-[var(--text-secondary)]">30-day execution cadence</p>
        </div>
        <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
          {hoveredDay !== null ? `Day ${hoveredDay + 1}` : `${completedCount}/${totalCount} done`}
        </span>
      </div>

      <p className="mt-2 font-editorial text-[42px] leading-none text-[var(--text-primary)] tabular-nums">
        {completedCount}
        <span className="ml-1.5 text-2xl text-[var(--text-secondary)]">/ {totalCount}</span>
      </p>

      <div className="mt-3">
        <div
          className="grid gap-[2px]"
          style={{ gridTemplateColumns: 'repeat(30, minmax(0, 1fr))' }}
        >
          {matrix.map((heightVal, colIdx) => (
            <div
              key={colIdx}
              onMouseEnter={() => setHoveredDay(colIdx)}
              onMouseLeave={() => setHoveredDay(null)}
              className="flex flex-col-reverse gap-[2px]"
            >
              {Array.from({ length: 8 }).map((_, rowIdx) => {
                const active = rowIdx < heightVal;
                const isHighlight = active && colIdx >= 27 && rowIdx >= heightVal - 2;
                return (
                  <span
                    key={rowIdx}
                    className="aspect-square w-full rounded-[1px]"
                    style={{
                      backgroundColor: isHighlight ? '#E87543' : active ? activeColor : idleColor,
                      opacity: active ? 1 : 0.45,
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[10px] text-[var(--text-secondary)] tabular-nums">
          <span>1</span>
          <span>15</span>
          <span>30</span>
        </div>
      </div>
    </div>
  );
}
