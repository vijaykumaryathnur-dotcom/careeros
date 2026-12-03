import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { CareerProvider } from './context/CareerContext';

const LandingPage = lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const CareerDnaPage = lazy(() => import('./pages/CareerDnaPage').then((m) => ({ default: m.CareerDnaPage })));
const CareerExplorerPage = lazy(() =>
  import('./pages/CareerExplorerPage').then((m) => ({ default: m.CareerExplorerPage }))
);
const SkillIntelligencePage = lazy(() =>
  import('./pages/SkillIntelligencePage').then((m) => ({ default: m.SkillIntelligencePage }))
);
const RoadmapPage = lazy(() => import('./pages/RoadmapPage').then((m) => ({ default: m.RoadmapPage })));
const OpportunitiesPage = lazy(() =>
  import('./pages/OpportunitiesPage').then((m) => ({ default: m.OpportunitiesPage }))
);
const AdvisorPage = lazy(() => import('./pages/AdvisorPage').then((m) => ({ default: m.AdvisorPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

function RouteFallback() {
  return (
    <div className="flex min-h-[240px] items-center justify-center text-xs text-[var(--text-secondary)]">
      Loading workspace...
    </div>
  );
}

/** Root application router with route-level code splitting wrapped in CareerProvider. */
export function App() {
  return (
    <CareerProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />

            <Route element={<AppShell />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/career-dna" element={<CareerDnaPage />} />
              <Route path="/explorer" element={<CareerExplorerPage />} />
              <Route path="/skills" element={<SkillIntelligencePage />} />
              <Route path="/roadmap" element={<RoadmapPage />} />
              <Route path="/opportunities" element={<OpportunitiesPage />} />
              <Route path="/advisor" element={<AdvisorPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </CareerProvider>
  );
}

export default App;
