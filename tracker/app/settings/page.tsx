"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { CustomizePanel } from "@/components/customization/CustomizePanel";
import { ProfileSettingsPanel } from "@/components/settings/ProfileSettingsPanel";
import { UpgradeCard } from "@/components/subscription/UpgradeCard";
import { PageSkeleton } from "@/components/ui/Skeleton";
import {
  defaultDashboardCustomization
} from "@/lib/customization/default-customization";
import { withDashboardCustomization } from "@/lib/customization/customization-storage";
import type { DashboardCustomization } from "@/lib/customization/customization-types";
import {
  clearDailyHistory,
  clearGoalProgressLogs,
  clearReviews,
  factoryResetNexus,
  getLocalDataSize,
  getNexusState,
  resetTodayCompletions,
  saveNexusState
} from "@/lib/storage/local-storage";
import { toast } from "@/lib/ui/toast";
import type { NexusLocalState, UserProfile } from "@/lib/types/nexus-types";

const BackupPanel = dynamic(() =>
  import("@/components/settings/BackupPanel").then((mod) => mod.BackupPanel)
);
const ImportPanel = dynamic(() =>
  import("@/components/settings/ImportPanel").then((mod) => mod.ImportPanel)
);
const PrivacyPanel = dynamic(() =>
  import("@/components/settings/PrivacyPanel").then((mod) => mod.PrivacyPanel)
);
const DangerZone = dynamic(() =>
  import("@/components/settings/DangerZone").then((mod) => mod.DangerZone)
);
const SystemInfoPanel = dynamic(() =>
  import("@/components/settings/SystemInfoPanel").then((mod) => mod.SystemInfoPanel)
);
const AIPreviewSettingsPanel = dynamic(() =>
  import("@/components/settings/AIPreviewSettingsPanel").then((mod) => mod.AIPreviewSettingsPanel)
);
const DevToolsPanel =
  process.env.NODE_ENV === "development"
    ? dynamic(() =>
        import("@/components/settings/DevToolsPanel").then((mod) => mod.DevToolsPanel)
      )
    : null;

