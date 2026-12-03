import { GoogleGenAI } from '@google/genai';
import {
  computeOpportunityMatch,
  computeReadinessScore,
  computeSkillGaps,
  computeTrackSkillFit,
  rankTracksBySkillFit,
} from '../lib/careerMetrics';
import type {
  AdvisorInsight,
  CareerTrack,
  OpportunityItem,
  RoadmapMilestone,
  SkillItem,
  UserProfile,
} from '../types/career';

export {
  computeOpportunityMatch,
  computeReadinessScore,
  computeSkillGaps,
  computeTrackSkillFit,
  rankTracksBySkillFit,
};

export type AdvisorCoachMode = 'doubt' | 'coach' | 'sprint';

export interface AdvisorContextPayload {
  profile: UserProfile;
  track: CareerTrack;
  tracks: CareerTrack[];
  skills: SkillItem[];
  milestones: RoadmapMilestone[];
  opportunities: OpportunityItem[];
  readinessScore: number;
  skillFitScore: number;
  currentRoute?: string;
  coachMode?: AdvisorCoachMode;
}

export type AdvisorEngineType = 'remote-llm' | 'gemini-live' | 'local-heuristic';

const GEMINI_KEY_STORAGE = 'careeros_gemini_key_v1';
const GEMINI_MODEL_STORAGE = 'careeros_gemini_model_v1';

// Official current Gemini text model IDs from Gemini API documentation
export const GEMINI_MODELS = [
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Fast & Low-Cost · Default)' },
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Balanced General)' },
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Agentic & Multimodal)' },
  { id: 'gemini-4-argon', label: 'Gemini 4 Argon (Frontier Reasoning)' },
] as const;

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export function getStoredGeminiKey(): string {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

export function setStoredGeminiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
    } else {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
  } catch {
    // ignore storage errors
  }
}

export function getStoredGeminiModel(): string {
  try {
    const saved = localStorage.getItem(GEMINI_MODEL_STORAGE);
    if (saved && GEMINI_MODELS.some((m) => m.id === saved)) {
      return saved;
    }
    return DEFAULT_GEMINI_MODEL;
  } catch {
    return DEFAULT_GEMINI_MODEL;
  }
}

export function setStoredGeminiModel(model: string): void {
  try {
    localStorage.setItem(GEMINI_MODEL_STORAGE, model);
  } catch {
    // ignore
  }
}

export async function checkServerGeminiStatus(): Promise<{ configured: boolean; model: string }> {
  try {
    const res = await fetch('/api/gemini/status');
    if (res.ok) {
      return (await res.json()) as { configured: boolean; model: string };
    }
  } catch {
    // static mode without dev middleware
  }
  return { configured: false, model: DEFAULT_GEMINI_MODEL };
}

export function generateContextualInsights(ctx: AdvisorContextPayload): AdvisorInsight[] {
  const gaps = computeSkillGaps(ctx.skills, ctx.track);
  const topGap = gaps[0];
  const secondGap = gaps[1];
  const nextMilestone =
    ctx.milestones.find((m) => m.status === 'in_progress') ??
    ctx.milestones.find((m) => m.status === 'pending');

  const topOpp = [...ctx.opportunities]
    .map((opp) => ({
      opp,
      match: computeOpportunityMatch(opp, ctx.skills, ctx.track.id),
    }))
    .sort((a, b) => b.match - a.match)[0];

  const completedCount = ctx.milestones.filter((m) => m.status === 'completed').length;

  return [
    {
      id: 'insight-gap',
      kind: 'gap',
      label: 'Primary Bottleneck',
      title: topGap ? `Close ${topGap.name} (-${topGap.gap} pts)` : 'All core benchmarks met',
      rationale: topGap
        ? `Current mastery is ${topGap.currentLevel}% against the ${ctx.track.title} bar of ${topGap.effectiveTarget}%.${
            secondGap ? ` Next constraint: ${secondGap.name} (-${secondGap.gap} pts).` : ''
          }`
        : `You exceed baseline proficiency across all ${ctx.track.title} pillars.`,
      actionLabel: 'Inspect Skill Matrix',
      actionRoute: '/skills',
    },
    {
      id: 'insight-action',
      kind: 'action',
      label: 'Next Best Action',
      title: nextMilestone ? nextMilestone.title : 'Add stretch systems milestone',
      rationale: nextMilestone
        ? `${nextMilestone.phaseTitle} · Estimated ${nextMilestone.estimatedHours}h focused build in ${nextMilestone.skillDomain}.`
        : `All ${completedCount} planned milestones are completed. Benchmark against another track.`,
      actionLabel: 'Open Roadmap',
      actionRoute: '/roadmap',
    },
    {
      id: 'insight-opportunity',
      kind: 'opportunity',
      label: 'Opportunity Alignment',
      title: topOpp ? `${topOpp.opp.company} · ${topOpp.match}% match` : 'Explore roles',
      rationale: topOpp
        ? `${topOpp.opp.role} aligns closely with your ${ctx.profile.workModes.deepBuildPct}% deep-build profile.`
        : 'Compare live roles against your Career DNA.',
      actionLabel: 'View Opportunities',
      actionRoute: '/opportunities',
    },
  ];
}

