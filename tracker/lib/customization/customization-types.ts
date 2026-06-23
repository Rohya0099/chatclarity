export type ThemeColor = "purple" | "cyan" | "green" | "amber" | "pink" | "blue" | "custom";
export type GradientTheme =
  | "purple-blue"
  | "cyan-green"
  | "orange-red"
  | "minimal-dark"
  | "royal-purple";
export type CardStyle = "modern" | "glass" | "minimal" | "hud";
export type BorderRadiusSize = "small" | "medium" | "large";

export type DashboardWidgetKey =
  | "lifeScore"
  | "dayScore"
  | "xp"
  | "streak"
  | "mission"
  | "tasks"
  | "habits"
  | "goals"
  | "analytics"
  | "heatmap"
  | "lifeAreas"
  | "weeklySummary";

export type DashboardCustomization = {
  themeColor: ThemeColor;
  gradientTheme: GradientTheme;
  cardStyle: CardStyle;
  compactMode: boolean;
  showAnimations: boolean;
  borderRadius: BorderRadiusSize;
  widgets: Record<DashboardWidgetKey, boolean>;
};
