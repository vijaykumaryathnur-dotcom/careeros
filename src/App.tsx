import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { CareerProvider } from './context/CareerContext';
import { AdvisorPage } from './pages/AdvisorPage';
import { AuthPage } from './pages/AuthPage';
import { CareerDnaPage } from './pages/CareerDnaPage';
import { CareerExplorerPage } from './pages/CareerExplorerPage';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { SettingsPage } from './pages/SettingsPage';
import { SkillIntelligencePage } from './pages/SkillIntelligencePage';

export function App() {
  return (
    <CareerProvider>
      <BrowserRouter>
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
      </BrowserRouter>
    </CareerProvider>
  );
}

export default App;