export default function SettingsPage() {
  const router = useRouter();
  const [state, setState] = useState<NexusLocalState | null>(null);
  const [localDataSize, setLocalDataSize] = useState(0);

  function reloadState() {
    const storedState = getNexusState();
    if (!storedState?.profile.onboardingCompleted) {
      router.replace("/onboarding");
      return;
    }
    setState(storedState);
    setLocalDataSize(getLocalDataSize());
  }

  useEffect(() => {
    reloadState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!state) {
    return (
      <AppShell compact>
        <PageSkeleton />
      </AppShell>
    );
  }

  const isAdvanced = state.profile.mode === "advanced";

  function handleSaveProfile(profile: UserProfile) {
    if (!state) {
      return;
    }
    const nextState = { ...state, profile };
    setState(nextState);
    saveNexusState(nextState);
    setLocalDataSize(getLocalDataSize());
    toast("Profile saved");
  }

  function handleSaveCustomization(customization: DashboardCustomization) {
    if (!state) {
      return;
    }
    const nextState = withDashboardCustomization(state, customization);
    setState(nextState);
    saveNexusState(nextState);
    setLocalDataSize(getLocalDataSize());
    toast("Dashboard customization saved");
  }

  function confirmAction(message: string, action: () => NexusLocalState | null | void) {
    if (!window.confirm(message)) {
      return;
    }
    const result = action();
    if (result) {
      setState(result);
      toast("Action completed");
    } else {
      reloadState();
    }
    setLocalDataSize(getLocalDataSize());
  }

  function handleStateChanged(nextState: NexusLocalState) {
    setState(nextState);
    saveNexusState(nextState);
    setLocalDataSize(getLocalDataSize());
  }

  function handleToggleFocusMode() {
    if (!state) {
      return;
    }
    handleStateChanged({
      ...state,
      focusModeEnabled: !state.focusModeEnabled,
      updatedAt: new Date().toISOString()
    });
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <header className="flex flex-col gap-3 border-b border-cyan-300/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-nexus-cyan">
              {isAdvanced ? "System Configuration" : "Settings"}
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white md:text-4xl">
              {isAdvanced ? "Local Data Core" : "Settings"}
            </h1>
          </div>
          <Link href="/dashboard" className="hud-button inline-flex items-center justify-center px-5">
            Dashboard
          </Link>
        </header>

        <SettingsGroup title="Profile" description="Identity, mode, and the main direction NEXUS should reflect.">
          <ProfileSettingsPanel profile={state.profile} onSaveProfile={handleSaveProfile} />
        </SettingsGroup>

        <SettingsGroup title="Focus Mode" description="Reduce the dashboard to score, mission, top tasks, and coaching.">
          <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
            <label className="flex items-center justify-between gap-3">
              <span>
                <span className="block font-bold text-white">Focus Mode</span>
                <span className="mt-1 block text-sm text-slate-400">Best for daily execution and mobile use.</span>
              </span>
              <input
                type="checkbox"
                checked={Boolean(state.focusModeEnabled)}
                onChange={handleToggleFocusMode}
                className="h-5 w-5 accent-cyan-300"
              />
            </label>
          </div>
        </SettingsGroup>

        <SettingsGroup title="AI Controls" description="Local preview, consent, fake provider tests, and proactive coaching switches.">
          <AIPreviewSettingsPanel
            state={state}
            onStateChanged={handleStateChanged}
          />
        </SettingsGroup>

        <SettingsGroup title="Subscription" description="Local demo plan controls for future Razorpay or Stripe billing.">
          <UpgradeCard state={state} onStateChanged={handleStateChanged} />
        </SettingsGroup>

        <SettingsGroup title="Dashboard" description="Choose which supporting widgets appear outside Focus Mode.">
        <CustomizePanel
          customization={state.customization}
          onSave={handleSaveCustomization}
          onReset={() => handleSaveCustomization(defaultDashboardCustomization)}
          simpleMode={state.profile.mode === "simple"}
        />
        </SettingsGroup>

        <SettingsGroup title="Data / Backup" description="Export, import, privacy, and local storage visibility.">
        <BackupPanel state={state} />
        <ImportPanel
          onImported={(importedState) => {
            setState(importedState);
            setLocalDataSize(getLocalDataSize());
          }}
        />
        <PrivacyPanel state={state} localDataSize={localDataSize} />
        </SettingsGroup>

        <SettingsGroup title="Danger Zone" description="Reset local data intentionally. These actions stay on this device.">
        <DangerZone
          onResetToday={() =>
            confirmAction("Reset today's task and habit completions?", resetTodayCompletions)
          }
          onClearHistory={() =>
            confirmAction("Clear daily history? Profile, tasks, habits, and goals stay.", clearDailyHistory)
          }
          onClearReviews={() =>
            confirmAction("Clear all daily reviews?", clearReviews)
          }
          onClearAnalyticsLogs={() =>
            confirmAction("Clear goal progress analytics logs?", clearGoalProgressLogs)
          }
          onFactoryReset={() => {
            if (!window.confirm("Factory reset NEXUS? This removes all local data.")) {
              return;
            }
            factoryResetNexus();
            router.push("/onboarding-v2");
          }}
        />
        </SettingsGroup>
        {DevToolsPanel ? (
          <DevToolsPanel
            onStateChanged={(nextState) => {
              setState(nextState);
              setLocalDataSize(getLocalDataSize());
            }}
          />
        ) : null}
        <SystemInfoPanel state={state} localDataSize={localDataSize} />
        <footer className="flex flex-wrap gap-4 border-t border-cyan-300/15 pt-4 text-sm text-slate-400">
          <Link href="/landing" className="hover:text-nexus-cyan">Landing</Link>
          <Link href="/pricing" className="hover:text-nexus-cyan">Pricing</Link>
          <Link href="/privacy" className="hover:text-nexus-cyan">Privacy</Link>
          <Link href="/terms" className="hover:text-nexus-cyan">Terms</Link>
        </footer>
      </div>
    </AppShell>
  );
}

function SettingsGroup({
  title,
  description,
  children
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-3">
      <div>
        <h2 className="text-lg font-black text-white">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-slate-400">{description}</p>
      </div>
      {children}
    </section>
  );
}
