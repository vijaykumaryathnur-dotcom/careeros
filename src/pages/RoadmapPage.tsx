import { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Disc, Plus } from 'lucide-react';
import { MetricInfoTip } from '../components/ui/MetricInfoTip';
import { useCareer } from '../context/CareerContext';
import type { MilestoneStatus } from '../types/career';

export function RoadmapPage() {
  const {
    milestones,
    toggleMilestoneStatus,
    addMilestone,
    skills,
    readinessScore,
    skillFitScore,
    completedMilestonesCount,
  } = useCareer();

  const [filter, setFilter] = useState<'all' | MilestoneStatus>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [skillId, setSkillId] = useState(skills[0]?.id ?? 'eval-pipelines');
  const [hours, setHours] = useState(6);

  const phases = useMemo(() => {
    const filtered =
      filter === 'all' ? milestones : milestones.filter((m) => m.status === filter);
    return [1, 2, 3].map((phaseNum) => ({
      phaseNum,
      title:
        phaseNum === 1
          ? 'Phase 01 · Systems Foundation'
          : phaseNum === 2
          ? 'Phase 02 · Evaluation & Reliability'
          : 'Phase 03 · Production Proof & Hiring',
      items: filtered.filter((m) => m.phase === phaseNum),
    }));
  }, [milestones, filter]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const chosenSkill = skills.find((s) => s.id === skillId) ?? skills[0];
    addMilestone({
      phase: 2,
      phaseTitle: 'Phase 02 · Evaluation & Reliability',
      title: title.trim(),
      description: description.trim() || 'Custom learning sprint milestone.',
      skillId: chosenSkill.id,
      skillDomain: chosenSkill.domain,
      estimatedHours: hours,
      dueLabel: 'Custom Sprint',
      status: 'pending',
    });
    setTitle('');
    setDescription('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-orange)]">
            Execution Plan
          </span>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold">My Roadmap</h1>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <span>
              {completedMilestonesCount} of {milestones.length} milestones completed · Role Readiness{' '}
              <strong className="text-[var(--text-primary)] tabular-nums">{readinessScore}%</strong>{' '}
              <span className="tabular-nums">({skillFitScore}% Skill Fit)</span>
            </span>
            <MetricInfoTip text="Role Readiness combines Skill Fit (72%) + Roadmap Milestone completion (28%)." />
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'in_progress', 'pending', 'completed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-medium capitalize transition-colors ${
                filter === status
                  ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              {status.replace('_', ' ')}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-orange)] px-3.5 py-1.5 text-[11px] font-semibold text-[#FCFBF7]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Milestone
          </button>
        </div>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--accent-orange)]/40 bg-[var(--bg-surface)] p-5 sm:grid-cols-12"
        >
          <input
            type="text"
            required
            placeholder="Milestone title (e.g. Benchmark streaming latency)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3 text-xs sm:col-span-5 focus:border-[var(--accent-orange)] focus:outline-none"
          />
          <select
            value={skillId}
            onChange={(e) => setSkillId(e.target.value)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3 text-xs sm:col-span-3"
          >
            {skills.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1}
            max={40}
            value={hours}
            onChange={(e) => setHours(Number(e.target.value))}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3 text-xs sm:col-span-2"
          />
          <button
            type="submit"
            className="h-10 rounded-xl bg-[var(--text-primary)] text-xs font-semibold text-[var(--bg-surface)] sm:col-span-2"
          >
            Save Step
          </button>
          <input
            type="text"
            placeholder="Short outcome description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3 text-xs sm:col-span-12 focus:border-[var(--accent-orange)] focus:outline-none"
          />
        </form>
      )}

      <div className="space-y-5">
        {phases.map((phase) => (
          <section
            key={phase.phaseNum}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="font-display text-sm font-semibold">{phase.title}</h2>
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                {phase.items.filter((i) => i.status === 'completed').length}/{phase.items.length} done
              </span>
            </div>

            {phase.items.length === 0 ? (
              <p className="py-3 text-xs text-[var(--text-secondary)]">
                No milestones match this filter in Phase 0{phase.phaseNum}.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {phase.items.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleMilestoneStatus(m.id)}
                        className="mt-0.5 shrink-0 text-[var(--text-secondary)] hover:text-[var(--accent-orange)]"
                        aria-label={`Cycle status for ${m.title}`}
                      >
                        {m.status === 'completed' ? (
                          <CheckCircle2 className="h-5 w-5 text-[var(--muted-sage)]" />
                        ) : m.status === 'in_progress' ? (
                          <Disc className="h-5 w-5 text-[var(--accent-orange)]" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            m.status === 'completed'
                              ? 'line-through text-[var(--text-secondary)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {m.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{m.description}</p>
                        <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                          {m.skillDomain} · {m.estimatedHours} hrs · {m.dueLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 pl-8 sm:pl-0">
                      {(['pending', 'in_progress', 'completed'] as MilestoneStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => toggleMilestoneStatus(m.id, st)}
                          className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide transition-colors ${
                            m.status === st
                              ? st === 'completed'
                                ? 'bg-[var(--muted-sage-soft)] text-[var(--text-primary)]'
                                : st === 'in_progress'
                                ? 'bg-[var(--accent-orange-soft)] text-[var(--accent-orange)]'
                                : 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                              : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {st.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
