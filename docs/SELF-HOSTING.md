# Self-hosting

How to run your own copy of **Novus**: a static Vite app in `frontend/` paired with edge endpoints on a Cloudflare Worker in `backend/`, and an optional Supabase PostgreSQL backend in `database/`.

For a fast step-by-step deployment checklist comparing **Option B (`$0/mo` Cloudflare Free)** and **Option A (`$5/mo` Workers Paid)**, see [docs/DEPLOYMENT.md](./DEPLOYMENT.md).

## What works without a backend

Everything people come for works with **no Supabase project and no paid secrets**:

- the 3D globe;
- the STAC / GIBS / EUMETSAT archive pass & imagery search;
- deterministic multi-hazard & IPCC Tier-1 ecological screening (browser + Open-Meteo feeds);
- local AOI watchlist persistence (`localStorage` fallback when Supabase env vars are unset);
- pass replays and browser-rendered PNG share cards.

With the Supabase variables unset:

- stored shares and anonymous usage stats switch off quietly;
- share links fall back to self-describing URLs, whose cards render from their own parameters;
- `/s/<id>` short links and the `/admin` page have nothing to read.

## 1. Supabase (optional)

1. Create a free Supabase project. Note its **project ref** (the `<ref>` in `https://<ref>.supabase.co`).
2. Apply the migrations in order (`database/migrations/0001_init.sql` through `database/migrations/0036_novus_monitor.sql`). Every migration is idempotent.

   Paste each `database/migrations/*.sql` file into the Supabase SQL Editor in numerical order (or run the Management API via `scripts/backend-migrate.sh` after updating its directory path to `database/migrations`).
   - The migrations enable `pgcrypto` and `pg_cron`. `pg_cron` runs the hourly event rollup and the 48-hour raw-visit prune.
   - They create an isolated private helper schema and `aois` / `aoi_snapshots` watchlist tables (`0036_novus_monitor.sql` enforces consistent `overall_level` derivation and caps snapshots at 48 rows per AOI).
   - Browsers can only call `security definer` RPC functions. No table has direct `anon` or `authenticated` access (RLS is enabled intentionally with zero direct client policies).
3. Make yourself the admin of `/admin`. No admin is seeded by the migrations.

   ```bash
   SUPABASE_PROJECT_REF=<ref> SUPABASE_ACCESS_TOKEN=<token> scripts/backend-set-admin.sh you@example.com
   ```

   - Then sign in once at `https://<your site>/admin` with that address, using the emailed magic link or code.
   - Admin access needs a confirmed, non-anonymous Supabase Auth user whose email is on the list.
   - In Supabase **Authentication -> URL Configuration**:
     - set the Site URL to your site;
     - add `https://<your site>/admin` to the redirect URLs.
4. Optional: check your project's SQL (`database/tests/*.sql`; each test runs inside a rolled-back transaction).

Every `scripts/backend-*.sh` script needs `SUPABASE_PROJECT_REF` and has no default, so none of them can point at someone else's project by accident.

`scripts/backend-purge-dev.sh` **deletes data**. It also needs `--confirm <ref>`. Never run it against a project holding real visitors' data.

## 2. Environment variables

Copy `.env.example` to `.env.local` for local development, and set the same names on your Cloudflare Worker (section 3 says which are build variables and which the Worker reads).

| Variable | Where | What it does |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | build + Worker | `https://<ref>.supabase.co`. Unset: Supabase shares, AOI DB sync, and telemetry are off. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | build + Worker | The **publishable** key (`sb_publishable_...`). It ships to every browser, so never use a secret or `service_role` key. |
| `SITE_URL` | Worker | Optional. Canonical origin for share pages and card URLs (`og:image`, canonical). Defaults to the request origin. |
| `VITE_SITE_ORIGIN` | build | Canonical origin written into every static SEO page and sitemap (`frontend/dist/`). Defaults to `https://www.novus.earth`; set to your own domain on forks. |
| `OG_MODE` | Worker (`wrangler.jsonc`) | `"static"` (`$0/mo` Option B default, serves `/og-default.png` in `< 1 ms` CPU) or `"dynamic"` (`$5/mo` Option A, live `satori` + `resvg` JPEG rendering). |
| `GEO_CRON` | Worker (`wrangler.jsonc`) | `"0"` (`$0/mo` Option B default) or `"1"` (`$5/mo` Option A, 1-minute EUMETSAT Meteosat frame caching cron). |
| `GEMINI_API_KEY` | Worker secret | Optional. Enables server-verified Gemini narrative briefs in `/api/insights` (falls back deterministically when unset). |
| `FIRMS_MAP_KEY` | Worker secret | Optional. Enables live NASA FIRMS VIIRS NOAA-20 & NOAA-21 thermal hotspot counts in `/api/firms` and `/api/analyze`. |
| `CDSE_CLIENT_ID`, `CDSE_CLIENT_SECRET` | Worker secrets | Optional. Enables the Landsat 15 m panchromatic band in `/api/pan`. Without them, photos keep the 30 m layer. |

The Worker also accepts `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`, which take precedence over the `VITE_` names.

## 3. Deploy to Cloudflare Workers

`wrangler.jsonc` serves `frontend/dist/` as static files and runs `backend/worker/index.ts` for `/`, `/s/*`, `/place`, `/place/*`, and `/api/*`.
`backend/worker/router.ts` holds the routes, and `frontend/public/_headers` the static files' headers.

