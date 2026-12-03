import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useCareer } from '../context/careerStore';

const STAGES = [
  '2nd Year Undergraduate · CS / Engineering',
  'Final Year B.Tech · Computer Science',
  'Recent Graduate · Early-Career Engineer',
  'Self-Taught / Career Switcher',
];

export function OnboardingPage() {
  const { profile, tracks, skills, updateProfile, selectTargetTrack, updateSkillLevel } = useCareer();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState(profile.fullName);
  const [stage, setStage] = useState(profile.stage);
  const [targetRoleId, setTargetRoleId] = useState(profile.targetRoleId);
  const [weeklyHours, setWeeklyHours] = useState(profile.weeklyHoursTarget);
  const [statement, setStatement] = useState(profile.careerStatement);

  const handleFinish = () => {
    selectTargetTrack(targetRoleId);
    updateProfile({
      fullName: fullName.trim() || profile.fullName,
      stage,
      targetRoleId,
      weeklyHoursTarget: weeklyHours,
      careerStatement: statement,
      onboardingCompleted: true,
    });
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] px-4 py-8 text-[var(--text-primary)] sm:px-6">
      <div className="mx-auto max-w-3xl rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10">
        {/* Progress Header */}
        <div className="mb-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            ← Back to Overview
          </button>
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-orange)] tabular-nums">
            Step {step} of 3
          </span>
        </div>

        <div className="mb-8 grid grid-cols-3 gap-2">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-1 rounded-full ${
                idx <= step ? 'bg-[var(--accent-orange)]' : 'bg-[var(--border-subtle)]'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h1 className="font-display text-2xl font-semibold">Student Identity & Stage</h1>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Calibrate your baseline profile and weekly learning capacity.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="onboard-fullname" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Full Name
                </label>
                <input
                  id="onboard-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3.5 text-xs focus:border-[var(--accent-orange)] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="onboard-hours" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Weekly Study Budget ({weeklyHours} hrs/wk)
                </label>
                <input
                  id="onboard-hours"
                  type="range"
                  min={5}
                  max={35}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className="mt-2 w-full accent-[#E87543]"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Academic / Career Stage
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {STAGES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setStage(option)}
                    className={`rounded-xl border px-3.5 py-3 text-left text-xs font-medium transition-colors ${
                      stage === option
                        ? 'border-[var(--accent-orange)] bg-[var(--accent-orange-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h1 className="font-display text-2xl font-semibold">Select Target Career Track</h1>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Your readiness bar, skill gap targets, and role matching adapt immediately to this choice.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {tracks.map((track) => {
                const selected = track.id === targetRoleId;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => setTargetRoleId(track.id)}
                    className={`rounded-xl border p-4 text-left transition-colors ${
                      selected
                        ? 'border-[var(--accent-orange)] bg-[var(--accent-orange-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        {track.category}
                      </span>
                      {selected && <Check className="h-4 w-4 text-[var(--accent-orange)]" />}
                    </div>
                    <p className="mt-1 font-display text-sm font-semibold">{track.title}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {track.summary}
                    </p>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Personal Direction Statement
              </label>
              <textarea
                rows={2}
                value={statement}
                onChange={(e) => setStatement(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-3 text-xs focus:border-[var(--accent-orange)] focus:outline-none"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h1 className="font-display text-2xl font-semibold">Baseline Skill Calibration</h1>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Adjust your honest current confidence across core engineering pillars.
              </p>
            </div>

            <div className="space-y-3.5">
              {skills.slice(0, 5).map((skill) => (
                <div
                  key={skill.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 p-3.5"
                >
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium">{skill.name}</span>
                    <span className="font-editorial text-xl tabular-nums">{skill.currentLevel}%</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={98}
                    value={skill.currentLevel}
                    onChange={(e) => updateSkillLevel(skill.id, Number(e.target.value))}
                    className="w-full accent-[#E87543]"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="mt-8 flex items-center justify-between border-t border-[var(--border-subtle)] pt-5">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-4 text-xs font-medium disabled:opacity-35"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Previous
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => ((s + 1) as 1 | 2 | 3))}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--text-primary)] px-5 text-xs font-semibold text-[var(--bg-surface)] hover:bg-[var(--accent-orange)] hover:text-[#FCFBF7]"
            >
              Continue
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--accent-orange)] px-5 text-xs font-semibold text-[#FCFBF7]"
            >
              Apply Calibration & Open Dashboard
              <Check className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
