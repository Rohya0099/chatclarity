# Security, Privacy, and Safe Learning Audit

Last updated: 2026-06-11

## Deployment Architecture

AI Attraction Analyzer is intended to deploy as a single Vercel Next.js app. The production analyzer endpoint is:

```text
/api/analyze
```

The frontend should call this same-origin route. A separate public Express API is not required for production.

## Data Collected

The app may process these values for one analysis request:

- Confirmed chat text submitted by the user for analysis.
- Optional user context selected in the UI.
- Source type such as text, screenshot, or manual review.
- OCR quality metadata after local screenshot extraction.
- Result metadata needed to render the response.

Privacy-safe analytics may collect only:

- Analysis count.
- Source type.
- Score bucket, not exact score.
- Confidence bucket.
- Share click yes/no.
- Upgrade click yes/no.
- Extraction confidence bucket.
- Error code.
- Timestamp.
- Anonymous session id.

## Data Never Stored For Learning

The safe learning foundation must never store:

- Raw chats.
- Message arrays.
- Screenshots.
- Uploaded images.
- OCR text.
- Raw input.
- Names, emails, phone numbers, addresses, or account identifiers.
- API keys, auth headers, cookies, tokens, or secrets.

## Screenshot And OCR Privacy

Screenshot OCR runs in the browser with Tesseract.js. Uploaded screenshot files are converted to object URLs locally, processed locally, and cleared after extraction or session cleanup. The backend receives only the confirmed reviewed conversation text when the user chooses to analyze.

## Chat Storage Policy

The frontend stores only local usage counters and score summaries. Full chat history is not stored permanently by the frontend. The backend analysis route logs request metadata such as text length, source, and status, but does not log raw message content.

Supabase history saving, if enabled, must store result cards or summaries only. Do not store raw conversations in Supabase history tables.

Queue-based analysis should not be used for public user chat payloads unless the queue retention policy is configured to avoid persistent raw chat storage.

## Safe Self-Learning

The helper at `lib/analytics/safe-events.js` provides `trackSafeEvent(eventName, metadata)`.

Rules enforced by the helper:

- Only whitelisted metadata keys are retained.
- Chat, messages, text, screenshot, image, OCR, raw input, content, tokens, secrets, emails, phones, and names are removed.
- Scores and confidence values are converted to buckets.
- No raw user conversation is stored or logged.

Safe analytics events are intended for aggregate product quality metrics only.

## Secrets That Must Stay Server-Side

Never expose these in frontend code, public files, or `NEXT_PUBLIC_*` variables:

- `ANTHROPIC_API_KEY`
- `RAZORPAY_KEY_SECRET`
- `SUPABASE_SERVICE_ROLE_KEY`
- `TELEGRAM_BOT_TOKEN`
- `LANGFUSE_SECRET_KEY`
- Redis URLs containing passwords

Only non-secret public configuration may use `NEXT_PUBLIC_*`.

## API Security Checklist

`/api/analyze` includes:

- Same-origin Vercel API route.
- In-memory per-instance rate limiting.
- Request body size limit.
- Analysis timeout protection.
- Maximum text length validation.
- Structured message validation.
- Safe JSON errors without stack traces.
- No raw user input in server logs.
- Security response headers.
- Explicit Node.js runtime.

## Deployment Checklist

Before production deployment:

- Confirm `.env` and `.env.local` are not committed.
- Confirm `.env.example` contains placeholders only.
- Set real secrets only in Vercel environment variables.
- Keep all secret variables server-side.
- Do not create `NEXT_PUBLIC_*` variables for secrets.
- Confirm `robots.txt` and `sitemap.xml` match the final production domain.
- Run `npm.cmd run check`.
- Run `npm.cmd run build`.
- Run `npm.cmd run test:security`.
- Run `npm.cmd run test:extraction`.
- Smoke test `POST /api/analyze` in the deployed preview.
