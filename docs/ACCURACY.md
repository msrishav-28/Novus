# Scientific Accuracy, Labels & Methodology

![Sentinel-2 & Landsat](https://img.shields.io/badge/Optical-Sentinel--2_%2F_Landsat_8--9-2563EB?style=flat-square)
![Sentinel-1 SAR](https://img.shields.io/badge/Radar-Sentinel--1_RTC_20m-6366F1?style=flat-square)
![Open-Meteo & GloFAS](https://img.shields.io/badge/Hydrology-Copernicus_GloFAS-0EA5E9?style=flat-square)
![NOAA VIIRS](https://img.shields.io/badge/Active_Fire-VIIRS_NOAA--20_%26_21-EF4444?style=flat-square)

Exact rules behind every orbital visibility verdict, multi-hazard score, observability gate, citation check, and physical limit in **Novus**. See [docs/USER_GUIDE.md](./USER_GUIDE.md) for a plain-language tour.

## Orbital Verdict & Imagery Classification

```mermaid
flowchart TD
  Pass["Satellite Capture or Scan Discovered"] --> HasArchive{"Public Archive Match (Sentinel, Landsat, VIIRS, GOES, Himawari, Meteosat)?"}
  HasArchive -->|Yes| Imaged["Imaged — Real Image Verified"]
  HasArchive -->|No| IsFixed{"Fixed Swath Optical or Polar Weather?"}
  IsFixed -->|Yes, Daylight Over Land| Likely["Likely Watched — Swath Covered AOI"]
  IsFixed -->|No| IsSteerable{"Commercial Taskable or Radar (Unmatched)?"}
  IsSteerable -->|Yes| Could["Could Have Pointed Here"]
  IsSteerable -->|No| Overhead["Passed Overhead — Crewed or Over Ocean"]
```

| Label | Meaning & Rule |
| :--- | :--- |
| ◆ **Imaged (Watched)** | A verified public scene matches the window (Sentinel-2, Landsat 8/9, Sentinel-1 SAR, daily weather mosaic, or live geostationary scan). |
| ◇ **Likely Watched** | A fixed nadir-pointing camera's swath covered the AOI in daylight, though no scene is indexed in the public archive yet. |
| □ **Could Have Pointed Here** | A taskable commercial optical sensor (daylight) or unmatched radar satellite passed within off-nadir range; operators do not disclose private tasking. |
| ✛ **Passed Overhead** | Station crewed orbits (ISS, Tiangong) or unscheduled passes overhead. |

## Optical Cloud Gate, Trust Tier & SAR Priority

Novus never fabricates optical surface assessments when imagery is clouded or missing:

- **`no-optical` / `sar-only` (`opticalAbstained = true`)**: Whenever `opticalScenes === 0`, `assessObservability` returns `sar-only` (if `radarScenes > 0`) or `no-optical` (if `radarScenes === 0`)—it never reports `'clear'` without optical frames.
- **`cloud-blind` / `sar-fallback` (`opticalAbstained = true`)**: Triggered when `opticalScenes > 0`, `clearOpticalScenes === 0`, and mean optical cloud cover exceeds **40%**. When **Sentinel-1 RTC (`20 m`)** C-band SAR passes are present, Novus prioritizes SAR radar backscatter (`sar-fallback`).
- **`partial-cloud` & `clear`**: Returned only when clear optical scenes exist (mean cloud `> 30%` gives `partial-cloud`, `<= 30%` gives `clear`).
- **`trustTier` & `dataQuality`**: Reports carry `trustTier` (`'High' | 'Moderate' | 'Limited'`) and `dataQuality` (`'complete' | 'partial' | 'imagery-only' | 'unavailable'`). When atmospheric weather telemetry is absent or incomplete (`missingWeatherFields`), affected hazards keep `confidence = 0` rather than reporting false certainty.
- **Server-Side STAC Verification (`/api/analyze`)**: Edge `/api/analyze` queries **AWS Element 84 Earth Search STAC** (`POST /v1/search`, `4 s` timeout, trailing 7 days, `±0.15°` bbox split across `±180°` antimeridian via shared `splitAntimeridianBboxes`, scene-ID deduplication, `sentinel-2-l2a` & `sentinel-1-grd`, `limit: 24`) instead of accepting client-supplied counts, sets `freshness.stacVerified` explicitly (`false` if any split fails), and computes deterministic horizon-visible geostationary count (`countGeoWatchers` across GOES-19, GOES-18, Himawari-9, Meteosat-12, Meteosat-9) only when `stacVerified` is true.

## Multi-Hazard Scoring (`shared/monitoring/`)

Every hazard score (`0–100`, `LOW` `<25`, `MODERATE` `25–49`, `HIGH` `50–74`, `EXTREME` `>=75`) is deterministic and computed strictly from live feeds with **no synthetic ML training placeholders**:

1. **Wildfire (`wildfire`)**:
   - Uses biome-normalized Canadian FWI-inspired threshold weighting (`boreal` `|lat| >= 52°`, `temperate` `>= 36°`, `subtropical-arid` `>= 18°`, `tropical` `< 18°`), `tempGate` (`2–12°C`), humidity deficit, `10 m` wind speed, 7-day dry spell + `0–7 cm` soil moisture deficit, and active thermal hotspot boosts from **NASA FIRMS VIIRS NOAA-20 & NOAA-21** (`MODIS Terra` and `VIIRS S-NPP` are excluded following 2026 retirements).
   - *Limitation*: *"FWI-inspired weather/fuel danger screen (not full CFFDRS); measures weather/fuel danger potential, not human ignition probability."*
2. **Flood (`flood`)**:
   - Combines trailing 30-day & 7-day **observed-only** precipitation sums (`forecast_days=0`, excluding tomorrow's forecast rain), `0–7 cm` volumetric soil moisture, current active precipitation rate, low-elevation boost (`< 60 m`), and **Open-Meteo Copernicus GloFAS river discharge** (`past_days=7&forecast_days=3`, 3-day peak `m3/s` and `dischargeAnomalyRatio` vs seasonal median) where gauged.
   - *Limitation*: *"Situational GloFAS/terrain screening; omits local levees & storm drains."*
3. **Heat Stress (`heatwave`)**:
   - Uses the **NOAA / NWS Rothfusz Heat Index** regression above `26.7°C` and `40% RH` combined with apparent/ambient temperature.
   - *Limitation*: *"Rothfusz apparent-heat screening; excludes indoor cooling & urban microclimates."*
4. **Runoff & Saturation (`landslide`)**:
   - Requires both a validated rainfall accumulation gate (`precip7dMm` with `>= 7` valid daily entries / `precip30dMm` with `>= 28` valid daily entries in the trailing 30-day slice) and a `0–7 cm` soil moisture trigger gate paired with terrain elevation relief so dry high-altitude peaks never score spurious alerts.
   - *Limitation*: *"Susceptibility screen from rainfall, soil & relief (~1 km, not NASA LHASA 2.0); excludes seismic triggers."*
5. **Storm & Pressure (`cyclone`)**:
   - Uses sea-level barometric pressure (`pressure_msl`, or standard-atmosphere hypsometric conversion of `surface_pressure` via `seaLevelPressureHpa()` for any known non-negative elevation up to `6,000 m`, returning `undefined` when both are absent so uncalibrated surface pressure is not misclassified as a cyclone) and `10 m` gale wind speeds (`> 28 km/h`), weighted by latitude (`|lat| <= 28°` tropical factor).
   - *Limitation*: *"Synoptic sea-level barometric & 10 m wind screen; excludes convective gusts."*

## Ecological Exposure (`IPCC Tier-1`)

AOI footprint scaling (`1–100 km` radius, area `pi * r^2`) applies published **IPCC Tier-1** mixed temperate/tropical biomass carbon density (`150 tC/ha`, `44/12` CO2 stoichiometry) scaled conservatively by computed hazard exposure (`0–18%` AOI footprint), crop dry-stress, and runoff pressure tiers.

- *Limitation*: *"Assumes uniform IPCC Tier-1 biomass density (150 tC/ha) across the AOI without site-specific field inventory or land-cover stratification."*

## Citation Verification (`[E1..E7]`)

Every insight brief returned by `/api/insights` is validated against a server-recomputed `[E1..E7]` evidence bundle (`verifyCitations` in [`shared/monitoring/evidence.ts`](../shared/monitoring/evidence.ts)):

1. Client-supplied `evidenceBundle` arrays are ignored; `/api/insights` validates the report via `validateMonitoringReport` (forcing canonical `HAZARD_LABELS[hazardId]`, `HAZARD_LIMITATIONS[hazardId]`, and IPCC `limitations`) and rebuilds `[E1..E7]` server-side (`[E1]` overall score/trust, `[E2]` weather/soil, `[E3]` Open-Meteo AQI, `[E4]` optical/SAR observability, `[E5]` NASA FIRMS NOAA-20/21 full `firmsCount`, `[E6]` IPCC Tier-1 exposure, `[E7]` Open-Meteo Copernicus GloFAS discharge).
2. Every cited `[Ex]` tag must exist in the bundle, and every numeric claim or ISO date inside a clause must reconcile against numeric tokens/timestamps inside that clause's cited `EvidenceItem`(s).
3. When `opticalAbstained === true`, un-negated clear/cloud-free optical surface claims are rejected automatically and fall back to deterministic prose.

## Physical & Archive Limits

- **Resolution Privacy**: Public imagery shown in Novus (`10 m` Sentinel-2, `15 m` pan-sharpened Landsat 8/9, `20 m` Sentinel-1 SAR) cannot resolve people or vehicles.
- **Sensor Latency**: Public STAC archives typically publish scenes hours to two days after acquisition.
- **Imagery Toning**: Sentinel-2 and Landsat frames receive consistent black/white-point stretching and mild sharpening; Landsat 8/9 detail mode fuses the real `15 m` B8 panchromatic band. Himawari and Meteosat-9 night infrared channels normalize cloud-top temperatures to grayscale.
