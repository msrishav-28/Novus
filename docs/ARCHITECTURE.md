# Novus: architecture and module contracts

![React 19](https://img.shields.io/badge/Frontend-React_19_%2B_Vite_8-61DAFB?style=flat-square&logo=react&logoColor=07080A)
![Three.js](https://img.shields.io/badge/3D_Globe-Three.js_0.187-ECE8E0?style=flat-square&logo=threedotjs&logoColor=07080A)
![Cloudflare Workers](https://img.shields.io/badge/Edge-Cloudflare_Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Supabase](https://img.shields.io/badge/Database-Supabase_PostgreSQL-3ECF8E?style=flat-square&logo=supabase&logoColor=white)

**Product:** enter any place, coordinate, bounding box, or GeoJSON AOI -> see recent public satellite observations over the 7-day window (optical, SAR radar, polar weather, and geostationary scans) alongside live multi-hazard and hydrologic screening.

## System Topology

```mermaid
flowchart TD
  subgraph Browser["Browser Client (frontend/src/)"]
    UI["Landing / SearchBox / ResultsView / MonitoringPanel / ShareSheet"]
    Globe["Three.js WebGL Globe (frontend/src/globe/)"]
    Engine["Archive Report Engine (frontend/src/engine/report.ts)"]
    Imagery["STAC, GIBS, EUMETSAT & Pixel Worker (frontend/src/imagery/)"]
    MonClient["Monitoring Client (frontend/src/monitoring/)"]
    UI --> Engine
    UI --> Globe
    Engine --> Imagery
    Engine --> MonClient
  end

  subgraph Shared["Pure Domain Core (shared/)"]
    MonCore["Hazards, GloFAS, Rothfusz, IPCC Tier-1, [E1..E7] Verifier (shared/monitoring/)"]
    CardCore["CardSpec, Wordmark, I18N, ToneRender, SEO (shared/card, i18n, imagery, seo)"]
  end

  subgraph Edge["Cloudflare Worker / Vercel Functions (backend/ & api/)"]
    Router["Router & Cache Normalizers (backend/worker/router.ts)"]
    Analyze["GET /api/analyze (Element 84 STAC + Open-Meteo + GloFAS + FIRMS)"]
    Firms["GET /api/firms (VIIRS NOAA-20 & NOAA-21)"]
    Planetary["GET /api/planetary (USGS Earthquakes + NASA EONET + Indicators)"]
    Insights["POST /api/insights ([E1..E7] Recompute + Gemini + 300s Cache)"]
    Health["GET /api/health & /api/gee-tiles (Readiness & Optional GEE)"]
    Media["/api/og, /api/s, /api/pan, /api/geo, /api/geo-frames, /api/e"]
    Router --> Analyze
    Router --> Firms
    Router --> Planetary
    Router --> Insights
    Router --> Health
    Router --> Media
  end

  subgraph Storage["Supabase Free (database/migrations/0001..0036)"]
    RPCs["SECURITY DEFINER RPCs (create_share, get_share, pin_aoi, list_aois, record_monitor_snapshot, list_monitor_snapshots, log_events)"]
  end

  Engine --> MonCore
  MonClient --> Firms
  MonClient --> Insights
  Analyze --> MonCore
  Insights --> MonCore
  UI -->|RPC-Only| RPCs
  Media --> RPCs
```

Stack: Vite 8 + React 19 + TypeScript 7 (`tsc -b`) + three.js 0.187 via `@react-three/fiber` 9 / `drei` 10 / `postprocessing`. State: zustand (`frontend/src/state/store.ts`). Hosting: Cloudflare Worker (`backend/worker/index.ts`, static files from `frontend/dist/` + `backend/api/` handlers). DB: Supabase (`database/migrations/`, RPC-only access, publishable key).

Read first: [`docs/DESIGN.md`](./DESIGN.md) (non-negotiable art direction), `frontend/src/types.ts` (shared frontend contracts), `frontend/src/lib/geo.ts` (coordinate & sun math), `frontend/src/state/store.ts` (app state), `shared/monitoring/types.ts` (monitoring contracts), `frontend/src/ui/system/*` (primitives).

## Data Sources & Upstream Contracts

| Feed / Asset | Endpoint / Path | Notes |
| --- | --- | --- |
| Sentinel-2 + Landsat search | `GET https://planetarycomputer.microsoft.com/api/stac/v1/search?...` (POST fallback only if GET fails, `frontend/src/imagery/stac.ts`) | Collections `sentinel-2-l2a`, `landsat-c2-l2`; `intersects` Point; `datetime` range; props `platform`, `eo:cloud_cover`, `view:sun_elevation`. |
| Sentinel-1 radar search | `GET https://planetarycomputer.microsoft.com/api/stac/v1/search?...` collection `sentinel-1-rtc` (`searchRadar`) | RTC gamma0 backscatter on a UTM grid (`10 m` spacing, `20 m` display); rendered on the `--ink-2` -> `--ice` -> bone ramp (`shared/imagery/radar.ts`, `frontend/src/imagery/radarTone.ts`). |
| Crops (server-rendered) | `GET https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/{minx},{miny},{maxx},{maxy}/{w}x{h}.{jpg,png}` | Shared geometry (`shared/imagery/toneRender.ts` `pcRenderQuery` & `pcCropUrlAt`) on the rounded `0.01°` UTM grid (`shared/imagery/utm.ts`), toned off the main thread in the pixel worker (`shared/imagery/tone.ts`). |
| Cloud mask (spot, clear share, tone) | `GET .../api/data/v1/item/bbox/{box}/64x64.npy?collection=...&assets=SCL` (`qa_pixel` for Landsat) | `shared/imagery/toneRender.ts` `maskUrl`: `64x64` raw classes in lon/lat; SCL `8, 9` = cloud, `10` = thin cirrus, `3` = shadow. |
| Fallback S2 & Edge STAC verification | `https://earth-search.aws.element84.com/v1/search` | Browser fallback (`sentinel-2-c1-l2a`) AND edge `/api/analyze` `POST /v1/search` (`4 s` timeout, trailing 7 days, `±0.15°` bbox split across `±180°` antimeridian via `splitAntimeridianBboxes`, scene ID dedupe, `sentinel-2-l2a` & `sentinel-1-grd`, `limit: 24`). |
| Weather imagery | NASA GIBS WMS (`https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi`) + WMTS probes (`frontend/src/imagery/gibsTiles.ts`) | Active VIIRS (`NOAA-20`, `NOAA-21`), MODIS Aqua, GOES-East/West GeoColor, Himawari-9 Band 3 visible & Band 13 infrared (`frontend/src/imagery/infrared.ts`). **WMS 1.3.0 EPSG:4326 BBOX axis order is `lat,lon`.** |
| Meteosat frames | `/api/geo` & `/api/geo-frames` (`backend/api/geo.ts`, `backend/api/geo-frames.ts`, `backend/api/_lib/geoFill.ts`) | On Option A (`GEO_CRON="1"`), Worker caches each frame in KV (`GEO_FRAMES`) + R2 (`GEO_TILES`, bucket `novus-geo-tiles`). On Option B (`GEO_CRON="0"`), `/api/geo` strictly validates cadence & 7-day rolling bounds (`MAX_GEO_ARCHIVE_AGE_MS`) before redirecting or answering `503`/`404` JSON. |
| Weather, AQI & GloFAS Flood | Open-Meteo Forecast (`forecast_days=0`, `pressure_msl`), Air Quality, and Copernicus GloFAS Flood (`https://flood-api.open-meteo.com/v1/flood`, `past_days=7&forecast_days=3`) | Configured in `shared/monitoring/weatherAndAir.ts`; consumed both by `frontend/src/monitoring/weatherAndAir.ts` and `backend/api/analyze.ts`. |
| Active thermal hotspots | `GET /api/firms` (`backend/api/firms.ts`) | Queries NASA FIRMS **VIIRS NOAA-20 (`VIIRS_NOAA20_NRT`) and NOAA-21 (`VIIRS_NOAA21_NRT`)** only; splits `±180°` antimeridian crossings, caps CSV reads at `2,000` lines, keeps true `count` separate from top-100 `hotspots`. |
| Places, offline & geocoding | `frontend/public/places/<version>/s/<prefix>.txt`, `/l.txt`, `/t/<tile>.txt` + Open-Meteo / Photon / Nominatim | Built from GeoNames by `scripts/build-places.ts`; browser searches offline first and falls back to Open-Meteo Geocoding -> Photon -> Nominatim reverse. |
| Time zone | `@photostructure/tz-lookup` | `tzlookup(lat, lon)` -> IANA tz (`frontend/src/imagery/geocode.ts`, `backend/api/_lib/share.ts`). |

## Repository & Module Boundaries

| Module | Directories | Key Contracts & Responsibilities |
| --- | --- | --- |
| **shared/monitoring** | `shared/monitoring/` | Pure TS deterministic hazards (`wildfire` FWI, `flood` + GloFAS, `heatwave` Rothfusz, `landslide` rainfall+soil trigger, `cyclone` MSL pressure), planetary USGS/EONET feeds & noticing diff engine (`planetary.ts`), `assessObservability`, `assessImpact` (IPCC Tier-1), `buildEvidenceBundle` (`[E1..E7]`), `verifyCitations`, `validateMonitoringReport`. |
| **shared/card, i18n, imagery, seo** | `shared/card/`, `shared/i18n/`, `shared/imagery/`, `shared/seo/` | Shared share-card spec (`cardSpec.ts`), SVG wordmark (`wordmark.ts`), 20-locale card copy (`shared/i18n/card/`), UTM/tone math (`tone.ts`, `toneRender.ts`, `utm.ts`), SEO HTML & reader extractor (`readerPage.ts`). |
| **engine** | `frontend/src/engine/` | Imagery-first 7-day report builder (`computeReport` in `report.ts`), curated sensor profiles (`profiles.ts`), wires `env.flood` into `assessMonitoring`, computes `[E1..E7]` bundle. |
| **imagery** | `frontend/src/imagery/` | STAC + GIBS + EUMETSAT discovery, UTM crops, 64x64 cloud spot checks, geocoding, exonym search. |
| **monitoring (client)** | `frontend/src/monitoring/` | Fetches Open-Meteo weather/AQI/GloFAS + `/api/firms` + `/api/insights` + `/api/planetary` (`planetaryClient.ts` noticing snapshot diff). |
| **globe** | `frontend/src/globe/` | `<GlobeCanvas/>` (WebGL 2 Earth, sun/terminator, clouds, atmosphere, stars, capture decals, ground tracks, dropped pin, instanced `PlanetaryMarkers`, context-loss recovery). |
| **ui-shell & results** | `frontend/src/ui/{hud,landing,pages,results,share,system,timelapse}/` | `<Hud/>`, `<Landing/>`, `<SearchBox/>` (`aoiParser.ts` decimal/DMS/bbox/GeoJSON), `<AboutPage/>`, `<ResultsView/>`, `<MonitoringPanel/>` (`Cards \| Table`, `[E1..E7]` Evidence Inspector, `.md` export, Watchlist `All \| Alerts` filter), `<PlanetaryFeedPanel/>`, `<ShareSheet/>`, `<Timelapse/>`. |
| **backend & api** | `backend/api/`, `backend/worker/`, `api/` | Cloudflare Worker router (`router.ts`, canonical `analyzeCacheQuery`/`firmsCacheQuery`/`planetaryCacheQuery`/`cardCacheQuery`/`panCacheQuery`) & Vercel Node 24 handlers, `readUtf8BodyCapped` (`16,384` bytes), `/api/health`, `/api/planetary`, `/api/gee-tiles`, `/api/analyze`, `/api/firms`, `/api/insights`, `/api/og`, `/api/s`, `/api/e`, `/api/pan`, `/api/geo`, `/api/geo-frames`. |
| **database** | `database/migrations/`, `database/tests/` | Migrations `0001_init.sql`..`0036_novus_monitor.sql`; RLS enabled with zero direct client policies; `SECURITY DEFINER` RPCs (`create_share`, `get_share`, `pin_aoi` 200-row cap & score-derived `overall_level`, `list_aois`, `record_monitor_snapshot` 48-row/AOI cap, `list_monitor_snapshots`, `log_events`). |

## Critical Runtime Contracts

### Overlays over the globe: `<html data-overlay>`
A full-screen overlay covering the globe sets `document.documentElement.dataset.overlay` to `'lightbox'`, `'about'`, `'share'`, or `'timelapse'` while open and removes it as soon as its close animation starts. While set, the globe pauses/throttles rendering and `<Hud/>` applies `inert`.

### UI entrance -> globe frame: `watched:ui-entrance` (`frontend/src/lib/uiEvents.ts`)
Dispatched from `ResultsView` layout effect on arrival (`holdMotion(900)`) so phones split UI paint and WebGL composer draws into separate tasks.

### Cached viewport (`frontend/src/ui/system/viewport.ts`)
Components read cached `useViewportHeight()`, `viewportHeight()`, `safeAreaTop()`, and `safeAreaSides()` rather than calling `window.innerHeight` during render, avoiding forced layout thrashing.

### Loading screen (`frontend/index.html`, `frontend/src/app/bootCurtain.ts`)
`frontend/index.html` paints `#boot-static` (`Novus.` wordmark on `#07080A` ink with a compositor-driven breathing signal dot) before JS executes; `exitBootCurtain()` glides it directly onto the HUD wordmark position once first light textures and active locale copy are ready.

### Edge Caching & Payload Guards (`backend/worker/`, `backend/api/`)
- **Canonical Cache Keys**: `analyzeCacheQuery` normalizes and rounds strictly `lat`, `lon`, and `radius_km` (`[5, 100]`) — stripping arbitrary `place`, `geo`, optical, and tracking query params (`handleAnalyze` canonicalizes `placeLabel` from rounded coordinates and gates deterministic `countGeoWatchers` on `stac.stacVerified`) — while `firmsCacheQuery` normalizes `lat`, `lon`, `radius_km`, and `days` (`[1, 7]`) so arbitrary query noise cannot amplify cache misses or poison cached responses.
- **Streamed Byte Limits**: `readUtf8BodyCapped` enforces `MAX_BODY_BYTES = 16_384` via both `Content-Length` pre-check and `request.body.getReader()` streaming before `JSON.parse` on `/api/insights` and `/api/e`.
- **Server-Side Evidence Recompute**: `/api/insights` validates untrusted reports with `validateMonitoringReport`, re-derives `observability`, strips client `evidenceBundle`, recomputes `[E1..E7]` on the server, verifies LLM outputs via `verifyCitations`, and caches verified Gemini briefs for `300 s` in Cloudflare Edge Cache.

### Static SEO Generation (`frontend/src/seo/`, `scripts/build-seo.ts`, `shared/seo/`)
`npm run build` ends with `tsx scripts/build-seo.ts`, emitting ~2,100 static `/place/<slug>.html` pages, `/place.html`, `sitemap.xml`, and `robots.txt` into `frontend/dist/`. `backend/worker/router.ts` serves stripped script-free reader copies (`shared/seo/readerPage.ts`) to search engines and marks non-`PRODUCTION_HOSTS` preview origins `noindex`.
