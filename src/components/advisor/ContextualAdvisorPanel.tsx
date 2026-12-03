import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Send, Sparkles } from 'lucide-react';
import { useCareer } from '../../context/CareerContext';

const QUICK_PROMPTS = [
  'Explain my top skill gap',
  'What should I build this week?',
  'Why do these roles match me?',
];

export function ContextualAdvisorPanel() {
  const {
    advisorInsights,
    advisorMessages,
    advisorEngine,
    isAdvisorThinking,
    sendAdvisorPrompt,
  } = useCareer();
  const [input, setInput] = useState('');
  const navigate = useNavigate();

  const latestReply = [...advisorMessages].reverse().find((m) => m.role === 'assistant');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isAdvisorThinking) return;
    const text = input;
    setInput('');
    await sendAdvisorPrompt(text);
  };

  return (
    <section
      aria-label="Contextual AI Career Advisor"
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-orange-soft)] text-[var(--accent-orange)]">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div>
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Contextual Career Intelligence
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {advisorEngine === 'remote-llm'
                ? 'Live AI endpoint connected'
                : 'Modular heuristic analyzer · adapts live to roadmap & skills'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/advisor')}
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-orange)]"
        >
          Full Advisor Workspace
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 3 Structured Insight Pillars */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {advisorInsights.map((insight) => (
          <div
            key={insight.id}
            className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/45 p-3.5"
          >
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--accent-orange)]">
                {insight.label}
              </span>
              <p className="mt-1 text-xs font-semibold text-[var(--text-primary)]">
                {insight.title}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                {insight.rationale}
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate(insight.actionRoute)}
              className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-primary)] hover:text-[var(--accent-orange)]"
            >
              {insight.actionLabel}
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Latest Contextual Briefing + Inline Query Bar (inspired by Reference 2a prompt strip) */}
      {latestReply && (
        <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
              {latestReply.contextTag ?? 'Advisor Synthesis'}
            </span>
            <span className="text-[10px] text-[var(--text-secondary)]">
              {latestReply.timestamp}
            </span>
          </div>
          <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--text-primary)]">
            {latestReply.content}
          </p>
          {latestReply.notice && (
            <p className="mt-1.5 text-[10px] text-[var(--text-secondary)]">{latestReply.notice}</p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask CareerOS about a skill gap, weekly priority, or opportunity fit..."
          className="h-10 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 px-3.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-orange)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isAdvisorThinking || !input.trim()}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--text-primary)] px-4 text-xs font-semibold text-[var(--bg-surface)] transition-colors hover:bg-[var(--accent-orange)] hover:text-[#FCFBF7] disabled:opacity-45"
        >
          <span>{isAdvisorThinking ? 'Analyzing...' : 'Ask Advisor'}</span>
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendAdvisorPrompt(q)}
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-orange)] hover:text-[var(--text-primary)]"
          >
            {q}
          </button>
        ))}
      </div>
    </section>
  );
}
