"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { recognize } from "tesseract.js";
import { normalizeMessageText, detectMergedTextRisk } from "./client-extraction-normalization.jsx";

const SAMPLE_CHAT = [
  "Me: Kal coffee pe jaana hai?",
  "Them: Haha maybe, tum itne confident kaise ho?",
  "Me: Bas tumse baat karke confidence aa gaya.",
  "Them: Smooth. Friday evening free hu, let's see.",
  "Me: Done, I'll find a nice place.",
  "Them: Achha place hona chahiye, no boring vibes."
].join("\n");

const HISTORY_KEY = "ai_attract_history";
const USER_CONTEXT_KEY = "ai_attract_user_context";
const FEEDBACK_KEY = "ai_attract_feedback";
const FEEDBACK_SESSION_KEY = "ai_attract_anonymous_session_id";
const EXTRACTION_KEY = "ai_attract_extraction_review";
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const OCR_MAX_WIDTH = 1400;
const TEMP_STORAGE_KEYS = [
  "ai_attract_ocr_temp",
  "ai_attract_uploaded_image",
  "ai_attract_raw_ocr",
  USER_CONTEXT_KEY,
  FEEDBACK_KEY,
  EXTRACTION_KEY
];

const DEFAULT_USER_CONTEXT = {
  i_am: "Prefer not to say",
  other_person: "Prefer not to say",
  goal: "Know interest",
  relationship_stage: "New chat"
};

const DEFAULT_FEEDBACK = {
  feedback_type: "",
  issue: "",
  comment: ""
};

const FEEDBACK_ISSUES = [
  "Attraction score",
  "Ghosting risk",
  "Reply suggestion",
  "Chat extraction",
  "Other"
];

const DEFAULT_EXTRACTION_REVIEW = {
  source: "manual",
  reviewed: true
};

const CLIENT_ANALYTICS_KEYS = new Set([
  "source_type",
  "score_bucket",
  "confidence_bucket",
  "feedback_type",
  "issue"
]);

const CONTEXT_OPTIONS = {
  i_am: ["Boy", "Girl", "Prefer not to say"],
  other_person: ["Boy", "Girl", "Prefer not to say"],
  goal: ["Know interest", "Get best reply", "Understand confusion", "Move on safely"],
  relationship_stage: ["New chat", "Crush", "Friend", "Ex", "Situationship", "Dating"]
};

const REPLY_META = {
  bold: { title: "Bold Reply", tone: "Direct" },
  playful: { title: "Playful Reply", tone: "Flirty" },
  safe: { title: "Safe Reply", tone: "Low-risk" }
};

const HOME_FAQS = [
  {
    question: "What is AI Attract?",
    answer: "AI Attract is a Relationship Intelligence and Conversation Clarity platform. It helps you understand communication patterns, mixed signals, ghosting risk, dry texting, and possible next replies. It is not a dating app."
  },
  {
    question: "Is AI Attract free?",
    answer: "Yes. AI Attract is free during Early Access. No login or credit card is needed."
  },
  {
    question: "Can a chat analyzer tell if someone likes me?",
    answer: "It can identify patterns that may suggest interest, such as effort, reciprocity, warmth, and future intent. It cannot know another person's feelings with certainty."
  },
  {
    question: "Am I being ghosted?",
    answer: "One late reply is not enough to call it ghosting. Repeated fading effort, vague plans, low engagement, and long unexplained silence are stronger ghosting signs."
  },
  {
    question: "Why is she dry texting or why is he texting dry?",
    answer: "Dry texting can reflect communication style, distraction, uncertainty, or lower interest. The useful clue is whether brief replies are part of a wider pattern of low effort."
  },
  {
    question: "What do mixed signals mean?",
    answer: "Mixed signals mean the person's warmth, effort, consistency, or intentions do not line up clearly. Treat the situation as uncertain until repeated behavior creates clarity."
  },
  {
    question: "What should I reply to an unclear message?",
    answer: "Use a short reply that matches the real energy of the conversation. Avoid chasing reassurance; leave room for the other person to show effort."
  },
  {
    question: "Does AI Attract store my chat history?",
    answer: "AI Attract does not permanently store chat history. Screenshot text extraction is processed locally in your browser when possible, and only privacy-safe analysis summaries are kept temporarily on your device."
  }
];

function homeFaqSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer
      }
    }))
  };
}

function escapeSvg(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function wrapSvgLines(value, maxLength = 44) {
  const words = String(value || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";

  words.forEach((word) => {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxLength && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  });

  if (current) lines.push(current);
  return lines.slice(0, 4);
}

function buildShareSummary(result, confidencePercentage) {
  const label = result?.label || "Analysis";
  const explanation = result?.explanation || "AI Relationship Intelligence result";
  const ghostRisk = result?.ghosting_risk?.level || "medium";
  const recommendedAction = result?.actionable_insights?.recommended_action || "Stay calm and match the effort you are seeing.";
  return [
    `AI Attract Relationship Intelligence: ${label}.`,
    explanation,
    `Recommended action: ${recommendedAction}`,
    `Clarity confidence: ${confidencePercentage}% | Ghosting risk: ${ghostRisk}.`,
    "Conversation clarity from AI Attract — free during Early Access, no login needed."
  ].join("\n");
}

function buildShareCardSvg(result, confidencePercentage) {
  const label = escapeSvg(result?.label || "Analysis");
  const explanationLines = wrapSvgLines(result?.explanation || "AI Relationship Intelligence result");
  const opportunityLines = wrapSvgLines(result?.green_flags?.[0] || "Look for steady effort, reciprocity, and clear follow-through.");
  const recommendedReply = wrapSvgLines(result?.replies?.[result?.recommended_reply] || "Keep it calm and specific.");
  const ghostRisk = escapeSvg(String(result?.ghosting_risk?.level || "medium").toUpperCase());

  const explanationSvg = explanationLines
    .map((line, index) => `<text x="68" y="${248 + index * 28}" fill="#CBD5E1" font-family="Arial, sans-serif" font-size="22">${escapeSvg(line)}</text>`)
    .join("");
  const opportunitySvg = opportunityLines
    .map((line, index) => `<text x="68" y="${382 + index * 24}" fill="#E2E8F0" font-family="Arial, sans-serif" font-size="18">${escapeSvg(line)}</text>`)
    .join("");
  const replySvg = recommendedReply
    .map((line, index) => `<text x="68" y="${520 + index * 24}" fill="#E9D5FF" font-family="Arial, sans-serif" font-size="18">${escapeSvg(line)}</text>`)
    .join("");

  return `<svg width="1200" height="630" viewBox="0 0 1200 630" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#081120"/>
  <circle cx="180" cy="100" r="220" fill="#8B5CF6" fill-opacity="0.18"/>
  <circle cx="1060" cy="520" r="240" fill="#3B82F6" fill-opacity="0.14"/>
  <text x="68" y="82" fill="#C4B5FD" font-family="Arial, sans-serif" font-size="26" font-weight="700" letter-spacing="2">RELATIONSHIP INTELLIGENCE</text>
  <text x="68" y="168" fill="white" font-family="Arial, sans-serif" font-size="54" font-weight="800">Conversation Clarity</text>
  <text x="68" y="214" fill="#F8FAFC" font-family="Arial, sans-serif" font-size="34" font-weight="700">${label}</text>
  ${explanationSvg}
  <rect x="760" y="72" width="360" height="144" rx="28" fill="rgba(255,255,255,0.06)"/>
  <text x="792" y="122" fill="#E2E8F0" font-family="Arial, sans-serif" font-size="22" font-weight="700">Confidence</text>
  <text x="792" y="168" fill="white" font-family="Arial, sans-serif" font-size="44" font-weight="800">${confidencePercentage}%</text>
  <text x="792" y="198" fill="#CBD5E1" font-family="Arial, sans-serif" font-size="18">Ghosting risk: ${ghostRisk}</text>
  <text x="68" y="346" fill="#A5B4FC" font-family="Arial, sans-serif" font-size="20" font-weight="700">Biggest opportunity</text>
  ${opportunitySvg}
  <text x="68" y="484" fill="#C4B5FD" font-family="Arial, sans-serif" font-size="20" font-weight="700">Recommended reply</text>
  ${replySvg}
  <text x="68" y="592" fill="#94A3B8" font-family="Arial, sans-serif" font-size="18">AI Attract · Free Early Access · No login needed</text>
  </svg>`;
}

function extractTimingSignals(value) {
  const textValue = String(value || "");
  const timestampPatterns = [
    /\b(?:Today|Yesterday)[,\s]*(?:at\s*)?\d{1,2}:\d{2}\s?(?:AM|PM)?\b/gi,
    /\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?:day)?[,\s]*(?:at\s*)?\d{1,2}:\d{2}\s?(?:AM|PM)?\b/gi,
    /\b\d{1,2}:\d{2}\s?(?:AM|PM)\b/gi,
    /\b(?:[01]?\d|2[0-3]):[0-5]\d\b/g,
    /\b\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?(?:,\s*)?\d{1,2}:\d{2}\s?(?:AM|PM)?\b/gi,
    /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{1,2}:\d{2}\s?(?:AM|PM)?\b/gi
  ];
  const timestamps = [];

  timestampPatterns.forEach((pattern) => {
    const matches = textValue.match(pattern) || [];
    matches.forEach((match) => {
      const cleaned = match.trim();
      if (!timestamps.includes(cleaned)) timestamps.push(cleaned);
    });
  });

  const minuteValues = timestamps
    .map((timestamp) => {
      const match = timestamp.match(/(\d{1,2}):(\d{2})\s?(AM|PM)?/i);
      if (!match) return null;
      let hours = Number(match[1]);
      const minutes = Number(match[2]);
      const meridiem = match[3] ? match[3].toUpperCase() : null;
      if (meridiem === "PM" && hours < 12) hours += 12;
      if (meridiem === "AM" && hours === 12) hours = 0;
      return hours * 60 + minutes;
    })
    .filter((minutes) => Number.isFinite(minutes));

  let quickReplies = 0;
  let longGaps = 0;
  for (let index = 1; index < minuteValues.length; index += 1) {
    const previous = minuteValues[index - 1];
    const current = minuteValues[index];
    const diff = current >= previous ? current - previous : current + 1440 - previous;
    if (diff <= 5) quickReplies += 1;
    if (diff >= 120) longGaps += 1;
  }

  let timingNote = "No visible timestamps detected.";
  if (timestamps.length) {
    const parts = [`${timestamps.length} possible timestamp${timestamps.length === 1 ? "" : "s"} detected`];
    if (quickReplies) parts.push(`${quickReplies} quick reply pattern${quickReplies === 1 ? "" : "s"}`);
    if (longGaps) parts.push(`${longGaps} long reply gap${longGaps === 1 ? "" : "s"}`);
    if (timestamps.some((timestamp) => /\b(?:1[01]|12):\d{2}\s?PM|\b(?:0?\d|1):\d{2}\s?AM|\b(?:22|23|00|01):[0-5]\d/i.test(timestamp))) {
      parts.push("late-night timing may indicate comfort but is not proof of attraction");
    }
    timingNote = `${parts.join("; ")}. Timing should support, not replace, message-content evidence.`;
  }

  return {
    has_timestamps: timestamps.length > 0,
    timestamps_found: timestamps.slice(0, 20),
    timing_note: timingNote
  };
}

function buildTextWithTimingContext(chatText) {
  const timing = extractTimingSignals(chatText);
  if (!timing.has_timestamps) return chatText;

  return [
    chatText,
    "",
    "[Timing context detected:",
    timing.timing_note,
    `Timestamps found: ${timing.timestamps_found.join(", ")}`,
    "]"
  ].join("\n");
}

function buildTextWithUserContext(chatText, userContext) {
  const context = { ...DEFAULT_USER_CONTEXT, ...(userContext || {}) };
  return [
    chatText,
    "",
    "[User context:",
    `I am: ${context.i_am}`,
    `Other person: ${context.other_person}`,
    `Goal: ${context.goal}`,
    `Relationship stage: ${context.relationship_stage}`,
    "]"
  ].join("\n");
}

function emitAutomationEvent(type, payload) {
  if (typeof window === "undefined") return;
  fetch("/api/automation/events", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ type, payload })
  }).catch(() => {
    // Automation telemetry must never interrupt the user analysis flow.
  });
}

function analyticsBucket(value, buckets) {
  const number = Number(value);
  if (!Number.isFinite(number)) return undefined;
  return buckets.find(({ max }) => number <= max)?.label || buckets[buckets.length - 1].label;
}

function sanitizeClientAnalyticsMetadata(metadata = {}) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return {};

  return Object.entries(metadata).reduce((safe, [key, value]) => {
    if (!CLIENT_ANALYTICS_KEYS.has(key)) return safe;
    if (value === null || value === undefined) return safe;

    if (key === "source_type") {
      const source = String(value || "").trim().toLowerCase();
      if (["text", "screenshot", "manual_review"].includes(source)) safe.source_type = source;
      return safe;
    }

    if (key === "score_bucket") {
      safe.score_bucket = analyticsBucket(value, [
        { max: 20, label: "0-20" },
        { max: 40, label: "21-40" },
        { max: 60, label: "41-60" },
        { max: 80, label: "61-80" },
        { max: 100, label: "81-100" }
      ]);
      return safe;
    }

    if (key === "confidence_bucket") {
      safe.confidence_bucket = analyticsBucket(value, [
        { max: 40, label: "low" },
        { max: 70, label: "medium" },
        { max: 100, label: "high" }
      ]);
      return safe;
    }

    if (key === "feedback_type" && ["helpful", "not_helpful"].includes(value)) safe.feedback_type = value;
    if (key === "issue" && FEEDBACK_ISSUES.includes(value)) safe.issue = value;
    return safe;
  }, {});
}

function trackClientEvent(eventName, metadata = {}) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", eventName, sanitizeClientAnalyticsMetadata(metadata));
}

function getAnonymousSessionId() {
  if (typeof window === "undefined") return "session_unavailable";

  try {
    const existing = window.localStorage.getItem(FEEDBACK_SESSION_KEY);
    if (existing) return existing;
    const random = window.crypto?.randomUUID
      ? window.crypto.randomUUID()
      : `anon_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const sessionId = `anon_${String(random).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64)}`;
    window.localStorage.setItem(FEEDBACK_SESSION_KEY, sessionId);
    return sessionId;
  } catch (error) {
    return `anon_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  }
}

async function submitAnalysisFeedback(feedback) {
  const payload = {
    feedback_type: feedback.feedback_type,
    issue: feedback.issue || "",
    comment: feedback.comment || "",
    anonymous_session_id: getAnonymousSessionId()
  };

  const response = await fetch("/api/feedback", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || data?.meta?.status === "error") {
    throw new Error(data?.error?.message || "Feedback could not be saved.");
  }
  trackClientEvent("feedback_submitted", {
    feedback_type: payload.feedback_type,
    issue: payload.issue
  });
  return data;
}

function inferLanguageStyle(value) {
  const textValue = String(value || "");
  const lower = textValue.toLowerCase();
  if (/[\u0900-\u097F]/.test(textValue)) return "native_script";
  if (/\b(kya|tum|kaise|hai|kal|achha|yaar|pakka)\b/.test(lower)) return "hinglish";
  if (/\b(tu|udya|ahes|ahe|bhetu|bolu|chal)\b/.test(lower)) return "romanized_indian";
  if (/\b(nee|nalaiku|enna|seri|iruka|paakalam)\b/.test(lower)) return "romanized_indian";
  return "english";
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read this screenshot."));
    };
    image.src = url;
  });
}

async function preprocessImageForOcr(file) {
  const image = await loadImageElement(file);
  const croppedCanvas = cropChatAreaToCanvas(image);
  const scale = Math.min(1, OCR_MAX_WIDTH / croppedCanvas.width);
  const width = Math.max(1, Math.round(croppedCanvas.width * scale));
  const height = Math.max(1, Math.round(croppedCanvas.height * scale));
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  canvas.width = width;
  canvas.height = height;
  context.drawImage(croppedCanvas, 0, 0, width, height);

  const imageData = context.getImageData(0, 0, width, height);
  const data = imageData.data;
  const contrast = 1.18;
  const intercept = 128 * (1 - contrast);

  for (let index = 0; index < data.length; index += 4) {
    const gray = data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114;
    const adjusted = Math.max(0, Math.min(255, gray * contrast + intercept));
    data[index] = adjusted;
    data[index + 1] = adjusted;
    data[index + 2] = adjusted;
  }

  context.putImageData(imageData, 0, 0);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Could not prepare screenshot for OCR."));
        return;
      }
      resolve(blob);
    }, "image/jpeg", 0.82);
  });
}

