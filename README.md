# TVTime-app

A mock clone of [TV Time](https://www.tvtime.com) — an app for tracking TV shows you're watching, built with React, TypeScript, Vite, and Tailwind CSS. Show/episode data (`src/data`) is mocked locally, but user accounts and watch history are real, backed by [Supabase](https://supabase.com) (Postgres + Auth).

## Features

- **Sign up / log in** — real email + password accounts (Supabase Auth)
- **Up Next** — feed of the next unwatched episode for every show you follow, plus a mock friend activity feed
- **Discover** — search and browse shows by genre
- **Show detail** — season/episode checklists, follow/unfollow, star rating, "mark season watched"
- **Calendar** — upcoming episode air dates for followed shows, grouped by day
- **Stats** — episodes watched, time watched, completed shows, top genres, most-watched shows
- **Profile** — your account, followed shows, and a "clear all my data" / sign out

Each signed-in user's follows, watched episodes, and ratings are stored in Postgres tables scoped to their `auth.uid()` via row-level security — so your data is private to you and syncs across any device you log into.

## Supabase setup (one-time)

1. Create a free project at [supabase.com](https://supabase.com/dashboard).
2. In the project's **SQL Editor**, run the contents of [`supabase/schema.sql`](./supabase/schema.sql) once. This creates the `profiles`, `follows`, `watched_episodes`, and `ratings` tables with row-level security policies, plus a trigger that creates a `profiles` row on signup.
3. In **Project Settings → API**, copy the **Project URL** and the **anon/public** key.
4. Copy `.env.example` to `.env.local` and fill in both values:
   ```
   VITE_SUPABASE_URL=https://xxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```

By default Supabase requires email confirmation before a new account can log in. For quick local testing you can disable that under **Authentication → Providers → Email → Confirm email**, or just click the confirmation link Supabase emails you.

## Getting started

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Deploying (e.g. Vercel)

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as Environment Variables in your hosting provider's project settings (Production **and** Preview), then deploy — the build command is `npm run build`, output directory `dist`.
