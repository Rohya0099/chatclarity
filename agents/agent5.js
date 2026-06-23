const { callClaudeJson, models } = require("../lib/anthropic-client");

function combinedText(turns) {
  return turns.map((turn) => turn.text).join(" ");
}

function isHinglish(turns) {
  const text = combinedText(turns).toLowerCase();
  return /\b(kal|tum|kaise|bas|achha|acha|hu|hai|jaana|yaar|pakka|vibe)\b/.test(text);
}

function inferStyle({ turns, lang_code, language_style, script }) {
  const text = combinedText(turns);
  const lowerText = text.toLowerCase();

  if (language_style === "mixed" || script === "mixed") return "mixed";
  if (script === "devanagari" && lang_code === "mr") return "marathi_devanagari";
  if (script === "devanagari") return "native_devanagari";
  if (lang_code === "mr" && language_style === "romanized_indian") return "roman_marathi";
  if (lang_code === "ta" && language_style === "romanized_indian") return "tanglish";
  if (language_style === "hinglish" || isHinglish(turns)) return "hinglish";
  if (/\b(tu|udya|ahes|aahes|ahe|bhetu|bolu|chal)\b/.test(lowerText)) return "roman_marathi";
  if (/\b(nee|nalaiku|naalaiku|enna|seri|iruka|ah)\b/.test(lowerText)) return "tanglish";
  return "english";
}

function lastMessageFromB(turns) {
  return [...turns].reverse().find((turn) => turn.speaker === "B") || turns[turns.length - 1] || null;
}

function inferredScore(score, analysis) {
  if (score !== null && score !== undefined && Number.isFinite(Number(score))) return Number(score);
  const signals = Array.isArray(analysis.signals) ? analysis.signals : [];
  const positive = signals.filter((signal) => !["dry_replies", "delayed_commitment", "one_sided", "respect_level"].includes(signal.type));
  const avg = positive.length
    ? positive.reduce((total, signal) => total + Number(signal.weight || 0), 0) / positive.length
    : Number(analysis.confidence || 0.4);
  let value = avg * 100;
  if (analysis.conversation_momentum && analysis.conversation_momentum.level === "dropping") value -= 18;
  if (analysis.emotional_investment && analysis.emotional_investment.balance === "user_overinvested") value -= 14;
  if (Array.isArray(analysis.red_flags) && analysis.red_flags.length) value = Math.min(value, 35);
  return Math.max(0, Math.min(100, value));
}

function normalizeUserContext(user_context) {
  if (!user_context || typeof user_context !== "object") {
    return {
      goal: "Know interest",
      relationship_stage: "New chat"
    };
  }

  return {
    goal: user_context.goal || "Know interest",
    relationship_stage: user_context.relationship_stage || "New chat"
  };
}

function recommendReply({ score, analysis, user_context }) {
  const context = normalizeUserContext(user_context);
  const goal = String(context.goal || "").toLowerCase();
  const stage = String(context.relationship_stage || "").toLowerCase();
  const redFlags = Array.isArray(analysis.red_flags) ? analysis.red_flags : [];
  const effectiveScore = inferredScore(score, analysis);
  if (goal === "move on safely" || stage === "ex") return "safe";
  if (goal === "understand confusion") return "safe";
  if (goal === "know interest" && effectiveScore >= 40 && effectiveScore < 70) return "playful";
  if (redFlags.length) return "safe";
  if (effectiveScore >= 70) {
    const hasTeasing = Array.isArray(analysis.signals) && analysis.signals.some((signal) => (
      signal.type === "teasing" || signal.type === "playful_teasing"
    ));
    return hasTeasing ? "playful" : "bold";
  }
  if (effectiveScore >= 40) return "playful";
  return "safe";
}

