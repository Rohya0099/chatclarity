"use client";

import Link from "next/link";
import { AIOutboundPreview } from "@/components/ai/AIOutboundPreview";
import { HudPanel } from "@/components/hud/HudPanel";
import { buildConsentFilteredAIContext } from "@/lib/ai/data-boundary";
import { clearAIInsights, saveAIInsights } from "@/lib/ai/ai-insight-storage";
import { runDailyAISet } from "@/lib/ai/orchestrator";
import type { AIContextCategoryKey, NexusLocalState } from "@/lib/types/nexus-types";
import { toast } from "@/lib/ui/toast";

type AIPreviewSettingsPanelProps = {
  state: NexusLocalState;
  onStateChanged: (state: NexusLocalState) => void;
};

export function AIPreviewSettingsPanel({
  state,
  onStateChanged
}: AIPreviewSettingsPanelProps) {
  function commit(nextState: NexusLocalState, message: string) {
    onStateChanged(nextState);
    toast(message);
  }
  const consent = state.aiConsent;
  const context = buildConsentFilteredAIContext(state, consent);
  const enabledCategories = Object.entries(consent?.allowedContextCategories ?? {})
    .filter(([, enabled]) => enabled)
    .map(([key]) => key);

  function updateConsent(nextConsent: NonNullable<NexusLocalState["aiConsent"]>) {
    commit(
      {
        ...state,
        aiConsent: nextConsent,
        updatedAt: new Date().toISOString()
      },
      "AI consent settings updated"
    );
  }

  function toggleCategory(category: AIContextCategoryKey) {
    if (!consent) {
      return;
    }

    updateConsent({
      ...consent,
      allowedContextCategories: {
        ...consent.allowedContextCategories,
        [category]: !consent.allowedContextCategories[category]
      }
    });
  }

  function updateProactive(nextProactive: NonNullable<NexusLocalState["aiProactive"]>) {
    commit(
      {
        ...state,
        aiProactive: nextProactive,
        updatedAt: new Date().toISOString()
      },
      "Proactive AI settings updated"
    );
  }

  return (
    <HudPanel title="AI Preview Controls" kicker="Local Mock AI">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-sm leading-6 text-slate-300">
            Local AI Preview uses your data safely in this browser. It makes no
            network requests and does not use real AI APIs.
          </p>
          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-200">
            Default off / your data stays private
          </p>
        </div>
        <label className="flex items-center gap-2 rounded-lg border border-cyan-300/20 bg-white/[0.03] p-3 text-sm font-bold text-white">
          <input
            type="checkbox"
            checked={Boolean(state.localAIEnabled)}
            onChange={(event) =>
              commit(
                {
                  ...state,
                  localAIEnabled: event.target.checked,
                  updatedAt: new Date().toISOString()
                },
                event.target.checked ? "Local AI Preview enabled" : "Local AI Preview disabled"
              )
            }
          />
          Enable Local AI Preview
        </label>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => commit(saveAIInsights(state, runDailyAISet(state)), "Local AI insights generated")}
          className="hud-button px-5"
        >
          Generate Today&apos;s AI Insights
        </button>
        <button
          type="button"
          onClick={() => commit(clearAIInsights(state), "Local AI insights cleared")}
          className="hud-button-compact text-slate-200"
        >
          Clear AI Insights
        </button>
      </div>
      <div className="mt-4 rounded-lg border border-cyan-300/15 bg-black/10 p-3 text-sm leading-6 text-slate-300">
        NEXUS shares only a short, safe summary such as your mode, score, active
        items, recent trends, and life areas. Raw backups, localStorage, secrets,
        tokens, credentials, and long private notes are not used.
      </div>
      {state.aiProactive ? (
        <div className="mt-4 rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="font-bold text-white">Proactive AI Coaching</p>
              <p className="mt-1 text-sm leading-6 text-slate-300">
                Generates local coaching insights from triggers such as dashboard load,
                day start, day end, review, and Life Score updates.
              </p>
            </div>
            <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] p-3 text-sm font-bold text-white">
              <input
                type="checkbox"
                checked={state.aiProactive.enabled}
                onChange={(event) =>
                  updateProactive({
                    ...state.aiProactive!,
                    enabled: event.target.checked
                  })
                }
              />
              Enable Proactive AI
            </label>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {[
              ["morningBrief", "Morning Brief"],
              ["dailyCoach", "Daily Coach"],
              ["weeklyDebrief", "Weekly Debrief"]
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm font-semibold text-slate-200">
                {label}
                <input
                  type="checkbox"
                  checked={Boolean(state.aiProactive?.[key as keyof NonNullable<NexusLocalState["aiProactive"]>])}
                  onChange={(event) =>
                    updateProactive({
                      ...state.aiProactive!,
                      [key]: event.target.checked
                    })
                  }
                />
              </label>
            ))}
          </div>
        </div>
      ) : null}
      {consent ? (
        <div className="mt-4 rounded-lg border border-emerald-300/15 bg-emerald-300/[0.04] p-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="font-bold text-white">Real AI Preview Setup</p>
              <p className="mt-1 text-sm leading-6 text-slate-300">
                This keeps the approval flow clear. Fake Provider Test does not
                make network calls.
              </p>
            </div>
            <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] p-3 text-sm font-bold text-white">
              <input
                type="checkbox"
                checked={consent.realAIEnabled}
                onChange={(event) =>
                  updateConsent({
                    ...consent,
                    realAIEnabled: event.target.checked,
                    consentAcceptedAt: event.target.checked
                      ? new Date().toISOString()
                      : undefined
                  })
                }
              />
              Enable real AI preparation
            </label>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
                Provider mode
              </span>
              <select
                value={consent.providerMode}
                onChange={(event) =>
                  updateConsent({
                    ...consent,
                    providerMode:
                      event.target.value === "real-provider"
                        ? "real-provider"
                        : event.target.value === "fake-provider"
                          ? "fake-provider"
                          : "mock"
                  })
                }
                className="h-10 w-full rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-sm text-white"
              >
                <option value="mock">Mock Local</option>
                <option value="fake-provider">Fake Provider Test</option>
                <option value="real-provider">Real Provider</option>
              </select>
            </label>
            <Link href="/ai-lab" className="hud-button self-end inline-flex items-center justify-center px-5">
              Open AI Lab
            </Link>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {Object.keys(consent.allowedContextCategories).map((category) => (
              <label key={category} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm font-semibold text-slate-200">
                {category}
                <input
                  type="checkbox"
                  checked={consent.allowedContextCategories[category as AIContextCategoryKey]}
                  onChange={() => toggleCategory(category as AIContextCategoryKey)}
                />
              </label>
            ))}
          </div>
          <div className="mt-4">
            <AIOutboundPreview
              context={context}
              enabledCategories={enabledCategories}
              onApprove={() => toast("Preview approved. Use AI Lab to run a test.", "info")}
              onCancel={() => toast("Preview cancelled", "info")}
            />
          </div>
        </div>
      ) : null}
    </HudPanel>
  );
}
