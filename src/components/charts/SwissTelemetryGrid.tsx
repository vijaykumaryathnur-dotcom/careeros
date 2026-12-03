import { useMemo } from 'react';
import { Layers, Plus } from 'lucide-react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCareer } from '../../context/careerStore';
import { computeSkillGaps } from '../../lib/careerMetrics';
import { getSwissAxisPalette, getSwissTooltipProps } from '../../lib/chartTheme';
import {
  ActivityCadenceMatrix,
  ReadinessArcGauge,
  SwissCappedBar,
  SwissGrowthBar,
} from './SwissTelemetryPrimitives';

/**
 * Editorial Swiss telemetry bento grid combining weekly learning activity,
 * readiness arc gauge, skill distribution, growth comparison, match sparkline,
 * work mode split, and 30-day execution cadence.
 */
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

  const { capStroke, neutralBarFill, neutralHatchStroke, axisTextFill } = getSwissAxisPalette(theme);
  const tooltipProps = getSwissTooltipProps(theme);

  const topSkills = useMemo(() => {
    const gaps = computeSkillGaps(skills, activeTrack);
    return [...skills.slice(0, 2), ...gaps.filter((g) => g.gap > 10).slice(0, 2)].slice(0, 4);
  }, [skills, activeTrack]);

  const growthComparisonData = useMemo(
    () => [
      { period: 'PREV', score: Math.max(38, Math.round(readinessScore - readinessDeltaPct * 0.6)), isCurrent: false },
      { period: 'NOW', score: readinessScore, isCurrent: true },
    ],
    [readinessScore, readinessDeltaPct]
  );

  const throughputTicks = useMemo(() => {
    const base = [10, 12, 14, 15, 18, 22, 26, 30, 38, 46, 56, 68, 82, 96];
    const scale = averageOpportunityMatch / 80;
    return base.map((v) => Math.min(100, Math.round(v * scale)));
  }, [averageOpportunityMatch]);

  return (
    <section
      aria-label="Career Telemetry Grid"
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6"
    >
      <div className="mb-4 flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-[var(--text-primary)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-primary)]" />
          Telemetry
        </span>
        <div className="swiss-hatch-rule flex-1" />
        <span className="text-[11px] text-[var(--text-secondary)]">{activeTrack.title}</span>
      </div>

      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <h2 className="font-display text-2xl sm:text-[32px] font-semibold leading-[1.08] tracking-tight text-[var(--text-primary)] max-w-lg">
          The performance behind your career readiness
        </h2>
        <p className="max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
          Live visibility into weekly study cadence, skill benchmarks, milestone completion, and role alignment.
        </p>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-mat)] p-1.5 sm:p-2">
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--border-subtle)] lg:grid-cols-12">
          {/* LEFT COLUMN */}
          <div className="flex flex-col gap-px bg-[var(--border-subtle)] lg:col-span-4">
            <div className="flex flex-1 flex-col justify-between bg-[var(--bg-surface)] p-5">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-primary)]">
                      Weekly Activity
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">Focused build + study hours</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => logWeeklyHours('TH', 0.5)}
                    title="Log +0.5h focus session"
                    aria-label="Log 0.5 hours to Thursday study activity"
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
                      <pattern id="swissOrangeHatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <rect width="6" height="6" fill="#E87543" />
                        <line x1="0" y1="0" x2="0" y2="6" stroke="#C55628" strokeWidth="1.5" />
                      </pattern>
                      <pattern id="swissNeutralHatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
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
                      {...tooltipProps}
                      formatter={(value) => [`${value} hrs`, 'Logged']}
                    />
                    <Bar
                      dataKey="hours"
                      onClick={(entry) => {
                        const day = (entry as { payload?: { day?: string } })?.payload?.day;
                        if (day) logWeeklyHours(day, 0.5);
                      }}
                      shape={(barProps: unknown) => {
                        const p = barProps as { x?: number; y?: number; width?: number; height?: number; payload?: { isPeak?: boolean } };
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
              <ReadinessArcGauge
                score={readinessScore}
                target={activeTrack.readinessTarget}
                trackColor={neutralBarFill}
              />
            </div>
          </div>

          {/* MIDDLE COLUMN */}
          <div className="flex flex-col gap-px bg-[var(--border-subtle)] lg:col-span-4">
            <div className="bg-[var(--bg-surface)] p-5">
              <div className="mb-6 flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-primary)]">
                    Skill Distribution
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">Core mastery vs role benchmark</p>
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
                          <span className="ml-1 text-[10px] text-[var(--text-secondary)]">/{target}</span>
                        </span>
                      </div>
                      <div className="relative h-[2px] w-full bg-[var(--border-subtle)]">
                        <div
                          className="h-[2.5px] transition-all duration-500"
                          style={{ width: `${skill.currentLevel}%`, backgroundColor: isGap ? '#E87543' : capStroke }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between bg-[var(--bg-surface)] p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-primary)]">
                    Readiness Growth
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">Verified milestone progression</p>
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
                      {...tooltipProps}
                      formatter={(val) => [`${val}%`, 'Readiness']}
                    />
                    <Bar
                      dataKey="score"
                      shape={(barProps: unknown) => {
                        const p = barProps as { x?: number; y?: number; width?: number; height?: number; payload?: { isCurrent?: boolean } };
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

          {/* RIGHT COLUMN */}
          <div className="flex flex-col gap-px bg-[var(--border-subtle)] lg:col-span-4">
            <div className="bg-[var(--bg-surface)] p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--text-primary)]">
                    Opportunity Match
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">Avg alignment across curated roles</p>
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

            <ActivityCadenceMatrix
              matrix={activityMatrix}
              completedCount={completedMilestonesCount}
              totalCount={milestones.length}
              activeColor={capStroke}
              idleColor={neutralBarFill}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
