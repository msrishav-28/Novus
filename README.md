# Novus.

![React 19](https://img.shields.io/badge/Frontend-React_19_%2B_Vite_8-61DAFB?style=flat-square&logo=react&logoColor=07080A)
![Three.js](https://img.shields.io/badge/3D_Globe-Three.js_WebGL-ECE8E0?style=flat-square&logo=threedotjs&logoColor=07080A)
![TypeScript 5](https://img.shields.io/badge/Language-TypeScript_5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vercel Fluid Compute](https://img.shields.io/badge/Vercel-Fluid_Compute_Node_24-000000?style=flat-square&logo=vercel&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Edge-Cloudflare_Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Supabase](https://img.shields.io/badge/Database-Supabase_RLS-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![MIT License](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)

**Earth, observed live from orbit.** Novus brings real-time orbital imagery discovery, multi-sensor Earth observation, and physically grounded multi-hazard environmental intelligence to any location on Earth.

Built by [@msrishav-28](https://github.com/msrishav-28). Source: <https://github.com/msrishav-28/Novus> · Support: <https://buymeacoffee.com/msrishav28> · <https://novus.earth>

## System Overview

```mermaid
flowchart LR
  subgraph Browser["Browser (React 19 + Three.js + WebGL)"]
    Client["Search, globe, imagery, monitoring, share UI"]
    Bmc["Static Buy Me a Coffee logo asset<br/>frontend/public/brand/bmc/bmc-logo.svg"]
    Client --> Bmc
  end
  subgraph Runtime["Vercel Functions or Cloudflare Worker"]
    Analyze["/api/analyze"]
    Health["/api/health"]
    Gee["/api/gee-tiles"]
    Planetary["/api/planetary"]
    Firms["/api/firms"]
    Insights["/api/insights"]
    Pan["/api/pan"]
    Geo["/api/geo<br/>/api/geo-frames"]
    Share["/api/s<br/>/api/og"]
    Events["/api/e"]
  end
  Client -->|Search and reports| Analyze
  Client --> Health
  Client --> Gee
  Client --> Planetary
  Client --> Firms
  Client --> Insights
  Client --> Pan
  Client --> Geo
  Client --> Share
  Client --> Events
  Client -->|Direct imagery and place lookup| Public["Planetary Computer, Earth Search, NASA GIBS, EUMETSAT, geocoders"]
  Analyze -->|Weather, AQI, GloFAS, STAC| Feeds["Open-Meteo, Earth Search"]
  Firms --> FIRMS["NASA FIRMS"]
  Planetary --> Hazards["USGS + NASA EONET"]
  Insights --> Brief["Server-verified [E1..E7] evidence + optional Gemini"]
  Gee --> EarthEngine["Optional Google Earth Engine"]
  Pan --> CDSE["Copernicus Data Space Ecosystem"]
  Geo --> EUMETSAT["EUMETSAT Meteosat"]
  Share --> DB["Supabase PostgreSQL (optional)"]
  Events --> DB
```

Novus runs natively on **Vercel Hobby (`$0/mo`, Node 24 Fluid Compute with static dist + Web-standard `api/*.ts` handlers)** and **Cloudflare Workers + Static Assets** (`$0/mo` default via **Option B**: `OG_MODE="static"`, `GEO_CRON="0"`, or **Option A** `$5/mo` Workers Paid: `OG_MODE="dynamic"`, `GEO_CRON="1"`), paired with optional **Supabase Free**.

```text
api/          Vercel Node.js 24 wrappers for /api/analyze, /api/health, /api/gee-tiles, /api/planetary, /api/firms, /api/insights, /api/pan, /api/geo, /api/geo-frames, /api/s, /api/og, and /api/e
frontend/     React 19 + Three.js Earth UI, WebGL globe shaders, planetary hazard markers, WCAG 2.2 AA AOI search, Watchlist alerts
frontend/public/brand/bmc/ Buy Me a Coffee logo asset (`bmc-logo.svg`) used by the app
backend/      Shared API handlers and Cloudflare Worker router for the same endpoint set
shared/       Pure TypeScript domain core: hazard models, planetary feeds & noticing engine, GloFAS river discharge, Rothfusz Heat Index, IPCC Tier-1 impacts, [E1..E7] verifier, i18n
database/     PostgreSQL / Supabase SQL migrations (0001_init..0036_novus_monitor) + SQL verification tests
scripts/      Build-time static SEO generator (2,000+ place pages), favicon/PNG builder, font subsetters, HarfBuzz WASM tools
```

## Capabilities

- **True Satellite Imagery & Replay**: Discovers optical (`10 m` Sentinel-2, `15 m` pan-sharpened Landsat 8/9), C-band SAR radar (`20 m` Sentinel-1 RTC), polar daily mosaics (VIIRS NOAA-20/21, MODIS Aqua), and live geostationary scans (GOES-18/19, Himawari-9, Meteosat-9/12), with per-pixel cloud spot checks (`64x64` SCL / QA_PIXEL masks) and pushbroom swath replay.
- **Non-Drag Accessible AOI Input (`WCAG 2.2 AA`)**: Enter place names, decimal/DMS coordinates, bounding boxes (`minLon, minLat, maxLon, maxLat`), or pasted GeoJSON geometries directly in the search bar alongside click/long-press globe pin drops.
- **Multi-Hazard Engine (`shared/monitoring/`)**:
  - **Wildfire** (biome-normalized Canadian FWI-inspired thresholds + active **NASA FIRMS VIIRS NOAA-20 & NOAA-21** hotspots; `MODIS Terra` and `VIIRS S-NPP` excluded following 2026 retirements).
  - **Flood** (observed 7d/30d rainfall with `forecast_days=0`, `0–7 cm` soil moisture, relief weight, and **Open-Meteo Copernicus GloFAS river discharge** `3-day peak` & anomaly ratio).
  - **Heat Stress** (**NOAA / NWS Rothfusz Heat Index** regression above `26.7°C` and `40% RH` + apparent temperature).
  - **Runoff & Saturation** (rainfall + soil moisture trigger gates paired with terrain elevation relief).
  - **Storm & Pressure** (sea-level `pressure_msl` / hypsometric conversion + `10 m` wind speed).
- **Honest Observability & Trust Tier**: Computes `trustTier` (`High`, `Moderate`, `Limited`), `dataQuality` (`complete`, `partial`, `imagery-only`, `unavailable`), and never reports `clear` when `opticalScenes === 0` (`sar-only` or `no-optical`, plus `cloud-blind` / `sar-fallback` above `40%` mean cloud cover).
- **Citation-Locked Briefs (`/api/insights`), Planetary Stream & Alerts**: Recomputes `[E1..E7]` evidence server-side from validated telemetry, streams USGS Earthquake & NASA EONET v3 multi-hazard notices (`/api/planetary`) onto the 3D globe and compact `PlanetaryFeedPanel`, offers interactive Evidence Inspector `[E1..E7]` chips, `Cards | Table` accessible parity, 1-click `.md` brief export, and a bounded AOI Watchlist (`<= 200` AOIs, `<= 48` snapshots per AOI) with `All | Alerts` elevated-hazard filtering.
- **20 Languages & Instant Share Cards**: Static localized bundles (including right-to-left Arabic), synchronized browser PNG export, and `/s/<id>` social unfurls.

## Documentation

### For Users & Analysts
- [User Guide](./docs/USER_GUIDE.md) — Searching by place, coordinates, bounding box, or GeoJSON; reading verdicts, pushbroom replay, multi-hazard `Cards | Table` views, `[E1..E7]` citations, and Watchlist snapshots.
- [Scientific Accuracy & Methodology](./docs/ACCURACY.md) — Observability gates, FWI/GloFAS/Rothfusz/IPCC Tier-1 formulas, sensor limitations, and citation verification rules.
- [Privacy Notice](./docs/PRIVACY.md) — What stays in the browser, `0.01°`/`0.1°` rounding, upstream API data flows, and telemetry opt-out.

### For Developers & Operators
- [Architecture & Module Contracts](./docs/ARCHITECTURE.md) — Monorepo modules, STAC/GIBS/EUMETSAT/Open-Meteo data contracts, Worker caching, and database RPCs.
- [Deployment Guide (Vercel `$0/mo` & Cloudflare Workers)](./docs/DEPLOYMENT.md) — Vercel Fluid Compute Node 24, Cloudflare Free vs Workers Paid, Supabase Free setup, and GitHub Actions CI/CD.
- [Self-Hosting Guide](./docs/SELF-HOSTING.md) — Stateless operation, Supabase migrations `0001..0036`, R2/KV Meteosat cache, and build-time assets.
- [Design System](./docs/DESIGN.md) — Swiss-instrument anti-slop rules, colour tokens, typography, motion, and 3D art direction.
- [Internationalization (`docs/I18N.md`)](./docs/I18N.md) — Language selection, script typography, exonym tables, and [translation guides](./docs/i18n/TRANSLATING.md).
- [Phone UX Audit](./docs/phone-audit.md) — Measured mobile layout checks and fixes.
- [Security Policy](./SECURITY.md) & [Third-Party Notices](./THIRD_PARTY_NOTICES.md).

## Local Development

```bash
npm install
npm run typecheck
npm run test:backend
npm test
npm run dev          # Vite frontend at http://localhost:5173
npm run build        # Builds frontend/dist + 2,087 static SEO place pages
```

See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) for Vercel (`$0/mo`) and Cloudflare Workers (`$0/mo` / `$5/mo`) deployment steps.
