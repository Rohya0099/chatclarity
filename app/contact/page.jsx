import Link from "next/link";

export const metadata = {
  title: "Contact",
  description: "Contact AI Attraction Analyzer for support, privacy, and product questions."
};

export default function ContactPage() {
  return (
    <main className="cinematic-shell min-h-screen px-4 py-6 text-[#2F2A27] sm:px-5 lg:px-6">
      <div className="mx-auto flex w-full max-w-[900px] flex-col gap-4">
        <header className="hero-card relative overflow-hidden rounded-[28px] p-6 sm:p-7">
          <div className="relative">
            <div className="premium-badge mb-4 inline-flex rounded-full px-3 py-1.5 text-[11px] font-black uppercase">
              Contact
            </div>
            <h1 className="editorial-heading max-w-3xl text-4xl font-black leading-[0.95] sm:text-5xl">
              Contact AI Attraction Analyzer
            </h1>
            <p className="muted-copy mt-4 max-w-2xl text-base leading-7">
              For support, privacy requests, or product questions, email the team.
            </p>
          </div>
        </header>

        <section className="glass-card rounded-[24px] p-5">
          <h2 className="text-lg font-black text-[#2F2A27]">Support</h2>
          <p className="mt-2 text-sm leading-6 text-[#6F665F]">
            Email: <a className="font-black text-[#8C554B]" href="mailto:support@ai-attraction-analyzer.com">support@ai-attraction-analyzer.com</a>
          </p>
          <p className="mt-3 text-sm leading-6 text-[#6F665F]">
            Please avoid sending sensitive chat screenshots or private account details in support emails.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/privacy" className="soft-button rounded-xl px-4 py-2.5 text-sm font-black">
              Privacy
            </Link>
            <Link href="/terms" className="soft-button rounded-xl px-4 py-2.5 text-sm font-black">
              Terms
            </Link>
            <Link href="/" className="primary-button rounded-xl px-4 py-2.5 text-sm font-black text-white">
              Back to analyzer
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
