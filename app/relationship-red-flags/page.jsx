import { seoPages } from "../seo-content.jsx";
import { buildSeoMetadata, SeoLandingPage } from "../seo-page-template";

const page = seoPages["relationship-red-flags"];

export const metadata = buildSeoMetadata(page);

export default function RelationshipRedFlagsPage() {
  return <SeoLandingPage page={page} />;
}
