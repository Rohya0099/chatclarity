"use strict";

const { getApprovalById, updateApprovalStatus } = require("./approval-store");
const { executeAction } = require("./executor");

const VALID_ACTIONS = new Set(["approve", "reject"]);

function normalizeAction(action) {
  return String(action || "").trim().toLowerCase();
}

async function handleApprovalDecision({ approvalId, action }) {
  const safeApprovalId = String(approvalId || "").trim();
  const safeAction = normalizeAction(action);
  console.log("Approval decision received:", safeAction, safeApprovalId);

  try {
    if (!safeApprovalId || !safeAction) {
      return {
        success: false,
        error: "Missing approval data",
        statusCode: 400
      };
    }

    if (!VALID_ACTIONS.has(safeAction)) {
      return {
        success: false,
        error: "Invalid approval action",
        statusCode: 400
      };
    }

    const approval = getApprovalById(safeApprovalId);

    if (!approval) {
      return {
        success: false,
        error: "Invalid approval id",
        statusCode: 404
      };
    }

    if (approval.status !== "pending") {
      return {
        success: false,
        error: "Already handled",
        statusCode: 400,
        status: approval.status
      };
    }

    if (safeAction === "reject") {
      const rejected = updateApprovalStatus(safeApprovalId, "rejected");
      console.log("Approval status updated:", rejected.status);
      return {
        success: true,
        status: "rejected",
        approvalId: safeApprovalId,
        approval: rejected
      };
    }

    const approved = updateApprovalStatus(safeApprovalId, "approved");
    console.log("Approval status updated:", approved.status);
    console.log("Executing action:", approved.type || approved.payload?.type);
    const executionResult = await executeAction({
      type: approved.type,
      payload: approved.payload,
      eventId: approved.eventId
    }, true);
    console.log("Execution completed");

    return {
      success: true,
      status: "approved",
      approvalId: safeApprovalId,
      approval: approved,
      result: executionResult
    };
  } catch (error) {
    console.error("Execution failed:", error.message);
    throw error;
  }
}

module.exports = {
  handleApprovalDecision
};
