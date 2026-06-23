# NEXUS Launch Readiness Status

## Status

STILL PRIVATE ONLY

## Ready Items

- Public landing, pricing, privacy, and terms routes exist.
- Core local app routes build and load.
- Local onboarding, dashboard, tasks, habits, goals, Life Score, decisions, future simulator, AI chat, AI lab, plan review, backup/import, and settings are implemented.
- Consent-gated real-provider bridge exists.
- Subscription is simulated locally.
- Route smoke script exists.
- Baseline check, build, and test pass.
- High-severity dependency advisories were removed in Phase 27.

## Blocked Items For Public Preview

- `npm audit` still reports 2 moderate advisories tied to Next's nested PostCSS dependency.
- Legal/privacy/terms are placeholders and need review.
- Full mobile breakpoint QA needs device/devtools screenshots at 320px through 1920px.
- Full manual backup export/import and factory-reset pass should be completed on the target deployment preview.
- Accessibility needs an automated axe-style pass before broad public launch.

## Known Risks

- The app is localStorage-first; clearing browser data removes user data unless a backup exists.
- Exported backups contain private user data.
- Real provider use depends on explicit consent and environment configuration.
- Payment behavior is a local simulation only.

## Local-Only

- User state
- Subscription state
- Backup/import flow
- Most coaching, planning, scoring, and simulation logic

## Simulated

- Pro upgrade
- Subscription billing
- Some AI provider flows when no real env key is configured

## Deployment Recommendation

Deploy to a private Vercel preview first. Do not promote to public preview until the remaining moderate audit advisories, legal copy, mobile screenshots, accessibility pass, and manual import/export/factory-reset checks are accepted.

## Phase 29 Private Preview Status

No Vercel preview URL has been deployed or validated from this workspace yet. The app remains private-only until:

- GitHub repository is connected to Vercel.
- Preview deployment succeeds.
- `AI_API_KEY` is omitted or explicitly configured only for consent-gated testing.
- Deployed route smoke checks pass.
- Full deployed user flow is manually tested.
- 5-10 trusted users complete private preview feedback.
- High-priority private preview bugs are fixed.

Decision: do not open public preview yet.

## Next Phase

Phase 29: Private Preview Deployment Rehearsal + Manual Acceptance Testing.
