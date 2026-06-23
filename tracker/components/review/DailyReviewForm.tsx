"use client";

import { FormEvent, useState } from "react";
import { sanitizeMultilineUserText } from "@/lib/security/sanitize";
import type { DailyReview, ReviewRating } from "@/lib/types/nexus-types";

type DailyReviewFormProps = {
  review: DailyReview | null;
  onSaveReview: (review: Omit<DailyReview, "createdAt" | "updatedAt">) => void;
  todayKey: string;
};

const ratings: ReviewRating[] = [1, 2, 3, 4, 5];

export function DailyReviewForm({
  review,
  onSaveReview,
  todayKey
}: DailyReviewFormProps) {
  const [wins, setWins] = useState(review?.wins ?? "");
  const [challenges, setChallenges] = useState(review?.challenges ?? "");
  const [mood, setMood] = useState<ReviewRating>(review?.mood ?? 3);
  const [energy, setEnergy] = useState<ReviewRating>(review?.energy ?? 3);
  const [lesson, setLesson] = useState(review?.lesson ?? "");
  const [tomorrowFocus, setTomorrowFocus] = useState(
    review?.tomorrowFocus ?? ""
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    onSaveReview({
      date: todayKey,
      wins: sanitizeMultilineUserText(wins),
      challenges: sanitizeMultilineUserText(challenges),
      mood,
      energy,
      lesson: sanitizeMultilineUserText(lesson),
      tomorrowFocus: sanitizeMultilineUserText(tomorrowFocus)
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-slate-300">Wins</span>
        <textarea
          value={wins}
          onChange={(event) => setWins(event.target.value)}
          className="min-h-20 w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-nexus-cyan"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-slate-300">
          Challenges
        </span>
        <textarea
          value={challenges}
          onChange={(event) => setChallenges(event.target.value)}
          className="min-h-20 w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-nexus-cyan"
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-300">Mood</span>
          <select
            value={mood}
            onChange={(event) => setMood(Number(event.target.value) as ReviewRating)}
            className="h-10 w-full rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-sm text-white"
          >
            {ratings.map((rating) => (
              <option key={rating} value={rating}>
                {rating}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-300">Energy</span>
          <select
            value={energy}
            onChange={(event) =>
              setEnergy(Number(event.target.value) as ReviewRating)
            }
            className="h-10 w-full rounded-lg border border-cyan-300/25 bg-[#0E1728] px-3 text-sm text-white"
          >
            {ratings.map((rating) => (
              <option key={rating} value={rating}>
                {rating}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-slate-300">Lesson</span>
        <textarea
          value={lesson}
          onChange={(event) => setLesson(event.target.value)}
          className="min-h-20 w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-nexus-cyan"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-slate-300">
          Tomorrow focus
        </span>
        <textarea
          value={tomorrowFocus}
          onChange={(event) => setTomorrowFocus(event.target.value)}
          className="min-h-20 w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-nexus-cyan"
        />
      </label>
      <button type="submit" className="hud-button px-5">
        Save Review
      </button>
    </form>
  );
}
