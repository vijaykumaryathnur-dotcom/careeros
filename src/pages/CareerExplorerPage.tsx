import { useMemo, useState } from 'react';
import { Check, Compass, TrendingUp } from 'lucide-react';
import { MetricInfoTip } from '../components/ui/MetricInfoTip';
import { useCareer } from '../context/careerStore';
import { computeReadinessScore, computeSkillGaps, computeTrackSkillFit } from '../lib/careerMetrics';

export function CareerExplorerPage() {
  const { tracks, activeTrack, selectTargetTrack, skills, milestones, bestFitTrack } = useCareer();
  const [inspectedId, setInspectedId] = useState(activeTrack.id);

  const inspectedTrack = tracks.find((t) => t.id === inspectedId) ?? activeTrack;

  const trackMetricsMap = useMemo(() => {
    const map: Record<string, { skillFit: number; readiness: number }> = {};
    tracks.forEach((track) => {
      map[track.id] = {
        skillFit: computeTrackSkillFit(skills, track),
        readiness: computeReadinessScore(skills, track, milestones),
      };
    });
    return map;
  }, [tracks, skills, milestones]);

  const inspectedGaps = useMemo(
    () => computeSkillGaps(skills, inspectedTrack),
    [skills, inspectedTrack]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-orange)]">
            Role Benchmarking
          </span>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold">Career Explorer</h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Compare live Skill Fit and Role Readiness across tracks and switch your active target.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] text-[var(--text-secondary)]">
          <span>Skill Fit vs Readiness</span>
          <MetricInfoTip
            align="right"
            text="Skill Fit measures proficiency vs role benchmarks (skills only). Role Readiness blends Skill Fit (72%) + Roadmap Milestones (28%)."
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {tracks.map((track) => {
          const isActive = track.id === activeTrack.id;
          const isInspected = track.id === inspectedTrack.id;
          const isBestFit = track.id === bestFitTrack.track.id;
          const metrics = trackMetricsMap[track.id] ?? { skillFit: 70, readiness: 65 };

          return (
            <div
              key={track.id}
              role="button"
              tabIndex={0}
              aria-pressed={isInspected}
              onClick={() => setInspectedId(track.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setInspectedId(track.id);
                }
              }}
              className={`cursor-pointer rounded-2xl border p-5 transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent-orange)] ${
                isInspected
                  ? 'border-[var(--accent-orange)] bg-[var(--bg-surface)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {track.category}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-orange)]">
                  <TrendingUp className="h-3 w-3" />
                  {track.marketDemandDelta}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold">{track.title}</h2>
                {isBestFit && (
                  <span className="shrink-0 rounded-full bg-[var(--accent-orange-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-orange)]">
                    Best Fit
                  </span>
                )}
              </div>

              <div className="mt-2 flex items-baseline gap-2">
                <p className="font-editorial text-4xl leading-none tabular-nums">
                  {metrics.skillFit}%
                </p>
                <span className="text-xs text-[var(--text-secondary)]">
                  skill fit · {metrics.readiness}% readiness
                </span>
              </div>

              <p className="mt-3 text-xs text-[var(--text-secondary)]">{track.compensationRange}</p>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  selectTargetTrack(track.id);
                }}
                className={`mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[var(--muted-sage-soft)] text-[var(--text-primary)]'
                    : 'bg-[var(--text-primary)] text-[var(--bg-surface)] hover:bg-[var(--accent-orange)] hover:text-[#FCFBF7]'
                }`}
              >
                {isActive ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Active Target
                  </>
                ) : (
                  <>
                    <Compass className="h-3.5 w-3.5" /> Set as Target
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Track Benchmark Breakdown */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold">
              {inspectedTrack.title} — Required Skill Benchmarks
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">{inspectedTrack.summary}</p>
          </div>
          <span className="rounded-full border border-[var(--border-subtle)] px-3 py-1 text-xs font-medium tabular-nums">
            Target Readiness Bar: {inspectedTrack.readinessTarget}%
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {inspectedGaps.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-3.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">{item.name}</span>
                <span className="tabular-nums text-[var(--text-secondary)]">
                  You: <strong className="text-[var(--text-primary)]">{item.currentLevel}%</strong> · Bar:{' '}
                  {item.effectiveTarget}%
                </span>
              </div>
              <div className="relative mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${item.currentLevel}%`,
                    backgroundColor: item.gap > 12 ? '#E87543' : 'var(--text-primary)',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
