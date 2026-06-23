"use client";

import type { ReactNode } from "react";
import { Component } from "react";

type ErrorBoundaryProps = {
  children: ReactNode;
};

type ErrorBoundaryState = {
  hasError: boolean;
};

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="min-h-screen bg-nexus-bg p-6 text-slate-100">
        <div className="mx-auto mt-20 max-w-xl rounded-lg border border-cyan-300/25 bg-white/[0.035] p-6 shadow-hud">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-nexus-cyan">
            NEXUS
          </p>
          <h1 className="mt-3 text-3xl font-bold text-white">
            Something did not load correctly.
          </h1>
          <p className="mt-3 text-slate-300">
            Your local data is still in this browser. Reload the app and continue from where you left off.
          </p>
          <div className="mt-5">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="hud-button px-5"
            >
              Reload
            </button>
          </div>
        </div>
      </main>
    );
  }
}
