import Link from "next/link";
import { seoPages, siteUrl } from "./seo-content.jsx";

export function buildSeoMetadata(page) {
  return {
    title: page.title,
    description: page.description,
    keywords: page.keywordFocus,
    alternates: {
      canonical: `/${page.slug}`
    },
    openGraph: {
      title: page.title,
      description: page.description,
      url: `${siteUrl}/${page.slug}`,
      type: "article",
      images: [
        {
          url: "/og-image.svg",
          width: 1200,
          height: 630,
          alt: page.title
        }
      ]
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description: page.description,
      images: ["/twitter-image.svg"]
    }
  };
}

function pageSchema(page) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: page.title,
      description: page.description,
      mainEntityOfPage: `${siteUrl}/${page.slug}`,
      about: page.keywordFocus,
      author: {
        "@type": "Organization",
        name: "AI Attract"
      },
      publisher: {
        "@type": "Organization",
        name: "AI Attract"
      },
      inLanguage: "en"
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: page.faqs.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer
        }
      }))
    }
  ];
}

export function SeoLandingPage({ page }) {
  return (
    <main className="cinematic-shell min-h-screen px-4 py-6 text-slate-100 sm:px-5 lg:px-6">
      <div className="mx-auto flex w-full max-w-[900px] flex-col gap-4">
        <header className="hero-card relative overflow-hidden rounded-[28px] p-6 sm:p-7">
          <div className="relative">
            <div className="mb-4 inline-flex rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1.5 text-[11px] font-black uppercase text-violet-100">
              Relationship Intelligence · Free Early Access
            </div>
            <h1 className="max-w-3xl text-4xl font-black leading-[0.95] text-white sm:text-5xl">
              {page.title}
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-slate-300">
              {page.intro}
            </p>
          </div>
        </header>

        <section className="glass-card rounded-[24px] border border-[#CAEECF] bg-[#F4FBF5] p-5">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-[#5D796F]">Quick answer</p>
          <p className="mt-2 text-base font-bold leading-7 text-[#2F2A27]">{page.description}</p>
          <p className="mt-2 text-sm leading-6 text-[#6F665F]">
            Read the pattern, consider alternative explanations, and use repeated behavior—not one isolated message—to decide what to do next.
          </p>
        </section>

        <section className="glass-card rounded-[24px] p-5">
          <div className="space-y-5">
            {page.sections.map((section) => (
              <div key={section.heading}>
                <h2 className="text-lg font-black text-white">{section.heading}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-300">{section.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-card rounded-[24px] p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.14em] text-violet-200">FAQ</p>
              <h2 className="mt-2 text-2xl font-black text-white">Common questions</h2>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            {page.faqs.map((item) => (
              <details key={item.question} className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                <summary className="cursor-pointer list-none text-sm font-black text-white">
                  {item.question}
                </summary>
                <p className="mt-3 text-sm leading-6 text-slate-300">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="glass-card rounded-[24px] p-5">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-slate-400">Related reads</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {page.related.map((slug) => {
              const relatedPage = seoPages[slug];
              return (
                <Link
                  key={slug}
                  href={`/${slug}`}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-2.5 text-sm font-black text-slate-200 transition hover:border-violet-300/35 hover:bg-white/[0.06]"
                >
                  {relatedPage.title}
                </Link>
              );
            })}
          </div>
        </section>

        <section className="glass-card rounded-[24px] border border-violet-300/20 bg-violet-300/10 p-5">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-violet-100">Still unsure?</p>
          <h2 className="mt-2 text-2xl font-black text-white">Get relationship clarity from the full conversation</h2>
          <p className="mt-3 text-sm leading-6 text-violet-100">
            Use AI Attract free during Early Access. No login or credit card is needed. Review your chat first, then get a situation summary and practical next action.
          </p>
          <Link
            href="/#analyzer"
            className="mt-5 inline-flex min-h-12 items-center rounded-xl border border-white/[0.08] bg-white/[0.08] px-4 py-2.5 text-sm font-black text-white transition hover:bg-white/[0.12]"
          >
            Analyze a conversation free
          </Link>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema(page)) }}
      />
    </main>
  );
}
