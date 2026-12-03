import {
  computeOpportunityMatch,
  computeReadinessScore,
  computeSkillGaps,
  computeTrackSkillFit,
  rankTracksBySkillFit,
} from '../lib/careerMetrics';
import type { CareerTrack, SkillItem } from '../types/career';
import type { AdvisorCoachMode, AdvisorContextPayload } from './aiAdvisor';

const SKILL_GUIDANCE: Record<string, string> = {
  'eval-pipelines':
    'Build a 40-case golden evaluation dataset (20 core cases, 20 edge cases) with automated assertions for JSON schema adherence and accuracy, then gate every prompt change on that suite.',
  'distributed-caching':
    'Add an exact-key cache for deterministic tool/SQL lookups first, layer semantic similarity caching above a ~0.94 threshold, and track P95 latency under a 420ms budget.',
  'system-observability':
    'Instrument structured trace spans around every LLM call and tool step—logging latency quantiles, token cost, and fallback triggers rather than unstructured console logs.',
  'llm-orchestration':
    'Practice strict typed tool schemas, deterministic retry/timeout budgets, and fallback routing across multi-step agent calls.',
  'sql-data-modeling':
    'Design normalized Postgres schemas with explicit foreign keys, composite indexes on hot queries, and per-user Row-Level Security policies.',
  'ts-architecture':
    'Tighten discriminated union state models, abortable streaming clients, and end-to-end strict TypeScript boundaries.',
  'ui-systems':
    'Focus on accessible keyboard-first primitives, responsive layout stability, and crisp Swiss data visualization hierarchy.',
  'technical-writing':
    'Write 1-page architecture RFCs covering problem constraints, tradeoff matrices, latency/cost curves, and rollback plans.',
};

const SKILL_ALIASES: Record<string, string[]> = {
  'ts-architecture': ['typescript', 'ts systems', 'ts'],
  'ui-systems': ['design system', 'ui', 'frontend', 'visualization'],
  'llm-orchestration': ['agent', 'orchestration', 'llm', 'tool calling'],
  'eval-pipelines': ['eval', 'harness', 'golden', 'testing'],
  'sql-data-modeling': ['postgres', 'sql', 'rls', 'database'],
  'distributed-caching': ['caching', 'cache', 'latency', 'redis'],
  'system-observability': ['telemetry', 'observability', 'trace', 'tracing'],
  'technical-writing': ['writing', 'rfc', 'documentation', 'docs'],
};

function findMentionedSkill(q: string, skills: SkillItem[]): SkillItem | null {
  const normalized = q.toLowerCase();
  for (const skill of skills) {
    if (normalized.includes(skill.name.toLowerCase())) return skill;
    const aliases = SKILL_ALIASES[skill.id] ?? [];
    if (aliases.some((alias) => normalized.includes(alias))) return skill;
  }
  return null;
}

function findMentionedTrack(q: string, tracks: CareerTrack[]): CareerTrack | null {
  const normalized = q.toLowerCase();
  return (
    tracks.find(
      (t) =>
        normalized.includes(t.title.toLowerCase()) ||
        (t.id === 'ai-systems-engineer' && (normalized.includes('ai systems') || normalized.includes('ai engineer'))) ||
        (t.id === 'product-engineer' && normalized.includes('product engineer')) ||
        (t.id === 'ml-platform-architect' && (normalized.includes('ml platform') || normalized.includes('ml engineer'))) ||
        (t.id === 'design-technologist' && normalized.includes('design tech'))
    ) ?? null
  );
}

/**
 * Deterministic state-driven responder used when running in offline demo mode
 * or when a live Gemini request fails gracefully.
 */
