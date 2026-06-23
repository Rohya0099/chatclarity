"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AIOutboundPreview } from "@/components/ai/AIOutboundPreview";
import { ChatInput } from "@/components/ai-chat/ChatInput";
import { ChatMessage } from "@/components/ai-chat/ChatMessage";
import { TypingIndicator } from "@/components/ai-chat/TypingIndicator";
import { HudPanel } from "@/components/hud/HudPanel";
import { runApprovedAIRequest } from "@/lib/ai/approved-ai-runner";
import {
  appendAIChatMessages,
  createAIChatMessage,
  getRecentChatContext
} from "@/lib/ai/chat-storage";
import { buildConsentFilteredAIContext } from "@/lib/ai/data-boundary";
import { sanitizeMultilineUserText } from "@/lib/security/sanitize";
import type { AIContext } from "@/lib/ai/types/ai-types";
import type { AIChatHistoryMessage, NexusLocalState } from "@/lib/types/nexus-types";
import { toast } from "@/lib/ui/toast";

type PendingChat = {
  userMessage: AIChatHistoryMessage;
  context: AIContext;
};

export function ChatContainer({
  state,
  onStateChanged
}: {
  state: NexusLocalState;
  onStateChanged: (state: NexusLocalState) => void;
}) {
  const [pending, setPending] = useState<PendingChat | null>(null);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const enabledCategories = Object.entries(
    state.aiConsent?.allowedContextCategories ?? {}
  )
    .filter(([, enabled]) => enabled)
    .map(([key]) => key);
  const messages = state.aiChatHistory ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, pending, loading]);

  const baseContext = useMemo(
    () => buildConsentFilteredAIContext(state, state.aiConsent),
    [state]
  );

  function handleSend(rawMessage: string) {
    const safeMessage = sanitizeMultilineUserText(rawMessage);
    if (!safeMessage) {
      return;
    }

    const userMessage = createAIChatMessage("user", safeMessage);
    const nextState = appendAIChatMessages(state, [userMessage]);
    const context = {
      ...baseContext,
      recentChatMessages: getRecentChatContext(nextState, 5)
    };
    onStateChanged(nextState);
    setPending({ userMessage, context });
  }

  async function approvePending() {
    if (!pending) {
      return;
    }

    setLoading(true);
    const runState = appendAIChatMessages(state, []);
    const result = await runApprovedAIRequest({
      actionType: "chat",
      state: runState,
      userInput: pending.userMessage.message,
      approvedContext: pending.context
    });
    const assistantMessage = createAIChatMessage(
      "assistant",
      `${result.output.message}\n\nActionable steps:\n${result.output.recommendations.map((item, index) => `${index + 1}. ${item}`).join("\n")}`
    );
    const nextState = appendAIChatMessages(result.state, [assistantMessage]);
    onStateChanged(nextState);
    setPending(null);
    setLoading(false);
    toast(result.output.safetyStatus === "blocked" ? "Chat request blocked" : "NEXUS replied", result.output.safetyStatus === "blocked" ? "error" : "success");
  }

  return (
    <div className="space-y-4">
      <HudPanel title="Ask NEXUS" kicker="AI Chat Preview">
        <p className="mb-3 text-sm leading-6 text-slate-300">
          Chat uses your data safely, runs through the fake-provider test system,
          and stores only the last 50 messages in this browser.
        </p>
        <div className="max-h-[58vh] space-y-3 overflow-y-auto rounded-lg border border-cyan-300/15 bg-black/10 p-3">
          {messages.length ? (
            messages.map((message) => <ChatMessage key={message.id} message={message} />)
          ) : (
            <p className="text-sm text-slate-400">Ask about your next task, habits, goals, or Life Score.</p>
          )}
          {loading ? <TypingIndicator /> : null}
          <div ref={bottomRef} />
        </div>
        <div className="mt-3">
          <ChatInput disabled={loading || Boolean(pending)} onSend={handleSend} />
        </div>
      </HudPanel>
      {pending ? (
        <AIOutboundPreview
          context={pending.context}
          enabledCategories={[...enabledCategories, "chat"]}
          onApprove={approvePending}
          onCancel={() => {
            setPending(null);
            toast("Chat request cancelled", "info");
          }}
        />
      ) : null}
    </div>
  );
}
