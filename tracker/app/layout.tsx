import type { Metadata, Viewport } from "next";
import { ErrorBoundary } from "@/components/system/ErrorBoundary";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://nexus.local"),
  title: {
    default: "NEXUS — AI Life Operating System",
    template: "%s | NEXUS"
  },
  description: "A personal productivity and life operating system for goals, habits, decisions, planning, and AI coaching.",
  applicationName: "NEXUS",
  openGraph: {
    title: "NEXUS — AI Life Operating System",
    description: "A personal productivity and life operating system for goals, habits, decisions, planning, and AI coaching.",
    type: "website",
    siteName: "NEXUS"
  },
  twitter: {
    card: "summary_large_image",
    title: "NEXUS — AI Life Operating System",
    description: "A personal productivity and life operating system for goals, habits, decisions, planning, and AI coaching."
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#071018"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ErrorBoundary>{children}</ErrorBoundary>
      </body>
    </html>
  );
}
