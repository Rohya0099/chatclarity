"use client";

import { FormEvent, useState } from "react";
import { HudPanel } from "@/components/hud/HudPanel";
import { personaOptions } from "@/lib/personas/persona-defaults";
import { trimWithLimit } from "@/lib/settings/settings-utils";
import type { UserMode, UserPersona, UserProfile } from "@/lib/types/nexus-types";

type ProfileSettingsPanelProps = {
  profile: UserProfile;
  onSaveProfile: (profile: UserProfile) => void;
};

export function ProfileSettingsPanel({
  profile,
  onSaveProfile
}: ProfileSettingsPanelProps) {
  const [persona, setPersona] = useState<UserPersona>(profile.persona);
  const [mode, setMode] = useState<UserMode>(profile.mode);
  const [displayName, setDisplayName] = useState(profile.displayName ?? "");
  const [lifeFocus, setLifeFocus] = useState(profile.lifeFocus ?? "");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSaveProfile({
      ...profile,
      persona,
      mode,
      displayName: trimWithLimit(displayName, 40),
      lifeFocus: trimWithLimit(lifeFocus, 120),
      updatedAt: new Date().toISOString()
    });
  }

  return (
    <HudPanel title="Profile Settings" kicker="Identity">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-300">Persona</span>
            <select
              value={persona}
              onChange={(event) => setPersona(event.target.value as UserPersona)}
              className="h-10 w-full rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-sm text-white"
            >
              {personaOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-300">Mode</span>
            <select
              value={mode}
              onChange={(event) => setMode(event.target.value as UserMode)}
              className="h-10 w-full rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-sm text-white"
            >
              <option value="simple">Simple Mode</option>
              <option value="advanced">Advanced HUD Mode</option>
            </select>
          </label>
        </div>
        <input
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          maxLength={40}
          placeholder="Preferred name"
          className="h-10 w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-nexus-cyan"
        />
        <textarea
          value={lifeFocus}
          onChange={(event) => setLifeFocus(event.target.value)}
          maxLength={120}
          placeholder="Optional life focus"
          className="min-h-20 w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-nexus-cyan"
        />
        <button type="submit" className="hud-button px-5">
          Save Profile
        </button>
      </form>
    </HudPanel>
  );
}
