# Security Checklist

Use this before deploying the AI Attraction Analyzer MVP.

## Frontend

- No secrets in `NEXT_PUBLIC_*` variables except the public API URL.
- No API keys, service-role keys, payment secrets, or observability secrets in frontend code.
- Validate screenshot file type before OCR.
- Limit screenshot upload size before OCR.
- Do not upload screenshots for OCR; keep browser OCR privacy-first.
- Do not store screenshots in local storage, backend storage, logs, or analytics.
- Show clear privacy copy when OCR runs locally.

## Backend

- Add and maintain a strict CORS allowlist per environment.
- Keep request body size limits enabled.
- Add rate limiting before any AI call.
- Keep basic input validation for missing, short, or invalid text.
- Add timeout handling around AI/provider calls.
- Return safe error messages without stack traces.
- Avoid logging full chat text, screenshots, secrets, API keys, or payment tokens.
- Add `helmet` security headers before public deployment.
- Add simple abuse protection for repeated requests, oversized payloads, and suspicious input.

## Deployment

- Use environment variables for all secrets.
- Never commit `.env` files.
- Enable HTTPS.
- Keep `/health` enabled for uptime checks.
- Add structured logs without sensitive content.
- Test invalid requests, oversized bodies, missing text, and unsupported origins.
- Verify `MOCK_AI=false` requires `ANTHROPIC_API_KEY` only on the server.
