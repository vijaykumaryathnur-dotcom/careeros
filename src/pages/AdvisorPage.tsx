import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, KeyRound, Mic, MicOff, RotateCcw, Send, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { MetricInfoTip } from '../components/ui/MetricInfoTip';
import { useCareer } from '../context/CareerContext';
import { useVoiceAssistant } from '../hooks/useVoiceAssistant';
import {
  parseVoiceCommand,
  setStoredGeminiKey,
  testGeminiConnection,
  type AdvisorCoachMode,
} from '../services/aiAdvisor';

const MODES: Array<{ id: AdvisorCoachMode; label: string; prompts: string[] }> = [
  {
    id: 'doubt',
    label: 'Doubt Resolver',
    prompts: [
      'What are my biggest gaps?',
      'How do I improve Eval Harnesses?',
      'Explain my readiness score',
    ],
  },
  {
    id: 'coach',
    label: 'Communication Coach',
    prompts: [
      'How should I pitch my profile to Linear?',
      'Which role fits me best?',
      'Am I ready for Design Technologist?',
    ],
  },
  {
    id: 'sprint',
    label: 'Weekly Execution',
    prompts: [
      'What should I do next?',
      'Break down my active milestone into daily steps',
    ],
  },
];

export function AdvisorPage() {
  const {
    profile,
    activeTrack,
    readinessScore,
    skillFitScore,
    advisorMessages,
    advisorInsights,
    isGeminiConnected,
    refreshGeminiStatus,
    clearAdvisorChat,
    isAdvisorThinking,
    sendAdvisorPrompt,
    completedMilestonesCount,
    milestones,
    voiceReplyEnabled,
    setVoiceReplyEnabled,
    setTheme,
    selectTargetTrack,
  } = useCareer();

  const [prompt, setPrompt] = useState('');
  const [coachMode, setCoachMode] = useState<AdvisorCoachMode>('doubt');
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [keyDraft, setKeyDraft] = useState('');
  const [keyFeedback, setKeyFeedback] = useState<{ ok?: boolean; text: string } | null>(null);
  const [testingKey, setTestingKey] = useState(false);

  const navigate = useNavigate();
  const speakRef = useRef<(text: string) => void>(() => {});

  const handleVoiceTranscript = useCallback(
    async (transcript: string) => {
      const cmd = parseVoiceCommand(transcript);
      if (cmd) {
        if (cmd.type === 'navigate') navigate(cmd.value);
        if (cmd.type === 'theme') setTheme(cmd.value as 'light' | 'dark');
        if (cmd.type === 'track') selectTargetTrack(cmd.value);
        return;
      }
      const res = await sendAdvisorPrompt(transcript, '/advisor', coachMode);
      if (res && voiceReplyEnabled) {
        speakRef.current(res.reply);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [voiceReplyEnabled, coachMode]
  );

  const {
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

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isAdvisorThinking) return;
    const text = prompt;
    setPrompt('');
    await sendAdvisorPrompt(text, '/advisor', coachMode);
  };

  const handleConnectGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyDraft.trim()) return;
    setTestingKey(true);
    setKeyFeedback(null);
    const result = await testGeminiConnection(keyDraft.trim());
    setTestingKey(false);
    if (result.ok) {
      setStoredGeminiKey(keyDraft.trim());
      await refreshGeminiStatus();
      setKeyFeedback({ ok: true, text: result.detail });
      setTimeout(() => setShowKeyBox(false), 1200);
    } else {
      setKeyFeedback({ ok: false, text: result.detail });
    }
  };

  const activeModeObj = MODES.find((m) => m.id === coachMode) ?? MODES[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-orange)]">
            Voice-First Career & Technical Intelligence
          </span>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold">AI Career Advisor</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowKeyBox((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold ${
              isGeminiConnected
                ? 'border-[var(--muted-sage)]/50 bg-[var(--muted-sage-soft)] text-[var(--text-primary)]'
                : 'border-[var(--accent-orange)]/50 bg-[var(--accent-orange-soft)] text-[var(--accent-orange)]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            {isGeminiConnected ? 'Gemini Live · Connected' : 'Connect Gemini API Key'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (isSpeaking) stopSpeaking();
              setVoiceReplyEnabled(!voiceReplyEnabled);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-primary)]"
          >
            {voiceReplyEnabled ? <Volume2 className="h-3.5 w-3.5 text-[var(--accent-orange)]" /> : <VolumeX className="h-3.5 w-3.5" />}
            {voiceReplyEnabled ? 'Voice Replies On' : 'Voice Muted'}
          </button>

          <button
            type="button"
            onClick={clearAdvisorChat}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      {showKeyBox && (
        <form
          onSubmit={handleConnectGemini}
          className="rounded-2xl border border-[var(--accent-orange)]/40 bg-[var(--bg-surface)] p-4 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold">
              Connect Gemini API Key for live generative answers
            </p>
            <span className="text-[11px] text-[var(--text-secondary)]">
              Or set GEMINI_API_KEY in d:\careeros\.env
            </span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="password"
              value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              placeholder="Paste your Gemini API key"
              className="h-9 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-orange)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={testingKey || !keyDraft.trim()}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-orange)] px-4 text-xs font-semibold text-[#FCFBF7] disabled:opacity-50"
            >
              {testingKey ? 'Verifying...' : 'Verify & Activate'}
              {!testingKey && <Check className="h-3.5 w-3.5" />}
            </button>
          </div>
          {keyFeedback && (
            <p className={`text-xs ${keyFeedback.ok ? 'text-[var(--muted-sage)]' : 'text-[var(--accent-orange)]'}`}>
              {keyFeedback.text}
            </p>
          )}
        </form>
      )}

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setCoachMode(m.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                coachMode === m.id
                  ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        {!isGeminiConnected && (
          <span className="text-[11px] text-[var(--text-secondary)]">
            Demo mode: connect a Gemini key for live generative answers
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 8 cols: Advisor Thread */}
        <section className="flex min-h-[540px] flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-8">
          <div className="space-y-4 overflow-y-auto pr-1">
            {(isListening || interimTranscript || voiceError) && (
              <div className="rounded-xl border border-[var(--accent-orange)]/35 bg-[var(--accent-orange-soft)] px-4 py-2.5 text-xs">
                {isListening
                  ? interimTranscript || 'Listening — ask any doubt or say a voice command...'
                  : voiceError}
              </div>
            )}

            {advisorMessages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl border p-4 ${
                  msg.role === 'assistant'
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55'
                    : 'ml-auto max-w-xl border-[var(--accent-orange)]/35 bg-[var(--accent-orange-soft)]'
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <span>
                    {msg.role === 'assistant'
                      ? msg.contextTag ?? 'CareerOS Advisor'
                      : profile.fullName}
                  </span>
                  <div className="flex items-center gap-3">
                    {msg.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() => (isSpeaking ? stopSpeaking() : speakText(msg.content))}
                        className="inline-flex items-center gap-1 hover:text-[var(--accent-orange)]"
                      >
                        <Volume2 className="h-3 w-3" />
                        {isSpeaking ? 'Stop' : 'Speak'}
                      </button>
                    )}
                    <span>{msg.timestamp}</span>
                  </div>
                </div>
                <p className="whitespace-pre-line text-xs sm:text-[13px] leading-relaxed text-[var(--text-primary)]">
                  {msg.content}
                </p>

                {msg.suggestedChips && msg.suggestedChips.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {msg.suggestedChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={async () => {
                          const res = await sendAdvisorPrompt(chip, '/advisor', coachMode);
                          if (res && voiceReplyEnabled) speakText(res.reply);
                        }}
                        className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-orange)] hover:text-[var(--accent-orange)]"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}

                {msg.notice && (
                  <p className="mt-2.5 text-[10px] text-[var(--text-secondary)]">{msg.notice}</p>
                )}
              </div>
            ))}
          </div>

          <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {activeModeObj.prompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={async () => {
                    const res = await sendAdvisorPrompt(q, '/advisor', coachMode);
                    if (res && voiceReplyEnabled) speakText(res.reply);
                  }}
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-orange)] hover:text-[var(--text-primary)]"
                >
                  {q}
                </button>
              ))}
            </div>

            <form onSubmit={handleSend} className="flex gap-2">
              <button
                type="button"
                onClick={toggleListening}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  isListening
                    ? 'border-[var(--accent-orange)] bg-[var(--accent-orange)] text-[#FCFBF7]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-[var(--text-primary)] hover:border-[var(--accent-orange)]'
                }`}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask about next steps, gaps, readiness, or tap the mic..."
                className="h-11 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-orange)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isAdvisorThinking || !prompt.trim()}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[var(--text-primary)] px-4 text-xs font-semibold text-[var(--bg-surface)] hover:bg-[var(--accent-orange)] hover:text-[#FCFBF7] disabled:opacity-45"
              >
                <span>{isAdvisorThinking ? 'Thinking...' : 'Send'}</span>
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </section>

        {/* Right 4 cols: Live Grounding Context */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent-orange)]" />
              <h2 className="font-display text-sm font-semibold">Live Context Snapshot</h2>
            </div>
            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Target Track</dt>
                <dd className="font-semibold">{activeTrack.title}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="flex items-center gap-1 text-[var(--text-secondary)]">
                  <span>Skill Fit</span>
                  <MetricInfoTip text="Proficiency match against target skill benchmarks (skills only)." />
                </dt>
                <dd className="font-semibold tabular-nums">{skillFitScore}%</dd>
              </div>
              <div className="flex justify-between">
                <dt className="flex items-center gap-1 text-[var(--text-secondary)]">
                  <span>Role Readiness</span>
                  <MetricInfoTip text="Role Readiness combines Skill Fit (72%) + Roadmap Milestone completion (28%)." />
                </dt>
                <dd className="font-semibold tabular-nums">{readinessScore}%</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Milestones Done</dt>
                <dd className="font-semibold tabular-nums">
                  {completedMilestonesCount}/{milestones.length}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--text-secondary)]">Weekly Capacity</dt>
                <dd className="font-semibold tabular-nums">{profile.weeklyHoursTarget} hrs/wk</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
            <h2 className="font-display text-sm font-semibold">Active Recommendations</h2>
            {advisorInsights.map((ins) => (
              <div
                key={ins.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-3"
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-orange)]">
                  {ins.label}
                </p>
                <p className="mt-0.5 text-xs font-semibold">{ins.title}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {ins.rationale}
                </p>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
