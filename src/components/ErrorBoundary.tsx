import { Component, ErrorInfo, ReactNode } from 'react';
import { Heart, RefreshCw, AlertCircle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#fdfcf8] flex items-center justify-center p-6 font-serif">
          <div className="max-w-md w-full bg-white border border-orange-100 rounded-[2rem] p-10 shadow-xl text-center space-y-6 animate-in fade-in zoom-in-95 duration-300">
            <div className="flex justify-center">
              <div className="w-20 h-20 rounded-full bg-orange-50 flex items-center justify-center text-orange-400 relative">
                <Heart className="w-10 h-10 fill-current" />
                <div className="absolute -top-1 -right-1 animate-pulse">
                  <AlertCircle className="w-6 h-6 text-red-400 fill-white" />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-2xl font-semibold text-stone-800 tracking-tight">
                Something felt a little off...
              </h2>
              <p className="text-stone-500 leading-relaxed italic">
                "Even the strongest hearts need a moment to mend. I hit a small bump, but I'm still here for you."
              </p>
            </div>

            {this.state.error && (
              <div className="p-4 bg-stone-50 rounded-2xl border border-stone-100 text-left">
                <p className="text-[10px] uppercase tracking-widest text-stone-400 font-sans font-bold mb-2">Error Details</p>
                <p className="text-xs font-mono text-stone-500 break-all">
                  {this.state.error.message}
                </p>
              </div>
            )}

            <button
              onClick={this.handleReset}
              className="w-full py-4 bg-orange-500 text-white rounded-2xl font-sans font-bold text-sm hover:bg-orange-600 transition-all shadow-lg shadow-orange-200 flex items-center justify-center gap-2 group cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
              Let's Try Again
            </button>

            <p className="text-[10px] uppercase tracking-[0.2em] text-stone-300 font-sans font-bold">
              inans❤️🩹 Natural Intelligence
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

