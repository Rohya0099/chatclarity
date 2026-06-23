import { LegalPage } from "../legal-page.jsx";

export const metadata = {
  title: "Terms of Use",
  description: "Terms of use for AI Attraction Analyzer."
};

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms"
      title="Terms of Use"
      intro="These terms describe the basic rules for using AI Attraction Analyzer."
      sections={[
        {
          heading: "Use of the service",
          body: "AI Attraction Analyzer provides informational relationship and communication insights. It is not professional counseling, legal advice, medical advice, or a guarantee of another person's intent."
        },
        {
          heading: "User responsibility",
          body: "Only submit conversations you have the right to use. You are responsible for reviewing extracted text and speaker labels before analysis and for how you use any suggested replies."
        },
        {
          heading: "Availability",
          body: "We aim to keep the service reliable, but analysis, OCR, and sharing features may occasionally be unavailable or inaccurate. The service is provided as is."
        },
        {
          heading: "Early Access",
          body: "The service is free during Early Access and does not require a login or credit card. Features and availability may change as feedback helps improve the platform, but no payment features are currently active."
        }
      ]}
    />
  );
}
