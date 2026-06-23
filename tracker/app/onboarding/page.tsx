"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HudPanel } from "@/components/hud/HudPanel";
import { AppShell } from "@/components/layout/AppShell";
import { ModeSelector } from "@/components/onboarding/ModeSelector";
import { PersonaSelector } from "@/components/onboarding/PersonaSelector";
import {
  createInitialState,
  clearNexusState,
  getNexusState,
  saveNexusState
} from "@/lib/storage/local-storage";
import type { UserMode, UserPersona, UserProfile } from "@/lib/types/nexus-types";

export default function OnboardingPage() {
  const router = useRouter();
  const [persona, setPersona] = useState<UserPersona>("Student");
  const [mode, setMode] = useState<UserMode>("simple");
  const [hasExistingSetup, setHasExistingSetup] = useState(false);

  useEffect(() => {
    const existingState = getNexusState();
    setHasExistingSetup(Boolean(existingState?.profile.onboardingCompleted));

    if (existingState?.profile.persona) {
      setPersona(existingState.profile.persona);
    }
    if (existingState?.profile.mode) {
      setMode(existingState.profile.mode);
    }
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      hasExistingSetup &&
      !window.confirm("This will replace your current local NEXUS setup in this browser. Continue?")
    ) {
      return;
    }

    const profile: UserProfile = {
      persona,
      mode,
      onboardingCompleted: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    saveNexusState(createInitialState(profile));
    router.push("/dashboard");
  }

  function handleStartFresh() {
    if (!window.confirm("Clear local NEXUS data in this browser and start onboarding again?")) {
      return;
    }

    clearNexusState();
    setHasExistingSetup(false);
    setPersona("Student");
    setMode("simple");
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl">
        <div className="mb-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-nexus-cyan">
              NEXUS Activation
            </p>
            <button
              type="button"
              onClick={() => router.back()}
              className="hud-button-compact self-start text-slate-200 sm:self-auto"
            >
              Back
            </button>
          </div>
          <h1 className="mt-4 text-4xl font-bold text-white md:text-6xl">
            Who are you building yourself into?
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
            Choose the first identity track and interface mode. You can rebuild
            this foundation later as NEXUS evolves.
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
            NEXUS helps you improve your life daily through small actions and intelligent guidance.
          </p>
        </div>

        {hasExistingSetup ? (
          <div className="mb-5 rounded-lg border border-cyan-300/20 bg-[#111827]/90 p-4">
            <p className="font-bold text-slate-100">You already have a local NEXUS setup.</p>
            <p className="mt-1 text-sm leading-6 text-slate-400">
              You can review onboarding, continue to your dashboard, or start fresh after confirmation.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => router.push("/dashboard")} className="hud-button-compact text-slate-200">
                Continue Dashboard
              </button>
              <button type="button" onClick={handleStartFresh} className="hud-button-compact text-slate-200">
                Start Fresh
              </button>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-5">
          <HudPanel title="Persona Selection" kicker="Step 01">
            <PersonaSelector selectedPersona={persona} onSelect={setPersona} />
          </HudPanel>

          <HudPanel title="Interface Mode" kicker="Step 02">
            <ModeSelector selectedMode={mode} onSelect={setMode} />
          </HudPanel>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-400">
              Data will be stored locally in this browser only.
            </p>
            <button type="submit" className="hud-button px-6">
              {hasExistingSetup ? "Replace Setup" : "Enter Dashboard"}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
