const { callClaudeJson, models } = require("./claude-client");

function normalizeSpeaker(rawSpeaker, index) {
  const speaker = String(rawSpeaker || "").trim().toLowerCase();
  const speakerMap = {
    me: "A",
    user: "A",
    a: "A",
    "मी": "A",
    them: "B",
    crush: "B",
    b: "B",
    "तू": "B",
    "तो": "B",
    "ती": "B"
  };

  if (speakerMap[speaker]) return speakerMap[speaker];
  if (speaker) return index % 2 === 0 ? "A" : "B";
  return index % 2 === 0 ? "A" : "B";
}

function detectTone(text) {
  const value = text.toLowerCase();

  if (/\b(haha|smooth|boring vibes|confident|attitude)\b/.test(value)) {
    return value.includes("confident") || value.includes("boring vibes") ? "teasing" : "playful";
  }

  if (/\?/.test(value)) {
    return "interested";
  }

  if (/\b(friday|free|same|enjoyed|nice|achha|acha)\b/.test(value)) {
    return "warm";
  }

  if (text.length < 32) {
    return "brief";
  }

  return "engaged";
}

function parseUserContext(block) {
  const context = {};
  String(block || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .forEach((line) => {
      const match = line.match(/^([^:]+):\s*(.+)$/);
      if (!match) return;
      const key = match[1].trim().toLowerCase();
      const value = match[2].trim();
      if (key === "i am") context.i_am = value;
      if (key === "other person") context.other_person = value;
      if (key === "goal") context.goal = value;
      if (key === "relationship stage") context.relationship_stage = value;
      if (key === "source") context.source = value;
      if (key === "ocr quality score") context.ocr_quality_score = Number.isFinite(Number(value)) ? Number(value) : null;
    });

  return context;
}

function stripMetadataBlocks(value) {
  let chatText = String(value || "").trim();
  let timing_context = null;
  let user_context = null;
  let changed = true;

  while (changed) {
    changed = false;

    const userMatch = chatText.match(/\[User context:\s*([\s\S]*?)\]\s*$/i);
    if (userMatch) {
      user_context = parseUserContext(userMatch[1]);
      chatText = chatText.slice(0, userMatch.index).trim();
      changed = true;
    }

    const timingMatch = chatText.match(/\[Timing context detected:\s*([\s\S]*?)\]\s*$/i);
    if (timingMatch) {
      timing_context = timingMatch[1].trim();
      chatText = chatText.slice(0, timingMatch.index).trim();
      changed = true;
    }
  }

  return { chatText, timing_context, user_context };
}

function fallbackTurns(text) {
  const { chatText, timing_context, user_context } = stripMetadataBlocks(text);
  const lines = chatText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const turns = lines.map((line, index) => {
    const match = line.match(/^([^:：]{1,32})[:：]\s*(.+)$/);
    const turnText = match ? match[2].trim() : line;

    return {
      speaker: normalizeSpeaker(match ? match[1] : null, index),
      text: turnText,
      tone: detectTone(turnText)
    };
  });

  return {
    turns,
    one_sided: new Set(turns.map((turn) => turn.speaker.toLowerCase())).size < 2,
    timing_context,
    user_context
  };
}

async function chatParser({ clean_text, lang_code, script, language_style }) {
  return callClaudeJson({
    model: models.haiku,
    system: "Split chat conversations into speaker turns. Add concise tone tags.",
    user: JSON.stringify({ clean_text, lang_code, script, language_style }),
    forceMock: true,
    mock: () => fallbackTurns(clean_text)
  });
}

module.exports = chatParser;
