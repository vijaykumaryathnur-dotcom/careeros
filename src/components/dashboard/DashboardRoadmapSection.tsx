import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, Disc } from 'lucide-react';
import type { EvaluatedSkill } from '../../lib/careerMetrics';
import type { RoadmapMilestone } from '../../types/career';

interface DashboardRoadmapSectionProps {
  milestones: RoadmapMilestone[];
  topGaps: EvaluatedSkill[];
  onToggleMilestone: (id: string) => void;
}

/**
 * Active roadmap checklist paired with the top-3 skill gap diagnostics on DashboardPage.
 */
export function DashboardRoadmapSection({
  milestones,
  topGaps,
  onToggleMilestone,
}: DashboardRoadmapSectionProps) {
  return (
    <div className="space-y-6 xl:col-span-7">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Active Learning Roadmap
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Toggle milestones to recalculate readiness &amp; skill telemetry live
            </p>
          </div>
          <Link
            to="/roadmap"
            className="text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-orange)]"
          >
            View full roadmap →
          </Link>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {milestones.map((m) => (
            <div key={m.id} className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1">
              <button
                type="button"
                onClick={() => onToggleMilestone(m.id)}
                className="mt-0.5 shrink-0 text-[var(--text-secondary)] hover:text-[var(--accent-orange)]"
                aria-label={`Toggle ${m.title}`}
              >
                {m.status === 'completed' ? (
                  <CheckCircle2 className="h-4.5 w-4.5 text-[var(--muted-sage)]" />
                ) : m.status === 'in_progress' ? (
                  <Disc className="h-4.5 w-4.5 text-[var(--accent-orange)]" />
                ) : (
                  <Circle className="h-4.5 w-4.5" />
                )}
              </button>

              <div className="min-w-0 flex-1">
                <span
                  className={`text-[13px] font-medium ${
                    m.status === 'completed'
                      ? 'line-through text-[var(--text-secondary)]'
                      : 'text-[var(--text-primary)]'
                  }`}
                >
                  {m.title}
                </span>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                  {m.skillDomain} · {m.estimatedHours}h · {m.dueLabel}
                </p>
              </div>

              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                  m.status === 'completed'
                    ? 'bg-[var(--muted-sage-soft)] text-[var(--text-primary)]'
                    : m.status === 'in_progress'
                    ? 'bg-[var(--accent-orange-soft)] text-[var(--accent-orange)]'
                    : 'bg-[var(--bg-inset)] text-[var(--text-secondary)]'
                }`}
              >
                {m.status.replace('_', ' ')}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Priority Skill Gap Analysis
          </h3>
          <Link
            to="/skills"
            className="text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-orange)]"
          >
            Open Skill Matrix →
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {topGaps.map((gap) => (
            <div
              key={gap.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-3.5"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.11em] text-[var(--text-secondary)]">
                {gap.domain}
              </p>
              <p className="mt-1 text-xs font-semibold text-[var(--text-primary)] line-clamp-1">
                {gap.name}
              </p>
              <div className="mt-2.5 flex items-baseline justify-between">
                <span className="font-editorial text-2xl text-[var(--text-primary)] tabular-nums">
                  {gap.currentLevel}%
                </span>
                <span className="text-[11px] font-semibold text-[var(--accent-orange)] tabular-nums">
                  -{gap.gap} pts to {gap.effectiveTarget}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
