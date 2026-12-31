import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Something went wrong.' };
  }

  componentDidCatch(error: Error) {
    console.error('Uncaught application error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#08050d] text-[#f7f3f9] flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#c7b4e8]/20 bg-[#130b1f] rounded-2xl p-8 text-center">
            <h1 className="font-display-serif text-3xl text-[#ecd6a8] mb-3">
              A quiet pause
            </h1>
            <p className="text-sm text-[#c7b4e8]/80 mb-6 leading-relaxed">
              We ran into an unexpected hiccup while displaying this page. Reloading should bring everything back.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#d8b46e] text-[#08050d] text-sm font-semibold hover:bg-[#ecd6a8] transition-colors"
            >
              Reload experience
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
