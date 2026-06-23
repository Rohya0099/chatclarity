import type { UserMode, UserPersona } from "@/lib/types/nexus-types";

export type AgentConfidence = number;
export type AgentSafetyStatus = "safe" | "needs_review" | "blocked";

export type AIActionType =
  | "morning_brief"
  | "daily_coach"
  | "goal_gap"
  | "habit_coach"
  | "weekly_debrief"
  | "life_score_explanation"
  | "decision_support"
  | "chat";

export type AIInsightType =
  | "brief"
  | "coach"
  | "goal_gap"
  | "habit"
  | "weekly"
  | "life_score"
  | "decision"
  | "chat";

export type AIContextItem = {
  id: string;
  title: string;
  status?: string;
  priority?: string;
  progress?: number;
  lifeArea?: string;
  linkedTaskCount?: number;
};

export type AIHistorySummary = {
  date: string;
  dayScore: number;
  tasksCompleted: number;
  totalTasks: number;
  habitsCompleted: number;
  totalHabits: number;
  mood: number | null;
  energy: number | null;
};

export type AIReviewSummary = {
  date: string;
  mood: number;
  energy: number;
  summary: string;
};

export type AILifeAreaScore = {
  lifeArea: string;
  score: number;
};

export type AIChatContextMessage = {
  role: "user" | "assistant";
  message: string;
};

export type AIPlanProgressSummary = {
  id: string;
  title: string;
  successScore: number;
  statusSuggestion: string;
};

export type AIBurnoutRiskSummary = {
  score: number;
  level: "low" | "moderate" | "high" | "critical";
  signals: string[];
};

export type AIContext = {
  persona: UserPersona;
  mode: UserMode;
  displayName?: string;
  lifeFocus?: string;
  today: {
    dayScore: number;
    xp: number;
    streak: number;
  };
  activeTasks: AIContextItem[];
  activeHabits: AIContextItem[];
  activeGoals: AIContextItem[];
  last7Days: AIHistorySummary[];
  weeklyFocus?: string;
  latestReview?: AIReviewSummary;
  lifeAreaScores: AILifeAreaScore[];
  recentChatMessages?: AIChatContextMessage[];
  activePlanProgress?: AIPlanProgressSummary[];
  burnoutRisk?: AIBurnoutRiskSummary;
};

export type AgentInput = {
  actionType: AIActionType;
  context: AIContext;
  optionalInput?: string;
};

export type AgentOutput = {
  id: string;
  type: AIInsightType;
  title: string;
  message: string;
  recommendations: string[];
  confidence: AgentConfidence;
  safetyStatus: AgentSafetyStatus;
  createdAt: string;
  sourceAgent: string;
};

export type AgentResult = {
  output: AgentOutput;
  contextUsed: "safe_allowlisted_context";
};
