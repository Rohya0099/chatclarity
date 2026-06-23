import { seoPages } from "../seo-content.jsx";
import { buildSeoMetadata, SeoLandingPage } from "../seo-page-template";

const page = seoPages["mixed-signals"];

export const metadata = buildSeoMetadata(page);

export default function MixedSignalsPage() {
  return <SeoLandingPage page={page} />;
}