1. Choose **Option B (`$0/mo` Cloudflare Free default)** with `OG_MODE="static"` and `GEO_CRON="0"`, or subscribe to **Option A (`$5/mo` Workers Paid)** and set `OG_MODE="dynamic"` and `GEO_CRON="1"` (`satori` + `resvg` share card rendering requires Workers Paid CPU headroom).
2. Create a Worker from the repository (Workers Builds). Build command `npm run build`; deploy command `npx wrangler deploy`.
3. Set build variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SITE_ORIGIN`), runtime vars (`SUPABASE_URL`/`VITE_SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`/`VITE_SUPABASE_PUBLISHABLE_KEY`, `SITE_URL`, `OG_MODE`, `GEO_CRON`), and optional secrets (`GEMINI_API_KEY`, `FIRMS_MAP_KEY`, `CDSE_CLIENT_ID`, `CDSE_CLIENT_SECRET`) via `npx wrangler secret put`. `keep_vars` in `wrangler.jsonc` preserves dashboard variables across deploys.
4. Put your own domain in `PRODUCTION_HOSTS` in `wrangler.jsonc`. One Worker answers your domain and every preview URL, so the event relay writes only for those hosts, and every other host is marked `noindex`. Previews share whatever database you give the Worker.
5. Serve the Worker on your domain: a Worker route (`www.example.org/*`) on a proxied DNS record, or a Custom Domain.
6. Check what Cloudflare adds to a proxied domain's pages. **Web Analytics** may be on already (Web Analytics -> your site -> Manage site); it is cookieless. **JavaScript detections** adds a script and a `cf_clearance` cookie (kept up to a year) to every page. The free plan cannot turn it off, even with Bot Fight Mode off; Pro and above can. If your privacy notes promise no cookies, disclose this as Novus's [Privacy Notice](./PRIVACY.md) does.

Locally, after `npm run build`, `npm run dev:worker` runs the Worker in Cloudflare's runtime. Put its secrets and runtime vars in `.dev.vars`.

With Workers Builds, a second trigger for every branch except `main` (deploy command `npx wrangler versions upload`) gives each push a preview URL on `workers.dev`. Previews are marked `noindex` and write no usage events.

### Usage telemetry

In-app usage events are only sent from hosts matching `PRODUCTION_HOSTS` in `frontend/src/lib/telemetry.ts`. A fork sends no usage events unless its own production domain is configured there.

Nothing in the code points at the official site's database: with no env vars, the backend is simply off. The app loads no third-party analytics script of its own.

**Meteosat frames on Option A (`GEO_CRON="1"`).** EUMETSAT asks high-traffic sites not to proxy every visitor's map request directly to EUMETView, so with `GEO_CRON="1"` the Worker fetches each Meteosat frame once on a cron timer (`triggers.crons` in `wrangler.jsonc`: every minute, most runs do nothing), keeps it about an hour, and cuts each visitor's small picture from it (`backend/api/_lib/geoFill.ts`, `backend/api/geo.ts`): frame metadata in a Workers KV namespace (`GEO_FRAMES`), frame tiles in an R2 bucket (`GEO_TILES`, see `backend/worker/geoStore.ts`). `wrangler.jsonc` ships with the project's `GEO_FRAMES` namespace ID, which no other account can use: remove or replace `"id"` before your first `wrangler deploy` (`npx wrangler kv namespace list` prints yours).

The bucket (`GEO_TILES`, named `novus-geo-tiles` in `wrangler.jsonc`) must be created in your account if using Option A R2 caching:

```bash
npx wrangler r2 bucket create novus-geo-tiles --location weur
npx wrangler r2 bucket lifecycle add novus-geo-tiles stray-tiles t/ --expire-days 1
```

Under `npm run dev` (without `GEO_CRON="1"` and populated KV/R2 stores), cached Meteosat endpoints return `503`/`404` JSON cleanly outside supported cadence windows. To test the scheduled fill locally, run `npx wrangler dev --test-scheduled` after `npm run build` and trigger `curl "http://localhost:8787/__scheduled?cron=*+*+*+*+*"`.

Dynamic share cards render with `satori` and `resvg` (`backend/api/_lib/ogRender.ts`). Workers run only WebAssembly bundled at deploy time, so the Worker registers bundled fonts and WebAssembly (`backend/api/_lib/bundled.ts`), and `backend/worker/harfbuzz.ts` starts HarfBuzz without compiling anything at runtime.

## 4. Build-time data and CI (`.github/workflows/ci.yml`)

Novus queries live STAC, NASA GIBS, EUMETSAT, Open-Meteo, and NASA FIRMS endpoints directly rather than maintaining a CelesTrak TLE cron workflow. Static place gazetteers, exonym tables, icon PNGs, and 2,000+ SEO pages are generated by local build scripts:

- `npm run build`: typechecks, builds `frontend/dist/`, and runs `tsx scripts/build-seo.ts`.
- `npm run data:places`, `npm run data:exonyms`, `npm run data:blocker-rules`, `npm run icons`: regenerate offline place shards, exonym indexes, and icons.
- `.github/workflows/ci.yml`: runs `npm run typecheck`, `npm run test:backend`, `npm test`, and `npm run build` on every push/PR, and deploys to Cloudflare Workers on `main` when `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets are configured.

## 5. Textures and fonts

`frontend/public/textures` and `backend/api/_fonts` are committed, so you don't need to rebuild them.
Buy Me a Coffee's logo asset (`bmc-logo.svg`) is also shipped locally from `frontend/public/brand/bmc/`; the app opens the external support page only when a visitor follows its link.

To regenerate them:
- `scripts/build-textures.py` needs the source maps listed in its header.
- `scripts/backend-fonts.py` needs `fonttools` and `node_modules`.

Licenses and the attribution each asset needs are listed in [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md).
