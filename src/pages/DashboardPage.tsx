import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle, Compass, Disc, Sparkles } from 'lucide-react';
import { ContextualAdvisorPanel } from '../components/advisor/ContextualAdvisorPanel';
import { SwissTelemetryGrid } from '../components/charts/SwissTelemetryGrid';
import { OpportunityCard } from '../components/opportunities/OpportunityCard';
import { MetricInfoTip } from '../components/ui/MetricInfoTip';
import { useCareer } from '../context/CareerContext';
import { computeOpportunityMatch, computeSkillGaps } from '../lib/careerMetrics';

const CALENDAR_DAYS = [
  { d: 1, state: 'idle' }, { d: 2, state: 'done' }, { d: 3, state: 'done' }, { d: 4, state: 'idle' }, { d: 5, state: 'done' }, { d: 6, state: 'idle' }, { d: 7, state: 'idle' },
  { d: 8, state: 'done' }, { d: 9, state: 'done' }, { d: 10, state: 'idle' }, { d: 11, state: 'done' }, { d: 12, state: 'done' }, { d: 13, state: 'idle' }, { d: 14, state: 'idle' },
  { d: 15, state: 'done' }, { d: 16, state: 'idle' }, { d: 17, state: 'milestone' }, { d: 18, state: 'done' }, { d: 19, state: 'active' }, { d: 20, state: 'idle' }, { d: 21, state: 'idle' },
  { d: 22, state: 'idle' }, { d: 23, state: 'idle' }, { d: 24, state: 'milestone' }, { d: 25, state: 'idle' }, { d: 26, state: 'active' }, { d: 27, state: 'idle' }, { d: 28, state: 'idle' },
];

