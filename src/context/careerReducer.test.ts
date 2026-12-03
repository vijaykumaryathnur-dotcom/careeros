import { describe, expect, it } from 'vitest';
import { careerReducer } from './careerReducer';
import { createFreshDemoState } from './persistence';

describe('careerReducer state transitions', () => {
  it('updates skill proficiency within clamped bounds', () => {
    const initial = createFreshDemoState();
    const updated = careerReducer(initial, { type: 'UPDATE_SKILL', skillId: 'eval-pipelines', level: 120 });
    expect(updated.skills.find((s) => s.id === 'eval-pipelines')?.currentLevel).toBe(100);

    const lower = careerReducer(updated, { type: 'UPDATE_SKILL', skillId: 'eval-pipelines', level: -10 });
    expect(lower.skills.find((s) => s.id === 'eval-pipelines')?.currentLevel).toBe(0);
  });

  it('cycles milestone status and adjusts linked skill mastery', () => {
    const initial = createFreshDemoState();
    const beforeSkill = initial.skills.find((s) => s.id === 'eval-pipelines')!.currentLevel;

    const completed = careerReducer(initial, {
      type: 'TOGGLE_MILESTONE',
      milestoneId: 'm4',
      explicitStatus: 'completed',
    });

    expect(completed.milestones.find((m) => m.id === 'm4')?.status).toBe('completed');
    expect(completed.skills.find((s) => s.id === 'eval-pipelines')?.currentLevel).toBe(beforeSkill + 4);
  });

  it('switches target track and recalculates skill target bars', () => {
    const initial = createFreshDemoState();
    const switched = careerReducer(initial, { type: 'SELECT_TRACK', trackId: 'design-technologist' });
    expect(switched.profile.targetRoleId).toBe('design-technologist');
    expect(switched.skills.find((s) => s.id === 'ui-systems')?.targetLevel).toBe(94);
  });

  it('logs weekly hours and resets demo workspace cleanly', () => {
    const initial = createFreshDemoState();
    const logged = careerReducer(initial, { type: 'LOG_WEEKLY_HOURS', day: 'SU', hoursDelta: 4 });
    expect(logged.weeklyActivity.find((d) => d.day === 'SU')?.hours).toBe(5.4);
    expect(logged.weeklyActivity.find((d) => d.day === 'SU')?.isPeak).toBe(true);

    const reset = careerReducer(logged, { type: 'RESET_DEMO' });
    expect(reset.weeklyActivity.find((d) => d.day === 'SU')?.hours).toBe(1.4);
  });
});
