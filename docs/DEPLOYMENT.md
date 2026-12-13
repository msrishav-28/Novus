# Deploying Novus (Option B `$0/mo` vs Option A `$5/mo`)

![Cloudflare Workers](https://img.shields.io/badge/Edge-Cloudflare_Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Supabase Free](https://img.shields.io/badge/Database-Supabase_Free-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/CI%2FCD-GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)

Novus ships configured for **Option B (`$0/mo` Cloudflare Free + Supabase Free)** out of the box and upgrades cleanly to **Option A (`$5/mo` Workers Paid)** using environment variables in [`wrangler.jsonc`](../wrangler.jsonc)—with zero application code edits required.

## Deployment Architecture

```mermaid
flowchart LR
  User["Browser Client"] --> Edge["Cloudflare Worker (backend/worker/index.ts)"]
  Edge -->|Static Assets| Assets["frontend/dist (Vite + 2,000+ SEO Pages)"]
  Edge -->|"API Routes (/api/*)"| Handlers["Edge Handlers (analyze, firms, insights, geo, e, s, pan)"]
  Handlers -->|"Weather / AQI / GloFAS"| OpenMeteo["Open-Meteo APIs"]
  Handlers -->|"STAC Verification"| Element84["AWS Element 84 Earth Search"]
  Handlers -->|"Option B: OG_MODE=static"| StaticOG["/og-default.png (< 1 ms CPU)"]
  Handlers -->|"Option A: OG_MODE=dynamic"| DynamicOG["/api/og (satori + resvg JPEG)"]
  Edge -->|"Option A: GEO_CRON=1"| GeoCron["1-min Meteosat Cache (KV + R2 novus-geo-tiles)"]
  Handlers -->|"Optional RPCs"| Supabase["Supabase Free (0001..0036 migrations)"]
```

## Cost Modes (`wrangler.jsonc`)

| Mode | Monthly Cost | `OG_MODE` | `GEO_CRON` | Capabilities |
| :--- | :--- | :--- | :--- | :--- |
| **Option B (Default)** | **$0/mo** | `"static"` | `"0"` | Full 3D globe, STAC/GIBS/Open-Meteo & GloFAS flood feeds, browser PNG share cards, `/api/analyze`, `/api/firms`, `/api/insights`, Supabase shares & AOI watchlist (`localStorage` fallback when unset), static `/og-default.png` unfurls (`< 1 ms` CPU). |
| **Option A (Upgrade)** | **$5/mo** | `"dynamic"` | `"1"` | Adds per-share dynamic `satori` + `resvg` JPEG card rendering at `/api/og` and 1-minute EUMETSAT Meteosat frame caching cron (`GEO_FRAMES` KV + `novus-geo-tiles` R2). |

## 1. Supabase Free Setup (Optional)

Novus runs statelessly at `$0/mo` with zero Supabase configuration (watchlist pins persist locally in the browser). To enable `/s/<id>` short links, synced AOI watchlists (up to 200 AOIs, 48 snapshots per AOI), and anonymous tab telemetry:

1. Create a free Supabase project at <https://supabase.com>.
2. Apply migrations in numerical order from `database/migrations/0001_init.sql` through `database/migrations/0036_novus_monitor.sql`.
3. Copy your Project URL and **Publishable (anon) Key** (`sb_publishable_...`). Never expose `service_role` in browser variables or Worker config.

## 2. Cloudflare Workers Setup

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

## 3. GitHub Actions CI/CD (`.github/workflows/ci.yml`)

Every pull request and push runs `npm run typecheck`, `npm run test:backend`, `npm test`, and `npm run build`. Pushing to `main` automatically builds `frontend/dist` (including static SEO place pages) and deploys to Cloudflare Workers when `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets are set (alongside optional `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_SITE_ORIGIN` repository variables).
