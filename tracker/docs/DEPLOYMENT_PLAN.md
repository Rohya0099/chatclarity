# NEXUS Deployment Plan

This plan is for public-preview launch preparation. Do not connect Supabase, payments, or backend services during this phase.

## Step 1: Prepare Git Repository

1. Initialize Git if the project folder is not already a repository.
2. Review changed files.
3. Keep generated folders out of Git:
   - `.next/`
   - `node_modules/`
   - local env files
4. Commit the current launch-ready code.

Recommended local checks before committing:

```powershell
npm run check
npm run build
npm run test
```

## Step 2: Push to GitHub

1. Create a private GitHub repository.
2. Add the GitHub remote.
3. Push the main branch.
4. Confirm GitHub shows the expected app files and docs.

## Step 3: Connect to Vercel

1. In Vercel, import the GitHub repository.
2. Framework preset: Next.js.
3. Build command: `npm run build`.
4. Install command: default `npm install`.
5. Output directory: default for Next.js.

No environment variables are required for the first private preview.

## Step 4: Deploy Private Preview

1. Deploy from Vercel.
2. Keep the project URL private at first.
3. Do not announce publicly yet.
4. Confirm the preview banner remains visible.

## Step 5: Test Preview URL

Run through:

- Landing route
- Onboarding v2
- Dashboard
- Task creation
- Habit creation
- Goal creation
- AI Chat with fallback/local behavior
- Decision Engine
- Future Simulator
- Settings
- Backup export/import
- Factory reset

Expected behavior without `AI_API_KEY`:

- App loads.
- Local/fake AI paths continue to work.
- Real provider path falls back safely.

## Step 6: Share With 5-10 Users

Send only a short link and minimal context. Do not over-explain the product.

Observe:

- Do users understand what to do in under 30 seconds?
- Do they add a task?
- Do they add or complete a habit?
- Do they open AI or Future Simulator?
- Do they return the next day?

## Step 7: Collect Feedback

Collect:

- What users do not understand.
- Where users stop.
- What users like.
- Whether Life Score feels useful or confusing.
- Whether AI guidance feels actionable.

Use the in-app Feedback mailto button and direct messages/calls for the first cohort.

## Step 8: Fix Blockers

Fix only:

- Crashes.
- Broken routes.
- Broken forms.
- Broken localStorage.
- Broken backup/import.
- Broken AI fallback.
- Serious mobile layout issues.

Avoid redesigns and new features during this phase.

## Step 9: Public Preview

After 5-10 users complete the first pass:

1. Fix blockers only.
2. Expand to 20-50 users.
3. Watch retention and first-action completion.
4. Keep the preview banner visible.

## Step 10: Later Add Payments/Auth/Backend

Only after preview validation:

- Add auth.
- Add durable backend storage.
- Add payments.
- Add email delivery.
- Add Redis/KV rate limits.
- Add production analytics.

These are explicitly out of scope for Phase 32.5.

## Current Deployment Blockers

The local folder is not currently a Git repository, and no Vercel token or GitHub token is available in this environment. Deployment should wait until Git/GitHub/Vercel access is set up intentionally.
