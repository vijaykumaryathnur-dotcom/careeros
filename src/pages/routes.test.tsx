import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ContextualAdvisorPanel } from '../components/advisor/ContextualAdvisorPanel';
import { SpotlightCommandBar } from '../components/command/SpotlightCommandBar';
import { CareerProvider } from '../context/CareerContext';
import { AuthPage } from './AuthPage';
import { LandingPage } from './LandingPage';
import { OnboardingPage } from './OnboardingPage';
import { OpportunitiesPage } from './OpportunitiesPage';

describe('Full route coverage & interactive components', () => {
  it('renders LandingPage hero metrics and benchmarked tracks', () => {
    render(
      <CareerProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </CareerProvider>
    );

    expect(screen.getByText(/The operating system behind deliberate careers/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Launch Interactive Demo/i })).toBeInTheDocument();
  });

  it('switches between Sign In and Create Account on AuthPage', () => {
    render(
      <CareerProvider>
        <MemoryRouter>
          <AuthPage />
        </MemoryRouter>
      </CareerProvider>
    );

    expect(screen.getByRole('button', { name: /Sign In with Firebase/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));
    expect(screen.getByLabelText('Full Name')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Create Firebase Account/i })).toBeInTheDocument();
  });

  it('progresses through all 3 OnboardingPage calibration steps', () => {
    render(
      <CareerProvider>
        <MemoryRouter>
          <OnboardingPage />
        </MemoryRouter>
      </CareerProvider>
    );

    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(screen.getByText('Step 3 of 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Apply Calibration & Open Dashboard/i })).toBeInTheDocument();
  });

  it('filters OpportunitiesPage and opens detailed role drawer', () => {
    render(
      <CareerProvider>
        <MemoryRouter>
          <OpportunitiesPage />
        </MemoryRouter>
      </CareerProvider>
    );

    expect(screen.getByText(/Sample listings for demo purposes/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Product Systems Engineer, AI/i }));
    expect(screen.getByRole('dialog', { name: /Linear Product Systems Engineer, AI details/i })).toBeInTheDocument();
  });

  it('filters routes inside SpotlightCommandBar and closes cleanly', () => {
    const onClose = vi.fn();
    render(
      <CareerProvider>
        <MemoryRouter>
          <SpotlightCommandBar open onClose={onClose} />
        </MemoryRouter>
      </CareerProvider>
    );

    const search = screen.getByPlaceholderText(/Jump to any page/i);
    fireEvent.change(search, { target: { value: 'roadmap' } });
    expect(screen.getByRole('button', { name: /My Roadmap/i })).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Close Spotlight'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders ContextualAdvisorPanel insights and quick prompts', () => {
    render(
      <CareerProvider>
        <MemoryRouter>
          <ContextualAdvisorPanel />
        </MemoryRouter>
      </CareerProvider>
    );

    expect(screen.getByText('Contextual Career Intelligence')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Explain my top skill gap' })).toBeInTheDocument();
  });
});
