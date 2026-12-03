import { useMemo, useState } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Check, Edit3 } from 'lucide-react';
import { MetricInfoTip } from '../components/ui/MetricInfoTip';
import { useCareer } from '../context/CareerContext';
import { computeUserDnaAxes } from '../lib/careerMetrics';

export function CareerDnaPage() {
  const { profile, skills, activeTrack, theme, updateProfile, readinessScore, skillFitScore } = useCareer();
  const [editingStatement, setEditingStatement] = useState(false);
  const [draftStatement, setDraftStatement] = useState(profile.careerStatement);

  const radarData = useMemo(() => {
    const userAxes = computeUserDnaAxes(skills, profile);
    return [
      { axis: 'Systems', user: userAxes.systems, target: activeTrack.dnaWeights.systems },
      { axis: 'Research', user: userAxes.research, target: activeTrack.dnaWeights.research },
      { axis: 'Product', user: userAxes.product, target: activeTrack.dnaWeights.product },
      { axis: 'Craft', user: userAxes.craft, target: activeTrack.dnaWeights.craft },
      { axis: 'Leadership', user: userAxes.leadership, target: activeTrack.dnaWeights.leadership },
    ];
  }, [skills, profile, activeTrack]);

  const handleSaveStatement = () => {
    updateProfile({ careerStatement: draftStatement });
    setEditingStatement(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-orange)]">
            Cognitive & Engineering Profile
          </span>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold">Career DNA</h1>
        </div>
        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
          Archetype: <strong className="text-[var(--text-primary)]">{profile.archetype}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Radar Footprint */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-6">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h2 className="font-display text-base font-semibold">Role DNA Overlay</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Live skills & work-mode profile vs {activeTrack.title} ({skillFitScore}% Skill Fit)
              </p>
            </div>
            <div className="text-right">
              <span className="font-editorial text-3xl text-[var(--text-primary)] tabular-nums">
                {readinessScore}%
              </span>
              <div className="flex items-center justify-end gap-1 text-[10px] text-[var(--text-secondary)]">
                <span>Readiness</span>
                <MetricInfoTip text="Role Readiness combines Skill Fit (72%) + Roadmap Milestone completion (28%)." />
              </div>
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="74%">
                <PolarGrid stroke={theme === 'dark' ? '#3E3C37' : '#D5CCB9'} />
                <PolarAngleAxis
                  dataKey="axis"
                  tick={{ fill: theme === 'dark' ? '#9C968B' : '#77736B', fontSize: 11 }}
                />
                <Tooltip
                  wrapperStyle={{ pointerEvents: 'none' }}
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#151515' : '#FCFBF7',
                    borderColor: theme === 'dark' ? '#3E3C37' : '#C9BDA8',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: theme === 'dark' ? '#F4F0E8' : '#24231F',
                  }}
                  itemStyle={{
                    color: theme === 'dark' ? '#F4F0E8' : '#24231F',
                  }}
                  labelStyle={{
                    color: theme === 'dark' ? '#9C968B' : '#77736B',
                    fontWeight: 600,
                  }}
                />
                <Radar
                  name={activeTrack.title}
                  dataKey="target"
                  stroke="#A3AA94"
                  fill="#A3AA94"
                  fillOpacity={0.22}
                />
                <Radar
                  name={profile.fullName}
                  dataKey="user"
                  stroke="#E87543"
                  fill="#E87543"
                  fillOpacity={0.28}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Work Mode Calibration & Statement */}
        <div className="space-y-6 lg:col-span-6">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold">Career Direction Statement</h2>
              {!editingStatement ? (
                <button
                  type="button"
                  onClick={() => setEditingStatement(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-orange)]"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSaveStatement}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-orange)]"
                >
                  <Check className="h-3.5 w-3.5" /> Save
                </button>
              )}
            </div>

            {editingStatement ? (
              <textarea
                rows={3}
                value={draftStatement}
                onChange={(e) => setDraftStatement(e.target.value)}
                className="mt-3 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-3 text-xs leading-relaxed focus:border-[var(--accent-orange)] focus:outline-none"
              />
            ) : (
              <p className="mt-3 font-editorial text-2xl leading-snug text-[var(--text-primary)]">
                “{profile.careerStatement}”
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h2 className="font-display text-base font-semibold">Operating Mode Split</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Adjust how you balance hands-on implementation vs research & reading.
            </p>

            <div className="mt-4 space-y-3">
              <div className="flex justify-between text-xs font-medium">
                <span>Deep Build ({profile.workModes.deepBuildPct}%)</span>
                <span>Applied Research ({profile.workModes.appliedResearchPct}%)</span>
              </div>
              <input
                type="range"
                min={30}
                max={90}
                value={profile.workModes.deepBuildPct}
                onChange={(e) => {
                  const deep = Number(e.target.value);
                  updateProfile({
                    workModes: { deepBuildPct: deep, appliedResearchPct: 100 - deep },
                  });
                }}
                className="w-full accent-[#E87543]"
              />
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2.5 border-t border-[var(--border-subtle)] pt-4">
              {activeTrack.corePillars.map((pillar) => (
                <div
                  key={pillar}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-3 text-[11px] font-medium"
                >
                  {pillar}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
