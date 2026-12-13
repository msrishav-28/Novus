# Security Policy

![Cloudflare Workers](https://img.shields.io/badge/Edge-Cloudflare_Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Supabase](https://img.shields.io/badge/Database-Supabase_RLS-3ECF8E?style=flat-square&logo=supabase&logoColor=white)

## Reporting a Vulnerability

Please report security issues **privately** through GitHub's private vulnerability reporting:
open the repository's **Security** tab and choose **Report a vulnerability** (or open `/security/advisories/new` on this repository).

Please do not open a public issue or pull request for a security vulnerability, and do not test against deployed live instances holding visitor shares or usage telemetry.

Useful details include: the affected file or endpoint, minimal reproduction steps, and expected security impact. You will receive acknowledgement through the advisory thread and attribution in the fix if desired.

## Security Architecture

- **No Server-Side Credential Leaks**: Optional upstream keys (`GEMINI_API_KEY`, `FIRMS_MAP_KEY`, `CDSE_CLIENT_ID`, `CDSE_CLIENT_SECRET`) exist strictly as server-side Worker secrets (`wrangler secret put`) and are never exposed to browser bundles or error payloads. `GEMINI_API_KEY` is passed solely in the `x-goog-api-key` request header (never in URL query strings).
- **Streamed Payload & Storage Bounds**: `/api/insights` and `/api/e` enforce a streamed UTF-8 byte cap (`MAX_BODY_BYTES = 16_384` via `readUtf8BodyCapped` using both `Content-Length` pre-checks and `request.body.getReader()`) prior to JSON parsing. `shares.monitoring` enforces `pg_column_size(monitoring) <= 16384` at the PostgreSQL layer.
- **Database Boundary**: All public writes and reads execute through bounded `SECURITY DEFINER` PostgreSQL RPCs in `database/migrations/` (`0001_init.sql` through `0036_novus_monitor.sql`) with Row-Level Security (RLS) enabled intentionally with zero direct `anon`/`authenticated` policies, server-derived `overall_level` constraints, `200`-row AOI watchlist cap, and `48`-row-per-AOI snapshot pruning.
- **Evidence & Cache Integrity**: `/api/insights` strips any client-supplied `evidenceBundle`, validates input via `validateMonitoringReport`, sanitizes `placeLabel` against control chars and injected `[Ex]` tags, recomputes `[E1..E7]` strictly server-side, and runs `verifyCitations` before returning or caching prose. Worker routes normalize `analyzeCacheQuery` (`lat`, `lon`, `radius_km` only — stripping arbitrary `place`, `geo`, optical, or tracking params while `handleAnalyze` canonicalizes `placeLabel` from rounded coordinates and derives deterministic `countGeoWatchers` only when `stacVerified` holds) and `firmsCacheQuery` (`lat`, `lon`, `radius_km`, `days`), while `/api/geo` rejects timestamps outside supported cadence or 7-day rolling windows.

## Scope

- **In scope**: this repository's code — edge handlers in `backend/api/`, Worker routing and cache guards in `backend/worker/`, pure domain & monitoring logic in `shared/`, database migrations/RPCs in `database/migrations/`, GitHub Actions CI/CD in `.github/workflows/ci.yml`, and the frontend application in `frontend/`.
- **Out of scope**: upstream third-party services consumed by Novus (Microsoft Planetary Computer, AWS Element 84 Earth Search, NASA GIBS, NASA FIRMS, Open-Meteo Forecast/AQI/GloFAS, EUMETSAT, Google Gemini, Open-Meteo/Photon/Nominatim geocoders) and volumetric denial-of-service floods.
