import type { AIActionType, AIContext } from "@/lib/ai/types/ai-types";
import type { AIProviderRequest } from "@/lib/ai/providers/ai-provider-types";

const validActionTypes: AIActionType[] = [
  "morning_brief",
  "daily_coach",
  "goal_gap",
  "habit_coach",
  "weekly_debrief",
  "life_score_explanation",
  "decision_support",
  "chat"
];

const MAX_STRING_LENGTH = 1200;
const MAX_REQUEST_ID_LENGTH = 160;
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const JSON_INJECTION_PATTERNS = [
  /<\s*\/?\s*script/i,
  /\{\s*"role"\s*:/i,
  /"role"\s*:\s*"(?:system|developer|assistant)"/i
];
const allowedRequestKeys = ["actionType", "context", "userInput", "requestId"];
const allowedContextKeys = [
  "persona",
  "mode",
  "displayName",
  "lifeFocus",
  "today",
  "activeTasks",
  "activeHabits",
  "activeGoals",
  "last7Days",
  "weeklyFocus",
  "latestReview",
  "lifeAreaScores",
  "recentChatMessages",
  "activePlanProgress",
  "burnoutRisk"
];

export type ValidatedAIRouteRequest = {
  request: AIProviderRequest;
};

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(value).every((key) => keys.includes(key));
}

function isActionType(value: unknown): value is AIActionType {
  return typeof value === "string" && validActionTypes.includes(value as AIActionType);
}

function assertSafeKeys(value: Record<string, unknown>) {
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_KEYS.has(key)) {
      throw new Error("Invalid AI request field.");
    }
  }
}

function sanitizeString(value: unknown, field: string, maxLength = MAX_STRING_LENGTH): string | undefined {
  if (value === undefined) return undefined;

  if (typeof value !== "string" || value.length > maxLength) {
    throw new Error(`Invalid ${field}.`);
  }

  if (JSON_INJECTION_PATTERNS.some((pattern) => pattern.test(value))) {
    throw new Error(`Invalid ${field}.`);
  }

  return value.trim();
}

