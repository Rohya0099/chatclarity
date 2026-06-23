"use client";

import { useRouter } from "next/navigation";
import { HudPanel } from "@/components/hud/HudPanel";
import { createRealisticDemoDataState, createStressDataState } from "@/lib/dev/seed-stress-data";
import {
  factoryResetNexus,
  getNexusState,
  replaceNexusState
} from "@/lib/storage/local-storage";
import type { NexusLocalState } from "@/lib/types/nexus-types";
import { toast } from "@/lib/ui/toast";

type DevToolsPanelProps = {
  onStateChanged: (state: NexusLocalState) => void;
};

export function DevToolsPanel({ onStateChanged }: DevToolsPanelProps) {
  const router = useRouter();

  function handleLoadStressData() {
    if (process.env.NODE_ENV !== "development") {
      return;
    }

    if (!window.confirm("This will replace/add demo testing data. Continue?")) {
      return;
    }

    const currentState = getNexusState();
    if (!currentState) {
      toast("Complete onboarding before loading demo data", "error");
      return;
    }

    if (currentState.dailyHistory.length >= 10) {
      toast("Demo-sized history already exists", "info");
      return;
    }

    const stressState = createStressDataState(currentState);
    const savedState = replaceNexusState(stressState);

    if (!savedState) {
      toast("Could not load demo data", "error");
      return;
    }

    onStateChanged(savedState);
    toast("Demo stress data loaded");
  }

  function handleLoadDemoData() {
    if (process.env.NODE_ENV !== "development") {
      return;
    }

    if (!window.confirm("Load 30 days of realistic demo data? This replaces current local NEXUS data.")) {
      return;
    }

    const savedState = replaceNexusState(createRealisticDemoDataState());

    if (!savedState) {
      toast("Could not load demo data", "error");
      return;
    }

    onStateChanged(savedState);
    toast("Realistic demo data loaded");
  }

  function handleFactoryReset() {
    if (process.env.NODE_ENV !== "development") {
      return;
    }

    if (!window.confirm("Clear demo data and factory reset NEXUS? This removes all local data.")) {
      return;
    }

    factoryResetNexus();
    toast("Demo data cleared", "info");
    router.push("/onboarding");
  }

  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  return (
    <HudPanel title="Development Tools" kicker="Demo Data">
      <p className="text-sm leading-6 text-slate-300">
        Local testing tools for dashboard density, analytics, archive history, and performance.
        These controls are hidden outside development builds.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={handleLoadDemoData}
          className="hud-button px-5"
        >
          Load Demo Data
        </button>
        <button
          type="button"
          onClick={handleLoadStressData}
          className="hud-button px-5"
        >
          Load Demo Stress Data
        </button>
        <button
          type="button"
          onClick={handleFactoryReset}
          className="rounded-lg border border-red-400/40 px-5 py-2.5 text-sm font-bold text-red-200 transition hover:bg-red-400/10"
        >
          Clear Demo Data / Factory Reset
        </button>
      </div>
    </HudPanel>
  );
}
