import { describe, expect, it } from 'vitest';
import {
  CAREER_TRACKS,
  DEMO_MILESTONES,
  DEMO_OPPORTUNITIES,
  DEMO_PROFILE,
  DEMO_SKILLS,
} from '../data/demoData';
import { computeReadinessScore, computeTrackSkillFit } from '../lib/careerMetrics';
import type { AdvisorContextPayload } from './aiAdvisor';
import { generateRuleBasedReply } from './fallbackResponder';

function makeContext(overrides: Partial<AdvisorContextPayload> = {}): AdvisorContextPayload {
  const track = CAREER_TRACKS[0];
  return {
    profile: DEMO_PROFILE,
    track,
    tracks: CAREER_TRACKS,
    skills: DEMO_SKILLS,
    milestones: DEMO_MILESTONES,
    opportunities: DEMO_OPPORTUNITIES,
    readinessScore: computeReadinessScore(DEMO_SKILLS, track, DEMO_MILESTONES),
    skillFitScore: computeTrackSkillFit(DEMO_SKILLS, track),
    currentRoute: '/advisor',
    coachMode: 'doubt',
    ...overrides,
  };
}

describe('fallbackResponder offline intelligence', () => {
  it('greets naturally on "hi" with live numbers and clickable chips, never echoing input as an error', () => {
    const res = generateRuleBasedReply('hi', makeContext());
    expect(res.reply).toContain('Hi Vijay!');
    expect(res.reply).toContain('Role Readiness');
    expect(res.reply).not.toContain('connect a Gemini key');
    expect(res.suggestedChips).toHaveLength(3);
  });

  it('answers gap, readiness, best-fit role, role readiness, and skill improvement queries', () => {
    const ctx = makeContext();

    const gaps = generateRuleBasedReply('what are my biggest gaps?', ctx);
    expect(gaps.reply).toContain('Eval Harnesses');
    expect(gaps.reply).toContain('Latency & Caching');

    const best = generateRuleBasedReply('which role fits me best?', ctx);
    expect(best.reply).toContain('Design Technologist');

    const ready = generateRuleBasedReply('am I ready for Design Technologist?', ctx);
    expect(ready.reply).toContain('Design Technologist');
    expect(ready.reply).toContain('Role Readiness');

    const improve = generateRuleBasedReply('how do I improve Eval Harnesses?', ctx);
    expect(improve.reply).toContain('Eval Harnesses is currently at 54%');

    const explain = generateRuleBasedReply('explain my readiness score', ctx);
    expect(explain.reply).toContain('weighted 72%');
    expect(explain.reply).toContain('weighted 28%');
  });

  it('produces distinct mode-specific responses across Communication Coach and Weekly Execution', () => {
    const coachRes = generateRuleBasedReply(
      'help me prepare',
      makeContext({ coachMode: 'coach' })
    );
    expect(coachRes.reply).toContain('recruiter-ready phrasing');

    const sprintRes = generateRuleBasedReply(
      'help me prepare',
      makeContext({ coachMode: 'sprint' })
    );
    expect(sprintRes.reply).toContain('Weekly Execution Plan');
  });
});
