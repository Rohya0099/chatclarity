"use strict";

const assert = require("assert");
const {
  normalizeMessageText,
  detectMergedTextRisk,
  cleanWhatsAppOcrMessages,
  isLikelyChatMessage
} = require("../lib/extraction-normalization");

function main() {
  const cases = [
    ["hi    how   are   you 😊", "hi how are you 😊"],
    ["hi how are you", "hi how are you"],
    ["Hey, are you free?", "Hey, are you free?"],
    ["Okay 😂", "Okay 😂"],
    ["I miss you... but it's fine", "I miss you... but it's fine"],
    ["Good night ❤️", "Good night ❤️"],
    ["kal   milte   hai?", "kal milte hai?"],
    ["tu   udya free ahes ka?  ", "tu udya free ahes ka?"]
  ];

  cases.forEach(([input, expected]) => {
    assert.strictEqual(normalizeMessageText(input), expected);
  });

  const merged = detectMergedTextRisk("Hey,areyoufree?");
  assert.strictEqual(merged.hasMergedTextRisk, true, "Merged OCR words should be flagged for review.");
  assert.strictEqual(normalizeMessageText("Hey,areyoufree?"), "Hey,areyoufree?");

  const noisyOcrText = [
    "How are you ணப",
    "28 pm",
    "Fine",
    "U?",
    "Ya fine 5 pm",
    "I want to ask you about 15.5 9",
    "Job 15.99 pm",
    "You have any ౦0601౧95",
    "I am waiting for joining, 5; 20)",
    "Letter 5.30 pm",
    "Oh great 12:50 pm",
    "So you are selected > 31 pm",
    "Today at 9:41 PM",
    "Sure ✓✓ 10:05 pm",
    "haanji 10.06 pm",
    "Wednesday, at 11:12 pm",
    "WhatsApp",
    "Type a message"
  ].join("\n");

  const cleaned = cleanWhatsAppOcrMessages(noisyOcrText);
  assert.deepStrictEqual(
    cleaned.messages.map((message) => message.text),
    [
      "How are you",
      "Fine",
      "U?",
      "Ya fine",
      "I want to ask you about job",
      "You have any openings",
      "I am waiting for joining letter",
      "Oh great",
      "So you are selected",
      "Sure",
      "haanji"
    ]
  );
  assert.strictEqual(isLikelyChatMessage("28 pm"), false);
  assert.strictEqual(isLikelyChatMessage("Job 15.99 pm"), false);
  assert.strictEqual(isLikelyChatMessage("Today at 9:41 PM"), false);
  assert.strictEqual(isLikelyChatMessage("Wednesday, at 11:12 pm"), false);
  assert.strictEqual(isLikelyChatMessage("Type a message"), false);
  assert.strictEqual(isLikelyChatMessage("How are you ணப"), true);
  assert.strictEqual(isLikelyChatMessage("Sure ✓✓ 10:05 pm"), true);
  assert.strictEqual(isLikelyChatMessage("haanji 10.06 pm"), true);

  console.log("Extraction normalization tests passed.");
}

try {
  main();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
