"use strict";

require("dotenv").config();

const TelegramBot = require("node-telegram-bot-api");

let botInstance = null;
let approvalBotStarted = false;

const SAFE_METADATA_KEYS = new Set([
  "userId",
  "amount",
  "currency",
  "cost",
  "count",
  "limit",
  "retryCount",
  "requestsPerHour",
  "confidence",
  "ocrConfidence",
  "paymentId",
  "subscriptionId",
  "refundId",
  "eventId"
]);

function safeLog(level, message, metadata = {}) {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...metadata
  };

  if (level === "error") {
    console.error(JSON.stringify(entry));
    return;
  }

  if (level === "warn") {
    console.warn(JSON.stringify(entry));
    return;
  }

  console.log(JSON.stringify(entry));
}

function requireAdminChatId() {
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!chatId) {
    throw new Error("TELEGRAM_ADMIN_CHAT_ID is required for Telegram automation alerts.");
  }
  return chatId;
}

function createTelegramBot(options = {}) {
  if (botInstance) return botInstance;

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN is required for Telegram automation alerts.");
  }

  botInstance = new TelegramBot(token, {
    polling: Boolean(options.polling)
  });

  return botInstance;
}

function parseApprovalCallback(callbackData) {
  const value = String(callbackData || "").trim();
  const match = value.match(/^(approve|reject):([A-Za-z0-9._:-]+)$/);
  if (!match) return null;

  return {
    action: match[1],
    approvalId: match[2]
  };
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function truncate(value, maxLength = 80) {
  const text = String(value ?? "");
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1)}…`;
}

function safeApprovalMetadata(payload) {
  if (!payload || typeof payload !== "object") return [];

  return Object.entries(payload)
    .filter(([key, value]) => SAFE_METADATA_KEYS.has(key) && value !== undefined && value !== null && value !== "")
    .slice(0, 8)
    .map(([key, value]) => `${key}: ${truncate(value, 64)}`);
}

function formatApprovalMessage(approval) {
  const metadata = safeApprovalMetadata(approval.payload);
  const lines = [
    "⚠️ <b>HIGH RISK ACTION</b>",
    "",
    `<b>Type:</b> ${escapeHtml(approval.type || "UNKNOWN")}`,
    `<b>Risk:</b> ${escapeHtml(approval.riskLevel || "HIGH")}`,
    `<b>Reason:</b> ${escapeHtml(truncate(approval.reason || "Approval required.", 180))}`,
    `<b>Approval ID:</b> ${escapeHtml(approval.id || "missing")}`
  ];

  if (metadata.length) {
    lines.push("", "<b>Metadata:</b>");
    metadata.forEach((item) => lines.push(`• ${escapeHtml(item)}`));
  }

  lines.push("", "Approve this action?");
  return lines.join("\n");
}

async function sendWithRetry(sendOperation, context) {
  try {
    return await sendOperation();
  } catch (firstError) {
    safeLog("warn", "Telegram send failed. Retrying once.", {
      context,
      error: firstError.message
    });

    try {
      return await sendOperation();
    } catch (secondError) {
      safeLog("error", "Telegram send failed after retry.", {
        context,
        error: secondError.message
      });
      throw secondError;
    }
  }
}

async function sendApprovalRequest(approval) {
  if (!approval || typeof approval !== "object" || !approval.id) {
    throw new Error("Valid approval object is required.");
  }

  const bot = createTelegramBot();
  const chatId = requireAdminChatId();
  const message = formatApprovalMessage(approval);

  return sendWithRetry(() => bot.sendMessage(chatId, message, {
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "APPROVE", callback_data: `approve:${approval.id}` },
          { text: "REJECT", callback_data: `reject:${approval.id}` }
        ]
      ]
    }
  }), "approval-request");
}

async function sendAlert(message) {
  const bot = createTelegramBot();
  const chatId = requireAdminChatId();
  const safeMessage = `⚠️ ${escapeHtml(truncate(message, 800))}`;

  return sendWithRetry(() => bot.sendMessage(chatId, safeMessage, {
    parse_mode: "HTML"
  }), "alert");
}

async function sendInfo(message) {
  const bot = createTelegramBot();
  const chatId = requireAdminChatId();
  const safeMessage = `ℹ️ ${escapeHtml(truncate(message, 800))}`;

  return sendWithRetry(() => bot.sendMessage(chatId, safeMessage, {
    parse_mode: "HTML"
  }), "info");
}

function startTelegramApprovalBot() {
  const bot = createTelegramBot({ polling: true });

  if (approvalBotStarted) {
    safeLog("info", "Telegram approval bot already running.");
    return bot;
  }

  approvalBotStarted = true;

  bot.on("callback_query", async (query) => {
    const callbackId = query.id;
    const parsed = parseApprovalCallback(query.data);

    if (!parsed) {
      await bot.answerCallbackQuery(callbackId, {
        text: "Invalid approval action.",
        show_alert: false
      });
      return;
    }

    try {
      const { handleApprovalDecision } = require("../automation/approval-handler");
      const result = await handleApprovalDecision(parsed);
      const text = result.success
        ? parsed.action === "approve" ? "Approved ✅" : "Rejected ❌"
        : result.error || "Approval failed.";

      await bot.answerCallbackQuery(callbackId, {
        text,
        show_alert: false
      });

      if (query.message?.chat?.id && query.message?.message_id) {
        await bot.editMessageReplyMarkup({ inline_keyboard: [] }, {
          chat_id: query.message.chat.id,
          message_id: query.message.message_id
        }).catch((error) => {
          safeLog("warn", "Could not remove Telegram approval buttons.", {
            error: error.message
          });
        });
      }
    } catch (error) {
      safeLog("error", "Telegram approval callback failed.", {
        error: error instanceof Error ? error.message : "Unknown error"
      });

      await bot.answerCallbackQuery(callbackId, {
        text: "Approval failed safely.",
        show_alert: true
      });
    }
  });

  safeLog("info", "Telegram approval bot started.");
  return bot;
}

module.exports = {
  parseApprovalCallback,
  startTelegramApprovalBot,
  sendApprovalRequest,
  sendAlert,
  sendInfo
};
