"use client";

import { HudPanel } from "@/components/hud/HudPanel";

type DangerZoneProps = {
  onResetToday: () => void;
  onClearHistory: () => void;
  onClearReviews: () => void;
  onClearAnalyticsLogs: () => void;
  onFactoryReset: () => void;
};

export function DangerZone({
  onResetToday,
  onClearHistory,
  onClearReviews,
  onClearAnalyticsLogs,
  onFactoryReset
}: DangerZoneProps) {
  return (
    <HudPanel title="Danger Zone" kicker="Destructive Actions">
      <div className="grid gap-3 md:grid-cols-2">
        <Action label="Reset dashboard completion for today" tone="amber" onClick={onResetToday} />
        <Action label="Clear history" tone="amber" onClick={onClearHistory} />
        <Action label="Clear reviews" tone="amber" onClick={onClearReviews} />
        <Action label="Clear analytics logs" tone="amber" onClick={onClearAnalyticsLogs} />
        <Action label="Factory reset NEXUS" tone="red" onClick={onFactoryReset} />
      </div>
    </HudPanel>
  );
}

function Action({
  label,
  tone,
  onClick
}: {
  label: string;
  tone: "amber" | "red";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border p-3 text-left text-sm font-bold transition ${
        tone === "red"
          ? "border-red-400/40 text-red-200 hover:bg-red-400/10"
          : "border-yellow-400/40 text-yellow-100 hover:bg-yellow-400/10"
      }`}
    >
      {label}
    </button>
  );
}
