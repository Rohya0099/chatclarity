# Supabase Feedback Setup

This app stores analysis feedback in a Supabase table named `feedback`.

The feedback API only writes these fields:

- `feedback_type`
- `issue`
- `comment`
- `anonymous_session_id`
- `created_at`

It does not write screenshots, OCR text, raw chats, or analysis payloads.

## 1. SQL Schema

Run this SQL in the Supabase SQL editor:

```sql
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  feedback_type text not null check (feedback_type in ('helpful', 'not_helpful')),
  issue text not null default '' check (issue in (
    '',
    'Attraction score',
    'Ghosting risk',
    'Reply suggestion',
    'Chat extraction',
    'Other'
  )),
  comment text not null default '',
  anonymous_session_id text not null,
  created_at timestamptz not null default now()
);

create index if not exists feedback_created_at_idx
  on public.feedback (created_at desc);

create index if not exists feedback_anonymous_session_id_idx
  on public.feedback (anonymous_session_id);

alter table public.feedback enable row level security;
```

The API uses `SUPABASE_SERVICE_ROLE_KEY` from the server environment, so it bypasses RLS. Do not expose the service role key to the browser.

## 2. Environment Variables

Required server-side variables:

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Do not use `NEXT_PUBLIC_` for the service role key.

## 3. Local Setup

1. Create the `feedback` table using the SQL above.
2. Add the variables to `.env.local`:

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

3. Restart the local dev server:

```bash
npm.cmd run dev
```

4. Submit feedback in the app.
5. Verify the count without reading feedback rows:

```bash
npm.cmd run feedback:count
```

6. Confirm the row exists in Supabase if manual database inspection is needed:

```sql
select id, feedback_type, issue, comment, anonymous_session_id, created_at
from public.feedback
order by created_at desc
limit 10;
```

## 4. Vercel Setup

1. In Vercel, open the project settings.
2. Go to Environment Variables.
3. Add:

```bash
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

4. Set both variables for Production, Preview, and Development as needed.
5. Redeploy the app.
6. Submit feedback and run `npm.cmd run feedback:count`.

## Fallback Behavior

If Supabase is unavailable, missing environment variables, or the insert fails, the API returns success and stores feedback in an in-memory fallback for the current server process only.

Fallback memory does not survive:

- local server restarts
- Vercel cold starts
- Vercel deployments
- scaling to another function instance

For durable production feedback, Supabase environment variables and the `feedback` table must be configured.
