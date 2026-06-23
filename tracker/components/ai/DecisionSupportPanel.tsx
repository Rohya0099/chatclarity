"use client";

import { FormEvent, useMemo, useState } from "react";
import { ActionPlanPreview } from "@/components/action-plan/ActionPlanPreview";
import { AIOutboundPreview } from "@/components/ai/AIOutboundPreview";
import { AIStatusBadge } from "@/components/ai/AIStatusBadge";
import { HudPanel } from "@/components/hud/HudPanel";
import { buildConsentFilteredAIContext } from "@/lib/ai/data-boundary";
import { runApprovedAIRequest } from "@/lib/ai/approved-ai-runner";
import {
  applyActionPlan,
  generateActionPlan,
  type GeneratedActionPlan
} from "@/lib/action-plan/action-plan-engine";
import { runDecisionAnalysis, type DecisionAnalysis } from "@/lib/decision/decision-engine";
import { getRecentDecisions, saveDecision } from "@/lib/decision/decision-storage";
import { saveNexusState } from "@/lib/storage/local-storage";
import { sanitizeMultilineUserText } from "@/lib/security/sanitize";
import type { AgentOutput } from "@/lib/ai/types/ai-types";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function DecisionSupportPanel({
  state,
  onStateChanged
}: {
  state: NexusLocalState;
  onStateChanged: (state: NexusLocalState) => void;
}) {
  const [decision, setDecision] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState("");
  const [analysis, setAnalysis] = useState<DecisionAnalysis | null>(null);
  const [decisionId, setDecisionId] = useState<string | null>(null);
  const [actionPlan, setActionPlan] = useState<GeneratedActionPlan | null>(null);
  const [providerOutput, setProviderOutput] = useState<AgentOutput | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const previewContext = useMemo(
    () => buildConsentFilteredAIContext(state, state.aiConsent),
    [state]
  );
  const enabledCategories = Object.entries(state.aiConsent?.allowedContextCategories ?? {})
    .filter(([, enabled]) => enabled)
    .map(([category]) => category);
  const recentDecisions = getRecentDecisions(state, 3);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const safeDecision = sanitizeMultilineUserText(decision).slice(0, 500);
    if (!safeDecision) {
      return;
    }

    setPendingQuestion(safeDecision);
    setAnalysis(null);
    setDecisionId(null);
    setActionPlan(null);
    setProviderOutput(null);
    setShowPreview(true);
  }

  async function handleApprove() {
    if (!pendingQuestion) {
      return;
    }

    setLoading(true);
    const result = await runApprovedAIRequest({
      actionType: "decision_support",
      state,
      userInput: pendingQuestion,
      approvedContext: previewContext
    });
    setProviderOutput(result.output);

    if (result.output.safetyStatus === "blocked") {
      onStateChanged(result.state);
      saveNexusState(result.state);
      setShowPreview(false);
      setLoading(false);
      return;
    }

    const structured = runDecisionAnalysis(result.state, pendingQuestion);
    const nextDecisionId = `decision-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const nextState = saveDecision(result.state, {
      id: nextDecisionId,
      question: pendingQuestion,
      summary: structured.summary,
      recommendation: structured.recommendation,
      confidence: structured.confidence
    });
    setAnalysis(structured);
    setDecisionId(nextDecisionId);
    setShowPreview(false);
    setLoading(false);
    onStateChanged(nextState);
    saveNexusState(nextState);
  }

  function handleGenerateActionPlan() {
    if (!analysis) {
      return;
    }

    setActionPlan(generateActionPlan(analysis, state, decisionId ?? undefined));
  }

  function handleApproveActionPlan(plan: GeneratedActionPlan) {
    const nextState = applyActionPlan(state, plan);
    setActionPlan(null);
    onStateChanged(nextState);
    saveNexusState(nextState);
  }

  return (
    <HudPanel title="Decision Engine" kicker="Safe AI Preview">
      <p className="mb-3 text-sm leading-6 text-slate-300">
        Ask a real-life question. NEXUS shows what AI will use first, runs only
        the local fake-provider path after approval, then gives structured guidance.
      </p>
      <form onSubmit={handleSubmit} className="space-y-3">
        <textarea
          value={decision}
          onChange={(event) => setDecision(event.target.value)}
          placeholder="Should I focus on fitness this week?"
          className="min-h-28 w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-nexus-cyan"
        />
        <button type="submit" className="hud-button px-5">
          Review What AI Uses
        </button>
      </form>

      {showPreview ? (
        <div className="mt-4">
          <AIOutboundPreview
            context={previewContext}
            enabledCategories={enabledCategories}
            onApprove={handleApprove}
            onCancel={() => setShowPreview(false)}
          />
          {loading ? (
            <p className="mt-3 text-sm font-semibold text-cyan-100">
              Running local fake-provider approval path...
            </p>
          ) : null}
        </div>
      ) : null}

      {providerOutput ? (
        <div className="mt-4 rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
          <AIStatusBadge output={providerOutput} advanced={state.profile.mode === "advanced"} />
          {providerOutput.safetyStatus === "blocked" ? (
            <p className="mt-3 text-sm leading-6 text-amber-100">{providerOutput.message}</p>
          ) : null}
        </div>
      ) : null}

      {analysis ? (
        <div className="mt-4 grid gap-3">
          <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-nexus-cyan">
              Summary
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-200">{analysis.summary}</p>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <DecisionList title="Pros" items={analysis.pros} />
            <DecisionList title="Cons" items={analysis.cons} />
          </div>
          <DecisionList title="Risks" items={analysis.risks} />
          <div className="rounded-lg border border-emerald-300/20 bg-emerald-300/10 p-3">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-100">
              Recommendation
            </p>
            <p className="mt-2 text-sm font-semibold leading-6 text-white">
              {analysis.recommendation}
            </p>
            <p className="mt-2 text-xs text-emerald-100">
              Confidence {Math.round(analysis.confidence * 100)}% / {analysis.decisionType}
            </p>
          </div>
          <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-nexus-cyan">
              Reasoning
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-300">{analysis.reasoning}</p>
          </div>
          <DecisionList title="Next Steps" items={analysis.nextSteps} />
          <div className="rounded-lg border border-emerald-300/20 bg-emerald-300/10 p-3">
            <p className="text-sm font-semibold leading-6 text-white">
              Turn this decision into an approved execution plan.
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-100">
              Nothing is added until you approve the preview.
            </p>
            <button type="button" onClick={handleGenerateActionPlan} className="hud-button mt-3 px-5">
              Generate Action Plan
            </button>
          </div>
        </div>
      ) : null}

      {actionPlan ? (
        <div className="mt-4">
          <ActionPlanPreview
            plan={actionPlan}
            onApprove={handleApproveActionPlan}
            onCancel={() => setActionPlan(null)}
          />
        </div>
      ) : null}

      {recentDecisions.length ? (
        <div className="mt-5 rounded-lg border border-white/10 bg-white/[0.025] p-3">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
            Recent Local Decisions
          </p>
          <div className="mt-2 grid gap-2">
            {recentDecisions.map((item) => (
              <div key={item.id} className="text-sm leading-6 text-slate-300">
                <p className="font-semibold text-white">{item.question}</p>
                <p>{item.recommendation}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </HudPanel>
  );
}

function DecisionList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-nexus-cyan">
        {title}
      </p>
      <div className="mt-2 grid gap-2">
        {items.map((item) => (
          <p key={item} className="text-sm leading-6 text-slate-300">
            {item}
          </p>
        ))}
      </div>
    </div>
  );
}
