import { useState } from 'react';
import { Check, KeyRound } from 'lucide-react';
import { setStoredGeminiKey, testGeminiConnection } from '../../services/aiAdvisor';

interface GeminiConnectFormProps {
  onSuccess: () => Promise<void>;
  compact?: boolean;
}

/**
 * Shared inline Gemini API key connector and verifier used across AssistantDock and AdvisorPage.
 */
export function GeminiConnectForm({ onSuccess, compact = false }: GeminiConnectFormProps) {
  const [keyDraft, setKeyDraft] = useState('');
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = keyDraft.trim();
    if (!trimmed) return;
    setTesting(true);
    setStatus(null);
    const result = await testGeminiConnection(trimmed);
    setTesting(false);
    if (result.ok) {
      setStoredGeminiKey(trimmed);
      setStatus({ ok: true, text: result.detail });
      await onSuccess();
    } else {
      setStatus({ ok: false, text: result.detail });
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={
        compact
          ? 'border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-5 py-3 space-y-2'
          : 'rounded-2xl border border-[var(--accent-orange)]/40 bg-[var(--bg-surface)] p-4 space-y-2.5'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={compact ? 'dock-gemini-key' : 'advisor-gemini-key'}
          className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-primary)]"
        >
          <KeyRound className="h-3.5 w-3.5 text-[var(--accent-orange)]" />
          <span>Connect Gemini API Key</span>
        </label>
        {!compact && (
          <span className="text-[11px] text-[var(--text-secondary)]">
            Or set GEMINI_API_KEY in d:\careeros\.env
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={compact ? 'dock-gemini-key' : 'advisor-gemini-key'}
          type="password"
          value={keyDraft}
          onChange={(e) => setKeyDraft(e.target.value)}
          placeholder="Paste your Gemini API key"
          className={`${
            compact ? 'h-8 rounded-lg px-2.5' : 'h-9 rounded-xl px-3'
          } flex-1 border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-orange)] focus:outline-none`}
        />
        <button
          type="submit"
          disabled={testing || !keyDraft.trim()}
          className={`inline-flex ${
            compact ? 'h-8 rounded-lg px-3 text-[11px]' : 'h-9 rounded-xl px-4 text-xs'
          } items-center justify-center gap-1.5 bg-[var(--accent-orange)] font-semibold text-[#FCFBF7] disabled:opacity-50`}
        >
          {testing ? 'Verifying...' : compact ? 'Verify' : 'Verify & Activate'}
          {!testing && <Check className="h-3.5 w-3.5" />}
        </button>
      </div>

      {status && (
        <p
          role="status"
          aria-live="polite"
          className={`text-[11px] ${status.ok ? 'text-[var(--muted-sage)]' : 'text-[var(--accent-orange)]'}`}
        >
          {status.text}
        </p>
      )}
    </form>
  );
}