export function getPageDoubtSuggestions(route: string): string[] {
  switch (route) {
    case '/roadmap':
      return [
        'What should I do next?',
        'How do I improve Eval Harnesses?',
        'Explain my readiness score',
      ];
    case '/skills':
      return [
        'What are my biggest gaps?',
        'How do I improve Latency & Caching?',
        'Which role fits me best?',
      ];
    case '/opportunities':
      return [
        'Am I ready for AI Systems Engineer?',
        'How should I pitch my profile?',
        'Which role fits me best?',
      ];
    case '/career-dna':
      return [
        'Which role fits me best?',
        'Sharpen my career statement',
        'Explain my readiness score',
      ];
    default:
      return [
        'What should I do next?',
        'What are my biggest gaps?',
        'Which role fits me best?',
      ];
  }
}

export interface VoiceCommandAction {
  type: 'navigate' | 'theme' | 'track' | 'complete_milestone';
  value: string;
  confirmation: string;
}

export function parseVoiceCommand(transcript: string): VoiceCommandAction | null {
  const q = transcript
    .toLowerCase()
    .replace(/[.,!?]/g, '')
    .trim();

  const isNavVerb = /^(go to|open|show|navigate to|take me to|switch to|view)\b/.test(q);

  if (isNavVerb || q.split(' ').length <= 3) {
    if (/(overview|dashboard|home)/.test(q)) {
      return { type: 'navigate', value: '/dashboard', confirmation: 'Opened Overview Dashboard.' };
    }
    if (/(career|carrier)\s*dna|\bdna\b/.test(q)) {
      return { type: 'navigate', value: '/career-dna', confirmation: 'Opened Career DNA.' };
    }
    if (/(career|carrier)?\s*explorer|\btracks?\b/.test(q)) {
      return { type: 'navigate', value: '/explorer', confirmation: 'Opened Career Explorer.' };
    }
    if (/\bskills?\b|skill\s*intelligence/.test(q)) {
      return { type: 'navigate', value: '/skills', confirmation: 'Opened Skill Intelligence.' };
    }
    if (/road\s*map/.test(q)) {
      return { type: 'navigate', value: '/roadmap', confirmation: 'Opened My Roadmap.' };
    }
    if (/opportunit|jobs|roles/.test(q)) {
      return { type: 'navigate', value: '/opportunities', confirmation: 'Opened Opportunity Discovery.' };
    }
    if (/advisor|advise|ai\s*advisor/.test(q)) {
      return { type: 'navigate', value: '/advisor', confirmation: 'Opened AI Career Advisor.' };
    }
    if (/settings?|preferences?|config/.test(q)) {
      return { type: 'navigate', value: '/settings', confirmation: 'Opened Settings.' };
    }
  }

  if (q.includes('dark mode') || q.includes('night mode') || q.includes('switch to dark')) {
    return { type: 'theme', value: 'dark', confirmation: 'Switched workspace to Dark Studio mode.' };
  }
  if (q.includes('light mode') || q.includes('day mode') || q.includes('switch to light')) {
    return { type: 'theme', value: 'light', confirmation: 'Switched workspace to Editorial Cream light mode.' };
  }

  if (q.includes('switch track to product') || q.includes('target product engineer')) {
    return { type: 'track', value: 'product-engineer', confirmation: 'Target track switched to Product Engineer.' };
  }
  if (q.includes('switch track to ai') || q.includes('target ai systems')) {
    return { type: 'track', value: 'ai-systems-engineer', confirmation: 'Target track switched to AI Systems Engineer.' };
  }
  if (q.includes('switch track to ml') || q.includes('target ml platform')) {
    return { type: 'track', value: 'ml-platform-architect', confirmation: 'Target track switched to ML Platform Engineer.' };
  }
  if (q.includes('switch track to design') || q.includes('target design technologist')) {
    return { type: 'track', value: 'design-technologist', confirmation: 'Target track switched to Design Technologist.' };
  }
  if (q.includes('complete active milestone') || q.includes('finish current milestone')) {
    return { type: 'complete_milestone', value: 'active', confirmation: 'Completed your active milestone and updated readiness.' };
  }

  return null;
}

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

