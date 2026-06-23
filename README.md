# AI Attract MVP

MVP for a multi-agent AI-powered chat attraction analyzer with a Next.js UI and Vercel-compatible API routes.

## What Is Included

- `agents/agent1.js` through `agents/agent7.js`
- `orchestrator.js` with the full feedback loop
- Agent 4 and Agent 5 run in parallel with `Promise.all()`
- `queue-worker.js` using BullMQ and ioredis
- `context-store.js` using Redis with 7-day history TTL and in-memory fallback
- `app/` Next.js App Router frontend and API routes
- `.env.example` with Anthropic, Redis, Supabase, Razorpay, and Langfuse keys
- Mock Claude, Supabase, Razorpay, and Langfuse behavior by default

## Agent Flow

1. Agent 1 validates input, detects language, sanitizes text, and enforces monthly limits.
2. Agent 2 parses the chat into speaker turns and flags one-sided conversations.
3. Agent 3 analyzes attraction signals using Redis user history and optional `refine_hint`.
4. Agent 4 scores the result while Agent 5 generates replies in parallel.
5. Agent 6 judges quality and either passes, sends a `refine_hint`, or triggers fallback after 3 attempts.
6. Agent 7 formats the result, saves history asynchronously, and returns a share card with a watermark for free users.

## Setup

Windows PowerShell:

```powershell
npm install
copy .env.example .env
npm run test:pipeline
```

The scaffold runs with mocks by default:

```powershell
npm run test:pipeline
```

## Local UI

Run the app:

```powershell
npm run dev
```

Open the UI at the local address printed by Next.js.

Screenshot OCR is available in the browser through Tesseract.js. It is free and runs client-side for uploaded PNG/JPG screenshots, then places extracted text into the paste-chat box for review before analysis. OCR quality depends on screenshot clarity and available Tesseract language data.

## API Route

The analyzer API runs as a Next.js route at:

```text
/api/analyze
```

Test locally after starting `npm run dev`:

```powershell
npm.cmd run test:api
```

Test with curl:

```bash
curl -X POST /api/analyze \
  -H "Content-Type: application/json" \
  -d "{\"text\":\"your chat here\",\"userId\":\"u1\",\"tier\":\"free\"}"
```

The API accepts:

```json
{
  "text": "chat conversation here",
  "userId": "test_user",
  "tier": "free"
}
```

Run the API smoke test:

```powershell
npm.cmd run test:api
```

Run the backend security smoke test:

```powershell
npm.cmd run test:security
```

To use real services, fill `.env` and set the relevant mock flags to `false`:

```env
ANTHROPIC_API_KEY=your_real_key_here
CLAUDE_SONNET_MODEL=claude-sonnet-4-20250514
MOCK_AI=false
MOCK_REDIS=false
MOCK_SUPABASE=false
MOCK_RAZORPAY=false
MOCK_LANGFUSE=false
```

For Claude-only production intelligence while keeping the other integrations mocked:

```env
ANTHROPIC_API_KEY=your_real_key_here
CLAUDE_SONNET_MODEL=claude-sonnet-4-20250514
MOCK_AI=false
MOCK_REDIS=true
MOCK_SUPABASE=true
MOCK_RAZORPAY=true
MOCK_LANGFUSE=true
```

Then run:

```powershell
npm.cmd run dev
```

When `MOCK_AI=false`, Agents 3, 5, and 6 call Claude. If `ANTHROPIC_API_KEY` is missing, the server throws a clear configuration error.

Run one direct Claude test:

```powershell
npm.cmd run test:claude
```

Warning: `npm.cmd run test:claude` uses the real Claude API and may cost money. Normal local tests keep `MOCK_AI=true`.

## Queue Worker

Start Redis locally, then run:

```powershell
npm run worker
```

Enqueue from application code:

```js
const { createAnalysisQueue } = require("./queue-worker");

async function main() {
  const queue = createAnalysisQueue();
  await queue.add("analyze-chat", {
    userId: "user_123",
    plan: "free",
    text: "Me: Hey\nThem: Hey :)"
  });
}

main();
```

## Programmatic Use

```js
const { runAnalysis } = require("./orchestrator");

async function main() {
  const result = await runAnalysis({
    userId: "user_123",
    plan: "free",
    text: "Me: Had fun yesterday\nThem: Same, let's do it again"
  });

  console.log(result);
}

main();
```

## Fallback Contract

If Agent 6 fails quality checks after 3 attempts, the orchestrator returns:

```json
{
  "score": 50,
  "label": "Interested",
  "explanation": "Fallback result returned because quality checks did not pass.",
  "psychology_read": ["..."],
  "personality_read": "...",
  "replies": {
    "bold": "...",
    "playful": "...",
    "safe": "..."
  },
  "signals": [],
  "share_card": {
    "title": "Interested (50/100)",
    "subtitle": "...",
    "watermark": "AI Attract",
    "generated_at": "..."
  },
  "fallback": true
}
```

## Notes

- Claude calls are routed through `lib/anthropic-client.js`.
- Agent outputs are structured JSON.
- Agent 7 saves Supabase history asynchronously and does not block the response.
- Razorpay is scaffolded as a backend dependency only; no payment UI is included.
- `npm run test:pipeline` exercises the backend pipeline locally with mock Claude, Redis, Supabase, Razorpay, and Langfuse behavior.
