# Build the Room

A single-page personal-productivity tool built for one person — me. Weather, next meeting, an AI-written daily brief, a drag-to-prioritize task list, Gmail, and Google Calendar, all on one editorial page. Tasks can be sent to Claude for research, drafts, or plans, and the result lands back on the row.

> **Project status: sunset.** Not actively maintained. Left public as a portfolio piece and a starting point if you want to fork and build your own.

![Build the Room — home page](docs/screenshots/01-home-desktop.png)

## What it is

- **One page, no routes.** The app is the home page. No per-goal dashboards, no settings screen, no second tab.
- **Priority is drag order.** The list has one flat `sort_order` across everything. Position 1 is what matters most; the morning brief reads it that way.
- **Editorial type, two colors.** Blue on white, five type tokens, one rule set. Rhythm comes from scale and spacing, never from color variation. See [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) for the full writeup — it's the most interesting document in this repo.
- **AI where it earns its keep.** A 2–4 sentence morning synthesis from Claude Opus (tasks + calendar + inbox, with a hard ban on inventing connections between items). Natural-language date parsing on the task input. Per-task "send to Claude" that returns research, a draft, or a plan, in the background, with web search and web fetch.

## Screenshots

![A task opened to its edit view, showing a finished Claude research deliverable with inline source links](docs/screenshots/03-task-edit-claude.png)

*A task opened to its edit view, with a finished Claude research deliverable waiting on the row.*

![Login / demo entry](docs/screenshots/04-login.png)

*The sign-in page. In demo mode it becomes a one-click "Enter demo".*

See the mobile layout in [`docs/screenshots/02-home-mobile.png`](docs/screenshots/02-home-mobile.png).

## Try it in demo mode

Fastest way to see the app — no Supabase, no Anthropic key, no Google OAuth. Hardcoded sample data, mutations are UI-only.

```bash
git clone https://github.com/ryanhast/build-the-room.git
cd build-the-room
npm install
npm run dev:demo
```

Open http://localhost:3000, click **Enter demo**.

## Set it up for real

If you want it wired to your own accounts:

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run [`supabase/schema.sql`](supabase/schema.sql). That's the whole database — four tables with RLS policies.
3. Project Settings → API gives you `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
4. Authentication → URL Configuration → add `http://localhost:3000/auth/callback` to the redirect URLs so the magic-link sign-in works locally.
5. Optional but recommended for first run: log in to the app once with the magic link, then run [`supabase/seed.sql`](supabase/seed.sql) in the SQL Editor to populate your newly created user with sample data.

### 2. Anthropic (recommended)

Get a key from [console.anthropic.com](https://console.anthropic.com). Without it the Daily Brief renders without the synthesis line and `send to Claude` is unavailable, but everything else works.

### 3. Google OAuth (optional — for Gmail + Calendar cards)

1. [Google Cloud Console](https://console.cloud.google.com) → create a project → **APIs & Services → Credentials → OAuth 2.0 Client ID** (Web application).
2. Authorized redirect URI: `http://localhost:3000/api/auth/google/callback` (add your production URL too when you deploy).
3. Enable the Gmail API and Google Calendar API on the project.
4. Scopes requested by the app: `gmail.readonly`, `calendar.events`.

### 4. Env vars

Copy `.env.example` to `.env.local` and fill in. The app is written to tolerate missing optional vars — Google off = cards show "Not connected"; Anthropic missing = brief has no synthesis.

### 5. Run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy

The app is built for Vercel. Push to GitHub, import the repo in Vercel, paste the same env vars into Project Settings, set `NEXT_PUBLIC_SITE_URL` to your deployed origin, and add the production `/api/auth/google/callback` URL to your Google OAuth client. The included [`vercel.json`](vercel.json) wires a daily cron ping to `/api/keepalive` so Supabase's free tier doesn't pause the project.

## Tech

- **Next.js 16** (App Router, Turbopack dev, React 19).
- **Supabase** for auth (magic link) + Postgres with row-level security.
- **Anthropic Claude** for the daily brief, per-task deliverables, and natural-language date parsing.
- **Google APIs** for Gmail unread + Calendar events (read) and Calendar event creation (write).
- **Tailwind v4** for layout utilities, inline styles for the typography system.
- **Framer Motion** for the drag-to-prioritize list.

The whole data layer fits in three tables: `goals` (tags), `tasks`, `google_accounts`. See [`supabase/schema.sql`](supabase/schema.sql).

## What's not in here

A few things I built and later took out as the app simplified: per-goal dashboards, custom cards (form builder), weekly reviews, fear log, networking moments, bets/builds/proofs. If you dig through the git history you can see earlier iterations. The current app is deliberately narrow — one list, one brief, one page — because that's what I actually used.

## License

[MIT](LICENSE). Fork it, rename it, make it yours.
