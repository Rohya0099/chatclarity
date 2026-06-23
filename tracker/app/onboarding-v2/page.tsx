"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import {
  clearNexusState,
  createInitialState,
  getNexusState,
  saveNexusState
} from "@/lib/storage/local-storage";
import { sanitizeUserText } from "@/lib/security/sanitize";
import type { Goal, Habit, LifeArea, UserPersona, UserProfile } from "@/lib/types/nexus-types";

const focusOptions = [
  { label: "Discipline", persona: "Student" as UserPersona, lifeArea: "Discipline" as LifeArea },
  { label: "Health", persona: "Fitness Focused" as UserPersona, lifeArea: "Health" as LifeArea },
  { label: "Career", persona: "Job Seeker" as UserPersona, lifeArea: "Career" as LifeArea },
  { label: "Learning", persona: "Student" as UserPersona, lifeArea: "Learning" as LifeArea }
];

function createLocalId(prefix: string): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function OnboardingV2Page() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [focus, setFocus] = useState(focusOptions[0]);
  const [goalTitle, setGoalTitle] = useState("");
  const [habitTitle, setHabitTitle] = useState("");
  const [hasExistingSetup, setHasExistingSetup] = useState(false);

  useEffect(() => {
    setHasExistingSetup(Boolean(getNexusState()?.profile.onboardingCompleted));
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < 5) {
      setStep((current) => current + 1);
      return;
    }

    if (
      hasExistingSetup &&
      !window.confirm("This will replace your current local NEXUS setup in this browser. Continue?")
    ) {
      return;
    }

    const now = new Date().toISOString();
    const profile: UserProfile = {
      persona: focus.persona,
      mode: "simple",
      lifeFocus: focus.label,
      onboardingCompleted: true,
      createdAt: now,
      updatedAt: now
    };
    const baseState = createInitialState(profile);
    const safeGoalTitle = sanitizeUserText(goalTitle) || `Improve ${focus.label}`;
    const safeHabitTitle = sanitizeUserText(habitTitle) || `${focus.label} check-in`;
    const goal: Goal = {
      id: createLocalId("goal"),
      title: safeGoalTitle,
      category:
        focus.lifeArea === "Career" ? "career" :
        focus.lifeArea === "Health" ? "health" :
        focus.lifeArea === "Learning" ? "learning" : "personal",
      lifeArea: focus.lifeArea,
      timeframe: "monthly",
      progress: 0,
      completed: false,
      createdAt: now,
      updatedAt: now
    };
    const habit: Habit = {
      id: createLocalId("habit"),
      title: safeHabitTitle,
      completedToday: false,
      streak: 0,
      createdAt: now,
      lastCompletedAt: null,
      recurrence: "daily",
      active: true
    };

    saveNexusState({
      ...baseState,
      goals: [goal],
      habits: [habit, ...baseState.habits],
      dailyMission: {
        ...baseState.dailyMission,
        text: `Make one visible move in ${focus.label}.`,
        updatedAt: now
      },
      missionOfTheDay: `Make one visible move in ${focus.label}.`,
      focusModeEnabled: true
    });
    router.push("/dashboard");
  }

  function handleStartFresh() {
    if (!window.confirm("Clear local NEXUS data in this browser and start onboarding again?")) {
      return;
    }

    clearNexusState();
    setHasExistingSetup(false);
    setStep(1);
    setFocus(focusOptions[0]);
    setGoalTitle("");
    setHabitTitle("");
  }

  return (
    <AppShell>
      <main className="mx-auto max-w-3xl py-4">
        {hasExistingSetup ? (
          <div className="mb-4 rounded-lg border border-cyan-300/20 bg-[#111827]/90 p-4">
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
        <form onSubmit={handleSubmit} className="rounded-2xl border border-cyan-300/20 bg-white/[0.035] p-4 shadow-hud">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-nexus-cyan">
            NEXUS Setup / Step {step} of 5
          </p>
          {step === 1 ? (
            <section className="mt-4">
              <h1 className="text-3xl font-black text-white md:text-5xl">Welcome to NEXUS.</h1>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                Start simple: choose one area, one goal, and one habit. NEXUS will learn from your actions.
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                NEXUS helps you improve your life daily through small actions and intelligent guidance.
              </p>
            </section>
          ) : null}
          {step === 2 ? (
            <section className="mt-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h1 className="text-2xl font-black text-white">What do you want to improve?</h1>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="hud-button-compact self-start text-slate-200 sm:self-auto"
                >
                  Back
                </button>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {focusOptions.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setFocus(item)}
                    className={`rounded-lg border p-4 text-left font-bold ${
                      focus.label === item.label
                        ? "border-nexus-cyan bg-cyan-300/12 text-white"
                        : "border-white/10 bg-white/[0.03] text-slate-300"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </section>
          ) : null}
          {step === 3 ? (
            <section className="mt-4">
              <h1 className="text-2xl font-black text-white">Set one goal.</h1>
              <input
                value={goalTitle}
                onChange={(event) => setGoalTitle(event.target.value)}
                placeholder={`Example: Improve my ${focus.label.toLowerCase()} this month`}
                className="mt-4 h-11 w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 text-sm text-white outline-none"
              />
            </section>
          ) : null}
          {step === 4 ? (
            <section className="mt-4">
              <h1 className="text-2xl font-black text-white">Add one small habit.</h1>
              <input
                value={habitTitle}
                onChange={(event) => setHabitTitle(event.target.value)}
                placeholder={`Example: 10 minute ${focus.label.toLowerCase()} check-in`}
                className="mt-4 h-11 w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 text-sm text-white outline-none"
              />
            </section>
          ) : null}
          {step === 5 ? (
            <section className="mt-4">
              <h1 className="text-2xl font-black text-white">Start NEXUS.</h1>
              <div className="mt-4 grid gap-2 text-sm text-slate-300">
                <p>Focus: {focus.label}</p>
                <p>Goal: {sanitizeUserText(goalTitle) || `Improve ${focus.label}`}</p>
                <p>Habit: {sanitizeUserText(habitTitle) || `${focus.label} check-in`}</p>
              </div>
            </section>
          ) : null}
          <div className="mt-5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setStep((current) => Math.max(1, current - 1))}
              className="hud-button-compact text-slate-200"
            >
              Back
            </button>
            <button type="submit" className="hud-button px-5">
              {step === 5 ? "Enter Dashboard" : "Continue"}
            </button>
          </div>
        </form>
      </main>
    </AppShell>
  );
}
