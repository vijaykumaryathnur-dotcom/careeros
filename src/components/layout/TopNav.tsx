import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, Command, Menu, Moon, Search, Sun } from 'lucide-react';
import { useCareer } from '../../context/careerStore';

interface TopNavProps {
  onOpenMobileMenu: () => void;
  onOpenSpotlight: () => void;
}

/** Pinned workspace top navigation with live search, track switcher, theme toggle, notifications, and profile link. */
export function TopNav({ onOpenMobileMenu, onOpenSpotlight }: TopNavProps) {
  const {
    theme,
    toggleTheme,
    profile,
    tracks,
    activeTrack,
    selectTargetTrack,
    milestones,
    notifications,
    unreadNotificationsCount,
    markAllNotificationsRead,
    searchQuery,
    setSearchQuery,
    skills,
    opportunities,
  } = useCareer();

  const [notifOpen, setNotifOpen] = useState(false);
  const [trackMenuOpen, setTrackMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const initials = profile.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ label: string; meta: string; to: string }> = [];

    skills.forEach((s) => {
      if (s.name.toLowerCase().includes(q) || s.domain.toLowerCase().includes(q)) {
        results.push({ label: s.name, meta: `Skill · ${s.currentLevel}%`, to: '/skills' });
      }
    });
    opportunities.forEach((o) => {
      if (o.company.toLowerCase().includes(q) || o.role.toLowerCase().includes(q)) {
        results.push({ label: `${o.company} — ${o.role}`, meta: 'Opportunity', to: '/opportunities' });
      }
    });
    tracks.forEach((t) => {
      if (t.title.toLowerCase().includes(q)) {
        results.push({ label: t.title, meta: 'Career Track', to: '/explorer' });
      }
    });
    milestones.forEach((m) => {
      if (m.title.toLowerCase().includes(q)) {
        results.push({ label: m.title, meta: `Roadmap · ${m.dueLabel}`, to: '/roadmap' });
      }
    });
    return results.slice(0, 6);
  }, [searchQuery, skills, opportunities, tracks, milestones]);

  return (
    <header className="sticky top-0 lg:static z-30 flex h-16 shrink-0 items-center justify-between gap-3 rounded-t-[22px] lg:rounded-tl-none border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 sm:px-6 backdrop-blur-xs">
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-primary)] lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
          <label htmlFor="workspace-search" className="sr-only">
            Search skills, roles, or roadmap milestones
          </label>
          <input
            id="workspace-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            placeholder="Search skills, roles, roadmap..."
            className="h-9 w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 pl-9 pr-14 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-orange)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onOpenSpotlight}
            title="Open Spotlight Command Bar (⌘K)"
            aria-label="Open Spotlight Command Bar"
            className="absolute right-1.5 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:inline-flex"
          >
            <Command className="h-2.5 w-2.5" />K
          </button>

          {searchFocused && searchResults.length > 0 && (
            <div className="absolute left-0 right-0 top-11 z-40 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 shadow-lg">
              {searchResults.map((res, idx) => (
                <button
                  key={`${res.label}-${idx}`}
                  type="button"
                  onMouseDown={() => {
                    navigate(res.to);
                    setSearchQuery('');
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-[var(--bg-inset)]"
                >
                  <span className="font-medium text-[var(--text-primary)] truncate pr-2">{res.label}</span>
                  <span className="shrink-0 text-[11px] text-[var(--text-secondary)]">{res.meta}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        <div className="relative hidden sm:block">
          <button
            type="button"
            onClick={() => setTrackMenuOpen((o) => !o)}
            aria-expanded={trackMenuOpen}
            className="flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <span className="h-2 w-2 rounded-full bg-[var(--accent-orange)]" />
            <span className="max-w-[150px] truncate">{activeTrack.title}</span>
            <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
          </button>
          {trackMenuOpen && (
            <div className="absolute right-0 top-11 z-40 w-64 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1.5 shadow-lg">
              <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                Active Target Track
              </p>
              {tracks.map((track) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => {
                    selectTargetTrack(track.id);
                    setTrackMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs ${
                    track.id === activeTrack.id
                      ? 'bg-[var(--accent-orange-soft)] font-semibold text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{track.title}</span>
                  <span className="text-[11px] tabular-nums">{track.marketDemandDelta}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          title={`Theme: ${theme === 'light' ? 'Light' : 'Dark'}`}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
          >
            <Bell className="h-4 w-4" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--accent-orange)]" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-11 z-40 w-80 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 shadow-xl">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-primary)]">Signals & Updates</span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-[11px] font-medium text-[var(--accent-orange)] hover:underline"
                >
                  Mark all read
                </button>
              </div>
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-lg border p-2.5 ${
                      n.read
                        ? 'border-[var(--border-subtle)] bg-transparent'
                        : 'border-[var(--accent-orange)]/30 bg-[var(--accent-orange-soft)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-[var(--text-primary)]">{n.title}</p>
                      <span className="shrink-0 text-[10px] text-[var(--text-secondary)]">{n.time}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">{n.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate(location.pathname === '/settings' ? '/auth' : '/settings')}
          className="flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 py-1 pl-1 pr-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--text-primary)] text-[11px] font-semibold text-[var(--bg-surface)]">
            {initials}
          </span>
          <span className="hidden md:inline">{profile.fullName.split(' ')[0]}</span>
        </button>
      </div>
    </header>
  );
}
