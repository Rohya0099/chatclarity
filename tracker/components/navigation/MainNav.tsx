"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getVisibleNavItems } from "@/components/navigation/nav-items";
import type { UserMode } from "@/lib/types/nexus-types";

type MainNavProps = {
  mode: UserMode | null;
  onOpenCommand: () => void;
};

export function MainNav({ mode, onOpenCommand }: MainNavProps) {
  const pathname = usePathname();
  const items = getVisibleNavItems(mode);
  const groups = ["Core", "Growth", "System"] as const;

  if (!mode) {
    return null;
  }

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-y-0 left-0 z-40 hidden w-[13rem] border-r border-slate-500/15 bg-[#0B0F14]/95 p-3 backdrop-blur-xl lg:block"
    >
      <div className="flex h-full flex-col gap-3">
        <Link
          href="/dashboard"
          className="rounded-lg border border-slate-500/15 bg-[#111827] px-3 py-3 text-sm font-black tracking-[0.18em] text-[color:var(--nexus-accent)] transition hover:border-cyan-300/35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nexus-cyan"
        >
          NEXUS
        </Link>
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto pr-1">
          {groups.map((group) => {
            const groupItems = items.filter((item) => item.group === group);
            if (!groupItems.length) return null;
            return (
              <div key={group}>
                <p className="px-2 pb-1 text-[0.62rem] font-black uppercase tracking-[0.16em] text-slate-500">
                  {group}
                </p>
                <div className="grid gap-1">
                  {groupItems.map((item) => {
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`rounded-lg px-3 py-2 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nexus-cyan ${
                          active
                            ? "border border-cyan-300/25 bg-cyan-300/10 text-slate-100 shadow-[0_12px_26px_rgba(0,0,0,0.24)]"
                            : "text-slate-300 hover:bg-[#111827] hover:text-slate-100"
                        }`}
                      >
                        <span className="mr-2 text-cyan-100/80">{item.icon}</span>
                        {mode === "advanced" ? item.advancedLabel : item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onOpenCommand}
          className="rounded-lg border border-slate-500/15 bg-[#111827] px-3 py-2 text-xs font-bold text-slate-200 transition hover:border-cyan-300/35 hover:bg-[#0F172A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nexus-cyan"
          aria-label="Open command menu"
        >
          Ctrl K
        </button>
        <div className="rounded-lg border border-slate-500/15 bg-[#111827] p-3">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-slate-500">
            Focus Timer
          </p>
          <p className="mt-1 text-lg font-black text-slate-100">25:00</p>
          <p className="text-xs text-slate-400">placeholder</p>
        </div>
      </div>
    </nav>
  );
}