function findMentionedSkill(q: string, skills: SkillItem[]) {
  const normalized = q.toLowerCase();
  const aliasMap: Record<string, string[]> = {
    'ts-architecture': ['typescript', 'ts systems', 'ts'],
    'ui-systems': ['design system', 'ui', 'frontend', 'visualization'],
    'llm-orchestration': ['agent', 'orchestration', 'llm', 'tool calling'],
    'eval-pipelines': ['eval', 'harness', 'golden', 'testing'],
    'sql-data-modeling': ['postgres', 'sql', 'rls', 'database'],
    'distributed-caching': ['caching', 'cache', 'latency', 'redis'],
    'system-observability': ['telemetry', 'observability', 'trace', 'tracing'],
    'technical-writing': ['writing', 'rfc', 'documentation', 'docs'],
  };

  for (const sk of skills) {
    if (normalized.includes(sk.name.toLowerCase())) return sk;
    const aliases = aliasMap[sk.id] ?? [];
    if (aliases.some((a) => normalized.includes(a))) return sk;
  }
  return null;
}

function findMentionedTrack(q: string, tracks: CareerTrack[]) {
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
 * Rule-based contextual responder powered strictly by live CareerOS state.
 */
function generateRuleBasedReply(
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
      suggestedChips: [
        'What should I do next?',
        'What are my biggest gaps?',
        'Which role fits me best?',
      ],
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
      suggestedChips: ['Am I ready for Design Technologist?', 'What are my biggest gaps?'],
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
      suggestedChips: [
        `How do I improve ${topGaps[0].name}?`,
        'What should I do next?',
      ],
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

  // 9. Sensible default reply with 3 clickable example chips (never echoes user input as an error)
  return {
    reply: `You're currently at ${ctx.readinessScore}% Role Readiness for ${ctx.track.title} (${ctx.skillFitScore}% Skill Fit · ${completedCount}/${ctx.milestones.length} milestones done).${
      topGaps[0] ? ` Your top gap is ${topGaps[0].name} (-${topGaps[0].gap} pts).` : ''
    }\n\nTry asking one of the focused questions below, or switch to Communication Coach for recruiter pitch phrasing:`,
    suggestedChips: [
      'What should I do next?',
      'What are my biggest gaps?',
      'Which role fits me best?',
    ],
  };
}

let lastGeminiInteractionId: string | undefined;

export function resetGeminiThread(): void {
  lastGeminiInteractionId = undefined;
}

function buildSystemInstruction(ctx: AdvisorContextPayload): string {
  const gaps = computeSkillGaps(ctx.skills, ctx.track).slice(0, 4);
  const activeMilestone =
    ctx.milestones.find((m) => m.status === 'in_progress') ??
    ctx.milestones.find((m) => m.status === 'pending');
  const completedCount = ctx.milestones.filter((m) => m.status === 'completed').length;
  const topOpps = [...ctx.opportunities]
    .map((opp) => ({
      company: opp.company,
      role: opp.role,
      match: computeOpportunityMatch(opp, ctx.skills, ctx.track.id),
    }))
    .sort((a, b) => b.match - a.match)
    .slice(0, 3);

  return [
    `You are CareerOS AI Advisor — an expert engineering mentor, technical tutor, and communication coach.`,
    `Mode: ${ctx.coachMode ?? 'doubt'} | Page: ${ctx.currentRoute ?? '/dashboard'}`,
    `Student: ${ctx.profile.fullName} (${ctx.profile.stage})`,
    `Target Role: ${ctx.track.title} (Role Readiness: ${ctx.readinessScore}% / ${ctx.track.readinessTarget}% bar | Skill Fit: ${ctx.skillFitScore}%)`,
    `Weekly Budget: ${ctx.profile.weeklyHoursTarget} hrs/week | Milestones: ${completedCount}/${ctx.milestones.length} | Active: ${activeMilestone ? activeMilestone.title : 'All completed'}`,
    `Canonical Skills & Gaps: ${gaps.map((g) => `${g.name} (${g.currentLevel}% vs ${g.effectiveTarget}%)`).join('; ')}`,
    `Top Matched Roles: ${topOpps.map((o) => `${o.company} ${o.role} (${o.match}%)`).join('; ')}`,
    `Keep answers crisp, grounded in the exact canonical skill names and numbers above, under 140 words.`,
  ].join('\n');
}

export async function testGeminiConnection(
  apiKey?: string,
  modelOverride?: string
): Promise<{ ok: boolean; detail: string }> {
  const model = modelOverride || getStoredGeminiModel();
  const key = (apiKey ?? getStoredGeminiKey()).trim();

  const serverStatus = await checkServerGeminiStatus();
  if (!key && !serverStatus.configured) {
    return {
      ok: false,
      detail: 'Please enter a Gemini API key above or set GEMINI_API_KEY in .env.',
    };
  }

  try {
    const proxyRes = await fetch('/api/gemini/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'Reply with two words: Gemini Connected.',
        model,
        apiKeyOverride: key || undefined,
      }),
    });

    if (proxyRes.ok) {
      const data = (await proxyRes.json()) as { reply?: string; model?: string };
      return { ok: true, detail: `Verified ${data.model ?? model}: ${data.reply?.trim() || 'Connected'}` };
    }
    const errBody = (await proxyRes.json().catch(() => ({}))) as { error?: string };
    if (proxyRes.status !== 404 && errBody.error && !key) {
      return { ok: false, detail: 'Could not validate server key. Check GEMINI_API_KEY and model.' };
    }
  } catch {
    // Proxy unavailable in static mode
  }

  if (!key) {
    return { ok: false, detail: 'Please enter a valid Gemini API key or set GEMINI_API_KEY in .env.' };
  }

  try {
    const client = new GoogleGenAI({ apiKey: key });
    const interaction = await client.interactions.create({
      model,
      input: 'Reply with two words: Gemini Connected.',
    });
    return {
      ok: true,
      detail: `Verified ${model}: ${interaction.output_text?.trim() || 'Connected'}`,
    };
  } catch {
    return {
      ok: false,
      detail: `Could not reach ${model}. Please verify your API key and network access.`,
    };
  }
}

