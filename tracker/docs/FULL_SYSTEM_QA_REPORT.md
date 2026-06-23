# NEXUS Full System QA Report

Date: 2026-05-22

## Test Scope

Phase 32.5 tested the local NEXUS app without deploying and without adding new integrations. The pass covered route availability, production build, unit/integration tests, manual browser flow checks, and the realistic simulation dataset.

## Command Results

- `npm run check`: Pass
- `npm run build`: Pass
- `npm run test`: Pass, 40 test files and 146 tests
- `npm run smoke:routes`: Pass against `SMOKE_BASE_URL=http://127.0.0.1:3000`

`smoke:routes` requires a running local server. The validated flow was:

```powershell
npm run build
npx next start --hostname 127.0.0.1 --port 3000
$env:SMOKE_BASE_URL='http://127.0.0.1:3000'; npm run smoke:routes
```

All smoke routes returned HTTP 200:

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

## Manual Browser QA Summary

Manual browser pass was performed locally at `http://127.0.0.1:3000` against the production server.

Observed pass:

- Onboarding v2 completed through all 5 steps.
- Dashboard opened after onboarding.
- Focus Mode toggled on/off.
- Task creation worked via quick-add.
- Habit creation worked via quick-add.
- Goal creation worked via quick-add.
- Local AI preview enabled from dashboard.
- AI Chat route rendered and showed consent-filtered chat copy.
- Decision route rendered.
- Future route rendered projection content.
- Settings route rendered profile, AI controls, subscription demo, dashboard customization, backup/import, privacy, and danger zone controls.

## Realistic Data Validation

The simulation dataset is covered by `tests/dev/simulate-user-data.test.ts`.

Results:

- Life score history creates an early rise, burnout dip, and recovery curve.
- Day 15 simulated state detects `high` burnout.
- Day 30 simulated state detects `low` burnout after recovery.
- Future simulator optimized path ends above current path.
- Local daily-coach output is safe and non-empty with recommendations.

Outputs feel logical for public preview. The simulation is deterministic and patterned rather than purely random.

## Feature Checklist

| Feature | Status | Bugs Found | UX Confusion | Screenshots Needed | Fix Priority |
|---|---|---|---|---|---|
| Onboarding v2 | Pass | None found | Mobile nav appears during onboarding, but did not block completion | Yes, first-run flow | Low polish |
| Dashboard | Pass | None found | New users see low score/offline state until actions accumulate | Yes, above fold | Low polish |
| Preview banner | Pass | None found | None | Optional | None |
| First-time guide | Pass | None found in code path; not re-shown when local flag exists | Users may dismiss before reading | Yes, fresh browser | Low polish |
| Focus Mode | Pass | None found | Button pressed state could be clearer | Yes, mobile | Low polish |
| Tasks | Pass | None found | Multiple Add buttons exist on page, but scoped forms work | Optional | None |
| Habits | Pass | None found | None | Optional | None |
| Goals | Pass | None found | Goal progress controls may need explanation for new users | Optional | Low polish |
| Life Score | Pass | None found | New user score can feel harsh because score starts low | Yes, details page | Low polish |
| AI Chat | Pass | None found | Requires understanding approval/consent preview | Yes | Low polish |
| AI Lab | Pass by route/tests | None found | Technical language may be heavy for first users | Yes | Low polish |
| Decision Engine | Pass | None found | Consent/fake-provider copy is long | Yes | Low polish |
| Action Plan Generator | Pass by route/tests | None found | Needs user to discover decision-to-plan path | Yes | Low polish |
| Plan Review | Pass by route/tests | None found | Empty state likely needs real-user validation | Yes | Low polish |
| Future Simulator | Pass | None found | New-user projection can show steep drop due sparse data | Yes with demo data | Low polish |
| Burnout Predictor | Pass | None found | Signals are understandable | Optional | None |
| Analytics | Pass by route/tests | None found | Empty charts need user activity or demo data | Yes with demo data | Low polish |
| Archive | Pass by route/tests | None found | Needs real data to feel useful | Yes with demo data | Low polish |
| Settings | Pass | None found | Many controls on one page; acceptable for preview | Yes | Low polish |
| Backup export | Pass by visible UI/tests | None found | Download action was not completed in browser QA | Yes | Medium manual check before deploy |
| Backup import | Pass by visible UI/tests | None found | File picker/import was not completed in browser QA | Yes | Medium manual check before deploy |
| Factory reset | Pass by visible UI | None found | Destructive confirmation exists | Yes before deploy | Medium manual check before deploy |
| Subscription demo | Pass | None found | Demo upgrade may be mistaken for real payment | Optional | Low polish |
| Rate limit behavior | Pass by tests | None found | User-facing message is calm | No | None |
| Real-provider fallback | Pass by tests | None found | Works without `AI_API_KEY`; falls back locally | No | None |
| Mobile layout | Needs polish | No serious overflow found in browser snapshot, but full mobile screenshot pass still needed | Dense dashboard below fold | Yes | Medium polish |

## Critical Bugs Found

No critical bugs were found or fixed during Phase 32.5.

## Bugs Fixed

None. No blocker-level bug was discovered.

## Needs Polish

These are not deployment blockers:

- First-user Life Score starts very low and may feel discouraging.
- Dashboard is dense outside Focus Mode, especially on mobile.
- AI Lab and consent copy are useful but technical.
- Backup export/import and factory reset should get one final human click-through before external users.
- Demo subscription label should remain clearly non-payment.

## Private Preview Readiness

Status: Ready for private preview after deployment setup is completed.

The local app is stable enough for 5-10 private testers. The remaining work before deployment is operational, not product logic.
