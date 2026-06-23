import { seoPages } from "../seo-content.jsx";
import { buildSeoMetadata, SeoLandingPage } from "../seo-page-template";

const page = seoPages["conversation-analyzer"];

export const metadata = buildSeoMetadata(page);

export default function ConversationAnalyzerPage() {
  return <SeoLandingPage page={page} />;
}
