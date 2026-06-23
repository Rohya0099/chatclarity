"use client";

import {
  estimateContextTokens,
  getContextPreview
} from "@/lib/ai/data-boundary";
import type { AIContext } from "@/lib/ai/types/ai-types";

export function AIOutboundPreview({
  context,
  enabledCategories,
  onApprove,
  onCancel
}: {
  context: AIContext;
  enabledCategories: string[];
  onApprove: () => void;
  onCancel: () => void;
}) {
  const preview = getContextPreview(context);

  return (
    <div className="rounded-lg border border-cyan-300/20 bg-white/[0.035] p-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-bold text-white">Your data stays private</p>
          <p className="mt-1 text-sm leading-6 text-slate-300">
            AI is using your data safely. Only a short summary is used, and raw
            localStorage, backups, secrets, and long private notes are never sent.
          </p>
        </div>
        <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-bold text-cyan-100">
          ~{estimateContextTokens(context)} tokens
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {enabledCategories.length ? (
          enabledCategories.map((category) => (
            <span key={category} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-slate-200">
              {category}
            </span>
          ))
        ) : (
          <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-2.5 py-1 text-xs text-amber-100">
            private mode
          </span>
        )}
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        {preview.map((item) => (
          <div key={item.label} className="rounded-lg border border-cyan-300/10 bg-black/10 p-2.5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">{item.label}</p>
            <p className="mt-1 text-sm text-slate-200">{item.value}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-emerald-200">
        Private details are protected before AI runs.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button type="button" onClick={onApprove} className="hud-button px-5">
          Approve This Request
        </button>
        <button type="button" onClick={onCancel} className="hud-button-compact text-slate-200">
          Cancel
        </button>
      </div>
    </div>
  );
}