function calculateNextAction({ analysis, score, user_context }) {
  const goal = String(user_context?.goal || "know interest").toLowerCase();
  const stage = String(user_context?.relationship_stage || "new chat").toLowerCase();
  const signals = analysis.signals || [];
  const redFlags = analysis.red_flags || [];
  const healthScore = (analysis.conversation_health?.score || 50);
  const momentum = analysis.conversation_momentum?.level || "stable";
  const hasFuture = signals.some(s => s.type === "future_planning");
  
  if (redFlags.some(f => /disrespect|pressure|abuse/i.test(f))) {
    return {
      action: "set boundaries",
      recommended_action: "set boundaries",
      what_to_do: "Maintain distance and prioritize your emotional safety.",
      timing_suggestion: "Respond within 24 hours, but do not rush.",
      communication_style: "calm and firm",
      what_to_avoid: ["Don't engage with disrespectful behavior", "Don't justify yourself", "Don't chase validation"],
      best_style: "calm and firm",
      best_timing: "Respond within 24 hours, but don't rush"
    };
  }
  
  if (stage === "ex" || goal === "move on safely") {
    return {
      action: "graceful distance",
      recommended_action: "create healthy space",
      what_to_do: "Keep it respectful while creating healthy space.",
      timing_suggestion: "Take your time; there is no need to answer immediately.",
      communication_style: "respectful and calm",
      what_to_avoid: ["Don't reopen old wounds", "Don't seek reassurance", "Don't push for closure"],
      best_style: "respectful and calm",
      best_timing: "Take your time; don't feel pressured to respond immediately"
    };
  }
  
  if (goal === "understand confusion") {
    return {
      action: "light clarification",
      recommended_action: "clarify gently",
      what_to_do: "Ask one open-ended question about their feelings.",
      timing_suggestion: "Reply within 12-24 hours to keep momentum.",
      communication_style: "gentle and direct",
      what_to_avoid: ["Don't interrogate", "Don't over-explain", "Don't demand answers"],
      best_style: "gentle and direct",
      best_timing: "Reply within 12-24 hours to keep momentum"
    };
  }
  
  if (healthScore >= 70 && hasFuture) {
    return {
      action: "confident next step",
      recommended_action: "suggest a concrete plan",
      what_to_do: "Turn positive signals into a concrete plan.",
      timing_suggestion: "Reply within 1-3 hours while the momentum is warm.",
      communication_style: "confident and specific",
      what_to_avoid: ["Don't over-text", "Don't ask for reassurance", "Don't make the plan feel heavy"],
      best_style: "confident and specific",
      best_timing: "Reply within 1-3 hours to maintain momentum"
    };
  }
  
  if (healthScore >= 45 && momentum === "stable") {
    return {
      action: "playful engagement",
      recommended_action: "keep it light and let them invest",
      what_to_do: "Keep the energy light while letting them invest more.",
      timing_suggestion: "Reply within a few hours or the next day.",
      communication_style: "light and observant",
      what_to_avoid: ["Don't chase", "Don't double text", "Don't force commitment"],
      best_style: "light and observant",
      best_timing: "Reply within a few hours or next day"
    };
  }
  
  if (healthScore < 45 || momentum === "dropping") {
    return {
      action: "reduce effort",
      recommended_action: "pull back and observe",
      what_to_do: "Pull back and let them show more interest.",
      timing_suggestion: "Wait 24-48 hours and see whether they invest first.",
      communication_style: "simple and low-pressure",
      what_to_avoid: ["Don't double text", "Don't push conversation", "Don't try to convince"],
      best_style: "simple and low-pressure",
      best_timing: "Wait 24-48 hours to see if they invest"
    };
  }
  
  return {
    action: "observe and respond",
    recommended_action: "stay relaxed and observe",
    what_to_do: "Keep it simple and watch their response pattern.",
    timing_suggestion: "Reply when it feels natural, not rushed.",
    communication_style: "natural and relaxed",
    what_to_avoid: ["Don't overthink", "Don't rush", "Don't make assumptions"],
    best_style: "natural and relaxed",
    best_timing: "Reply when it feels natural, not rushed"
  };
}

