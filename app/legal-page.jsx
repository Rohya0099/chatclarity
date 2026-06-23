import Link from "next/link";

const updatedDate = "June 10, 2026";

export function LegalPage({ eyebrow, title, intro, sections }) {
  return (
    <main className="cinematic-shell min-h-screen px-4 py-6 text-[#2F2A27] sm:px-5 lg:px-6">
      <div className="mx-auto flex w-full max-w-[900px] flex-col gap-4">
        <header className="hero-card relative overflow-hidden rounded-[28px] p-6 sm:p-7">
          <div className="relative">
            <div className="premium-badge mb-4 inline-flex rounded-full px-3 py-1.5 text-[11px] font-black uppercase">
              {eyebrow}
            </div>
            <h1 className="editorial-heading max-w-3xl text-4xl font-black leading-[0.95] sm:text-5xl">
              {title}
            </h1>
            <p className="muted-copy mt-4 max-w-2xl text-base leading-7">{intro}</p>
            <p className="mt-4 text-xs font-bold text-[#6F665F]">Last updated: {updatedDate}</p>
          </div>
        </header>

        <section className="glass-card rounded-[24px] p-5">
          <div className="space-y-5">
            {sections.map((section) => (
              <div key={section.heading}>
                <h2 className="text-lg font-black text-[#2F2A27]">{section.heading}</h2>
                <p className="mt-2 text-sm leading-6 text-[#6F665F]">{section.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-card rounded-[24px] p-5">
          <h2 className="text-lg font-black text-[#2F2A27]">Need help?</h2>
          <p className="mt-2 text-sm leading-6 text-[#6F665F]">
            For privacy, support, or account questions, contact us through the contact page.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/contact" className="soft-button rounded-xl px-4 py-2.5 text-sm font-black">
              Contact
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
