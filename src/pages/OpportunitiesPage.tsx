import { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { OpportunityCard } from '../components/opportunities/OpportunityCard';
import { useCareer } from '../context/careerStore';
import { computeOpportunityMatch } from '../lib/careerMetrics';
import type { OpportunityItem } from '../types/career';

export function OpportunitiesPage() {
  const { opportunities, skills, activeTrack, opportunityStages, setOpportunityStage } = useCareer();
  const [filter, setFilter] = useState<'all' | 'saved' | 'applied'>('all');
  const [selectedOpp, setSelectedOpp] = useState<OpportunityItem | null>(null);

  const ranked = useMemo(() => {
    return opportunities
      .map((opp) => ({
        opp,
        match: computeOpportunityMatch(opp, skills, activeTrack.id),
        stage: opportunityStages[opp.id] ?? 'none',
      }))
      .filter((item) => {
        if (filter === 'saved') return item.stage === 'saved';
        if (filter === 'applied') return item.stage === 'applied';
        return true;
      })
      .sort((a, b) => b.match - a.match);
  }, [opportunities, skills, activeTrack.id, opportunityStages, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-orange)]">
            Curated Role Feed · Sample Demo Listings
          </span>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold">
            Opportunity Discovery
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Sample listings for demo purposes — match scores compute live from your Skill Intelligence.
          </p>
        </div>

        <div className="flex gap-1.5">
          {(['all', 'saved', 'applied'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize ${
                filter === tab
                  ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {ranked.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No {filter} opportunities yet
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Bookmark or apply to roles from the All tab to track them here.
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="mt-4 inline-flex h-9 items-center rounded-xl bg-[var(--text-primary)] px-4 text-xs font-semibold text-[var(--bg-surface)] hover:bg-[var(--accent-orange)] hover:text-[#FCFBF7]"
          >
            Show all sample roles
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ranked.map(({ opp, match, stage }) => (
            <OpportunityCard
              key={opp.id}
              opportunity={opp}
              matchPct={match}
              stage={stage}
              onToggleSave={() =>
                setOpportunityStage(opp.id, stage === 'none' ? 'saved' : 'none')
              }
              onSelect={() => setSelectedOpp(opp)}
            />
          ))}
        </div>
      )}

      {/* Role Match Inspection Panel */}
      {selectedOpp && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedOpp.company} ${selectedOpp.role} details`}
        >
          <div className="flex h-full w-full max-w-md flex-col justify-between border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 overflow-y-auto">
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-orange)]">
                    {selectedOpp.company} · {selectedOpp.type}
                  </span>
                  <h2 className="mt-1 font-display text-xl font-semibold">{selectedOpp.role}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOpp(null)}
                  className="rounded-lg border border-[var(--border-subtle)] p-1.5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3 font-editorial text-3xl tabular-nums">
                {computeOpportunityMatch(selectedOpp, skills, activeTrack.id)}% Role Match
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {selectedOpp.summary}
              </p>

              <div className="mt-6 space-y-3 border-t border-[var(--border-subtle)] pt-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Required Skill Breakdown
                </p>
                {selectedOpp.requiredSkillIds.map((id) => {
                  const sk = skills.find((s) => s.id === id);
                  if (!sk) return null;
                  return (
                    <div key={id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-3">
                      <div className="flex justify-between text-xs font-medium">
                        <span>{sk.name}</span>
                        <span className="tabular-nums">{sk.currentLevel}%</span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-[var(--border-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-orange)]"
                          style={{ width: `${sk.currentLevel}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex gap-2 border-t border-[var(--border-subtle)] pt-4">
              <button
                type="button"
                onClick={() => setOpportunityStage(selectedOpp.id, 'saved')}
                className="h-10 flex-1 rounded-xl border border-[var(--border-strong)] text-xs font-semibold"
              >
                Save Role
              </button>
              <button
                type="button"
                onClick={() => setOpportunityStage(selectedOpp.id, 'applied')}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-orange)] text-xs font-semibold text-[#FCFBF7]"
              >
                <Check className="h-3.5 w-3.5" />
                Mark Applied
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
