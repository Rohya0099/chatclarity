"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { CommandMenu } from "@/components/command/CommandMenu";
import { MainNav } from "@/components/navigation/MainNav";
import { MobileNav } from "@/components/navigation/MobileNav";
import { FeedbackButton } from "@/components/ui/FeedbackButton";
import { ToastViewport } from "@/components/ui/Toast";
import { getNexusState } from "@/lib/storage/local-storage";
import type { UserMode } from "@/lib/types/nexus-types";

type AppShellProps = {
  children: ReactNode;
  compact?: boolean;
};

export function AppShell({ children, compact = false }: AppShellProps) {
  const [mode, setMode] = useState<UserMode | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const pathname = usePathname();
  const isOnboarding = pathname === "/onboarding" || pathname === "/onboarding-v2";
  const hasNavigation = Boolean(mode) && !isOnboarding;
  const reserveNavigationSpace = hasNavigation;

  useEffect(() => {
    setMode(getNexusState()?.profile.mode ?? null);
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <main className="min-h-screen overflow-x-hidden bg-nexus-bg text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-lg focus:bg-nexus-cyan focus:px-4 focus:py-3 focus:font-bold focus:text-[#071018]"
      >
        Skip to content
      </a>
      <div className="fixed inset-0 pointer-events-none bg-[linear-gradient(rgba(148,163,184,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.035)_1px,transparent_1px)] bg-[size:48px_48px]" />
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.08),transparent_34%)]" />
      <MainNav mode={hasNavigation ? mode : null} onOpenCommand={() => setCommandOpen(true)} />
      <div
        id="main-content"
        className={`relative mx-auto w-full max-w-[96rem] px-3 pb-24 pt-4 transition-opacity duration-200 sm:px-5 md:pb-8 lg:px-5 ${
          reserveNavigationSpace ? "lg:ml-[13rem] lg:max-w-[calc(100vw-13rem)]" : ""
        } ${compact ? "lg:py-5" : "lg:py-6"}`}
      >
        {!isOnboarding ? (
          <div className="mb-4 rounded-lg border border-slate-500/15 bg-[#111827]/80 px-3 py-2 text-center text-xs font-bold text-slate-300 shadow-[0_12px_28px_rgba(0,0,0,0.18)]">
            Preview Version - Features may evolve
          </div>
        ) : null}
        <div className={mode === "simple" ? "text-[1.02rem]" : ""}>{children}</div>
      </div>
      <MobileNav mode={mode} onOpenCommand={() => setCommandOpen(true)} />
      {!isOnboarding ? <FeedbackButton /> : null}
      <CommandMenu
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        mode={mode}
      />
      <ToastViewport />
    </main>
  );
}
