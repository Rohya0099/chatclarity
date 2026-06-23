"use client";

import { AIStatusBadge } from "@/components/ai/AIStatusBadge";
import type { LocalAIInsight } from "@/lib/types/nexus-types";

type AIInsightCardProps = {
  insight: LocalAIInsight;
  advanced?: boolean;
  compact?: boolean;
  onDismiss?: (id: string) => void;
};

const insightIcons: Record<string, string> = {
  brief: "!",
  coach: ">",
  goal_gap: "G",
  habit: "H",
  weekly: "W",
  life_score: "L",
  decision: "?",
  chat: "N"
};

function priorityClasses(priority: LocalAIInsight["priority"]) {
  if (priority === "high") {
    return "border-red-300/40 bg-red-300/10 text-red-100";
  }
  if (priority === "medium") {
    return "border-amber-300/40 bg-amber-300/10 text-amber-100";
  }
  return "border-emerald-300/40 bg-emerald-300/10 text-emerald-100";
}

export function AIInsightCard({
  insight,
  advanced = false,
  compact = false,
  onDismiss
}: AIInsightCardProps) {
  const priority = insight.priority ?? "low";
  const warning = insight.recommendations.find((item) => /warning|risk|avoid|miss|drop/i.test(item));
  const todayFocus = insight.recommendations.find((item) => /priority|focus|finish|complete/i.test(item)) ?? insight.recommendations[0];
  const suggestion = insight.recommendations.find((item) => item !== warning && item !== todayFocus) ?? insight.recommendations[1];
  const rateLimited = /limit reached|rate limited|too fast|too close/i.test(insight.message);
  const displayMessage = rateLimited
    ? "You have reached today's AI preview limit. Try again tomorrow or upgrade later."
    : insight.message;

  return (
    <article className={`rounded-lg border p-3 shadow-[0_0_22px_rgba(0,212,255,0.05)] ${rateLimited ? "border-cyan-300/20 bg-cyan-300/[0.055]" : "border-cyan-300/15 bg-white/[0.035]"}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg border border-cyan-300/20 bg-cyan-300/10 text-xs font-black text-cyan-100">
              {insightIcons[insight.type] ?? "A"}
            </span>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-cyan-100">
              Priority Insight
            </p>
            <span className={`rounded-full border px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.12em] ${priorityClasses(priority)}`}>
              {priority}
            </span>
          </div>
          <h3 className="mt-2 text-base font-black text-white">
            {rateLimited ? "AI preview paused for today" : insight.title}
          </h3>
          <p className={`mt-2 text-sm leading-6 text-slate-300 ${compact ? "line-clamp-2" : ""}`}>
            {displayMessage}
          </p>
        </div>
        <AIStatusBadge output={insight} advanced={advanced} />
      </div>
      {!compact && insight.whyThisMatters ? (
        <div className="mt-3 rounded-lg border border-cyan-300/10 bg-black/10 p-2.5">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">
            Why this matters
          </p>
          <p className="mt-1 text-sm text-slate-300">{insight.whyThisMatters}</p>
        </div>
      ) : null}
      {!compact && insight.recommendations.length ? (
        <div className="mt-3 grid gap-2">
          {warning ? (
            <CoachLine label="Warning" value={warning} tone="warning" />
          ) : null}
          {todayFocus ? (
            <CoachLine label="Today Focus" value={todayFocus} tone="focus" />
          ) : null}
          {suggestion ? (
            <CoachLine label="Suggestion" value={suggestion} tone="suggestion" />
          ) : null}
        </div>
      ) : null}
      {onDismiss ? (
        <button
          type="button"
          onClick={() => onDismiss(insight.id)}
          className="hud-button-compact mt-3 text-slate-200"
        >
          Dismiss
        </button>
      ) : null}
    </article>
  );
}

function CoachLine({
  label,
  value,
  tone
}: {
  label: string;
  value: string;
  tone: "warning" | "focus" | "suggestion";
}) {
  const toneClass =
    tone === "warning"
      ? "border-amber-300/20 bg-amber-300/10 text-amber-100"
      : tone === "focus"
        ? "border-emerald-300/20 bg-emerald-300/10 text-emerald-100"
        : "border-cyan-300/20 bg-cyan-300/10 text-cyan-100";

  return (
    <div className={`rounded-lg border p-2.5 ${toneClass}`}>
      <p className="text-[0.68rem] font-black uppercase tracking-[0.14em]">{label}</p>
      <p className="mt-1 text-sm leading-6 text-slate-100">{value}</p>
    </div>
  );
}