function sanitizeFiniteNumber(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Invalid ${field}.`);
  }

  return value;
}

function sanitizeTextRecord(value: unknown, keys: string[], field: string): Record<string, unknown> {
  if (!isPlainRecord(value) || !hasOnlyKeys(value, keys)) {
    throw new Error(`Invalid ${field}.`);
  }

  assertSafeKeys(value);
  return Object.fromEntries(
    keys
      .filter((key) => value[key] !== undefined)
      .map((key) => {
        const item = value[key];
        if (typeof item === "string") return [key, sanitizeString(item, `${field}.${key}`, MAX_STRING_LENGTH)];
        if (typeof item === "number") return [key, sanitizeFiniteNumber(item, `${field}.${key}`)];
        if (item === null) return [key, null];
        throw new Error(`Invalid ${field}.${key}.`);
      })
  );
}

function sanitizeSummaryArray(
  value: unknown,
  keys: string[],
  field: string,
  maxItems: number
): Array<Record<string, unknown>> {
  if (!Array.isArray(value) || value.length > maxItems) {
    throw new Error(`Invalid ${field}.`);
  }

  return value.map((item, index) => sanitizeTextRecord(item, keys, `${field}.${index}`));
}

function sanitizeBurnoutRisk(value: unknown): AIContext["burnoutRisk"] {
  if (value === undefined) return undefined;
  if (!isPlainRecord(value) || !hasOnlyKeys(value, ["score", "level", "signals"])) {
    throw new Error("Invalid safe context.");
  }

  assertSafeKeys(value);
  if (
    typeof value.score !== "number" ||
    (value.level !== "low" &&
      value.level !== "moderate" &&
      value.level !== "high" &&
      value.level !== "critical") ||
    !Array.isArray(value.signals) ||
    value.signals.length > 5 ||
    !value.signals.every((signal) => typeof signal === "string")
  ) {
    throw new Error("Invalid safe context.");
  }

  return {
    score: value.score,
    level: value.level,
    signals: value.signals.map((signal, index) => sanitizeString(signal, `burnout signal ${index}`, 160) ?? "")
  };
}

function isSafeContext(value: unknown): value is AIContext {
  if (!isPlainRecord(value)) {
    return false;
  }

  const context = value as Partial<AIContext>;
  return (
    hasOnlyKeys(value, allowedContextKeys) &&
    typeof context.persona === "string" &&
    (context.mode === "simple" || context.mode === "advanced") &&
    isPlainRecord(context.today) &&
    Array.isArray(context.activeTasks) &&
    Array.isArray(context.activeHabits) &&
    Array.isArray(context.activeGoals) &&
    Array.isArray(context.last7Days) &&
    Array.isArray(context.lifeAreaScores)
  );
}

function validateString(value: unknown, field: string, maxLength: number): string {
  const sanitized = sanitizeString(value, field, maxLength);
  if (!sanitized) {
    throw new Error(`Invalid ${field}.`);
  }

  return sanitized;
}

function sanitizeAIContext(value: unknown): AIContext {
  if (!isSafeContext(value)) {
    throw new Error("Invalid safe context.");
  }

  assertSafeKeys(value);

  return {
    persona: validateString(value.persona, "persona", 80) as AIContext["persona"],
    mode: value.mode,
    displayName: sanitizeString(value.displayName, "display name", 80),
    lifeFocus: sanitizeString(value.lifeFocus, "life focus", 240),
    today: sanitizeTextRecord(value.today, ["dayScore", "xp", "streak"], "today") as AIContext["today"],
    activeTasks: sanitizeSummaryArray(
      value.activeTasks,
      ["id", "title", "status", "priority", "linkedTaskCount"],
      "activeTasks",
      12
    ) as AIContext["activeTasks"],
    activeHabits: sanitizeSummaryArray(
      value.activeHabits,
      ["id", "title", "status", "progress"],
      "activeHabits",
      12
    ) as AIContext["activeHabits"],
    activeGoals: sanitizeSummaryArray(
      value.activeGoals,
      ["id", "title", "status", "progress", "lifeArea", "linkedTaskCount"],
      "activeGoals",
      12
    ) as AIContext["activeGoals"],
    last7Days: sanitizeSummaryArray(
      value.last7Days,
      ["date", "dayScore", "tasksCompleted", "totalTasks", "habitsCompleted", "totalHabits", "mood", "energy"],
      "last7Days",
      7
    ) as AIContext["last7Days"],
    weeklyFocus: sanitizeString(value.weeklyFocus, "weekly focus", 240),
    latestReview: value.latestReview
      ? (sanitizeTextRecord(value.latestReview, ["date", "mood", "energy", "summary"], "latestReview") as AIContext["latestReview"])
      : undefined,
    lifeAreaScores: sanitizeSummaryArray(
      value.lifeAreaScores,
      ["lifeArea", "score"],
      "lifeAreaScores",
      10
    ) as AIContext["lifeAreaScores"],
    recentChatMessages: value.recentChatMessages
      ? (sanitizeSummaryArray(
          value.recentChatMessages,
          ["role", "message"],
          "recentChatMessages",
          10
        ) as AIContext["recentChatMessages"])
      : undefined,
    activePlanProgress: value.activePlanProgress
      ? (sanitizeSummaryArray(
          value.activePlanProgress,
          ["id", "title", "successScore", "statusSuggestion"],
          "activePlanProgress",
          5
        ) as AIContext["activePlanProgress"])
      : undefined,
    burnoutRisk: sanitizeBurnoutRisk(value.burnoutRisk)
  };
}

export function validateAIRouteRequest(payload: unknown): ValidatedAIRouteRequest {
  if (!isPlainRecord(payload)) {
    throw new Error("Malformed AI request.");
  }

  assertSafeKeys(payload);
  const request = payload.request as Partial<AIProviderRequest> | undefined;
  if (!isPlainRecord(request) || !hasOnlyKeys(request, allowedRequestKeys)) {
    throw new Error("Missing AI request.");
  }

  assertSafeKeys(request);
  if (!isActionType(request.actionType)) {
    throw new Error("Invalid action type.");
  }

  return {
    request: {
      actionType: request.actionType,
      context: sanitizeAIContext(request.context),
      userInput: sanitizeString(request.userInput, "AI input", MAX_STRING_LENGTH),
      requestId: validateString(request.requestId, "request id", MAX_REQUEST_ID_LENGTH)
    }
  };
}
