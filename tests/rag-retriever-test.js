"use strict";

const assert = require("assert");
const { retrieveGuidance } = require("../lib/rag/retriever");

function topicsFor(query) {
  return retrieveGuidance(query).map((item) => item.topic);
}

function main() {
  const ghostingTopics = topicsFor({
    signals: [{ type: "ghosting_risk" }, { type: "dry_replies" }],
    label: "Curious",
    score: 34,
    conversationStage: "New chat"
  });
  assert(ghostingTopics.includes("ghosting"), "ghosting signal should retrieve ghosting guidance");

  const dryTopics = topicsFor({
    signals: [{ type: "dry_replies" }, { type: "reply_effort" }],
    label: "Not interested",
    score: 20,
    conversationStage: "Crush"
  });
  assert(dryTopics.includes("dry-texting"), "dry reply signal should retrieve dry-texting guidance");

  const attachmentTopics = topicsFor({
    signals: [{ type: "attachment_clue" }, { type: "avoidance" }],
    label: "Interested",
    score: 58,
    conversationStage: "Situationship"
  });
  assert(attachmentTopics.includes("attachment-styles"), "attachment clue should retrieve attachment-styles guidance");

  console.log("RAG retriever tests passed.");
}

try {
  main();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
