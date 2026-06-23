import type { AIChatHistoryMessage } from "@/lib/types/nexus-types";

export function ChatMessage({ message }: { message: AIChatHistoryMessage }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] whitespace-pre-line rounded-lg border p-3 text-sm leading-6 ${
          isUser
            ? "border-cyan-300/30 bg-cyan-300/10 text-cyan-50"
            : "border-white/10 bg-white/[0.04] text-slate-200"
        }`}
      >
        {message.message}
      </div>
    </div>
  );
}
