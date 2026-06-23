"use strict";

require("dotenv").config({ path: ".env.local" });
require("dotenv").config();

const { getFeedbackCount } = require("../lib/feedback-store");

async function main() {
  const result = await getFeedbackCount();
  console.log(JSON.stringify({
    storage: result.storage,
    configured: result.configured,
    persisted_count: result.persisted_count,
    fallback_count: result.fallback_count,
    status: result.status
  }, null, 2));

  if (result.configured && result.status !== "ok") {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(JSON.stringify({
    storage: "unknown",
    configured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
    status: error.code || "feedback_count_failed"
  }, null, 2));
  process.exitCode = 1;
});
