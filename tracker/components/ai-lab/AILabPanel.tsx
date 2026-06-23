"use client";

import { FormEvent, useMemo, useState } from "react";
import { AIOutboundPreview } from "@/components/ai/AIOutboundPreview";
import { AIStatusBadge } from "@/components/ai/AIStatusBadge";
import { HudPanel } from "@/components/hud/HudPanel";
import { buildConsentFilteredAIContext } from "@/lib/ai/data-boundary";
import { runApprovedAIRequest } from "@/lib/ai/approved-ai-runner";
import { sanitizeMultilineUserText } from "@/lib/security/sanitize";
import type { AIActionType, AgentOutput } from "@/lib/ai/types/ai-types";
import type { NexusLocalState } from "@/lib/types/nexus-types";
import { toast } from "@/lib/ui/toast";

const actions: Array<{ value: AIActionType; label: string }> = [
  { value: "morning_brief", label: "Morning brief" },
  { value: "daily_coach", label: "Daily coach" },
  { value: "goal_gap", label: "Goal gap" },
  { value: "habit_coach", label: "Habit coach" },
  { value: "weekly_debrief", label: "Weekly debrief" },
  { value: "decision_support", label: "Decision support" }
];

export function AILabPanel({
  state,
  onStateChanged
}: {
  state: NexusLocalState;
  onStateChanged: (state: NexusLocalState) => void;
}) {
  const [actionType, setActionType] = useState<AIActionType>("morning_brief");
  const [decisionText, setDecisionText] = useState("");
  const [output, setOutput] = useState<AgentOutput | null>(null);
  const [running, setRunning] = useState(false);
  const context = useMemo(
    () => buildConsentFilteredAIContext(state, state.aiConsent),
    [state]
  );
  const enabledCategories = Object.entries(
    state.aiConsent?.allowedContextCategories ?? {}
  )
    .filter(([, enabled]) => enabled)
    .map(([key]) => key);

  async function approveRun() {
    setRunning(true);
    const result = await runApprovedAIRequest({
      actionType,
      state,
      userInput:
        actionType === "decision_support"
          ? sanitizeMultilineUserText(decisionText)
          : undefined,
      approvedContext: context
    });
    onStateChanged(result.state);
    setOutput(result.output);
    setRunning(false);
    toast(result.output.safetyStatus === "blocked" ? "AI request blocked" : "AI request completed", result.output.safetyStatus === "blocked" ? "error" : "success");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  return (
    <div className="space-y-4">
      <HudPanel title="AI Lab" kicker="Consent-First Provider Prep">
        <div className="grid gap-3 md:grid-cols-3">
          <Status label="Real AI prep" value={state.aiConsent?.realAIEnabled ? "Enabled" : "Disabled"} />
          <Status label="Provider mode" value={state.aiConsent?.providerMode ?? "mock"} />
          <Status label="Consent accepted" value={state.aiConsent?.consentAcceptedAt ? "Yes" : "No"} />
        </div>
        <form onSubmit={handleSubmit} className="mt-4 grid gap-3 md:grid-cols-[1fr_auto]">
          <select
            value={actionType}
            onChange={(event) => setActionType(event.target.value as AIActionType)}
            className="h-11 rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-sm text-white"
          >
            {actions.map((action) => (
              <option key={action.value} value={action.value}>
                {action.label}
              </option>
            ))}
          </select>
          <button type="button" disabled={running} onClick={approveRun} className="hud-button px-5 disabled:opacity-50">
            {running ? "Running..." : "Run Approved Test"}
          </button>
        </form>
        {actionType === "decision_support" ? (
          <textarea
            value={decisionText}
            onChange={(event) => setDecisionText(event.target.value)}
            placeholder="Should I focus on fitness this week?"
            className="mt-3 min-h-24 w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-nexus-cyan"
          />
        ) : null}
      </HudPanel>

      <AIOutboundPreview
        context={context}
        enabledCategories={enabledCategories}
        onApprove={approveRun}
        onCancel={() => toast("AI request cancelled", "info")}
      />

      {output ? (
        <HudPanel title={output.title} kicker="Last Response">
          <div className="mb-3">
            <AIStatusBadge output={output} advanced />
          </div>
          <p className="text-sm leading-6 text-slate-300">{output.message}</p>
          <div className="mt-3 grid gap-2">
            {output.recommendations.map((item) => (
              <p key={item} className="text-sm text-slate-300">{item}</p>
            ))}
          </div>
        </HudPanel>
      ) : null}
    </div>
  );
}

function Status({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
      <p className="text-xs uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <p className="mt-1 font-bold text-white">{value}</p>
    </div>
  );
}
