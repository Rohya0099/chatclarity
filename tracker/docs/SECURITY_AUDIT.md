# NEXUS Security Audit

Date: 2026-05-20

## Summary

Phase 10 reviewed the local-first NEXUS MVP for external data transmission, exposed APIs, secret handling, localStorage safety, backup/import safety, XSS surfaces, route leakage, dependency risk, and build/test health.

No external data transmission detected.

All user data remains local.

## Findings

- No `fetch`, `axios`, HTTP client usage, WebSocket usage, API routes, or external endpoints were detected in the app source.
- No `console.log`, `console.warn`, or `console.error` usage was detected in app source.
- No `dangerouslySetInnerHTML`, `eval`, `new Function`, or raw `innerHTML` usage was detected in app source.
- `process.env` usage is limited to `process.env.NODE_ENV` checks for development-only settings tools. No secrets or `.env` values are read into product UI.
- The app uses a single localStorage key: `nexus_local_state`.
- Frontend routes `/dashboard`, `/planning`, `/analytics`, `/archive`, and `/settings` do not use URL params or query strings for user data.
- The ErrorBoundary displays a generic recovery message and does not render stack traces.

## Vulnerabilities And Fixes Applied

- Backup import validation was too broad. It now requires `app: "NEXUS"`, rejects unknown top-level backup keys, rejects unknown top-level state fields, and imports only the expected local state structure.
- State normalization previously preserved unknown top-level fields through object spread. It now reconstructs the persisted state from known fields only.
- User text normalization is now centralized in `lib/security/sanitize.ts`, removing control characters and angle brackets while trimming whitespace.
- Storage writes now pass through full normalization before persistence.
- Task, habit, goal, mission, review, weekly plan, tomorrow focus, and profile text inputs now sanitize before save.
- Regression tests were added for import structure rejection and localStorage sanitization/unknown-field dropping.
- Direct `postcss` dev dependency was safely updated to `^8.5.15`.

## Backup And Import Handling

Exports are plain JSON files containing:

- `app`
- `version`
- `exportedAt`
- `data`

Imports must contain `app: "NEXUS"` and a recognized NEXUS state shape. Unknown backup or state-level fields are rejected before replacement. Imported strings are normalized during state replacement, and persistence is limited to the `nexus_local_state` key.

No functions are evaluated or executed during import. JSON parsing is the only file parsing step.

## Data Handling

NEXUS remains a local-first browser app. User profile data, tasks, habits, goals, daily mission, reviews, planning data, customization, history, and stats are stored in `window.localStorage` under `nexus_local_state`.

Backups are generated locally in the browser using a JSON Blob and object URL. Import reads a user-selected local JSON file through `FileReader`.

No API calls, network sync, telemetry, external analytics, or backend writes were detected.

## Dependency Audit

Phase 27 ran a controlled dependency security upgrade trial.

Before upgrade, `npm audit` reported 5 vulnerabilities:

- 4 high
- 1 moderate

Applied upgrade trial:

- `next`: `14.2.35` -> `16.2.6`
- `react`: `18.3.1` -> `19.2.6`
- `react-dom`: `18.3.1` -> `19.2.6`
- `eslint-config-next`: `14.2.35` -> `16.2.6`
- `eslint`: `8.57.1` -> `9.39.2`
- React type packages upgraded to `19.x`
- Vitest moved to `4.1.7`

After upgrade, `npm audit` reports 2 moderate advisories tied to Next's nested `postcss@8.4.31`. A direct override to `postcss@8.5.15` was tested and rejected because npm marked Next's nested package invalid.

Current dependency status: high-severity advisories are removed; moderate advisories remain until Next ships a compatible internal PostCSS update.

## Remaining Risks

- Moderate Next/PostCSS advisories remain until Next ships a patched nested PostCSS dependency.
- localStorage is readable by any JavaScript that runs in the same origin. Current source does not include raw HTML execution sinks, external scripts, or external calls, but future AI/backend work must preserve that boundary.
- Backup files contain local user data by design. Users should treat exported JSON files as private.
- Real AI activation now has a server-side bridge, but without user accounts or a backend entitlement store the API route must validate client-supplied consent/subscription metadata. Production paid launch should add authenticated, server-owned subscription enforcement.

## Phase 11 AI Boundary

Phase 11 added a safe local AI preview architecture only. It does not add external AI calls, network calls, API routes, backend sync, Supabase, payments, notifications, or provider credentials.

