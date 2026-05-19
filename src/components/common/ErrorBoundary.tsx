import React, { Component, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, info: React.ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    this.setState({ errorInfo: info });
    this.props.onError?.(error, info);
    console.error('[ErrorBoundary] Caught error:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="min-h-[40vh] flex items-center justify-center p-6">
          <div className="max-w-md w-full text-center space-y-5">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-destructive/10">
              <AlertTriangle className="w-7 h-7 text-destructive" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold">Something went wrong</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {this.state.error?.message || 'An unexpected error occurred. Please try again.'}
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={this.handleReset}
              >
                <RefreshCw className="w-3.5 h-3.5" /> Try Again
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="gap-2"
                onClick={() => { window.location.href = '/'; }}
              >
                <Home className="w-3.5 h-3.5" /> Go Home
              </Button>
            </div>
            {import.meta.env.DEV && this.state.errorInfo && (
              <details className="text-left mt-4">
                <summary className="text-xs text-muted-foreground cursor-pointer">Stack trace</summary>
                <pre className="text-[10px] text-muted-foreground mt-2 overflow-auto bg-muted rounded-lg p-3 max-h-48">
                  {this.state.error?.stack}
                  {this.state.errorInfo.componentStack}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/** Lightweight page-level wrapper — use for Suspense fallback protection */
export function PageErrorBoundary({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center space-y-4 p-6">
            <AlertTriangle className="w-10 h-10 text-destructive mx-auto" />
            <h1 className="text-xl font-semibold">Page failed to load</h1>
            <p className="text-sm text-muted-foreground">Please refresh the page or go back.</p>
            <div className="flex gap-3 justify-center">
              <Button onClick={() => window.location.reload()} variant="outline" size="sm" className="gap-2">
                <RefreshCw className="w-3.5 h-3.5" /> Reload
              </Button>
              <Button onClick={() => { window.location.href = '/'; }} size="sm" className="gap-2">
                <Home className="w-3.5 h-3.5" /> Home
              </Button>
            </div>
          </div>
        </div>
      }
    >
      {children}
    </ErrorBoundary>
  );
}

export default ErrorBoundary;
