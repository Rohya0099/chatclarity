require("dotenv").config();

const { runAnalysis } = require("../orchestrator");

function hasApiKey() {
  return Boolean(process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY !== "your_key_here");
}

async function main() {
  if (process.env.MOCK_AI !== "false") {
    console.error("Claude one-shot test requires MOCK_AI=false.");
    console.error("Set MOCK_AI=false in .env before running this script.");
    process.exitCode = 1;
    return;
  }

  if (!hasApiKey()) {
    console.error("Claude one-shot test requires ANTHROPIC_API_KEY.");
    console.error("Add your real Anthropic API key to .env before running this script.");
    process.exitCode = 1;
    return;
  }

  console.log("Running one real Claude analysis. This may cost money.");

  const result = await runAnalysis({
    userId: "claude_one_shot",
    plan: "free",
    text: [
      "Me: Coffee this week?",
      "Them: Haha maybe, Friday could work."
    ].join("\n")
  });

  console.log("\nFinal score:", result.score);
  console.log("Label:", result.label);
  console.log("Explanation:", result.explanation);
  console.log("Replies:");
  console.log(JSON.stringify(result.replies, null, 2));
}

main().catch((error) => {
  console.error("\nClaude one-shot test failed.");
  console.error(error);
  process.exitCode = 1;
});
