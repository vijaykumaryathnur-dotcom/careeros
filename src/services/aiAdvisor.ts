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
import { generateRuleBasedReply } from './fallbackResponder';
import {
  checkServerGeminiStatus,
  DEFAULT_GEMINI_MODEL,
  GEMINI_MODELS,
  getStoredGeminiKey,
  getStoredGeminiModel,
  setStoredGeminiKey,
  setStoredGeminiModel,
  testGeminiConnection,
} from './geminiConfig';
import { getPageDoubtSuggestions, parseVoiceCommand, type VoiceCommandAction } from './voiceCommands';

export {
  checkServerGeminiStatus,
  computeOpportunityMatch,
  computeReadinessScore,
  computeSkillGaps,
  computeTrackSkillFit,
  DEFAULT_GEMINI_MODEL,
  GEMINI_MODELS,
  getPageDoubtSuggestions,
  getStoredGeminiKey,
  getStoredGeminiModel,
  parseVoiceCommand,
  rankTracksBySkillFit,
  setStoredGeminiKey,
  setStoredGeminiModel,
  testGeminiConnection,
  type VoiceCommandAction,
};

export type AdvisorCoachMode = 'doubt' | 'coach' | 'sprint';
export type AdvisorEngineType = 'remote-llm' | 'gemini-live' | 'local-heuristic';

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

/** Generates three structured contextual insight cards from live student telemetry. */
export function generateContextualInsights(ctx: AdvisorContextPayload): AdvisorInsight[] {
  const gaps = computeSkillGaps(ctx.skills, ctx.track);
  const topGap = gaps[0];
  const secondGap = gaps[1];
  const nextMilestone =
    ctx.milestones.find((m) => m.status === 'in_progress') ??
    ctx.milestones.find((m) => m.status === 'pending');

  const topOpp = [...ctx.opportunities]
    .map((opp) => ({ opp, match: computeOpportunityMatch(opp, ctx.skills, ctx.track.id) }))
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

let lastGeminiInteractionId: string | undefined;

/** Resets multi-turn Gemini interaction history. */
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

/**
 * Modular AI Advisor execution boundary. Uses live Gemini when configured and falls
 * back smoothly to the deterministic state-driven responder without raw UI errors.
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
        if (data.reply) return { reply: data.reply, engine: 'remote-llm' };
      }
    } catch {
      return {
        ...generateRuleBasedReply(prompt, ctx),
        engine: 'local-heuristic',
        notice: 'Live endpoint unavailable — showing offline guidance.',
      };
    }
  }

  const clientKey =
    ((import.meta.env.VITE_GEMINI_API_KEY as string | undefined) || getStoredGeminiKey()).trim();
  const chosenModel = getStoredGeminiModel();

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
        if (data.reply) return { reply: data.reply.trim(), engine: 'gemini-live' };
      } else if (proxyRes.status !== 404) {
        return {
          ...generateRuleBasedReply(prompt, ctx),
          engine: 'local-heuristic',
          notice: 'Live Gemini unavailable — showing offline guidance.',
        };
      }
    }
  } catch {
    // Fall through cleanly
  }

  if (clientKey) {
    try {
      const client = new GoogleGenAI({ apiKey: clientKey });
      const interaction = await client.interactions.create({
        model: chosenModel,
        system_instruction: systemInstruction,
        input: prompt,
        ...(lastGeminiInteractionId ? { previous_interaction_id: lastGeminiInteractionId } : {}),
      });
      if (interaction.id) lastGeminiInteractionId = interaction.id;
      if (interaction.output_text) return { reply: interaction.output_text.trim(), engine: 'gemini-live' };
    } catch {
      return {
        ...generateRuleBasedReply(prompt, ctx),
        engine: 'local-heuristic',
        notice: 'Live Gemini unavailable — showing offline guidance.',
      };
    }
  }

  return {
    ...generateRuleBasedReply(prompt, ctx),
    engine: 'local-heuristic',
    notice: 'Demo mode: connect a Gemini key for live generative answers.',
  };
}
