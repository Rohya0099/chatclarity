import Link from "next/link";
import { PublicFooter } from "@/components/public/PublicFooter";

const sections = [
  ["Local storage", "The local-first MVP stores profile, tasks, habits, goals, plans, reviews, AI settings, usage counters, and local insight history in browser localStorage."],
  ["Backups", "Exported backups contain private user data. Treat backup files as sensitive and store them carefully."],
  ["AI consent", "AI provider usage is controlled by explicit consent, context categories, outbound preview, rate limits, and audit logs. Raw localStorage and backups are not sent by the data boundary."],
  ["Cloud sync", "There is no cloud sync, backend database, or user account system in this local MVP."],
  ["Payments", "Payments are not live. Subscription state is simulated locally for product readiness."],
  ["Deleting data", "Use Settings -> Danger Zone to reset today's data, clear history or reviews, or factory reset local NEXUS data."]
];

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-nexus-bg text-slate-100">
      <section className="px-5 py-10">
        <div className="mx-auto max-w-4xl">
          <header className="flex items-center justify-between border-b border-cyan-300/15 pb-4">
            <Link href="/landing" className="text-sm font-black uppercase tracking-[0.28em] text-nexus-cyan">
              NEXUS
            </Link>
            <Link href="/terms" className="text-sm font-semibold text-slate-300 hover:text-nexus-cyan">
              Terms
            </Link>
          </header>
          <div className="py-10">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-nexus-cyan">
              Privacy
            </p>
            <h1 className="mt-3 text-4xl font-black text-white">Privacy in the local-first MVP</h1>
            <p className="mt-4 text-sm leading-6 text-slate-300">
              This page describes the current local demo behavior. It is not a final hosted privacy policy.
            </p>
          </div>
          <div className="grid gap-3">
            {sections.map(([title, body]) => (
              <section key={title} className="rounded-lg border border-cyan-300/15 bg-white/[0.035] p-4">
                <h2 className="font-black text-white">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-300">{body}</p>
              </section>
            ))}
          </div>
        </div>
      </section>
      <PublicFooter />
    </main>
  );
}