function strategyFor({ recommended_reply, analysis, user_context }) {
  const nextAction = calculateNextAction({ analysis, score: null, user_context });
  const context = normalizeUserContext(user_context);
  const goal = String(context.goal || "").toLowerCase();
  const stage = String(context.relationship_stage || "").toLowerCase();
  const weakAreas = Array.isArray(analysis.weak_areas) ? analysis.weak_areas : [];
  const redFlags = Array.isArray(analysis.red_flags) ? analysis.red_flags : [];
  const safetyRedFlags = redFlags.filter((flag) => /disrespect|pressure|abuse|coercion|manipulat|unsafe|threat/i.test(String(flag)));

  if (goal === "move on safely" || stage === "ex") {
    return {
      goal: nextAction.what_to_do,
      tone: nextAction.best_style,
      why_this_works: "It maintains respect while creating healthy space.",
      avoid: nextAction.what_to_avoid
    };
  }

  if (goal === "understand confusion") {
    return {
      goal: nextAction.what_to_do,
      tone: nextAction.best_style,
      why_this_works: "A light clarification tests whether they can meet you with clearer effort.",
      avoid: nextAction.what_to_avoid
    };
  }

  if (goal === "know interest") {
    return {
      goal: nextAction.what_to_do,
      tone: nextAction.best_style,
      why_this_works: nextAction.action === "confident next step"
        ? "Turn positive tension into a clear next step."
        : "Their response effort will reveal more than asking directly for validation.",
      avoid: nextAction.what_to_avoid
    };
  }

  if (safetyRedFlags.length) {
    return {
      goal: nextAction.what_to_do,
      tone: nextAction.best_style,
      why_this_works: "It keeps respect as the priority instead of chasing validation.",
      avoid: nextAction.what_to_avoid
    };
  }

  if (recommended_reply === "bold") {
    return {
      goal: nextAction.what_to_do,
      tone: nextAction.best_style,
      why_this_works: "The chat has enough signal for a direct but low-pressure move.",
      avoid: nextAction.what_to_avoid
    };
  }

  if (recommended_reply === "playful") {
    return {
      goal: nextAction.what_to_do,
      tone: nextAction.best_style,
      why_this_works: weakAreas.length
        ? "The signals are not fully clear, so playful pressure-free energy is safer than pushing."
        : "Playfulness matches the current energy without becoming needy.",
      avoid: nextAction.what_to_avoid
    };
  }

  return {
    goal: nextAction.what_to_do,
    tone: nextAction.best_style,
    why_this_works: "A safe reply protects your dignity when the other person has not shown enough effort.",
    avoid: nextAction.what_to_avoid
  };
}

function refineStrategyWithGuidance(strategy, retrieved_guidance) {
  const guidance = Array.isArray(retrieved_guidance) ? retrieved_guidance : [];
  if (!guidance.length) return strategy;

  const topics = guidance.map((item) => String(item.topic || "").toLowerCase());
  const next = {
    ...strategy,
    avoid: Array.isArray(strategy.avoid) ? [...strategy.avoid] : []
  };

  if (topics.includes("reply-strategy") && !/short|clear|low-pressure/i.test(next.why_this_works || "")) {
    next.why_this_works = `${next.why_this_works} Short, clear replies usually preserve dignity and keep pressure low.`;
  }

  if (topics.includes("ghosting") && !next.avoid.some((item) => /double text/i.test(item))) {
    next.avoid.push("Do not double text if effort stays low.");
  }

  if (topics.includes("mixed-signals") && !next.avoid.some((item) => /certainty|assum/i.test(item))) {
    next.avoid.push("Do not assume one good message cancels mixed signals.");
  }

  return next;
}

