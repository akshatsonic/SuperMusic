import { Component, type ErrorInfo, type ReactNode } from 'react';
import { DEFAULT_SETTINGS } from '../shared/defaults';
import { STORAGE_KEYS } from '../shared/store';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  override state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Unexpected UI error',
    };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[SuperMusic] UI ErrorBoundary caught:', error, info);
  }

  private handleReset = () => {
    try {
      void chrome.storage?.local?.set({
        [STORAGE_KEYS.SETTINGS]: structuredClone(DEFAULT_SETTINGS),
      });
    } catch {
      // Ignore storage errors
    }
    this.setState({ hasError: false, message: '' });
  };

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--background,#09090b)] p-6 text-center text-[var(--foreground,#fafafa)]">
          <h2 className="text-sm font-semibold tracking-tight">
            SuperMusic recovered from an error
          </h2>
          <p className="mt-1 max-w-xs text-xs text-[var(--muted-foreground,#a1a1aa)]">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-4 inline-flex h-8 cursor-pointer items-center justify-center rounded-[var(--radius-sm,8px)] bg-[var(--primary,#fafafa)] px-4 text-xs font-medium text-[var(--primary-foreground,#09090b)] transition hover:opacity-90"
          >
            Reload View
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
