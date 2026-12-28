import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'An unexpected interface error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) readable = 'Access could not be completed for this action. Please sign in and retry.';
    } catch {
      if (error.message && error.message.length < 180) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#101010] text-[#F2EBDD] flex items-center justify-center px-6">
          <div className="max-w-lg w-full surface-panel p-10 text-center">
            <h1 className="font-display text-3xl font-medium tracking-tight mb-3">
              Session Interrupted
            </h1>
            <p className="text-sm text-[#B8B0A3] leading-relaxed mb-8">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-champagne px-6 py-2.5 text-sm font-medium cursor-pointer"
            >
              Reload Platform
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
