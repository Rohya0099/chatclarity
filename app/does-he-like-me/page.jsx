import { seoPages } from "../seo-content.jsx";
import { buildSeoMetadata, SeoLandingPage } from "../seo-page-template";

const page = seoPages["does-he-like-me"];

export const metadata = buildSeoMetadata(page);

export default function DoesHeLikeMePage() {
  return <SeoLandingPage page={page} />;
}
