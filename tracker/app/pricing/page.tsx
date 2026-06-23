import Link from "next/link";
import { PublicFooter } from "@/components/public/PublicFooter";

const freeFeatures = [
  "Local dashboard",
  "Tasks, habits, and goals",
  "NEXUS Life Score",
  "Decision engine preview",
  "Limited AI usage"
];

const proFeatures = [
  "Advanced AI coaching",
  "Higher usage limits",
  "Advanced insights",
  "Full future simulator depth",
  "Priority features"
];

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-nexus-bg text-slate-100">
      <section className="px-5 py-10">
        <div className="mx-auto max-w-6xl">
          <header className="flex items-center justify-between border-b border-cyan-300/15 pb-4">
            <Link href="/landing" className="text-sm font-black uppercase tracking-[0.28em] text-nexus-cyan">
              NEXUS
            </Link>
            <Link href="/onboarding-v2" className="hud-button-compact">Start Local Demo</Link>
          </header>

          <div className="py-10">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-nexus-cyan">
              Pricing Preview
            </p>
            <h1 className="mt-3 text-4xl font-black text-white md:text-6xl">
              Plans for the local MVP
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-300">
              Payments are not live yet. This is a local subscription simulation for launch readiness.
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <PricingCard
              name="Free"
              price="₹0"
              description="Start with the full local-first productivity base."
              features={freeFeatures}
              cta="Start Free"
              href="/onboarding-v2"
            />
            <PricingCard
              name="Pro"
              price="₹199/month"
              description="A placeholder paid tier for higher AI and insight limits."
              features={proFeatures}
              cta="Upgrade Demo"
              href="/settings"
              highlighted
            />
          </div>
        </div>
      </section>
      <PublicFooter />
    </main>
  );
}

function PricingCard({
  name,
  price,
  description,
  features,
  cta,
  href,
  highlighted = false
}: {
  name: string;
  price: string;
  description: string;
  features: string[];
  cta: string;
  href: string;
  highlighted?: boolean;
}) {
  return (
    <div className={`rounded-lg border p-5 ${highlighted ? "border-nexus-cyan bg-cyan-300/[0.06]" : "border-cyan-300/15 bg-white/[0.035]"}`}>
      <p className="text-sm font-bold uppercase tracking-[0.16em] text-nexus-cyan">{name}</p>
      <p className="mt-3 text-4xl font-black text-white">{price}</p>
      <p className="mt-3 text-sm leading-6 text-slate-300">{description}</p>
      <div className="mt-4 grid gap-2">
        {features.map((feature) => (
          <p key={feature} className="rounded-md border border-white/10 bg-black/10 px-3 py-2 text-sm text-slate-200">
            {feature}
          </p>
        ))}
      </div>
      <Link href={href} className="hud-button mt-5 inline-flex justify-center px-5">
        {cta}
      </Link>
    </div>
  );
}
