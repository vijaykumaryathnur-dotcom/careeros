import { Volume2 } from 'lucide-react';
import type { AdvisorMessage } from '../../types/career';

interface AssistantThreadProps {
  messages: AdvisorMessage[];
  userLabel: string;
  isThinking: boolean;
  isSpeaking: boolean;
  onSpeak: (text: string) => void;
  onStopSpeaking: () => void;
  onSelectChip: (chip: string) => void;
  compact?: boolean;
}

/**
 * Shared message list renderer used by both the floating AssistantDock and full-page AdvisorPage.
 */
export function AssistantThread({
  messages,
  userLabel,
  isThinking,
  isSpeaking,
  onSpeak,
  onStopSpeaking,
  onSelectChip,
  compact = false,
}: AssistantThreadProps) {
  return (
    <>
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`rounded-2xl border ${compact ? 'p-3.5' : 'p-4'} ${
            msg.role === 'assistant'
              ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55'
              : `${compact ? 'ml-8' : 'ml-auto max-w-xl'} border-[var(--accent-orange)]/30 bg-[var(--accent-orange-soft)]`
          }`}
        >
          <div className="mb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <span>{msg.role === 'assistant' ? msg.contextTag ?? 'CareerOS Advisor' : userLabel}</span>
            <div className="flex items-center gap-3">
              {msg.role === 'assistant' && (
                <button
                  type="button"
                  onClick={() => (isSpeaking ? onStopSpeaking() : onSpeak(msg.content))}
                  className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--accent-orange)]"
                >
                  <Volume2 className="h-3 w-3" />
                  {isSpeaking ? 'Stop' : 'Speak'}
                </button>
              )}
              {!compact && <span>{msg.timestamp}</span>}
            </div>
          </div>

          <p
            className={`whitespace-pre-line leading-relaxed text-[var(--text-primary)] ${
              compact ? 'text-xs' : 'text-xs sm:text-[13px]'
            }`}
          >
            {msg.content}
          </p>

          {msg.suggestedChips && msg.suggestedChips.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {msg.suggestedChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => onSelectChip(chip)}
                  className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-orange)] hover:text-[var(--accent-orange)]"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {msg.notice && (
            <p className="mt-2 text-[10px] text-[var(--text-secondary)]">{msg.notice}</p>
          )}
        </div>
      ))}

      {isThinking && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 p-3.5 text-xs text-[var(--text-secondary)]">
          Thinking...
        </div>
      )}
    </>
  );
}
