import { NavLink, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Compass,
  Dna,
  LayoutDashboard,
  Layers,
  Map as MapIcon,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { useCareer } from '../../context/careerStore';

const NAV_ITEMS = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Career DNA', to: '/career-dna', icon: Dna },
  { label: 'Career Explorer', to: '/explorer', icon: Compass },
  { label: 'Skill Intelligence', to: '/skills', icon: Layers },
  { label: 'My Roadmap', to: '/roadmap', icon: MapIcon },
  { label: 'Opportunities', to: '/opportunities', icon: Briefcase },
  { label: 'AI Advisor', to: '/advisor', icon: Sparkles },
  { label: 'Settings', to: '/settings', icon: Settings },
];

interface SidebarNavProps {
  onCloseMobile?: () => void;
}

/** Primary workspace sidebar navigation with profile anchor and roadmap counter. */
export function SidebarNav({ onCloseMobile }: SidebarNavProps) {
  const { profile, activeTrack, completedMilestonesCount, milestones } = useCareer();
  const navigate = useNavigate();

  const initials = profile.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex h-full flex-col justify-between px-4 py-5">
      <div>
        <div className="mb-5 flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 text-left group"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--text-primary)] text-[var(--bg-surface)] transition-colors group-hover:bg-[var(--accent-orange)]">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-orange)] group-hover:bg-white" />
            </span>
            <div>
              <span className="font-display text-[17px] font-bold tracking-tight text-[var(--text-primary)]">
                CareerOS
              </span>
              <span className="block text-[10px] uppercase tracking-[0.14em] text-[var(--text-secondary)]">
                Operating System
              </span>
            </div>
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] lg:hidden"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mb-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-primary)]">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                {profile.fullName}
              </p>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                {activeTrack.title}
              </p>
            </div>
          </div>
        </div>

        <nav className="space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  [
                    'flex items-center justify-between rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors',
                    isActive
                      ? 'bg-[var(--accent-orange)] text-[#FCFBF7] shadow-xs dark:bg-[var(--accent-orange)] dark:text-[#151515]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 ${
                          isActive ? 'text-current' : 'text-[var(--text-secondary)]'
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.to === '/roadmap' && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                          isActive
                            ? 'bg-black/15 text-current'
                            : 'bg-[var(--bg-inset)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {completedMilestonesCount}/{milestones.length}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-3">
        <button
          type="button"
          onClick={() => navigate('/onboarding')}
          className="w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]"
        >
          Recalibrate Onboarding →
        </button>
      </div>
    </div>
  );
}
