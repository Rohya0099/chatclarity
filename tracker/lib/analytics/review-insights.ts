import { getWeekStart } from "@/lib/planning/week-utils";
import type { DailyReview } from "@/lib/types/nexus-types";

export type ReviewInsights = {
  hasEnoughData: boolean;
  averageMood: number;
  averageEnergy: number;
  mostCommonWeakDay: string | null;
  reviewCompletionStreak: number;
  reviewsThisWeek: number;
};

function weekday(dateKey: string): string {
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "long"
  });
}

export function calculateReviewInsights(reviews: DailyReview[]): ReviewInsights {
  const sorted = [...reviews].sort((a, b) => b.date.localeCompare(a.date));
  const reviewsThisWeek = reviews.filter(
    (review) => getWeekStart(review.date) === getWeekStart()
  ).length;
  const averageMood =
    reviews.length > 0
      ? Math.round((reviews.reduce((total, review) => total + review.mood, 0) / reviews.length) * 10) / 10
      : 0;
  const averageEnergy =
    reviews.length > 0
      ? Math.round((reviews.reduce((total, review) => total + review.energy, 0) / reviews.length) * 10) / 10
      : 0;
  const weakDays = reviews.filter((review) => review.mood <= 2 || review.energy <= 2);
  const weakDayCounts = weakDays.reduce<Record<string, number>>((counts, review) => {
    const day = weekday(review.date);
    counts[day] = (counts[day] ?? 0) + 1;
    return counts;
  }, {});
  const mostCommonWeakDay =
    Object.entries(weakDayCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  let reviewCompletionStreak = 0;
  let cursor = new Date();

  while (true) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
    if (!sorted.some((review) => review.date === key)) {
      break;
    }
    reviewCompletionStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    hasEnoughData: reviews.length >= 3,
    averageMood,
    averageEnergy,
    mostCommonWeakDay,
    reviewCompletionStreak,
    reviewsThisWeek
  };
}
