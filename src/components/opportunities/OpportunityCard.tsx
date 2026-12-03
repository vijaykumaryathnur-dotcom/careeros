import { Bookmark, Check, Clock, Globe, MapPin } from 'lucide-react';
import type { OpportunityItem, OpportunityStage } from '../../types/career';

interface OpportunityCardProps {
  opportunity: OpportunityItem;
  matchPct: number;
  stage: OpportunityStage;
  onToggleSave: () => void;
  onSelect?: () => void;
}

export function OpportunityCard({
  opportunity,
  matchPct,
  stage,
  onToggleSave,
  onSelect,
}: OpportunityCardProps) {
  const isSavedOrActive = stage !== 'none';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--border-strong)]">
      <div>
        {/* Top Row: Monogram + Match & Type Badge + Bookmark (Ref 2a layout) */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] font-display text-xs font-bold tracking-wider text-[var(--text-primary)]">
            {opportunity.monogram}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-primary)] tabular-nums">
              {matchPct}% match
            </span>
            <span className="rounded-full bg-[var(--accent-orange-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-orange)]">
              {opportunity.type}
            </span>
            <button
              type="button"
              onClick={onToggleSave}
              aria-label={isSavedOrActive ? 'Remove saved role' : 'Save role'}
              className={`flex h-7 w-7 items-center justify-center rounded-full border transition-colors ${
                isSavedOrActive
                  ? 'border-[var(--accent-orange)] bg-[var(--accent-orange)] text-[#FCFBF7]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {stage === 'applied' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Bookmark className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Company & Role */}
        <div className="mt-4">
          <p className="text-xs font-medium text-[var(--text-secondary)]">{opportunity.company}</p>
          <button
            type="button"
            onClick={onSelect}
            className="mt-0.5 text-left font-display text-[16px] font-semibold leading-snug text-[var(--text-primary)] hover:text-[var(--accent-orange)]"
          >
            {opportunity.role}
          </button>
        </div>

        {/* Compensation */}
        <p className="mt-3 font-display text-lg font-semibold tracking-tight text-[var(--text-primary)] tabular-nums">
          {opportunity.compensation}
        </p>
      </div>

      {/* Metadata Footer */}
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {opportunity.commitment}
        </span>
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3 w-3" />
          {opportunity.location}
        </span>
        <span className="inline-flex items-center gap-1">
          <Globe className="h-3 w-3" />
          {opportunity.timezone}
        </span>
      </div>
    </article>
  );
}
