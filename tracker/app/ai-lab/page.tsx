"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AILabPanel } from "@/components/ai-lab/AILabPanel";
import { AIRequestLogsPanel } from "@/components/ai-lab/AIRequestLogsPanel";
import { AIUsagePanel } from "@/components/ai-lab/AIUsagePanel";
import { AppShell } from "@/components/layout/AppShell";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { getNexusState, saveNexusState } from "@/lib/storage/local-storage";
import type { NexusLocalState } from "@/lib/types/nexus-types";

export default function AILabPage() {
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

  function handleStateChanged(nextState: NexusLocalState) {
    setState(nextState);
    saveNexusState(nextState);
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <header className="flex flex-col gap-3 border-b border-cyan-300/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-nexus-cyan">
              AI Architecture Lab
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white md:text-4xl">
              Consent-First AI Testing
            </h1>
          </div>
          <Link href="/settings" className="hud-button inline-flex items-center justify-center px-5">
            AI Settings
          </Link>
        </header>
        <AILabPanel state={state} onStateChanged={handleStateChanged} />
        <section className="grid gap-3 xl:grid-cols-2">
          <AIUsagePanel state={state} />
          <AIRequestLogsPanel state={state} />
        </section>
      </div>
    </AppShell>
  );
}
