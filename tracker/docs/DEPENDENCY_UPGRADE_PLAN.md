# NEXUS Dependency Upgrade Plan

## Current Baseline

- Node.js: `v24.15.0`
- npm: `10.8.2`
- Next.js: `14.2.35`
- React: `18.3.1`
- React DOM: `18.3.1`
- TypeScript: `^5.8.3`
- ESLint Config Next: `14.2.35`

## Baseline Command Results

- `npm run check`: passed on Next `14.2.35`
- `npm run build`: passed on Next `14.2.35`
- `npm run test`: passed on Next `14.2.35`, 38 files / 130 tests
- `npm audit`: 5 vulnerabilities, 4 high and 1 moderate

## Current Audit Vulnerabilities

- `next`: multiple advisories affecting the installed Next.js range.
- `postcss`: moderate advisory via the Next.js dependency tree.
- `glob`: high advisory via `@next/eslint-plugin-next` and `eslint-config-next`.
- `@next/eslint-plugin-next`: high via vulnerable `glob`.
- `eslint-config-next`: high via vulnerable `@next/eslint-plugin-next`.

## Proposed Upgrade Path

1. Record baseline command results.
2. Run `npm outdated`.
3. Try `npm update` first for patch/minor-safe dependency updates.
4. Re-run `npm run check`, `npm run build`, `npm run test`, and `npm audit`.
5. If advisories remain and audit recommends a major Next upgrade, do a controlled Next framework trial:
   - Upgrade `next`.
   - Upgrade `eslint-config-next`.
   - Upgrade React and React DOM only if required by peer dependencies.
   - Fix only compatibility issues.
6. Keep the upgrade only if the app passes type/lint, build, tests, route smoke, and security scans.

## Risks

- Next 16 may introduce breaking App Router behavior.
- ESLint config may change rules or remove assumptions from Next 14.
- React peer requirements may force React 19 compatibility work.
- Metadata or viewport APIs may shift.
- Server route behavior may change for `/api/ai/real-provider`.
- Hydration/localStorage assumptions may break if rendering semantics change.

## Rollback Plan

- Restore `package.json` and `package-lock.json` to the previous pinned versions.
- Run `npm install`.
- Re-run `npm run check`, `npm run build`, and `npm run test`.
- Keep docs noting that the major upgrade trial was unsafe.

## Commands To Test

```bash
npm run check
npm run build
npm run test
npm audit
npm outdated
npm update
```

## `npm outdated` Result

Key outdated packages before the framework trial:

- `next`: current/wanted `14.2.35`, latest `16.2.6`
- `eslint-config-next`: current/wanted `14.2.35`, latest `16.2.6`
- `react`: current/wanted `18.3.1`, latest `19.2.6`
- `react-dom`: current/wanted `18.3.1`, latest `19.2.6`
- `eslint`: current/wanted `8.57.1`, latest `10.4.0`
- `vitest`: current `4.1.6`, wanted/latest `4.1.7`

## Safe Update Result

`npm update` completed successfully and moved safe in-range packages, including Vitest from `4.1.6` to `4.1.7`.

Post-update checks:

- `npm run check`: passed
- `npm run build`: passed
- `npm run test`: passed, 38 files / 130 tests
- `npm audit`: unchanged at 5 vulnerabilities, 4 high and 1 moderate

## Next 16 Upgrade Trial Result

Installed controlled framework set:

- `next`: `14.2.35` -> `16.2.6`
- `eslint-config-next`: `14.2.35` -> `16.2.6`
- `react`: `18.3.1` -> `19.2.6`
- `react-dom`: `18.3.1` -> `19.2.6`
- `@types/react`: `18.3.29` -> `19.2.15`
- `@types/react-dom`: `18.3.7` -> `19.2.3`
- `eslint`: `8.57.1` -> `9.39.2`

Compatibility fixes:

- Replaced removed `next lint` script with direct `eslint .`.
- Added `eslint.config.mjs` for ESLint 9 flat config using `eslint-config-next/core-web-vitals`.
- Disabled `react-hooks/set-state-in-effect` because the app intentionally hydrates localStorage-backed client state in effects across routes. This keeps runtime behavior stable for the trial.
- Added `turbopack.root` in `next.config.mjs` to prevent Next 16 from inferring the parent workspace because another lockfile exists above the app directory.
- Accepted Next's TypeScript config migration: `jsx` now uses `react-jsx`, and `.next/dev/types/**/*.ts` is included.

Post-trial checks:

- `npm run check`: passed
- `npm run build`: passed on Next `16.2.6` with Turbopack
- `npm run test`: passed, 38 files / 130 tests
- `npm audit`: reduced to 2 moderate advisories

Remaining advisories:

- `next` remains flagged because its nested `postcss@8.4.31` is below `8.5.10`.
- `postcss` remains flagged through Next's internal dependency tree.
- A direct npm override for Next's nested PostCSS was tested and rejected because npm marked the nested package invalid.

## Decision

B) Upgrade partially successful — advisories remain but app is stable.

The upgrade should be kept for now because it removes the high-severity audit findings and passes lint/typecheck, build, and tests. The remaining risk is moderate and tied to Next's internal PostCSS copy, which should be resolved by a future Next patch/minor release rather than an unsafe override.

## Final Verification

- `npm run check`: passed
- `npm run build`: passed
- `npm run test`: passed, 38 files / 130 tests
- `npm audit`: 2 moderate advisories remain

## Route Smoke Results

All requested smoke routes returned HTTP 200 under `next start` on Next `16.2.6`:

- `/landing`
- `/pricing`
- `/privacy`
- `/terms`
- `/dashboard`
- `/settings`
- `/onboarding-v2`
- `/planning`
- `/analytics`
- `/archive`
- `/life-score`
- `/future`
- `/decision`
- `/ai-chat`
- `/ai-lab`
- `/plan-review`

## Security Search Results

- No `console.log`, `console.error`, or `console.warn` found.
- No accidental `axios`, `WebSocket`, Groq, Anthropic, or service-role usage found.
- `fetch(` appears only in the intentional consent-gated real-provider bridge.
- `AI_API_KEY` and `process.env.AI_MODEL` appear only in the server/provider path.
- Dev tools and stress data loader remain guarded by `process.env.NODE_ENV === "development"`.
