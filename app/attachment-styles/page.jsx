import { seoPages } from "../seo-content.jsx";
import { buildSeoMetadata, SeoLandingPage } from "../seo-page-template";

const page = seoPages["attachment-styles"];

export const metadata = buildSeoMetadata(page);

export default function AttachmentStylesPage() {
  return <SeoLandingPage page={page} />;
}
