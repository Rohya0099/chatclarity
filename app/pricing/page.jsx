import Link from "next/link";

export const metadata = {
  title: "Future Plans | AI Attract Early Access",
  description: "AI Attract is completely free during Early Access. See what is available now and which relationship intelligence improvements are being explored."
};

export default function PricingPage() {
  return (
    <main className="cinematic-shell min-h-screen overflow-x-hidden px-3 py-3 text-[#2F2A27] sm:px-5 sm:py-6 lg:px-6">
      <div className="mx-auto flex min-w-0 w-full max-w-[900px] flex-col gap-3 sm:gap-4">
        <header className="hero-card relative overflow-hidden rounded-[22px] p-4 sm:rounded-[28px] sm:p-7">
          <div className="relative">
            <div className="premium-badge mb-3 inline-flex rounded-full px-2.5 py-1 text-[10px] font-black uppercase sm:mb-4 sm:px-3 sm:py-1.5 sm:text-[11px]">
              Future Plans
            </div>
            <h1 className="editorial-heading max-w-3xl text-[34px] font-black leading-[0.98] sm:text-5xl sm:leading-[0.95]">
              AI Attract is completely free during Early Access.
            </h1>
            <p className="muted-copy mt-3 max-w-2xl text-sm leading-6 sm:mt-4 sm:text-base sm:leading-7">
              No login, subscription, payment, or credit card is required. This page shares what is available now and the relationship intelligence improvements we may explore later.
            </p>
          </div>
        </header>

        <section className="responsive-two-card-grid grid gap-4">
          <article className="responsive-card glass-card rounded-[22px] p-4 sm:min-h-[430px] sm:rounded-[24px] sm:p-5">
            <p className="text-xs font-black uppercase tracking-[0.14em] text-[#5D796F]">Available now</p>
            <h2 className="mt-3 text-3xl font-black text-[#2F2A27]">Free Early Access</h2>
            <p className="mt-2 text-sm leading-6 text-[#6F665F]">Use the complete current experience and help improve it with honest feedback.</p>
            <ul className="mt-5 space-y-3 text-sm leading-6 text-[#2F2A27]">
              <li>Conversation clarity</li>
              <li>Mixed signal and ghosting insights</li>
              <li>Dry texting and communication patterns</li>
              <li>Recommended actions and reply suggestions</li>
              <li>No login and no credit card</li>
            </ul>
            <Link
              href="/#analyzer"
              className="action-button mt-5 flex min-h-12 w-full items-center justify-center rounded-xl px-4 py-2.5 text-center text-sm font-black text-white sm:mt-6"
            >
              Analyze a conversation free
            </Link>
          </article>

          <article className="responsive-card glass-card rounded-[22px] p-4 sm:min-h-[430px] sm:rounded-[24px] sm:p-5">
            <p className="premium-badge inline-flex rounded-full px-3 py-1 text-xs font-black uppercase tracking-[0.14em]">
              Exploring next
            </p>
            <h2 className="mt-3 text-3xl font-black text-[#2F2A27]">Feedback-led improvements</h2>
            <p className="mt-2 text-sm leading-6 text-[#6F665F]">Nothing here is a paid promise. Priorities will be shaped by usefulness, safety, privacy, and Early Access feedback.</p>
            <ul className="mt-4 grid gap-x-3 gap-y-2 text-sm leading-5 text-[#2F2A27] min-[380px]:grid-cols-2 sm:mt-5 sm:block sm:space-y-3 sm:leading-6">
              <li>Clearer mixed-signal explanations</li>
              <li>Stronger conversation wellbeing guidance</li>
              <li>More multilingual clarity</li>
              <li>Better reply context and tone controls</li>
              <li>More transparent confidence explanations</li>
              <li>Safer sharing and privacy controls</li>
            </ul>
            <p className="mt-6 rounded-xl border border-[#CAEECF] bg-[#F4FBF5] px-4 py-3 text-sm font-black text-[#5D796F]">
              No payment features are active
            </p>
          </article>
        </section>

        <section className="glass-card rounded-[22px] p-4 sm:rounded-[24px] sm:p-5">
          <h2 className="text-lg font-black text-[#2F2A27]">Why this page stays visible</h2>
          <p className="mt-3 text-sm leading-6 text-[#6F665F]">
            Transparency matters. If access or plans ever change in the future, they should be explained clearly. For now, the priority is trust, useful relationship clarity, and learning from real conversations.
          </p>
          <div className="mt-5 grid gap-3 sm:flex sm:flex-wrap">
            <Link
              href="/#analyzer"
              className="soft-button flex min-h-12 items-center justify-center rounded-xl px-4 py-2.5 text-sm font-black"
            >
              Go to the free analyzer
            </Link>
            <span className="trust-pill flex min-h-12 items-center justify-center rounded-xl px-4 py-2.5 text-center text-sm font-black">
              Your feedback helps shape what comes next
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}
