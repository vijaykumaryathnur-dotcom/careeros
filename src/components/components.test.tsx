import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { DEMO_OPPORTUNITIES } from '../data/demoData';
import { OpportunityCard } from './opportunities/OpportunityCard';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { MetricInfoTip } from './ui/MetricInfoTip';
import { CareerProvider } from '../context/CareerContext';
import { CareerExplorerPage } from '../pages/CareerExplorerPage';
import { RoadmapPage } from '../pages/RoadmapPage';

describe('CareerOS UI components & state synchronization', () => {
  it('renders OpportunityCard and triggers save toggle cleanly', () => {
    const onToggleSave = vi.fn();
    const opp = DEMO_OPPORTUNITIES[0];

    render(
      <OpportunityCard
        opportunity={opp}
        matchPct={88}
        stage="none"
        onToggleSave={onToggleSave}
      />
    );

    expect(screen.getByText(opp.company)).toBeInTheDocument();
    expect(screen.getByText('88% match')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Save role' }));
    expect(onToggleSave).toHaveBeenCalledTimes(1);
  });

  it('renders accessible MetricInfoTip tooltip text', () => {
    render(<MetricInfoTip text="Role Readiness combines Skill Fit (72%) + Roadmap Milestones (28%)." />);
    const btn = screen.getByRole('button', {
      name: 'Role Readiness combines Skill Fit (72%) + Roadmap Milestones (28%).',
    });
    expect(btn).toBeInTheDocument();
    expect(screen.getByRole('tooltip')).toHaveTextContent('Role Readiness combines Skill Fit');
  });

  it('catches rendering exceptions safely inside ErrorBoundary', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function BrokenChild(): never {
      throw new Error('Test boom');
    }

    render(
      <ErrorBoundary>
        <BrokenChild />
      </ErrorBoundary>
    );

    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload CareerOS' })).toBeInTheDocument();
    consoleSpy.mockRestore();
  });

  it('supports keyboard navigation on CareerExplorerPage track cards', () => {
    render(
      <CareerProvider>
        <MemoryRouter>
          <CareerExplorerPage />
        </MemoryRouter>
      </CareerProvider>
    );

    const designCard = screen.getByRole('button', { name: /Design Technologist/i });
    fireEvent.keyDown(designCard, { key: 'Enter' });
    expect(designCard).toHaveAttribute('aria-pressed', 'true');
  });

  it('toggles milestone completion on RoadmapPage and updates header readiness', () => {
    render(
      <CareerProvider>
        <MemoryRouter>
          <RoadmapPage />
        </MemoryRouter>
      </CareerProvider>
    );

    expect(screen.getByText(/4 of 8 milestones completed/i)).toBeInTheDocument();
    const toggleBtn = screen.getByRole('button', {
      name: /Cycle status for Build 40-case golden evaluation dataset/i,
    });
    fireEvent.click(toggleBtn);
    expect(screen.getByText(/5 of 8 milestones completed/i)).toBeInTheDocument();
  });
});
