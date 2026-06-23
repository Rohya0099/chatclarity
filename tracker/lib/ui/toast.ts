export type ToastTone = "success" | "error" | "info";

export type ToastMessage = {
  id: string;
  title: string;
  tone: ToastTone;
};

export function toast(title: string, tone: ToastTone = "success") {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent<ToastMessage>("nexus-toast", {
      detail: {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        title,
        tone
      }
    })
  );
}
