"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { getNexusState } from "@/lib/storage/local-storage";
import type { NexusLocalState } from "@/lib/types/nexus-types";

const WeeklyArchivePanel = dynamic(() =>
  import("@/components/archive/WeeklyArchivePanel").then((mod) => mod.WeeklyArchivePanel)
);

export default function ArchivePage() {
  const router = useRouter();
  const [state, setState] = useState<NexusLocalState | null>(null);

  useEffect(() => {
    const storedState = getNexusState();
    if (!storedState?.profile.onboardingCompleted) {
      router.replace("/onboarding");
      return;
    }
    setState(storedState);
  }, [router]);

  if (!state) {
    return (
      <AppShell compact>
        <PageSkeleton />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <header className="flex flex-col gap-3 border-b border-cyan-300/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-nexus-cyan">
              NEXUS Archive
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white md:text-4xl">
              Weekly Archive
            </h1>
          </div>
          <Link href="/dashboard" className="hud-button inline-flex items-center justify-center px-5">
            Dashboard
          </Link>
        </header>
        <WeeklyArchivePanel state={state} />
      </div>
    </AppShell>
  );
}
