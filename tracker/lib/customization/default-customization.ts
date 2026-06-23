import type {
  BorderRadiusSize,
  CardStyle,
  DashboardCustomization,
  DashboardWidgetKey,
  GradientTheme,
  ThemeColor
} from "@/lib/customization/customization-types";

export const dashboardWidgetKeys: DashboardWidgetKey[] = [
  "lifeScore",
  "dayScore",
  "xp",
  "streak",
  "mission",
  "tasks",
  "habits",
  "goals",
  "analytics",
  "heatmap",
  "lifeAreas",
  "weeklySummary"
];

export const themeColors: ThemeColor[] = [
  "purple",
  "cyan",
  "green",
  "amber",
  "pink",
  "blue",
  "custom"
];

export const gradientThemes: GradientTheme[] = [
  "purple-blue",
  "cyan-green",
  "orange-red",
  "minimal-dark",
  "royal-purple"
];

export const cardStyles: CardStyle[] = ["modern", "glass", "minimal", "hud"];
export const borderRadiusSizes: BorderRadiusSize[] = ["small", "medium", "large"];

export const defaultDashboardCustomization: DashboardCustomization = {
  themeColor: "purple",
  gradientTheme: "purple-blue",
  cardStyle: "glass",
  compactMode: true,
  showAnimations: true,
  borderRadius: "medium",
  widgets: {
    lifeScore: true,
    dayScore: true,
    xp: true,
    streak: true,
    mission: true,
    tasks: true,
    habits: true,
    goals: true,
    analytics: true,
    heatmap: true,
    lifeAreas: true,
    weeklySummary: true
  }
};