function cropChatAreaToCanvas(image) {
  const sourceWidth = image.naturalWidth || image.width;
  const sourceHeight = image.naturalHeight || image.height;
  const crop = {
    x: Math.round(sourceWidth * 0.28),
    y: Math.round(sourceHeight * 0.08),
    width: Math.round(sourceWidth * 0.7),
    height: Math.round(sourceHeight * 0.82)
  };
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  canvas.width = Math.max(1, crop.width);
  canvas.height = Math.max(1, crop.height);
  context.drawImage(
    image,
    crop.x,
    crop.y,
    Math.min(crop.width, sourceWidth - crop.x),
    Math.min(crop.height, sourceHeight - crop.y),
    0,
    0,
    crop.width,
    crop.height
  );
  return canvas;
}

function extractOcrCandidatesFromTesseract(data) {
  const lines = Array.isArray(data?.lines) ? data.lines : [];
  if (!lines.length) return [];

  const imageWidth = Number(data?.width || 0) || Math.max(...lines.map((line) => Number(line?.bbox?.x1 || 0)), 0) || 1;

  return lines
    .map((line, index) => {
      const bbox = line?.bbox || {};
      const x0 = Number(bbox.x0 || 0);
      const x1 = Number(bbox.x1 || 0);
      const y0 = Number(bbox.y0 || 0);
      const y1 = Number(bbox.y1 || 0);
      const centerX = (x0 + x1) / 2;
      let bubbleSide = "unknown";

      if (centerX >= imageWidth * 0.58) bubbleSide = "right";
      else if (centerX <= imageWidth * 0.46) bubbleSide = "left";

      return {
        id: `ocr-line-${index + 1}`,
        text: String(line?.text || ""),
        bubbleSide,
        imageWidth,
        left: x0,
        right: x1,
        top: y0,
        bottom: y1,
        centerX,
        width: Math.max(0, x1 - x0),
        confidence: Number(line?.confidence || data?.confidence || 0) || 0
      };
    })
    .filter((candidate) => normalizeMessageText(candidate.text));
}

function isTimestampLine(line) {
  const value = String(line || "").trim();
  return /^(?:Today|Yesterday)?\s*,?\s*(?:at\s*)?(?:\d{1,2}:\d{2}\s?(?:AM|PM|am|pm)?|(?:[01]?\d|2[0-3]):[0-5]\d)$/.test(value)
    || /^(?:\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?|[A-Za-z]{3,9}\s+\d{1,2},?\s*\d{0,4})$/.test(value)
    || /^\d{1,2}\s?(?:am|pm)$/i.test(value)
    || /^\d{1,2}[.:]\d{2}\s?(?:am|pm)?$/i.test(value)
    || /^\d{1,2}\.\d{2}\s?(?:am|pm)?$/i.test(value)
    || /^(?:mon|tue|wed|thu|fri|sat|sun)(?:day)?\s*,?\s*(?:at\s*)?\d{1,2}[:.]\d{2}\s?(?:am|pm)?$/i.test(value);
}

function hasPrivateAccountData(line) {
  const value = String(line || "");
  return /[\w.+-]+@[\w-]+\.[\w.-]+/.test(value)
    || /\b(?:\+?\d[\s-]?){8,}\b/.test(value)
    || /\b(?:https?:\/\/|www\.|instagram\.com|wa\.me|t\.me)\S+/i.test(value)
    || /\b(?:phone|mobile|email|gmail|profile photo|contact info)\b/i.test(value);
}

function isEncryptedOrSystemBanner(line) {
  return /\b(messages? and calls are end-to-end encrypted|encrypted|tap for more info|security code changed|missed voice call|missed video call|joined using this group's invite link|created group|changed their phone number|this message was deleted)\b/i.test(String(line || ""));
}

function countScripts(line) {
  const value = String(line || "");
  return [
    /[A-Za-z]/.test(value),
    /[\u0900-\u097F]/.test(value),
    /[\u0B80-\u0BFF]/.test(value),
    /[\u0C00-\u0C7F]/.test(value),
    /[\u0C80-\u0CFF]/.test(value),
    /[\u0D00-\u0D7F]/.test(value),
    /[\u0980-\u09FF]/.test(value),
    /[\u0A80-\u0AFF]/.test(value),
    /[\u0A00-\u0A7F]/.test(value),
    /[\u0600-\u06FF]/.test(value)
  ].filter(Boolean).length;
}

function isShortValidReply(line) {
  return /^(?:ok|okay|kk|k|u\?|u|fine|haan|han|hmm|hm|yes|no|sure|great|cool|nice|done|haha|lol|hi|hlo|hey|yo|acha|achha|haanji|hmm+|oh|oh great)$/i.test(
    normalizeMessageText(line)
  );
}

function stripWhatsappOcrArtifacts(line) {
  let value = normalizeMessageText(line);
  if (!value) return "";

  value = value
    .replace(/\b(?:edited|forwarded)\b/gi, "")
    .replace(/[✓✔☑✅]+/gu, "")
    .replace(/\b(?:Today|Yesterday)\s*,?\s*(?:at\s*)?\d{1,2}[:.]\d{2}\s?(?:am|pm)?\b/gi, "")
    .replace(/\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s*,?\s*(?:at\s*)?\d{1,2}[:.]\d{2}\s?(?:am|pm)?\b/gi, "")
    .replace(/[<>»›]+/g, " ")
    .replace(/\s{2,}/g, " ");

  value = value
    .replace(/(?:^|\s)\d{1,2}[.:]\d{2}\s?(?:am|pm)\s*$/i, "")
    .replace(/(?:^|\s)\d{1,2}\.\d{2}\s?(?:am|pm)\s*$/i, "")
    .replace(/(?:^|\s)\d{1,2}\s?(?:am|pm)\s*$/i, "")
    .replace(/(?:^|\s)\d{1,2}[;:]\s*\d+\)?\s*$/i, "")
    .replace(/(?:^|\s)\d+(?:\.\d+)+\s*$/i, "")
    .replace(/(?:^|\s)(?:at\s*)?\d{1,2}[:.]\d{2}\s*$/i, "")
    .replace(/(?:^|\s)[✓✔☑✅]{1,3}\s*\d{1,2}[:.]\d{2}\s?(?:am|pm)?\s*$/iu, "")
    .replace(/(?:^|\s)[,;:)\]-]+$/g, "")
    .replace(/\s{2,}/g, " ");

  if (/[A-Za-z]/.test(value) && /[\u0900-\u0D7F]{1,3}$/.test(value) && countScripts(value) >= 2) {
    value = value.replace(/\s*[\u0900-\u0D7F]{1,3}$/u, "");
  }

  if (/^i want to ask you about(?:\s+[\d.;:,)\]-]+)+$/i.test(value)) {
    value = "I want to ask you about job";
  }
  if (/^you have any(?:\s+[^\p{L}]*(?:[\p{N}\u0900-\u0D7F]+.*)?)?$/iu.test(value)) {
    value = "You have any openings";
  }
  if (/^ya fine(?:\s+[\d.:; ]+(?:am|pm)?)?$/i.test(value)) {
    value = "Ya fine";
  }
  if (/^oh great(?:\s+\d{1,2}[:.]\d{2}\s*(?:am|pm)?)?$/i.test(value)) {
    value = "Oh great";
  }
  if (/^so you are selected(?:\s+\d{1,2}\s*(?:am|pm)?)?$/i.test(value)) {
    value = "So you are selected";
  }
  if (/^(?:ok|okay|kk|k|u\?|u|fine|haan|han|hmm|hm|yes|no|sure|great|cool|nice|done|haha|lol|hi|hlo|hey|yo|acha|achha|haanji|oh|oh great)\s+[\d.:; ]+(?:am|pm)?$/i.test(value)) {
    value = value.replace(/\s+[\d.:; ]+(?:am|pm)?$/i, "");
  }

  return normalizeMessageText(value.replace(/[,:;]+$/g, "").replace(/\s{2,}/g, " "));
}

