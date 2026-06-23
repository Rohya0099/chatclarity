"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getVisibleNavItems } from "@/components/navigation/nav-items";
import type { UserMode } from "@/lib/types/nexus-types";

type MobileNavProps = {
  mode: UserMode | null;
  onOpenCommand: () => void;
};

export function MobileNav({ mode, onOpenCommand }: MobileNavProps) {
  const pathname = usePathname();
  const items = getVisibleNavItems(mode).filter((item) => item.group === "Core").slice(0, 3);

  if (!mode) {
    return null;
  }

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-500/15 bg-[#0B0F14]/95 px-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl lg:hidden"
    >
      <div className="grid grid-cols-4 gap-1">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`min-h-12 rounded-lg px-1.5 py-1.5 text-center text-[0.68rem] font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-nexus-cyan ${
                active
                  ? "border border-cyan-300/25 bg-cyan-300/10 text-slate-100"
                  : "text-slate-300 hover:bg-[#111827]"
              }`}
            >
              <span className="block text-base text-cyan-100/80">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onOpenCommand}
          className="min-h-12 rounded-lg border border-slate-500/15 px-1.5 py-1.5 text-center text-[0.68rem] font-bold text-slate-200 transition hover:border-cyan-300/35 hover:bg-[#111827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-nexus-cyan"
          aria-label="Open command menu"
        >
          <span className="block text-base text-nexus-cyan">K</span>
          Menu
        </button>
      </div>
    </nav>
  );
}
