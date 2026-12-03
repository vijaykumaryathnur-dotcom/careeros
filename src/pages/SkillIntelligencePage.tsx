import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MetricInfoTip } from '../components/ui/MetricInfoTip';
import { useCareer } from '../context/CareerContext';
import { computeSkillGaps } from '../lib/careerMetrics';

const DOMAINS = [
  'All',
  'AI & Evaluation',
  'Systems & Infra',
  'Product Engineering',
  'Architecture & Craft',
] as const;

function SwissSkillBar(props: {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  fill?: string;
  hatched?: boolean;
  capColor?: string;
}) {
  const { x = 0, y = 0, width = 0, height = 0, fill = '#D5CCB9', hatched = false, capColor = '#24231F' } = props;
  if (height <= 0 || width <= 0) return null;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={hatched ? 'url(#skillOrangeHatch)' : fill}
      />
      <line x1={x} y1={y} x2={x + width} y2={y} stroke={capColor} strokeWidth={1.5} />
    </g>
  );
}

export function SkillIntelligencePage() {
  const { skills, activeTrack, updateSkillLevel, theme, skillFitScore, readinessScore } = useCareer();
  const [selectedDomain, setSelectedDomain] = useState<(typeof DOMAINS)[number]>('All');

  const gaps = useMemo(() => computeSkillGaps(skills, activeTrack), [skills, activeTrack]);

  const filtered = useMemo(
    () => (selectedDomain === 'All' ? gaps : gaps.filter((s) => s.domain === selectedDomain)),
    [gaps, selectedDomain]
  );

  // Canonical skill names used consistently across chart axes, tooltips, cards, and Advisor
  const chartData = useMemo(
    () =>
      gaps.map((g) => ({
        name: g.name,
        current: g.currentLevel,
        target: g.effectiveTarget,
      })),
    [gaps]
  );

  const axisColor = theme === 'dark' ? '#9C968B' : '#77736B';
  const capStroke = theme === 'dark' ? '#F4F0E8' : '#24231F';
  const targetBarFill = theme === 'dark' ? '#2F2E2A' : '#D5CCB9';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-orange)]">
            Proficiency & Gap Diagnostics
          </span>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold">
            Skill Intelligence
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Benchmarked against {activeTrack.title}. Scrub any skill bar below to update Skill Fit & Readiness live.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <span>Skill Fit</span>
              <MetricInfoTip text="Pure proficiency alignment against target skill bars (skills only)." />
            </div>
            <p className="font-editorial text-2xl leading-none tabular-nums mt-0.5">{skillFitScore}%</p>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <span>Readiness</span>
              <MetricInfoTip
                align="right"
                text="Role Readiness combines Skill Fit (72%) + Roadmap Milestone completion (28%)."
              />
            </div>
            <p className="font-editorial text-2xl leading-none text-[var(--accent-orange)] tabular-nums mt-0.5">
              {readinessScore}%
            </p>
          </div>
        </div>
      </div>

      {/* Clean single-row segmented filter bar */}
      <div className="flex flex-wrap gap-1.5">
        {DOMAINS.map((domain) => (
          <button
            key={domain}
            type="button"
            onClick={() => setSelectedDomain(domain)}
            className={`rounded-full px-3.5 py-1.5 text-[11px] font-medium transition-colors ${
              selectedDomain === domain
                ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {domain}
          </button>
        ))}
      </div>

      {/* Comparative Swiss Bar Chart — Tooltip anchored cleanly above bars */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold">Current vs Target Benchmark</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Hatched orange bars show active proficiency; muted stone bars show {activeTrack.title} target bar
            </p>
          </div>
        </div>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 56, right: 12, left: -16, bottom: 16 }}
              barGap={3}
            >
              <defs>
                <pattern
                  id="skillOrangeHatch"
                  width="6"
                  height="6"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <rect width="6" height="6" fill="#E87543" />
                  <line x1="0" y1="0" x2="0" y2="6" stroke="#C55628" strokeWidth="1.4" />
                </pattern>
              </defs>
              <XAxis
                dataKey="name"
                interval={0}
                tick={{ fill: axisColor, fontSize: 10, fontWeight: 500 }}
                axisLine={{ stroke: capStroke, strokeWidth: 1.2 }}
                tickLine={false}
                dy={6}
              />
              <YAxis domain={[0, 100]} tick={{ fill: axisColor, fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip
                cursor={{ fill: 'rgba(232,117,67,0.08)' }}
                position={{ y: 0 }}
                allowEscapeViewBox={{ x: false, y: false }}
                wrapperStyle={{ pointerEvents: 'none', zIndex: 25 }}
                contentStyle={{
                  backgroundColor: theme === 'dark' ? '#151515' : '#FCFBF7',
                  borderColor: theme === 'dark' ? '#3E3C37' : '#C9BDA8',
                  borderRadius: '8px',
                  fontSize: '11px',
                  padding: '6px 10px',
                  color: theme === 'dark' ? '#F4F0E8' : '#24231F',
                }}
                itemStyle={{
                  color: theme === 'dark' ? '#F4F0E8' : '#24231F',
                  padding: 0,
                }}
                labelStyle={{
                  color: theme === 'dark' ? '#9C968B' : '#77736B',
                  fontWeight: 600,
                  marginBottom: '2px',
                }}
              />
              <Bar
                dataKey="current"
                name="Current %"
                shape={(p: unknown) => {
                  const bar = p as { x?: number; y?: number; width?: number; height?: number };
                  return (
                    <SwissSkillBar
                      x={bar.x}
                      y={bar.y}
                      width={bar.width}
                      height={bar.height}
                      hatched
                      capColor={capStroke}
                    />
                  );
                }}
              />
              <Bar
                dataKey="target"
                name="Role Bar %"
                shape={(p: unknown) => {
                  const bar = p as { x?: number; y?: number; width?: number; height?: number };
                  return (
                    <SwissSkillBar
                      x={bar.x}
                      y={bar.y}
                      width={bar.width}
                      height={bar.height}
                      fill={targetBarFill}
                      capColor={capStroke}
                    />
                  );
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Interactive Apple-Hairline Precision Scrubbers */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((skill) => (
          <div
            key={skill.id}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                  {skill.domain}
                </span>
                <h3 className="mt-1 font-display text-sm font-semibold">{skill.name}</h3>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                  skill.gap > 15
                    ? 'bg-[var(--accent-orange-soft)] text-[var(--accent-orange)]'
                    : skill.gap === 0
                    ? 'bg-[var(--muted-sage-soft)] text-[var(--text-primary)]'
                    : 'bg-[var(--bg-inset)] text-[var(--text-secondary)]'
                }`}
              >
                {skill.gap === 0 ? 'Benchmark Met' : `-${skill.gap} pts gap`}
              </span>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <span className="font-editorial text-3xl tabular-nums">{skill.currentLevel}%</span>
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                Target {skill.effectiveTarget}% · +{skill.weeklyDelta}% this week
              </span>
            </div>

            <div className="relative mt-4 flex h-6 items-center">
              <div className="h-[3px] w-full rounded-full bg-[var(--border-subtle)]" />
              <div
                className="pointer-events-none absolute left-0 h-[3px] rounded-full bg-[var(--accent-orange)] transition-all duration-75"
                style={{ width: `${skill.currentLevel}%` }}
              />
              <div
                className="pointer-events-none absolute top-1 h-4 w-[1.5px] bg-[var(--text-primary)]/45"
                style={{ left: `${skill.effectiveTarget}%` }}
                title={`Target ${skill.effectiveTarget}%`}
              />
              <div
                className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 rounded-full border-2 border-[var(--bg-surface)] bg-[var(--accent-orange)] shadow-sm transition-all duration-75"
                style={{ left: `${skill.currentLevel}%` }}
              />
              <input
                type="range"
                min={0}
                max={100}
                value={skill.currentLevel}
                onChange={(e) => updateSkillLevel(skill.id, Number(e.target.value))}
                aria-label={`Adjust ${skill.name} proficiency`}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
