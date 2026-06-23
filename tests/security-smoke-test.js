"use strict";

const API_URL = process.env.API_URL || "http://127.0.0.1:3001";
const ANALYZE_URL = process.env.ANALYZE_URL || `${API_URL}/api/analyze`;
const RATE_LIMIT = Number(process.env.ANALYZE_RATE_LIMIT_PER_MINUTE || 20);

async function postAnalyze(body) {
  const response = await fetch(ANALYZE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  let json = null;
  try {
    json = await response.json();
  } catch (error) {
    json = { parseError: error.message };
  }

  return {
    status: response.status,
    json
  };
}

function assertStatus(name, actual, expected) {
  if (actual !== expected) {
    throw new Error(`${name} expected status ${expected}, got ${actual}`);
  }
}

async function runTest(name, fn) {
  try {
    const result = await fn();
    console.log(`PASS ${name}`, JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(`FAIL ${name}: ${error.message}`);
    throw error;
  }
}

async function main() {
  console.log(`Security smoke test target: ${ANALYZE_URL}`);

  await runTest("valid /analyze returns 200", async () => {
    const result = await postAnalyze({
      text: "Me: Hey, coffee this week?\nThem: Maybe Friday works.",
      userId: "security_valid",
      tier: "free"
    });
    assertStatus("valid /analyze", result.status, 200);
    return result;
  });

  await runTest("empty text returns 400", async () => {
    const result = await postAnalyze({
      text: "",
      userId: "security_empty",
      tier: "free"
    });
    assertStatus("empty text", result.status, 400);
    return result;
  });

  await runTest("too-short text returns 400", async () => {
    const result = await postAnalyze({
      text: "hi",
      userId: "security_short",
      tier: "free"
    });
    assertStatus("too-short text", result.status, 400);
    return result;
  });

  await runTest("oversized text returns 400", async () => {
    const result = await postAnalyze({
      text: "Me: hello\nThem: hi\n".repeat(400),
      userId: "security_large",
      tier: "free"
    });
    assertStatus("oversized text", result.status, 400);
    return {
      status: result.status,
      code: result.json?.error?.code
    };
  });

  await runTest("structured messages payload works", async () => {
    const result = await postAnalyze({
      mode: "structured",
      messages: [
        { speaker: "Me", text: "Coffee Friday?" },
        { speaker: "Them", text: "Maybe, sounds nice." }
      ],
      text: "Me: Coffee Friday?\nThem: Maybe, sounds nice.",
      userId: "security_structured",
      tier: "free"
    });
    assertStatus("structured messages", result.status, 200);
    return result;
  });

  await runTest("invalid structured messages returns 400", async () => {
    const result = await postAnalyze({
      mode: "structured",
      messages: "not-an-array",
      text: "Me: Coffee Friday?\nThem: Maybe.",
      userId: "security_bad_structured",
      tier: "free"
    });
    assertStatus("invalid structured messages", result.status, 400);
    return result;
  });

  await runTest("rate limit triggers 429", async () => {
    let rateLimited = null;
    for (let index = 0; index < RATE_LIMIT + 5; index += 1) {
      const result = await postAnalyze({
        text: `Me: Test ${index}\nThem: Okay, maybe later.`,
        userId: `security_rate_${index}`,
        tier: "free"
      });

      if (result.status === 429) {
        rateLimited = result;
        break;
      }
    }

    if (!rateLimited) {
      throw new Error(`Rate limit did not trigger after ${RATE_LIMIT + 5} requests.`);
    }

    return rateLimited;
  });
}

main().catch((error) => {
  if (error.cause?.code === "ECONNREFUSED" || /fetch failed/i.test(error.message)) {
    console.error(`Could not reach the API server at ${API_URL}.`);
    console.error("Start it in another PowerShell window with:");
    console.error("  npm.cmd run dev");
  }
  process.exitCode = 1;
});
