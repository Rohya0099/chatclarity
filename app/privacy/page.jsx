import { LegalPage } from "../legal-page.jsx";

export const metadata = {
  title: "Privacy Policy",
  description: "Privacy policy for AI Attraction Analyzer."
};

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Privacy Policy"
      intro="AI Attraction Analyzer is designed to analyze conversations with minimal data retention and clear user control."
      sections={[
        {
          heading: "Information you provide",
          body: "When you paste or upload a chat, the confirmed conversation text may be sent to our analysis API to generate your result. Screenshots are processed locally in the browser for OCR and are not intentionally stored by the app."
        },
        {
          heading: "Local storage",
          body: "The app may keep limited usage counts, temporary review state, and recent score summaries on your device. Full chat history is not saved as a permanent history feature."
        },
        {
          heading: "Service providers",
          body: "We may use infrastructure and AI service providers to operate analysis, security, logging, and reliability systems. Providers are used only as needed to run the service."
        },
        {
          heading: "Your choices",
          body: "You can clear local data from the app, avoid uploading screenshots, or paste only the parts of a conversation you want analyzed. Do not submit sensitive personal, financial, medical, or legal information."
        }
      ]}
    />
  );
}
