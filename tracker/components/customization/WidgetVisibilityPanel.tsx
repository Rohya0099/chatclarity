"use client";

import { dashboardWidgetKeys } from "@/lib/customization/default-customization";
import type {
  DashboardCustomization,
  DashboardWidgetKey
} from "@/lib/customization/customization-types";

const labels: Record<DashboardWidgetKey, string> = {
  lifeScore: "NEXUS Life Score",
  dayScore: "Day Score",
  xp: "Momentum",
  streak: "Rhythm",
  mission: "Mission",
  tasks: "Tasks",
  habits: "Habits",
  goals: "Goals",
  analytics: "Analytics",
  heatmap: "Heatmap",
  lifeAreas: "Life Areas",
  weeklySummary: "Weekly Summary"
};

type WidgetVisibilityPanelProps = {
  customization: DashboardCustomization;
  onChange: (customization: DashboardCustomization) => void;
};

export function WidgetVisibilityPanel({
  customization,
  onChange
}: WidgetVisibilityPanelProps) {
  function toggleWidget(key: DashboardWidgetKey) {
    onChange({
      ...customization,
      widgets: {
        ...customization.widgets,
        [key]: !customization.widgets[key]
      }
    });
  }

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {dashboardWidgetKeys.map((key) => (
        <label
          key={key}
          className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm font-semibold text-slate-200"
        >
          {labels[key]}
          <input
            type="checkbox"
            checked={customization.widgets[key]}
            onChange={() => toggleWidget(key)}
          />
        </label>
      ))}
    </div>
  );
}
