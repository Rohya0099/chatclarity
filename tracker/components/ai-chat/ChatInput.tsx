"use client";

import { FormEvent, useState } from "react";

export function ChatInput({
  disabled = false,
  onSend
}: {
  disabled?: boolean;
  onSend: (message: string) => void;
}) {
  const [message, setMessage] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim()) {
      return;
    }
    onSend(message);
    setMessage("");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
      <textarea
        value={message}
        disabled={disabled}
        onChange={(event) => setMessage(event.target.value)}
        placeholder="Ask NEXUS what to focus on next..."
        className="min-h-14 flex-1 resize-none rounded-lg border border-cyan-300/25 bg-white/[0.04] px-3 py-2.5 text-sm text-white outline-none focus:border-nexus-cyan disabled:opacity-60"
      />
      <button type="submit" disabled={disabled} className="hud-button px-5 disabled:opacity-50">
        Send
      </button>
    </form>
  );
}
