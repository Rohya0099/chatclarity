import "./globals.css";
import Analytics from "./analytics.jsx";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://ai-attraction-analyzer.vercel.app";
const siteName = "AI Attract";
const title = "AI Attract | Relationship Intelligence & Conversation Clarity";
const description = "Free relationship conversation analyzer for mixed signals, ghosting signs, dry texting, reply ideas, and clearer communication. No login or credit card during Early Access.";

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: `%s | ${siteName}`
  },
  description,
  applicationName: siteName,
  category: "relationship intelligence",
  keywords: [
    "relationship intelligence",
    "conversation clarity",
    "does she like me",
    "does he like me",
    "am I being ghosted",
    "what should I reply",
    "why is she dry texting",
    "why is he texting dry",
    "mixed signals meaning",
    "ghosting signs",
    "conversation analyzer",
    "relationship advice AI",
    "chat analyzer for relationships",
    "text message analyzer"
  ],
  authors: [{ name: siteName }],
  creator: siteName,
  publisher: siteName,
  alternates: {
    canonical: "/"
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName,
    title,
    description,
    locale: "en_US",
    images: [
      {
        url: "/og-image.svg",
        width: 1200,
        height: 630,
        alt: `${siteName} preview`
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/twitter-image.svg"]
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1
    }
  }
};

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteName,
    alternateName: "AI Attraction Analyzer",
    url: siteUrl,
    description,
    inLanguage: "en"
  },
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: siteName,
    alternateName: "AI Attraction Analyzer",
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Web",
    browserRequirements: "Requires JavaScript and a modern web browser",
    isAccessibleForFree: true,
    inLanguage: ["en", "hi", "mr", "ta", "te"],
    audience: {
      "@type": "Audience",
      audienceType: "General audience seeking relationship communication clarity"
    },
    featureList: [
      "Mixed signal analysis",
      "Ghosting sign detection",
      "Dry texting interpretation",
      "Conversation clarity summaries",
      "Reply suggestions",
      "Privacy-first screenshot text extraction"
    ],
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      description: "Free during Early Access with no login or credit card required"
    },
    description,
    url: siteUrl
  }
];

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body data-clarity-mask="true">
        {children}
        <Analytics />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
