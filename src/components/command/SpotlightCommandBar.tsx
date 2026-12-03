import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, Moon, Search, Sparkles, Sun, X } from 'lucide-react';
import { useCareer } from '../../context/careerStore';

interface SpotlightCommandBarProps {
  open: boolean;
  onClose: () => void;
}

const ROUTES = [
  { label: 'Overview Dashboard', path: '/dashboard', meta: 'Telemetry & Readiness' },
  { label: 'Career DNA', path: '/career-dna', meta: 'Cognitive Profile' },
  { label: 'Career Explorer', path: '/explorer', meta: 'Benchmark Tracks' },
  { label: 'Skill Intelligence', path: '/skills', meta: 'Gaps & Calibration' },
  { label: 'My Roadmap', path: '/roadmap', meta: 'Phased Milestones' },
  { label: 'Opportunities', path: '/opportunities', meta: 'Matched Roles' },
  { label: 'AI Career Advisor', path: '/advisor', meta: 'Live Doubt & Coach' },
  { label: 'Settings', path: '/settings', meta: 'Theme & Integrations' },
];

export function SpotlightCommandBar({ open, onClose }: SpotlightCommandBarProps) {
  const { theme, toggleTheme, tracks, selectTargetTrack, sendAdvisorPrompt } = useCareer();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      }
      if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filteredRoutes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ROUTES;
    return ROUTES.filter(
      (r) => r.label.toLowerCase().includes(q) || r.meta.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  const handleAskInline = async () => {
    if (!query.trim()) return;
    const text = query.trim();
    setQuery('');
    onClose();
    navigate('/advisor');
    await sendAdvisorPrompt(text, '/advisor');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/35 px-4 pt-20 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Spotlight Command Bar"
      >
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
          <Search className="h-4 w-4 text-[var(--text-secondary)]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim() && filteredRoutes.length === 0) {
                handleAskInline();
              }
            }}
            placeholder="Jump to any page, switch theme, or ask CareerOS AI..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            aria-label="Close Spotlight"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {query.trim() && (
            <button
              type="button"
              onClick={handleAskInline}
              className="mb-2 flex w-full items-center justify-between rounded-xl border border-[var(--accent-orange)]/30 bg-[var(--accent-orange-soft)] px-3.5 py-2.5 text-left text-xs font-medium text-[var(--text-primary)]"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-orange)]" />
                Ask AI Advisor: “{query.trim()}”
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[var(--accent-orange)]" />
            </button>
          )}

          <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
            Navigation
          </p>
          <div className="space-y-0.5">
            {filteredRoutes.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  setQuery('');
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-[var(--bg-inset)]"
              >
                <span className="font-medium text-[var(--text-primary)]">{item.label}</span>
                <span className="text-[11px] text-[var(--text-secondary)]">{item.meta}</span>
              </button>
            ))}
          </div>

          <p className="mt-3 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
            Quick Actions
          </p>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                toggleTheme();
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-[var(--bg-inset)]"
            >
              <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                Switch to {theme === 'light' ? 'Dark Workspace' : 'Editorial Light'}
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">Appearance</span>
            </button>

            {tracks.slice(0, 2).map((tr) => (
              <button
                key={tr.id}
                type="button"
                onClick={() => {
                  selectTargetTrack(tr.id);
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-[var(--bg-inset)]"
              >
                <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                  <Compass className="h-3.5 w-3.5 text-[var(--accent-orange)]" />
                  Switch Target Track → {tr.title}
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">{tr.marketDemandDelta}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
