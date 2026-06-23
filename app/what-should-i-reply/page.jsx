import { seoPages } from "../seo-content.jsx";
import { buildSeoMetadata, SeoLandingPage } from "../seo-page-template";

const page = seoPages["what-should-i-reply"];

export const metadata = buildSeoMetadata(page);

export default function WhatShouldIReplyPage() {
  return <SeoLandingPage page={page} />;
}
