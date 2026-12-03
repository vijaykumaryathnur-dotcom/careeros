import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Top-level React Error Boundary ensuring unexpected exceptions render a clean recovery surface.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('CareerOS ErrorBoundary caught error:', error, info);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6 text-[var(--text-primary)]">
          <div className="max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center">
            <h1 className="font-display text-lg font-semibold">Something went wrong</h1>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              CareerOS encountered an unexpected rendering error. Reloading restores your workspace safely.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex h-9 items-center rounded-xl bg-[var(--text-primary)] px-4 text-xs font-semibold text-[var(--bg-surface)]"
            >
              Reload CareerOS
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
