import Link from "next/link";

export function PublicFooter() {
  return (
    <footer className="border-t border-cyan-300/15 px-5 py-8 text-sm text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p>NEXUS local-first MVP. Payments and cloud sync are not live.</p>
        <nav className="flex flex-wrap gap-4">
          <Link href="/landing" className="hover:text-nexus-cyan">Landing</Link>
          <Link href="/pricing" className="hover:text-nexus-cyan">Pricing</Link>
          <Link href="/privacy" className="hover:text-nexus-cyan">Privacy</Link>
          <Link href="/terms" className="hover:text-nexus-cyan">Terms</Link>
        </nav>
      </div>
    </footer>
  );
}
