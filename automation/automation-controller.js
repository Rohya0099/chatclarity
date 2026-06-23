"use strict";

const { createRiskDecision } = require("./risk-engine");
const { createApprovalRequest, findDuplicatePendingApproval } = require("./approval-store");
const { executeAction } = require("./executor");
const { sendApprovalRequest } = require("../lib/telegram");

function safeLog(level, message, metadata = {}) {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    eventId: metadata.eventId,
    type: metadata.type,
    status: metadata.status,
    error: metadata.error
  };

  if (level === "error") {
    console.error(JSON.stringify(entry));
    return;
  }

  if (level === "warn") {
    console.warn(JSON.stringify(entry));
    return;
  }

  console.log(JSON.stringify(entry));
}

function normalizeEvent(event) {
  const safeEvent = event && typeof event === "object" ? event : {};
  return {
    ...safeEvent,
    id: safeEvent.id || safeEvent.eventId || null,
    type: String(safeEvent.type || "UNKNOWN").trim().toUpperCase(),
    payload: safeEvent.payload && typeof safeEvent.payload === "object" ? safeEvent.payload : {}
  };
}

async function handleEvent(event) {
  const safeEvent = normalizeEvent(event);

  try {
    const decision = createRiskDecision(safeEvent);

    if (!decision.requiresApproval) {
      const result = await executeAction({
        ...safeEvent.payload,
        type: safeEvent.type,
        eventId: safeEvent.id
      }, true);

      safeLog("info", "Automation event auto-executed.", {
        eventId: safeEvent.id,
        type: safeEvent.type,
        status: "AUTO_EXECUTED"
      });

      return {
        status: "AUTO_EXECUTED",
        decision,
        result
      };
    }

    const duplicateApproval = findDuplicatePendingApproval(safeEvent, decision);
    if (duplicateApproval) {
      safeLog("info", "Duplicate pending approval suppressed.", {
        eventId: safeEvent.id,
        type: safeEvent.type,
        status: "DUPLICATE_PENDING_APPROVAL"
      });

      return {
        status: "DUPLICATE_PENDING_APPROVAL",
        existingApprovalId: duplicateApproval.id,
        decision
      };
    }

    const approval = createApprovalRequest(safeEvent, decision);
    let notificationSent = true;
    try {
      await sendApprovalRequest(approval);
    } catch (notificationError) {
      notificationSent = false;
      safeLog("warn", "Approval request stored but Telegram notification failed.", {
        eventId: safeEvent.id,
        type: safeEvent.type,
        status: "WAITING_APPROVAL",
        error: notificationError instanceof Error ? notificationError.message : "Unknown notification error"
      });
    }

    safeLog("info", "Automation event waiting for approval.", {
      eventId: safeEvent.id,
      type: safeEvent.type,
      status: "WAITING_APPROVAL"
    });

    return {
      status: "WAITING_APPROVAL",
      approvalId: approval.id,
      decision,
      notificationSent
    };
  } catch (error) {
    safeLog("error", "Automation controller failed.", {
      eventId: safeEvent.id,
      type: safeEvent.type,
      status: "ERROR",
      error: error instanceof Error ? error.message : "Unknown error"
    });

    return {
      status: "ERROR",
      decision: createRiskDecision(safeEvent),
      error: "Automation controller failed safely."
    };
  }
}

module.exports = {
  handleEvent
};
