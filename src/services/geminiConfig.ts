import { GoogleGenAI } from '@google/genai';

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

/** Reads user-provided Gemini key from browser storage if present. */
export function getStoredGeminiKey(): string {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

/** Saves or clears the user-provided Gemini key in browser storage. */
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

/** Reads the selected valid Gemini model ID, defaulting to Gemini 3.5 Flash-Lite. */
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

/** Persists the active Gemini model ID to localStorage. */
export function setStoredGeminiModel(model: string): void {
  try {
    localStorage.setItem(GEMINI_MODEL_STORAGE, model);
  } catch {
    // ignore
  }
}

/** Checks whether the Vite server middleware has GEMINI_API_KEY configured. */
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

/** Verifies a Gemini API key and model selection via server proxy or browser SDK. */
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
