import { HudPanel } from "@/components/hud/HudPanel";
import { calculateReviewInsights } from "@/lib/analytics/review-insights";
import type { DailyReview } from "@/lib/types/nexus-types";

type ReviewInsightsPanelProps = {
  reviews: DailyReview[];
  advanced?: boolean;
};

export function ReviewInsightsPanel({ reviews, advanced = false }: ReviewInsightsPanelProps) {
  const insights = calculateReviewInsights(reviews);

  return (
    <HudPanel title={advanced ? "Review Consistency" : "Review Insights"} kicker="Reflection">
      {!insights.hasEnoughData ? (
        <p className="text-slate-300">
          Complete daily reviews for 3 days to unlock insights.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <Metric label="Average Mood" value={insights.averageMood} />
          <Metric label="Average Energy" value={insights.averageEnergy} />
          <Metric label="Review Rhythm" value={insights.reviewCompletionStreak} />
          <Metric label="Reviews This Week" value={insights.reviewsThisWeek} />
          <Metric label="Weak Day" value={insights.mostCommonWeakDay ?? "None"} />
        </div>
      )}
    </HudPanel>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
      <p className="text-xs uppercase tracking-[0.12em] text-slate-400">{label}</p>
      <p className="mt-1 text-xl font-bold text-white">{value}</p>
    </div>
  );
}
