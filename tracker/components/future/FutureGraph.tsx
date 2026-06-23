import type { FutureProjectionPoint } from "@/lib/future/future-simulator";

function pointsToPath(points: FutureProjectionPoint[], width: number, height: number): string {
  if (!points.length) return "";
  const maxDay = Math.max(...points.map((point) => point.day), 1);
  return points
    .map((point, index) => {
      const x = (point.day / maxDay) * width;
      const y = height - (point.score / 1000) * height;
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

export function FutureGraph({
  currentPath,
  optimizedPath
}: {
  currentPath: FutureProjectionPoint[];
  optimizedPath: FutureProjectionPoint[];
}) {
  const width = 640;
  const height = 260;

  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.03] p-3">
      <div className="mb-3 flex flex-wrap gap-3 text-xs font-bold uppercase tracking-[0.12em]">
        <span className="text-slate-400">Current Rhythm</span>
        <span className="text-cyan-200">Steady Rhythm</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Future score projection" className="h-72 w-full overflow-visible">
        {[250, 500, 750].map((score) => {
          const y = height - (score / 1000) * height;
          return (
            <g key={score}>
              <line x1={0} x2={width} y1={y} y2={y} stroke="rgba(255,255,255,0.08)" />
              <text x={4} y={y - 4} fill="rgba(226,232,240,0.55)" fontSize="11">{score}</text>
            </g>
          );
        })}
        <path d={pointsToPath(currentPath, width, height)} fill="none" stroke="rgb(148,163,184)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity="0.58">
          <title>Current rhythm projection</title>
        </path>
        <path d={pointsToPath(optimizedPath, width, height)} fill="none" stroke="rgb(34,211,238)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <title>Steady rhythm projection</title>
        </path>
        {optimizedPath.filter((_, index) => index % Math.max(1, Math.floor(optimizedPath.length / 6)) === 0).map((point) => {
          const x = (point.day / Math.max(optimizedPath.at(-1)?.day ?? 1, 1)) * width;
          const y = height - (point.score / 1000) * height;
          return (
            <circle key={point.day} cx={x} cy={y} r="4" fill="rgb(34,211,238)">
              <title>{`Day ${point.day}: ${point.score}`}</title>
            </circle>
          );
        })}
      </svg>
    </div>
  );
}