function contextReplyTemplates(style, context) {
  const goal = String(context.goal || "").toLowerCase();
  const stage = String(context.relationship_stage || "").toLowerCase();
  const moveOnSafely = goal === "move on safely";
  const exStage = stage === "ex";
  const understandConfusion = goal === "understand confusion";
  const knowInterest = goal === "know interest";

  if (!moveOnSafely && !exStage && !understandConfusion && !knowInterest) return null;

  const templates = {
    english: {
      move: {
        bold: "I think it is healthier if I take some space now.",
        playful: "I am choosing peace over mixed signals for now.",
        safe: "I respect you, but I am going to step back a little."
      },
      confusion: {
        bold: "I like talking to you, but I want to understand the vibe clearly.",
        playful: "I am getting mixed signals, so I am going to keep this light.",
        safe: "No pressure. I just want to keep things clear and comfortable."
      },
      interest: {
        bold: "If you are actually interested, let's make a simple plan.",
        playful: "Your move now. Show me if this vibe is real.",
        safe: "I will leave it with you. Let me know if you want to continue this."
      }
    },
    hinglish: {
      move: {
        bold: "Mujhe lagta hai ab thoda space lena healthier rahega.",
        playful: "Mixed signals se zyada peace choose kar raha hoon.",
        safe: "Respect hai, but main thoda step back kar raha hoon."
      },
      confusion: {
        bold: "Mujhe tumse baat karna achha lagta hai, bas vibe clear samajhni hai.",
        playful: "Thode mixed signals aa rahe hain, toh main light rakh raha hoon.",
        safe: "No pressure. Bas cheezein clear aur comfortable rakhte hain."
      },
      interest: {
        bold: "Agar genuinely interested ho toh ek simple plan karte hain.",
        playful: "Ab tumhari turn. Dekhte hain vibe real hai ya nahi.",
        safe: "Main tum par chhodta hoon. Continue karna ho toh bata dena."
      }
    },
    roman_marathi: {
      move: {
        bold: "Mala watta ata thoda space ghene healthier rahil.",
        playful: "Mixed signals peksha peace choose karto.",
        safe: "Respect aahe, pan mi thoda step back karto."
      },
      confusion: {
        bold: "Tujhyashi bolayla avadta, pan vibe clear samjaychi aahe.",
        playful: "Thode mixed signals yetayt, mhanun light thevtoy.",
        safe: "No pressure. Clear ani comfortable thevuya."
      },
      interest: {
        bold: "Genuinely interested asel tar ek simple plan karu.",
        playful: "Ata tuzhi turn. Vibe real aahe ka baghu.",
        safe: "Mi tujhyavar sodto. Continue karaycha asel tar sang."
      }
    },
    tanglish: {
      move: {
        bold: "Ippo konjam space eduththa healthier irukkum.",
        playful: "Mixed signals vida peace choose panren.",
        safe: "Respect irukku, aana naan konjam step back panren."
      },
      confusion: {
        bold: "Un kooda pesa nalla irukku, aana vibe clear ah theriyanum.",
        playful: "Konjam mixed signals madhiri irukku, so light ah vechikaren.",
        safe: "No pressure. Clear ah comfortable ah vechikalam."
      },
      interest: {
        bold: "Genuinely interested na simple plan fix pannalam.",
        playful: "Ippo un turn. Vibe real ah nu paakalam.",
        safe: "Un kitta leave panren. Continue panna sollu."
      }
    },
    mixed: {
      move: {
        bold: "I think thoda space lena healthier rahega.",
        playful: "Mixed signals se better peace choose karte hain.",
        safe: "I respect you, but I am stepping back a little."
      },
      confusion: {
        bold: "I like talking to you, bas vibe clear samajhni hai.",
        playful: "Mixed signals aa rahe hain, so I am keeping it light.",
        safe: "No pressure. Clear aur comfortable rakhte hain."
      },
      interest: {
        bold: "If you are interested, ek simple plan karte hain.",
        playful: "Your move now. Dekhte hain vibe real hai ya nahi.",
        safe: "I will leave it with you. Continue karna ho toh bata dena."
      }
    }
  };

  const family = templates[style] || templates.english;
  if (moveOnSafely || exStage) return family.move;
  if (understandConfusion) return family.confusion;
  return family.interest;
}

