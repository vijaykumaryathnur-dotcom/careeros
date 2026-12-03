import { useMemo, useState } from 'react';
import { Layers, Plus } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCareer } from '../../context/CareerContext';
import { computeSkillGaps } from '../../lib/careerMetrics';

/**
 * Custom Swiss Bar Shape reproducing Reference 1:
 * Flat clean fill (or diagonal orange hatch for peak/active bar) + crisp 1.5px dark top cap line.
 */
function SwissCappedBar(props: {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  isPeak?: boolean;
  capColor?: string;
}) {
  const { x = 0, y = 0, width = 0, height = 0, fill = '#D5CCB9', isPeak = false, capColor = '#24231F' } = props;
  if (height <= 0 || width <= 0) return null;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={isPeak ? 'url(#swissOrangeHatch)' : fill}
      />
      <line
        x1={x}
        y1={y}
        x2={x + width}
        y2={y}
        stroke={capColor}
        strokeWidth={1.75}
      />
    </g>
  );
}

/**
 * Custom Comparison Bar Shape reproducing Reference 1's RESOLUTION GROWTH (FEB vs MAR)
 */
function SwissGrowthBar(props: {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  isCurrent?: boolean;
  capColor?: string;
}) {
  const { x = 0, y = 0, width = 0, height = 0, isCurrent = false, capColor = '#24231F' } = props;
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
      <line
        x1={x}
        y1={y}
        x2={x + width}
        y2={y}
        stroke={capColor}
        strokeWidth={1.75}
      />
    </g>
  );
}

