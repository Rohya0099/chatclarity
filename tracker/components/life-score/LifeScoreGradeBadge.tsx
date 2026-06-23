export function LifeScoreGradeBadge({ grade }: { grade: string }) {
  const tone =
    grade === "Legendary" || grade === "Elite"
      ? "border-emerald-300/40 bg-emerald-300/10 text-emerald-100"
      : grade === "Strong" || grade === "Building"
        ? "border-cyan-300/40 bg-cyan-300/10 text-cyan-100"
        : "border-amber-300/40 bg-amber-300/10 text-amber-100";

  return (
    <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-black uppercase tracking-[0.14em] ${tone}`}>
      Stage: {grade}
    </span>
  );
}
