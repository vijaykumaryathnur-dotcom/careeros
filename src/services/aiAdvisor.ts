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
import { getPageDoubtSuggestions, parseVoiceCommand, type VoiceCommandAction } from './voiceCommands';

export {
  computeOpportunityMatch,
  computeReadinessScore,
  computeSkillGaps,
  computeTrackSkillFit,
  getPageDoubtSuggestions,
  parseVoiceCommand,
  rankTracksBySkillFit,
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

const GEMINI_KEY_STORAGE = 'careeros_gemini_key_v1';
const GEMINI_MODEL_STORAGE = 'careeros_gemini_model_v1';

/** Official current Gemini text model IDs verified against Gemini API docs. */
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

/**
 * Generates three structured contextual insight cards from live student telemetry.
 */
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
 * Modular AI Advisor boundary. Uses live Gemini when configured and falls back
 * gracefully to the deterministic state-driven responder without surfacing raw errors.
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
