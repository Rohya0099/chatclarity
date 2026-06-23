# NEXUS Environment Plan

## Required Now

None.

NEXUS can run for private preview without environment variables. The app is local-first and falls back to local/fake AI behavior when no real AI provider key is configured.

## Optional Later

| Variable | Purpose | When To Add | Risk If Exposed |
|---|---|---|---|
| `AI_API_KEY` | Enables the server-side real AI provider route. | Add only when testing real AI with trusted preview users. | High. Anyone with the key could spend provider credits or access the AI account. Keep server-only. |
| `AI_MODEL` | Selects the real AI model. Defaults in code if omitted. | Add with `AI_API_KEY` when choosing a specific model. | Low by itself, but it reveals provider/model choice. |

## Future Variables

| Variable Group | Purpose | When To Add | Risk If Exposed |
|---|---|---|---|
| Supabase keys | Auth, database, user profiles, durable app data. | After local-first preview validates core usage. | High for service-role keys. Public anon keys still need strict policies. |
| Razorpay keys | Subscription billing and payment verification. | After users show willingness to pay or need Pro limits. | High for secret keys. Exposure can compromise billing flows. |
| Resend key | Transactional email such as feedback, onboarding, reports, or login emails. | After auth/email flows are designed. | Medium/high. Exposure can send unauthorized email from the account. |
| Redis/KV key | Durable rate limiting, session usage, entitlement counters, and abuse prevention. | Before larger public preview or multi-instance deployment. | High. Exposure can leak or mutate operational data. |

## Current AI Behavior Without Env Vars

If `AI_API_KEY` is missing:

1. Real-provider server call fails safely.
2. The approved AI runner catches provider failure.
3. NEXUS falls back to fake/local AI.
4. User can continue using the app.

This behavior is covered by automated tests.

## Rules For Adding Secrets

- Never commit `.env.local`.
- Add secrets only in Vercel project settings or local `.env.local`.
- Use server-only keys only in server routes or server-side code.
- Rotate any key that is accidentally pasted into chat, logs, Git, screenshots, or client code.
- Keep production and preview keys separate once real users are involved.

## Vercel Preview Recommendation

For the first private preview, deploy with no env vars.

Add `AI_API_KEY` only after:

- local/fake AI flow has been validated by users,
- cost limits are clear,
- rate limits are durable enough for the preview size,
- logs do not expose prompts or private user data.