export function DashboardPage() {
  const {
    profile,
    activeTrack,
    bestFitTrack,
    readinessScore,
    skillFitScore,
    milestones,
    toggleMilestoneStatus,
    skills,
    opportunities,
    opportunityStages,
    setOpportunityStage,
    completedMilestonesCount,
  } = useCareer();

  const navigate = useNavigate();

  const activeMilestones = useMemo(() => {
    const ordered = [
      ...milestones.filter((m) => m.status === 'in_progress'),
      ...milestones.filter((m) => m.status === 'pending'),
      ...milestones.filter((m) => m.status === 'completed'),
    ];
    return ordered.slice(0, 4);
  }, [milestones]);

  const topGaps = useMemo(() => computeSkillGaps(skills, activeTrack).slice(0, 3), [skills, activeTrack]);

  const recommendedOpps = useMemo(() => {
    return [...opportunities]
      .map((opp) => ({
        opp,
        match: computeOpportunityMatch(opp, skills, activeTrack.id),
      }))
      .sort((a, b) => b.match - a.match)
      .slice(0, 3);
  }, [opportunities, skills, activeTrack.id]);

  const inProgressCount = milestones.filter((m) => m.status === 'in_progress').length;
  const remainingCount = milestones.filter((m) => m.status === 'pending').length;
  const showBestFitCallout =
    bestFitTrack.track.id !== activeTrack.id && bestFitTrack.skillFit > skillFitScore;

  return (
    <div className="space-y-6">
      {/* 1. Personalized Welcome Header & Direction Summary */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
              {profile.stage}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-orange-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-orange)]">
              <Compass className="h-3 w-3" />
              Direction: {activeTrack.title}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-[30px] font-semibold tracking-tight text-[var(--text-primary)]">
            Welcome back, {profile.fullName.split(' ')[0]}.
          </h1>
          <p className="max-w-2xl text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)]">
            {profile.careerStatement}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-4 py-2.5">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
              <span>Role Readiness</span>
              <MetricInfoTip text="Role Readiness combines Skill Fit (72%) + Roadmap Milestone completion (28%)." />
            </div>
            <p className="font-editorial text-2xl leading-none text-[var(--text-primary)] tabular-nums mt-1">
              {readinessScore}%
              <span className="ml-1.5 font-body text-[11px] text-[var(--text-secondary)]">
                · {skillFitScore}% skill fit
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/roadmap')}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--text-primary)] px-4 text-xs font-semibold text-[var(--bg-surface)] transition-colors hover:bg-[var(--accent-orange)] hover:text-[#FCFBF7]"
          >
            <span>Continue Roadmap</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* Pitch Insight Callout (computed dynamically from live skill fit across tracks) */}
      {showBestFitCallout && (
        <section className="flex flex-col gap-3 rounded-2xl border border-[var(--accent-orange)]/35 bg-[var(--accent-orange-soft)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-orange)] text-[#FCFBF7]">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="font-display text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                Your best-fit role isn&apos;t your current target
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">{bestFitTrack.track.title}</strong> is a{' '}
                <strong className="text-[var(--accent-orange)] tabular-nums">{bestFitTrack.skillFit}%</strong> skill fit
                right now vs <span className="tabular-nums">{skillFitScore}%</span> for {activeTrack.title}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/explorer')}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--text-primary)] px-3.5 text-xs font-semibold text-[var(--bg-surface)] hover:bg-[var(--accent-orange)] hover:text-[#FCFBF7]"
          >
            Compare roles
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      )}

      {/* 2. Reference 1 Inspired Editorial Swiss Telemetry Grid */}
      <SwissTelemetryGrid />

      {/* 3. Asymmetric Mid-Workspace: Learning Roadmap + Skill Gaps | Cadence Calendar & Milestone Summary */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  Active Learning Roadmap
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Toggle milestones to recalculate readiness & skill telemetry live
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
              {activeMilestones.map((m) => (
                <div
                  key={m.id}
                  className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <button
                    type="button"
                    onClick={() => toggleMilestoneStatus(m.id)}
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

        <div className="flex flex-col gap-6 xl:col-span-5">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-secondary)]">
              Roadmap Allocation
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-center">
                <p className="font-editorial text-3xl text-[var(--text-primary)] tabular-nums">
                  {milestones.length}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[var(--text-secondary)]">
                  Total Steps
                </p>
              </div>
              <div className="rounded-xl border border-[var(--accent-orange)]/30 bg-[var(--accent-orange-soft)] p-3 text-center">
                <p className="font-editorial text-3xl text-[var(--accent-orange)] tabular-nums">
                  {inProgressCount}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[var(--text-primary)]">
                  Active Now
                </p>
              </div>
              <div className="rounded-xl border border-[var(--muted-sage)]/40 bg-[var(--muted-sage-soft)] p-3 text-center">
                <p className="font-editorial text-3xl text-[var(--text-primary)] tabular-nums">
                  {completedMilestonesCount}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[var(--text-secondary)]">
                  Completed
                </p>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-[var(--text-secondary)]">
              {remainingCount} milestones queued in Phase 02–03 · Target {profile.weeklyHoursTarget} hrs/week.
            </p>
          </div>

          <div className="flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                December Sprint Cadence
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                Milestone Review · Dec 19
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <span key={d} className="py-1">
                  {d}
                </span>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1.5 text-center text-xs tabular-nums">
              {CALENDAR_DAYS.map((cell) => {
                const style =
                  cell.state === 'active'
                    ? 'bg-[var(--accent-orange)] text-[#FCFBF7] font-semibold'
                    : cell.state === 'milestone'
                    ? 'border border-[var(--accent-orange)] text-[var(--accent-orange)] font-semibold'
                    : cell.state === 'done'
                    ? 'bg-[var(--muted-sage-soft)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)]';
                return (
                  <div
                    key={cell.d}
                    className={`flex h-8 items-center justify-center rounded-full ${style}`}
                  >
                    {cell.d}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Recommended Opportunities */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Recommended Opportunities
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Ranked dynamically by live Skill Intelligence & {activeTrack.title} alignment (demo sample listings)
            </p>
          </div>
          <Link
            to="/opportunities"
            className="text-xs font-medium text-[var(--text-primary)] underline-offset-4 hover:text-[var(--accent-orange)] hover:underline"
          >
            View all opportunities
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {recommendedOpps.map(({ opp, match }) => {
            const stage = opportunityStages[opp.id] ?? 'none';
            return (
              <OpportunityCard
                key={opp.id}
                opportunity={opp}
                matchPct={match}
                stage={stage}
                onToggleSave={() =>
                  setOpportunityStage(opp.id, stage === 'none' ? 'saved' : 'none')
                }
                onSelect={() => navigate('/opportunities')}
              />
            );
          })}
        </div>
      </section>

      {/* 5. Contextual AI Insights Panel */}
      <ContextualAdvisorPanel />
    </div>
  );
}
