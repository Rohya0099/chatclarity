import { getTodayKey } from "@/lib/history/daily-history";
import type { SubscriptionState } from "@/lib/types/nexus-types";

type RateLimitEntry = {
  date: string;
  count: number;
  recent: number[];
};

const buckets = new Map<string, RateLimitEntry>();
const MIN_REQUEST_DELAY_MS = 300;
const RAPID_WINDOW_MS = 10_000;
const RAPID_LIMIT = 3;
const REAL_AI_LIMITS = {
  free: 5,
  pro: 50
};

function planFromSubscription(subscription: SubscriptionState | undefined): "free" | "pro" {
  return subscription?.plan === "pro" ? "pro" : "free";
}

export function resetRateLimitsForTests() {
  buckets.clear();
}

export function checkAIRouteRateLimit({
  sessionId,
  subscription,
  now = Date.now()
}: {
  sessionId: string;
  subscription?: SubscriptionState;
  now?: number;
}): { allowed: boolean; message?: string; remaining: number } {
  const plan = planFromSubscription(subscription);
  const limit = REAL_AI_LIMITS[plan];
  const date = getTodayKey();
  const key = `${sessionId}:${date}`;
  const existing = buckets.get(key);
  const entry: RateLimitEntry =
    existing?.date === date
      ? existing
      : {
          date,
          count: 0,
          recent: []
        };
  const recent = entry.recent.filter((stamp) => now - stamp <= RAPID_WINDOW_MS);
  const lastRequestAt = recent.at(-1);

  if (entry.count >= limit) {
    buckets.set(key, { ...entry, recent });
    return {
      allowed: false,
      message: "AI request limit reached for today. Local AI fallback is still available.",
      remaining: 0
    };
  }

  if (lastRequestAt !== undefined && now - lastRequestAt < MIN_REQUEST_DELAY_MS) {
    buckets.set(key, { ...entry, recent });
    return {
      allowed: false,
      message: "AI requests are too close together. Wait a moment and try again.",
      remaining: Math.max(0, limit - entry.count)
    };
  }

  if (recent.length >= RAPID_LIMIT) {
    buckets.set(key, { ...entry, recent });
    return {
      allowed: false,
      message: "AI requests are moving too fast. Wait a moment and try again.",
      remaining: Math.max(0, limit - entry.count)
    };
  }

  const nextEntry = {
    date,
    count: entry.count + 1,
    recent: [...recent, now]
  };
  buckets.set(key, nextEntry);

  return {
    allowed: true,
    remaining: Math.max(0, limit - nextEntry.count)
  };
}
