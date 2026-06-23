"use client";

import { useEffect, useState } from "react";
import type { ToastMessage } from "@/lib/ui/toast";

const toneClasses = {
  success: "border-nexus-success/40 text-nexus-success",
  error: "border-nexus-danger/50 text-red-200",
  info: "border-nexus-cyan/40 text-nexus-cyan"
};

export function ToastViewport() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    function handleToast(event: Event) {
      const toastEvent = event as CustomEvent<ToastMessage>;
      setToasts((current) => [toastEvent.detail, ...current].slice(0, 3));
      window.setTimeout(() => {
        setToasts((current) =>
          current.filter((toast) => toast.id !== toastEvent.detail.id)
        );
      }, 3200);
    }

    window.addEventListener("nexus-toast", handleToast);
    return () => window.removeEventListener("nexus-toast", handleToast);
  }, []);

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed right-4 top-4 z-[80] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`rounded-lg border bg-nexus-bg/95 p-4 font-bold shadow-hud backdrop-blur-xl ${toneClasses[toast.tone]}`}
        >
          {toast.title}
        </div>
      ))}
    </div>
  );
}