export function SwissTelemetryGrid() {
  const {
    theme,
    weeklyActivity,
    weeklyHoursTotal,
    logWeeklyHours,
    readinessScore,
    readinessDeltaPct,
    skills,
    activeTrack,
    completedMilestonesCount,
    milestones,
    averageOpportunityMatch,
    activityMatrix,
    profile,
  } = useCareer();

  const [hoveredMatrixDay, setHoveredMatrixDay] = useState<number | null>(null);

  const capStroke = theme === 'dark' ? '#F4F0E8' : '#24231F';
  const neutralBarFill = theme === 'dark' ? '#2F2E2A' : '#D5CCB9';
  const neutralHatchStroke = theme === 'dark' ? '#4C4A43' : '#ACA391';
  const axisTextFill = theme === 'dark' ? '#9C968B' : '#77736B';

  const topSkills = useMemo(() => {
    const gaps = computeSkillGaps(skills, activeTrack);
    // Display 4 representative skills: top mastered + top gaps
    return [
      ...skills.slice(0, 2),
      ...gaps.filter((g) => g.gap > 10).slice(0, 2),
    ].slice(0, 4);
  }, [skills, activeTrack]);

  const growthComparisonData = useMemo(
    () => [
      { period: 'PREV', score: Math.max(38, Math.round(readinessScore - readinessDeltaPct * 0.6)), isCurrent: false },
      { period: 'NOW', score: readinessScore, isCurrent: true },
    ],
    [readinessScore, readinessDeltaPct]
  );

  // Ascending tick bars for Opportunity Match Throughput (Reference 1 top-right chart)
  const throughputTicks = useMemo(() => {
    const base = [10, 12, 14, 15, 18, 22, 26, 30, 38, 46, 56, 68, 82, 96];
    const scale = averageOpportunityMatch / 80;
    return base.map((v) => Math.min(100, Math.round(v * scale)));
  }, [averageOpportunityMatch]);

  // Semi-circular readiness gauge SVG arc calculation (Reference 2 Project Progress)
  const gaugeRadius = 46;
  const gaugeCircumference = Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCircumference * (1 - readinessScore / 100);

  return (
    <section
      aria-label="Career Telemetry Grid"
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6"
    >
      {/* Editorial Header Strip from Reference 1 */}
      <div className="mb-4 flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-[var(--text-primary)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-primary)]" />
          Telemetry
        </span>
        <div className="swiss-hatch-rule flex-1" />
        <span className="text-[11px] text-[var(--text-secondary)]">
          {activeTrack.title}
        </span>
      </div>

      {/* Editorial Heading Row */}
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <h2 className="font-display text-2xl sm:text-[32px] font-semibold leading-[1.08] tracking-tight text-[var(--text-primary)] max-w-lg">
          The performance behind your career readiness
        </h2>
        <p className="max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
          Live visibility into weekly study cadence, skill benchmarks, milestone completion, and role alignment.
        </p>
      </div>

      {/* Structured Framed Grid with recessed Swiss print mat (Reference 1 architecture) */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-mat)] p-1.5 sm:p-2">
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--border-subtle)] lg:grid-cols-12">
        {/* LEFT COLUMN (4 cols): Weekly Learning Activity + Readiness Gauge */}
        <div className="flex flex-col gap-px bg-[var(--border-subtle)] lg:col-span-4">
          {/* Card 1: Weekly Learning Activity */}
          <div className="flex flex-1 flex-col justify-between bg-[var(--bg-surface)] p-5">
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-primary)]">
                    Weekly Activity
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Focused build + study hours
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => logWeeklyHours('TH', 0.5)}
                  title="Log +0.5h focus session"
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[10px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-orange)] hover:text-[var(--accent-orange)]"
                >
                  <Plus className="h-3 w-3" />
                  0.5h
                </button>
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-editorial text-[52px] leading-none text-[var(--text-primary)] tabular-nums">
                  {weeklyHoursTotal}
                </span>
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  / {profile.weeklyHoursTarget}h target
                </span>
              </div>
            </div>

            <div className="mt-4 h-[196px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyActivity} margin={{ top: 10, right: 2, left: 2, bottom: 0 }} barCategoryGap={3}>
                  <defs>
                    <pattern
                      id="swissOrangeHatch"
                      width="6"
                      height="6"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(45)"
                    >
                      <rect width="6" height="6" fill="#E87543" />
                      <line x1="0" y1="0" x2="0" y2="6" stroke="#C55628" strokeWidth="1.5" />
                    </pattern>
                    <pattern
                      id="swissNeutralHatch"
                      width="5"
                      height="5"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(45)"
                    >
                      <rect width="5" height="5" fill={neutralBarFill} />
                      <line x1="0" y1="0" x2="0" y2="5" stroke={neutralHatchStroke} strokeWidth="1.2" />
                    </pattern>
                  </defs>
                  <XAxis
                    dataKey="day"
                    axisLine={{ stroke: capStroke, strokeWidth: 1.2 }}
                    tickLine={false}
                    tick={{ fill: axisTextFill, fontSize: 10, fontWeight: 500 }}
                    dy={4}
                  />
                  <YAxis hide domain={[0, 'dataMax + 0.8']} />
                  <Tooltip
                    cursor={{ fill: 'rgba(232,117,67,0.08)' }}
                    wrapperStyle={{ pointerEvents: 'none' }}
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#151515' : '#FCFBF7',
                      borderColor: theme === 'dark' ? '#3E3C37' : '#C9BDA8',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: theme === 'dark' ? '#F4F0E8' : '#24231F',
                    }}
                    itemStyle={{
                      color: theme === 'dark' ? '#F4F0E8' : '#24231F',
                      fontWeight: 500,
                    }}
                    labelStyle={{
                      color: theme === 'dark' ? '#9C968B' : '#77736B',
                      fontWeight: 600,
                    }}
                    formatter={(value) => [`${value} hrs`, 'Logged']}
                  />
                  <Bar
                    dataKey="hours"
                    onClick={(entry) => {
                      const day = (entry as { payload?: { day?: string } })?.payload?.day;
                      if (day) logWeeklyHours(day, 0.5);
                    }}
                    shape={(barProps: unknown) => {
                      const p = barProps as {
                        x?: number;
                        y?: number;
                        width?: number;
                        height?: number;
                        payload?: { isPeak?: boolean };
                      };
                      return (
                        <SwissCappedBar
                          x={p.x}
                          y={p.y}
                          width={p.width}
                          height={p.height}
                          fill={neutralBarFill}
                          isPeak={Boolean(p.payload?.isPeak)}
                          capColor={capStroke}
                        />
                      );
                    }}
                  >
                    {weeklyActivity.map((entry) => (
                      <Cell key={entry.day} cursor="pointer" />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Card 2: Career Readiness Gauge (Ref 1 bottom-left + Ref 2 semicircular gauge) */}
          <div className="flex items-center justify-between gap-4 bg-[var(--bg-surface)] p-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-primary)]">
                Career Readiness
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Target threshold {activeTrack.readinessTarget}%
              </p>
              <p className="mt-3 font-editorial text-[42px] leading-none text-[var(--text-primary)] tabular-nums">
                {readinessScore}%
              </p>
            </div>

            <div className="relative flex h-[64px] w-[112px] items-end justify-center">
              <svg viewBox="0 0 112 62" className="h-full w-full overflow-visible">
                <path
                  d="M 10 56 A 46 46 0 0 1 102 56"
                  fill="none"
                  stroke={neutralBarFill}
                  strokeWidth="10"
                  strokeLinecap="butt"
                />
                <path
                  d="M 10 56 A 46 46 0 0 1 102 56"
                  fill="none"
                  stroke="#E87543"
                  strokeWidth="10"
                  strokeDasharray={gaugeCircumference}
                  strokeDashoffset={gaugeOffset}
                  strokeLinecap="butt"
                  className="transition-all duration-500"
                />
              </svg>
              <span className="absolute bottom-0 text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums">
                {readinessScore >= activeTrack.readinessTarget ? 'Ready' : `${activeTrack.readinessTarget - readinessScore}% to bar`}
              </span>
            </div>
          </div>
        </div>

        {/* MIDDLE COLUMN (4 cols): Skill Distribution + Readiness Growth */}
        <div className="flex flex-col gap-px bg-[var(--border-subtle)] lg:col-span-4">
          {/* Card 3: Skill Distribution (Reference 1 MANUAL WORK style) */}
          <div className="bg-[var(--bg-surface)] p-5">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-primary)]">
                  Skill Distribution
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Core mastery vs role benchmark
                </p>
              </div>
              <Layers className="h-4 w-4 text-[var(--text-secondary)]/60" />
            </div>

            <div className="space-y-4">
              {topSkills.map((skill) => {
                const target = activeTrack.requiredSkills[skill.id] ?? skill.targetLevel;
                const isGap = target - skill.currentLevel >= 15;
                return (
                  <div key={skill.id}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium leading-tight text-[var(--text-primary)]">
                        {skill.name}
                      </span>
                      <span className="shrink-0 font-medium text-[var(--text-primary)] tabular-nums">
                        {skill.currentLevel}%
                        <span className="ml-1 text-[10px] text-[var(--text-secondary)]">
                          /{target}
                        </span>
                      </span>
                    </div>
                    <div className="relative h-[2px] w-full bg-[var(--border-subtle)]">
                      <div
                        className="h-[2.5px] transition-all duration-500"
                        style={{
                          width: `${skill.currentLevel}%`,
                          backgroundColor: isGap ? '#E87543' : capStroke,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Card 4: Readiness Growth Comparison (Reference 1 RESOLUTION GROWTH) */}
          <div className="flex flex-1 flex-col justify-between bg-[var(--bg-surface)] p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-primary)]">
                  Readiness Growth
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Verified milestone progression
                </p>
              </div>
              <Layers className="h-4 w-4 text-[var(--text-secondary)]/60" />
            </div>

            <p className="mt-2 font-editorial text-[46px] leading-none text-[var(--text-primary)] tabular-nums">
              +{readinessDeltaPct}%
            </p>

            <div className="mt-3 h-[94px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={growthComparisonData} margin={{ top: 8, right: 6, left: 6, bottom: 0 }} barCategoryGap={6}>
                  <XAxis
                    dataKey="period"
                    axisLine={{ stroke: capStroke, strokeWidth: 1.2 }}
                    tickLine={false}
                    tick={{ fill: axisTextFill, fontSize: 10, fontWeight: 500 }}
                  />
                  <YAxis hide domain={[0, 100]} />
                  <Tooltip
                    cursor={false}
                    wrapperStyle={{ pointerEvents: 'none' }}
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#151515' : '#FCFBF7',
                      borderColor: theme === 'dark' ? '#3E3C37' : '#C9BDA8',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: theme === 'dark' ? '#F4F0E8' : '#24231F',
                    }}
                    itemStyle={{
                      color: theme === 'dark' ? '#F4F0E8' : '#24231F',
                      fontWeight: 500,
                    }}
                    labelStyle={{
                      color: theme === 'dark' ? '#9C968B' : '#77736B',
                      fontWeight: 600,
                    }}
                    formatter={(val) => [`${val}%`, 'Readiness']}
                  />
                  <Bar
                    dataKey="score"
                    shape={(barProps: unknown) => {
                      const p = barProps as {
                        x?: number;
                        y?: number;
                        width?: number;
                        height?: number;
                        payload?: { isCurrent?: boolean };
                      };
                      return (
                        <SwissGrowthBar
                          x={p.x}
                          y={p.y}
                          width={p.width}
                          height={p.height}
                          isCurrent={Boolean(p.payload?.isCurrent)}
                          capColor={capStroke}
                        />
                      );
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (4 cols): Opportunity Match + Work Mode Split + 30-Day Consistency Matrix */}
        <div className="flex flex-col gap-px bg-[var(--border-subtle)] lg:col-span-4">
          {/* Card 5: Opportunity Match Sparkline (Reference 1 OPS THROUGHPUT) */}
          <div className="bg-[var(--bg-surface)] p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-primary)]">
                  Opportunity Match
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Avg alignment across curated roles
                </p>
              </div>
              <Layers className="h-4 w-4 text-[var(--text-secondary)]/60" />
            </div>

            <div className="mt-5 flex items-end justify-between gap-4">
              <span className="font-editorial text-[38px] leading-none text-[var(--text-primary)] tabular-nums">
                {averageOpportunityMatch}%
              </span>
              <div className="flex h-9 items-end gap-[5px]" aria-hidden="true">
                {throughputTicks.map((val, idx) => (
                  <span
                    key={idx}
                    className="w-[2px] rounded-full transition-all"
                    style={{
                      height: `${Math.max(3, Math.round((val / 100) * 34))}px`,
                      backgroundColor: idx >= throughputTicks.length - 3 ? '#E87543' : capStroke,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Card 6: Work Mode Split (Reference 1 RESOLUTION MODE) */}
          <div className="bg-[var(--bg-surface)] p-5">
            <div className="flex items-start justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-primary)]">
                Career DNA Split
              </p>
              <Layers className="h-4 w-4 text-[var(--text-secondary)]/60" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Deep Build</p>
                <p className="mt-1 font-editorial text-[34px] leading-none text-[var(--text-primary)] tabular-nums">
                  {profile.workModes.deepBuildPct}%
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Research</p>
                <p className="mt-1 font-editorial text-[34px] leading-none text-[var(--text-primary)] tabular-nums">
                  {profile.workModes.appliedResearchPct}%
                </p>
              </div>
            </div>
          </div>

          {/* Card 7: Completed Milestones & 30-Day Activity Matrix (Reference 1 COVERAGE GROWTH) */}
          <div className="flex flex-1 flex-col justify-between bg-[var(--bg-surface)] p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-primary)]">
                  Completed Milestones
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  30-day execution cadence
                </p>
              </div>
              <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                {hoveredMatrixDay !== null ? `Day ${hoveredMatrixDay + 1}` : `${completedMilestonesCount}/${milestones.length} done`}
              </span>
            </div>

            <p className="mt-2 font-editorial text-[42px] leading-none text-[var(--text-primary)] tabular-nums">
              {completedMilestonesCount}
              <span className="ml-1.5 text-2xl text-[var(--text-secondary)]">
                / {milestones.length}
              </span>
            </p>

            {/* 30-col × 8-row square matrix */}
            <div className="mt-3">
              <div
                className="grid gap-[2px]"
                style={{ gridTemplateColumns: 'repeat(30, minmax(0, 1fr))' }}
              >
                {activityMatrix.map((heightVal, colIdx) => {
                  const rows = 8;
                  return (
                    <div
                      key={colIdx}
                      onMouseEnter={() => setHoveredMatrixDay(colIdx)}
                      onMouseLeave={() => setHoveredMatrixDay(null)}
                      className="flex flex-col-reverse gap-[2px]"
                    >
                      {Array.from({ length: rows }).map((_, rowIdx) => {
                        const active = rowIdx < heightVal;
                        const isHighlight = active && colIdx >= 27 && rowIdx >= heightVal - 2;
                        return (
                          <span
                            key={rowIdx}
                            className="aspect-square w-full rounded-[1px]"
                            style={{
                              backgroundColor: isHighlight
                                ? '#E87543'
                                : active
                                ? capStroke
                                : neutralBarFill,
                              opacity: active ? 1 : 0.45,
                            }}
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>
              <div className="mt-1.5 flex justify-between text-[10px] text-[var(--text-secondary)] tabular-nums">
                <span>1</span>
                <span>15</span>
                <span>30</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