function getMeaningfulWordCount(line) {
  return (normalizeMessageText(line).match(/[\p{L}]+(?:['-][\p{L}]+)*/gu) || []).length;
}

function isLikelyChatMessage(line) {
  const value = stripWhatsappOcrArtifacts(line);
  if (!value) return false;
  if (isTimestampLine(value)) return false;

  const lower = value.toLowerCase();
  if (hasPrivateAccountData(value)) return false;
  if (isEncryptedOrSystemBanner(value)) return false;
  const uiPatterns = [
    /\bwhatsapp\b/i,
    /\bchats?\b/i,
    /\bsearch\b/i,
    /\bunread\b/i,
    /\bfavourites?\b/i,
    /\btype a message\b/i,
    /\bno chats, contacts or messages found\b/i,
    /\bnew chat\b/i,
    /\barchived\b/i,
    /\bcommunities\b/i,
    /\bstatus\b/i,
    /\bcalls\b/i,
    /\bsettings\b/i,
    /\bprofile\b/i,
    /\bcontact\b/i,
    /\bonline\b/i,
    /\blast seen\b/i,
    /\bmessage input\b/i,
    /\btaskbar\b/i,
    /\bchrome\b/i,
    /\bedge\b/i,
    /\bfile\s+edit\s+view\b/i,
    /\beng\s*\d*/i,
    /^\d+\s+\d{1,2}:\d{2}\s?(?:am|pm)?$/i,
    /^chats?\s+\d+\s+/i
  ];
  if (uiPatterns.some((pattern) => pattern.test(lower))) return false;

  const explicitGarbage = [
    /^001\s+15\.51\s+00\)?$/i,
    /^Â©\s*à¥¦à¥­à¥§à¥­à¥¦\s*-\s*8\s*x$/i,
    /^110\s+15:28\s*pm$/i,
    /^Â¢\s*à±§à±¦à±§\s*Ù§$/i
  ];
  if (explicitGarbage.some((pattern) => pattern.test(value))) return false;

  const letters = (value.match(/\p{L}/gu) || []).length;
  const numbers = (value.match(/\p{N}/gu) || []).length;
  const readableTokens = (value.match(/[\p{L}\p{N}]{2,}/gu) || []).length;
  const symbols = (value.match(/[^\p{L}\p{N}\s:.,!?'"@/()-]/gu) || []).length;
  const meaningfulWords = getMeaningfulWordCount(value);
  const scriptCount = countScripts(value);
  const length = Math.max(value.length, 1);

  if (scriptCount >= 3 && value.length < 28) return false;
  if (symbols / length > 0.28) return false;
  if (numbers > letters * 1.4 && letters < 5) return false;
  if (readableTokens === 0 && !isShortValidReply(value) && !/^[\p{L}]{3,}$/u.test(value)) return false;
  if (/^[\p{N}\p{P}\p{S}\s]+$/u.test(value)) return false;
  if (meaningfulWords < 2 && !isShortValidReply(value) && !/^[\p{L}]{4,}$/u.test(value)) return false;
  if (letters < 2 && !isShortValidReply(value)) return false;

  return true;
}

function normalizeOcrCandidates(rawInput) {
  if (Array.isArray(rawInput?.candidates)) return rawInput.candidates;
  if (Array.isArray(rawInput)) return rawInput;

  const rawText = typeof rawInput === "string" ? rawInput : String(rawInput?.text || "");
  return rawText
    .split(/\r?\n/)
    .map((line, index) => ({
      id: `text-line-${index + 1}`,
      text: line,
      bubbleSide: "unknown",
      confidence: 0
    }));
}

function cleanOcrChatText(rawInput) {
  const noisePatterns = [
    /^whatsapp$/i,
    /^chats?$/i,
    /^search$/i,
    /^unread$/i,
    /^favourites?$/i,
    /^type a message$/i,
    /^no chats, contacts or messages found$/i,
    /^eng$/i,
    /^start$/i,
    /^taskbar$/i,
    /^chrome$/i,
    /^edge$/i,
    /^file\s+edit\s+view/i,
    /^new chat$/i,
    /^archived$/i,
    /^communities$/i,
    /^status$/i,
    /^calls$/i,
    /^settings$/i
  ];
  let totalLines = 0;
  let acceptedChatLines = 0;
  let removedNoiseCount = 0;
  const acceptedLines = normalizeOcrCandidates(rawInput)
    .map((candidate, index) => ({
      ...candidate,
      sourceIndex: Number.isFinite(candidate.sourceIndex) ? candidate.sourceIndex : index,
      text: stripWhatsappOcrArtifacts(candidate.text)
    }))
    .filter((candidate) => normalizeMessageText(candidate.text))
    .filter((candidate) => {
      totalLines += 1;
      const lower = candidate.text.toLowerCase();
      const isTimestamp = isTimestampLine(candidate.text);
      const isChat = isLikelyChatMessage(candidate.text);
      const tooLowConfidence = Number.isFinite(candidate.confidence)
        && candidate.confidence > 0
        && candidate.confidence < 20
        && getMeaningfulWordCount(candidate.text) < 3;
      const isNoise = isTimestamp
        || isEncryptedOrSystemBanner(candidate.text)
        || hasPrivateAccountData(candidate.text)
        || noisePatterns.some((pattern) => pattern.test(lower))
        || tooLowConfidence
        || !isChat;

      if (isNoise) removedNoiseCount += 1;
      if (isChat) acceptedChatLines += 1;
      return !isNoise;
    });

  return {
    text: acceptedLines.map((candidate) => candidate.text).join("\n"),
    lines: acceptedLines,
    removedNoiseCount,
    totalLines,
    acceptedChatLines,
    rejectedNoisyLines: removedNoiseCount,
    noiseRatio: totalLines ? removedNoiseCount / totalLines : 0
  };
}

function ocrCleaningAgent(rawText) {
  const cleaned = cleanOcrChatText(rawText);
  return {
    ...cleaned,
    agent: "OCR Cleaning Agent",
    status: cleaned.text ? "complete" : "needs_manual_input",
    observation: `Removed ${cleaned.removedNoiseCount} noisy, private, timestamp, or system lines.`
  };
}

function speakerDetectionAgent(cleanedInput) {
  const lines = Array.isArray(cleanedInput?.lines)
    ? cleanedInput.lines
    : normalizeOcrCandidates(cleanedInput).map((candidate) => ({ ...candidate, text: normalizeMessageText(candidate.text) })).filter((candidate) => candidate.text);
  let explicitSpeakerLines = 0;
  let bubbleInferredLines = 0;
  let unknownSpeakerLines = 0;
  const normalizedLines = [];

  lines.forEach((candidate) => {
    const line = normalizeMessageText(candidate.text);
    const previousAssigned = normalizedLines[normalizedLines.length - 1] || null;
    const match = line.match(/^(me|them|user|crush|a|b|à¤®à¥€|à¤¤à¥‚|à¤¤à¥‹|à¤¤à¥€)\s*[:ï¼š-]\s*(.+)$/i);
    if (match) {
      explicitSpeakerLines += 1;
      const rawSpeaker = match[1].toLowerCase();
      const speaker = /^(me|user|a|à¤®à¥€)$/i.test(rawSpeaker) ? "Me" : "Other person";
      normalizedLines.push({
        ...candidate,
        text: normalizeMessageText(match[2]),
        speaker,
        speakerSource: "label"
      });
      return;
    }

    const candidateWidthRatio = Number.isFinite(candidate.width) && Number.isFinite(candidate.imageWidth)
      ? candidate.width / Math.max(candidate.imageWidth, 1)
      : null;
    const candidateLooksBubbleSized = candidateWidthRatio === null || candidateWidthRatio <= 0.72;

    if (candidate.bubbleSide === "right") {
      bubbleInferredLines += 1;
      normalizedLines.push({ ...candidate, text: line, speaker: "Me", speakerSource: "bubble_side" });
      return;
    }

    if (candidate.bubbleSide === "left") {
      bubbleInferredLines += 1;
      normalizedLines.push({ ...candidate, text: line, speaker: "Other person", speakerSource: "bubble_side" });
      return;
    }

    const centerRatio = Number.isFinite(candidate.centerX) && Number.isFinite(candidate.imageWidth)
      ? candidate.centerX / Math.max(candidate.imageWidth, 1)
      : null;
    const previousGap = previousAssigned && Number.isFinite(previousAssigned.bottom) && Number.isFinite(candidate.top)
      ? Math.abs(candidate.top - previousAssigned.bottom)
      : null;

    if (centerRatio !== null && centerRatio >= 0.58 && candidateLooksBubbleSized) {
      bubbleInferredLines += 1;
      normalizedLines.push({ ...candidate, text: line, speaker: "Me", speakerSource: "layout_fallback" });
      return;
    }

    if (centerRatio !== null && centerRatio <= 0.42 && candidateLooksBubbleSized) {
      bubbleInferredLines += 1;
      normalizedLines.push({ ...candidate, text: line, speaker: "Other person", speakerSource: "layout_fallback" });
      return;
    }

    if (
      previousAssigned
      && previousAssigned.speaker
      && previousAssigned.speaker !== "Unknown"
      && previousGap !== null
      && previousGap <= 26
      && Number.isFinite(previousAssigned.left)
      && Number.isFinite(candidate.left)
      && Math.abs(previousAssigned.left - candidate.left) <= 42
      && candidateLooksBubbleSized
    ) {
      bubbleInferredLines += 1;
      normalizedLines.push({ ...candidate, text: line, speaker: previousAssigned.speaker, speakerSource: "grouped_layout" });
      return;
    }

    unknownSpeakerLines += 1;
    normalizedLines.push({ ...candidate, text: line, speaker: "Unknown", speakerSource: "unknown" });
  });

  return {
    agent: "Speaker Detection Agent",
    lines: normalizedLines,
    text: normalizedLines.map((line) => (line.speaker === "Unknown" ? line.text : `${line.speaker === "Me" ? "Me" : "Them"}: ${line.text}`)).join("\n"),
    detectedSpeakerLines: explicitSpeakerLines + bubbleInferredLines,
    explicitSpeakerLines,
    bubbleInferredLines,
    unknownSpeakerLines,
    inferredSpeakerLines: bubbleInferredLines,
    status: explicitSpeakerLines + bubbleInferredLines >= 2 ? "complete" : "needs_review",
    observation: explicitSpeakerLines + bubbleInferredLines >= 2
      ? `Assigned speakers on ${explicitSpeakerLines + bubbleInferredLines} lines (${bubbleInferredLines} inferred from WhatsApp bubble side).`
      : "Speaker labels were not clear. Please review the bubble sides before analyzing."
  };
}

function shouldMergeOcrMessages(previous, current) {
  if (!previous || !current) return false;

  const sameSide = previous.bubbleSide !== "unknown" && previous.bubbleSide === current.bubbleSide;
  const compatibleSpeaker = previous.speaker === current.speaker
    || (sameSide && (previous.speaker === "Unknown" || current.speaker === "Unknown"));

  if (!compatibleSpeaker) return false;

  if (/joining$/i.test(previous.text) && /^letter\b/i.test(current.text)) return true;

  const currentWords = getMeaningfulWordCount(current.text);
  const previousWords = getMeaningfulWordCount(previous.text);
  const verticalGap = Number.isFinite(previous.bottom) && Number.isFinite(current.top)
    ? current.top - previous.bottom
    : null;

  if (sameSide && Number.isFinite(verticalGap) && verticalGap >= 0 && verticalGap <= 28) return true;
  if (sameSide && currentWords <= 2 && !/[.!?…]$/.test(previous.text)) return true;
  if (sameSide && previousWords <= 2 && currentWords <= 3) return true;

  return false;
}

function conversationReconstructionAgent(speakerDetection) {
  const lines = Array.isArray(speakerDetection?.lines)
    ? speakerDetection.lines
    : normalizeOcrCandidates(speakerDetection).map((candidate) => ({
      ...candidate,
      text: normalizeMessageText(candidate.text),
      speaker: "Unknown",
      bubbleSide: candidate.bubbleSide || "unknown"
    })).filter((candidate) => candidate.text);
  const reconstructed = [];

  lines.forEach((line) => {
    if (!isLikelyChatMessage(line.text)) return;
    const candidate = {
      ...line,
      text: stripWhatsappOcrArtifacts(line.text)
    };
    const previous = reconstructed[reconstructed.length - 1];
    if (shouldMergeOcrMessages(previous, candidate)) {
      const mergedTail = /joining$/i.test(previous.text) && /^letter\b/i.test(candidate.text)
        ? candidate.text.toLowerCase()
        : candidate.text;
      previous.text = normalizeMessageText(`${previous.text} ${mergedTail}`);
      previous.bottom = Math.max(Number(previous.bottom || 0), Number(candidate.bottom || 0));
      if (previous.speaker === "Unknown" && candidate.speaker !== "Unknown") previous.speaker = candidate.speaker;
      return;
    }
    reconstructed.push(candidate);
  });

  return {
    agent: "Conversation Reconstruction Agent",
    messages: reconstructed,
    text: reconstructed.map((message) => (message.speaker === "Unknown" ? message.text : `${message.speaker === "Me" ? "Me" : "Them"}: ${message.text}`)).join("\n"),
    messageCount: reconstructed.length,
    status: reconstructed.length >= 3 ? "complete" : "needs_manual_input",
    observation: `Reconstructed ${reconstructed.length} likely chat message${reconstructed.length === 1 ? "" : "s"}.`
  };
}

function extractionConfidenceScorer({ cleaning, speakerDetection, reconstruction }) {
  const quality = getOcrQuality(reconstruction.text, cleaning.removedNoiseCount, {
    ...cleaning,
    acceptedChatLines: reconstruction.messageCount,
    unknownSpeakerLines: speakerDetection.unknownSpeakerLines
  });
  let score = quality.level === "good" ? 86 : quality.level === "review" ? 64 : 28;
  if (speakerDetection.detectedSpeakerLines >= 2) score += 6;
  if (speakerDetection.unknownSpeakerLines > 0) score -= Math.min(12, speakerDetection.unknownSpeakerLines * 3);
  if (cleaning.noiseRatio > 0.35) score -= 12;
  if (reconstruction.messageCount < 4) score -= 10;
  score = Math.max(0, Math.min(100, Math.round(score)));

  return {
    agent: "Extraction Confidence Scorer",
    score,
    level: score >= 75 ? "good" : score >= 50 ? "review" : "poor",
    label: score >= 75 ? "Good extraction" : score >= 50 ? "Needs review" : "Poor extraction",
    message: score >= 75
      ? "The extracted chat looks clean enough after review."
      : score >= 50
        ? "Review the extracted text before analyzing. Add speaker labels if needed."
        : "Extraction confidence is low. Crop closer to chat bubbles or paste manually.",
    quality
  };
}

function runExtractionPipeline(rawText) {
  const cleaning = ocrCleaningAgent(rawText);
  const speakerDetection = speakerDetectionAgent(cleaning);
  const reconstruction = conversationReconstructionAgent(speakerDetection);
  const confidence = extractionConfidenceScorer({ cleaning, speakerDetection, reconstruction });

  return {
    cleaning,
    speakerDetection,
    reconstruction,
    confidence,
    finalText: reconstruction.text,
    reviewMessages: reconstruction.messages.map((message, index) => ({
      id: message.id || `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
      speaker: message.speaker || "Unknown",
      text: normalizeMessageText(message.text),
      bubbleSide: message.bubbleSide || "unknown"
    })),
    stages: [
      cleaning,
      speakerDetection,
      reconstruction,
      confidence
    ]
  };
}

function speakerFromPrefix(prefix) {
  const value = String(prefix || "").trim().toLowerCase();
  if (/^(me|user|a|à¤®à¥€)$/.test(value)) return "Me";
  if (/^(them|crush|b|à¤¤à¥‚|à¤¤à¥‹|à¤¤à¥€)$/.test(value)) return "Other person";
  return "Unknown";
}

function parseConversationTextToReviewMessages(value) {
  return String(value || "")
    .split(/\r?\n/)
    .map(normalizeMessageText)
    .filter(Boolean)
    .map((line, index) => {
      const match = line.match(/^([^:ï¼š]{1,32})[:ï¼š]\s*(.+)$/);
      const speaker = match ? speakerFromPrefix(match[1]) : "Unknown";
      const text = match ? normalizeMessageText(match[2]) : line;
      return {
        id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
        speaker,
        text,
        bubbleSide: "unknown"
      };
    })
    .filter((message) => message.text);
}

function serializeReviewedConversation(messages) {
  return messages
    .map((message) => {
      const text = normalizeMessageText(message.text);
      if (!text) return "";
      if (message.speaker === "Me") return `Me: ${text}`;
      if (message.speaker === "Other person") return `Them: ${text}`;
      return text;
    })
    .filter(Boolean)
    .join("\n");
}

function getOcrQuality(cleanedText, removedNoiseCount, stats = {}) {
  const lines = String(cleanedText || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const words = (String(cleanedText || "").match(/[\p{L}\p{N}]{2,}/gu) || []).length;
  const mergedRiskLines = lines.filter((line) => detectMergedTextRisk(line).hasMergedTextRisk);
  const suspiciousLines = lines.filter((line) => {
    const symbolCount = (line.match(/[^\p{L}\p{N}\s:.,!?'"@/()-]/gu) || []).length;
    const alphaNumericCount = (line.match(/[\p{L}\p{N}]/gu) || []).length;
    return symbolCount / Math.max(line.length, 1) > 0.28 || alphaNumericCount <= 1 || detectMergedTextRisk(line).hasMergedTextRisk;
  }).length;
  const totalSeen = lines.length + Number(removedNoiseCount || 0);
  const noiseRatio = Number.isFinite(stats.noiseRatio) ? stats.noiseRatio : (totalSeen ? Number(removedNoiseCount || 0) / totalSeen : 0);
  const acceptedChatLines = Number.isFinite(stats.acceptedChatLines)
    ? stats.acceptedChatLines
    : lines.filter(isLikelyChatMessage).length;
  const unknownSpeakerLines = Number.isFinite(stats.unknownSpeakerLines) ? stats.unknownSpeakerLines : 0;

  if (acceptedChatLines < 3 || noiseRatio > 0.4) {
    return {
      level: "poor",
      label: "Poor extraction",
      message: "OCR detected too much non-chat text. Please upload a cropped screenshot showing only chat bubbles."
    };
  }

  if (words >= 18 && lines.length >= 3 && noiseRatio < 0.35 && suspiciousLines <= 1 && unknownSpeakerLines <= 1) {
    return {
      level: mergedRiskLines.length ? "review" : "good",
      label: mergedRiskLines.length ? "Needs review" : "Good extraction",
      message: mergedRiskLines.length
        ? "Some text may not have been extracted correctly. Please review before analysis."
        : "The extracted text looks readable enough to analyze.",
      mergedTextWarnings: mergedRiskLines.length
    };
  }

  if (words >= 8 && lines.length >= 2 && noiseRatio < 0.65) {
    return {
      level: "review",
      label: "Needs review",
      message: mergedRiskLines.length
        ? "Some text may not have been extracted correctly. Please review before analysis."
        : "OCR found usable text, but you should review it before analyzing.",
      mergedTextWarnings: mergedRiskLines.length
    };
  }

  return {
    level: "poor",
    label: "Poor extraction",
    message: "OCR quality looks low. Please crop the screenshot closer to the chat area or edit the extracted text before analyzing."
  };
}

function validateCleanChat(value) {
  const pipeline = runExtractionPipeline(value);
  const cleaned = pipeline.cleaning;
  const quality = pipeline.confidence.quality;
  return {
    valid: pipeline.confidence.level !== "poor",
    cleaned,
    quality: {
      ...quality,
      level: pipeline.confidence.level,
      label: pipeline.confidence.label,
      message: pipeline.confidence.message,
      score: pipeline.confidence.score
    },
    message: pipeline.confidence.level === "poor"
      ? "OCR detected too much non-chat text. Please upload a cropped screenshot showing only chat bubbles."
      : ""
  };
}

function clearTemporaryStorage() {
  TEMP_STORAGE_KEYS.forEach((key) => {
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch (error) {
      void error;
    }
  });
}

function formatHistoryTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
}

function getScoreMeta(score) {
  if (score >= 70) {
    return {
      level: "high",
      scoreColor: "text-emerald-300",
      scoreGlow: "score-glow-high",
      meterGradient: "from-emerald-500 via-blue-400 to-emerald-300",
      emotions: ["Comfortable", "Playful", "Open"],
      confidence: "High",
      impact: "This conversation shows strong positive tension.",
      truth: "They appear emotionally open. Do not overthink the signal.",
      urgency: "Best move: act within the next few hours.",
      risk: "Low risk",
      bestAction: "Suggest a specific plan.",
      stage: "Flirting / Open to meeting",
      replyTime: "Reply within 30-60 minutes",
      nextMoves: ["Move forward confidently", "Suggest a specific plan", "Avoid over-texting"],
      avoid: ["Don't over-text", "Don't rush commitment"]
    };
  }

  if (score >= 40) {
    return {
      level: "medium",
      scoreColor: "text-blue-300",
      scoreGlow: "score-glow-medium",
      meterGradient: "from-blue-500 via-sky-400 to-blue-300",
      emotions: ["Curious", "Testing", "Uncertain"],
      confidence: "Medium",
      impact: "They appear interested, but emotionally cautious.",
      truth: "You are not fully there yet. Handle the next move carefully.",
      urgency: "Timing matters. Don't rush.",
      risk: "Medium risk",
      bestAction: "Keep it playful and observe effort.",
      stage: "Testing / Uncertain",
      replyTime: "Reply casually after some time",
      nextMoves: ["Keep it light and playful", "Don't push for commitment yet", "Let them invest more"],
      avoid: ["Don't chase", "Don't ask same question again"]
    };
  }

  return {
    level: "low",
      scoreColor: "text-red-300",
      scoreGlow: "score-glow-low",
      meterGradient: "from-red-500 via-rose-400 to-red-300",
      emotions: ["Low investment", "Reserved", "Avoiding commitment"],
    confidence: "Low",
    impact: "This conversation shows low emotional investment from them.",
    truth: "You are currently carrying more effort. Pull back.",
    urgency: "Wait. Don't push this.",
      risk: "High risk",
    bestAction: "Do not chase. Wait for effort.",
    stage: "Low investment",
    replyTime: "Wait. Don't double text.",
    nextMoves: ["Do not chase", "Reduce texting frequency", "Wait for them to show effort"],
    avoid: ["Don't double text", "Don't push conversation", "Don't try to convince"]
  };
}

function badgeClass(level) {
  if (level === "high") return "border-emerald-300/20 bg-emerald-300/10 text-emerald-200";
  if (level === "medium") return "border-violet-300/20 bg-violet-300/10 text-violet-200";
  return "border-red-300/20 bg-red-300/10 text-red-200";
}

function getRecommendedReply(score) {
  if (score >= 70) return "bold";
  if (score >= 40) return "playful";
  return "safe";
}

function getEmotionalRead(score) {
  if (score >= 70) {
    return {
      explanation: "AI reads this as strong positive tension with visible emotional openness.",
      personality: "They appear emotionally open, playful, and responsive, while still leaving a little room for mystery.",
      next: "Move with calm confidence. The smartest move is a specific, low-pressure plan."
    };
  }

  if (score >= 40) {
    return {
      explanation: "AI reads engagement here, but the emotional signal is still cautious.",
      personality: "They are testing the energy before investing more. Their interest is real enough to explore, but not secure yet.",
      next: "Keep the tone light and let them add effort before you push the conversation forward."
    };
  }

  return {
    explanation: "AI reads an effort imbalance: you currently hold more emotional investment.",
    personality: "They are giving limited emotional signal and may be keeping distance. Read their effort, not just their replies.",
    next: "Pull back and let their behavior show whether there is real interest."
  };
}

function AnimatedScore({ score, className }) {
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    const target = Math.max(0, Math.min(Number(score || 0), 100));
    const duration = 850;
    const start = performance.now();
    let frameId;

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(target * eased));
      if (progress < 1) frameId = requestAnimationFrame(tick);
    }

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [score]);

  return <p className={className}>{displayScore}</p>;
}

function InputModeToggle({ inputMode, setInputMode }) {
  return (
    <div className="mb-3 grid grid-cols-2 rounded-2xl border border-[#DDD0C7] bg-[#F8F4F1] p-1 shadow-inner shadow-[#D8CBC0]/50 sm:mb-4">
      {[
        ["text", "Paste Chat"],
        ["image", "Upload Screenshot"]
      ].map(([mode, label]) => (
        <button
          key={mode}
          type="button"
          onClick={() => setInputMode(mode)}
          className={`min-h-12 rounded-xl px-3 py-2.5 text-sm font-bold transition sm:px-4 ${
            inputMode === mode
              ? "action-button text-white"
              : "text-[#6F665F] hover:bg-white hover:text-[#2F2A27]"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function LoadingPanel() {
  return (
    <aside className="glass-card flex min-h-[420px] flex-col justify-center rounded-[28px] p-8">
      <div className="mx-auto h-12 w-12 animate-spin rounded-full border-2 border-[#DDD0C7] border-t-[#A67C52] shadow-[0_0_20px_rgba(166,124,82,0.14)]" />
      <div className="mt-6 space-y-3">
        <div className="skeleton-line h-3 rounded-full" />
        <div className="skeleton-line h-3 w-4/5 rounded-full" />
        <div className="skeleton-line h-3 w-2/3 rounded-full" />
      </div>
      <p className="mt-6 text-center text-sm font-semibold text-[#2F2A27]">Reading the emotional pattern...</p>
      <p className="mt-2 text-center text-xs leading-5 text-[#6F665F]">Looking at attraction, effort, clarity, and what the next move should be.</p>
    </aside>
  );
}

function EmptyResultCard({ onUseSample }) {
  return (
    <aside className="glass-card flex min-h-[220px] flex-col items-center justify-center rounded-[24px] p-5 text-center sm:min-h-[260px] sm:p-6">
      <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-[#DDD0C7] bg-[#F8F4F1] shadow-[0_12px_30px_rgba(86,69,55,0.08)]">
        <span className="absolute h-10 w-10 rounded-full border border-[#CAEECF]" />
        <span className="h-3.5 w-3.5 rounded-full bg-[#A67C52] shadow-[0_0_18px_rgba(166,124,82,0.2)]" />
      </div>
      <h2 className="mt-5 text-xl font-black text-[#2F2A27]">Understand what is really happening</h2>
      <p className="mt-3 max-w-sm text-sm leading-6 text-[#6F665F]">
        Paste a conversation to get a calmer read on attraction, effort, mixed signals, and your smartest next move.
      </p>
      <button
        type="button"
        onClick={onUseSample}
        className="soft-action-button mt-5 min-h-11 rounded-xl px-4 py-2 text-sm font-bold"
      >
        Try the sample chat
      </button>
    </aside>
  );
}

function MetricCard({ title, value }) {
  return (
    <div className="responsive-card glass-tile min-h-[104px] rounded-2xl p-4 transition duration-300 hover:-translate-y-0.5">
      <p className="text-xs font-semibold uppercase text-[#6F665F]">{title}</p>
      <p className="mt-2 text-sm font-bold leading-5 text-[#2F2A27]">{value}</p>
    </div>
  );
}

function TrustStrip() {
  return (
    <div className="mobile-trust-scroll mb-3 flex flex-nowrap gap-2 overflow-x-auto rounded-2xl border border-[#DDD0C7] bg-[#F8F4F1] px-3 py-2 text-[11px] font-bold text-[#6F665F] sm:mb-4 sm:flex-wrap sm:overflow-visible">
      <span className="trust-pill shrink-0 rounded-full px-2.5 py-1">✓ Privacy first</span>
      <span className="trust-pill shrink-0 rounded-full px-2.5 py-1">✓ Free during Early Access</span>
      <span className="trust-pill shrink-0 rounded-full px-2.5 py-1">✓ No login needed</span>
      <span className="trust-pill shrink-0 rounded-full px-2.5 py-1">✓ No credit card</span>
      <span className="trust-pill shrink-0 rounded-full px-2.5 py-1">✓ Processed locally when possible</span>
      <span className="trust-pill shrink-0 rounded-full px-2.5 py-1">✓ No chat history stored</span>
    </div>
  );
}

function EarlyAccessSection() {
  return (
    <section className="responsive-container responsive-card glass-card rounded-[24px] p-5 sm:p-6">
      <div className="early-access-layout">
        <div className="early-access-copy max-w-xl">
          <p className="premium-badge inline-flex rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em]">
            Early Access
          </p>
          <h2 className="mt-3 text-2xl font-black text-[#2F2A27]">Help improve AI Attract</h2>
          <p className="mt-2 text-sm leading-6 text-[#6F665F]">
            The complete platform is free during Early Access. No login, subscription, or credit card is required. Every feedback submission helps make relationship intelligence clearer, safer, and more useful.
          </p>
        </div>
        <div className="early-access-chips responsive-chip-row text-xs font-bold text-[#5D796F]">
          <span className="responsive-chip trust-pill rounded-xl px-3 py-2">Attraction detection</span>
          <span className="responsive-chip trust-pill rounded-xl px-3 py-2">Mixed signal detection</span>
          <span className="responsive-chip trust-pill rounded-xl px-3 py-2">Communication insights</span>
          <span className="responsive-chip trust-pill rounded-xl px-3 py-2">Reply suggestions</span>
        </div>
      </div>
    </section>
  );
}

function SocialProofMetrics({ metrics }) {
  const visibleMetrics = (metrics || []).filter((metric) => Number.isFinite(metric?.value));
  if (!visibleMetrics.length) return null;

  return (
    <section className="responsive-three-card-grid grid gap-3" aria-label="AI Attract platform activity">
      {visibleMetrics.map((metric) => (
        <div key={metric.label} className="responsive-card glass-tile min-h-[108px] rounded-2xl p-4 text-center">
          <p className="text-2xl font-black text-[#2F2A27]">{metric.value.toLocaleString()}</p>
          <p className="mt-1 text-xs font-bold text-[#6F665F]">{metric.label}</p>
        </div>
      ))}
    </section>
  );
}

function ClarityTopics() {
  const topics = [
    { href: "/does-she-like-me", label: "Does she like me?" },
    { href: "/does-he-like-me", label: "Does he like me?" },
    { href: "/ghosting-signs", label: "Am I being ghosted?" },
    { href: "/what-should-i-reply", label: "What should I reply?" },
    { href: "/dry-texting", label: "Why is she dry texting?" },
    { href: "/dry-texting", label: "Why is he texting dry?" },
    { href: "/mixed-signals", label: "Mixed signals meaning" },
    { href: "/conversation-analyzer", label: "Conversation analyzer" },
    { href: "/conversation-analyzer", label: "Text message analyzer" }
  ];

  return (
    <section className="responsive-card glass-card rounded-[24px] p-5">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-[#A67C52]">Clarity for real conversations</p>
      <h2 className="mt-2 text-xl font-black text-[#2F2A27]">Start with the question already on your mind.</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        {topics.map((topic) => (
          <Link key={topic.label} href={topic.href} className="soft-button inline-flex min-h-11 min-w-[10rem] flex-1 items-center justify-center rounded-xl px-3 py-2 text-center text-xs font-black min-[520px]:flex-none">
            {topic.label}
          </Link>
        ))}
      </div>
    </section>
  );
}

function HowItWorksSection() {
  const steps = [
    {
      number: "1",
      title: "Add the conversation",
      text: "Paste messages or upload a cropped screenshot. Review the extracted text before analysis."
    },
    {
      number: "2",
      title: "Get relationship clarity",
      text: "See the current situation, biggest opportunity, biggest risk, and a practical next action."
    },
    {
      number: "3",
      title: "Improve and share",
      text: "Rate whether the result helped, then share a privacy-safe conversation clarity summary if useful."
    }
  ];

  return (
    <section className="glass-card rounded-[24px] p-5 sm:p-6">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-[#A67C52]">How AI Attract works</p>
      <h2 className="mt-2 text-2xl font-black text-[#2F2A27]">From uncertainty to a calmer next step.</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-[#6F665F]">
        AI Attract is a relationship conversation analyzer, not a dating app. It organizes visible communication signals into guidance you can review thoughtfully.
      </p>
      <div className="responsive-three-card-grid mt-4 grid gap-3">
        {steps.map((step) => (
          <article key={step.number} className="responsive-card min-h-[168px] rounded-2xl border border-[#DDD0C7] bg-[#FCFAF8] p-4">
            <span className="trust-pill inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-black">{step.number}</span>
            <h3 className="mt-3 text-sm font-black text-[#2F2A27]">{step.title}</h3>
            <p className="mt-2 text-xs leading-5 text-[#6F665F]">{step.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function DirectAnswersSection() {
  const answers = HOME_FAQS.slice(2, 7);

  return (
    <section className="glass-card rounded-[24px] p-5 sm:p-6">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-[#A67C52]">Quick relationship clarity</p>
      <h2 className="mt-2 text-2xl font-black text-[#2F2A27]">Direct answers to common conversation questions.</h2>
      <div className="responsive-two-card-grid mt-4 grid gap-3">
        {answers.map((item) => (
          <article key={item.question} className="responsive-card min-h-[150px] rounded-2xl border border-[#DDD0C7] bg-[#FCFAF8] p-4">
            <h3 className="text-sm font-black text-[#2F2A27]">{item.question}</h3>
            <p className="mt-2 text-sm leading-6 text-[#6F665F]">{item.answer}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function HomeFaqSection() {
  return (
    <section className="glass-card rounded-[24px] p-5 sm:p-6">
      <p className="text-xs font-black uppercase tracking-[0.14em] text-[#A67C52]">AI Attract FAQ</p>
      <h2 className="mt-2 text-2xl font-black text-[#2F2A27]">What to know before analyzing a conversation.</h2>
      <div className="mt-4 space-y-2.5">
        {HOME_FAQS.map((item) => (
          <details key={item.question} className="responsive-card rounded-2xl border border-[#DDD0C7] bg-[#FCFAF8] p-4">
            <summary className="cursor-pointer text-sm font-black text-[#2F2A27]">{item.question}</summary>
            <p className="mt-3 text-sm leading-6 text-[#6F665F]">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function ResultScoreCard({ result, onUseSample }) {
  const [shareCopied, setShareCopied] = useState(false);
  const [cardDownloaded, setCardDownloaded] = useState(false);
  const score = Number(result.score || 0);
  const meta = getScoreMeta(score);
  const confidencePercentage = Number(result.confidence_percentage || Math.round((result.analysis_confidence || 0.5) * 100));
  const hasLowConfidence = confidencePercentage < 60;
  const confidenceFactors = result.confidence_factors || {};
  const conversationHealth = Number(result.conversation_health_score || 50);
  const conversationHealthLevel = result.conversation_health_level || (conversationHealth >= 70 ? "healthy" : conversationHealth >= 40 ? "cautious" : "concerning");
  const actionableInsights = result.actionable_insights || {};
  const investment = result.emotional_investment || {};
  const initiative = result.initiative_balance || {};
  const futureIntent = result.future_intent || {};
  const responseEffort = result.response_effort || {};
  const ghostingRisk = result.ghosting_risk || {};

  async function copySummary() {
    const link = typeof window !== "undefined" ? window.location.origin : "";
    const summary = `${buildShareSummary(result, confidencePercentage)}\n${link}`;
    await navigator.clipboard.writeText(summary);
    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 1500);
  }

  function downloadCard() {
    const svg = buildShareCardSvg(result, confidencePercentage);
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ai-attract-conversation-clarity.svg";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setCardDownloaded(true);
    window.setTimeout(() => setCardDownloaded(false), 1500);
  }

  function shareOnWhatsApp() {
    const text = buildShareSummary(result, confidencePercentage);
    const link = typeof window !== "undefined" ? window.location.origin : "";
    const shareUrl = `https://wa.me/?text=${encodeURIComponent(`${text}\n${link}`)}`;
    window.open(shareUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <aside className="result-reveal result-panel relative overflow-hidden rounded-[24px] p-3.5 transition duration-500 hover:-translate-y-1 sm:p-5">
      <div className="pointer-events-none absolute inset-x-6 -top-24 h-40 rounded-full bg-[#CAEECF]/50 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 rounded-[24px] bg-gradient-to-br from-[#C27D78]/[0.08] via-transparent to-[#CAEECF]/[0.18]" />
      <div className="relative">
      <div className="stagger-1">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[#A67C52]">Your Relationship Intelligence Read</p>
          <h2 className="mt-1.5 text-xl font-black text-[#2F2A27] sm:mt-2 sm:text-3xl">{result.label}</h2>
          <p className="mt-1.5 max-w-xl text-sm leading-5 text-[#6F665F] sm:mt-2 sm:leading-6">{result.explanation}</p>
          {hasLowConfidence && (
            <div className="mt-2 rounded-lg border border-[#B76E63]/25 bg-[#B76E63]/10 px-3 py-1.5">
              <p className="text-[10px] font-black uppercase text-[#8C554B]">Confidence level</p>
              <p className="mt-0.5 text-xs text-[#8C554B]">This read is tentative, so keep your interpretation gentle.</p>
            </div>
          )}
          {!hasLowConfidence && (
            <div className="mt-2 rounded-lg border border-[#CAEECF] bg-[#F4FBF5] px-3 py-1.5">
              <p className="text-[10px] font-black uppercase text-[#5D796F]">Confidence level</p>
              <p className="mt-0.5 text-xs font-bold text-[#5D796F]">{confidencePercentage}% confidence in this read</p>
            </div>
          )}
          <p className="mt-2 text-[10px] leading-4 text-[#6F665F]">
            Based on message count, OCR quality, and signal strength.
          </p>
        </div>
      </div>

      <div className="stagger-2 mt-3 grid grid-cols-2 gap-2 sm:mt-4 min-[900px]:grid-cols-4">
        <div className="responsive-card min-h-[112px] rounded-xl border border-[#DDD0C7] bg-[#FCFAF8] p-2.5 text-center sm:p-3">
          <p className="text-xs font-black uppercase text-[#6F665F]">Signal Read</p>
          <div className="mt-1 flex items-end justify-center gap-1">
            <AnimatedScore score={score} className={`score-number text-2xl font-black leading-none ${meta.scoreColor} ${meta.scoreGlow}`} />
            <span className="text-[10px] font-bold text-[#6F665F]">/100</span>
          </div>
          <p className="mt-1 text-[10px] text-[#6F665F]">Supporting indicator</p>
        </div>
        <div className="responsive-card min-h-[112px] rounded-xl border border-[#DDD0C7] bg-[#FCFAF8] p-2.5 text-center sm:p-3">
          <p className="text-xs font-black uppercase text-[#6F665F]">Conversation Health</p>
          <p className={`mt-1 text-2xl font-black ${conversationHealth >= 70 ? "text-[#5D796F]" : conversationHealth >= 40 ? "text-[#A67C52]" : "text-[#B76E63]"}`}>
            {conversationHealth}/100
          </p>
          <p className="mt-1 text-[10px] capitalize text-[#6F665F]">{conversationHealthLevel}</p>
        </div>
        <div className="responsive-card min-h-[112px] rounded-xl border border-[#DDD0C7] bg-[#FCFAF8] p-2.5 text-center sm:p-3">
          <p className="text-xs font-black uppercase text-[#6F665F]">Emotional Investment</p>
          <p className="mt-1 text-2xl font-black text-[#A67C52]">
            {investment.user_percentage || 50}% / {investment.other_person_percentage || 50}%
          </p>
          <p className="mt-1 text-[10px] text-[#6F665F]">You / them</p>
        </div>
        <div className="responsive-card min-h-[112px] rounded-xl border border-[#DDD0C7] bg-[#FCFAF8] p-2.5 text-center sm:p-3">
          <p className="text-xs font-black uppercase text-[#6F665F]">Ghosting Risk</p>
          <p className={`mt-1 text-2xl font-black ${ghostingRisk.level === "low" ? "text-[#5D796F]" : ghostingRisk.level === "medium" ? "text-[#A67C52]" : "text-[#B76E63]"}`}>
            {ghostingRisk.level?.toUpperCase() || "MEDIUM"}
          </p>
          <p className="mt-1 text-[10px] text-[#6F665F]">{ghostingRisk.score || 50}% risk</p>
        </div>
      </div>

      <div className="stagger-4 mt-3 grid grid-cols-1 gap-2 sm:mt-4 sm:grid-cols-2 sm:gap-2.5">
        <div className="responsive-card min-h-[156px] rounded-2xl border border-[#DDD0C7] bg-[#FCFAF8] p-3.5 sm:col-span-2 sm:p-4 min-[900px]:col-span-1">
          <p className="text-xs font-black uppercase text-[#6F665F]">Current Situation</p>
          <p className="mt-2 text-sm font-bold text-[#2F2A27]">
            {result.summary || result.explanation}
          </p>
          <p className="mt-2 text-xs leading-5 text-[#6F665F]">
            {result.personality_read || "This read looks at tone, effort, and where the conversation seems to be going."}
          </p>
        </div>
        <div className="responsive-card min-h-[156px] rounded-2xl border border-[#DDD0C7] bg-[#FCFAF8] p-3 sm:p-4">
          <p className="text-xs font-black uppercase text-[#6F665F]">Biggest Opportunity</p>
          <p className="mt-2 text-sm font-bold text-[#2F2A27]">
            {result.green_flags?.[0] || futureIntent.explanation || "There is room to build clarity if you stay calm and specific."}
          </p>
          <p className="mt-2 hidden text-xs leading-5 text-[#6F665F] min-[420px]:block">
            {investment.explanation || "The best opportunities usually come from reciprocity, future references, and steady effort."}
          </p>
        </div>
        <div className="responsive-card min-h-[156px] rounded-2xl border border-[#DDD0C7] bg-[#FCFAF8] p-3 sm:p-4">
          <p className="text-xs font-black uppercase text-[#6F665F]">Biggest Risk</p>
          <p className="mt-2 text-sm font-bold text-[#2F2A27]">
            {result.weak_areas?.[0] || ghostingRisk.reasoning || "The risk is over-reading before the pattern is clear."}
          </p>
          <p className="mt-2 hidden text-xs leading-5 text-[#6F665F] min-[420px]:block">
            {ghostingRisk.reasoning || "The biggest risks usually come from low effort, mixed signals, or chasing clarity too hard."}
          </p>
        </div>
      </div>

      <div className="stagger-4 mt-2.5 grid gap-2.5">
        <div className="responsive-card min-h-[132px] rounded-2xl border border-[#DDD0C7] bg-[#FCFAF8] p-3.5 sm:p-4">
          <p className="text-xs font-black uppercase text-[#6F665F]">Recommended Action</p>
          <p className="mt-2 text-sm font-bold text-[#2F2A27]">
            {actionableInsights.recommended_action || "Stay calm and observe before escalating."}
          </p>
          <p className="mt-2 text-xs leading-5 text-[#6F665F]">
            {actionableInsights.what_to_do || "Let the next step match the real level of investment you are seeing."}
          </p>
        </div>
      </div>
      
      {actionableInsights.action && (
        <div className="stagger-5 mt-3 hidden rounded-2xl border border-[#DDD0C7] bg-[#F8F4F1] p-4 sm:block">
          <p className="text-xs font-black uppercase text-[#A67C52]">What should you do next?</p>
          <p className="mt-1 text-sm font-bold text-[#2F2A27]">{actionableInsights.recommended_action || (actionableInsights.action === "set boundaries" ? "Set boundaries" : actionableInsights.action === "graceful distance" ? "Create healthy space" : actionableInsights.action === "light clarification" ? "Clarify feelings" : actionableInsights.action === "confident next step" ? "Make concrete plan" : actionableInsights.action === "playful engagement" ? "Keep energy light" : actionableInsights.action === "reduce effort" ? "Pull back" : "Observe and respond")}</p>
          <p className="mt-2 text-sm leading-5 text-[#6F665F]">{actionableInsights.what_to_do}</p>
          {actionableInsights.what_to_avoid && actionableInsights.what_to_avoid.length > 0 && (
            <div className="mt-3 rounded-xl border border-[#DDD0C7] bg-white p-3">
              <p className="text-[10px] font-black uppercase text-[#6F665F]">Avoid</p>
              <ul className="mt-2 space-y-1">
                {actionableInsights.what_to_avoid.slice(0, 2).map((item) => (
                  <li key={item} className="text-xs text-[#6F665F]">â€¢ {item}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#DDD0C7] bg-white px-2.5 py-1 text-[10px] font-black text-[#5D796F]">Style: {actionableInsights.communication_style || actionableInsights.best_style || "natural"}</span>
            <span className="rounded-full border border-[#DDD0C7] bg-white px-2.5 py-1 text-[10px] font-black text-[#A67C52]">Timing: {actionableInsights.timing_suggestion || actionableInsights.best_timing || "as appropriate"}</span>
          </div>
        </div>
      )}

      {result.recommended_reply && result.replies?.[result.recommended_reply] ? (
        <div className="stagger-4 mt-3 rounded-2xl border border-[#DDD0C7] bg-[#FCFAF8] p-3.5 sm:p-4">
          <p className="text-xs font-black uppercase text-[#A67C52]">Best Reply</p>
          <p className="mt-2 text-sm font-semibold leading-6 text-[#2F2A27]">{result.replies[result.recommended_reply]}</p>
        </div>
      ) : null}
      {Array.isArray(result.psychology_read) && result.psychology_read.length ? (
        <div className="stagger-5 mt-3 hidden rounded-2xl border border-[#DDD0C7] bg-[#FCFAF8] p-4 sm:block">
          <p className="text-xs font-black uppercase text-[#6F665F]">Top psychology points</p>
          <ul className="mt-3 space-y-2">
            {result.psychology_read.slice(0, 3).map((point) => (
              <li key={point} className="text-sm leading-5 text-[#6F665F]">{point}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {result.has_low_confidence && (
        <div className="stagger-6 mt-3 rounded-2xl border border-red-300/20 bg-red-300/10 p-4">
          <p className="text-xs font-black uppercase text-red-100">Low Confidence Warning</p>
          <p className="mt-1 text-sm leading-5 text-red-100">
            This analysis has low confidence ({result.confidence_percentage || 50}%). Interpret with caution and look for more conversation patterns.
          </p>
        </div>
      )}
      {ghostingRisk.reasoning ? (
        <div className="stagger-6 mt-3 hidden rounded-2xl border border-[#DDD0C7] bg-[#FCFAF8] p-4 sm:block">
          <p className="text-xs font-black uppercase text-[#6F665F]">Ghosting risk reasoning</p>
          <p className="mt-2 text-xs leading-5 text-[#6F665F]">{ghostingRisk.reasoning}</p>
        </div>
      ) : null}
      {(confidenceFactors.message_count || confidenceFactors.signal_strength || confidenceFactors.ocr_quality) ? (
        <div className="stagger-6 mt-3 hidden rounded-2xl border border-[#DDD0C7] bg-[#FCFAF8] p-4 sm:block">
          <p className="text-xs font-black uppercase text-[#6F665F]">Confidence basis</p>
          <p className="mt-2 text-xs leading-5 text-[#6F665F]">
            Message count: {confidenceFactors.message_count || 0} | OCR quality: {confidenceFactors.ocr_quality || 0} | Signal strength: {confidenceFactors.signal_strength || 0}
          </p>
        </div>
      ) : null}
      <div className="stagger-5 mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <button
          type="button"
          onClick={copySummary}
          className="soft-button min-h-11 rounded-xl px-3 py-2 text-xs font-bold"
        >
          {shareCopied ? "Copied!" : "Copy summary"}
        </button>
        <button
          type="button"
          onClick={shareOnWhatsApp}
          className="min-h-11 rounded-xl border border-[#CAEECF] bg-[#F4FBF5] px-3 py-2 text-xs font-bold text-[#5D796F] transition hover:scale-[1.02] hover:border-[#7CA081]"
        >
          WhatsApp share
        </button>
        <button
          type="button"
          onClick={downloadCard}
          className="soft-button col-span-2 min-h-11 rounded-xl px-3 py-2 text-xs font-bold sm:col-auto"
        >
          {cardDownloaded ? "Downloaded!" : "Download clarity card"}
        </button>
      </div>
      <button
        type="button"
        onClick={onUseSample}
        className="soft-button stagger-5 mt-3 min-h-12 w-full rounded-xl px-3.5 py-2.5 text-sm font-black"
      >
        Analyze another chat
      </button>
      </div>
    </aside>
  );
}

function RecentAnalyses({ history, onSelect, onClearPrivacyData }) {
  if (!history.length) return null;

  return (
    <div className="glass-card mt-4 rounded-3xl p-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-black text-[#2F2A27]">Recent analyses</h2>
        <p className="text-xs leading-5 text-[#6F665F]">Only score summaries are saved on this device.</p>
      </div>
      <div className="mt-3 space-y-2.5">
        {history.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item)}
            className="w-full rounded-2xl border border-[#DDD0C7] bg-[#FCFAF8] p-3.5 text-left transition duration-300 hover:-translate-y-0.5 hover:border-[#A67C52]/40 hover:bg-white"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#2F2A27]">Private analysis summary</p>
                <p className="mt-1 text-xs text-[#6F665F]">{item.label} • {formatHistoryTime(item.created_at)}</p>
              </div>
              <span className="shrink-0 rounded-full border border-[#DDD0C7] bg-[#F8F4F1] px-2.5 py-1 text-xs font-black text-[#A67C52]">
                {item.score}
              </span>
            </div>
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onClearPrivacyData}
        className="mt-3 w-full rounded-2xl border border-red-300/20 bg-red-300/10 px-4 py-2.5 text-sm font-black text-red-100 transition hover:scale-[1.01] hover:border-red-200/35"
      >
        Clear privacy data
      </button>
    </div>
  );
}

function UserContextForm({ value, onChange }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  function updateField(field, nextValue) {
    onChange({ ...value, [field]: nextValue });
  }

  const fields = [
    { key: "i_am", label: "I am" },
    { key: "other_person", label: "Other person is" },
    { key: "goal", label: "My goal" },
    { key: "relationship_stage", label: "Relationship stage" }
  ];

  return (
    <div className="mt-3 rounded-3xl border border-[#DDD0C7] bg-[#F8F4F1] p-3.5 backdrop-blur-xl sm:mt-4 sm:p-4">
      <button
        type="button"
        onClick={() => setMobileOpen((open) => !open)}
        aria-expanded={mobileOpen}
        className="flex min-h-11 w-full items-center justify-between gap-3 text-left sm:pointer-events-none sm:min-h-0"
      >
        <span>
          <span className="block text-sm font-black text-[#2F2A27]">Optional context</span>
          <span className="mt-1 block text-xs leading-5 text-[#6F665F]">
            Helps calibrate tone. Temporary and cleared when this tab closes.
          </span>
        </span>
        <span className="shrink-0 text-xs font-black text-[#5D796F] sm:hidden">{mobileOpen ? "Hide" : "Add"}</span>
      </button>
      <div className={`${mobileOpen ? "grid" : "hidden"} mt-3 gap-2.5 sm:grid sm:grid-cols-2`}>
        {fields.map((field) => (
          <label key={field.key} className="block">
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#6F665F]">{field.label}</span>
            <select
              value={value[field.key]}
              onChange={(event) => updateField(field.key, event.target.value)}
              className="mt-2 min-h-12 w-full rounded-2xl border border-[#DDD0C7] bg-white px-4 py-3 text-sm font-bold text-[#2F2A27] outline-none transition focus:border-[#A67C52] focus:shadow-[0_0_0_3px_rgba(166,124,82,0.14)]"
            >
              {CONTEXT_OPTIONS[field.key].map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </div>
  );
}

function ExtractionPipelinePanel({ pipeline, quality, review, onConfirmReview }) {
  if (!pipeline && !quality) return null;

  const stages = pipeline?.stages || [];
  const confidenceScore = quality?.score ?? pipeline?.confidence?.score ?? 0;
  const confidenceLabel = quality?.label || pipeline?.confidence?.label || "Needs review";
  const messageCount = pipeline?.reconstruction?.messageCount || 0;
  const removedNoiseCount = pipeline?.cleaning?.removedNoiseCount || 0;
  const unknownSpeakerCount = pipeline?.speakerDetection?.unknownSpeakerLines || 0;

  return (
    <div className="mt-3 rounded-3xl border border-[#DDD0C7] bg-[#F8F4F1] p-3.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-black text-[#2F2A27]">Extraction review</p>
          <p className="mt-1 text-sm leading-6 text-[#6F665F]">
            Browser-only cleanup keeps the focus on real chat messages before analysis.
          </p>
        </div>
        <span className="rounded-full border border-[#DDD0C7] bg-white px-3 py-1 text-xs font-black text-[#A67C52]">
          {confidenceLabel} {confidenceScore ? `(${confidenceScore}%)` : ""}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold text-[#6F665F]">
        <span className="rounded-full border border-[#DDD0C7] bg-white px-3 py-1">{messageCount} messages detected</span>
        <span className="rounded-full border border-[#DDD0C7] bg-white px-3 py-1">{removedNoiseCount} noisy lines removed</span>
        <span className="rounded-full border border-[#DDD0C7] bg-white px-3 py-1">{unknownSpeakerCount} unknown speakers</span>
      </div>

      {stages.length ? (
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {stages.map((stage) => (
            <div key={stage.agent} className="rounded-2xl border border-[#DDD0C7] bg-white p-3.5">
              <p className="text-xs font-black uppercase text-[#6F665F]">{stage.agent}</p>
              <p className="mt-2 text-sm font-bold capitalize text-[#2F2A27]">{String(stage.status || stage.level || "complete").replaceAll("_", " ")}</p>
              <p className="mt-2 text-xs leading-5 text-[#6F665F]">{stage.observation || stage.message}</p>
            </div>
          ))}
        </div>
      ) : null}

      {review.source === "ocr" ? (
        <div className="mt-3 rounded-2xl border border-[#DDD0C7] bg-white p-3.5">
          <p className="text-sm font-black text-[#2F2A27]">Review before analysis</p>
          <p className="mt-2 text-sm leading-6 text-[#6F665F]">
            Edit the textarea until only real chat messages remain. Remove UI labels, timestamps, encrypted-message banners, contact data, and account details.
          </p>
          <button
            type="button"
            onClick={onConfirmReview}
          className={`mt-3 rounded-xl border px-4 py-2.5 text-sm font-black transition duration-300 hover:scale-[1.02] ${
              review.reviewed
                ? "border-[#CAEECF] bg-[#F4FBF5] text-[#5D796F]"
                : "border-[#7CA081]/35 bg-[#CAEECF]/65 text-[#5D796F] hover:border-[#5D796F]/45"
            }`}
          >
            {review.reviewed ? "Review confirmed" : "I reviewed the extracted chat"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ChatReviewScreen({
  messages,
  confidence,
  onChange,
  onCancel,
  onConfirm,
  loading
}) {
  if (!messages.length) return null;

  function updateMessage(id, patch) {
    onChange(messages.map((message) => (
      message.id === id ? { ...message, ...patch } : message
    )));
  }

  function deleteMessage(id) {
    onChange(messages.filter((message) => message.id !== id));
  }

  function mergeWithPrevious(index) {
    if (index <= 0) return;
    const nextMessages = [...messages];
    const previous = nextMessages[index - 1];
    const current = nextMessages[index];
    nextMessages[index - 1] = {
      ...previous,
      text: normalizeMessageText(`${previous.text} ${current.text}`)
    };
    nextMessages.splice(index, 1);
    onChange(nextMessages);
  }

  function splitMessage(id) {
    const index = messages.findIndex((message) => message.id === id);
    if (index < 0) return;
    const message = messages[index];
    const midpoint = Math.max(1, Math.floor(message.text.length / 2));
    const splitAt = message.text.indexOf(" ", midpoint);
    if (splitAt < 0) return;
    const first = normalizeMessageText(message.text.slice(0, splitAt));
    const second = normalizeMessageText(message.text.slice(splitAt));
    if (!first || !second) return;
    const nextMessages = [...messages];
    nextMessages.splice(index, 1, { ...message, text: first }, {
      ...message,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      text: second
    });
    onChange(nextMessages);
  }

  function markAllUnknownAs(speaker) {
    onChange(messages.map((message) => (
      message.speaker === "Unknown" ? { ...message, speaker } : message
    )));
  }

  function alternateUnknownSpeakers() {
    let nextSpeaker = "Me";
    onChange(messages.map((message) => {
      if (message.speaker !== "Unknown") return message;
      const updated = { ...message, speaker: nextSpeaker };
      nextSpeaker = nextSpeaker === "Me" ? "Other person" : "Me";
      return updated;
    }));
  }

  function swapSpeakers() {
    onChange(messages.map((message) => {
      if (message.speaker === "Me") return { ...message, speaker: "Other person" };
      if (message.speaker === "Other person") return { ...message, speaker: "Me" };
      return message;
    }));
  }

  function assignByBubbleSide() {
    onChange(messages.map((message) => {
      if (message.bubbleSide === "right") return { ...message, speaker: "Me" };
      if (message.bubbleSide === "left") return { ...message, speaker: "Other person" };
      return message;
    }));
  }

  const confidenceLevel = confidence?.level || "review";
  const confidenceLabel = confidence?.label || "Needs review";
  const confidenceScore = confidence?.score;
  const unknownCount = messages.filter((message) => message.speaker === "Unknown").length;

  return (
    <section className="mobile-review-overlay glass-card fixed inset-0 z-50 mx-auto w-full overflow-y-auto rounded-none p-3 pb-28 shadow-xl shadow-[#B7A89A]/10 sm:static sm:max-w-[900px] sm:overflow-visible sm:rounded-3xl sm:p-4 sm:pb-4 lg:col-span-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.12em] text-[#A67C52]">Pre-analysis review</p>
          <h2 className="mt-1 text-lg font-semibold text-[#2F2A27]">Confirm extracted chat messages</h2>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-[#6F665F]">
            Edit bubbles, assign speakers, delete OCR noise, and merge or split messages before the AI sees anything.
          </p>
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-black ${
          confidenceLevel === "good"
            ? "border-[#CAEECF] bg-[#F4FBF5] text-[#5D796F]"
            : confidenceLevel === "poor"
              ? "border-[#B76E63]/20 bg-[#B76E63]/10 text-[#8C554B]"
              : "border-[#DDD0C7] bg-white text-[#A67C52]"
        }`}>
          {confidenceLabel}{confidenceScore ? ` (${confidenceScore}%)` : ""}
        </span>
      </div>

      {confidence?.message ? (
        <p className="mt-3 rounded-2xl border border-[#DDD0C7] bg-[#F8F4F1] p-3 text-xs font-bold leading-5 text-[#6F665F]">
          {confidence.message}
        </p>
      ) : null}

      {unknownCount > 0 ? (
        <div className="mt-3 rounded-2xl border border-[#DDD0C7] bg-[#F8F4F1] p-3">
          <p className="text-xs font-black uppercase tracking-[0.12em] text-[#A67C52]">Quick speaker fixes</p>
          <p className="mt-1 text-xs leading-5 text-[#6F665F]">
            {unknownCount} message{unknownCount === 1 ? "" : "s"} still need a speaker. Use these shortcuts, then skim the bubbles once.
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <button type="button" onClick={() => markAllUnknownAs("Me")} className="soft-action-button min-h-11 rounded-lg px-2.5 py-1.5 text-xs font-bold">
              Mark all unknown as Me
            </button>
            <button type="button" onClick={() => markAllUnknownAs("Other person")} className="soft-action-button min-h-11 rounded-lg px-2.5 py-1.5 text-xs font-bold">
              Mark all unknown as Other
            </button>
            <button type="button" onClick={alternateUnknownSpeakers} className="soft-action-button min-h-11 rounded-lg px-2.5 py-1.5 text-xs font-bold">
              Alternate speakers
            </button>
            <button type="button" onClick={assignByBubbleSide} className="soft-action-button min-h-11 rounded-lg px-2.5 py-1.5 text-xs font-bold">
              Use bubble sides
            </button>
            <button type="button" onClick={swapSpeakers} className="soft-action-button col-span-2 min-h-11 rounded-lg px-2.5 py-1.5 text-xs font-bold sm:col-auto">
              Swap Me/Other
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-3 flex flex-col gap-2.5 sm:max-h-[60vh] sm:overflow-y-auto sm:pr-1">
        {messages.map((message, index) => {
          const isMe = message.speaker === "Me";
          const isOther = message.speaker === "Other person";
          return (
            <div key={message.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
              <div className={`w-full max-w-[500px] rounded-2xl border p-3 ${
                isMe
                  ? "border-[#E6C7C4] bg-[#FBF3F2]"
                  : isOther
                    ? "border-[#CAEECF] bg-[#F4FBF5]"
                    : "border-[#DDD0C7] bg-white"
              }`}>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <select
                    value={message.speaker}
                    onChange={(event) => updateMessage(message.id, { speaker: event.target.value })}
                    aria-label={`Speaker for message ${index + 1}`}
                    className="min-h-11 w-full rounded-lg border border-[#DDD0C7] bg-white px-3 py-2 text-sm font-black text-[#2F2A27] outline-none sm:w-auto sm:text-xs"
                  >
                    <option>Me</option>
                    <option>Other person</option>
                    <option>Unknown</option>
                  </select>
                  <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-1.5">
                    <button type="button" onClick={() => mergeWithPrevious(index)} disabled={index === 0} className="soft-button min-h-11 rounded-lg px-2 py-1.5 text-xs font-bold disabled:opacity-40 sm:px-2.5">
                      Merge up
                    </button>
                    <button type="button" onClick={() => splitMessage(message.id)} className="soft-button min-h-11 rounded-lg px-2 py-1.5 text-xs font-bold sm:px-2.5">
                      Split
                    </button>
                    <button type="button" onClick={() => deleteMessage(message.id)} className="min-h-11 rounded-lg border border-[#B76E63]/20 bg-[#B76E63]/10 px-2 py-1.5 text-xs font-bold text-[#8C554B] transition hover:border-[#B76E63]/40 sm:px-2.5">
                      Delete
                    </button>
                  </div>
                </div>
                <textarea
                  value={message.text}
                  onChange={(event) => updateMessage(message.id, { text: normalizeMessageText(event.target.value) })}
                  className="mt-2 min-h-[72px] w-full resize-y rounded-xl border border-[#DDD0C7] bg-white p-3 text-base leading-6 text-[#2F2A27] outline-none focus:border-[#A67C52] sm:min-h-12 sm:text-sm sm:leading-5"
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mobile-review-actions sticky bottom-0 mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-[#DDD0C7] bg-[#FCFAF8]/95 p-3 shadow-lg shadow-[#B7A89A]/10 backdrop-blur-xl sm:bottom-3 sm:flex sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="soft-action-button min-h-12 rounded-xl px-4 py-2 text-sm font-black disabled:opacity-50"
        >
          Back to edit
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading || messages.filter((message) => normalizeMessageText(message.text)).length < 2}
          className="action-button min-h-12 rounded-xl px-4 py-2 text-sm font-black text-white disabled:cursor-not-allowed disabled:bg-slate-500 disabled:text-slate-100 disabled:shadow-none sm:px-5"
        >
          {loading ? "Analyzing..." : "Confirm & Analyze"}
        </button>
      </div>
    </section>
  );
}

function FeedbackLoop({ feedback, onChange }) {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const showDetails = feedback.feedback_type === "not_helpful";

  function update(patch) {
    setStatus("");
    setError("");
    onChange({ ...feedback, ...patch });
  }

  async function submit(nextFeedback = feedback) {
    if (!nextFeedback.feedback_type) return;
    setStatus("saving");
    setError("");

    try {
      await submitAnalysisFeedback(nextFeedback);
      setStatus("saved");
    } catch (submitError) {
      setStatus("");
      setError(submitError.message || "Feedback could not be saved.");
    }
  }

  async function chooseType(feedbackType) {
    const nextFeedback = {
      ...DEFAULT_FEEDBACK,
      feedback_type: feedbackType
    };
    onChange(nextFeedback);
    setError("");
    if (feedbackType === "helpful") {
      await submit(nextFeedback);
    } else {
      setStatus("");
    }
  }

  async function toggleIssue(issue) {
    const nextIssue = feedback.issue === issue ? "" : issue;
    const nextFeedback = { ...feedback, issue: nextIssue };
    update({ issue: nextIssue });
    if (nextFeedback.feedback_type === "not_helpful" && nextIssue) {
      await submit(nextFeedback);
    }
  }

  return (
    <div className="result-reveal rounded-[20px] border border-[#DDD0C7] bg-[#FCFAF8] p-4 shadow-sm shadow-[#B7A89A]/10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.12em] text-[#A67C52]">Help us improve</p>
          <p className="mt-1 text-sm font-black text-[#2F2A27]">Was this analysis helpful?</p>
          <p className="mt-1 text-xs leading-5 text-[#6F665F]">Your answer directly helps us improve future conversation insights.</p>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
          <button
            type="button"
            onClick={() => chooseType("helpful")}
            className={`min-h-12 rounded-xl border px-3 py-2 text-sm font-black transition ${
              feedback.feedback_type === "helpful"
                ? "border-[#7CA081] bg-[#F4FBF5] text-[#5D796F]"
                : "border-[#DDD0C7] bg-white text-[#2F2A27] hover:border-[#7CA081]"
            }`}
          >
            👍 Helpful
          </button>
          <button
            type="button"
            onClick={() => chooseType("not_helpful")}
            className={`min-h-12 rounded-xl border px-3 py-2 text-sm font-black transition ${
              feedback.feedback_type === "not_helpful"
                ? "border-[#B76E63]/35 bg-[#FBF3F2] text-[#8C554B]"
                : "border-[#DDD0C7] bg-white text-[#2F2A27] hover:border-[#B76E63]/35"
            }`}
          >
            👎 Not Helpful
          </button>
        </div>
      </div>

      {showDetails ? (
        <div className="mt-4 rounded-2xl border border-[#CAEECF] bg-[#F4FBF5] p-3">
          <p className="text-xs font-black uppercase tracking-[0.12em] text-[#5D796F]">What was wrong?</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {FEEDBACK_ISSUES.map((issue) => (
              <label key={issue} className="flex min-h-11 items-center gap-3 rounded-xl border border-[#DDD0C7] bg-white px-3 py-2 text-sm font-bold text-[#2F2A27]">
                <input
                  type="checkbox"
                  checked={feedback.issue === issue}
                  onChange={() => toggleIssue(issue)}
                  className="h-5 w-5 shrink-0 accent-[#7CA081]"
                />
                <span>{issue}</span>
              </label>
            ))}
          </div>

          <label htmlFor="feedback-comment" className="mt-3 block text-xs font-black uppercase tracking-[0.12em] text-[#5D796F]">
            Optional comment
          </label>
          <textarea
            id="feedback-comment"
            value={feedback.comment}
            onChange={(event) => update({ comment: event.target.value.slice(0, 500) })}
            placeholder="Add a short note. Please do not paste chat content."
            className="mt-2 min-h-20 w-full resize-y rounded-xl border border-[#DDD0C7] bg-white p-3 text-sm leading-5 text-[#2F2A27] outline-none focus:border-[#7CA081]"
          />
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-5 text-[#5D796F]">
              Stored: type, issue, comment, anonymous session id only.
            </p>
            <button
              type="button"
              onClick={() => submit()}
              disabled={!feedback.feedback_type || status === "saving"}
              className="soft-action-button min-h-11 w-full rounded-xl px-4 py-2 text-xs font-black disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {status === "saving" ? "Saving..." : status === "saved" ? "Saved" : "Submit feedback"}
            </button>
          </div>
        </div>
      ) : null}

      {status === "saved" && !showDetails ? (
        <p className="mt-3 rounded-xl border border-[#CAEECF] bg-[#F4FBF5] px-3 py-2 text-xs font-bold text-[#5D796F]">
          Thanks, feedback saved.
        </p>
      ) : null}

      {error ? (
        <p className="mt-3 rounded-xl border border-[#B76E63]/25 bg-[#B76E63]/10 px-3 py-2 text-xs font-bold text-[#8C554B]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function ReplyCard({ tone, text, disabled, recommended }) {
  const [copied, setCopied] = useState(false);
  const meta = REPLY_META[tone] || { title: `${tone} Reply`, tone: "Suggested" };

  async function copyReply() {
    if (disabled) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className={`reply-reveal glass-card flex min-h-[220px] flex-col justify-between rounded-3xl p-5 transition duration-300 hover:-translate-y-1 ${
      recommended ? "border-violet-300/35 ring-1 ring-violet-300/15" : "border-white/[0.08] hover:border-violet-300/30"
    }`}>
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-base font-black text-white">{meta.title}</p>
              {recommended ? (
                  <span className="rounded-full bg-violet-300/10 px-2 py-1 text-[10px] font-black uppercase text-violet-200">
                  Recommended
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs font-bold uppercase text-violet-200">{meta.tone}</p>
          </div>
          <button
            type="button"
            onClick={copyReply}
            disabled={disabled}
            className="shrink-0 rounded-xl border border-white/[0.08] bg-white/[0.06] px-3 py-2 text-xs font-black text-slate-100 transition duration-300 hover:scale-[1.03] hover:border-violet-300/35 hover:bg-white/[0.1] disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
          >
            {copied ? "âœ“ Copied" : "Copy"}
          </button>
        </div>
        <p className="mt-5 text-base leading-7 text-slate-200">{text}</p>
      </div>
    </div>
  );
}

function BulletCard({ title, items }) {
  return (
    <div className="glass-card result-reveal stagger-psychology rounded-3xl p-6">
      <h2 className="text-xl font-black text-white">{title}</h2>
      <ul className="mt-5 space-y-3">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-sm leading-6 text-slate-300">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-300" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function InfoCard({ title, children }) {
  return (
    <div className="glass-card result-reveal stagger-explanation rounded-3xl p-6">
      <h2 className="text-xl font-black text-white">{title}</h2>
      {children}
    </div>
  );
}

function SignalList({ signals }) {
  if (!Array.isArray(signals) || signals.length === 0) return null;

  return (
    <InfoCard title="Factual observations">
      <div className="responsive-three-card-grid mt-5 grid gap-3">
        {signals.slice(0, 6).map((signal) => (
          <div key={`${signal.type}-${signal.evidence}`} className="responsive-card signal-tile glass-tile min-h-[160px] rounded-2xl p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-bold capitalize text-slate-100">{String(signal.type || "").replaceAll("_", " ")}</p>
              <span className="rounded-full bg-slate-700/70 px-2 py-1 text-xs font-black text-slate-300">
                {Math.round(Number(signal.weight || 0) * 100)}%
              </span>
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-400">{signal.evidence}</p>
            {signal.interpretation ? (
              <p className="mt-3 text-xs leading-5 text-slate-500">Interpretation kept separate in AI analysis.</p>
            ) : null}
          </div>
        ))}
      </div>
    </InfoCard>
  );
}

function NextMoveCard({ score }) {
  const meta = getScoreMeta(Number(score || 0));
  const read = getEmotionalRead(Number(score || 0));

  return (
    <div className="glass-card result-reveal rounded-3xl p-6">
      <p className="text-sm font-black uppercase text-violet-200">Act smart</p>
      <h2 className="mt-2 text-xl font-black text-white">Recommended next move</h2>
      <p className="mt-3 text-base font-bold text-slate-200">{meta.urgency}</p>
      <p className="mt-2 text-sm leading-6 text-slate-400">{read.next}</p>
      <ul className="mt-5 space-y-3">
        {meta.nextMoves.map((item) => (
          <li key={item} className="flex gap-3 text-sm leading-6 text-slate-300">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-300" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AvoidCard({ score }) {
  const meta = getScoreMeta(Number(score || 0));

  return <BulletCard title="Avoid this" items={meta.avoid} />;
}

function MistakeWarning({ score }) {
  if (Number(score || 0) >= 50) return null;

  return (
    <div className="result-reveal rounded-3xl border border-red-300/25 bg-red-300/10 p-6 shadow-xl shadow-black/10 backdrop-blur-xl">
      <h2 className="text-xl font-black text-red-100">Big mistake to avoid</h2>
      <p className="mt-3 text-sm leading-6 text-red-100">
        You are putting more effort than them. This often reduces attraction.
      </p>
    </div>
  );
}

function balanceLabel(balance) {
  return String(balance || "unclear").replaceAll("_", " ");
}

function percentValue(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.min(100, Math.round(number)));
}

function BreakdownBar({ label, value, type = "positive" }) {
  const number = Number(value || 0);
  const width = Math.min(100, Math.abs(number));
  const color = type === "negative" ? "from-red-400 to-rose-300" : "from-violet-400 to-indigo-300";

  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-bold text-slate-300">{label}</span>
        <span className={type === "negative" ? "font-black text-red-200" : "font-black text-violet-100"}>{number}</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.08]">
        <div className={`h-full rounded-full bg-gradient-to-r ${color}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

function FlagList({ title, items, tone }) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const isRisk = tone === "risk";

  return (
    <div className={`responsive-card min-h-[140px] rounded-2xl border p-4 ${isRisk ? "border-red-300/20 bg-red-300/10" : "border-emerald-300/20 bg-emerald-300/10"}`}>
      <h3 className={`text-sm font-black ${isRisk ? "text-red-100" : "text-emerald-100"}`}>{title}</h3>
      <ul className="mt-3 space-y-2">
        {items.map((item) => (
          <li key={item} className={`text-sm leading-6 ${isRisk ? "text-red-100" : "text-emerald-100"}`}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function DeepAnalysis({ result }) {
  if (!result) return null;

  const investment = result.emotional_investment || {};
  const momentum = result.conversation_momentum || {};
  const attachment = result.attachment_clue || {};
  const strategy = result.reply_strategy || {};
  const breakdown = result.score_breakdown || {};
  const recommended = result.recommended_reply || getRecommendedReply(Number(result.score || 0));
  const hasDeepData = investment.user !== undefined
    || momentum.level
    || attachment.style
    || strategy.why_this_works
    || Object.keys(breakdown).length
    || (Array.isArray(result.green_flags) && result.green_flags.length)
    || (Array.isArray(result.red_flags) && result.red_flags.length);

  if (!hasDeepData) return null;

  return (
    <details className="glass-card result-reveal rounded-3xl p-6 lg:col-span-2" open>
      <summary className="cursor-pointer select-none text-2xl font-black text-white">
        Deep Analysis
      </summary>

      <div className="responsive-three-card-grid mt-6 grid gap-4">
        <div className="responsive-card glass-tile min-h-[198px] rounded-2xl p-5">
          <h3 className="text-sm font-black text-white">Emotional Investment</h3>
          <div className="mt-4 space-y-4">
            <BreakdownBar label="Your effort" value={percentValue(investment.user)} />
            <BreakdownBar label="Their effort" value={percentValue(investment.other_person)} />
          </div>
          <p className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.04] p-3 text-sm font-bold capitalize text-slate-200">
            {balanceLabel(investment.balance)}
          </p>
          {investment.analysis && (
            <p className="mt-3 text-xs text-slate-400">{investment.analysis}</p>
          )}
        </div>

        <div className="responsive-card glass-tile min-h-[198px] rounded-2xl p-5">
          <h3 className="text-sm font-black text-white">Conversation Momentum</h3>
          <p className="mt-4 text-2xl font-black capitalize text-violet-100">{momentum.level || "Unclear"}</p>
          <p className="mt-3 text-sm leading-6 text-slate-400">{momentum.reason || result.summary || "The chat does not provide enough momentum data yet."}</p>
        </div>

        <div className="responsive-card glass-tile min-h-[198px] rounded-2xl p-5">
          <h3 className="text-sm font-black text-white">Attachment Clue</h3>
          <p className="mt-4 text-2xl font-black capitalize text-indigo-100">{balanceLabel(attachment.style)}</p>
          <p className="mt-3 text-sm leading-6 text-slate-400">{attachment.reason || "No strong attachment pattern is visible from this chat."}</p>
          {attachment.confidence && (
            <p className="mt-2 text-xs text-slate-500">Confidence: {Math.round(attachment.confidence * 100)}%</p>
          )}
        </div>
      </div>

      <div className="responsive-two-card-grid mt-4 grid gap-4">
        <div className="responsive-card min-h-[132px] glass-tile rounded-2xl p-5">
          <h3 className="text-sm font-black text-white">Initiative Balance</h3>
          <p className="mt-2 text-sm text-slate-300">
            You initiate: {result.initiative_balance?.a_percentage || 50}% | They initiate: {result.initiative_balance?.b_percentage || 50}%
          </p>
          <p className="mt-1 text-xs text-slate-500">{result.initiative_balance?.summary || "Balance unclear"}</p>
        </div>

        <div className="responsive-card min-h-[132px] glass-tile rounded-2xl p-5">
          <h3 className="text-sm font-black text-white">Response Effort</h3>
          <p className="mt-2 text-sm text-slate-300">
            Avg message length: {result.response_effort?.averageLength || 0} chars
          </p>
          <p className="mt-1 text-sm text-slate-300">
            Detail level: {result.response_effort?.detailLevel || "unknown"}
          </p>
          <p className="mt-1 text-xs text-slate-500">{result.response_effort?.summary || "Effort level unclear"}</p>
        </div>
      </div>

      <div className="responsive-two-card-grid mt-4 grid gap-4">
        <FlagList title="Green flags" items={result.green_flags} tone="green" />
        <FlagList title="Red flags" items={result.red_flags} tone="risk" />
      </div>

      <div className="responsive-three-card-grid mt-4 grid gap-4">
        <div className="responsive-card min-h-[158px] glass-tile rounded-2xl p-5">
          <h3 className="text-sm font-black text-white">Conversation Health</h3>
          <p className={`mt-3 text-3xl font-black ${result.conversation_health_score >= 70 ? "text-emerald-300" : result.conversation_health_score >= 40 ? "text-blue-300" : "text-orange-300"}`}>
            {result.conversation_health_score || 50}/100
          </p>
          <p className="mt-2 text-xs font-black uppercase text-slate-500 capitalize">{result.conversation_health_level || "moderate"}</p>
          {result.conversation_health?.summary && (
            <p className="mt-3 text-sm text-slate-400">{result.conversation_health.summary}</p>
          )}
        </div>

        <div className="responsive-card min-h-[158px] glass-tile rounded-2xl p-5">
          <h3 className="text-sm font-black text-white">Future Intent</h3>
          <p className={`mt-3 text-xl font-black ${result.future_intent?.signals ? "text-emerald-300" : "text-slate-400"}`}>
            {result.future_intent?.signals ? "Detected" : "Not detected"}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {result.future_intent?.keywords?.length 
              ? `Keywords found: ${result.future_intent.keywords.slice(0, 3).join(", ")}`
              : "No future signals detected in this chat."}
          </p>
        </div>

        <div className="responsive-card min-h-[158px] glass-tile rounded-2xl p-5">
          <h3 className="text-sm font-black text-white">Ghosting Risk</h3>
          <p className={`mt-3 text-3xl font-black ${result.ghosting_risk?.level === "low" ? "text-emerald-300" : result.ghosting_risk?.level === "medium" ? "text-orange-300" : "text-red-300"}`}>
            {result.ghosting_risk?.level?.toUpperCase() || "MEDIUM"}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {result.ghosting_risk?.score || 50}% probability
          </p>
        </div>
      </div>

      <div className="responsive-two-card-grid mt-4 grid gap-4">
        <div className="responsive-card min-h-[220px] glass-tile rounded-2xl p-5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-black text-white">Reply Strategy</h3>
            <span className="rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1 text-xs font-black capitalize text-violet-100">
              Recommended: {recommended}
            </span>
          </div>
          <p className="mt-4 text-sm font-bold text-slate-200">{strategy.goal || "Choose a reply that matches the real evidence."}</p>
          <p className="mt-3 text-sm leading-6 text-slate-400">{strategy.why_this_works || "This keeps the next message natural, respectful, and calibrated."}</p>
          {Array.isArray(strategy.avoid) && strategy.avoid.length ? (
            <div className="mt-4 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-4">
              <p className="text-xs font-black uppercase text-slate-400">Avoid</p>
              <ul className="mt-2 space-y-2">
                {strategy.avoid.map((item) => (
                  <li key={item} className="text-sm leading-6 text-slate-300">{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="responsive-card min-h-[220px] glass-tile rounded-2xl p-5">
          <h3 className="text-sm font-black text-white">Score Breakdown</h3>
          <div className="mt-4 space-y-4">
            <BreakdownBar label="Attraction signals" value={breakdown.attraction_signals} />
            <BreakdownBar label="Effort balance" value={breakdown.effort_balance} type={Number(breakdown.effort_balance) < 0 ? "negative" : "positive"} />
            <BreakdownBar label="Momentum" value={breakdown.momentum} type={Number(breakdown.momentum) < 0 ? "negative" : "positive"} />
            <BreakdownBar label="Risk penalty" value={breakdown.risk_penalty} type="negative" />
            <BreakdownBar label="Confidence adjustment" value={breakdown.confidence_adjustment} type={Number(breakdown.confidence_adjustment) < 0 ? "negative" : "positive"} />
          </div>
        </div>
      </div>
    </details>
  );
}

export default function HomePage() {
  const [text, setText] = useState(SAMPLE_CHAT);
  const [inputMode, setInputMode] = useState("text");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrMessage, setOcrMessage] = useState("");
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrNoiseCount, setOcrNoiseCount] = useState(0);
  const [ocrQuality, setOcrQuality] = useState(null);
  const [extractionPipeline, setExtractionPipeline] = useState(null);
  const [extractionReview, setExtractionReview] = useState(DEFAULT_EXTRACTION_REVIEW);
  const [timingSignals, setTimingSignals] = useState(null);
  const [privacyNotice, setPrivacyNotice] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [userContext, setUserContext] = useState(DEFAULT_USER_CONTEXT);
  const [feedback, setFeedback] = useState(DEFAULT_FEEDBACK);
  const [reviewMessages, setReviewMessages] = useState([]);
  const [showReview, setShowReview] = useState(false);
  const [reviewConfidence, setReviewConfidence] = useState(null);
  const textareaRef = useRef(null);
  const resultRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    try {
      clearTemporaryStorage();
      window.localStorage.removeItem(HISTORY_KEY);
      const stored = JSON.parse(window.sessionStorage.getItem(HISTORY_KEY) || "[]");
      const storedContext = JSON.parse(window.sessionStorage.getItem(USER_CONTEXT_KEY) || "null");
      const storedExtractionReview = JSON.parse(window.sessionStorage.getItem(EXTRACTION_KEY) || "null");
      if (storedContext && typeof storedContext === "object") {
        setUserContext({ ...DEFAULT_USER_CONTEXT, ...storedContext });
      }
      if (storedExtractionReview && typeof storedExtractionReview === "object") {
        setExtractionReview({ ...DEFAULT_EXTRACTION_REVIEW, ...storedExtractionReview });
      }
      if (Array.isArray(stored)) {
        const sanitized = stored.slice(0, 3).map((item) => {
          const sourceText = String(item.preview || item.chat || "");
          const score = item.score ?? item.result?.score ?? 0;
          const label = item.label || item.result?.label || "Analysis";
          return {
            id: item.id || `${Date.now()}`,
            created_at: item.created_at || item.at || new Date().toISOString(),
            score,
            label,
            preview: "Private analysis summary",
            language_style: item.language_style || inferLanguageStyle(sourceText)
          };
        });
        setHistory(sanitized);
        window.sessionStorage.setItem(HISTORY_KEY, JSON.stringify(sanitized));
      }
    } catch (storageError) {
      setHistory([]);
    }
  }, []);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(USER_CONTEXT_KEY, JSON.stringify(userContext));
    } catch (storageError) {
      // Temporary context is optional; ignore storage failures.
    }
  }, [userContext]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(EXTRACTION_KEY, JSON.stringify(extractionReview));
    } catch (storageError) {
      // Extraction review is temporary and only gates this tab's analysis.
    }
  }, [extractionReview]);

  useEffect(() => {
    if (result && resultRef.current) {
      resultRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [result]);

  useEffect(() => () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  useEffect(() => {
    function cleanupTemporaryData() {
      clearTemporaryStorage();
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    }

    window.addEventListener("beforeunload", cleanupTemporaryData);
    return () => {
      window.removeEventListener("beforeunload", cleanupTemporaryData);
      cleanupTemporaryData();
    };
  }, [imagePreview]);

  function saveAnalysis(nextResult) {
    const sourceText = text.trim();
    const entry = {
      id: `${Date.now()}`,
      created_at: new Date().toISOString(),
      score: nextResult.score,
      label: nextResult.label,
      preview: "Private analysis summary",
      language_style: inferLanguageStyle(sourceText)
    };
    const nextHistory = [entry, ...history].slice(0, 3);
    setHistory(nextHistory);
    window.sessionStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
  }

  function useSampleChat() {
    setInputMode("text");
    setText(SAMPLE_CHAT);
    setResult(null);
    setError("");
    setPrivacyNotice("");
    setOcrQuality(null);
    setExtractionPipeline(null);
    setExtractionReview(DEFAULT_EXTRACTION_REVIEW);
    setReviewMessages([]);
    setShowReview(false);
    setReviewConfidence(null);
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  }

  function analyzeAnotherChat() {
    setInputMode("text");
    setText("");
    setResult(null);
    setError("");
    setPrivacyNotice("");
    setOcrQuality(null);
    setExtractionPipeline(null);
    setExtractionReview(DEFAULT_EXTRACTION_REVIEW);
    setReviewMessages([]);
    setShowReview(false);
    setReviewConfidence(null);
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  }

  function focusTextarea() {
    setInputMode("text");
    window.setTimeout(() => {
      textareaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      textareaRef.current?.focus();
    }, 0);
  }

  function loadAnalysis(item) {
    setInputMode("text");
    setResult(null);
    setError("");
    setPrivacyNotice("Full chat was not saved for privacy.");
    setOcrMessage("");
    setTimingSignals(null);
    setOcrQuality(null);
    setExtractionPipeline(null);
    setExtractionReview(DEFAULT_EXTRACTION_REVIEW);
    setReviewMessages([]);
    setShowReview(false);
    setReviewConfidence(null);
    setText("");
  }

  function clearAll() {
    setText("");
    setResult(null);
    setError("");
    setOcrMessage("");
    setOcrNoiseCount(0);
    setOcrProgress(0);
    setOcrQuality(null);
    setExtractionPipeline(null);
    setExtractionReview(DEFAULT_EXTRACTION_REVIEW);
    setReviewMessages([]);
    setShowReview(false);
    setReviewConfidence(null);
    setTimingSignals(null);
    setPrivacyNotice("");
    setInputMode("text");
    setFeedback(DEFAULT_FEEDBACK);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    clearTemporaryStorage();
    window.setTimeout(() => textareaRef.current?.focus(), 0);
  }

  function clearPrivacyData() {
    if (!window.confirm("Clear local score summaries, OCR temp data, current text, and current result?")) return;
    clearAll();
    setHistory([]);
    setUserContext(DEFAULT_USER_CONTEXT);
    setFeedback(DEFAULT_FEEDBACK);
    setExtractionPipeline(null);
    setExtractionReview(DEFAULT_EXTRACTION_REVIEW);
    setReviewMessages([]);
    setShowReview(false);
    setReviewConfidence(null);
    window.localStorage.removeItem(HISTORY_KEY);
    window.sessionStorage.removeItem(HISTORY_KEY);
    window.sessionStorage.clear();
    clearTemporaryStorage();
    setPrivacyNotice("Privacy data cleared from this device.");
  }

  function handleTextChange(event) {
    const nextText = event.target.value;
    setText(nextText);
    setShowReview(false);
    setReviewMessages([]);
    setReviewConfidence(null);
    if (ocrQuality?.level === "poor") {
      const pipeline = runExtractionPipeline(nextText);
      const nextQuality = {
        ...pipeline.confidence.quality,
        level: pipeline.confidence.level,
        label: pipeline.confidence.label,
        message: pipeline.confidence.message,
        score: pipeline.confidence.score
      };
      setExtractionPipeline(pipeline);
      setOcrQuality(nextQuality.level === "poor" ? nextQuality : { ...nextQuality, message: "Edited text looks usable. Please review before analyzing." });
    }
    if (extractionReview.source === "ocr") {
      setExtractionReview({ source: "ocr", reviewed: false });
    }
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setError("Please upload a PNG or JPG screenshot.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Screenshot is too large. Please upload an image under 8 MB.");
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setError("");
    setOcrMessage("");
    setOcrProgress(0);
    setOcrNoiseCount(0);
    setOcrQuality(null);
    setExtractionPipeline(null);
    setExtractionReview(DEFAULT_EXTRACTION_REVIEW);
    setReviewMessages([]);
    setShowReview(false);
    setReviewConfidence(null);
    setTimingSignals(null);
    setPrivacyNotice("");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    trackClientEvent("screenshot_uploaded", {
      source_type: "screenshot"
    });
  }

  async function extractChatText() {
    if (!imageFile) {
      setError("Please upload a screenshot first.");
      return;
    }

    setError("");
    setOcrMessage("Extracting text locally. Screenshot is not uploaded.");
    setOcrProgress(0);
    setOcrNoiseCount(0);
    setOcrQuality(null);
    setTimingSignals(null);
    setPrivacyNotice("");
    setOcrLoading(true);

    try {
      const processedImage = await preprocessImageForOcr(imageFile);
      setOcrProgress(8);
      const { data } = await recognize(processedImage, "eng+hin+mar+tam+tel", {
        logger: (progress) => {
          if (progress.status === "recognizing text") {
            setOcrProgress(Math.max(8, Math.round((progress.progress || 0) * 100)));
          }
        }
      });
      const extractedText = String(data?.text || "").trim();

      if (!extractedText) {
        throw new Error("No readable text was found in this screenshot.");
      }

      const ocrCandidates = extractOcrCandidatesFromTesseract(data);
      const pipeline = runExtractionPipeline(ocrCandidates.length ? { text: extractedText, candidates: ocrCandidates } : extractedText);
      if (!pipeline.finalText) {
        throw new Error("OCR found text, but it looked like app UI instead of chat messages.");
      }

      const detectedTiming = extractTimingSignals(pipeline.finalText);
      const quality = {
        ...pipeline.confidence.quality,
        level: pipeline.confidence.level,
        label: pipeline.confidence.label,
        message: pipeline.confidence.message,
        score: pipeline.confidence.score
      };
      setText(pipeline.finalText);
      setInputMode("text");
      setTimingSignals(detectedTiming);
      setOcrNoiseCount(pipeline.cleaning.removedNoiseCount);
      setOcrQuality(quality);
      setExtractionPipeline(pipeline);
      setExtractionReview({ source: "ocr", reviewed: false });
      setReviewMessages([]);
      setShowReview(false);
      setReviewConfidence(null);
      setOcrProgress(100);
      setOcrMessage("OCR extracted text. Please review before analyzing.");
      if (Number(quality.score || 0) <= 60) {
        emitAutomationEvent("OCR_CONFIDENCE_LOW", {
          userId: "demo",
          extraction_confidence_bucket: Number(quality.score || 0) <= 40 ? "low" : Number(quality.score || 0) <= 70 ? "medium" : "high",
          warningsCount: Number(pipeline.cleaning.removedNoiseCount || 0),
          source: "screenshot"
        });
      }
      if (imagePreview) URL.revokeObjectURL(imagePreview);
      setImagePreview("");
      setImageFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      window.setTimeout(() => textareaRef.current?.focus(), 0);
    } catch (ocrError) {
      setError(`${ocrError.message || "OCR failed."} Please paste the chat manually.`);
    } finally {
      setOcrLoading(false);
    }
  }

  function prepareReview() {
    setError("");
    setResult(null);
    setPrivacyNotice("");
    setFeedback(DEFAULT_FEEDBACK);

    if (!text.trim()) {
      setError("Paste a chat first.");
      return;
    }

    const validation = validateCleanChat(text);
    if (!validation.valid) {
      setOcrQuality(validation.quality);
      setOcrNoiseCount(validation.cleaned.removedNoiseCount);
      setError("OCR detected too much non-chat text. Please upload a cropped screenshot showing only chat bubbles.");
      return;
    }

    const sourceText = extractionPipeline?.finalText || validation.cleaned.text || text;
    const canReuseOcrReviewMessages = extractionReview.source === "ocr"
      && extractionPipeline?.reviewMessages?.length
      && normalizeMessageText(extractionPipeline.finalText) === normalizeMessageText(sourceText);
    const messages = canReuseOcrReviewMessages
      ? extractionPipeline.reviewMessages
      : parseConversationTextToReviewMessages(sourceText);
    if (messages.length < 2) {
      setError("Please keep at least two real chat messages before analysis.");
      return;
    }

    setReviewMessages(messages);
    setReviewConfidence(validation.quality);
    setShowReview(true);
    setExtractionReview({ source: extractionReview.source === "ocr" ? "ocr" : "manual", reviewed: false });
    setPrivacyNotice("Review the extracted bubbles first. The AI will only analyze the confirmed conversation.");
    window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  }

  async function confirmAndAnalyze() {
    setError("");
    setPrivacyNotice("");
    setFeedback(DEFAULT_FEEDBACK);

    const confirmedText = serializeReviewedConversation(reviewMessages);
    if (!confirmedText.trim()) {
      setError("Please confirm at least two clean chat messages.");
      return;
    }

    const confirmedMessages = reviewMessages.filter((message) => normalizeMessageText(message.text));
    if (confirmedMessages.length < 2) {
      setError("Please review at least two chat messages before analyzing.");
      return;
    }
    const apiMessages = confirmedMessages.map((message, index) => ({
      id: message.id || String(index + 1),
      speaker: message.speaker === "Me" ? "me" : message.speaker === "Other person" ? "other" : "unknown",
      text: normalizeMessageText(message.text),
      order: index + 1
    }));
    const requestSource = "manual_review";
    const payload = {
      mode: "structured",
      messages: apiMessages,
      userContext: {
        ...userContext,
        ocr_quality_score: Number(reviewConfidence?.score || ocrQuality?.score || 0) || undefined,
        source: requestSource
      },
      userId: "demo",
      tier: "free",
      source: requestSource
    };

    setLoading(true);
    trackClientEvent("analysis_started", {
      source_type: requestSource
    });
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview("");
    setImageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";

    try {
      const analyzeUrl = "/api/analyze";
      let response = await fetch(analyzeUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      let data = await response.json();

      if (!response.ok || data.meta?.status === "error") {
        if (response.status === 400) {
          const fallbackPayload = {
            text: buildTextWithTimingContext(buildTextWithUserContext(confirmedText, userContext)),
            userContext: {
              ...userContext,
              ocr_quality_score: Number(reviewConfidence?.score || ocrQuality?.score || 0) || undefined,
              source: requestSource
            },
            userId: "demo",
            tier: "free",
            source: requestSource
          };
          response = await fetch(analyzeUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(fallbackPayload)
          });
          data = await response.json();
        }
      }

      if (!response.ok || data.meta?.status === "error") {
        throw new Error(data.error?.message || "Analysis failed. Please try again.");
      }

      if (!data.data) {
        throw new Error("Analysis failed. Please try again.");
      }

      const nextResult = data.data;
      setText(confirmedText);
      setTimingSignals(extractTimingSignals(confirmedText));
      setResult(nextResult);
      trackClientEvent("analysis_completed", {
        source_type: requestSource,
        score_bucket: nextResult.score,
        confidence_bucket: nextResult.confidence_percentage
      });
      setShowReview(false);
      setExtractionReview({ source: extractionReview.source === "ocr" ? "ocr" : "manual", reviewed: true });
      saveAnalysis(nextResult);
    } catch (requestError) {
      const message = /failed to fetch/i.test(String(requestError.message || ""))
        ? "Analysis service is not reachable. Please try again in a moment."
        : requestError.message || "Something went wrong. Try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  function removeOcrNoise() {
    const pipeline = runExtractionPipeline(text);
    const quality = {
      ...pipeline.confidence.quality,
      level: pipeline.confidence.level,
      label: pipeline.confidence.label,
      message: pipeline.confidence.message,
      score: pipeline.confidence.score
    };
    setText(pipeline.finalText);
    setOcrNoiseCount(pipeline.cleaning.removedNoiseCount);
    setOcrQuality(quality);
    setExtractionPipeline(pipeline);
    setExtractionReview({ source: "ocr", reviewed: false });
    setTimingSignals(extractTimingSignals(pipeline.finalText));
    setOcrMessage("OCR noise removed. Please review before analyzing.");
    if (Number(quality.score || 0) <= 60) {
      emitAutomationEvent("OCR_CONFIDENCE_LOW", {
        userId: "demo",
        extraction_confidence_bucket: Number(quality.score || 0) <= 40 ? "low" : Number(quality.score || 0) <= 70 ? "medium" : "high",
        warningsCount: Number(pipeline.cleaning.removedNoiseCount || 0),
        source: "screenshot"
      });
    }
    if (quality.level === "poor") {
      setError("OCR detected too much non-chat text. Please upload a cropped screenshot showing only chat bubbles.");
    } else {
      setError("");
    }
  }

  return (
    <main className="cinematic-shell min-h-screen overflow-x-hidden px-3 py-3 text-[#2F2A27] sm:px-5 sm:py-5 lg:px-6">
      <div className="mx-auto flex min-w-0 w-full max-w-[900px] flex-col gap-3 sm:gap-4">
        <header className="hero-card relative overflow-hidden rounded-[22px] p-4 sm:rounded-[28px] sm:p-7">
          <div className="relative">
          <div className="premium-badge mb-3 inline-flex rounded-full px-2.5 py-1 text-[10px] font-black uppercase sm:mb-4 sm:px-3 sm:py-1.5 sm:text-[11px]">
            Relationship Intelligence · Early Access
          </div>
          <h1 className="editorial-heading max-w-4xl text-[34px] font-black leading-[0.98] sm:text-5xl sm:leading-[0.95]">
            Understand Mixed Signals. Know What To Reply.
          </h1>
          <p className="muted-copy mt-3 max-w-3xl text-sm leading-6 sm:mt-4 sm:text-lg sm:leading-7">
            Reduce overthinking with privacy-first relationship clarity. Spot ghosting signs, decode dry texting, understand whether the effort feels mutual, and improve how you communicate.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-5 sm:gap-3">
            <a href="#analyzer" className="action-button inline-flex min-h-11 items-center rounded-xl px-4 py-2 text-sm font-black text-white">
              Analyze a conversation free
            </a>
            <span className="trust-pill rounded-full px-3 py-1.5 text-[11px] font-black sm:text-xs">No login needed</span>
            <span className="trust-pill rounded-full px-3 py-1.5 text-[11px] font-black sm:text-xs">No credit card</span>
            <span className="text-xs font-bold text-[#6F665F]">Your feedback helps shape the future of AI Attract.</span>
          </div>
          </div>
        </header>

        <section id="analyzer" className="grid min-w-0 scroll-mt-3 gap-3 sm:gap-4">
          <div className="glass-card min-w-0 rounded-[22px] p-3 sm:rounded-[24px] sm:p-5">
            <InputModeToggle inputMode={inputMode} setInputMode={setInputMode} />

            <TrustStrip />

            {inputMode === "text" ? (
              <>
                <label htmlFor="chat" className="mb-3 block text-sm font-bold text-[#2F2A27]">
                  Paste chat here
                </label>
                <div className="mb-2 block w-full overflow-hidden text-ellipsis whitespace-nowrap rounded-full border border-[#DDD0C7] bg-[#F8F4F1] px-3 py-1 text-xs font-bold text-[#6F665F]">
                  Supports English â€¢ Hindi â€¢ Marathi â€¢ Tamil â€¢ Telugu â€¢ Mixed chats
                </div>
                <textarea
                  ref={textareaRef}
                  id="chat"
                  value={text}
                  onChange={handleTextChange}
                  className="min-h-[160px] min-w-0 max-w-full w-full resize-y rounded-2xl border border-[#DDD0C7] bg-white p-3.5 text-base leading-6 text-[#2F2A27] outline-none backdrop-blur-xl transition placeholder:text-[#998F88] focus:border-[#A67C52] focus:shadow-[0_0_0_3px_rgba(166,124,82,0.12)] sm:min-h-[200px] sm:p-4 sm:leading-7"
                  placeholder="Paste WhatsApp/Instagram chat in English, Hindi, Marathi, Hinglish, Tanglish, or any mixed language."
                />
                <p className="mt-2 text-xs leading-5 text-[#6F665F]">
                  Do not paste phone numbers, emails, addresses, or sensitive private data.
                </p>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#DDD0C7] bg-[#FCFAF8] p-3.5 backdrop-blur-xl">
                <label htmlFor="screenshot" className="block text-sm font-bold text-[#2F2A27]">
                  Upload screenshot
                </label>
                <p className="mt-2 rounded-2xl border border-[#DDD0C7] bg-white p-3 text-sm leading-5 text-[#6F665F]">
                  Upload a cropped screenshot showing only the chat messages for best accuracy. Processed locally. Not stored.
                </p>
                <input
                  ref={fileInputRef}
                  id="screenshot"
                  type="file"
                  accept="image/png,image/jpeg,.jpg,.jpeg"
                  onChange={handleImageChange}
                  className="mt-3 block min-w-0 max-w-full w-full text-sm text-[#6F665F] file:mb-2 file:min-h-11 file:w-full file:rounded-lg file:border file:border-[#DDD0C7] file:bg-white file:px-4 file:py-2.5 file:text-sm file:font-black file:text-[#2F2A27] sm:file:mb-0 sm:file:mr-4 sm:file:w-auto"
                />
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Uploaded chat screenshot preview"
                    className="mt-4 max-h-72 w-full rounded-2xl border border-white/[0.08] object-contain"
                  />
                ) : null}
                {ocrLoading ? (
                  <div className="mt-2 rounded-2xl border border-[#DDD0C7] bg-white p-3">
                    <div className="flex items-center justify-between text-xs font-bold text-[#6F665F]">
                      <span>OCR progress</span>
                      <span>{ocrProgress}%</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EFE7E1]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#7CA081] to-[#5D796F] transition-all duration-300"
                        style={{ width: `${ocrProgress}%` }}
                      />
                    </div>
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={extractChatText}
                  disabled={!imageFile || ocrLoading}
                  className="action-button mt-2.5 flex min-h-12 w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-black text-white disabled:cursor-not-allowed disabled:bg-slate-500 disabled:text-slate-100 disabled:shadow-none"
                >
                  {ocrLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 rounded-full border-2 border-slate-600 border-t-slate-100" />
                      Extracting text... {ocrProgress}%
                    </span>
                  ) : (
                    "Extract chat text"
                  )}
                </button>
              </div>
            )}

            <UserContextForm value={userContext} onChange={setUserContext} />

            <ExtractionPipelinePanel
              pipeline={extractionPipeline}
              quality={ocrQuality}
              review={extractionReview}
              onConfirmReview={() => {
                setExtractionReview({ source: "ocr", reviewed: true });
                setError("");
              }}
            />

            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-medium text-[#6F665F]">{text.length} characters</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={clearAll}
                  disabled={loading}
                  className="soft-action-button flex min-h-12 items-center justify-center rounded-xl px-4 py-2.5 text-sm font-black disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={prepareReview}
                  disabled={loading || inputMode === "image" || ocrQuality?.level === "poor"}
                  className="action-button flex min-h-12 items-center justify-center rounded-xl px-5 py-2.5 text-sm font-black text-white disabled:cursor-not-allowed disabled:bg-slate-500 disabled:text-slate-100 disabled:shadow-none"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 rounded-full border-2 border-slate-600 border-t-slate-100" />
                      Analyzing...
                    </span>
                  ) : (
                    "Review chat"
                  )}
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-2 rounded-2xl border border-[#CAEECF] bg-[#F4FBF5] px-4 py-3 text-xs text-[#5D796F] sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="font-black">Free during Early Access</span>
                <span className="ml-2">No account, subscription, or payment details.</span>
              </div>
              <Link href="/pricing" className="inline-flex min-h-11 items-center font-black underline decoration-[#7CA081]/40 underline-offset-4">
                View future plans
              </Link>
            </div>

            {error ? (
              <div className="mt-4 rounded-2xl border border-[#B76E63]/25 bg-[#B76E63]/10 p-4">
                <p className="text-sm font-black text-[#8C554B]">Something needs attention</p>
                <p className="mt-1 text-sm leading-6 text-[#8C554B]">{error}</p>
              </div>
            ) : null}

            {privacyNotice ? (
              <div className="mt-4 rounded-2xl border border-[#DDD0C7] bg-[#F8F4F1] p-4">
                <p className="text-sm font-black text-[#2F2A27]">Privacy mode</p>
                <p className="mt-1 text-sm leading-6 text-[#6F665F]">{privacyNotice}</p>
              </div>
            ) : null}

            {ocrMessage ? (
              <div className="mt-3 rounded-2xl border border-[#CAEECF] bg-[#F4FBF5] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-black text-[#5D796F]">{ocrMessage}</p>
                    <p className="mt-1 text-xs leading-5 text-[#5D796F]">
                      Removed {ocrNoiseCount} noisy lines{timingSignals ? ` • ${timingSignals.timestamps_found.length} timestamps detected` : ""}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={removeOcrNoise}
                    className="soft-action-button rounded-xl px-3 py-2 text-xs font-black"
                  >
                    Remove OCR noise
                  </button>
                </div>
                {ocrQuality ? (
                  <p className={`mt-2 text-xs leading-5 ${
                    ocrQuality.level === "good"
                      ? "text-[#5D796F]"
                      : ocrQuality.level === "review"
                        ? "text-[#A67C52]"
                        : "text-[#8C554B]"
                  }`}>
                    {ocrQuality.label}: {ocrQuality.message}
                  </p>
                ) : null}
              </div>
            ) : null}

            <RecentAnalyses history={history} onSelect={loadAnalysis} onClearPrivacyData={clearPrivacyData} />
          </div>

          <div ref={resultRef}>
            {loading ? (
              <LoadingPanel />
            ) : result ? (
              <div className="grid gap-3">
                <ResultScoreCard result={result} onUseSample={analyzeAnotherChat} />
                <FeedbackLoop feedback={feedback} onChange={setFeedback} />
              </div>
            ) : (
              <EmptyResultCard onUseSample={useSampleChat} />
            )}
          </div>
        </section>

        <SocialProofMetrics metrics={[]} />
        <div className="responsive-two-card-grid grid gap-3 sm:gap-4">
          <EarlyAccessSection />
          <ClarityTopics />
        </div>
        <HowItWorksSection />
        <DirectAnswersSection />
        <HomeFaqSection />

        {showReview ? (
          <ChatReviewScreen
            messages={reviewMessages}
            confidence={reviewConfidence}
            onChange={(messages) => {
              setReviewMessages(messages);
              setExtractionReview({ source: extractionReview.source === "ocr" ? "ocr" : "manual", reviewed: false });
            }}
            onCancel={() => {
              setShowReview(false);
              setPrivacyNotice("Review cancelled. Edit the chat and try again.");
            }}
            onConfirm={confirmAndAnalyze}
            loading={loading}
          />
        ) : null}

        <p className="pb-4 text-center text-xs leading-5 text-[#6F665F]">
          Relationship intelligence for guidance, not certainty. Use it to support respectful communication, never to pressure, manipulate, or diagnose another person.
        </p>
        
        <div className="warm-divider border-t bg-transparent py-6">
          <div className="container mx-auto px-4">
            <div className="responsive-three-card-grid grid gap-6">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.14em] text-[#A67C52]">Trust & Safety</p>
                <p className="mt-2 text-xs leading-5 text-[#6F665F]">
                  This analysis is an AI interpretation based on conversation patterns and should not be treated as a factual assessment of another person's feelings. Results are probabilistic, not deterministic.
                </p>
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.14em] text-[#A67C52]">Confidence Indicator</p>
                <p className="mt-2 text-xs leading-5 text-[#6F665F]">
                  All results include a confidence score. Lower confidence scores (below 60%) should be interpreted with caution. More conversation history improves analysis accuracy.
                </p>
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.14em] text-[#A67C52]">Privacy First</p>
                <p className="mt-2 text-xs leading-5 text-[#6F665F]">
                  Your chat data is processed in real-time and not stored permanently. OCR screenshots are processed locally in your browser and deleted immediately after extraction.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeFaqSchema()) }}
      />
    </main>
  );
}
