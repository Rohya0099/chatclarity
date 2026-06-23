const { callClaudeJson, models } = require("./claude-client");

const FREE_LIMIT = Number(process.env.FREE_MONTHLY_LIMIT || 3);
const PRO_LIMIT = Number(process.env.PRO_MONTHLY_LIMIT || 200);

function sanitizeText(value) {
  return String(value || "")
    .replace(/\u0000/g, "")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function stripMetadataForLanguage(value) {
  let text = String(value || "").trim();
  let changed = true;

  while (changed) {
    changed = false;
    const userMatch = text.match(/\[User context:\s*([\s\S]*?)\]\s*$/i);
    if (userMatch) {
      text = text.slice(0, userMatch.index).trim();
      changed = true;
    }
    const timingMatch = text.match(/\[Timing context detected:\s*([\s\S]*?)\]\s*$/i);
    if (timingMatch) {
      text = text.slice(0, timingMatch.index).trim();
      changed = true;
    }
  }

  return text || String(value || "");
}

function hasScript(text, pattern) {
  return pattern.test(text);
}

function detectLatinIndianLanguage(lowerText) {
  const romanMarathi = /\b(tu|tula|udya|ahes|aahes|kaay|kay|nako|chal|bhetu|bolu|mast|zala|ahe)\b/;
  const romanTamil = /\b(nee|nalaiku|naalaiku|enna|epdi|seri|saptiya|varriya|polaama|iruka|ah)\b/;
  const romanTelugu = /\b(nuvvu|repu|ela|unna|vastava|bagundi|em|ledu)\b/;
  const romanHindi = /\b(kya|tum|kal|kaise|hai|ho|haan|nahi|acha|achha|yaar|pakka|mat|free)\b/;

  if (romanMarathi.test(lowerText)) return "mr";
  if (romanTamil.test(lowerText)) return "ta";
  if (romanTelugu.test(lowerText)) return "te";
  if (romanHindi.test(lowerText)) return "hi";
  return "other";
}

function detectLanguageMetadata(text) {
  const lowerText = text.toLowerCase();
  const scripts = [];

  if (/[A-Za-z]/.test(text)) scripts.push("latin");
  if (hasScript(text, /[\u0900-\u097F]/)) scripts.push("devanagari");
  if (hasScript(text, /[\u0B80-\u0BFF]/)) scripts.push("tamil");
  if (hasScript(text, /[\u0C00-\u0C7F]/)) scripts.push("telugu");
  if (hasScript(text, /[\u0C80-\u0CFF]/)) scripts.push("kannada");
  if (hasScript(text, /[\u0D00-\u0D7F]/)) scripts.push("malayalam");
  if (hasScript(text, /[\u0980-\u09FF]/)) scripts.push("bengali");
  if (hasScript(text, /[\u0A80-\u0AFF]/)) scripts.push("gujarati");
  if (hasScript(text, /[\u0A00-\u0A7F]/)) scripts.push("gurmukhi");

  const uniqueScripts = [...new Set(scripts)];
  const script = uniqueScripts.length > 1 ? "mixed" : uniqueScripts[0] || "latin";
  const hasIndianNativeScript = uniqueScripts.some((item) => item !== "latin");
  const nativeLanguageByScript = {
    devanagari: "hi",
    tamil: "ta",
    telugu: "te",
    kannada: "kn",
    malayalam: "ml",
    bengali: "bn",
    gujarati: "gu",
    gurmukhi: "pa"
  };

  if (script === "mixed") {
    return {
      lang_code: "mixed",
      script: "mixed",
      language_style: "mixed"
    };
  }

  if (hasIndianNativeScript) {
    if (script === "devanagari" && /[तूउद्यासआहेबघूभेटूछानजागा]/.test(text)) {
      return {
        lang_code: "mr",
        script,
        language_style: "native_script"
      };
    }

    return {
      lang_code: nativeLanguageByScript[script] || "other",
      script,
      language_style: "native_script"
    };
  }

  const romanLanguage = detectLatinIndianLanguage(lowerText);
  if (romanLanguage !== "other") {
    const hinglishMarkers = /\b(kya|tum|kal|kaise|hai|ho|haan|nahi|acha|achha|yaar|pakka|mat)\b/;
    const englishMarkers = /\b(free|coffee|plan|friday|tomorrow|weekend|vibe|date|text|chat|call)\b/;
    return {
      lang_code: romanLanguage,
      script: "latin",
      language_style: romanLanguage === "hi" && hinglishMarkers.test(lowerText) && englishMarkers.test(lowerText)
        ? "hinglish"
        : "romanized_indian"
    };
  }

  if (/^[\x00-\x7F]*$/.test(text)) {
    return {
      lang_code: "en",
      script: "latin",
      language_style: "english"
    };
  }

  return {
    lang_code: "other",
    script: script || "mixed",
    language_style: "mixed"
  };
}

async function intakeValidator(input, { contextStore } = {}) {
  const rawText = sanitizeText(input.text || input.rawText || "");
  const userId = input.userId || "anonymous";
  const plan = input.plan === "pro" ? "pro" : "free";
  const limit = plan === "pro" ? PRO_LIMIT : FREE_LIMIT;
  const usage = contextStore ? await contextStore.getMonthlyUsage(userId) : 0;

  if (usage >= limit) {
    return {
      clean_text: "",
      lang_code: "other",
      script: "mixed",
      language_style: "mixed",
      char_count: 0,
      valid: false,
      reason: "rate_limit_exceeded"
    };
  }

  if (!rawText || rawText.length < 3) {
    return {
      clean_text: rawText,
      lang_code: "other",
      script: "mixed",
      language_style: "mixed",
      char_count: rawText.length,
      valid: false,
      reason: "input_too_short"
    };
  }

  const result = await callClaudeJson({
    model: models.haiku,
    system: "You validate and sanitize chat text for a relationship analysis pipeline.",
    user: JSON.stringify({ rawText }),
    forceMock: true,
    mock: () => {
      const language = detectLanguageMetadata(stripMetadataForLanguage(rawText));
      return {
        clean_text: rawText,
        ...language,
        char_count: rawText.length,
        valid: rawText.length <= 12000,
        reason: rawText.length <= 12000 ? null : "input_too_long"
      };
    }
  });

  if (result.valid && contextStore) {
    await contextStore.incrementMonthlyUsage(userId);
  }

  return {
    clean_text: sanitizeText(result.clean_text),
    lang_code: result.lang_code || "other",
    script: result.script || "mixed",
    language_style: result.language_style || "mixed",
    char_count: Number(result.char_count || rawText.length),
    valid: Boolean(result.valid),
    reason: result.reason || null
  };
}

module.exports = intakeValidator;
