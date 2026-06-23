import type { DashboardCustomization } from "@/lib/customization/customization-types";
import type {
  AIActionType,
  AgentSafetyStatus,
  AIInsightType
} from "@/lib/ai/types/ai-types";

export type UserPersona =
  | "Student"
  | "Job Seeker"
  | "Business Owner"
  | "Creator"
  | "Parent"
  | "Fitness Focused"
  | "Spiritual Growth"
  | "Retired / Elder"
  | "Custom";

export type UserMode = "simple" | "advanced";

export type TaskPriority = "low" | "medium" | "high";
export type TaskRecurrence = "none" | "daily" | "weekly";
export type ActiveRecurrence = "daily" | "weekly";

export type GoalCategory =
  | "personal"
  | "career"
  | "health"
  | "learning"
  | "spiritual"
  | "family"
  | "custom";

export type GoalTimeframe = "daily" | "weekly" | "monthly" | "yearly" | "life";
export type LifeArea =
  | "Career"
  | "Health"
  | "Learning"
  | "Family"
  | "Spiritual"
  | "Finance"
  | "Creativity"
  | "Discipline"
  | "Custom";

export type ReviewRating = 1 | 2 | 3 | 4 | 5;

export type UserProfile = {
  persona: UserPersona;
  mode: UserMode;
  displayName?: string;
  lifeFocus?: string;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Task = {
  id: string;
  title: string;
  completed: boolean;
  priority: TaskPriority;
  personaCategory: UserPersona;
  xpValue: number;
  goalId?: string;
  recurrence?: TaskRecurrence;
  sourceRecurringId?: string;
  createdAt: string;
  completedAt: string | null;
};

export type Habit = {
  id: string;
  title: string;
  completedToday: boolean;
  streak: number;
  createdAt: string;
  lastCompletedAt: string | null;
  recurrence?: ActiveRecurrence;
  active?: boolean;
};

export type RecurringTaskTemplate = {
  id: string;
  title: string;
  priority: TaskPriority;
  personaCategory: UserPersona | "custom";
  goalId?: string;
  recurrence: ActiveRecurrence;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  lastGeneratedAt?: string;
};

export type DailyMission = {
  id: string;
  date: string;
  text: string;
  createdAt: string;
  updatedAt: string;
};

export type Goal = {
  id: string;
  title: string;
  category: GoalCategory;
  lifeArea?: LifeArea;
  timeframe: GoalTimeframe;
  progress: number;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

export type GoalProgressLog = {
  id: string;
  goalId: string;
  goalTitle: string;
  previousProgress: number;
  newProgress: number;
  date: string;
  createdAt: string;
};

export type DailyReview = {
  date: string;
  wins: string;
  challenges: string;
  mood: ReviewRating;
  energy: ReviewRating;
  lesson: string;
  tomorrowFocus: string;
  createdAt: string;
  updatedAt: string;
};

export type WeeklyPlan = {
  id: string;
  weekStart: string;
  weekEnd: string;
  focus: string;
  priorities: string[];
  notes: string;
  plannedTaskIds: string[];
  plannedHabitIds: string[];
  linkedGoalIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type DailyHistory = {
  id: string;
  date: string;
  dayScore: number;
  xpEarned: number;
  tasksCompleted: number;
  totalTasks: number;
  habitsCompleted: number;
  totalHabits: number;
  completedTaskTitles: string[];
  completedHabitTitles: string[];
  missionText: string;
  reviewCompleted: boolean;
  mood: ReviewRating | null;
  energy: ReviewRating | null;
  activeGoalsCount: number;
  completedGoalsCount: number;
  goalAlignmentPercent: number;
  persona: UserPersona;
  mode: UserMode;
  createdAt: string;
  updatedAt: string;
};

export type LocalAIInsight = {
  id: string;
  type: AIInsightType;
  title: string;
  message: string;
  recommendations: string[];
  confidence: number;
  safetyStatus: AgentSafetyStatus;
  read: boolean;
  dismissed: boolean;
  createdAt: string;
  sourceAgent: string;
  priority?: "high" | "medium" | "low";
  priorityScore?: number;
  whyThisMatters?: string;
};

export type AIContextCategoryKey =
  | "profile"
  | "tasks"
  | "habits"
  | "goals"
  | "history"
  | "reviews"
  | "lifeAreas";

export type AIConsentSettings = {
  realAIEnabled: boolean;
  consentAcceptedAt?: string;
  allowedContextCategories: Record<AIContextCategoryKey, boolean>;
  providerMode: "mock" | "fake-provider" | "real-provider";
};

export type AIUsage = {
  date: string;
  fakeProviderRequestsToday: number;
  realProviderRequestsToday?: number;
  decisionRequestsToday: number;
  weeklyDebriefWeekKey?: string;
  estimatedTokensToday: number;
  simulatedCostToday: number;
  realCostToday?: number;
};

export type AIRequestLog = {
  id: string;
  requestId: string;
  actionType: AIActionType;
  provider: "mock-local" | "fake-provider" | "real-provider";
  contextCategoriesUsed: string[];
  estimatedTokens: number;
  simulatedCost: number;
  status: "approved" | "cancelled" | "blocked" | "completed" | "rate_limited";
  createdAt: string;
};

export type LifeScoreHistoryRecord = {
  id: string;
  date: string;
  score: number;
  grade: string;
  breakdown: Record<string, number>;
  createdAt: string;
};

export type AIChatHistoryMessage = {
  id: string;
  role: "user" | "assistant";
  message: string;
  createdAt: string;
};

export type DecisionHistoryRecord = {
  id: string;
  question: string;
  summary: string;
  recommendation: string;
  confidence: number;
  createdAt: string;
};

export type ActionPlanRecord = {
  id: string;
  title: string;
  decisionId?: string;
  decisionType?: string;
  createdAt: string;
  appliedAt?: string;
  status: "draft" | "approved" | "active" | "completed" | "abandoned";
  generatedTaskIds: string[];
  generatedHabitIds: string[];
  weeklyPlanId?: string;
  targetWeekStart?: string;
  successScore?: number;
  completedTaskCount?: number;
  totalTaskCount?: number;
  completedHabitCount?: number;
  totalHabitCount?: number;
  reviewId?: string;
  lessons?: string[];
};

export type PlanReview = {
  id: string;
  planId: string;
  date: string;
  result: "worked" | "partially_worked" | "did_not_work";
  lesson: string;
  whatBlockedYou?: string;
  whatHelped?: string;
  createdAt: string;
};

export type AITriggerMeta = {
  lastMorningBrief?: string;
  lastDailyCoach?: string;
  lastWeeklyDebrief?: string;
};

export type AIProactiveSettings = {
  enabled: boolean;
  morningBrief: boolean;
  weeklyDebrief: boolean;
  dailyCoach: boolean;
};

export type SubscriptionState = {
  plan: "free" | "pro";
  startedAt?: string;
  expiresAt?: string;
};

export type NexusLocalState = {
  profile: UserProfile;
  tasks: Task[];
  habits: Habit[];
  goals: Goal[];
  goalProgressLogs: GoalProgressLog[];
  dailyMission: DailyMission;
  dailyReviews: DailyReview[];
  weeklyPlans: WeeklyPlan[];
  customization: DashboardCustomization;
  recurringTaskTemplates: RecurringTaskTemplate[];
  dayStartCompletedForDate?: string | null;
  dayEndCompletedForDate?: string | null;
  tomorrowFocus?: string;
  dailyHistory: DailyHistory[];
  aiInsights: LocalAIInsight[];
  localAIEnabled?: boolean;
  aiConsent?: AIConsentSettings;
  aiUsage?: AIUsage;
  aiRequestLogs?: AIRequestLog[];
  lifeScoreHistory?: LifeScoreHistoryRecord[];
  aiChatHistory?: AIChatHistoryMessage[];
  decisionHistory?: DecisionHistoryRecord[];
  actionPlans?: ActionPlanRecord[];
  planReviews?: PlanReview[];
  aiTriggerMeta?: AITriggerMeta;
  aiProactive?: AIProactiveSettings;
  subscription?: SubscriptionState;
  focusModeEnabled?: boolean;
  lastActiveDate: string;
  stats: {
    dayScore: number;
    xp: number;
    streak: number;
  };
  missionOfTheDay: string;
  goalPulse: string;
  updatedAt: string;
};