export function generateRuleBasedReply(
  prompt: string,
  ctx: AdvisorContextPayload
): { reply: string; suggestedChips?: string[] } {
  const q = prompt.toLowerCase().trim();
  const gaps = computeSkillGaps(ctx.skills, ctx.track);
  const topGaps = gaps.filter((g) => g.gap > 0).slice(0, 3);
  const rankedTracks = rankTracksBySkillFit(ctx.skills, ctx.tracks);
  const bestTrack = rankedTracks[0];
  const activeMilestone =
    ctx.milestones.find((m) => m.status === 'in_progress') ??
    ctx.milestones.find((m) => m.status === 'pending');
  const completedCount = ctx.milestones.filter((m) => m.status === 'completed').length;
  const firstName = ctx.profile.fullName.split(' ')[0];
  const mode: AdvisorCoachMode = ctx.coachMode ?? 'doubt';

  // 1. Greetings
  if (/^(hi+|hello+|hey+|yo+|good\s*(morning|afternoon|evening)|namaste)\b/.test(q) && q.split(/\s+/).length <= 4) {
    const modeIntro =
      mode === 'coach'
        ? `I'm ready to help sharpen how you pitch your ${ctx.track.title} work to recruiters.`
        : mode === 'sprint'
        ? `Let's plan your ${ctx.profile.weeklyHoursTarget} hrs/week execution cadence.`
        : `I'm tracking your live ${ctx.track.title} progress.`;

    return {
      reply: `Hi ${firstName}! ${modeIntro}\n\nRight now you're at ${ctx.readinessScore}% Role Readiness (${ctx.skillFitScore}% Skill Fit, ${completedCount}/${ctx.milestones.length} milestones complete).${
        activeMilestone ? ` Your active focus is "${activeMilestone.title}".` : ''
      }`,
      suggestedChips: ['What should I do next?', 'What are my biggest gaps?', 'Which role fits me best?'],
    };
  }

  // 2. Explain readiness score
  if (q.includes('readiness score') || q.includes('how is readiness') || q.includes('explain my readiness')) {
    const milestonePct = Math.round((completedCount / Math.max(1, ctx.milestones.length)) * 100);
    return {
      reply: `Your ${ctx.readinessScore}% Role Readiness for ${ctx.track.title} blends two live signals:\n\n1. Skill Fit (${ctx.skillFitScore}%, weighted 72%): Your proficiency across all 8 canonical skills compared against ${ctx.track.title} benchmarks.\n2. Roadmap Execution (${completedCount}/${ctx.milestones.length} milestones = ${milestonePct}%, weighted 28%): Verified hands-on builds completed.\n\nTarget readiness bar for ${ctx.track.title} is ${ctx.track.readinessTarget}% (${Math.max(0, ctx.track.readinessTarget - ctx.readinessScore)} pts remaining).`,
    };
  }

  // 3. Which role fits me best
  if (q.includes('which role') || q.includes('best role') || q.includes('best fit') || q.includes('fits me')) {
    const second = rankedTracks[1];
    const diff = bestTrack.skillFit - ctx.skillFitScore;
    return {
      reply: `Based on your current Skill Intelligence, ${bestTrack.track.title} is your strongest match at ${bestTrack.skillFit}% Skill Fit, followed by ${second.track.title} at ${second.skillFit}%.\n\n${
        bestTrack.track.id !== ctx.track.id
          ? `That's +${diff} pts higher than your current target (${ctx.track.title} at ${ctx.skillFitScore}%), largely because your ${ctx.skills.find((s) => s.id === 'ui-systems')?.currentLevel ?? 79}% Design Systems and ${ctx.skills.find((s) => s.id === 'ts-architecture')?.currentLevel ?? 84}% TypeScript Systems already clear most of its core bar.`
          : `You are already targeting your highest-fit track! Keep closing ${topGaps[0]?.name ?? 'remaining benchmarks'} to widen your lead.`
      }`,
      suggestedChips: [`Am I ready for ${bestTrack.track.title}?`, 'What are my biggest gaps?'],
    };
  }

  // 4. Am I ready for [role]?
  const mentionedTrack = findMentionedTrack(q, ctx.tracks);
  if (q.includes('ready for') || q.includes('am i ready') || (mentionedTrack && (q.includes('ready') || q.includes('fit')))) {
    const targetTrack = mentionedTrack ?? ctx.track;
    const fit = computeTrackSkillFit(ctx.skills, targetTrack);
    const readiness = computeReadinessScore(ctx.skills, targetTrack, ctx.milestones);
    const trackGaps = computeSkillGaps(ctx.skills, targetTrack).filter((g) => g.gap > 0).slice(0, 2);
    const ready = readiness >= targetTrack.readinessTarget;

    return {
      reply: `For ${targetTrack.title}: you are at ${readiness}% Role Readiness (${fit}% Skill Fit) against a ${targetTrack.readinessTarget}% target bar — ${
        ready
          ? 'you meet the readiness threshold for applications and interviews!'
          : `you are ${targetTrack.readinessTarget - readiness} pts away from the full readiness bar.`
      }\n\n${
        trackGaps.length > 0
          ? `Key gaps for this track: ${trackGaps.map((g) => `${g.name} (${g.currentLevel}% vs ${g.effectiveTarget}%)`).join(' and ')}.`
          : 'All required skill benchmarks for this role are currently met.'
      }`,
    };
  }

  // 5. How do I improve [skill]?
  const mentionedSkill = findMentionedSkill(q, ctx.skills);
  if (mentionedSkill && (q.includes('improve') || q.includes('learn') || q.includes('explain') || q.includes('how') || q.includes('close') || q.includes('boost'))) {
    const evalSkill = gaps.find((g) => g.id === mentionedSkill.id);
    const linkedMilestone = ctx.milestones.find((m) => m.skillId === mentionedSkill.id);
    const tip = SKILL_GUIDANCE[mentionedSkill.id] ?? 'Pair a focused build sprint with measurable verification benchmarks.';

    return {
      reply: `${mentionedSkill.name} is currently at ${mentionedSkill.currentLevel}% (benchmark: ${
        evalSkill?.effectiveTarget ?? mentionedSkill.targetLevel
      }%, gap: ${evalSkill?.gap ?? 0} pts).\n\nHow to level up:\n${tip}${
        linkedMilestone ? `\n\nLinked Roadmap Step: "${linkedMilestone.title}" (${linkedMilestone.estimatedHours}h · ${linkedMilestone.status.replace('_', ' ')}).` : ''
      }`,
    };
  }

  // 6. What are my biggest gaps?
  if (q.includes('gap') || q.includes('weak') || q.includes('missing') || q.includes('bottleneck')) {
    if (topGaps.length === 0) {
      return {
        reply: `You currently have zero skill gaps below target for ${ctx.track.title} (${ctx.skillFitScore}% Skill Fit). Consider exploring ${bestTrack.track.title} or adding stretch milestones.`,
      };
    }
    return {
      reply: `Your biggest gaps for ${ctx.track.title} (${ctx.skillFitScore}% Skill Fit) are:\n\n${topGaps
        .map((g, i) => `${i + 1}. ${g.name}: ${g.currentLevel}% vs ${g.effectiveTarget}% target (-${g.gap} pts)`)
        .join('\n')}\n\nClosing ${topGaps[0].name} gives the fastest lift to both Role Readiness and top company matches.`,
      suggestedChips: [`How do I improve ${topGaps[0].name}?`, 'What should I do next?'],
    };
  }

  // 7. What should I do next? / Weekly Execution
  if (
    q.includes('do next') ||
    q.includes('next step') ||
    q.includes('this week') ||
    q.includes('prioritize') ||
    q.includes('break down') ||
    q.includes('daily') ||
    mode === 'sprint'
  ) {
    if (!activeMilestone) {
      return {
        reply: `All ${ctx.milestones.length} roadmap milestones are complete! Your next move is submitting applications to your highest-match roles on Opportunities or benchmarking a stretch role in Career Explorer.`,
      };
    }
    if (mode === 'sprint' || q.includes('break down') || q.includes('daily') || q.includes('budget')) {
      return {
        reply: `Weekly Execution Plan (${ctx.profile.weeklyHoursTarget} hrs/wk) for "${activeMilestone.title}":\n\n• Sessions 1–2 (${Math.max(2, Math.round(activeMilestone.estimatedHours * 0.35))}h): Define spec, edge cases, and baseline schema.\n• Sessions 3–4 (${Math.max(2, Math.round(activeMilestone.estimatedHours * 0.45))}h): Implement core workflow & automated checks.\n• Final Session (${Math.max(1, Math.round(activeMilestone.estimatedHours * 0.2))}h): Benchmark latency/accuracy & mark milestone Completed.\n\nCompleting this moves you from ${completedCount}/${ctx.milestones.length} to ${completedCount + 1}/${ctx.milestones.length} milestones.`,
      };
    }
    return {
      reply: `Your highest-leverage next step is completing "${activeMilestone.title}" (${activeMilestone.estimatedHours}h · ${activeMilestone.dueLabel}).\n\nIt directly targets ${activeMilestone.skillDomain} and closes your ${topGaps[0]?.name ?? 'priority'} gap while fitting inside your ${ctx.profile.weeklyHoursTarget} hrs/week study budget.`,
      suggestedChips: ['Break down my active milestone', 'Explain my readiness score'],
    };
  }

  // 8. Communication Coach mode or pitch/interview/statement queries
  if (mode === 'coach' || q.includes('pitch') || q.includes('interview') || q.includes('recruiter') || q.includes('statement') || q.includes('communicat')) {
    const topOpp = [...ctx.opportunities]
      .map((opp) => ({ opp, match: computeOpportunityMatch(opp, ctx.skills, ctx.track.id) }))
      .sort((a, b) => b.match - a.match)[0];
    const topStrength = [...ctx.skills].sort((a, b) => b.currentLevel - a.currentLevel)[0];

    return {
      reply: `Here is crisp recruiter-ready phrasing tailored for ${topOpp.opp.company} (${topOpp.match}% match):\n\n"I bring ${topStrength.currentLevel}% ${topStrength.name} depth paired with ${ctx.profile.workModes.deepBuildPct}% hands-on systems building. Right now I'm shipping ${
        activeMilestone ? activeMilestone.title.toLowerCase() : 'production AI evaluation tooling'
      } to sharpen my ${topGaps[0]?.name ?? 'reliability'} bar for ${ctx.track.title} teams."\n\nTip: Frame active roadmap milestones as shipped work-in-progress rather than passive learning.`,
    };
  }

  // 9. Sensible default reply with 3 clickable example chips
  return {
    reply: `You're currently at ${ctx.readinessScore}% Role Readiness for ${ctx.track.title} (${ctx.skillFitScore}% Skill Fit · ${completedCount}/${ctx.milestones.length} milestones done).${
      topGaps[0] ? ` Your top gap is ${topGaps[0].name} (-${topGaps[0].gap} pts).` : ''
    }\n\nTry asking one of the focused questions below, or switch to Communication Coach for recruiter pitch phrasing:`,
    suggestedChips: ['What should I do next?', 'What are my biggest gaps?', 'Which role fits me best?'],
  };
}
