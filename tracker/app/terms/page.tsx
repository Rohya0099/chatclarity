import Link from "next/link";
import { PublicFooter } from "@/components/public/PublicFooter";

const terms = [
  "NEXUS is self-improvement and productivity software.",
  "NEXUS is not medical, legal, financial, or crisis support.",
  "You are responsible for decisions and actions you take from app guidance.",
  "AI outputs are guidance, not guarantees.",
  "The local-first MVP stores data locally in your browser unless you export it or explicitly approve provider use.",
  "Payments are not live yet. Pro subscription behavior is a local simulation.",
  "Do not use NEXUS for emergencies or urgent safety needs."
];

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-nexus-bg text-slate-100">
      <section className="px-5 py-10">
        <div className="mx-auto max-w-4xl">
          <header className="flex items-center justify-between border-b border-cyan-300/15 pb-4">
            <Link href="/landing" className="text-sm font-black uppercase tracking-[0.28em] text-nexus-cyan">
              NEXUS
            </Link>
            <Link href="/privacy" className="text-sm font-semibold text-slate-300 hover:text-nexus-cyan">
              Privacy
            </Link>
          </header>
          <div className="py-10">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-nexus-cyan">
              Terms
            </p>
            <h1 className="mt-3 text-4xl font-black text-white">Simple local MVP terms</h1>
            <p className="mt-4 text-sm leading-6 text-slate-300">
              These are placeholder terms for launch readiness. They should be reviewed before public commercial release.
            </p>
          </div>
          <div className="grid gap-3">
            {terms.map((term) => (
              <p key={term} className="rounded-lg border border-cyan-300/15 bg-white/[0.035] p-4 text-sm leading-6 text-slate-300">
                {term}
              </p>
            ))}
          </div>
        </div>
      </section>
      <PublicFooter />
    </main>
  );
}
