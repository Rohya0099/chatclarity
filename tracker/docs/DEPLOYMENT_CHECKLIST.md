# NEXUS Deployment Checklist

NEXUS is not ready for a public paid launch until backend, billing, legal, and provider operations are intentionally connected. This checklist prepares the local MVP for a later safe deployment.

## Pre-Deploy Commands

Run these before every release:

```bash
npm run check
npm run build
npm run test
npm audit
```

## Environment Variable Status

- `AI_API_KEY` is declared in `.env.example`.
- Do not commit real keys.
- Production secrets must be configured only in the deployment provider.
- `AI_API_KEY` must only be read from the server-safe provider layer (`lib/ai/providers/server-provider.ts`).
- Client components and browser bundles must never read `AI_API_KEY` or call the external provider directly.
- No payment, database, Supabase, or service-role environment variables are required for the current MVP.

## Security Checks

- Search for `console.log`, `console.error`, and `console.warn`.
- Search for `api key`, `service role`, `openai`, `groq`, `anthropic`, `axios`, `WebSocket`, and `fetch(`.
- Confirm real provider access remains consent-gated and rate-limited.
- Confirm real AI requests go through `app/api/ai/route.ts`.
- Confirm the API route rejects malformed requests, oversized context, missing consent, and unknown fields.
- Confirm `/api/ai` applies free/pro subscription limits and rapid-request spam limits.
- Confirm failed real-provider calls fall back to local fake-provider behavior.
- Confirm import/export validation rejects unknown backup structure.
- Confirm public pages do not expose local user data.

## Current `npm audit` Result

As of the Phase 27 dependency upgrade trial, `npm audit` reports 2 moderate advisories:

- `next`: still flagged through its nested `postcss@8.4.31`.
- `postcss`: moderate advisory for versions below `8.5.10`.

Phase 27 upgraded Next to `16.2.6`, React to `19.2.6`, and eslint-config-next to `16.2.6`, removing the previous high-severity Next and glob findings. A direct npm override for Next's nested PostCSS was tested and rejected because npm marked the package invalid. Keep monitoring for a Next patch/minor release that updates the nested PostCSS dependency.

## Vercel Deployment Steps

1. Import the repository into Vercel.
2. Select the Next.js framework preset.
3. Configure `AI_API_KEY` only if real provider access should be live.
4. Verify no `NEXT_PUBLIC_AI_API_KEY` or client-readable AI key exists.
5. Run `npm run build`.
6. Deploy preview first.
7. Smoke test public and private routes.
8. Test `/api/ai` without a key and confirm local fallback is shown.
9. If enabling a key, test one consent-approved request with a free account and verify usage limits.
10. Promote to production only after audit results are accepted.

## Post-Deploy Manual Tests

- `/landing`
- `/pricing`
- `/privacy`
- `/terms`
- `/dashboard`
- `/settings`
- Onboarding flow
- Local backup export/import
- Consent-gated AI provider preview
- Subscription demo upgrade

## Rollback Notes

- Keep the previous Vercel deployment available.
- If provider behavior is unsafe, remove `AI_API_KEY` from production env and redeploy.
- If public pages break routing, roll back to the previous deployment.
- If localStorage migration fails, pause rollout and test with exported backup fixtures.
