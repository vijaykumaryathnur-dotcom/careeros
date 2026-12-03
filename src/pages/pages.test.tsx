import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AssistantDock } from '../components/advisor/AssistantDock';
import { CareerProvider } from '../context/CareerContext';
import { AdvisorPage } from './AdvisorPage';
import { SettingsPage } from './SettingsPage';

describe('AdvisorPage, AssistantDock, and SettingsPage DOM interactions', () => {
  it('answers "hi" naturally on AdvisorPage and supports Communication Coach tab', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ configured: false, model: 'gemini-3.5-flash-lite' }),
    } as Response);

    render(
      <CareerProvider>
        <MemoryRouter>
          <AdvisorPage />
        </MemoryRouter>
      </CareerProvider>
    );

    const input = screen.getByLabelText('Ask AI Career Advisor');
    fireEvent.change(input, { target: { value: 'hi' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText(/Hi Vijay!/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Communication Coach' }));
    fireEvent.change(input, { target: { value: 'pitch' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText(/recruiter-ready phrasing/i)).toBeInTheDocument();
    });

    vi.restoreAllMocks();
  });

  it('opens AssistantDock drawer and renders context-aware doubt chips', () => {
    render(
      <CareerProvider>
        <MemoryRouter initialEntries={['/roadmap']}>
          <AssistantDock onOpenSpotlight={() => {}} />
        </MemoryRouter>
      </CareerProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Ask AI/i }));
    expect(screen.getByRole('dialog', { name: 'CareerOS AI & Voice Assistant' })).toBeInTheDocument();
    expect(screen.getByText('Suggested for My Roadmap')).toBeInTheDocument();
  });

  it('validates empty Gemini key cleanly and saves profile changes on SettingsPage', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ configured: false, model: 'gemini-3.5-flash-lite' }),
    } as Response);

    render(
      <CareerProvider>
        <MemoryRouter>
          <SettingsPage />
        </MemoryRouter>
      </CareerProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Save & Test' }));
    await waitFor(() => {
      expect(screen.getByText(/Please enter a Gemini API key above/i)).toBeInTheDocument();
    });

    const nameInput = screen.getByLabelText('Full Name');
    fireEvent.change(nameInput, { target: { value: 'Vijay K. Yathnur' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(screen.getByRole('button', { name: 'Saved' })).toBeInTheDocument();

    vi.restoreAllMocks();
  });
});
