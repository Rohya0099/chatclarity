import { seoPages } from "../seo-content.jsx";
import { buildSeoMetadata, SeoLandingPage } from "../seo-page-template";

const page = seoPages["ghosting-signs"];

export const metadata = buildSeoMetadata(page);

export default function GhostingSignsPage() {
  return <SeoLandingPage page={page} />;
}
