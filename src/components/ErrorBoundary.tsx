import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('Meridian boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F2F3ED] text-[#172321] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DCE2DC] rounded-xl p-8">
            <h2 className="text-xl font-semibold mb-2">Something interrupted this view</h2>
            <p className="text-sm text-[#43504C] mb-6 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-[#24786A] hover:bg-[#1C6055] text-white rounded-lg transition-colors whitespace-nowrap"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
