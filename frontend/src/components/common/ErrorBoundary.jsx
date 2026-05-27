import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="m-5 rounded-2xl border border-rose-200 bg-rose-50 p-10 text-center text-rose-900">
        <div className="text-3xl mb-2">⚠️</div>
        <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
        <p className="text-sm opacity-90 font-mono mb-4">
          {this.state.error?.message || 'An unexpected error occurred.'}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="btn border border-rose-700 text-rose-700 bg-transparent hover:bg-rose-700 hover:text-white"
        >
          Reload Page
        </button>
      </div>
    );
  }
}

export default ErrorBoundary;
