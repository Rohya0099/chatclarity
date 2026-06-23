# AI Attraction Analyzer Launch Checklist

## Environment Variables

- `NEXT_PUBLIC_SITE_URL`: final production URL, for example `https://ai-attraction-analyzer.com`.
- `NEXT_PUBLIC_GA_MEASUREMENT_ID`: GA4 measurement ID. Leave empty to disable GA4.
- `NEXT_PUBLIC_CLARITY_PROJECT_ID`: Microsoft Clarity project ID. Leave empty to disable Clarity.
- `ANTHROPIC_API_KEY`: required when `MOCK_AI` is not enabled.
- `CLAUDE_HAIKU_MODEL`: default lightweight model.
- `CLAUDE_SONNET_MODEL`: default higher-quality model.
- `SUPABASE_URL`: Supabase project URL for feedback persistence.
- `SUPABASE_SERVICE_ROLE_KEY`: server-only Supabase service role key for feedback writes/counts.
- `REQUEST_BODY_LIMIT`: analyzer request body limit, default `128kb`.
- `ANALYZE_RATE_LIMIT_PER_MINUTE`: analyzer rate limit, default `20`.
- `ANALYSIS_TIMEOUT_MS`: analyzer timeout, default `15000`.
- `FREE_MONTHLY_LIMIT`: frontend free-analysis limit, default `3`.
- `PRO_MONTHLY_LIMIT`: future paid-analysis limit, default `1000`.

Do not expose `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, or other server secrets as `NEXT_PUBLIC_*` variables.

## Supabase Setup

- Create the `public.feedback` table using `SUPABASE_SETUP.md`.
- Enable RLS and keep public client access locked down.
- Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Vercel environment variables.
- Submit one test feedback item from production.
- Run `npm.cmd run feedback:count` locally with production-equivalent Supabase variables to verify persisted feedback count.
- Confirm feedback fallback behavior by temporarily omitting Supabase variables in a local environment and submitting feedback; the API should still return success and log `memory_fallback`.

## Vercel Setup

- Set framework preset to Next.js.
- Build command: `npm run build`.
- Output directory: `.next` by default.
- Install command: `npm install`.
- Node version: 20 or newer.
- Confirm `/api/analyze` and `/api/feedback` run as Node.js routes.
- Keep `orchestrator.js` in the deployment because `/api/analyze` imports `runAnalysis` from it.
- Use `npm run start` only for local production parity; Vercel does not need the legacy orchestrator start command.

## Domain Setup

- Add the production domain in Vercel.
- Configure DNS records exactly as Vercel recommends.
- Set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS domain.
- Update `public/robots.txt` and `public/sitemap.xml` if the final domain is not `https://ai-attraction-analyzer.vercel.app`.
- Verify HTTPS, apex/root domain redirect behavior, and `www` redirect behavior.

## Analytics Setup

- Add `NEXT_PUBLIC_GA_MEASUREMENT_ID` for GA4.
- Add `NEXT_PUBLIC_CLARITY_PROJECT_ID` for Microsoft Clarity.
- Confirm these GA4 events appear in DebugView or Realtime:
  - `analysis_started`
  - `analysis_completed`
  - `screenshot_uploaded`
  - `pricing_page_viewed`
  - `upgrade_clicked`
  - `feedback_submitted`
- Confirm no chat text, OCR text, screenshots, comments, or analysis payloads are sent in analytics events.
- Confirm Clarity masking is active before sending real traffic.

## Post-Launch Monitoring

- Smoke test `GET /`, `/pricing`, `/privacy`, `/terms`, `/robots.txt`, and `/sitemap.xml`.
- Smoke test `POST /api/analyze` with a short non-sensitive sample chat.
- Smoke test `POST /api/feedback` with a non-sensitive test payload.
- Check Vercel function logs for API errors, timeouts, and rate-limit behavior.
- Check Supabase feedback count after test feedback.
- Check GA4 Realtime and Clarity project status.
- Watch for analysis timeout frequency and user-facing error messages during the first day.
- Re-run `npm.cmd run build` and `npm.cmd run check` before promoting major changes.
