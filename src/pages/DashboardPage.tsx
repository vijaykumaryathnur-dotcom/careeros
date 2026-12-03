import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, Sparkles } from 'lucide-react';
import { ContextualAdvisorPanel } from '../components/advisor/ContextualAdvisorPanel';
import { SwissTelemetryGrid } from '../components/charts/SwissTelemetryGrid';
import { DashboardRoadmapSection } from '../components/dashboard/DashboardRoadmapSection';
import { SprintCalendarCard } from '../components/dashboard/SprintCalendarCard';
import { OpportunityCard } from '../components/opportunities/OpportunityCard';
import { MetricInfoTip } from '../components/ui/MetricInfoTip';
import { useCareer } from '../context/careerStore';
import { computeOpportunityMatch, computeSkillGaps } from '../lib/careerMetrics';

/** Primary CareerOS Overview dashboard combining Swiss telemetry, roadmap, opportunities, and AI advisor. */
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

  const activeMilestones = useMemo(
    () =>
      [
        ...milestones.filter((m) => m.status === 'in_progress'),
        ...milestones.filter((m) => m.status === 'pending'),
        ...milestones.filter((m) => m.status === 'completed'),
      ].slice(0, 4),
    [milestones]
  );

  const topGaps = useMemo(() => computeSkillGaps(skills, activeTrack).slice(0, 3), [skills, activeTrack]);

  const recommendedOpps = useMemo(
    () =>
      [...opportunities]
        .map((opp) => ({ opp, match: computeOpportunityMatch(opp, skills, activeTrack.id) }))
        .sort((a, b) => b.match - a.match)
        .slice(0, 3),
    [opportunities, skills, activeTrack.id]
  );

  const inProgressCount = milestones.filter((m) => m.status === 'in_progress').length;
  const remainingCount = milestones.filter((m) => m.status === 'pending').length;
  const showBestFitCallout =
    bestFitTrack.track.id !== activeTrack.id && bestFitTrack.skillFit > skillFitScore;

  return (
    <div className="space-y-6">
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

      <SwissTelemetryGrid />

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <DashboardRoadmapSection
          milestones={activeMilestones}
          topGaps={topGaps}
          onToggleMilestone={toggleMilestoneStatus}
        />
        <SprintCalendarCard
          totalCount={milestones.length}
          inProgressCount={inProgressCount}
          completedCount={completedMilestonesCount}
          remainingCount={remainingCount}
          weeklyHoursTarget={profile.weeklyHoursTarget}
        />
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Recommended Opportunities
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Ranked dynamically by live Skill Intelligence &amp; {activeTrack.title} alignment (demo sample listings)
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
                onToggleSave={() => setOpportunityStage(opp.id, stage === 'none' ? 'saved' : 'none')}
                onSelect={() => navigate('/opportunities')}
              />
            );
          })}
        </div>
      </section>

      <ContextualAdvisorPanel />
    </div>
  );
}
