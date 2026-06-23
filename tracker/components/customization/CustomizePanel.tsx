"use client";

import { useState } from "react";
import { HudPanel } from "@/components/hud/HudPanel";
import { ThemeSelector } from "@/components/customization/ThemeSelector";
import { WidgetVisibilityPanel } from "@/components/customization/WidgetVisibilityPanel";
import { defaultDashboardCustomization } from "@/lib/customization/default-customization";
import { normalizeDashboardCustomization } from "@/lib/customization/customization-storage";
import type { DashboardCustomization } from "@/lib/customization/customization-types";

type CustomizePanelProps = {
  customization: DashboardCustomization;
  onSave: (customization: DashboardCustomization) => void;
  onReset: () => void;
  simpleMode?: boolean;
};

export function CustomizePanel({
  customization,
  onSave,
  onReset,
  simpleMode = false
}: CustomizePanelProps) {
  const [draft, setDraft] = useState<DashboardCustomization>(
    normalizeDashboardCustomization(customization)
  );

  return (
    <HudPanel
      title={simpleMode ? "Customize Dashboard" : "Dashboard Customization"}
      kicker={simpleMode ? "Theme" : "Theme Settings / Widget Visibility"}
    >
      <div className="space-y-4">
        <ThemeSelector
          customization={draft}
          onChange={setDraft}
          simpleMode={simpleMode}
        />

        {!simpleMode ? (
          <WidgetVisibilityPanel customization={draft} onChange={setDraft} />
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => onSave(normalizeDashboardCustomization(draft))}
            className="hud-button px-5"
          >
            Save Customization
          </button>
          <button
            type="button"
            onClick={() => {
              setDraft(defaultDashboardCustomization);
              onReset();
            }}
            className="hud-button-compact"
          >
            Reset Dashboard Layout
          </button>
        </div>
      </div>
    </HudPanel>
  );
}
