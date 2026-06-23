import {
  borderRadiusSizes,
  cardStyles,
  dashboardWidgetKeys,
  defaultDashboardCustomization,
  gradientThemes,
  themeColors
} from "@/lib/customization/default-customization";
import type {
  DashboardCustomization,
  DashboardWidgetKey
} from "@/lib/customization/customization-types";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export function normalizeDashboardCustomization(
  customization: Partial<DashboardCustomization> | undefined
): DashboardCustomization {
  const defaultWidgets = defaultDashboardCustomization.widgets;
  const incomingWidgets =
    customization?.widgets && typeof customization.widgets === "object"
      ? (customization.widgets as Partial<Record<DashboardWidgetKey, boolean>>)
      : ({} as Partial<Record<DashboardWidgetKey, boolean>>);
  const widgets = dashboardWidgetKeys.reduce(
    (nextWidgets, key) => ({
      ...nextWidgets,
      [key]:
        typeof incomingWidgets[key] === "boolean"
          ? incomingWidgets[key]
          : defaultWidgets[key]
    }),
    {} as Record<DashboardWidgetKey, boolean>
  );

  return {
    themeColor:
      customization?.themeColor && themeColors.includes(customization.themeColor)
        ? customization.themeColor
        : defaultDashboardCustomization.themeColor,
    gradientTheme:
      customization?.gradientTheme && gradientThemes.includes(customization.gradientTheme)
        ? customization.gradientTheme
        : defaultDashboardCustomization.gradientTheme,
    cardStyle:
      customization?.cardStyle && cardStyles.includes(customization.cardStyle)
        ? customization.cardStyle
        : defaultDashboardCustomization.cardStyle,
    compactMode:
      typeof customization?.compactMode === "boolean"
        ? customization.compactMode
        : defaultDashboardCustomization.compactMode,
    showAnimations:
      typeof customization?.showAnimations === "boolean"
        ? customization.showAnimations
        : defaultDashboardCustomization.showAnimations,
    borderRadius:
      customization?.borderRadius && borderRadiusSizes.includes(customization.borderRadius)
        ? customization.borderRadius
        : defaultDashboardCustomization.borderRadius,
    widgets
  };
}

export function withDashboardCustomization(
  state: NexusLocalState,
  customization: DashboardCustomization
): NexusLocalState {
  return {
    ...state,
    customization: normalizeDashboardCustomization(customization),
    updatedAt: new Date().toISOString()
  };
}

export function getThemeClasses(customization: DashboardCustomization): string {
  return [
    `theme-${customization.themeColor}`,
    `gradient-${customization.gradientTheme}`,
    `cards-${customization.cardStyle}`,
    `radius-${customization.borderRadius}`,
    customization.compactMode ? "dashboard-compact" : "dashboard-comfortable",
    customization.showAnimations ? "dashboard-animated" : "dashboard-static"
  ].join(" ");
}

export function visibleWidgetCount(customization: DashboardCustomization): number {
  return dashboardWidgetKeys.filter((key) => customization.widgets[key]).length;
}
