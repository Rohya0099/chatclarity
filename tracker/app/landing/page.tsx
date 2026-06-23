import Link from "next/link";
import { PublicFooter } from "@/components/public/PublicFooter";

const features = [
  ["Life Score", "A local 0-1000 score that reflects execution, habits, goals, planning, and review consistency."],
  ["AI Coach", "AI-ready coaching that shows what AI will use and keeps your data private."],
  ["Future Self Simulator", "Deterministic current-path and optimized-path projections from your local Life Score signals."],
  ["Decision Engine", "Structured pros, cons, risks, recommendations, and next steps from approved local context."],
  ["Action Plan Generator", "Turn decisions into task, habit, and weekly plan previews only after explicit approval."],
  ["Focus Mode", "A calmer dashboard view for Life Score, mission, top tasks, and daily guidance."]
];

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-nexus-bg text-slate-100">
      <section className="relative px-5 py-5">
        <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(0,212,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.04)_1px,transparent_1px)] bg-[size:42px_42px]" />
        <div className="relative mx-auto max-w-6xl">
          <header className="flex items-center justify-between border-b border-cyan-300/15 pb-4">
            <Link href="/landing" className="text-sm font-black uppercase tracking-[0.28em] text-nexus-cyan">
              NEXUS
            </Link>
            <nav className="flex items-center gap-3 text-sm font-semibold text-slate-300">
              <Link href="/pricing" className="hover:text-nexus-cyan">Pricing</Link>
              <Link href="/privacy" className="hover:text-nexus-cyan">Privacy</Link>
              <Link href="/onboarding-v2" className="hud-button-compact">Start Local Demo</Link>
            </nav>
          </header>

          <div className="grid min-h-[78vh] content-center gap-8 py-12">
            <div className="max-w-4xl">
              <p className="text-sm font-bold uppercase tracking-[0.22em] text-nexus-cyan">
                Local-first life operating system
              </p>
              <h1 className="mt-4 text-5xl font-black leading-tight text-white md:text-7xl">
                Your Life. Scored. Guided. Improved.
              </h1>
              <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-300">
                NEXUS is a personal life operating system that helps you track goals,
                build habits, make decisions, and improve daily.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link href="/onboarding-v2" className="hud-button inline-flex justify-center px-6 py-3">
                  Start Local Demo
                </Link>
                <Link href="/pricing" className="hud-button-compact inline-flex justify-center py-3">
                  View Pricing Preview
                </Link>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Metric label="Data model" value="Local-first" />
              <Metric label="AI status" value="Consent-gated" />
              <Metric label="Payments" value="Demo only" />
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 py-10">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-black text-white">Built For Daily Self-Command</h2>
          <div className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {features.map(([title, body]) => (
              <div key={title} className="rounded-lg border border-cyan-300/15 bg-white/[0.035] p-4">
                <h3 className="font-black text-white">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-10">
        <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-lg border border-emerald-300/20 bg-emerald-300/[0.04] p-5">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-200">
              Privacy-first local demo
            </p>
            <h2 className="mt-3 text-3xl font-black text-white">
              Your data stays in your browser in the local-first version.
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Backups and exports are user-controlled. Real provider usage requires explicit consent
              and outbound preview approval before summarized context can be sent.
            </p>
          </div>
          <div className="rounded-lg border border-cyan-300/15 bg-white/[0.035] p-5">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-nexus-cyan">
              Pricing preview
            </p>
            <div className="mt-4 grid gap-3">
              <Plan name="Free" detail="Local dashboard, Life Score, tasks, habits, goals, and limited AI usage." />
              <Plan name="Pro ₹199/month" detail="Higher usage limits, advanced insights, and full future simulator depth. Payments are not live yet." />
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 py-12 text-center">
        <h2 className="text-3xl font-black text-white">Try NEXUS</h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-300">
          Start with the local demo. No account, backend database, or payment gateway is required.
        </p>
        <Link href="/onboarding-v2" className="hud-button mt-5 inline-flex px-6 py-3">
          Try NEXUS
        </Link>
      </section>

      <PublicFooter />
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-cyan-300/15 bg-white/[0.035] p-4">
      <p className="text-xs uppercase tracking-[0.14em] text-slate-400">{label}</p>
      <p className="mt-1 text-lg font-black text-white">{value}</p>
    </div>
  );
}

function Plan({ name, detail }: { name: string; detail: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/10 p-3">
      <p className="font-black text-white">{name}</p>
      <p className="mt-1 text-sm leading-6 text-slate-300">{detail}</p>
    </div>
  );
}
