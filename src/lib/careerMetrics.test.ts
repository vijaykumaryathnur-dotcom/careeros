import { describe, expect, it } from 'vitest';
import {
  CAREER_TRACKS,
  DEMO_MILESTONES,
  DEMO_OPPORTUNITIES,
  DEMO_PROFILE,
  DEMO_SKILLS,
} from '../data/demoData';
import {
  buildInitialBriefingContent,
  computeOpportunityMatch,
  computeReadinessScore,
  computeSkillGaps,
  computeTrackSkillFit,
  computeUserDnaAxes,
  rankTracksBySkillFit,
} from './careerMetrics';

describe('careerMetrics single source of truth', () => {
  const aiTrack = CAREER_TRACKS.find((t) => t.id === 'ai-systems-engineer')!;
  const designTrack = CAREER_TRACKS.find((t) => t.id === 'design-technologist')!;

  it('computes skill gaps sorted descending by deficit against track benchmarks', () => {
    const gaps = computeSkillGaps(DEMO_SKILLS, aiTrack);
    expect(gaps).toHaveLength(DEMO_SKILLS.length);
    expect(gaps[0].name).toBe('Eval Harnesses');
    expect(gaps[0].gap).toBe(31);
    expect(gaps[1].name).toBe('Latency & Caching');
    expect(gaps[1].gap).toBe(30);
  });

  it('ranks Design Technologist above AI Systems Engineer on demo skills', () => {
    const ranked = rankTracksBySkillFit(DEMO_SKILLS, CAREER_TRACKS);
    expect(ranked[0].track.id).toBe(designTrack.id);
    expect(ranked[0].skillFit).toBeGreaterThan(computeTrackSkillFit(DEMO_SKILLS, aiTrack));
  });

  it('recalculates readiness dynamically when skills or milestones improve', () => {
    const baseReadiness = computeReadinessScore(DEMO_SKILLS, aiTrack, DEMO_MILESTONES);

    const boostedSkills = DEMO_SKILLS.map((s) =>
      s.id === 'eval-pipelines' ? { ...s, currentLevel: 85 } : s
    );
    const boostedReadiness = computeReadinessScore(boostedSkills, aiTrack, DEMO_MILESTONES);
    expect(boostedReadiness).toBeGreaterThan(baseReadiness);

    const completedMilestones = DEMO_MILESTONES.map((m) => ({ ...m, status: 'completed' as const }));
    const milestoneBoosted = computeReadinessScore(DEMO_SKILLS, aiTrack, completedMilestones);
    expect(milestoneBoosted).toBeGreaterThan(baseReadiness);
  });

  it('derives Career DNA radar axes dynamically from live skills', () => {
    const baseline = computeUserDnaAxes(DEMO_SKILLS, DEMO_PROFILE);
    const upgraded = DEMO_SKILLS.map((s) =>
      s.id === 'eval-pipelines' ? { ...s, currentLevel: 95 } : s
    );
    const after = computeUserDnaAxes(upgraded, DEMO_PROFILE);
    expect(after.research).toBeGreaterThan(baseline.research);
  });

  it('builds initial briefing using canonical skill names and live numbers', () => {
    const text = buildInitialBriefingContent(DEMO_SKILLS, aiTrack, DEMO_MILESTONES);
    const readiness = computeReadinessScore(DEMO_SKILLS, aiTrack, DEMO_MILESTONES);
    const fit = computeTrackSkillFit(DEMO_SKILLS, aiTrack);
    expect(text).toContain(`${readiness}% readiness`);
    expect(text).toContain(`${fit}% skill fit`);
    expect(text).toContain('Eval Harnesses');
  });

  it('scores opportunities matching the active track higher than unrelated tracks', () => {
    const linear = DEMO_OPPORTUNITIES.find((o) => o.id === 'opp-linear')!;
    const matchOnAi = computeOpportunityMatch(linear, DEMO_SKILLS, 'ai-systems-engineer');
    const matchOnDesign = computeOpportunityMatch(linear, DEMO_SKILLS, 'design-technologist');
    expect(matchOnAi).toBeGreaterThan(matchOnDesign);
  });
});
