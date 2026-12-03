import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Command,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCareer } from '../../context/careerStore';
import { useVoiceAssistant } from '../../hooks/useVoiceAssistant';
import { getPageDoubtSuggestions, parseVoiceCommand } from '../../services/aiAdvisor';
import { AssistantThread } from './AssistantThread';
import { GeminiConnectForm } from './GeminiConnectForm';

interface AssistantDockProps {
  onOpenSpotlight: () => void;
}

const ROUTE_LABEL_MAP: Record<string, string> = {
  '/dashboard': 'Overview',
  '/career-dna': 'Career DNA',
  '/explorer': 'Career Explorer',
  '/skills': 'Skill Intelligence',
  '/roadmap': 'My Roadmap',
  '/opportunities': 'Opportunities',
  '/advisor': 'AI Advisor',
  '/settings': 'Settings',
};

/**
 * Floating bottom-right voice & AI capsule expanding into a context-aware doubt-clearing drawer.
 */
export function AssistantDock({ onOpenSpotlight }: AssistantDockProps) {
  const {
    advisorMessages,
    isGeminiConnected,
    refreshGeminiStatus,
    clearAdvisorChat,
    isAdvisorThinking,
    sendAdvisorPrompt,
    voiceReplyEnabled,
    setVoiceReplyEnabled,
    setTheme,
    selectTargetTrack,
    milestones,
    toggleMilestoneStatus,
  } = useCareer();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [commandToast, setCommandToast] = useState<string | null>(null);
  const [showKeyInput, setShowKeyInput] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const speakRef = useRef<(text: string) => void>(() => {});

  const currentPageLabel = ROUTE_LABEL_MAP[location.pathname] ?? 'CareerOS';
  const suggestions = getPageDoubtSuggestions(location.pathname);

  const handleVoiceTranscript = useCallback(
    async (transcript: string) => {
      const cmd = parseVoiceCommand(transcript);
      if (cmd) {
        if (cmd.type === 'navigate') navigate(cmd.value);
        if (cmd.type === 'theme') setTheme(cmd.value as 'light' | 'dark');
        if (cmd.type === 'track') selectTargetTrack(cmd.value);
        if (cmd.type === 'complete_milestone') {
          const active =
            milestones.find((m) => m.status === 'in_progress') ??
            milestones.find((m) => m.status === 'pending');
          if (active) toggleMilestoneStatus(active.id, 'completed');
        }
        setCommandToast(cmd.confirmation);
        if (voiceReplyEnabled) speakRef.current(cmd.confirmation);
        setTimeout(() => setCommandToast(null), 3500);
        return;
      }

      setOpen(true);
      const res = await sendAdvisorPrompt(transcript, location.pathname, 'doubt');
      if (res && voiceReplyEnabled) speakRef.current(res.reply);
    },
    [
      location.pathname,
      milestones,
      navigate,
      selectTargetTrack,
      sendAdvisorPrompt,
      setTheme,
      toggleMilestoneStatus,
      voiceReplyEnabled,
    ]
  );

  const {
    voiceSupported,
    isListening,
    interimTranscript,
    isSpeaking,
    voiceError,
    toggleListening,
    speakText,
    stopSpeaking,
  } = useVoiceAssistant({ onFinalTranscript: handleVoiceTranscript });

  useEffect(() => {
    speakRef.current = speakText;
  }, [speakText]);

  useEffect(() => {
    if (open) threadEndRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [advisorMessages, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isAdvisorThinking) return;
    const text = input;
    setInput('');
    const res = await sendAdvisorPrompt(text, location.pathname, 'doubt');
    if (res && voiceReplyEnabled && isListening) speakText(res.reply);
  };

  const handleQuickPrompt = async (q: string) => {
    const res = await sendAdvisorPrompt(q, location.pathname, 'doubt');
    if (res && voiceReplyEnabled) speakText(res.reply);
  };

  return (
    <>
      {commandToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-6 z-50 rounded-full border border-[var(--accent-orange)]/40 bg-[var(--bg-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] shadow-lg"
        >
          {commandToast}
        </div>
      )}

      {!open && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)]/95 p-1.5 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.28)] backdrop-blur-md">
          <button
            type="button"
            onClick={onOpenSpotlight}
            title="Open Command & Search (⌘K)"
            aria-label="Open Spotlight Command Bar"
            className="hidden sm:inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
          >
            <Command className="h-3 w-3" />
            <span>K</span>
          </button>

          <button
            type="button"
            onClick={toggleListening}
            aria-label={isListening ? 'Stop voice command' : 'Start voice command'}
            title={voiceSupported ? 'Speak a doubt or voice command' : 'Voice unsupported in this browser'}
            className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
              isListening
                ? 'bg-[var(--accent-orange)] text-[#FCFBF7]'
                : 'bg-[var(--bg-inset)] text-[var(--text-primary)] hover:bg-[var(--accent-orange-soft)] hover:text-[var(--accent-orange)]'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            <span>{isListening ? 'Listening' : 'Voice'}</span>
          </button>

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-3.5 text-xs font-semibold text-[var(--bg-surface)] transition-colors hover:bg-[var(--accent-orange)] hover:text-[#FCFBF7]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ask AI</span>
          </button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/25 backdrop-blur-[2px]">
          <div
            className="apple-ease flex h-full w-full max-w-[440px] flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)]/98 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="CareerOS AI & Voice Assistant"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-orange-soft)] text-[var(--accent-orange)]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                      CareerOS Assistant
                    </h2>
                    <span className="rounded-full border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                      {currentPageLabel}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--text-secondary)]">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isGeminiConnected ? 'bg-[var(--muted-sage)]' : 'bg-[var(--accent-orange)]'
                        }`}
                      />
                      {isGeminiConnected ? 'Gemini Live' : 'Demo mode'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowKeyInput((v) => !v)}
                      aria-expanded={showKeyInput}
                      className="text-[10px] font-semibold text-[var(--accent-orange)] hover:underline"
                    >
                      {isGeminiConnected ? 'Change Key' : 'Connect Gemini'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={clearAdvisorChat}
                  aria-label="Reset chat thread"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isSpeaking) stopSpeaking();
                    setVoiceReplyEnabled(!voiceReplyEnabled);
                  }}
                  aria-label={voiceReplyEnabled ? 'Mute voice replies' : 'Enable voice replies'}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  {voiceReplyEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI Assistant"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {showKeyInput && (
              <GeminiConnectForm
                compact
                onSuccess={async () => {
                  await refreshGeminiStatus();
                  setTimeout(() => setShowKeyInput(false), 1200);
                }}
              />
            )}

            {(isListening || interimTranscript || voiceError) && (
              <div aria-live="polite" className="border-b border-[var(--border-subtle)] bg-[var(--accent-orange-soft)] px-5 py-2.5">
                {isListening ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--text-primary)]">
                      {interimTranscript || 'Listening — ask a question or say "Open Career Explorer"...'}
                    </span>
                    <button type="button" onClick={toggleListening} className="text-[11px] font-semibold text-[var(--accent-orange)]">
                      Stop
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-[var(--text-primary)]">{voiceError}</p>
                )}
              </div>
            )}

            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4" aria-live="polite">
              <AssistantThread
                messages={advisorMessages}
                userLabel="You"
                isThinking={isAdvisorThinking}
                isSpeaking={isSpeaking}
                onSpeak={speakText}
                onStopSpeaking={stopSpeaking}
                onSelectChip={handleQuickPrompt}
                compact
              />
              <div ref={threadEndRef} />
            </div>

            <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                Suggested for {currentPageLabel}
              </p>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {suggestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleQuickPrompt(q)}
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-2.5 py-1 text-[11px] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-orange)] hover:text-[var(--text-primary)]"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleListening}
                  aria-label={isListening ? 'Stop microphone' : 'Speak question'}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    isListening
                      ? 'border-[var(--accent-orange)] bg-[var(--accent-orange)] text-[#FCFBF7]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-[var(--text-primary)] hover:border-[var(--accent-orange)]'
                  }`}
                >
                  {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <label htmlFor="dock-chat-input" className="sr-only">
                  Ask CareerOS Assistant
                </label>
                <input
                  id="dock-chat-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about gaps, readiness, next steps, or speak..."
                  className="h-10 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-3.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-orange)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isAdvisorThinking || !input.trim()}
                  aria-label="Send message"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--text-primary)] text-[var(--bg-surface)] hover:bg-[var(--accent-orange)] hover:text-[#FCFBF7] disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
