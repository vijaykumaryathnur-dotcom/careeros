import type {
  CareerTrack,
  OpportunityItem,
  RoadmapMilestone,
  SkillItem,
  UserProfile,
} from '../types/career';

export interface EvaluatedSkill extends SkillItem {
  effectiveTarget: number;
  gap: number;
}

/**
 * Single source of truth for per-skill benchmark gaps against a target track.
 */
export function computeSkillGaps(skills: SkillItem[], track: CareerTrack): EvaluatedSkill[] {
  return skills
    .map((skill) => {
      const target = track.requiredSkills[skill.id] ?? skill.targetLevel;
      const gap = Math.max(0, target - skill.currentLevel);
      return {
        ...skill,
        effectiveTarget: target,
        gap,
      };
    })
    .sort((a, b) => b.gap - a.gap);
}

/**
 * Skill Fit (0-100): Pure proficiency alignment against a track's required skill bars.
 */
export function computeTrackSkillFit(skills: SkillItem[], track: CareerTrack): number {
  const gaps = computeSkillGaps(skills, track);
  const avgAlignment =
    gaps.reduce((sum, item) => sum + Math.min(1, item.currentLevel / Math.max(1, item.effectiveTarget)), 0) /
    Math.max(1, gaps.length);
  return Math.round(avgAlignment * 100);
}

/**
 * Role Readiness (0-100): Weighted blend of Skill Fit (72%) + Roadmap Milestone execution (28%).
 */
export function computeReadinessScore(
  skills: SkillItem[],
  track: CareerTrack,
  milestones: RoadmapMilestone[]
): number {
  const skillFit = computeTrackSkillFit(skills, track);
  const completedCount = milestones.filter((m) => m.status === 'completed').length;
  const milestoneRatio = completedCount / Math.max(1, milestones.length);
  return Math.round((skillFit / 100) * 72 + milestoneRatio * 28);
}

/**
 * Returns tracks ranked descending by live Skill Fit.
 */
export function rankTracksBySkillFit(skills: SkillItem[], tracks: CareerTrack[]) {
  return tracks
    .map((track) => ({
      track,
      skillFit: computeTrackSkillFit(skills, track),
    }))
    .sort((a, b) => b.skillFit - a.skillFit);
}

/**
 * Opportunity Match (54-98): Overlap across role's required skills + active track bonus.
 */
export function computeOpportunityMatch(
  opportunity: OpportunityItem,
  skills: SkillItem[],
  trackId: string
): number {
  const skillMap = new Map(skills.map((s) => [s.id, s.currentLevel]));
  const levels = opportunity.requiredSkillIds.map((id) => skillMap.get(id) ?? 60);
  const avg = levels.reduce((acc, v) => acc + v, 0) / Math.max(1, levels.length);
  const trackBonus = opportunity.trackId === trackId ? 8 : 0;
  return Math.min(98, Math.max(54, Math.round(avg + trackBonus)));
}

/**
 * Computes Career DNA radar dimensions dynamically from live skills & work mode split.
 */
export function computeUserDnaAxes(skills: SkillItem[], profile: UserProfile) {
  const byId = new Map(skills.map((s) => [s.id, s.currentLevel]));
  const get = (id: string, fallback = 65) => byId.get(id) ?? fallback;

  return {
    systems: Math.round((get('ts-architecture') + get('sql-data-modeling') + get('distributed-caching') + get('system-observability')) / 4),
    research: Math.round((get('eval-pipelines') + get('llm-orchestration') + profile.workModes.appliedResearchPct * 1.4) / 2.6),
    product: Math.round((get('ts-architecture') + get('ui-systems') + get('llm-orchestration')) / 3),
    craft: Math.round((get('ui-systems') + get('technical-writing')) / 2),
    leadership: Math.round((get('technical-writing') + get('system-observability') * 0.85) / 1.85),
  };
}

/**
 * Generates the initial Advisor briefing dynamically from live state (never hardcoded numbers).
 */
export function buildInitialBriefingContent(
  skills: SkillItem[],
  track: CareerTrack,
  milestones: RoadmapMilestone[]
): string {
  const gaps = computeSkillGaps(skills, track);
  const topStrengths = [...skills].sort((a, b) => b.currentLevel - a.currentLevel).slice(0, 2);
  const topGaps = gaps.filter((g) => g.gap > 0).slice(0, 2);
  const readiness = computeReadinessScore(skills, track, milestones);
  const skillFit = computeTrackSkillFit(skills, track);

  if (topGaps.length === 0) {
    return `${topStrengths[0]?.name ?? 'Core skills'} (${topStrengths[0]?.currentLevel ?? 0}%) lead your ${track.title} profile at ${skillFit}% skill fit and ${readiness}% overall readiness.`;
  }

  return `${topStrengths[0].name} (${topStrengths[0].currentLevel}%) and ${topStrengths[1].name} (${topStrengths[1].currentLevel}%) anchor your ${track.title} profile (${skillFit}% skill fit · ${readiness}% readiness). Closing ${topGaps[0].name} (-${topGaps[0].gap} pts)${
    topGaps[1] ? ` and ${topGaps[1].name} (-${topGaps[1].gap} pts)` : ''
  } is the fastest way toward the ${track.readinessTarget}% readiness bar.`;
}
