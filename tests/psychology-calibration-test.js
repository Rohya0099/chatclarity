require("dotenv").config();

process.env.MOCK_AI = "true";
process.env.MOCK_SUPABASE = "true";
process.env.MOCK_RAZORPAY = "true";
process.env.MOCK_LANGFUSE = "true";
process.env.MOCK_REDIS = "true";

const assert = require("assert");
const agent3 = require("../agents/agent3");
const agent4 = require("../agents/agent4");

const contextStore = { getHistory: async () => [] };
const user_context = {
  source: "text",
  relationship_stage: "Established chat",
  goal: "Know interest"
};

const fixtures = [
  {
    name: "flirting chat",
    turns: [
      ["A", "You always have a comeback ready."],
      ["B", "Only because you make it too easy 😉"],
      ["A", "So you admit I am fun?"],
      ["B", "Haha maybe. I like compliments from you 😏"],
      ["A", "Coffee this weekend?"],
      ["B", "Smooth. Saturday could work, but impress me."]
    ],
    expect: ({ score, analysis }) => {
      assert(score.score >= 60 && score.score <= 85, "flirting attraction should be 60-85");
      assert(analysis.signals.some((signal) => signal.type === "flirting"), "flirting signal should be detected");
      assert(analysis.ghosting_risk.score <= 30, "flirting should not look high ghost-risk");
    }
  },
  {
    name: "friendship chat",
    turns: [
      ["A", "Movie night again this week?"],
      ["B", "Yes, our terrible movie tradition must continue haha"],
      ["A", "You trust my taste now?"],
      ["B", "Comfortably no, but that is the fun part."],
      ["A", "Friday?"],
      ["B", "Friday works. Same snacks as last time."]
    ],
    expect: ({ score, analysis }) => {
      assert(score.score >= 20 && score.score <= 40, "friendship attraction should stay 20-40");
      assert(analysis.conversation_health.score >= 70, "friendship health should stay high");
      assert(analysis.ghosting_risk.score >= 5 && analysis.ghosting_risk.score <= 30, "friendship should be low ghost-risk");
      assert(analysis.signals.some((signal) => signal.type === "friendship_comfort"), "friendship comfort should be detected");
    }
  },
  {
    name: "emotional-support chat",
    turns: [
      ["A", "I am glad you told me what was going on."],
      ["B", "That means a lot. You are one of the few people who listens."],
      ["A", "Always. How are you feeling now?"],
      ["B", "Better honestly. You make my day better when things feel heavy."],
      ["A", "I am here."],
      ["B", "Thank you. I do not say this to many people."]
    ],
    expect: ({ analysis }) => {
      assert(analysis.emotional_trust.score >= 70, "emotional trust should be high");
      assert(analysis.conversation_health.score >= 70, "supportive chat should be healthy");
      assert(analysis.ghosting_risk.score <= 30, "emotional trust should lower ghosting risk");
    }
  },
  {
    name: "mixed-signals chat",
    turns: [
      ["A", "I liked talking last night."],
      ["B", "Same, you are sweet 😊"],
      ["A", "Want to meet tomorrow?"],
      ["B", "Maybe, this week is messy."],
      ["A", "No pressure."],
      ["B", "I do want to, just not sure when yet."]
    ],
    expect: ({ score, analysis }) => {
      assert(score.score >= 45 && score.score <= 75, "mixed signals should stay in a middle attraction range");
      assert(analysis.signals.some((signal) => signal.type === "mixed_signals"), "mixed signal should be detected");
      assert(analysis.ghosting_risk.score < 50, "mixed signals alone should not create high ghosting risk");
    }
  },
  {
    name: "one-sided effort chat",
    turns: [
      ["A", "Hey, how was your day?"],
      ["B", "ok"],
      ["A", "Want to catch up this weekend? I found a place you might like."],
      ["B", "busy"],
      ["A", "No worries, maybe another time."],
      ["B", "yeah"]
    ],
    expect: ({ score, analysis }) => {
      assert(score.score >= 0 && score.score <= 25, "one-sided effort attraction should be 0-25");
      assert(score.score > 10, "non-abusive low-interest chats should not collapse to near-zero");
      assert(analysis.ghosting_risk.score >= 60, "repeated disengagement should raise ghosting risk");
      assert(analysis.reciprocity.score <= 35, "one-sided effort should have low reciprocity");
    }
  }
];

async function runFixture(fixture) {
  const turns = fixture.turns.map(([speaker, text]) => ({ speaker, text }));
  const analysis = await agent3(
    { turns, one_sided: false, user_context },
    { contextStore }
  );
  const score = await agent4(analysis);
  fixture.expect({ analysis, score });
  return {
    name: fixture.name,
    attraction: score.score,
    health: analysis.conversation_health.score,
    emotional_trust: analysis.emotional_trust.score,
    reciprocity: analysis.reciprocity.score,
    ghosting: analysis.ghosting_risk.score
  };
}

(async () => {
  const results = [];
  for (const fixture of fixtures) {
    results.push(await runFixture(fixture));
  }
  console.log(JSON.stringify(results, null, 2));
})().catch((error) => {
  console.error("Psychology calibration test failed");
  console.error(error);
  process.exitCode = 1;
});
