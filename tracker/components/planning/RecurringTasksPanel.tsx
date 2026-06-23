"use client";

import { HudPanel } from "@/components/hud/HudPanel";
import type { RecurringTaskTemplate } from "@/lib/types/nexus-types";

type RecurringTasksPanelProps = {
  templates: RecurringTaskTemplate[];
  onToggleTemplate: (id: string) => void;
  onDeleteTemplate: (id: string) => void;
};

export function RecurringTasksPanel({
  templates,
  onToggleTemplate,
  onDeleteTemplate
}: RecurringTasksPanelProps) {
  return (
    <HudPanel title="Recurring Tasks" kicker="Systems">
      <div className="space-y-3">
        {templates.length > 0 ? (
          templates.map((template) => (
            <div
              key={template.id}
              className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-bold text-white">{template.title}</p>
                  <p className="text-sm text-slate-400">
                    {template.recurrence} / {template.priority} / {template.active ? "active" : "inactive"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleTemplate(template.id)}
                    className="rounded-lg border border-cyan-300/25 px-3 py-2 text-sm font-bold text-slate-200"
                  >
                    {template.active ? "Disable" : "Enable"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTemplate(template.id)}
                    className="rounded-lg border border-red-400/30 px-3 py-2 text-sm font-bold text-red-200"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <p className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-4 text-slate-300">
            No recurring task templates yet.
          </p>
        )}
      </div>
    </HudPanel>
  );
}
