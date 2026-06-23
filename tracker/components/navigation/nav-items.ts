import type { UserMode } from "@/lib/types/nexus-types";

export type NavItem = {
  href: string;
  label: string;
  advancedLabel: string;
  icon: string;
  essential?: boolean;
  group: "Core" | "Growth" | "System";
};

export const navItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", advancedLabel: "Command", icon: "D", essential: true, group: "Core" },
  { href: "/ai-chat", label: "AI Chat", advancedLabel: "AI Chat", icon: "N", essential: true, group: "Core" },
  { href: "/decision", label: "Decision", advancedLabel: "Decision", icon: "?", essential: true, group: "Core" },
  { href: "/life-score", label: "Life Score", advancedLabel: "Life Score", icon: "L", group: "Growth" },
  { href: "/future", label: "Future", advancedLabel: "Future", icon: "F", group: "Growth" },
  { href: "/planning", label: "Planning", advancedLabel: "Strategy", icon: "P", group: "Growth" },
  { href: "/plan-review", label: "Plans", advancedLabel: "Feedback", icon: "V", group: "Growth" },
  { href: "/analytics", label: "Progress", advancedLabel: "Analytics", icon: "A", group: "Growth" },
  { href: "/day-start", label: "Start", advancedLabel: "Morning", icon: "S", group: "Growth" },
  { href: "/day-end", label: "End", advancedLabel: "Shutdown", icon: "E", group: "Growth" },
  { href: "/review", label: "Review", advancedLabel: "Review", icon: "R", group: "Growth" },
  { href: "/archive", label: "Archive", advancedLabel: "Archive", icon: "H", group: "System" },
  { href: "/settings", label: "Settings", advancedLabel: "Config", icon: "C", essential: true, group: "System" },
  { href: "/ai-lab", label: "AI Lab", advancedLabel: "AI Lab", icon: "I", group: "System" }
];

export function getVisibleNavItems(mode: UserMode | null): NavItem[] {
  if (mode === "advanced") {
    return navItems;
  }

  return navItems.filter((item) => item.essential);
}
