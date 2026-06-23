type CustomizationTriggerProps = {
  onClick: () => void;
};

export function CustomizationTrigger({ onClick }: CustomizationTriggerProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-sm font-bold text-white transition hover:border-[color:var(--nexus-accent)] hover:bg-white/[0.08]"
    >
      Customize Dashboard
    </button>
  );
}
