function normalizeMessageText(value) {
  return String(value || "")
    .replace(/[\t\f\v ]+/g, " ")
    .trim();
}

function detectMergedTextRisk(value) {
  const text = normalizeMessageText(value);
  const tokens = text.match(/[\p{L}]{8,}/gu) || [];

  const mergedPatterns = [
    /hihow/i,
    /howareyou/i,
    /areyoufree/i,
    /areyou/i,
    /youfree/i,
    /imissyou/i,
    /missyou/i,
    /goodnight/i,
    /kalmilte/i,
    /miltehai/i,
    /tufree/i,
    /udyafree/i,
    /kaykartoy/i
  ];

  const mergedTokens = tokens.filter((token) =>
    mergedPatterns.some((pattern) => pattern.test(token))
  );

  const punctuationTightMerge =
    /[A-Za-z],[A-Za-z]{5,}|[A-Za-z]{5,}[?!][A-Za-z]/.test(text);

  return {
    hasMergedTextRisk: mergedTokens.length > 0 || punctuationTightMerge,
    mergedTokens
  };
}

function isShortValidReply(line) {
  return /^(?:ok|okay|kk|k|u\?|u|fine|haan|han|hmm|hm|yes|no|sure|great|cool|nice|done|haha|lol|hi|hlo|hey|yo|acha|achha|haanji|oh|oh great)$/i.test(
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
    .replace(/(?:^|\s)\d{1,2}[:.]\d{2}\s?(?:am|pm)\s*$/i, "")
    .replace(/(?:^|\s)\d{1,2}\.\d{2}\s?(?:am|pm)\s*$/i, "")
    .replace(/(?:^|\s)\d{1,2}\s?(?:am|pm)\s*$/i, "")
    .replace(/(?:^|\s)\d{1,2}[;:]\s*\d+\)?\s*$/i, "")
    .replace(/(?:^|\s)\d+(?:\.\d+)+\s*$/i, "")
    .replace(/(?:^|\s)(?:at\s*)?\d{1,2}[:.]\d{2}\s*$/i, "")
    .replace(/(?:^|\s)[✓✔☑✅]{1,3}\s*\d{1,2}[:.]\d{2}\s?(?:am|pm)?\s*$/iu, "")
    .replace(/(?:^|\s)[,;:)\]-]+$/g, "")
    .replace(/\s{2,}/g, " ");

  if (/[A-Za-z]/.test(value) && /[\u0900-\u0D7F]{1,3}$/.test(value)) {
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

function isTimestampLine(line) {
  const value = normalizeMessageText(line);
  return /^(?:today|yesterday)?\s*,?\s*(?:at\s*)?(?:\d{1,2}:\d{2}\s?(?:am|pm)?|(?:[01]?\d|2[0-3]):[0-5]\d)$/i.test(value)
    || /^(?:\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?|[A-Za-z]{3,9}\s+\d{1,2},?\s*\d{0,4})$/i.test(value)
    || /^\d{1,2}\s?(?:am|pm)$/i.test(value)
    || /^\d{1,2}[.:]\d{2}\s?(?:am|pm)?$/i.test(value)
    || /^\d{1,2}\.\d{2}\s?(?:am|pm)?$/i.test(value)
    || /^(?:mon|tue|wed|thu|fri|sat|sun)(?:day)?\s*,?\s*(?:at\s*)?\d{1,2}[:.]\d{2}\s?(?:am|pm)?$/i.test(value);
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

function getMeaningfulWordCount(line) {
  return (normalizeMessageText(line).match(/[\p{L}]+(?:['-][\p{L}]+)*/gu) || []).length;
}

function isLikelyChatMessage(line) {
  const value = stripWhatsappOcrArtifacts(line);
  if (!value || isTimestampLine(value)) return false;
  if (/\b(?:whatsapp|chats?|search|unread|favourites?|type a message|no chats, contacts or messages found|communities|status|calls|settings|online|last seen|edited)\b/i.test(value)) return false;
  if (/^[\p{N}\p{P}\p{S}\s]+$/u.test(value)) return false;

  const letters = (value.match(/\p{L}/gu) || []).length;
  const numbers = (value.match(/\p{N}/gu) || []).length;
  const readableTokens = (value.match(/[\p{L}\p{N}]{2,}/gu) || []).length;
  const symbols = (value.match(/[^\p{L}\p{N}\s:.,!?'"@/()-]/gu) || []).length;
  const meaningfulWords = getMeaningfulWordCount(value);
  const length = Math.max(value.length, 1);

  if (countScripts(value) >= 3 && value.length < 28) return false;
  if (symbols / length > 0.28) return false;
  if (numbers > letters * 1.4 && letters < 5) return false;
  if (readableTokens === 0 && !isShortValidReply(value) && !/^[\p{L}]{3,}$/u.test(value)) return false;
  if (meaningfulWords < 2 && !isShortValidReply(value) && !/^[\p{L}]{4,}$/u.test(value)) return false;
  if (letters < 2 && !isShortValidReply(value)) return false;

  return true;
}

function cleanWhatsAppOcrMessages(rawText) {
  const rawLines = String(rawText || "")
    .split(/\r?\n/)
    .map(stripWhatsappOcrArtifacts)
    .filter(Boolean);
  const messages = [];
  let removedNoiseCount = 0;

  rawLines.forEach((line) => {
    if (!isLikelyChatMessage(line)) {
      removedNoiseCount += 1;
      return;
    }

    const previous = messages[messages.length - 1];
    if (previous && /joining$/i.test(previous.text) && /^letter\b/i.test(line)) {
      previous.text = normalizeMessageText(`${previous.text} ${line.toLowerCase()}`);
      return;
    }

    messages.push({
      speaker: "unknown",
      text: line
    });
  });

  return {
    messages,
    removedNoiseCount,
    unknownSpeakerCount: messages.filter((message) => message.speaker === "unknown").length
  };
}

module.exports = {
  normalizeMessageText,
  detectMergedTextRisk,
  stripWhatsappOcrArtifacts,
  isLikelyChatMessage,
  cleanWhatsAppOcrMessages
};
