"use client";

import { useEffect, useState } from "react";

const FEEDBACK_EMAIL = "your-email@gmail.com";
const DEFAULT_DEVICE = "Unknown device";

function createFeedbackHref(device: string) {
  const body = ["Short message:", "", "", "Device:", device].join("\n");

  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent("NEXUS Feedback")}&body=${encodeURIComponent(body)}`;
}

export function FeedbackButton() {
  const [href, setHref] = useState(() => createFeedbackHref(DEFAULT_DEVICE));

  useEffect(() => {
    const device = `${navigator.platform || "Unknown platform"}; ${window.innerWidth}x${window.innerHeight}; ${navigator.userAgent}`;
    setHref(createFeedbackHref(device));
  }, []);

  return (
    <a
      href={href}
      className="fixed bottom-[5.25rem] right-3 z-[70] inline-flex min-h-11 items-center justify-center rounded-lg border border-cyan-300/30 bg-[#111827]/95 px-4 text-sm font-black text-slate-100 shadow-[0_14px_34px_rgba(0,0,0,0.3)] backdrop-blur transition hover:-translate-y-0.5 hover:border-nexus-cyan hover:bg-[#0F172A] sm:bottom-4 sm:right-4"
    >
      Feedback
    </a>
  );
}