- AI context is built through `buildSafeAIContext(state)` using an allowlist.
- The context includes persona, mode, optional short profile labels, local score metrics, active task/habit/goal summaries, seven-day history summaries, weekly focus, a short latest-review summary, and life-area scores.
- The context excludes raw backup JSON, raw localStorage, imported file content, unknown fields, long private notes, secrets, tokens, and credentials.
- All agents are local mock/rule-based modules under `lib/ai/agents`.
- `localAIEnabled` defaults to `false`.
- AI insights are stored only inside `nexus_local_state` and blocked insights are not persisted.
- The safety filter blocks crisis/self-harm wording, guaranteed medical or financial claims, manipulative relationship guidance, illegal actions, and self-harm encouragement.
- Decision support is local and does not persist the user's decision text.

## Phase 12 Consent-First AI Preparation

Phase 12 added consent-first preparation for future provider integration while keeping NEXUS local-first. No real provider calls, external network calls, backend sync, Supabase, payments, notifications, or provider credentials were added.

- Fake Provider Test is local-only and simulates provider latency/response without network usage.
- `realAIEnabled` defaults to `false`, `providerMode` defaults to `mock`, and all outbound context categories default to `false`.
- Real/fake provider runs require explicit consent and an approved outbound preview.
- The outbound preview shows enabled context categories, the filtered safe context summary, redaction status, and estimated token size.
- Consent filtering starts from the existing safe AI boundary and removes unapproved categories.
- Local rate limits were added for fake-provider requests, decision-support tests, and weekly debrief tests.
- Audit logs store metadata only: request id, action type, provider, category names, token estimate, simulated cost, status, and timestamp.
- Audit logs do not store full context, raw state, raw localStorage, backup data, notes, secrets, tokens, or credentials.
- Tests verify consent defaults, category filtering, fake-provider routing, rate limits, metadata-only logs, blocked/tampered contexts, and mock fallback.

## Verification

- `npm run check`: passed
- `npm run build`: passed
- `npm run test`: passed, 21 files and 58 tests
- Source search confirmed no HTTP calls, WebSockets, console logs, raw HTML injection, `eval`, or function constructor usage.

## Phase 27 Dependency Upgrade Trial

Phase 27 upgraded the framework and lint toolchain in a controlled compatibility trial:

- `next`: `14.2.35` -> `16.2.6`
- `react`: `18.3.1` -> `19.2.6`
- `react-dom`: `18.3.1` -> `19.2.6`
- `eslint-config-next`: `14.2.35` -> `16.2.6`
- `eslint`: `8.57.1` -> `9.39.2`

Compatibility fixes:

- Replaced removed `next lint` usage with `eslint .`.
- Added ESLint flat config.
- Disabled the new `react-hooks/set-state-in-effect` rule because NEXUS intentionally hydrates localStorage-backed client state in effects.
- Set `turbopack.root` to the project directory to avoid workspace-root misdetection.

Final Phase 27 verification:

- `npm run check`: passed
- `npm run build`: passed
- `npm run test`: passed, 38 files and 130 tests
- Route smoke passed for public and core routes.
- Security search found no unsafe logs or accidental provider/client libraries.

Audit after upgrade:

- 2 moderate advisories remain, tied to Next's nested `postcss@8.4.31`.
- High-severity audit findings were removed.
- A direct npm override for nested PostCSS was tested and rejected as unsafe because npm marked the nested package invalid.

## Phase 30 Deployment Hardening And Controlled Real AI Activation

Phase 30 moved real-provider access behind a server-safe API gate.

- `AI_API_KEY` is read only in `lib/ai/providers/server-provider.ts`.
- Client code no longer calls the external AI provider directly; it calls the internal `/api/ai` route after the existing consent and outbound-preview flow.
- `/api/ai` rejects missing approval headers, malformed payloads, invalid action types, oversized input/context, unknown top-level fields, unknown request fields, and unknown context fields.
- Server-side rate limiting blocks free users after 5 real-provider requests per day, pro users after 50 requests per day, and rapid request bursts.
- Real-provider failures, missing keys, invalid responses, or API errors fall back to local fake-provider behavior.
- No raw localStorage, backup payload, unknown state field, secret, or token is accepted by the server request validator.

Phase 30 verification:

- `npm run check`: passed
- `npm run build`: passed
- `npm run test`: passed, 39 files and 136 tests
- Source search confirmed `AI_API_KEY` appears only in server/provider docs and `lib/ai/providers/server-provider.ts`; the only client fetch is the internal `/api/ai` bridge.
