import { sanitizeMultilineUserText } from "@/lib/security/sanitize";
import type { AIChatHistoryMessage, NexusLocalState } from "@/lib/types/nexus-types";

export function createAIChatMessage(
  role: AIChatHistoryMessage["role"],
  message: string
): AIChatHistoryMessage {
  return {
    id: `ai-chat-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    role,
    message: sanitizeMultilineUserText(message),
    createdAt: new Date().toISOString()
  };
}

export function appendAIChatMessage(
  state: NexusLocalState,
  message: AIChatHistoryMessage
): NexusLocalState {
  if (!message.message.trim()) {
    return state;
  }

  return {
    ...state,
    aiChatHistory: [...(state.aiChatHistory ?? []), message].slice(-50),
    updatedAt: new Date().toISOString()
  };
}

export function appendAIChatMessages(
  state: NexusLocalState,
  messages: AIChatHistoryMessage[]
): NexusLocalState {
  return messages.reduce((nextState, message) => appendAIChatMessage(nextState, message), state);
}

export function getRecentChatContext(state: NexusLocalState, count = 5) {
  return (state.aiChatHistory ?? []).slice(-count).map((message) => ({
    role: message.role,
    message: sanitizeMultilineUserText(message.message).slice(0, 240)
  }));
}
