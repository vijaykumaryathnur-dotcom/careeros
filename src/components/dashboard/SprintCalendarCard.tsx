const CALENDAR_DAYS = [
  { d: 1, state: 'idle' }, { d: 2, state: 'done' }, { d: 3, state: 'done' }, { d: 4, state: 'idle' }, { d: 5, state: 'done' }, { d: 6, state: 'idle' }, { d: 7, state: 'idle' },
  { d: 8, state: 'done' }, { d: 9, state: 'done' }, { d: 10, state: 'idle' }, { d: 11, state: 'done' }, { d: 12, state: 'done' }, { d: 13, state: 'idle' }, { d: 14, state: 'idle' },
  { d: 15, state: 'done' }, { d: 16, state: 'idle' }, { d: 17, state: 'milestone' }, { d: 18, state: 'done' }, { d: 19, state: 'active' }, { d: 20, state: 'idle' }, { d: 21, state: 'idle' },
  { d: 22, state: 'idle' }, { d: 23, state: 'idle' }, { d: 24, state: 'milestone' }, { d: 25, state: 'idle' }, { d: 26, state: 'active' }, { d: 27, state: 'idle' }, { d: 28, state: 'idle' },
];

interface SprintCalendarCardProps {
  totalCount: number;
  inProgressCount: number;
  completedCount: number;
  remainingCount: number;
  weeklyHoursTarget: number;
}

/**
 * Right-rail roadmap allocation summary and monthly sprint cadence calendar.
 */
export function SprintCalendarCard({
  totalCount,
  inProgressCount,
  completedCount,
  remainingCount,
  weeklyHoursTarget,
}: SprintCalendarCardProps) {
  return (
    <div className="flex flex-col gap-6 xl:col-span-5">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text-secondary)]">
          Roadmap Allocation
        </p>
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-center">
            <p className="font-editorial text-3xl text-[var(--text-primary)] tabular-nums">{totalCount}</p>
            <p className="mt-1 text-[11px] font-medium text-[var(--text-secondary)]">Total Steps</p>
          </div>
          <div className="rounded-xl border border-[var(--accent-orange)]/30 bg-[var(--accent-orange-soft)] p-3 text-center">
            <p className="font-editorial text-3xl text-[var(--accent-orange)] tabular-nums">{inProgressCount}</p>
            <p className="mt-1 text-[11px] font-medium text-[var(--text-primary)]">Active Now</p>
          </div>
          <div className="rounded-xl border border-[var(--muted-sage)]/40 bg-[var(--muted-sage-soft)] p-3 text-center">
            <p className="font-editorial text-3xl text-[var(--text-primary)] tabular-nums">{completedCount}</p>
            <p className="mt-1 text-[11px] font-medium text-[var(--text-secondary)]">Completed</p>
          </div>
        </div>
        <p className="mt-3 text-[11px] text-[var(--text-secondary)]">
          {remainingCount} milestones queued in Phase 02–03 · Target {weeklyHoursTarget} hrs/week.
        </p>
      </div>

      <div className="flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--text-primary)]">December Sprint Cadence</span>
          <span className="text-[11px] text-[var(--text-secondary)]">Milestone Review · Dec 19</span>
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
              <div key={cell.d} className={`flex h-8 items-center justify-center rounded-full ${style}`}>
                {cell.d}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
