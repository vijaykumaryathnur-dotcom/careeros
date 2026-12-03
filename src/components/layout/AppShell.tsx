import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AssistantDock } from '../advisor/AssistantDock';
import { SpotlightCommandBar } from '../command/SpotlightCommandBar';
import { SidebarNav } from './SidebarNav';
import { TopNav } from './TopNav';

/**
 * Rounded CareerOS workspace shell pinning navigation and top controls above a scrollable main pane.
 */
export function AppShell() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [spotlightOpen, setSpotlightOpen] = useState(false);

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

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] p-2 sm:p-4 lg:p-5 transition-colors duration-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--text-primary)] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-[var(--bg-surface)]"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex min-h-[calc(100vh-1rem)] sm:min-h-[calc(100vh-2rem)] lg:h-[calc(100vh-2.5rem)] max-w-[1440px] overflow-x-clip lg:overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[0_24px_60px_-30px_rgba(36,35,31,0.18)]">
        <aside className="hidden w-[248px] shrink-0 overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:block">
          <SidebarNav />
        </aside>

        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
            <aside className="relative z-10 w-[264px] border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <SidebarNav onCloseMobile={() => setMobileMenuOpen(false)} />
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col lg:min-h-0">
          <TopNav
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onOpenSpotlight={() => setSpotlightOpen(true)}
          />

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
