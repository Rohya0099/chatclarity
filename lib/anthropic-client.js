require("dotenv").config();

const Anthropic = require("@anthropic-ai/sdk");

const DEFAULT_SONNET_MODEL = "claude-sonnet-4-20250514";
const DEFAULT_HAIKU_MODEL = "claude-3-5-haiku-latest";

function shouldMock() {
  return process.env.MOCK_AI !== "false";
}

function getApiKey() {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || key === "your_key_here") {
    return null;
  }
  return key;
}

function createClient() {
  const apiKey = getApiKey();

  if (!apiKey) {
    if (shouldMock()) {
      return null;
    }

    throw new Error("ANTHROPIC_API_KEY is required when MOCK_AI=false.");
  }

  return new Anthropic({ apiKey });
}

function extractText(response) {
  return response.content
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("\n")
    .trim();
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    const firstBrace = text.indexOf("{");
    const lastBrace = text.lastIndexOf("}");

    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(text.slice(firstBrace, lastBrace + 1));
    }

    throw error;
  }
}

async function requestClaudeJson({ model, system, user }) {
  const client = createClient();
  const response = await client.messages.create({
    model,
    max_tokens: 1600,
    temperature: 0.2,
    system,
    messages: [
      {
        role: "user",
        content: `${user}\n\nReturn strict JSON only. Do not wrap it in markdown.`
      }
    ]
  });

  return parseJson(extractText(response));
}

async function callClaudeJson({ model, system, user, mock, forceMock = false }) {
  const mockValue = async () => (typeof mock === "function" ? mock() : mock);

  if (forceMock || shouldMock()) {
    return mockValue();
  }

  try {
    return await requestClaudeJson({ model, system, user });
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
  }

  try {
    return await requestClaudeJson({
      model,
      system: `${system}\n\nYour previous response was not valid JSON. Return only strict JSON matching the requested schema.`,
      user
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return mockValue();
    }

    throw error;
  }
}

module.exports = {
  callClaudeJson,
  createClient,
  models: {
    haiku: process.env.CLAUDE_HAIKU_MODEL || DEFAULT_HAIKU_MODEL,
    sonnet: process.env.CLAUDE_SONNET_MODEL || DEFAULT_SONNET_MODEL
  }
};
