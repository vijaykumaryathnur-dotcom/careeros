import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  ChevronDown,
  Command,
  Compass,
  Dna,
  LayoutDashboard,
  Layers,
  Map as MapIcon,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useCareer } from '../../context/careerStore';
import { AssistantDock } from '../advisor/AssistantDock';
import { SpotlightCommandBar } from '../command/SpotlightCommandBar';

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

export function AppShell() {
  const {
    theme,
    toggleTheme,
    profile,
    tracks,
    activeTrack,
    selectTargetTrack,
    completedMilestonesCount,
    milestones,
    notifications,
    unreadNotificationsCount,
    markAllNotificationsRead,
    searchQuery,
    setSearchQuery,
    skills,
    opportunities,
  } = useCareer();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [trackMenuOpen, setTrackMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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

  const initials = profile.fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sidebarNode = (
    <div className="flex h-full flex-col justify-between px-4 py-5">
      <div>
        {/* Brand Identity */}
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
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-[var(--text-secondary)] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Compact Profile Anchor (inspired by Reference 2 sidebar profile block) */}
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

        {/* Primary Navigation */}
        <nav className="space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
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

      {/* Sidebar Footer */}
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

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] p-2 sm:p-4 lg:p-5 transition-colors duration-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--text-primary)] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-[var(--bg-surface)]"
      >
        Skip to main content
      </a>
      {/* Rounded Application Shell — viewport-locked on desktop so header never clips */}
      <div className="mx-auto flex min-h-[calc(100vh-1rem)] sm:min-h-[calc(100vh-2rem)] lg:h-[calc(100vh-2.5rem)] max-w-[1440px] overflow-x-clip lg:overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[0_24px_60px_-30px_rgba(36,35,31,0.18)]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-[248px] shrink-0 overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:block">
          {sidebarNode}
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 w-[264px] border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              {sidebarNode}
            </aside>
          </div>
        )}

        {/* Right Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col lg:min-h-0">
          {/* Minimal Top Navigation — pinned above scrollable main */}
          <header className="sticky top-0 lg:static z-30 flex h-16 shrink-0 items-center justify-between gap-3 rounded-t-[22px] lg:rounded-tl-none border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 sm:px-6 backdrop-blur-xs">
            <div className="flex items-center gap-3 flex-1 max-w-md">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-primary)] lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-4 w-4" />
              </button>

              {/* Search Input */}
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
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
                  onClick={() => setSpotlightOpen(true)}
                  title="Open Spotlight Command Bar (⌘K)"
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
                        <span className="font-medium text-[var(--text-primary)] truncate pr-2">
                          {res.label}
                        </span>
                        <span className="shrink-0 text-[11px] text-[var(--text-secondary)]">
                          {res.meta}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Controls: Target Role Pill, Theme Switcher, Notifications, Profile */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Target Track Switcher Pill */}
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setTrackMenuOpen((o) => !o)}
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

              {/* Theme Switcher */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
                title={`Theme: ${theme === 'light' ? 'Light' : 'Dark'}`}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
              >
                {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </button>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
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
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        Signals & Updates
                      </span>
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
                            <span className="shrink-0 text-[10px] text-[var(--text-secondary)]">
                              {n.time}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                            {n.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile Button */}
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

          {/* Main Workspace Area — generous pb-28 ensures bottom content clears floating Ask AI dock */}
          <main id="main-content" className="flex-1 overflow-y-auto p-4 pb-28 sm:p-6 sm:pb-28 lg:p-7 lg:pb-28">
            <Outlet />
          </main>
        </div>
      </div>

      <AssistantDock onOpenSpotlight={() => setSpotlightOpen(true)} />
      <SpotlightCommandBar open={spotlightOpen} onClose={() => setSpotlightOpen(false)} />
    </div>
  );
}
