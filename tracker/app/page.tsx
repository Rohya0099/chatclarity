"use client";

import { useEffect } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { getNexusState } from "@/lib/storage/local-storage";

export default function HomePage() {
  useEffect(() => {
    const state = getNexusState();
    const destination = state?.profile.onboardingCompleted
      ? "/dashboard"
      : "/onboarding-v2";

    window.location.replace(destination);
  }, []);

  return (
    <AppShell compact>
      <div className="fixed inset-0 z-10 flex items-center justify-center px-4">
        <div className="hud-panel rounded-lg p-6 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-nexus-cyan">
            NEXUS
          </p>
          <p className="mt-3 text-lg text-slate-300">Starting local system...</p>
        </div>
      </div>
    </AppShell>
  );
}
