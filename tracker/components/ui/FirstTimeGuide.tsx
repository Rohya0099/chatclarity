"use client";

import { useEffect, useState } from "react";

const GUIDE_STORAGE_KEY = "nexus_first_time_guide_seen";

export function FirstTimeGuide() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (window.localStorage.getItem(GUIDE_STORAGE_KEY) !== "true") {
      setVisible(true);
    }
  }, []);

  function dismiss() {
    window.localStorage.setItem(GUIDE_STORAGE_KEY, "true");
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end bg-[#050914]/70 p-3 backdrop-blur-sm sm:items-center sm:justify-center">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="first-time-guide-title"
        className="w-full max-w-md rounded-lg border border-cyan-300/25 bg-[#0d1626] p-4 shadow-2xl sm:p-5"
      >
        <p className="text-xs font-black uppercase tracking-[0.16em] text-nexus-cyan">
          Quick Start
        </p>
        <h2 id="first-time-guide-title" className="mt-2 text-xl font-black text-white">
          Start simple
        </h2>
        <div className="mt-4 grid gap-3">
          <GuideItem number="1" text="This is your Life Score" />
          <GuideItem number="2" text="These are your daily actions" />
          <GuideItem number="3" text="Start by adding 1 task and 1 habit" />
        </div>
        <button type="button" onClick={dismiss} className="hud-button mt-5 w-full px-5">
          Got it
        </button>
      </section>
    </div>
  );
}

function GuideItem({ number, text }: { number: string; text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.04] p-3">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-cyan-300/30 bg-cyan-300/10 text-sm font-black text-cyan-100">
        {number}
      </span>
      <p className="text-sm font-semibold leading-6 text-slate-100">{text}</p>
    </div>
  );
}
