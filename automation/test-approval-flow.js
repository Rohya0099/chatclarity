"use strict";

require("dotenv").config();

const { handleEvent } = require("./automation-controller");

async function main() {
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_ADMIN_CHAT_ID) {
    throw new Error("TELEGRAM_BOT_TOKEN and TELEGRAM_ADMIN_CHAT_ID are required for this Telegram approval test.");
  }

  const event = {
    id: `test-refund-${Date.now()}`,
    type: "REFUND_REQUEST",
    timestamp: new Date().toISOString(),
    payload: {
      userId: "test_user",
      amount: 800,
      currency: "INR",
      paymentId: "pay_test_approval",
      reason: "Test refund above approval threshold."
    }
  };

  const result = await handleEvent(event);

  if (result.status !== "WAITING_APPROVAL" || !result.approvalId) {
    throw new Error(`Expected WAITING_APPROVAL, got ${result.status}`);
  }

  console.log(JSON.stringify({
    ok: true,
    status: result.status,
    approvalId: result.approvalId,
    riskLevel: result.decision.riskLevel,
    requiresApproval: result.decision.requiresApproval
  }, null, 2));
}

main().catch((error) => {
  console.error(JSON.stringify({
    ok: false,
    error: error.message
  }, null, 2));
  process.exitCode = 1;
});
