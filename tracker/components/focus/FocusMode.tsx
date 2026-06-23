"use client";

export function FocusMode({
  enabled,
  onToggle
}: {
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={enabled}
      className={`inline-flex min-h-9 items-center gap-2 rounded-lg border px-3 text-sm font-black transition ${
        enabled
          ? "border-emerald-300/40 bg-emerald-300/15 text-emerald-100"
          : "border-white/10 bg-white/[0.04] text-slate-200 hover:border-cyan-300/35"
      }`}
    >
      <span className="grid h-5 w-5 place-items-center rounded-md border border-white/10 text-xs">
        F
      </span>
      Focus Mode
    </button>
  );
}
