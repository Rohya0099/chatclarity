import Link from "next/link";

type EmptyStateProps = {
  icon?: string;
  title: string;
  message: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
};

export function EmptyState({
  icon = "+",
  title,
  message,
  actionLabel,
  actionHref,
  onAction
}: EmptyStateProps) {
  const actionClass =
    "mt-3 inline-flex min-h-11 items-center justify-center rounded-lg border border-cyan-300/35 bg-cyan-300/10 px-4 text-sm font-bold text-slate-100 transition hover:-translate-y-0.5 hover:border-nexus-cyan hover:bg-cyan-300/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nexus-cyan";

  return (
    <div className="rounded-lg border border-slate-500/15 bg-[#111827]/90 p-5 text-center shadow-[0_16px_34px_rgba(0,0,0,0.24)]">
      <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-300/25 bg-cyan-300/10 text-lg font-bold text-nexus-cyan">
        {icon}
      </div>
      <p className="mt-3 text-base font-bold text-slate-100">{title}</p>
      <p className="mt-1 text-sm text-slate-400">{message}</p>
      {actionLabel && actionHref ? (
        <Link href={actionHref} className={actionClass}>
          {actionLabel}
        </Link>
      ) : null}
      {actionLabel && onAction ? (
        <button type="button" onClick={onAction} className={actionClass}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
