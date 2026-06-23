import { seoPages } from "../seo-content.jsx";
import { buildSeoMetadata, SeoLandingPage } from "../seo-page-template";

const page = seoPages["does-she-like-me"];

export const metadata = buildSeoMetadata(page);

export default function DoesSheLikeMePage() {
  return <SeoLandingPage page={page} />;
}
