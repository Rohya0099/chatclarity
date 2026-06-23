require("dotenv").config();

const { Langfuse } = require("langfuse");
const Razorpay = require("razorpay");

const agent1 = require("./agents/agent1");
const agent2 = require("./agents/agent2");
const agent3 = require("./agents/agent3");
const agent4 = require("./agents/agent4");
const agent5 = require("./agents/agent5");
const agent6 = require("./agents/agent6");
const agent7 = require("./agents/agent7");
const { ContextStore } = require("./context-store");
const { retrieveGuidance } = require("./lib/rag/retriever");

const MAX_ATTEMPTS = 3;

function createLangfuse() {
  if (process.env.MOCK_LANGFUSE !== "false") return null;
  if (!process.env.LANGFUSE_PUBLIC_KEY || !process.env.LANGFUSE_SECRET_KEY) return null;

  return new Langfuse({
    publicKey: process.env.LANGFUSE_PUBLIC_KEY,
    secretKey: process.env.LANGFUSE_SECRET_KEY,
    baseUrl: process.env.LANGFUSE_BASE_URL
  });
}

function createRazorpay() {
  if (process.env.MOCK_RAZORPAY !== "false") return null;
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) return null;

  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
  });
}

function fallbackResult() {
  return {
    score: 50,
    label: "Interested",
    explanation: "Fallback result returned because quality checks did not pass.",
    psychology_read: [
      "The chat has some positive movement, but the evidence was not reliable enough to score precisely.",
      "Treat the next message as a low-pressure continuation.",
      "Avoid over-reading one line and focus on whether they keep investing."
    ],
    personality_read: "They are hard to read from this exchange. Treat their interest as uncertain until they invest more clearly.",
    replies: {
      bold: "I like talking with you. Want to continue this over a call sometime?",
      playful: "You are fun to chat with. Should we keep this streak going?",
      safe: "I enjoyed this conversation. Want to talk again later?"
    },
    recommended_reply: "safe",
    reply_strategy: {
      goal: "Keep the next move low-pressure because the analysis could not be verified.",
      tone: "calm and respectful",
      why_this_works: "It avoids over-reading the chat while leaving room for a natural continuation.",
      avoid: ["Do not pressure them", "Do not over-text", "Do not assume certainty"]
    },
    signals: [],
    emotional_investment: {
      user: 50,
      other_person: 50,
      balance: "unclear"
    },
    conversation_momentum: {
      level: "unclear",
      reason: "Fallback result does not have enough verified analysis to judge momentum."
    },
    attachment_clue: {
      style: "unknown",
      reason: "Fallback result cannot infer attachment pattern."
    },
    red_flags: [],
    green_flags: [],
    score_breakdown: {
      attraction_signals: 50,
      effort_balance: 0,
      momentum: 0,
      risk_penalty: 0,
      confidence_adjustment: 0
    },
    share_card: {
      title: "Interested (50/100)",
      subtitle: "Fallback result returned because quality checks did not pass.",
      watermark: "AI Attract",
      generated_at: new Date().toISOString()
    },
    fallback: true
  };
}

async function runAnalysis(input, deps = {}) {
  const contextStore = deps.contextStore || new ContextStore();
  const langfuse = deps.langfuse || createLangfuse();
  const razorpay = deps.razorpay || createRazorpay();
  const onStep = typeof deps.onStep === "function" ? deps.onStep : null;
  const trace = langfuse
    ? langfuse.trace({ name: "attraction-analysis", userId: input.userId || "anonymous" })
    : null;

  void razorpay;

  try {
    const intake = await agent1(input, { contextStore });
    if (onStep) onStep("Agent 1 Intake Result", intake);

    if (!intake.valid) {
      return {
        halted: true,
        reason: intake.reason || "invalid_input",
        intake
      };
    }

    const parsed = await agent2(intake);
    if (onStep) onStep("Agent 2 Parser Result", parsed);

    let refineHint = input.refine_hint || null;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      const initialAnalysis = await agent3(
        {
          turns: parsed.turns,
          one_sided: parsed.one_sided,
          timing_context: parsed.timing_context,
          user_context: parsed.user_context,
          userId: input.userId,
          refine_hint: refineHint
        },
        { contextStore }
      );
      const guidance = retrieveGuidance({
        signals: initialAnalysis.signals,
        label: initialAnalysis.intent,
        score: initialAnalysis.confidence_score || Math.round(Number(initialAnalysis.confidence || 0) * 100),
        conversationStage: parsed.user_context?.relationship_stage
      });
      const analysis = guidance.length
        ? await agent3(
          {
            turns: parsed.turns,
            one_sided: parsed.one_sided,
            timing_context: parsed.timing_context,
            user_context: parsed.user_context,
            userId: input.userId,
            refine_hint: refineHint,
            retrieved_guidance: guidance
          },
          { contextStore }
        )
        : initialAnalysis;
      if (onStep) onStep("Agent 3 Analysis Result", analysis);

      const [score, replies] = await Promise.all([
        agent4(analysis),
        agent5({
          analysis,
          score: null,
          turns: parsed.turns,
          lang_code: intake.lang_code,
          script: intake.script,
          language_style: intake.language_style,
          user_context: parsed.user_context,
          retrieved_guidance: guidance
        })
      ]);
      if (onStep) onStep("Agent 4 Score", score);
      if (onStep) onStep("Agent 5 Replies", replies);

      const quality = await agent6({ analysis, score, replies, attempt });
      if (onStep) onStep("Agent 6 Judge Result", quality);

      if (quality.pass) {
        const delivery = await agent7(
          {
            userId: input.userId,
            plan: input.plan,
            analysis,
            score,
            replies
          },
          { contextStore }
        );
        if (onStep) onStep("Agent 7 Final Delivery Result", delivery);
        return delivery;
      }

      if (attempt >= MAX_ATTEMPTS || quality.fallback) {
        return fallbackResult();
      }

      refineHint = quality.refine_hint;
    }

    return fallbackResult();
  } catch (error) {
    if (trace) {
      trace.event({ name: "pipeline-error", metadata: { message: error.message } });
    }

    throw error;
  } finally {
    if (langfuse) {
      await langfuse.flushAsync();
    }
  }
}

async function runDemo() {
  const result = await runAnalysis({
    userId: "demo-user",
    plan: "free",
    text: "Me: Hey, had fun talking yesterday.\nThem: Same here, you are easy to talk to.\nMe: Want to grab coffee?\nThem: Maybe Friday? :)"
  });

  console.log(JSON.stringify(result, null, 2));
}

if (require.main === module && process.argv.includes("--demo")) {
  runDemo().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = {
  runAnalysis,
  fallbackResult,
  createLangfuse,
  createRazorpay
};
