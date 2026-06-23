# NEXUS Route Audit

This audit describes route purpose, exposure, localStorage use, and external-call status for the local MVP.

| Route | Purpose | User-facing/private | Uses localStorage? | External calls |
| --- | --- | --- | --- | --- |
| `/` | Redirects to onboarding or dashboard based on local state | Public entry | Yes | None |
| `/onboarding` | Legacy onboarding route | Public/local setup | Yes | None |
| `/onboarding-v2` | Productized onboarding flow | Public/local setup | Yes | None |
| `/dashboard` | Main command dashboard | Private local app | Yes | None |
| `/planning` | Weekly planning | Private local app | Yes | None |
| `/day-start` | Morning/day-start flow | Private local app | Yes | None |
| `/day-end` | Day-end shutdown flow | Private local app | Yes | None |
| `/review` | Daily review | Private local app | Yes | None |
| `/analytics` | Local analytics | Private local app | Yes | None |
| `/archive` | Local history/archive | Private local app | Yes | None |
| `/life-score` | Life Score details | Private local app | Yes | None |
| `/future` | Future Self Simulator | Private local app | Yes | None |
| `/decision` | Decision Engine and action plan flow | Private local app | Yes | None |
| `/ai-chat` | Consent-gated coach chat | Private local app | Yes | Real provider only after explicit consent and approved outbound preview |
| `/ai-lab` | AI provider test lab and usage logs | Private local app | Yes | Real provider only after explicit consent and approved outbound preview |
| `/plan-review` | Action plan execution review | Private local app | Yes | None |
| `/settings` | Profile, AI, subscription, backup, privacy, and reset settings | Private local app | Yes | None |
| `/landing` | Public marketing page | Public | No | None |
| `/pricing` | Public pricing preview | Public | No | None |
| `/privacy` | Privacy page | Public | No | None |
| `/terms` | Terms page | Public | No | None |
| `/api/ai` | Server-side AI request gate and real-provider bridge | Internal API | No localStorage | Calls OpenAI only after explicit consent, approved outbound preview, request validation, rate-limit pass, and `AI_API_KEY` configuration |

## Notes

- No route uses Supabase, payments, backend database, or user accounts.
- The only intentional external call path is the server-side `/api/ai` bridge.
- The bridge is not hidden automation; it is reached through consent-gated provider flows, validates payload shape, and rate-limits by local session.
- Public marketing/legal pages do not read localStorage.
