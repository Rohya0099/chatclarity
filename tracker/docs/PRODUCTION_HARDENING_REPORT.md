# NEXUS Production Hardening Report

## Baseline Verification

Date: 2026-05-21

- `npm run check`: passed
- `npm run build`: passed on Next `16.2.6`
- `npm run test`: passed, 38 files / 130 tests
- `npm audit`: 2 moderate advisories remain, both tied to Next's nested `postcss@8.4.31`

## Browser QA

Tested with local production server on `http://localhost:3013`.

Public routes checked:

- `/landing`: loaded, no console errors
- `/pricing`: loaded, no console errors
- `/privacy`: loaded, no console errors
- `/terms`: loaded, no console errors

Core routes checked:

- `/onboarding-v2`: loaded, no console errors
- `/dashboard`: loaded, no console errors
- `/planning`: loaded, no console errors
- `/day-start`: loaded, no console errors
- `/day-end`: loaded, no console errors
- `/review`: loaded, no console errors
- `/analytics`: loaded, no console errors
- `/archive`: loaded, no console errors
- `/life-score`: loaded, no console errors
- `/future`: loaded, no console errors
- `/decision`: loaded, no console errors
- `/ai-chat`: loaded, no console errors
- `/ai-lab`: loaded, no console errors
- `/plan-review`: loaded, no console errors
- `/settings`: loaded, no console errors

## User Flow QA

Validated flow:

- Opened `/onboarding-v2`
- Completed onboarding with focus, goal, and habit
- Reached dashboard
- Added a task through quick add
- Added a habit through quick add
- Added a goal through quick add
- Opened Decision Engine
- Generated outbound preview
- Confirmed blocked behavior when real AI consent is not enabled
- Opened public and core routes after local state existed

Not fully completed in browser automation:

- Action Plan approval and review flow were route-smoked and covered by tests, but not fully clicked end-to-end in browser due offscreen click limitations in the in-app browser automation surface.
- Backup import/export and factory reset are covered by automated tests and route checks, but should receive one final manual pass before public preview.

## Fixes Applied

- Fixed `AppShell` so `/onboarding-v2` is treated as an onboarding route and does not inherit app navigation from old local state.
- Added `scripts/smoke-routes.mjs`.
- Added `npm run smoke:routes`.

## Production Environment Safety

- Dev tools and stress data loader remain hidden behind `process.env.NODE_ENV === "development"`.
- No `console.log`, `console.error`, or `console.warn` found in app source.
- No service-role keys found.
- No hardcoded API keys found.
- `AI_API_KEY` appears only in the server/provider path.
- The intentional real-provider bridge remains consent-gated, env-gated, preview-gated, and rate-limited.

## Performance Notes

- Production build completed successfully with all routes generated.
- No oversized bundle warning was emitted by Next build.
- Heavier app pages remain client-heavy because the MVP stores and hydrates localStorage state client-side.
- Easy win completed: route smoke script added for fast deployment validation.

## Error Recovery

Existing coverage confirms:

- Invalid backup import is rejected.
- Unknown state fields are rejected or normalized.
- Blocked or failed AI provider calls fall back safely.
- Disabled/no-consent AI state does not blank the app.
- Empty localStorage redirects into onboarding.

Recommended manual pre-preview checks:

- Corrupted localStorage in a real browser.
- Manual factory reset from Settings -> Danger Zone.
- Manual export/import round trip.

## Security Search

- `fetch(` appears only in the intentional real-provider bridge.
- No accidental `axios`, `WebSocket`, Groq, Anthropic, or service-role usage found.
- No unsafe logs found.
