"use strict";

require("dotenv").config();

const { emitEvent, registerAutomationController, clearEventBusForTests } = require("./event-bus");
const { handleEvent } = require("./automation-controller");

async function main() {
  clearEventBusForTests();
  registerAutomationController(handleEvent);

  const success = await emitEvent("ANALYSIS_COMPLETED", {
    userId: "test_user",
    tier: "free",
    score: 72,
    label: "Very interested",
    language_style: "hinglish",
    processing_time_ms: 345,
    source: "manual_review"
  }, { source: "test-real-events" });

  const lowOcr = await emitEvent("OCR_CONFIDENCE_LOW", {
    userId: "test_user",
    confidence: 32,
    warningsCount: 7,
    source: "ocr"
  }, { source: "test-real-events" });

  const failed = await emitEvent("ANALYSIS_FAILED", {
    userId: "test_user",
    reason: "analysis_failed",
    statusCode: 500
  }, { source: "test-real-events" });

  console.log(JSON.stringify({
    ok: true,
    events: [
      { type: success.event.type, eventId: success.event.id },
      { type: lowOcr.event.type, eventId: lowOcr.event.id },
      { type: failed.event.type, eventId: failed.event.id }
    ]
  }, null, 2));
}

main().catch((error) => {
  console.error(JSON.stringify({
    ok: false,
    error: error.message
  }, null, 2));
  process.exitCode = 1;
});
