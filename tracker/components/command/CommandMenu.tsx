"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { UserMode } from "@/lib/types/nexus-types";
import { toast } from "@/lib/ui/toast";

type CommandMenuProps = {
  open: boolean;
  onClose: () => void;
  mode: UserMode | null;
};

type Command = {
  id: string;
  label: string;
  advancedLabel: string;
  keywords: string;
  run: () => void;
  simple?: boolean;
};

export function CommandMenu({ open, onClose, mode }: CommandMenuProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const commands = useMemo<Command[]>(() => {
    const go = (href: string) => {
      router.push(href);
      onClose();
    };
    return [
      { id: "dashboard", label: "Go to Dashboard", advancedLabel: "Open Command Dashboard", keywords: "home dashboard", run: () => go("/dashboard"), simple: true },
      { id: "planning", label: "Go to Planning", advancedLabel: "Open Weekly Strategy", keywords: "planning week strategy", run: () => go("/planning"), simple: true },
      { id: "review", label: "Go to Review", advancedLabel: "Open Reflection Console", keywords: "review reflection", run: () => go("/review"), simple: true },
      { id: "settings", label: "Open Settings", advancedLabel: "Open System Configuration", keywords: "settings config", run: () => go("/settings"), simple: true },
      { id: "analytics", label: "Go to Analytics", advancedLabel: "Open Analytics Matrix", keywords: "analytics progress", run: () => go("/analytics") },
      { id: "archive", label: "Open Archive", advancedLabel: "Open Weekly Archive", keywords: "archive history", run: () => go("/archive") },
      { id: "add-task", label: "Add Task", advancedLabel: "Execute Task Creation", keywords: "task add create", run: () => { go("/dashboard#tasks"); toast("Open the task form", "info"); }, simple: true },
      { id: "add-habit", label: "Add Habit", advancedLabel: "Execute Habit Creation", keywords: "habit add create", run: () => { go("/dashboard#habits"); toast("Open the habit form", "info"); }, simple: true },
      { id: "create-goal", label: "Create Goal", advancedLabel: "Initialize Goal Node", keywords: "goal create add", run: () => { go("/dashboard#goals"); toast("Open the goal panel", "info"); } },
      { id: "start-day", label: "Start Day", advancedLabel: "Run Morning Activation Protocol", keywords: "start day morning", run: () => go("/day-start") },
      { id: "end-day", label: "End Day", advancedLabel: "Run Evening Shutdown Protocol", keywords: "end day evening shutdown", run: () => go("/day-end") }
    ];
  }, [onClose, router]);

  const visibleCommands = commands.filter((command) => mode === "advanced" || command.simple);
  const filtered = visibleCommands.filter((command) => {
    const text = `${command.label} ${command.advancedLabel} ${command.keywords}`.toLowerCase();
    return query
      .toLowerCase()
      .split("")
      .every((character) => text.includes(character));
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    setQuery("");
    setActiveIndex(0);
  }, [open]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!open) {
        return;
      }

      if (event.key === "Escape") {
        onClose();
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((index) => Math.min(index + 1, filtered.length - 1));
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((index) => Math.max(index - 1, 0));
      }
      if (event.key === "Enter" && filtered[activeIndex]) {
        event.preventDefault();
        filtered[activeIndex].run();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, filtered, onClose, open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Command menu"
      onMouseDown={onClose}
    >
      <div
        className="mx-auto mt-20 max-w-2xl rounded-lg border border-cyan-300/30 bg-nexus-bg p-4 shadow-hud-strong"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <input
          autoFocus
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          placeholder="Search commands..."
          className="h-14 w-full rounded-lg border border-cyan-300/25 bg-white/[0.04] px-4 text-lg text-white outline-none focus:border-nexus-cyan"
        />
        <div className="mt-3 max-h-[50vh] overflow-y-auto">
          {filtered.length > 0 ? (
            filtered.map((command, index) => (
              <button
                key={command.id}
                type="button"
                onClick={command.run}
                className={`flex w-full items-center justify-between rounded-lg px-4 py-3 text-left font-bold transition ${
                  activeIndex === index
                    ? "bg-cyan-300/12 text-white"
                    : "text-slate-300 hover:bg-cyan-300/8"
                }`}
              >
                <span>{mode === "advanced" ? command.advancedLabel : command.label}</span>
                <span className="text-xs text-slate-500">Enter</span>
              </button>
            ))
          ) : (
            <p className="p-4 text-slate-400">No command found.</p>
          )}
        </div>
      </div>
    </div>
  );
}