function mockRepliesForStyle(style, { analysis, score, turns, user_context, retrieved_guidance }) {
  const lastB = lastMessageFromB(turns);
  const lastText = lastB ? String(lastB.text || "") : "";
  const context = normalizeUserContext(user_context);
  const lowInterest = inferredScore(score, analysis) < 40 || (analysis.weak_areas || []).some((area) => /short|dry|one-sided|carrying/i.test(area));
  const tentative = /maybe|let'?s see|dekhte|baghu|paakalam|not sure|depends|busy/i.test(lastText);
  const hasSafetyRedFlag = Array.isArray(analysis.red_flags) && analysis.red_flags.some((flag) => (
    /disrespect|pressure|abuse|coercion|manipulat|unsafe|threat/i.test(String(flag))
  ));
  
  // Calculate actionable insights
  const nextAction = calculateNextAction({ analysis, score, user_context });
  
  if (hasSafetyRedFlag) {
    const safeDistance = {
      english: {
        bold: "I need this to stay respectful if we keep talking.",
        playful: "Let's keep the energy respectful. That matters more than the banter.",
        safe: "I am going to take some space. Respect matters to me."
      },
      hinglish: {
        bold: "Agar baat karni hai toh respect ke saath rakhte hain.",
        playful: "Banter theek hai, but respect zaroori hai.",
        safe: "Main thoda space le raha hoon. Respect mere liye important hai."
      },
      roman_marathi: {
        bold: "Bolaycha asel tar respect ne bolu.",
        playful: "Banter thik aahe, pan respect important aahe.",
        safe: "Mi thoda space gheto. Respect mala important aahe."
      },
      marathi_devanagari: {
        bold: "बोलायचं असेल तर respect ने बोलू.",
        playful: "Banter ठीक आहे, पण respect important आहे.",
        safe: "मी थोडा space घेतो. Respect माझ्यासाठी important आहे."
      },
      native_devanagari: {
        bold: "अगर बात करनी है तो respect के साथ रखते हैं.",
        playful: "Banter ठीक है, but respect ज़रूरी है.",
        safe: "मैं थोड़ा space ले रहा हूँ. Respect मेरे लिए important है."
      },
      tanglish: {
        bold: "Pesanum na respect oda pesalam.",
        playful: "Banter okay, aana respect mukkiyam.",
        safe: "Naan konjam space edukkaren. Respect important."
      },
      mixed: {
        bold: "If we talk, respect ke saath rakhte hain.",
        playful: "Banter is fine, but respect non-negotiable.",
        safe: "I am taking a little space. Respect matters."
      }
    };
    const recommended_reply = "safe";
    return {
      replies: safeDistance[style] || safeDistance.english,
      recommended_reply,
      reply_strategy: refineStrategyWithGuidance(
        strategyFor({ recommended_reply, analysis, user_context }),
        retrieved_guidance
      )
    };
  }
  const contextReplies = contextReplyTemplates(style, context);
  if (contextReplies) {
    const recommended_reply = recommendReply({ score, analysis, user_context });
    return {
      replies: contextReplies,
      recommended_reply,
      reply_strategy: refineStrategyWithGuidance(
        strategyFor({ recommended_reply, analysis, user_context }),
        retrieved_guidance
      )
    };
  }
  const templates = {
    english: {
      bold: tentative ? "Fair. If you are actually up for it, let's pick a simple time and keep it easy." : "I like this energy. Let's make it a real plan.",
      playful: tentative ? "That sounds like a cautious yes. I'll take it, but only if the vibe stays good." : "Careful, this conversation is starting to feel dangerously easy.",
      safe: lowInterest ? "No pressure. We can leave it here and talk another time." : "Sounds good. Let's keep it easy and see what works."
    },
    hinglish: {
      bold: tentative ? "Fair, agar mood ho toh simple sa plan pakka kar lete hain." : "Mujhe ye vibe pasand aa rahi hai. Chalo isko real plan banate hain.",
      playful: tentative ? "Ye cautious yes jaisa lag raha hai. Theek hai, vibe good rahi toh main impress kar dunga." : "Careful, tumse baat karna thoda zyada easy lag raha hai.",
      safe: lowInterest ? "No pressure. Jab mood ho tab baat kar lenge." : "Sounds good, easy rakhte hain. Jo comfortable lage woh karte hain."
    },
    roman_marathi: {
      bold: tentative ? "Fair, mood asel tar ek simple plan pakka karu." : "Mala hi vibe avadli. Chal ek real plan karu.",
      playful: tentative ? "Ha cautious yes vattoy. Pan vibe changli thevli tar mi plan sambhalto." : "Careful, tujhyashi bolna khup easy hotay.",
      safe: lowInterest ? "No pressure. Mood asel tevha bolu." : "Chal, easy thevu. Comfortable asel tar baghu."
    },
    marathi_devanagari: {
      bold: "मला ही vibe आवडली. comfortable असेल तर एक simple plan करूया.",
      playful: "हा cautious yes वाटतोय. vibe छान राहिली तर plan मी सांभाळतो.",
      safe: lowInterest ? "No pressure. mood असेल तेव्हा बोलू." : "ठीक आहे, easy ठेवू. तुला comfortable असेल तर बघू."
    },
    native_devanagari: {
      bold: "मुझे ये vibe अच्छी लग रही है. comfortable हो तो एक simple plan बना लेते हैं.",
      playful: "ये थोड़ा cautious yes लग रहा है. vibe अच्छी रही तो plan मैं संभाल लूंगा.",
      safe: lowInterest ? "No pressure. जब mood हो तब बात कर लेंगे." : "ठीक है, easy रखते हैं. जो comfortable लगे वही करते हैं."
    },
    tanglish: {
      bold: tentative ? "Fair, unakku mood irundha simple plan fix pannalam." : "Indha vibe nalla irukku. Idha real plan aakalama?",
      playful: tentative ? "Idhu cautious yes madhiri irukku. Vibe good na plan naan paathukaren." : "Careful, un kooda pesradhu romba easy ah irukku.",
      safe: lowInterest ? "No pressure. Mood irundha apram pesalam." : "Seri, easy ah vechikalam. Comfortable na paakalam."
    },
    mixed: {
      bold: tentative ? "Fair, agar vibe right ho toh simple plan pakka karte hain." : "I like this vibe. Isko real plan banate hain.",
      playful: tentative ? "Cautious yes noted. Ab vibe good rakhni padegi." : "Careful, this chat is getting too easy to enjoy.",
      safe: lowInterest ? "No pressure. Jab comfortable ho tab baat karte hain." : "Easy rakhte hain. Comfortable lage toh plan kar lenge."
    }
  };

  const recommended_reply = recommendReply({ score, analysis, user_context });

  return {
    replies: templates[style] || templates.english,
    recommended_reply,
    reply_strategy: refineStrategyWithGuidance(
      strategyFor({ recommended_reply, analysis, user_context }),
      retrieved_guidance
    ),
    actionable_insights: nextAction
  };
}

