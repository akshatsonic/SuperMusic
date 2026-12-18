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
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#09090d] p-6 text-center text-white">
          <h2 className="text-sm font-bold">SuperMusic recovered from an error</h2>
          <p className="mt-1 text-xs text-white/60">{this.state.message}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-4 rounded-full bg-violet-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-violet-400"
          >
            Reload View
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
