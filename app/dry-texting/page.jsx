import { seoPages } from "../seo-content.jsx";
import { buildSeoMetadata, SeoLandingPage } from "../seo-page-template";

const page = seoPages["dry-texting"];

export const metadata = buildSeoMetadata(page);

export default function DryTextingPage() {
  return <SeoLandingPage page={page} />;
}
