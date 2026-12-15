# CS2 HUB

**Everything Counter-Strike in One Place.**

A production-grade, data-driven Counter-Strike 2 esports platform: live and upcoming matches, a full event
calendar, tournaments, teams and rosters, players, Valve world rankings, aggregated news, favorites,
accounts and notifications — wrapped in a custom dark interface (`#0B0E13` / `#F0B90B`).

Built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS 3**, **Drizzle ORM** and
**PostgreSQL** (Neon in production, embedded PGlite locally).

> **Data honesty is the core rule of this project.** Teams, players, events, rankings, match results and
> headlines come from real sources. Live scores, map vetoes and player statistics are only rendered when
> PandaScore supplies them. Missing data is labelled as unavailable — never estimated.

---

## Table of contents

- [Feature highlights](#feature-highlights)
- [Quick start](#quick-start)
- [Environment variables](#environment-variables)
- [Database setup](#database-setup)
- [Data pipeline](#data-pipeline)
- [Live data (PandaScore)](#live-data-pandascore)
- [Running the app](#running-the-app)
- [Testing & quality](#testing--quality)
- [Production deployment](#production-deployment)
- [Project structure](#project-structure)
- [API routes](#api-routes)
- [Security model](#security-model)
- [Known limitations](#known-limitations)
- [Attribution & licence](#attribution--licence)

---

## Feature highlights

| Area | What is included |
| --- | --- |
| **Home** | Live/next match spotlight, database stats, upcoming fixtures, ranking preview, featured events, latest headlines, recent results |
| **Matches** | Live / upcoming / completed filters, search, date range, sorting, pagination, match detail with maps, scoreboard and honest unavailable states |
| **Calendar** | Month navigation, 42-day grid, fixtures grouped by day, overlapping events, timezone-aware display |
| **Tournaments** | Status/tier/year/search filters, detail pages with participants, matches, prize pool, location and source link |
| **Teams** | Ranked team directory, region filter, detail pages with roster, ranking points, results and events |
| **Players** | Search by nickname/full name, role and country filters, detail pages with career history and provider-only stats |
| **Rankings** | Valve Regional Standings snapshot, region filters, date selector, search, movement indicators, podium |
| **News** | Real RSS headlines from Esports Insider and Google News, category filters, outbound links to publishers |
| **Favorites** | Teams, players, tournaments and matches for signed-in users, powered by API + optimistic UI |
| **Accounts** | Register, login, logout, password change, password recovery (single-use tokens), profile and avatar URL |
| **Notifications** | In-app alerts generated from real match status changes, unread counts, mark-all-read, email preference |
| **Admin** | Role/e-mail gated sync console, provider status, ingestion logs and database counts |
| **PWA** | Web manifest, install prompt, generated icons, service worker with offline shell and safe caching |
| **SEO** | Metadata, Open Graph, robots, dynamic sitemap, semantic headings |
| **Quality** | Strict TypeScript, ESLint, Vitest suite, GitHub Actions CI, production build verification |

Every page handles **loading**, **empty** and **error** states. Every navigation link resolves to a real page.

---

## Quick start

### Requirements

- Node.js **20.9+** (22 LTS recommended)
- npm 10+
- Optional: a PostgreSQL 15+ database (Neon, Supabase, local Postgres)

No database server is required for the demo. The app uses **PGlite**, a real embedded PostgreSQL engine,
persisted in `.data/pglite`.

```bash
# 1. Install
npm install

# 2. Create your environment file
cp .env.example .env.local      # Windows: copy .env.example .env.local

# 3. Seed the bundled real-data snapshot
npm run db:seed

# 4. Run
npm run dev
```

Open **http://localhost:3000**.

The repository ships with a committed snapshot (`data/seed.json`, `data/news.json`) so the site is fully
populated immediately: **118 teams, 150 players, 134 tournaments, 65 matches, 100 ranking rows and 86 real
headlines**. Images are mirrored into `public/media` (334 files).

> On Windows PowerShell use `Copy-Item .env.example .env.local`.

### Production-mode preview

```bash
npm run build
npm start
```

The service worker only registers in production, so use this mode to verify PWA install/offline behaviour.

---

## Environment variables

Copy `.env.example` → `.env.local`. Only the first two are needed for a local demo; everything else unlocks
optional capabilities.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Production | PostgreSQL connection string (Neon or any Postgres 15+). Empty = local PGlite. |
| `NEXT_PUBLIC_APP_URL` | Yes | Public app URL; used for metadata, canonical links and same-origin checks. |
| `APP_URL` | Recommended | Server-side app URL fallback for e-mail links / origin checks. |
| `PANDASCORE_API_TOKEN` | Optional | Enables live scores, maps and player statistics. |
| `PANDASCORE_BASE_URL` | Optional | Defaults to `https://api.pandascore.co`. |
| `CRON_SECRET` | Production | Bearer token required by `/api/cron/sync`. |
| `RESEND_API_KEY` | Optional | Enables password-reset e-mail delivery. |
| `EMAIL_FROM` | Optional | Sender identity for Resend. |
| `ADMIN_EMAILS` | Optional | Comma-separated e-mails granted access to `/admin`. |
| `LIQUIPEDIA_USER_AGENT` | Pipeline | Required by Liquipedia terms; identify your project + contact. |
| `NEWS_API_KEY` | Optional | Extra news source; RSS works without it. |
| `NEWS_RSS_FEEDS` | Optional | Comma-separated RSS feed overrides. |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Optional | Distributed rate limiting for multi-instance deployments. |
| `AUTO_MIGRATE` | Optional | `false` disables automatic schema creation (use `npm run db:migrate`). |
| `PGLITE_PATH` | Optional | Override the local embedded database directory. |
| `SESSION_COOKIE_NAME` | Optional | Defaults to `cs2hub_session`. |

Never commit `.env.local` or real secrets. `.gitignore` already excludes them.

---

## Database setup

### Local (zero configuration)

```bash
npm run db:seed
```

This creates the schema (idempotent DDL) and upserts the snapshot into `.data/pglite`. Delete `.data/pglite`
to start from scratch.

### PostgreSQL / Neon (production)

1. Create a database at [neon.tech](https://neon.tech) (or any Postgres 15+).
2. Set `DATABASE_URL="postgresql://…?sslmode=require"` in your deployment environment.
3. Apply the schema and seed data:

```bash
npm run db:migrate
npm run db:seed
```

`npm run db:migrate` executes the canonical idempotent DDL from `lib/db/bootstrap.ts`. `AUTO_MIGRATE=true`
also creates missing tables on first connection, which is convenient for preview deployments.

Schema covers: `users`, `sessions`, `password_reset_tokens`, `teams`, `players`, `team_rosters`,
`tournaments`, `tournament_teams`, `matches`, `match_maps`, `player_match_stats`, `rankings`,
`news_articles`, `favorite_teams`, `favorite_players`, `favorite_tournaments`, `favorite_matches`,
`notification_preferences`, `notifications` and `sync_logs`.

### Promoting an admin

Add your e-mail to `ADMIN_EMAILS` (comma-separated) **or** promote the account in SQL:

```sql
update users set role = 'admin' where lower(email) = lower('you@example.com');
```

Then open `/admin` while signed in.

---

## Data pipeline

The pipeline is intentionally separate from the web app:

```bash
npm run data:fetch     # Liquipedia: teams, players, rosters, events, ticker, VRS rankings
npm run data:news      # RSS: Esports Insider + Google News headlines
npm run db:seed        # upsert snapshot into the database
npm run data:refresh   # all three, in order
```

- Liquipedia requests use a **custom user-agent** (`LIQUIPEDIA_USER_AGENT`), honour API rate limits, and cache
  raw HTML in `.data/raw`. Set `REFETCH=1` to bypass the cache after changing the parser.
- Only the **first** `table2__table` on the Valve Regional Standings page is the global ranking; regional
  sub-tables must not be merged into rank numbers.
- Images are downloaded to `public/media` and referenced locally. Missing images fall back to monogram
  avatars, never broken images.
- Upserts are idempotent: `teams.slug`, `players.slug`, `tournaments.slug`,
  `[matches.provider, matches.externalId]`, `[rankings.source, rankingDate, teamId]`.

The committed snapshot is a **dated import** (Liquipedia CC-BY-SA 3.0), not a live feed.

---

## Live data (PandaScore)

1. Create a token at [developers.pandascore.co](https://developers.pandascore.co/).
2. Set `PANDASCORE_API_TOKEN` in `.env.local`.
3. Sign in as an admin and open **/admin → Live data sync**, or run:

```bash
npm run sync:pandascore
```

The sync writes:
- live / upcoming / recent matches with real statuses and scores,
- map vetoes and per-map scores when the plan allows it,
- per-player K/D/A, ADR, KAST and ratings when the plan allows it,
- `sync_logs` entries and notifications for users following affected teams/matches.

Without a token, every live/statistics surface shows a clearly labelled **provider unavailable** state. No
numbers are simulated.

### Scheduled sync

The endpoint `POST /api/cron/sync` requires `Authorization: Bearer $CRON_SECRET`.

`vercel.json` configures a daily cron at 06:00 UTC. Adjust the schedule to your plan (Hobby allows daily
crons). Alternatively call it from GitHub Actions, Render Cron Jobs, or any scheduler.

---

## Running the app

| Command | Description |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build (typechecked + linted) |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint via Next.js |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit/integrity suite |
| `npm run test:coverage` | Coverage report (V8) |
| `npm run db:seed` | Create schema + load snapshot |
| `npm run db:migrate` | Apply idempotent DDL only |
| `npm run data:fetch` | Refresh Liquipedia snapshot |
| `npm run data:news` | Refresh RSS headlines |
| `npm run data:refresh` | Full refresh + seed |
| `npm run sync:pandascore` | Live provider sync from the CLI |

---

## Testing & quality

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

The Vitest suite covers:

- slug/initials/number/class utilities,
- date, prize, rating and percentage formatting (including “never invent a number” cases),
- auth validation (e-mail normalisation, password policy, reset tokens, preferences bounds),
- rate limiting (limits, independence, window reset, client IP extraction),
- snapshot integrity (unique slugs, referential integrity across rankings/matches, ISO dates, real news URLs,
  no republished article bodies).

GitHub Actions (`.github/workflows/ci.yml`) runs install → lint → typecheck → test → build on every push and
pull request to `main`, and fails on errors.

---

## Production deployment

### Vercel (recommended)

1. Push the repository to GitHub.
2. Import it in Vercel.
3. Add environment variables:
   - `DATABASE_URL` (Neon pooled connection string)
   - `NEXT_PUBLIC_APP_URL` = `https://your-domain`
   - `APP_URL` = `https://your-domain`
   - `CRON_SECRET` (long random string)
   - optional: `PANDASCORE_API_TOKEN`, `RESEND_API_KEY`, `ADMIN_EMAILS`, Upstash credentials
4. Deploy.
5. Apply schema + seed against production **once** from your machine:

```bash
DATABASE_URL="postgresql://…" npm run db:migrate
DATABASE_URL="postgresql://…" npm run db:seed
```

6. Optionally run the live sync from `/admin` after signing in.

`vercel.json` schedules `/api/cron/sync` daily. The route verifies the bearer secret and refuses to run
without it.

### Docker / Node host

```bash
npm ci
npm run build
NODE_ENV=production DATABASE_URL="postgresql://…" npm start
```

Run behind HTTPS. Cookies are `secure` in production, so plain HTTP deployments will not keep sessions.
Set `APP_URL`/`NEXT_PUBLIC_APP_URL` to the exact public origin.

### Post-deploy checklist

- [ ] `GET /api/health` returns `{ "status": "ok" }`
- [ ] `/`, `/matches`, `/rankings`, `/news` render with data
- [ ] register → login → favorite → notification flow works
- [ ] password reset delivers via Resend (or is disabled with a clear message)
- [ ] `/admin` is accessible only to admin accounts
- [ ] `manifest.webmanifest`, `/sw.js`, `/robots.txt`, `/sitemap.xml` load
- [ ] install the PWA and open a previously visited page offline
- [ ] cron request succeeds with the bearer secret and is rejected without it

---

## Project structure

```
cs2-hub/
├─ app/                         # App Router
│  ├─ (pages)/                  # home, matches, calendar, tournaments, teams, players,
│  │                            # rankings, news, search, favorites, notifications, profile,
│  │                            # auth, admin, about, offline
│  ├─ actions/                  # server actions (auth, account)
│  ├─ api/                      # favorites, notifications, search, admin sync, cron, health
│  ├─ manifest.ts               # PWA manifest
│  ├─ robots.ts / sitemap.ts    # SEO
│  ├─ layout.tsx / globals.css  # shell, design tokens
│  └─ error.tsx / not-found.tsx / loading.tsx
├─ components/
│  ├─ ui/                       # button, badge, empty state, pagination, images, skeletons
│  ├─ layout/                   # header, nav, search dialog, notifications, footer
│  ├─ matches|teams|players|tournaments|rankings|news|favorites|account|auth|admin|pwa
├─ lib/
│  ├─ db/                       # schema, idempotent DDL, PGlite/Postgres client
│  ├─ auth/                     # sessions + validation
│  ├─ providers/                # provider interface + PandaScore adapter
│  ├─ queries.ts                # typed read layer for every page
│  ├─ sync.ts                   # idempotent ingestion + notifications
│  ├─ queries / format / utils / rate-limit / email / http
├─ scripts/                     # fetch-data, fetch-news, seed, migrate, sync-pandascore
├─ data/                        # committed real snapshot + news
├─ public/                      # mirrored media, icons, sw.js
├─ tests/                       # Vitest suites
├─ .github/workflows/ci.yml
├─ vercel.json                  # daily cron
└─ .env.example
```

### Architecture notes

- **Read layer**: all page data flows through `lib/queries.ts`; pages never construct ad-hoc SQL.
- **Provider abstraction**: `lib/providers/types.ts` defines capabilities; `pandascore.ts` adapts the external
  API. Adding another provider does not change the UI.
- **Server components by default**; client components only where interaction is needed (favorites, search
  dialog, forms, sync console, PWA).
- **Dynamic rendering**: the root layout is `force-dynamic` because every page is database-backed and the
  header reads the session. Builds never require a database connection.
- **No `server-only` dependency**: ingestion scripts import the same DB/provider modules as the app.

---

## API routes

| Route | Method | Auth | Description |
| --- | --- | --- | --- |
| `/api/health` | GET | Public | Database + app health probe |
| `/api/search?q=` | GET | Public | Rate-limited search across entities |
| `/api/favorites/toggle` | POST | Session | Toggle team/player/tournament/match favorite |
| `/api/notifications` | GET | Session | Recent notifications + unread count |
| `/api/notifications` | POST | Session | Mark one/all notifications read |
| `/api/admin/sync` | POST | Admin | Trigger live/upcoming/recent provider sync |
| `/api/cron/sync` | POST | Bearer secret | Scheduled ingestion for all jobs |

All state-changing routes validate same-origin requests where applicable.

---

## Security model

- **Passwords**: bcrypt (cost 12).
- **Sessions**: 32-byte random tokens; only SHA-256 hashes stored; httpOnly, SameSite=Lax, secure in
  production; 30-day expiry; revoked on password change/account deletion.
- **Password reset**: single-use, hashed tokens, 1-hour expiry, generic response to prevent account enumeration.
- **Input validation**: Zod on every form and API payload; parameterised Drizzle queries.
- **Rate limiting**: in-memory buckets per process, optional Upstash Redis for multi-instance.
- **CSRF**: SameSite cookies + origin checks on mutations.
- **Headers**: nosniff, frame deny, referrer policy, permissions policy.
- **Secrets**: environment variables only; `.env*` ignored.
- **Admin**: `role === "admin"` or `ADMIN_EMAILS` membership.

---

## Known limitations

- Snapshot data is **dated** and not a live feed. Rankings reflect the published snapshot date.
- Live scores, map vetoes and player statistics require a PandaScore token and, for historical detail, a paid
  plan. Without it the UI shows an explicit unavailable state.
- Some source images are unavailable; monogram fallbacks are used.
- E-mail requires `RESEND_API_KEY`; without it, password reset exposes a development-only link locally and
  sends nothing in production.
- Web push is **not** enabled; notifications are in-app. The preference is stored for future use.
- Head-to-head history and advanced analytics are not sourced, so they are not displayed.
- The in-memory rate limiter is per instance; use Upstash for horizontally scaled deployments.

---

## Attribution & licence

- Team, player, tournament, match and ranking data: **Liquipedia Counter-Strike wiki**, licensed
  **CC-BY-SA 3.0**. Rankings mirror the **Valve Regional Standings**.
- Live data: **PandaScore** (when configured).
- Headlines: **Esports Insider** and **Google News** RSS; all rights remain with the publishers. CS2 HUB links
  out and does not republish article bodies.
- Application code: MIT.

CS2 HUB is an independent project and is not affiliated with Valve Corporation, Liquipedia or PandaScore.
Counter-Strike is a trademark of Valve Corporation.
