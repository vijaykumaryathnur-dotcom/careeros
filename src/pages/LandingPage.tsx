import { useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, Layers, Moon, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import { useCareer } from '../context/CareerContext';

export function LandingPage() {
  const navigate = useNavigate();
  const { theme, toggleTheme, tracks, readinessScore, averageOpportunityMatch } = useCareer();

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Top Editorial Bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--text-primary)] text-[var(--bg-surface)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-orange)]" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight">CareerOS</span>
        </div>

        <nav className="hidden items-center gap-7 text-xs font-medium text-[var(--text-secondary)] md:flex">
          <a href="#telemetry" className="hover:text-[var(--text-primary)]">
            Telemetry
          </a>
          <a href="#tracks" className="hover:text-[var(--text-primary)]">
            Career Tracks
          </a>
          <button type="button" onClick={() => navigate('/auth')} className="hover:text-[var(--text-primary)]">
            Sign in
          </button>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--text-primary)] px-4 text-xs font-semibold text-[var(--bg-surface)] hover:bg-[var(--accent-orange)] hover:text-[#FCFBF7]"
          >
            Open Demo OS
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Main Chamfered Swiss Hero Card (Reference 1 inspiration) */}
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-6">
        <section className="editorial-chamfer border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10 lg:p-12">
          <div className="mb-6 flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-primary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-orange)]" />
              CareerOS 2.0 · Student & Early-Career Intelligence
            </span>
            <div className="swiss-hatch-rule flex-1" />
            <span className="text-[11px] text-[var(--text-secondary)]">Swiss Edition</span>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <h1 className="font-display text-4xl font-semibold leading-[1.03] tracking-tight sm:text-5xl lg:text-[56px]">
                The operating system behind deliberate careers.
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                Map your Career DNA, measure real skill gaps against frontier engineering tracks, execute structured roadmaps, and align with high-fit opportunities—all inside one calm editorial workspace.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--accent-orange)] px-5 text-xs font-semibold text-[#FCFBF7] transition-opacity hover:opacity-90"
                >
                  Launch Interactive Demo
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/onboarding')}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)]"
                >
                  Start Student Onboarding
                </button>
              </div>
            </div>

            {/* Live Editorial Telemetry Preview */}
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--border-subtle)] lg:col-span-4">
              <div className="bg-[var(--bg-canvas)]/60 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                  Readiness Index
                </p>
                <p className="mt-2 font-editorial text-4xl leading-none tabular-nums">
                  {readinessScore}%
                </p>
              </div>
              <div className="bg-[var(--bg-canvas)]/60 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                  Role Alignment
                </p>
                <p className="mt-2 font-editorial text-4xl leading-none text-[var(--accent-orange)] tabular-nums">
                  {averageOpportunityMatch}%
                </p>
              </div>
              <div className="col-span-2 bg-[var(--bg-surface)] p-4">
                <p className="text-[11px] font-medium text-[var(--text-primary)]">
                  Transparent Demo & Supabase Architecture
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  Explore with realistic demo telemetry or connect your Supabase project for live persistence.
                </p>
              </div>
            </div>
          </div>

          {/* 3 Editorial Pillars */}
          <div
            id="telemetry"
            className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--border-subtle)] md:grid-cols-3"
          >
            <div className="bg-[var(--bg-surface)] p-5">
              <Compass className="h-4 w-4 text-[var(--accent-orange)]" />
              <h2 className="mt-3 font-display text-sm font-semibold">Career DNA & Tracks</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Benchmark your cognitive work style and domain proficiency against curated engineering roles.
              </p>
            </div>
            <div className="bg-[var(--bg-surface)] p-5">
              <Layers className="h-4 w-4 text-[var(--text-primary)]" />
              <h2 className="mt-3 font-display text-sm font-semibold">Skill & Roadmap Telemetry</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Every completed milestone and logged study hour updates your readiness index in real time.
              </p>
            </div>
            <div className="bg-[var(--bg-surface)] p-5">
              <Sparkles className="h-4 w-4 text-[var(--accent-orange)]" />
              <h2 className="mt-3 font-display text-sm font-semibold">Contextual AI Advisor</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Modular guidance grounded in your live gaps and roadmap—never generic chatbot fluff.
              </p>
            </div>
          </div>
        </section>

        {/* Curated Track Strip */}
        <section id="tracks" className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Benchmarked Career Tracks</h2>
            <button
              type="button"
              onClick={() => navigate('/explorer')}
              className="text-xs font-medium text-[var(--accent-orange)] hover:underline"
            >
              Compare all tracks →
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tracks.map((track) => (
              <div
                key={track.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                      {track.category}
                    </span>
                    <span className="text-xs font-semibold text-[var(--accent-orange)] tabular-nums">
                      {track.marketDemandDelta}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-semibold">{track.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {track.summary}
                  </p>
                </div>
                <p className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-xs font-medium text-[var(--text-primary)] tabular-nums">
                  {track.compensationRange}
                </p>
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--muted-sage)]" />
            CareerOS · Modular React, TypeScript, Recharts & Supabase Architecture
          </span>
          <button
            type="button"
            onClick={() => navigate('/auth')}
            className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-orange)]"
          >
            Sign in or configure workspace →
          </button>
        </footer>
      </main>
    </div>
  );
}
