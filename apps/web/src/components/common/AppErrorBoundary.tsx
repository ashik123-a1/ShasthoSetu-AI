import React from "react";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || "Unexpected rendering error.",
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    // Keep console telemetry clean & diagnostic for developers
    console.error("[ShasthoSetu AppErrorBoundary]", error, info.componentStack);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: "" });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[#040a18] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-3xl border border-rose-500/40 bg-[#071229] p-7 space-y-5 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-950 border border-rose-500/40 flex items-center justify-center text-rose-300 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">
                Something went wrong • একটি অপ্রত্যাশিত ত্রুটি ঘটেছে
              </h1>
              <p className="text-xs text-slate-400">
                ShasthoSetu AI Clinical Safety UI Recovery Shell
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-3.5 text-xs font-mono text-rose-200 break-words">
            {this.state.errorMessage}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={this.handleReset}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Try Again / আবার চেষ্টা করুন
            </button>
            <a
              href="/"
              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 inline-flex items-center gap-2"
            >
              <Home className="w-4 h-4" />
              Return Home / হোমে ফিরে যান
            </a>
          </div>
        </div>
      </div>
    );
  }
}
