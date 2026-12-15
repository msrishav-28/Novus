# Deploying Novus (Vercel & Cloudflare Workers)

![Vercel](https://img.shields.io/badge/Platform-Vercel_Fluid_Compute_Node_24-000000?style=flat-square&logo=vercel&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Edge-Cloudflare_Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Supabase Free](https://img.shields.io/badge/Database-Supabase_Free-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/CI%2FCD-GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)

Novus deploys natively to **Vercel Hobby (`$0/mo` with Node 24 Fluid Compute)** via [`vercel.json`](../vercel.json) and root [`api/*.ts`](../api) Web-standard serverless functions, as well as **Cloudflare Workers (`$0/mo` Option B / `$5/mo` Option A)** via [`wrangler.jsonc`](../wrangler.jsonc)—with zero application code edits required.

## Deployment Architecture

```mermaid
flowchart LR
  User["Browser Client"] --> Platform["Vercel CDN / Cloudflare Worker"]
  Platform -->|Static Assets| Assets["frontend/dist (Vite + 2,000+ SEO Pages)"]
  Platform -->|"API Routes (/api/*)"| Handlers["api/*.ts / backend/api/* (analyze, firms, insights, og, s, e, pan, geo)"]
  Handlers -->|"Weather / AQI / GloFAS"| OpenMeteo["Open-Meteo APIs"]
  Handlers -->|"STAC Verification"| Element84["AWS Element 84 Earth Search"]
  Handlers -->|"Dynamic / Static OG"| ShareCards["Dynamic satori+resvg (Vercel Hobby / CF Option A) or /og-default.png (CF Option B)"]
  Handlers -->|"Optional RPCs"| Supabase["Supabase Free (0001..0036 migrations)"]
```

## Platform Comparison

| Platform & Mode | Monthly Cost | `OG_MODE` | `GEO_CRON` | Capabilities |
| :--- | :--- | :--- | :--- | :--- |
| **Vercel Hobby (Node 24)** | **$0/mo** | `"dynamic"` (default) | N/A | Full 3D globe, static CDN (`frontend/dist` + 2,000+ SEO pages), Fluid Compute Node 24 `/api/*` endpoints, dynamic `satori` + `resvg` JPEG card rendering at `/api/og`, link-unfurl bot rewrites (`?q` -> `/api/s`, `/s/:id` -> `/api/s?id=:id`). |
| **Cloudflare Option B (Default)** | **$0/mo** | `"static"` | `"0"` | Full 3D globe, STAC/GIBS/Open-Meteo & GloFAS flood feeds, browser PNG share cards, `/api/analyze`, `/api/firms`, `/api/insights`, Supabase shares & AOI watchlist, static `/og-default.png` unfurls (`< 1 ms` CPU). |
| **Cloudflare Option A (Upgrade)** | **$5/mo** | `"dynamic"` | `"1"` | Adds per-share dynamic `satori` + `resvg` JPEG card rendering at `/api/og` and 1-minute EUMETSAT Meteosat frame caching cron (`GEO_FRAMES` KV + `novus-geo-tiles` R2). |

## 1. Supabase Free Setup (Optional)

Novus runs statelessly at `$0/mo` with zero Supabase configuration (watchlist pins persist locally in the browser). To enable `/s/<id>` short links, synced AOI watchlists (up to 200 AOIs, 48 snapshots per AOI), and anonymous tab telemetry:

1. Create a free Supabase project at <https://supabase.com>.
2. Apply migrations in numerical order from `database/migrations/0001_init.sql` through `database/migrations/0036_novus_monitor.sql`.
3. Copy your Project URL and **Publishable (anon) Key** (`sb_publishable_...`). Never expose `service_role` in browser variables or Worker config.

## 2. Vercel Deployment (`$0/mo` Hobby, Node 24)

[`vercel.json`](../vercel.json) builds `npm run build` into `frontend/dist`, maps Web-standard Node 24 functions under `api/*.ts` (`/api/health`, `/api/planetary`, `/api/gee-tiles`, `/api/analyze`, `/api/firms`, `/api/insights`, `/api/og`, `/api/s`, `/api/e`, `/api/pan`, `/api/geo`, `/api/geo-frames`), preserves clean URLs (`/admin`, `/place`, `/s/:id`, and link-unfurler `?q` bot rewrites to `/api/s`), and enforces security/cache headers.

1. Link this repository to the fresh Vercel project named `novus`, then deploy the production archive:
   ```bash
   npx vercel link --project novus
   npx vercel deploy --prod --yes --archive=tgz
   ```
2. Optional Vercel Environment Variables (Production & Preview):
   - `GEMINI_API_KEY`: enables Gemini 2.5 Flash executive briefs at `/api/insights` (degrades cleanly to deterministic telemetry synthesis when omitted).
   - `FIRMS_MAP_KEY`: enables active NASA FIRMS VIIRS hotspot feeds at `/api/firms`.
   - `GEE_SERVICE_ACCOUNT_JSON`: optional stringified Google Earth Engine service-account JSON for `/api/gee-tiles` (returns `{ configured: false, tileUrlTemplate: null }` when unset or `@google/earthengine` is not installed).
   - `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`: enables `/s/<id>` persistent short links and synced watchlists.
   - `OG_MODE`: defaults to dynamic rendering on Vercel; set `"static"` to always redirect `/api/og` to `/og-default.png`.
   - `PRODUCTION_HOSTS` and `VITE_SITE_ORIGIN`: comma-separated custom production domains and canonical origin (automatically falls back to `VERCEL_PROJECT_PRODUCTION_URL`).
   - Use `GET /api/health` (`no-store`) to verify deployment runtime, mode, and boolean provider readiness without leaking credentials.

## 3. Cloudflare Workers Setup

1. Authenticate Wrangler once:
   ```bash
   npx wrangler login
   ```
2. Check [`wrangler.jsonc`](../wrangler.jsonc):
   - Default Option B keeps `"OG_MODE": "static"` and `"GEO_CRON": "0"`.
   - If deploying Option A (`$5/mo` Workers Paid), create your own `GEO_FRAMES` KV namespace and `novus-geo-tiles` R2 bucket (`npx wrangler r2 bucket create novus-geo-tiles --location weur`), update `"id"` in `wrangler.jsonc`, and set `"OG_MODE": "dynamic"` and `"GEO_CRON": "1"`.
   - Update `PRODUCTION_HOSTS` and `VITE_SITE_ORIGIN` / `SITE_URL` to your own domain on forks.
3. Configure optional server-only API secrets (all endpoints degrade cleanly to `$0/mo` deterministic fallbacks when omitted):
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put FIRMS_MAP_KEY
   npx wrangler secret put CDSE_CLIENT_ID
   npx wrangler secret put CDSE_CLIENT_SECRET
   ```
4. Configure build/runtime variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SITE_ORIGIN`, `SITE_URL` — see [`.env.example`](../.env.example)), then validate and deploy:
   ```bash
   npm run typecheck
   npm run test:backend
   npm test
   npm run deploy
   ```

## 4. GitHub Actions CI/CD (`.github/workflows/ci.yml`)

Every pull request and push runs `npm run typecheck`, `npm run test:backend`, `npm test`, and `npm run build`. Pushing to `main` automatically deploys to Cloudflare Workers when `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets are set, and to Vercel Production when `VERCEL_TOKEN` (with `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` variables) is set.