/**
 * Modular AI Advisor execution boundary.
 * Uses live Gemini when configured; gracefully falls back to the state-driven
 * rule responder with zero raw errors in the UI if unconfigured or unavailable.
 */
export async function askCareerAdvisor(
  prompt: string,
  ctx: AdvisorContextPayload
): Promise<{
  reply: string;
  engine: AdvisorEngineType;
  suggestedChips?: string[];
  notice?: string;
}> {
  const endpoint = import.meta.env.VITE_AI_ADVISOR_ENDPOINT as string | undefined;
  const systemInstruction = buildSystemInstruction(ctx);

  if (endpoint) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, context: ctx }),
      });
      if (response.ok) {
        const data = (await response.json()) as { reply?: string };
        if (data.reply) {
          return { reply: data.reply, engine: 'remote-llm' };
        }
      }
    } catch {
      const fallback = generateRuleBasedReply(prompt, ctx);
      return {
        ...fallback,
        engine: 'local-heuristic',
        notice: 'Live endpoint unavailable — showing offline guidance.',
      };
    }
  }

  const clientKey =
    ((import.meta.env.VITE_GEMINI_API_KEY as string | undefined) || getStoredGeminiKey()).trim();
  const chosenModel = getStoredGeminiModel();

  // 1) Try Vite server proxy (/api/gemini/chat)
  try {
    const status = await checkServerGeminiStatus();
    if (status.configured || clientKey) {
      const proxyRes = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          systemInstruction,
          previousInteractionId: lastGeminiInteractionId,
          model: chosenModel,
          apiKeyOverride: clientKey || undefined,
        }),
      });

      if (proxyRes.ok) {
        const data = (await proxyRes.json()) as { reply?: string; interactionId?: string | null };
        if (data.interactionId) lastGeminiInteractionId = data.interactionId;
        if (data.reply) {
          return { reply: data.reply.trim(), engine: 'gemini-live' };
        }
      } else if (proxyRes.status !== 404) {
        // Graceful fallback with friendly notice (no raw errors)
        const fallback = generateRuleBasedReply(prompt, ctx);
        return {
          ...fallback,
          engine: 'local-heuristic',
          notice: 'Live Gemini unavailable — showing offline guidance.',
        };
      }
    }
  } catch {
    // Fall through cleanly
  }

  // 2) Direct browser SDK call if running static build with clientKey
  if (clientKey) {
    try {
      const client = new GoogleGenAI({ apiKey: clientKey });
      const interaction = await client.interactions.create({
        model: chosenModel,
        system_instruction: systemInstruction,
        input: prompt,
        ...(lastGeminiInteractionId ? { previous_interaction_id: lastGeminiInteractionId } : {}),
      });

      if (interaction.id) {
        lastGeminiInteractionId = interaction.id;
      }

      if (interaction.output_text) {
        return { reply: interaction.output_text.trim(), engine: 'gemini-live' };
      }
    } catch {
      const fallback = generateRuleBasedReply(prompt, ctx);
      return {
        ...fallback,
        engine: 'local-heuristic',
        notice: 'Live Gemini unavailable — showing offline guidance.',
      };
    }
  }

  // 3) Offline rule-based responder (Demo mode)
  const fallback = generateRuleBasedReply(prompt, ctx);
  return {
    ...fallback,
    engine: 'local-heuristic',
    notice: 'Demo mode: connect a Gemini key for live generative answers.',
  };
}