async function replyGenerator({ analysis, score, turns, lang_code, language_style, script, user_context, retrieved_guidance }) {
  const guidance = Array.isArray(retrieved_guidance) ? retrieved_guidance : [];
  const system = [
    "You are Agent 5, the Reply Strategist for an AI Relationship Intelligence product.",
    "Generate exactly three natural next-message replies from speaker A to speaker B, plus a recommended reply and strategy.",
    "The replies must be distinct in tone: bold, playful, and safe, and should answer the actual last message.",
    "Match the chat language and style. If the chat is Hinglish, use natural Hinglish instead of formal English.",
    "You may receive curated internal relationship-psychology guidance. Use it only as supporting context, never as a substitute for the actual chat evidence.",
    "Never sound creepy, needy, manipulative, pressuring, or desperate. Keep replies short and sendable.",
    "If interest is low or red flags exist, recommend safe. If medium, recommend playful. If high, recommend bold or playful.",
    "Use optional user context to adapt strategy. Do not stereotype gender. If the goal is move on safely or the stage is ex, avoid pushy replies. If the goal is understand confusion, clarify gently. If the goal is know interest, use one low-pressure investment test.",
    "Return strict JSON with exactly this shape: {\"replies\":{\"bold\":\"string\",\"playful\":\"string\",\"safe\":\"string\"},\"recommended_reply\":\"bold|playful|safe\",\"reply_strategy\":{\"goal\":\"string\",\"tone\":\"string\",\"why_this_works\":\"string\",\"avoid\":[\"string\"]}}.",
    "Do not include markdown, comments, explanations outside JSON, or extra fields."
  ].join("\n");

  return callClaudeJson({
    model: models.sonnet,
    system,
    user: JSON.stringify({
      analysis,
      score,
      turns,
      lang_code,
      language_style,
      script,
      user_context,
      retrieved_guidance: guidance,
      required_schema: {
        replies: {
          bold: "string",
          playful: "string",
          safe: "string"
        },
        recommended_reply: "safe",
        reply_strategy: {
          goal: "string",
          tone: "string",
          why_this_works: "string",
          avoid: []
        }
      }
    }),
    mock: () => mockRepliesForStyle(inferStyle({ turns, lang_code, language_style, script }), {
      analysis,
      score: score && score.score,
      turns,
      user_context,
      retrieved_guidance: guidance
    })
  });
}

module.exports = replyGenerator;
