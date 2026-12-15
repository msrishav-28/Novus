# Novus User Guide

![Novus](https://img.shields.io/badge/Novus-Earth_Intelligence-FF6A1A?style=flat-square)
![Languages](https://img.shields.io/badge/Languages-20_Locales-ECE8E0?style=flat-square)
![Cost](https://img.shields.io/badge/Access-Free_%26_No_Sign--Up-10B981?style=flat-square)

**Novus** lets you inspect any location on Earth to see recent public satellite observations (optical, SAR radar, and geostationary weather scans), examine true imagery, and screen local multi-hazard conditions with citation-grounded telemetry.

## Quick Workflow

```mermaid
flowchart TD
  Start["Open Novus (Landing Globe)"] --> Input{"Choose Location"}
  Input -->|"Place Name"| Gazetteer["Offline Gazetteer or Geocoder Search"]
  Input -->|"Decimal / DMS / BBox / GeoJSON"| Coords["Direct AOI Coordinate & Geometry Parser"]
  Input -->|"Globe Click or Long-Press"| Pin["Drop Pin on 3D Globe"]
  Input -->|"Use My Location"| Geo["Browser Geolocation (Photon Reverse)"]
  Gazetteer --> Report["7-Day Imagery & Environmental Report"]
  Coords --> Report
  Pin --> Report
  Geo --> Report
  Report --> Explore["Explore Passes, Pushbroom Replay, Time-lapse & Multi-Hazard Panel"]
  Explore --> Actions["Verify [E1..E7] Citations, Export (.md), Pin Watchlist, or Share"]
```

## 1. Finding a Place (No Dragging Required)

You can target any location in four ways:

- **Search by Name**: Type any city, landmark, sea, or region into the search bar. Curated example chips (*Area 51*, *Central Park*, *Giza*, or *Surprise me*) launch an instant demonstration.
- **Type or Paste Coordinates, Bounding Boxes, or GeoJSON**: Enter decimal or DMS coordinates (`25.1124, 55.1390`), bounding boxes (`minLon, minLat, maxLon, maxLat`, with optional brackets or `bbox:` prefix), or pasted GeoJSON (`Point`, `MultiPoint`, `LineString`, `Polygon`, `MultiPolygon`, `GeometryCollection`, `Feature`, or `FeatureCollection`) directly into the search bar—no map dragging required.
- **Drop a Pin on the Globe**: Click (desktop) or press-and-hold (touch) anywhere on the 3D planet, or use the *Drop a pin* chip, then select the orange arrow to inspect that spot.
- **Use My Location**: Requests a one-time position from your browser and resolves the nearest town via Photon.

## 2. Reading Orbital Verdicts & Imagery

Every pass in the 7-day window is classified by archive and geometric certainty (see [docs/ACCURACY.md](./ACCURACY.md)):

| Mark | Verdict | Meaning |
| :--- | :--- | :--- |
| ◆ | **Watched (Imaged)** | A real public scene matches the pass (`10 m` Sentinel-2, `15 m` pan-sharpened Landsat 8/9, `20 m` Sentinel-1 SAR radar, daily VIIRS/MODIS mosaics, or geostationary scans). |
| ◇ | **Likely Watched** | A fixed nadir camera's swath crossed the area in daylight, with no public scene published yet. |
| □ | **Could Have Pointed Here** | A steerable commercial sensor or unmatched radar platform passed in view; operators do not disclose private tasking. |
| ✛ | **Passed Overhead** | Crewed stations (ISS, Tiangong) or unscheduled passes overhead. |

### Imagery Controls

- **Gallery & Lightbox**: Browse thumbnails, click any frame to open full resolution (`F`), zoom (`+` / `-` / `0`), and inspect the **North (`N`) arrow** and metric scale bar.
- **Pushbroom Replay**: Select a pass and press **Replay** (`Space`) to watch the swath sweep across the globe while the capture develops line-by-line in the along-track direction.
- **Time-lapse Export**: For places photographed by Sentinel-2, open the multi-year time-lapse row below the photos to scrub through historical clear scenes or export an MP4/WebM video.
- **Radar & Geostationary Weather**: When clouds obscure optical cameras, **Sentinel-1 SAR** radar scenes show surface roughness and water (`--ice` grayscale). Continuous geostationary imagers (GOES-18/19, Himawari-9, Meteosat-9/12) show the latest full-disc weather frame.

## 3. Environmental & Multi-Hazard Screening

Alongside imagery, the monitoring panel (`MonitoringPanel`) summarizes live physical conditions for your selected Area of Interest (**AOI radius**: `10 km`, `25 km`, or `50 km`):

- **Trust Strip & Observability Banner**: Displays `Trust` (`High`, `Moderate`, or `Limited`), `Feed` data quality (`complete`, `partial`, `imagery-only`, `unavailable`), latest UTC observation timestamp + relative age, and an honest observability badge (*Clear optical*, *Partial cloud*, *Cloud-blind · abstained* when mean cloud exceeds `40%` with zero clear frames, *Sentinel-1 SAR Priority* for `sar-fallback`/`sar-only`, or *No optical scenes · abstained*).
- **Five Deterministic Hazards (`0–100`)**: Wildfire danger, Flood susceptibility (combining observed rainfall, soil moisture, elevation, and **Copernicus GloFAS river discharge** `m3/s` & anomaly ratio where gauged), Heat Stress (**NOAA/NWS Rothfusz Heat Index**), Runoff & Saturation, and Storm & Pressure (`LOW`, `MODERATE`, `HIGH`, `EXTREME`), each paired with its primary driver, confidence, and explicit scientific limitation caveat.
- **Cards | Table Display Toggle**: Switch seamlessly between compact hazard/telemetry **Cards** and a full semantic **Table** (`Metric / Hazard`, `Score / Value`, `Level / Status`, `Driver / Source`, `Limitation / Scope`) with full screen-reader parity.
- **Interactive Evidence Inspector (`[E1]`..`[E7]`)**: Every factual claim in the environmental brief includes inline citation buttons (`[E1]` overall score, `[E2]` weather/soil, `[E3]` Open-Meteo AQI, `[E4]` optical/SAR coverage, `[E5]` NASA FIRMS VIIRS NOAA-20/21 hotspots, `[E6]` IPCC Tier-1 ecological exposure, `[E7]` Open-Meteo Copernicus GloFAS river discharge). Click any `[Ex]` chip to inspect the exact underlying metric, value, and observation timestamp.
- **Export Brief (`.md`)**: Downloads a structured Markdown situational brief (`novus-brief-<place>-<date>.md`) containing the executive summary, multi-hazard table, surface/hydrologic telemetry, and `[E1..E7]` evidence ledger.
- **Pinned Watchlist, Elevated Alerts & Snapshot History**: Select **Pin AOI** to save the location (`0.01°` rounded) and record a monitoring snapshot. Open **Watchlist** and switch between **All** and **Alerts** to isolate `HIGH` and `EXTREME` risk sites, or expand **History** to inspect recent score snapshots (up to `48` historical rows per AOI in Supabase, or local `novus.aois` storage when Supabase is off).
- **Planetary Stream & Globe Blips (`USGS` + `NASA EONET`)**: The `PLANETARY STREAM` section in results displays live global earthquakes, wildfires, volcanoes, storms, floods, and landslides (`NEARBY` within `500 km`, `GLOBAL`, or newly detected/escalating `NOTICES`), plus clearly marked `INDICATOR` climate markers. Select **Inspect** or click a blip on the globe to fly directly to that location.

## 4. Sharing & Languages

- **Share Sheet**: Export a `1200x630` PNG card in your browser, copy a short `/s/<id>` link (or self-describing fallback URL), or post a summary with coordinates automatically rounded to `0.01°` (~1 km) for privacy (see [docs/PRIVACY.md](./PRIVACY.md)).
- **20 Languages**: Switch languages anytime from the top-left HUD menu or `?hl=<locale>` query parameter (including right-to-left Arabic).

## 5. Keyboard Shortcuts (Desktop)

| Key | Action |
| :--- | :--- |
| `/` | Focus place search |
| `Up` / `Down` | Move through search suggestions |
| `Enter` | Select highlighted place |
| `Left` / `Right` | Step through passes or gallery photos |
| `Space` | Play or pause pass replay |
| `F` | Open photo lightbox |
| `+` / `-` / `0` | Zoom in, zoom out, reset zoom in lightbox |
| `?` | Open or close *How this works* |
| `Esc` | Close active overlay or return |
