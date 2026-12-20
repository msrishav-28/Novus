# Privacy Notice

![Zero Tracking](https://img.shields.io/badge/Telemetry-Tab_Session_Only-10B981?style=flat-square)
![Open-Meteo](https://img.shields.io/badge/Weather_%26_GloFAS-Open--Meteo-3B82F6?style=flat-square)
![Supabase RLS](https://img.shields.io/badge/Storage-Bounded_RPCs-3ECF8E?style=flat-square)

What **Novus** stores, what never leaves your browser, and which external services receive coordinates for an Area of Interest (AOI) lookup. See [README.md](../README.md) for the technical overview and [docs/USER_GUIDE.md](./USER_GUIDE.md) for how to use the workspace.

## Data Flow Overview

```mermaid
flowchart LR
  Browser["Browser (React + WebGL)"] -->|"1. Offline place lookup"| LocalPlaces["Bundled Gazetteer & Exonyms (No Network)"]
  Browser -->|"2. Unmatched search fallback"| Geocoders["Open-Meteo / Photon / Nominatim"]
  Browser -->|"3. Imagery tiles & pans"| Imagery["Planetary Computer / Earth Search / GIBS / EUMETSAT"]
  Browser -->|"4. Hazard & thermal check"| Edge["Cloudflare Worker (/api/analyze, /api/firms, /api/insights)"]
  Edge -->|"Weather, AQI, GloFAS flood"| OpenMeteo["Open-Meteo APIs"]
  Edge -->|"STAC scene count check"| EarthSearch["AWS Element 84 Earth Search"]
  Edge -->|"Optional thermal hotspots"| FIRMS["NASA FIRMS (VIIRS NOAA-20/21)"]
  Edge -->|"Optional cited summary"| Gemini["Google Gemini API (Server Secret)"]
  Browser -->|"5. Share / Watchlist Pin / Telemetry"| Supabase["Supabase PostgreSQL (Bounded RPCs)"]
```

## What Novus Stores

Imagery toning, coordinate/GeoJSON parsing, and 3D globe rendering execute directly inside your browser. Novus aggregates anonymous usage metrics and pinned AOIs without storing personal accounts, user cookies, or exact GPS coordinates.

| Record | What Novus Keeps | Retention & Bounding |
| :--- | :--- | :--- |
| **Share (`/s/<id>`)** | Town-level place label, rounded point, matched pass metadata, optional validated monitoring metadata (`<= 16,384` bytes), and view counter. | Rounded to `0.01°` (~1 km); kept cleanly for share link resolution. |
| **Pinned AOI (`aois`)** | Pinned AOI label, radius (`1–100 km`), overall score, score-derived hazard level, and dominant hazard name. | Rounded to `0.01°` (~1 km); hard-capped at **200 active watchlist rows** globally (`pin_aoi`) and **48 historical snapshots per AOI** (`monitor_snapshots` pruned by `record_monitor_snapshot`). Falls back to browser `localStorage` (`novus.aois`, up to 20 AOIs) when Supabase is off. |
| **Usage Visit (`/api/e`)** | Funnel milestones (searches, results, passes/photos opened, share actions, coarse timings), random tab-scoped ID (`sessionStorage`), device class, country (from Cloudflare edge `cf-ipcountry` header), referring host, UTM tags, app version, active UI locale, and browser primary language subtag (`pt`, not `pt-BR`). | Streamed body capped at `16,384` bytes; raw visit/event rows auto-expire after **48 hours**; aggregated hourly/daily counts and `0.1°` (~10 km) cell counts persist. |

Novus never stores IP addresses, cookies, street addresses, or full referrer URLs in its database, and the `/api/e` event handler discards client IPs before forwarding telemetry to Supabase. Cloudflare (edge host) and Supabase process transient request IP addresses strictly in standard network/edge logs.

## External Services & Coordinate Precision

1. **Bundled Gazetteer First**: Place names come primarily from a curated gazetteer bundled in `frontend/public/places/`, so searching near named cities or landmarks happens offline inside your browser.
2. **Geocoder Fallbacks**: Queries missing offline fall back to Open-Meteo Geocoding, then Photon, and Nominatim only when upstream responses stall.
3. **Imagery Archives**: Microsoft Planetary Computer, NASA GIBS, and AWS Element 84 Earth Search (fallback and `/api/analyze` `±0.15°` STAC coverage check, split across `±180°` antimeridian if needed) receive your queried AOI point/bounding box to serve Sentinel-2, Landsat 8/9, Sentinel-1 SAR, GOES, and Himawari imagery. Edge `/api/analyze` ignores untrusted `place`/`geo` query parameters and keys responses strictly on rounded `lat`, `lon`, and `radius_km`.
4. **Meteosat Geostationary Proxy**: EUMETSAT frames are read from Cloudflare KV/R2 (`GEO_CRON="1"` / Option A) or proxied only within validated cadence windows (`<= 7 days`, `backend/api/geo.ts`); the browser communicates with Novus's `/api/geo` endpoint rather than polling EUMETSAT directly.
5. **Environmental & Hazard Telemetry (`/api/analyze`, `/api/firms`, `/api/insights`)**:
   - **Open-Meteo** receives coordinates rounded to 4 decimal places (`weather`, `air-quality`, and Copernicus `flood` GloFAS river discharge feeds).
   - **NASA FIRMS** receives the bounded AOI search window (split across `±180°` antimeridian if needed) when `FIRMS_MAP_KEY` is configured on the server.
   - **Google Gemini** receives only the sanitized place label and server-recomputed `[E1..E7]` evidence summary (passed with `GEMINI_API_KEY` solely in the `x-goog-api-key` header; never raw user IP or client-forged `evidenceBundle`) when configured on the server; otherwise Novus generates the brief locally using its deterministic fallback. Verified insights are edge-cached for `300 s` keyed by rounded `0.01°` coordinates and a SHA-256 bundle digest.

## Cloudflare Runtime & Opt-Out

- Cloudflare Web Analytics records anonymous aggregate page views and load timings without cookies or `localStorage`.
- Cloudflare's free-tier JavaScript detection sets a `cf_clearance` security cookie on the production domain; Novus application code never reads or stores it.
- Usage telemetry (`/api/e`) is active only on configured production hosts (`PRODUCTION_HOSTS`) and is automatically disabled on local dev builds, automated headless browsers, or any tab opened with `?noanalytics=1`.
