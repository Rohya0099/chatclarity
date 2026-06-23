# NEXUS Vercel Preview Guide

## Connect Repository

1. Push the repository to GitHub.
2. Import the GitHub repository in Vercel.
3. Use the Next.js preset.
4. Confirm the build command is `npm run build`.
5. Confirm the install command is `npm install`.

## Phase 29 Private Preview Gate

Keep the deployment private until these are true:

- Preview URL is created and recorded in `docs/PRIVATE_PREVIEW_FEEDBACK.md`.
- `AI_API_KEY` is not configured unless explicitly testing real-provider consent flow.
- `npm run check`, `npm run build`, and `npm run test` pass locally after any preview fixes.
- Route smoke checks pass against the preview URL.
- At least 5 trusted users complete the feedback template.
- High-priority bugs are fixed before any public preview decision.

## Environment Variables

- Do not add payment keys.
- Do not add Supabase keys.
- Do not add service-role keys.
- Add `AI_API_KEY` only if the preview is explicitly testing the consent-gated real-provider flow.
- If `AI_API_KEY` is absent, real provider calls should fail safely and fall back.

## What Not To Add Yet

- Supabase
- Backend database
- User accounts
- Razorpay or Stripe
- Payment webhooks
- Cloud sync
- External analytics

## Post-Preview Route Checks

Run or manually verify:

- `/landing`
- `/pricing`
- `/privacy`
- `/terms`
- `/onboarding-v2`
- `/dashboard`
- `/settings`
- `/decision`
- `/ai-chat`
- `/ai-lab`
- `/future`
- `/plan-review`

## Local Pre-Preview Command Set

```bash
npm run check
npm run build
npm run test
npm audit
npm run smoke:routes
```

Set `SMOKE_BASE_URL` when testing a non-default local port:

```bash
SMOKE_BASE_URL=http://localhost:3013 npm run smoke:routes
```

## Rollback Instructions

- Use Vercel's previous deployment promotion if preview fails.
- Remove `AI_API_KEY` from preview env if provider behavior is wrong.
- Roll back package versions only if Next 16 creates runtime issues not caught locally.
- Re-run local tests before redeploying.
