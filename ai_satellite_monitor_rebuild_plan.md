# AI Satellite Monitor — Master Rebuild & Research Plan

> **Document Status:** Planning & Research Only (Read-Only Session)  
> **Reference Date:** December 7, 2026  
> **Prepared By:** Senior Product Studio (Strategy, Creative/UX, Design, Frontend, Backend/Geospatial, Security/QA)  
> **Important Access Notice:** **FACT** — This planning session had live web search access but **no local filesystem or repository access**. Per studio safety rules, every existing file, folder, frontend, backend service, and host-folder asset is classified as **UNKNOWN (Inaccessible — Unknown Risk, Not Safe)** until a read-only codebase inspection runs in the next session. No code was read, modified, or queued for deletion.

---

## 1. Plain-Language Summary

### What the Product Is
**AI Satellite Monitor** is an environmental command tool. An operator draws a boundary around any place on Earth—called an **Area of Interest (AOI)**, meaning the exact geographic zone being watched—and the platform pulls satellite imagery, weather, terrain, and fire or flood feeds for that zone. It estimates **wildfire, flood, and landslide risk**, measures potential impact on land and people, writes a plain-language AI briefing backed by hard numbers, and tracks live status across all watched zones in a mission-control dashboard.

### What Is Wrong Today
- **Facts (from client brief):** The current codebase has two separate user interfaces (frontends) that will both be thrown away. The new interface must sit inside a much larger host folder that serves a different business purpose, creating a high risk of accidentally breaking unrelated systems if boundaries are not proven first.
- **Unknowns (requiring Session 1 repo scan):** Because we could not inspect the repository in this session, we do not yet know whether the existing backend service, data connectors, authentication, or risk formulas are healthy, broken, legally licensed for commercial use, or quietly depending on retired satellites.
- **Urgent External Finding (December 2026):** **FACT** — NASA retired **MODIS Terra** fire data on December 1, 2026, and **VIIRS S-NPP** fire data on November 2, 2026. If the existing backend pulls from either sensor, live fire detection is already degraded or dead.

### What We Will Build
We will replace both discarded interfaces with **one fast, award-caliber, mobile-ready 3D globe and mission-control workspace** powered by scientifically defensible hazard models and strictly verified AI briefings:
1. **Trustworthy Data Backbone:** Free, open, globally reliable satellite and hazard feeds—Copernicus Sentinel-2 (optical), Sentinel-1 (cloud-piercing radar), NASA FIRMS VIIRS NOAA-20/21 (active fire), Copernicus GloFAS (river floods), NASA GPM IMERG (rainfall), Copernicus DEM (3D elevation), ESA WorldCover (land cover), and Open-Meteo (weather)—with every license and rate limit tracked.
2. **Defensible Risk Scoring with Visible Uncertainty:** Instead of opaque "black-box" red/green scores, the platform will implement accepted global scientific baselines—the **Canadian Fire Weather Index (FWI)** for wildfire, **GloFAS ensemble forecasts + terrain drainage (HAND)** for floods, and **NASA LHASA 2.0-style susceptibility + rainfall triggers** for landslides—always displaying confidence ranges, data age, and blind spots (such as clouds blocking optical satellites).
3. **Citation-Locked AI Briefings:** Every sentence in an AI summary must point to a verified number from the retrieved satellite or weather data. If data is missing or obscured by clouds, the AI must explicitly say "Insufficient data" rather than guess.
4. **Clean, Reversible Rewiring:** We will unhook the existing service behind a clean **Backend-for-Frontend (BFF)**—a thin security and translation layer that sits between the new UI and backend services—so the host folder remains untouched and every step can be undone in minutes.

---

## 2. Project Map

Because this session could not access the local repository, the map below separates **confirmed external realities** from **uninspected codebase parts**.

| Moving Part (Everyday Words) | Current Status | Health Assessment | Why It Matters |
| :--- | :--- | :--- | :--- |
| **Host Product Folder** (large folder serving another product) | **UNKNOWN — KEEP-PROTECTED** | **High Risk (Unverified)** | Touching or deleting a shared config, script, or build file could break an unrelated business product. Must be isolated first. |
| **Legacy Frontend A & Frontend B** (the two old screens) | **UNKNOWN (Marked for Discard)** | **Risky** | Client confirmed both will be discarded, but we must prove neither shares hidden build scripts, auth cookies, or assets with the host folder before removing them. |
| **Existing Backend / Middle Layer** (the engine fetching satellite data & computing risk) | **UNKNOWN** | **Unknown Risk** | Could be healthy and rewireable, or could rely on broken APIs (e.g., retired MODIS Terra / VIIRS S-NPP), uncalibrated risk math, or exposed API keys. |
| **Database, Cache & Background Jobs** (where AOIs, alerts, and saved analyses live) | **UNKNOWN** | **Unknown Risk** | Schema, tenancy (keeping customers' data separated), backup/rollback procedures, and geospatial indexing are unverified. |
| **Authentication & Secrets** (how operators log in and how API keys are stored) | **UNKNOWN** | **Fail-Closed Risk** | Must be audited before wiring any public or operator UI; no assumptions made. |
| **CI/CD, Deployment & Environments** (how code goes live) | **UNKNOWN** | **Unknown Risk** | Needed to ensure the new frontend deploys cleanly without disrupting the host folder's deployment pipeline. |
| **External Data Sources & Standards** (Copernicus, NASA, NOAA, WCAG 2.2, OAuth 2.1) | **VERIFIED (Dec 7, 2026)** | **Healthy & Mapped** | Fully researched from primary sources in Section 4; ready to guide the audit and rebuild. |

### Mandatory Read-Only Repo Survey Checklist (Run First in Session 1)
Before any code is written or deleted, the next session (with filesystem access) must execute a strictly **read-only** survey covering:
1. Top-level directory tree, `package.json` / `pyproject.toml` / lockfiles, and workspace configs (monorepo boundaries).
2. All entrypoints: web apps, APIs, background workers, cron jobs, CLIs, and infrastructure-as-code (`Dockerfile`, Terraform, GitHub Actions, etc.).
3. Documentation: `README`, `AGENTS.md`, `CLAUDE.md`, runbooks, OpenAPI/Swagger specs.
4. Environment templates (`.env.example` — **never read or print real secret values**).
5. Database schemas, migrations, auth/tenancy logic, shared libraries, and duplicate copies of code ("twins").
6. Existing tests, dead routes, and cross-references into the host folder.

---

## 3. Triage Table

> **Rule Applied:** Every inaccessible area is marked **UNKNOWN** (never safe) or **KEEP-PROTECTED** (for host-folder assets). Zero items are marked `DELETE` because repo-wide proof of zero references has not yet been run.

| Area / Component | Classification | Evidence & Current Proof | Next Verification Action |
| :--- | :--- | :--- | :--- |
| **Host Folder (non-AI Satellite Monitor code, configs, build roots)** | **KEEP-PROTECTED** | Client brief states host folder is large and serves a different purpose; treat as protected unless proven otherwise. | Map ownership of every top-level folder and root config in Session 1. |
| **Old Frontend #1** | **UNKNOWN** *(Candidate: DELETE after proof)* | Client brief confirms discard; **UNVERIFIED** file paths and zero-reference proof. | Locate path, verify zero imports/references from host folder or backend, then add to Deletion Manifest. |
| **Old Frontend #2** | **UNKNOWN** *(Candidate: DELETE after proof)* | Client brief confirms discard; **UNVERIFIED** file paths and zero-reference proof. | Locate path, verify zero imports/references from host folder or backend, then add to Deletion Manifest. |
| **Backend API & Service Layer** | **UNKNOWN** *(Candidate: REWIRE or REBUILD)* | Inaccessible in this session. | Inspect OpenAPI/routes, auth, error handling, and performance; compare against Section 5 & Section 8. |
| **Geospatial Data Connectors** | **UNKNOWN** *(Candidate: REWIRE or REBUILD)* | Inaccessible in this session; high probability of stale satellite feeds (Terra/S-NPP retired Nov–Dec 2026). | Inspect all external URLs, keys, licenses, and rate-limit handling against Section 5. |
| **Wildfire / Flood / Landslide Risk Engine** | **UNKNOWN** *(Candidate: REBUILD)* | Inaccessible in this session. | Audit formulas against scientific standards in Section 4.2 (FWI, GloFAS+HAND, LHASA 2.0). |
| **AI Summary Pipeline** | **UNKNOWN** *(Candidate: REBUILD)* | Inaccessible in this session. | Audit prompts, grounding, citations, abstention logic, and evals against Section 4.3. |
| **Database, Migrations & Jobs/Queues** | **UNKNOWN** *(Candidate: KEEP or REWIRE)* | Inaccessible in this session. | Inspect PostGIS/spatial schema, backup/restore path, and tenant isolation. |
| **Auth, Secrets & Tenancy** | **UNKNOWN** *(Fail-Closed Audit Required)* | Inaccessible in this session. | Inspect OAuth/OIDC/session flow, RBAC, and secret management against Section 4.8. |
| **Shared Libraries & Duplicate "Twins"** | **UNKNOWN** | Inaccessible in this session. | Run repo-wide import/reference graph to separate host-shared code from monitor-only bloat. |
| **CI/CD & Infrastructure Configs** | **UNKNOWN** *(Candidate: REWIRE)* | Inaccessible in this session. | Verify separate deploy boundary so new frontend cannot trigger host-folder regressions. |
| **New AI Satellite Monitor Frontend** | **REBUILD** | Client brief: drop new frontend into host folder; wire cleanly to backend. | Build in an isolated subfolder with strict Change Request approval (Section 8). |

---

## 4. Research Findings

All findings below were verified via live web searches on **December 7, 2026**, prioritizing primary agency documentation, peer-reviewed papers, W3C/IETF/OWASP standards, and official release notes.

### 4.1 Data Sources
**Conclusions:**
- **Optical Satellite Imagery (Sentinel-2 + Landsat C2 L2):** **Copernicus Sentinel-2** (twin Sentinel-2B & 2C operational + Sentinel-2A extension) delivers 10m RGB/NIR and 20m SWIR across 13 bands with a **5-day nominal revisit** (faster with 2A extension), free and open for commercial reuse with mandatory attribution. **USGS Landsat Collection 2 Level-2** (30m optical + thermal, 40+ year archive) served as Cloud Optimized GeoTIFFs (COGs) via Element 84's free **Earth Search STAC API** on AWS Open Data is the ideal partner for thermal anomalies and long-term baselines. *Watchout:* Free Copernicus Data Space Ecosystem (CDSE) General User quotas cap Sentinel Hub APIs at 10,000 requests / 10,000 processing units per month and 12 TB/30-day rolling transfer (throttling to 1 MB/s above cap); commercial/high-scale workloads should read open COGs on AWS Earth Search / Planetary Computer or upgrade via CREODIAS.
- **All-Weather Flood & Terrain Radar (Sentinel-1 SAR):** Optical imagery fails under clouds and smoke—the exact conditions during floods and wildfires. **Sentinel-1 C-band SAR** sees through clouds day and night at ~10m resolution; since **Sentinel-1C entered operations in 2025**, global revisit is restored to **6 days**. Free under the Copernicus Legal Notice with attribution.
- **Active Fire Feeds (NASA FIRMS):** **CRITICAL 2026 FINDING** — NASA's FIRMS FAQ (updated Dec 4, 2026) confirms **MODIS Terra data ended December 1, 2026** and **VIIRS S-NPP data ended November 2, 2026**. The platform MUST target **VIIRS 375m on NOAA-20 and NOAA-21** (less than 3 hours global latency; less than 1–30 min in US/Canada), supplemented by **geostationary feeds (GOES-16/19, Meteosat SEVIRI, Himawari-9)** at ~20–30 min latency (2 km resolution) for rapid alerts. Free `MAP_KEY` allows **5,000 transactions per 10-minute window**.
- **Precipitation & Floods (NASA GPM IMERG + Copernicus GloFAS v5.0):** **GPM IMERG** provides 0.1° (~10 km) half-hourly global rainfall with **4-hour latency** (Early Run) and 14-hour gauge-calibrated Late Run. **Copernicus GloFAS** provides global river flood forecasts up to 15–30 days ahead at **0.05° (~5 km)** daily under **CC BY 4.0**; **GloFAS v5.0** reanalysis (OS LISFLOOD v5) launched July 16, 2026, with operational transition underway alongside v4.3 via the CEMS Early Warning Data Store (`cdsapi`).
- **Terrain, Land Cover, Soil & Weather:**
  - **Terrain:** **Copernicus DEM GLO-30** (30m global Digital Surface Model) hosted as free COGs on AWS Open Data & OpenTopography (mandatory DLR/Airbus/ESA attribution).
  - **Land Cover:** **ESA WorldCover** (10m, 11 classes, CC BY 4.0, COGs on AWS S3) for 2020–2021, or **Impact Observatory/Microsoft/Esri 10m Annual LULC** (9 classes, 2017–2024 on AWS Open Data) when multi-year change up to 2024 is required.
  - **Soil:** **ISRIC SoilGrids 2.0** (CC BY 4.0, 250m global) — *critical limit:* REST API fair-use is only **5 calls/minute** and ISRIC warns against local/farm-level accuracy; best accessed via pre-cached COG/VRT tiles for regional context only.
  - **Weather:** **Open-Meteo** aggregates 30+ national weather models (ECMWF, NOAA, DWD, etc., 1–11 km hourly). Free tier is strictly non-commercial (10,000 calls/day); **commercial deployment requires a paid plan** (Standard 1M calls/mo, Pro 5M calls/mo with historical/ensemble/climate APIs, 99.9% uptime SLA, CC BY 4.0 attribution).

**Primary Sources:**
- Copernicus Data Space Ecosystem — Quotas & Limitations (Updated Sep 3, 2024; verified via 2026 doc): https://documentation.dataspace.copernicus.eu/Quotas.html
- Copernicus Sentinel Data Legal Notice (EU Reg 1159/2013): https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice
- Copernicus Sentinel-2 Mission (SentiWiki & CDSE, Dec 2026): https://sentiwiki.copernicus.eu/web/s2-mission and https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/sentinel-2
- Copernicus Sentinel-1 Mission (CDSE & TechnicalGIS SAR Guide, Oct 15, 2026): https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/sentinel-1 and https://www.technicalgis.com/tutorials/sentinel-1-sar-flood-mapping/
- NASA FIRMS FAQ & Area API (Updated Dec 4, 2026): https://www.earthdata.nasa.gov/data/tools/firms/faq and https://firms.modaps.eosdis.nasa.gov/api/map_key/
- Copernicus GloFAS v5.0 Release & JRC Metadata (Jul 9–16, 2026): https://global-flood.emergency.copernicus.eu/news/252-the-new-copernicus-glofas-v50-hydrological-reanalysis-has-been-released and https://data.jrc.ec.europa.eu/dataset/83cd8a58-765a-4aa5-8e74-5dfc429c3706
- NASA GPM IMERG Documentation: https://gpm.nasa.gov/data/imerg and https://gpm.nasa.gov/node/3176
- USGS Landsat Collection 2 L2 on AWS / Element 84 Earth Search: https://dashboard.veda.grss-ieee.org/data-catalog/landsat-element84 and https://element84.com/earth-search/
- Copernicus DEM GLO-30 (CDSE & AWS Open Data): https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM and https://registry.opendata.aws/copernicus-dem/
- ESA WorldCover & Impact Observatory 10m LULC (AWS Open Data): https://registry.opendata.aws/esa-worldcover-vito/ and https://aws.amazon.com/marketplace/pp/prodview-vzwv5tv42fili
- ISRIC SoilGrids FAQ (Updated Feb 24, 2026): https://docs.isric.org/globaldata/soilgrids/SoilGrids_faqs_04.html
- Open-Meteo Pricing & Commercial License: https://open-meteo.com/en/pricing

---

### 4.2 Risk Methods (Wildfire, Flood, Landslide)
**Conclusions:**
- **Wildfire Risk:** The global standard is the **Canadian Forest Fire Weather Index (FWI)** system (used by Copernicus EFFIS/GWIS), combining noon temperature, relative humidity, wind speed, and 24-hour rainfall into fuel moisture codes and fire spread potential—paired with satellite **Normalized Burn Ratio (NBR)** / **NDVI** for fuel state and **VIIRS Fire Radiative Power (FRP)** for active detections.
  - *Known Limits & Uncertainty:* A 2024 peer-reviewed meta-analysis of 750 papers shows FWI danger thresholds vary drastically by biome (extreme danger starts around FWI 25 in cool/moist climates vs. FWI 50+ in hot/arid climates). Applying one static global threshold is scientifically indefensible; scores MUST be normalized to local climate percentiles or biome-calibrated classes, and must flag that FWI measures weather/fuel danger, *not* human ignition likelihood.
- **Flood Risk:** Accepted operational global screening combines **hydrological ensemble discharge forecasts (GloFAS)** with **Height Above Nearest Drainage (HAND)** terrain mapping and **Sentinel-1 SAR** observed inundation change detection (Otsu/3 dB backscatter drop).
  - *Known Limits & Uncertainty:* NOAA's HAND Factsheet (May 2025) and a 2026 peer-reviewed NWM-HAND evaluation highlight four major failure modes: (1) DEMs lack underwater channel depth (bathymetry), causing overestimation on small floods; (2) HAND poorly models urban drainage, levees, and artificial floodwalls; (3) catchment spillover is missed in flat terrain; and (4) SAR misses flooded forests/cities due to "double-bounce" radar reflections. Therefore, global flood output MUST be framed as **high-level situational guidance** (return-period exceedance probabilities, e.g., "65% ensemble chance of exceeding 5-year flood level"), never street-level exact depth guarantees.
- **Landslide Risk:** The global operational benchmark is **NASA LHASA 2.0** (Landslide Hazard Assessment for Situational Awareness), which combines static terrain susceptibility (slope from DEM, lithology/rock strength, distance to faults, forest loss/burn scars) with dynamic triggers (**GPM IMERG** current + antecedent rainfall, soil moisture, snowmelt) using a trained gradient-boosted model (XGBoost).
  - *Known Limits & Uncertainty:* LHASA 2.0 captures rainfall-triggered landslides at regional/situational resolution (~1 km), NOT earthquake-triggered landslides or hyper-local engineered slope failures. Outputs must be presented as **relative hazard probability classes (Moderate / High)** with explicit caveats on spatial resolution and non-rainfall triggers.
- **Verdict on Existing Methods:** **UNVERIFIED** (repo inaccessible). Any existing single-formula "0–100 score" lacking biome calibration, ensemble probability, or data-gap caveats will be flagged for **REBUILD** during Session 1.

**Primary Sources:**
- Global Use of the Canadian Fire Weather Index: A Review (Kudláčková et al., Jan 2024): https://www.researchgate.net/publication/377851841_Global_use_of_the_Canadian_Fire_Weather_Index_A_review
- NOAA National Water Center — HAND FIM Method Factsheet (May 2025): https://www.weather.gov/media/owp/operations/HAND_factsheet.pdf
- Integrated Evaluation of NWM-HAND Flood Mapping Methodology (Sep 2026): https://www.researchgate.net/publication/337017080_An_integrated_evaluation_of_the_National_Water_Model_NWM-Height_Above_Nearest_Drainage_HAND_flood_mapping_methodology
- NASA LHASA Version 2 — Data-Driven Landslide Nowcasting (Frontiers in Earth Science, May 2021): https://lhasa-servir.adpc.net/documents/Landslide%20Hazard%20Assessment%20for%20Situational%20Awareness%20(LHASA).pdf

---

### 4.3 AI Summaries & Grounding
**Conclusions:**
- **Hallucinations cannot be solved by prompts alone:** Research and production guides (2025–2026) and the **NIST Generative AI Risk Management Framework (NIST AI 600-1)** emphasize that lowering temperature or telling an AI "do not hallucinate" does not reliably stop fabricated facts ("confabulations").
- **Defense-in-Depth Architecture (Required for AI Satellite Monitor):**
  1. **Deterministic Fact Bundle First:** Never let the AI compute math or read raw rasters directly. Backend Python code computes all stats (burnt area km², max FWI, rainfall mm, cloud cover %, ensemble flood probability) into a strict, ID-tagged JSON evidence bundle.
  2. **Strict Citation Contract & Structured Schema:** Require the LLM to output structured JSON where every single claim object contains `claim_text`, `evidence_ids[]`, and `confidence`. Every claim must map to a real evidence ID from the bundle.
  3. **Explicit Abstention Path:** Make `"insufficient_data"` a valid schema output whenever cloud cover exceeds threshold (e.g., greater than 40% optical occlusion) or a feed is stale/offline.
  4. **Automated Post-Generation Verification:** Run a deterministic code check (confirming every cited number and ID actually exists in the evidence bundle, echoing the **CITECHECK** Oct 2026 retrieval-grounded verification paradigm) before displaying the briefing to an operator.
  5. **Continuous Quality Evaluation:** Maintain a golden test set of real AOI bundles—including intentionally incomplete/cloudy cases—and track **faithfulness rate** (supported claims / total claims) and **abstention accuracy** on every prompt or model update.

**Primary Sources:**
- NIST AI 600-1: Artificial Intelligence Risk Management Framework — Generative AI Profile (Jul 2024; overview updated Oct 19, 2026): https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf and https://docs.modulos.ai/frameworks/nist-ai-rmf/generative-ai-profile
- CITECHECK: Retrieval-Grounded Detection of LLM Citation Hallucinations (ACL GroundLM Workshop, Oct 29, 2026): https://aclanthology.org/2026.groundlm-1.58.pdf
- Production LLM Hallucination Controls & Structured Citation Contracts (Oct–Dec 2026): https://futureagi.com/blog/taming-hallucination-beast-strategies-reliable-llms/ and https://hellonaman.com/blog/reduce-llm-hallucinations

---

### 4.4 Globe and Map Rendering
**Conclusions:**
- **MapLibre GL JS v6 (`6.21.0`, BSD-3-Clause) + deck.gl v9.4 (`@deck.gl/maplibre`, MIT) + Terra Draw (`1.35`, MIT) is the strongest 2026 fit for AI Satellite Monitor.**
  - *Why:* MapLibre GL JS v6 ships **native 3D Globe projection**, 3D terrain draping, raster/COG tile support, PMTiles, and WebGL2 acceleration—without commercial vendor lock-in or per-load map fees (unlike Mapbox GL JS). Crucially, **deck.gl v9.4** (Sep 2026) ships official `@deck.gl/maplibre` interleaved rendering directly compatible with MapLibre v6 GlobeView for massive geospatial layers (tens of thousands of fire hotspots, wind/rain grids, GeoJSON polygons). **Terra Draw** provides mature, first-class polygon/rectangle/circle AOI drawing on MapLibre.
- **CesiumJS (`1.148.1`, Apache 2.0) Tradeoffs:** CesiumJS excels at aerospace-grade 3D Tiles, true 3D orbital trajectories, and 4D time-dynamic CAD/BIM twins. However, it carries a significantly heavier bundle/GPU footprint, causes higher thermal/battery drain and slow initial loads on low-end or mobile GPUs (confirmed in Cesium community reports, Mar 2026), relies on Cesium ion tokens for default global terrain/imagery, and its Terra Draw adapter (`@watergis/terra-draw-cesium-adapter`) is newly experimental (FOSS4G 2026).
- **Mobile & Low-End Device Strategy:** MapLibre v6 is WebGL2-only and dramatically lighter than CesiumJS on mobile GPUs. On low-end or reduced-motion devices, we can cap pixel ratio, switch terrain exaggeration off, simplify globe-to-flat-map transitions, and stream compact vector tiles (PMTiles) and WebP raster tiles from TiTiler.

**Primary Sources:**
- MapLibre GL JS Official Docs & v6 Release Notes (Apr–Nov 2026): https://maplibre.org/projects/gl-js/ , https://maplibre.org/news/2026-05-02-maplibre-newsletter-april-2026/ , and https://makewithmaplibre.com/sdks/maplibre-gl-js/
- deck.gl v9.4 Release Notes (`@deck.gl/maplibre`, Sep 5, 2026): https://deck.gl/docs/whats-new
- CesiumJS Official & Releases (v1.148.1, Dec 3, 2026) + Mobile GPU Thread (Mar 27, 2026): https://cesium.com/platform/cesiumjs/ , https://www.npmjs.com/package/cesium , and https://community.cesium.com/t/initial-loading-performance-issues-in-cesiumjs-under-low-network-conditions-city-scale-digital-twin/45667/4
- Terra Draw Plugin & FOSS4G 2026 Cesium Adapter Note: https://makewithmaplibre.com/plugins/terra-draw/ and https://workshops.terradraw.water-gis.com/workshops/foss4g2026/other-libraries/cesium/

---

### 4.5 Competitors and Category Leaders
**Conclusions:**

| Product / Leader | What They Do Well | Where They Fall Short | Our Opening |
| :--- | :--- | :--- | :--- |
| **OroraTech** (Wildfire thermal intelligence) | Owns thermal satellite fleet; 24/7 rapid wildfire detection across 407M+ hectares; enterprise reliability. | Single-peril focus (wildfire/thermal); high enterprise cost; closed ecosystem. | **Multi-hazard synthesis** (fire + flood + landslide) in one fast AOI loop using open science data. |
| **Jupiter Intelligence** (ClimateScore Global) | Peer-reviewed, bank-grade (MRM-approved) multi-peril transparency and financial ROI translation. | Built for long-term financial/portfolio stress testing (5-year horizons), not live operational incident monitoring. | **Real-time operational situational awareness** with Jupiter-grade transparency and clear audit trails. |
| **Planet Insights Platform** | Daily high-res commercial optical imagery and cloud-hosted analytics APIs. | Expensive commercial imagery subscriptions; still requires analyst workflow setup to turn pixels into briefings. | **Zero-friction draw-to-briefing workflow** that turns open multi-sensor data into cited decisions in under 30 seconds. |
| **Global Nature Watch** *(formerly Global Forest Watch)* | Radical transparency, weekly deforestation/fire alerts, simple country/AOI dashboards, offline mobile field app. | Focused on forests/supply chains (EUDR); not a live multi-hazard mission-control cockpit. | **Tactical multi-hazard mission control** with live alert triage and uncertainty gauges. |
| **NASA Worldview** | Free, 1,200+ daily satellite layers, near-real-time (3–3.5 hr) GIBS tiles, time animation. | Visual browse only—steep learning curve, no quantitative risk modeling, no AI briefings, no AOI alert workflows. | **Actionable intelligence over raw browsing**: hide GIS complexity until the operator asks for it. |
| **Climate TRACE** | Independent asset-level tracking (901M assets), crisp visual storytelling, clear methodology caveats. | Emissions/air-pollution focus; monthly cadence rather than rapid disaster response. | Borrow its **editorial clarity and honest methodology disclaimers** for real-time hazard monitoring. |

**Primary Sources:**
- OroraTech 2026 Thermal Intelligence & Google Cloud Case Study (Nov 2026): https://ororatech.com/resources/news-blog/don-t-call-us-a-unicorn-yet and https://cloud.google.com/customers/ororatech
- Jupiter Intelligence ClimateScore Global: https://www.jupiterintel.com/
- Planet Insights Platform EO4DRR (Oct 12, 2025): https://www.planet.com/pulse/how-can-countries-use-earth-observation-for-disaster-risk-reduction-eo4drr/
- Global Nature Watch / WRI Global Forest Watch: https://globalnaturewatch.org/ and https://www.wri.org/stories-changed-world/global-forest-watch
- NASA Worldview Capabilities & Limitations (Dec 4, 2026 & Nov 8, 2026): https://www.earthdata.nasa.gov/data/tools/worldview and https://casrai.org/guides/nasa-worldview
- Climate TRACE Platform & Data Guide (Nov 11, 2026): https://climatetrace.org/ and https://casrai.org/guides/climate-trace

---

### 4.6 Design References (Award-Circuit Craft)
**Conclusions:**
Reviewing 2025–2026 award-circuit standards across **Awwwards**, **The FWA**, **CSS Design Awards**, and **Webby Data Visualization** (including *WWF Blue Corridors* [2026 Webby Winner], *Climate TRACE Air Pollution* [2026 Webby Nominee], *Orbital Radar Worlds* [live 3D Earth/orbital telemetry, Dec 2026], *The Space that makes us Human* [FWA], and Awwwards 2025–2026 Interactive Globe & Developer Award benchmarks) reveals five concrete patterns that separate genuine award winners from generic "neon dark-mode AI dashboards":
1. **Instrument-Grade Restraint Over Visual Noise:** Top science/space interfaces treat the 3D globe as the calm protagonist on a deep, matte obsidian-slate canvas—never cluttering it with glowing purple gradients, floating glass bubbles, or competing neon widgets.
2. **Editorial + Telemetry Typography Pairing:** Winners pair a sharp neo-grotesque or editorial sans-serif for briefings and headings with **tabular monospace numerals** (`font-variant-numeric: tabular-nums`) for coordinates, timestamps, and risk indices so numbers never jitter when scrubbing time.
3. **Choreographed, Functional Motion:** Motion explains spatial state—smooth camera flights to drawn AOIs, React 19.3 `<ViewTransition>` panel morphs, and timeline scrubbers with deterministic easing—never gratuitous particle explosions or scroll-jacking that fights operator speed.
4. **Data Storytelling Inside Operations:** Like *Climate TRACE* and *WWF Blue Corridors*, dense datasets become legible through progressive disclosure: a single clear headline signal first, interactive inline proof second, raw sensor breakdown on demand.
5. **Balanced Scoring Wins:** Award juries penalize stunning WebGL canvases that fail mobile touch ergonomics, load slowly, or hide core navigation. Performance and WCAG AA accessibility are now baseline craft requirements.

**Primary Sources:**
- 2026 Webby Awards — Best Data Visualization Winners (WWF Blue Corridors, Climate TRACE Air Pollution): https://winners.webbyawards.com/winners/websites-and-mobile-sites/features-design/best-data-visualization
- Orbital Radar Worlds — Live 3D Interactive Globes (Updated Dec 7, 2026): https://orbitalradar.com/worlds
- Awwwards Interactive Globe & 2026 Sites of the Day Benchmarks: https://www.awwwards.com/inspiration/interactive-globe-1367-studio and https://www.awwwards.com/websites/sites_of_the_day/
- The FWA — Space Interactive Case Studies: https://thefwa.com/cases/the-space-that-makes-us-human
- 2026 Award Judging Criteria & Craft Analysis (Awwwards / CSSDA / FWA): https://bmgmediaco.com/trophy-hunters-the-best-award-winning-website-design-services/ and https://www.cssawards.org/

---

### 4.7 Stack and Versions (Verified December 7, 2026)
**Conclusions:**
Full details sit in Section 13 (Technical Appendix). Summary of recommended stable stack:
- **Frontend:** **React `19.3.0`** (MIT, Sep 2026 — includes stable `<ViewTransition>`), **TypeScript `7.0.2`** (Apache-2.0, native Go compiler), **Vite `8.x`** (`8.3.1` observed Nov 2026; MIT), **Tailwind CSS `4.3.5`** (`@tailwindcss/vite`, MIT, Nov 2026).
- **Why Vite + React SPA over Next.js for this tool:** Next.js (`16.5.0`, Dec 2, 2026) has a scheduled security patch on Dec 15, 2026 and adds a Node.js server runtime that increases deployment coupling inside the host folder. A static Vite + React bundle served cleanly behind our FastAPI BFF gives faster WebGL interactivity, zero SSR hydration overhead on the 3D globe, and a much smaller security surface.
- **Mapping & Visualization:** **MapLibre GL JS `6.21.0`** (BSD-3-Clause), **deck.gl `9.4`** (MIT, Sep 2026), **Terra Draw `1.35`** (MIT).
- **Backend & Geospatial Engine:** **FastAPI `0.165.2`** (MIT, Dec 5, 2026; requires Python 3.11–3.15; includes native OpenTelemetry and built-in body/form size limits), **TiTiler `0.25.0`** (MIT, Jun 2026 — dynamic COG/STAC tile server on FastAPI), **PostgreSQL 19 (or 17/18 LTS) + PostGIS `3.7.0`** (Oct 30, 2026; PostgreSQL License / GPL-2.0).

**Primary Sources:**
- React 19.3 Release (Sep 9, 2026): https://react.dev/blog/2026/09/09/react-19-3
- TypeScript 7.0.2 & 7.1 RC (Jul–Dec 2026): https://www.npmjs.com/package/typescript and https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-rc/
- Tailwind CSS v4.3.5 & Vite Docs (Nov 2026): https://www.npmjs.com/package/@tailwindcss/vite and https://vite.dev/guide/
- FastAPI 0.165.2 (Dec 5, 2026): https://pypi.org/project/fastapi/ and https://www.skakarh.com/blog/fastapi-release-notes
- TiTiler 0.25.0 (Jun 6, 2026): https://pypi.org/project/titiler/
- PostGIS 3.7.0 (Oct 30, 2026): https://postgis.net/2026/10/PostGIS-3.7.0/
- Next.js Dec 2026 Security Advisory Notice (Dec 1, 2026): https://nextjs.org/blog/upcoming-nextjs-security-release-december-2026

---

### 4.8 Security and Compliance
**Conclusions:**
- **Authentication (OAuth 2.1 + BFF Pattern):** Per **IETF OAuth 2.1 (`draft-ietf-oauth-v2-1-17`, Oct 31, 2026)** and **RFC 10017 (OAuth 2.0 for Browser-Based Applications, Aug 2026)**, never store long-lived OAuth tokens in browser `localStorage`. Use **Authorization Code Flow with PKCE (S256)** via a **Backend-for-Frontend (BFF)** that issues `HttpOnly`, `Secure`, `SameSite=Lax` session cookies, with refresh-token rotation and strict exact redirect-URI matching.
- **Authorization & API Hardening (OWASP API Security Top 10:2023):**
  - **API1 (BOLA — Broken Object Level Authorization):** Every AOI, saved assessment, and alert endpoint must check server-side that the authenticated user's organization/workspace owns that AOI ID.
  - **API4 (Unrestricted Resource Consumption):** Strictly cap AOI polygon area (e.g., max 50,000 km² per interactive query), vertex count, and per-user rate limits so one giant drawn polygon cannot bankrupt cloud processing or trigger Copernicus/FIRMS bans.
  - **API7 (SSRF — Server-Side Request Forgery):** When TiTiler or backend workers fetch STAC/COG URLs, enforce a strict **outbound domain allow-list** (AWS Open Data S3, CDSE, NASA FIRMS, Open-Meteo only) so attackers cannot trick the server into reading internal cloud metadata.
- **Location Data & Privacy (GDPR / EDPB):** Environmental AOIs over forests or rivers are generally non-personal data; however, **precision AOIs drawn around private residences, small farms, or operator GPS positions** can become personal data under GDPR (Art. 4 & EDPB Geolocation Guidelines). We must: (1) never auto-collect the operator's browser GPS without explicit opt-in, (2) encrypt tenant AOIs at rest and treat them as confidential business/location assets (an AOI reveals what infrastructure or land an organization is inspecting), and (3) provide clear data retention and deletion controls.

**Primary Sources:**
- IETF OAuth 2.1 Draft-17 (Oct 31, 2026) & RFC 10017 Browser-Based Apps Summary (Nov 5, 2026): https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/ and https://startwithidentity.com/standards/oauth-2-1/
- OWASP API Security Top 10 (2023): https://api-security.owasp.org/editions/2023/en/0x11-t10/
- EDPB Guidelines on Geolocation & Personal Data (GDPR): https://www.edpb.europa.eu/system/files_en?file=consultation/edpb_guidelines_202001_connectedvehicles.pdf

---

### 4.9 Accessibility (WCAG 2.2 AA for Globes & Dashboards)
**Conclusions:**
Under **W3C WCAG 2.2 AA** (W3C Recommendation, Dec 12, 2024), a visual-only 3D globe fails compliance automatically. To make AI Satellite Monitor genuinely usable via keyboard, touch, and screen readers:
1. **SC 2.5.7 Dragging Movements (AA):** Panning the globe and dragging polygon vertices MUST have single-click/keyboard alternatives: directional pan/zoom buttons, a search-by-place/coordinate box, and a "Create AOI by coordinates / GeoJSON / bounding box / point + radius" modal.
2. **SC 2.5.8 Target Size Minimum (AA):** Every map control, layer toggle, timeline scrubber handle, and AOI chip must be at least **24 × 24 CSS pixels** (we will target **44 × 44 px** on touchscreens).
3. **SC 2.4.11 Focus Not Obscured (AA):** Floating mission-control sidebars and bottom timeline bars must never cover the currently focused keyboard element.
4. **SC 1.4.11 Non-Text Contrast & Color Independence:** Hazard overlays and status badges must never rely on red/amber/green color alone—pair color with distinct patterns/icons, high-contrast labels (at least 3:1 UI contrast, 4.5:1 text contrast), and a **colorblind-safe Okabe-Ito / Viridis-derived hazard palette**.
5. **Dual-Representation Architecture ("Task First, Canvas as One View"):** Per 2026 WCAG 2.2 accessible map guidance, every AOI, active fire cluster, and hazard alert shares **one stable record ID** mirrored in a structured HTML table/list alongside the globe. A screen-reader user can create an AOI, read hazard scores, inspect cited AI summaries, and acknowledge alerts completely without touching WebGL—while `aria-live="polite"` announces completed assessments (never noisy tile loads).

**Primary Sources:**
- W3C WCAG 2.2 Official Recommendation (Dec 12, 2024): https://www.w3.org/TR/WCAG22/
- W3C WAI — What's New in WCAG 2.2 (2.5.7, 2.5.8, 2.4.11): https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- Accessible Interactive Maps: WCAG 2.2 Architecture Guide (Oct 7, 2026): https://kaleidr.com/blog/accessible-interactive-maps-wcag-ai

---

## 5. Backend and Data Audit

### Audit Verdict by Layer
Because the repository was inaccessible in this session, **existing code verdicts are UNVERIFIED** and paired with the exact pass/fail criteria Session 1 will enforce.

| Backend / Data Layer | Existing Status | Session 1 Pass/Fail Audit Criteria | Recommended Fix |
| :--- | :--- | :--- | :--- |
| **Satellite Imagery Fetcher** | **UNVERIFIED** | Must use COG/STAC streaming (no downloading full 800 MB `.SAFE` zips per request) and carry attribution notices. | Route Sentinel-2 & Landsat via **Element 84 Earth Search STAC** + **TiTiler** dynamic tiles; add **Sentinel-1 SAR** for cloudy flood events. |
| **Active Fire Connector** | **UNVERIFIED (High Failure Risk)** | **FAIL** if querying MODIS Terra (ended Dec 1, 2026) or VIIRS S-NPP (ended Nov 2, 2026). | Migrate exclusively to **NASA FIRMS VIIRS NOAA-20 & NOAA-21 (375m)** + regional geostationary feeds; cache responses by 10-min bucket to stay well under 5,000 tx/10 min. |
| **Flood & Rainfall Engine** | **UNVERIFIED** | **FAIL** if using raw rain thresholds alone without drainage terrain or river discharge ensembles. | Combine **GPM IMERG Early/Late** (rainfall), **Copernicus GloFAS v5.0/v4.3** (river forecast ensembles), **HAND** terrain screening, and **Sentinel-1 SAR** observed water extent. |
| **Wildfire & Landslide Models** | **UNVERIFIED** | **FAIL** if using uncalibrated single global thresholds or hiding model limits. | Implement biome-normalized **Canadian FWI** + NBR/VIIRS for wildfire, and **LHASA 2.0-style** slope/fault/soil-moisture + antecedent rainfall model for landslides, outputting confidence intervals. |
| **AI Summary Service** | **UNVERIFIED** | **FAIL** if passing raw prompts without structured JSON evidence IDs, abstention rules, and post-check verification. | Rebuild around a deterministic **Evidence Bundle → Structured Cited JSON → Deterministic Verifier** pipeline. |
| **Caching, Jobs & API Guardrails** | **UNVERIFIED** | **FAIL** if synchronous requests block UI greater than 5 seconds or allow unbounded AOI sizes. | Move multi-sensor assessments to async background jobs with progress streaming (SSE), PostGIS caching, and strict AOI size/rate limits. |

### Data-Source Comparison Table (Recommended Target Stack)

| Need | Recommended Primary Source | Backup / Complement | Spatial / Temporal Res. | Latency | Coverage | Access Method | Rate Limits & Cost | License & Attribution | Stability (Dec 2026) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Optical Imagery & Burn/Veg Indices** | **Copernicus Sentinel-2 L2A** (via AWS Earth Search STAC COGs) | **USGS Landsat C2 L2** (30m + thermal, 40-yr archive) | 10m RGB/NIR, 20m SWIR / 5-day (faster w/ 2A ext.) | ~hours to 1 day (L2A ingest) | Global land (56°S–82.8°N) | STAC API + COG HTTP range requests via TiTiler | Free on AWS Open Data (CDSE free cap: 10k req/mo SH API, 12 TB/30d) | Free, open, commercial OK; mandatory *"Copernicus Sentinel data [Year]"* notice | **Very High** (EU flagship; S2B + S2C + S2A ext.) |
| **All-Weather Flood Mapping** | **Copernicus Sentinel-1 SAR (GRD/RTC)** | NASA Worldview / GIBS browse tiles | ~10m C-band radar / **6-day revisit** (S1C active) | Hours to ~1 day | Global | CDSE / Planetary Computer STAC COGs | Free within CDSE/cloud egress limits | Free, open, commercial OK; mandatory Copernicus attribution | **Very High** (S1C restored 6-day cadence in 2025) |
| **Active Fire Detections** | **NASA FIRMS VIIRS (NOAA-20 & NOAA-21)** | **Geostationary GOES-16/19, Meteosat, Himawari-9** (2 km) | 375m / 2× daily per satellite | Less than 3 hrs global (less than 30 min US/CA); Geo ~20–30 min | Global | REST API (`/api/area/csv`) with `MAP_KEY` | **5,000 transactions / 10-min**; Free | Free public NASA/LANCE data; attribution required | **High** *(Avoid retired Terra & S-NPP)* |
| **Near-Real-Time Rainfall** | **NASA GPM IMERG (Early & Late Runs)** | Open-Meteo precipitation models | 0.1° (~10 km) / 30-min | **4 hrs (Early)**, 14 hrs (Late) | Global (60°S–60°N+) | NASA PPS HTTPS / GeoTIFF / Earthdata | Free registration (PPS account) | Free NASA open data; attribution required | **High** (V07 operational) |
| **River Flood Forecasts** | **Copernicus GloFAS (v4.3 → v5.0)** | Local national gauges (Phase 2) | 0.05° (~5 km) / Daily (15–30 day horizon) | Daily operational run | Quasi-global | CEMS Early Warning Data Store (`cdsapi` / NetCDF) | Free non-discriminatory registration | **CC BY 4.0** (commercial OK with attribution) | **Very High** (v5.0 reanalysis Jul 2026; transitioning operational) |
| **3D Elevation & Slope** | **Copernicus DEM GLO-30** | OpenTopography / NASADEM | 30m global DSM / Static | Static archive (pre-cached) | Global land (~149M km²) | AWS S3 COGs (`--no-sign-request`) | Free, no account needed on AWS S3 | Free global license; mandatory DLR/Airbus/ESA notice | **High** (maintained through 2026; static baseline) |
| **Land Cover / Asset Context** | **ESA WorldCover (10m)** | **Impact Observatory / Esri 10m LULC (2017–2024)** | 10m / Annual (2020–21; IO up to 2024) | Static annual archive | Global | AWS S3 COGs + STAC | Free on AWS Open Data | **CC BY 4.0** (commercial OK with attribution) | **High** (note algorithm shift between 2020 & 2021) |
| **Soil Properties** | **ISRIC SoilGrids 2.0** *(regional pre-cached COGs only)* | ERA5-Land / SMAP soil moisture | 250m / Static soil properties | Static | Global (minor known missing tiles) | WebDAV / VRT / pre-cached tiles *(avoid live REST)* | Live REST limited to **5 calls/min**; Free | **CC BY 4.0** (citation required) | **Medium** (global model; do not use for hyper-local claims) |
| **Weather & Fire-Weather Inputs** | **Open-Meteo (Commercial Plan)** | NOAA GFS / ECMWF Open Data direct | 1–11 km / Hourly (14-day forecast + historical) | Hourly updates | Global | JSON REST API (`customer-api.open-meteo.com`) | Paid commercial plan (1M–5M calls/mo; 99.9% SLA); free tier non-commercial only | **CC BY 4.0** + Commercial API license on paid tier | **High** (backed by 30+ national met agencies) |

---

## 6. Product Definition (Reimagined From Zero)

### Target Users & Operators
1. **Duty Operations Analyst (Primary):** Monitors 5–50 critical AOIs (utility corridors, timber concessions, watersheds, logistics hubs, nature reserves). Needs to spot emerging hazards in under 60 seconds and decide whether to escalate.
2. **Incident / Risk Manager (Secondary):** Receives escalations, inspects the evidence behind a risk rating, reads the cited AI impact briefing, and exports a defensible brief to leadership or field teams.
3. **Workspace Admin (Tertiary):** Manages team access, AOI quotas, alert routing, and data source health.

### Top Jobs-to-Be-Done
- *"When I suspect a threat near one of our sites, help me draw or paste the boundary and get a trustworthy multi-hazard read in under 30 seconds."*
- *"When I come on shift, show me immediately which watched zones changed since yesterday—and which ones are blind due to clouds or sensor lag."*
- *"Before I wake up a field commander or send an executive brief, let me click any claim in the AI summary and see the exact satellite timestamp and metric that proves it."*

### What Is Missing Today & What to Cut
- **Add:** (1) **Data Freshness & Blindness Indicators** (explicitly showing cloud cover % and last satellite overpass time on every AOI), (2) **Inline Click-to-Verify Citations** in AI briefings that highlight the corresponding map layer or metric, (3) **Alert Triage Queue** separating *Active Detections* (confirmed fire/flood) from *Forecast Watch* (elevated weather risk), and (4) **Keyboard/Coordinate AOI Creation** for fast, precise, accessible input.
- **Cut (Scope Discipline):** Do NOT build a general-purpose desktop GIS editor, custom satellite tasking/purchasing marketplace, 3D drone-flight simulator, freeform ungrounded chatbot, or social/community feed. Every control must serve the core operational loop.

### Core Loop & Information Architecture
```text
[1. Draw / Select AOI] → [2. Retrieve Multi-Sensor Data] → [3. Assess Hazards (Fire/Flood/Landslide)]
         ↑                                                                    ↓
[7. Alert & Triage]   ←   [6. Monitor Mission Control]   ←   [5. Cited AI Briefing] ← [4. Impact Analysis]
```

**Top-Level Views (3 Clean Surfaces Only):**
1. **Mission Control (Default Home):** Full-bleed 3D Globe + left-hand collapsible **AOI Watchlist & Alert Triage Rail** + top **System Health & Freshness Strip** (showing live status of FIRMS, Sentinel, GloFAS, Weather).
2. **AOI Intelligence Workspace (Selected AOI):** Globe smoothly frames the selected AOI; right-hand structured **Briefing & Evidence Inspector** displays (a) Hazard Status Cards with confidence bands, (b) Click-to-Verify AI Executive Summary, (c) Impact Breakdown (land cover exposed, area affected, trend vs. 30-day baseline), and (d) Bottom **Time-Scrubber & Layer Switcher** (Optical, SAR Radar, Active Fires, Rainfall, Terrain).
3. **Alerts & Settings Drawer:** Threshold rules, alert acknowledgment log, workspace members, and mandatory data-source attribution ledger.

### How Trust and Uncertainty Are Shown (Non-Negotiable UX Contract)
Every hazard score and AI briefing carries a visible **Trust Strip**:
- **Confidence Badge:** `High` (clear sky, fresh overpass less than 6 hrs, multi-sensor agreement), `Moderate` (partial cloud or model-only forecast), or `Limited / Blind` (greater than 40% cloud cover or stale feed).
- **Plain-Language Caveat:** One-line scientific boundary right beside the number (e.g., *"Global terrain model — does not account for local levees or storm drains"*).
- **Evidence Footnotes (`[1]`, `[2]`):** Clicking any citation pill in the AI summary opens a compact popover showing the exact source (`VIIRS NOAA-21`), acquisition time (`2026-12-07 14:10 UTC`), spatial resolution (`375m`), and raw value (`4 hotspots, peak FRP 42.6 MW`).

### Scope Split: MVP vs. Later
| Capability | MVP (Slices 1–7) | Phase 2 (Later) |
| :--- | :--- | :--- |
| **AOI Management** | Draw polygon/box/circle on 3D globe, paste GeoJSON/coords, save up to 25 AOIs per workspace. | Bulk shapefile/KML import, asset-portfolio rollups (500+ AOIs), nested sub-regions. |
| **Data Retrieval** | Sentinel-2 optical, Sentinel-1 SAR water mask, FIRMS VIIRS NOAA-20/21, GPM IMERG rainfall, GloFAS river flood, DEM GLO-30, WorldCover, Open-Meteo weather. | Commercial high-res imagery connectors (Planet/Maxar), custom local stream gauges, IoT ground sensors. |
| **Risk & Impact** | Biome-calibrated FWI wildfire, GloFAS + HAND flood screening, LHASA-style landslide nowcast, land-cover area impact. | Financial damage/loss curves, population displacement modeling, 72-hour fire-spread simulation. |
| **AI Summaries** | Structured, citation-locked briefing with deterministic verification & abstention on missing data + PDF/Markdown export. | Automated daily shift-handover digests, multi-AOI comparative briefings, webhook/Slack/email alerts. |
| **Monitoring & Alerts** | Mission-control watchlist, scheduled refresh (every 3–6 hrs), in-app alert queue with acknowledge/resolve states. | SMS/PagerDuty escalation, custom webhook rules, offline field-verification mobile app. |

### Success Metrics (Client-Observable Outcomes)
- **Speed to Insight:** Time from finishing AOI draw to complete multi-hazard assessment + cited briefing **under 20 seconds** (p90; instant progressive feedback under 2 seconds).
- **Trust & Grounding:** **100%** of numeric claims in AI briefings verified against backend evidence IDs (zero unverified citations passing the gate); **less than 2%** human-audited faithfulness errors.
- **Usability & Accessibility:** First-time non-GIS operator draws an AOI, reads a briefing, and verifies one citation in **under 90 seconds**; **zero** critical WCAG 2.2 AA violations.
- **Performance:** Globe interactive at **60 fps** on desktop and **30+ fps** on mid-tier mobile; initial app load (LCP) **under 2.5 seconds**.

---

## 7. Design Direction (Award-Circuit Caliber)

> **Creative/UX Director Decision:** We are explicitly rejecting the generic "dark purple glowing AI dashboard" look. AI Satellite Monitor should feel like a **Swiss cartographic instrument built for an orbital operations desk**—calm, razor-sharp, authoritative, and unmistakable.

### Distinct Visual Signature: *"Orbital Instrument"*
- **Atmosphere & Whitespace:** Deep matte mineral-obsidian canvas (`#090C10`) with crisp 1px architectural hairlines (`#1F2933`) and disciplined breathing room around panels so the illuminated Earth globe is the single luminous hero. No decorative gradients, no fake sci-fi HUD rings, no blurred neon cards.
- **Light Mode / Field Mode:** Full high-contrast **Daylight Cartographic** theme (`#F6F7F4` warm paper-slate) for operators working outdoors or printing briefings—not an afterthought.
- **Color as Signal Only:** Neutral monochrome chrome (`obsidian`, `slate`, `chalk`) reserves color strictly for physical reality and hazard severity, using a colorblind-safe, high-contrast semantic ramp:
  - **Active Thermal / Extreme Wildfire:** Signal Vermilion (`#E6512B`) + flame/triangle icon
  - **Flood / Hydrological Alert:** Cobalt Cyan (`#1D9BF0`) + wave/diamond icon
  - **Landslide / Terrain Instability:** Ochre Amber (`#E09F1F`) + slope/hexagon icon
  - **Verified / Nominal:** Mineral Sage (`#2CA56D`) + check icon
  - **Data Blind / Cloud Occluded:** Hatched Slate (`#7A8899`) + cloud-slash icon *(never hidden or colored green)*

### Design Tokens (Starter System for Tailwind v4 `@theme`)
| Token Category | Token Name | Value (Dark Ops / Daylight) | Purpose |
| :--- | :--- | :--- | :--- |
| **Surface** | `--bg-canvas` | `#090C10` / `#F6F7F4` | Globe backdrop & primary shell |
| **Surface** | `--bg-panel` | `#10151C` / `#FFFFFF` | Inspector & Watchlist rails (matte, max 92% opacity over globe) |
| **Border** | `--border-hairline` | `#1F2933` / `#D8DFE6` | 1px instrument dividers |
| **Text** | `--text-primary` | `#F1F5F9` / `#0F172A` | Headlines & body (contrast greater than 12:1) |
| **Text** | `--text-muted` | `#94A3B8` / `#475569` | Metadata & timestamps (contrast greater than 5.5:1) |
| **Type** | `--font-display` | `Space Grotesk` or `Inter Display` (clean neo-grotesque) | Editorial AOI titles & briefing headlines |
| **Type** | `--font-sans` | `Inter` (variable) | High-legibility UI copy & summaries |
| **Type** | `--font-mono` | `JetBrains Mono` (`tabular-nums`) | Coordinates, UTC timestamps, FWI/mm/FRP telemetry |
| **Motion** | `--ease-orbital` | `cubic-bezier(0.22, 1, 0.36, 1)` | Decelerating camera & drawer motion (220–380ms) |
| **Radius** | `--radius-control` | `4px` / `6px` | Crisp instrument geometry (not bubbly consumer pills) |

### Motion Language (Purposeful, Never Gratuitous)
1. **Camera Choreography:** Selecting an AOI flies the MapLibre 3D globe smoothly (`ease-orbital`, 900ms max) and frames the polygon in the exact unobstructed viewport center between open panels.
2. **State Transitions:** React `19.3` `<ViewTransition>` smoothly morphs an AOI card from the Watchlist into the Inspector header so operators never lose spatial orientation.
3. **Citation Pulse:** Hovering or clicking citation `[2]` in an AI briefing subtly pulses the matching active-fire cluster or flood zone on the globe.
4. **Reduced Motion:** `prefers-reduced-motion: reduce` disables camera fly-throughs (instant snap) and replaces animations with 120ms opacity crossfades.

### Mobile as a First-Class Design Problem
- On screens under 768px, the 3D globe occupies the top 55% with a **draggable + button-controlled bottom sheet** (3 snap heights: *Peek*, *Briefing*, *Full Table*—accessible via single taps per WCAG 2.5.7).
- AOI creation on mobile uses a **center-crosshair "Drop Pin / Add Vertex" tap workflow** (far easier with thumbs than dragging tiny vertices) plus a 1-tap "Search Place or Paste Coordinates" drawer.
- Automatic GPU throttling: disables 3D terrain exaggeration and caps tile DPR at `1.5` on mobile devices to keep scrolling and panning smooth.

### Craft & Compliance Targets
- **Accessibility:** Strict **WCAG 2.2 AA** compliance (2.5.7 non-drag AOI creation & pan buttons, 2.5.8 ≥24×24px / 44×44px touch targets, 2.4.11 unobscured focus, full HTML table parity with the globe).
- **Performance Budget:** Initial JS bundle (excluding lazy-loaded globe engine) **under 150 KB gzipped**; First Contentful Paint under 1.2s; Largest Contentful Paint under 2.5s; 60 fps desktop / 30+ fps mobile globe interaction.
- **References Applied (Paraphrased Patterns, Not Copied):** *Orbital Radar Worlds* (calm live 3D telemetry framing), *Climate TRACE* (editorial clarity + transparent methodology notes), *WWF Blue Corridors* (story-led geospatial data hierarchy), and 2026 Awwwards/CSSDA craft benchmarks (instrument typography + mobile-equal UX).

---

## 8. Target Architecture & Rewiring Plan

### High-Level Target Architecture
```text
┌─────────────────────────────────────────────────────────────────────────┐
│ HOST PRODUCT FOLDER (PROTECTED — UNTOUCHED EXCEPT ISOLATED MOUNT POINT) │
│   └── /ai-satellite-monitor-web/  (New React 19.3 + Vite + MapLibre v6) │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ HTTPS (HttpOnly Cookie Session, JSON + SSE)
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ BFF / API GATEWAY (FastAPI 0.165.x — Auth, RBAC, Quotas, Rate Limits)   │
│   ├── Auth: OAuth 2.1 + PKCE (BFF sessions, no tokens in localStorage)  │
│   ├── AOI Guardrails: Area cap, polygon validation, tenant ownership    │
│   └── Unified v2 API Contract (OpenAPI 3.1)                             │
└──────────┬──────────────────────┬───────────────────────┬───────────────┘
           │                      │                       │
           ▼                      ▼                       ▼
┌─────────────────────┐ ┌─────────────────────┐ ┌─────────────────────────┐
│ Geospatial Tile     │ │ Async Assessment &  │ │ Cited AI Briefing       │
│ Service (TiTiler    │ │ Risk Workers        │ │ Service                 │
│ 0.25 + Allow-list)  │ │ (FWI, GloFAS+HAND,  │ │ (Evidence Bundle →      │
│ Streams COGs/STAC   │ │  LHASA, SAR Flood)  │ │  JSON Claims → Verifier)│
└──────────┬──────────┘ └──────────┬──────────┘ └─────────────────────────┘
           │                       │
           ▼                       ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ DATA & STORAGE LAYER (PostgreSQL + PostGIS 3.7 + Redis Cache/Queue)     │
│   • Tenant AOIs, Assessment Snapshots, Alert States, Audit Logs         │
│   • External Feeds: Earth Search STAC, FIRMS, GPM IMERG, GloFAS,        │
│     Copernicus DEM, WorldCover, Open-Meteo (Commercial API)             │
└─────────────────────────────────────────────────────────────────────────┘
```

### How the Old Service Is Unhooked and Rewired Safely
> **Backend & Ops Architect Decision:** We use the **Strangler-Fig Rewiring Pattern**—meaning we connect the new frontend to a clean versioned API layer (`/api/v2/...`) first, while keeping the old endpoints frozen until Session 1 proves what can be reused vs. rebuilt.

1. **Step 1 (Isolate Host Folder):** Place the new frontend in its own self-contained subfolder with its own `package.json`, build pipeline, and CSS scoping so zero styles or dependencies leak into the host folder.
2. **Step 2 (API Contract Bridge):** Stand up the FastAPI BFF exposing clean `/api/v2/` endpoints. Where existing backend functions pass the Session 1 audit (healthy DB tables, working auth, or valid connectors), the BFF adapts them internally. Where existing pieces fail audit (e.g., retired fire feeds, uncalibrated risk math, ungrounded AI prompts), the BFF routes to the rebuilt v2 module.
3. **Step 3 (Unhook Old Frontends):** Remove CORS origins, routing entries, and proxy rules pointing to Old Frontend #1 and #2 only after the new frontend passes all MVP acceptance checks in staging.
4. **Step 4 (Environments):** Maintain three isolated environments—**Local Dev** (mocked/cached satellite fixtures for fast work), **Staging** (live external APIs with low-quota test keys + click-through client review), and **Production** (commercial Open-Meteo key, CDN tile caching, OpenTelemetry monitoring, automated rollback).

---

### Mandatory Change Requests (Approval Required Before Execution)

#### CR-1: Host Folder Integration (Isolated Frontend Drop-In)
- **What:** Create one new self-contained subfolder inside the host product folder for the new AI Satellite Monitor frontend, and add a single clean route/mount configuration.
- **What You Will Notice:** The new AI Satellite Monitor interface loads at its designated URL while everything else in the host product looks and works identically.
- **Worst Case:** A misconfigured build tool or root config edit accidentally changes build behavior or CSS for the host product.
- **What Is Hard to Undo:** Nothing if strictly isolated; mixing dependencies into the host root `package.json` would be tedious to untangle (so we forbid it).
- **What Stays Untouched:** 100% of existing host-folder business logic, root dependencies, database tables, and assets.
- **How to Undo:** Delete the single new subfolder and revert the one-line route/mount commit (`git revert`).
- **Recommendation:** **Approve isolated subfolder mounting** (never merge dependencies into the host root).

#### CR-2: Authentication, Authorization & Secrets Hardening
- **What:** Wire OAuth 2.1 + PKCE via BFF `HttpOnly` session cookies, enforce server-side workspace ownership on every AOI/alert ID, and store all API keys (FIRMS, Open-Meteo, LLM, CDSE) exclusively in environment secret vaults.
- **What You Will Notice:** Operators sign in cleanly; sessions stay secure without manual key handling; unauthorized users cannot guess URLs to view another team's AOIs.
- **Worst Case:** Misconfigured redirect URI or cookie `SameSite` policy temporarily blocks login in staging.
- **What Is Hard to Undo:** Rotating leaked credentials if secrets were ever committed—so we fail closed and scan for secrets before any commit.
- **What Stays Untouched:** Existing host-folder identity provider accounts (we integrate rather than duplicate user directories where possible).
- **How to Undo:** Feature-flag toggle back to previous auth adapter in staging; revert middleware commit.
- **Recommendation:** **Approve fail-closed BFF OAuth 2.1 + RBAC.**

#### CR-3: Data Layer, Dependencies & Commercial Weather Subscription
- **What:** Pin verified 2026 dependencies (Section 13), provision PostgreSQL/PostGIS migrations for AOI snapshots & citation evidence bundles, and activate a commercial Open-Meteo API key for production weather/FWI inputs.
- **What You Will Notice:** Faster repeat AOI loads, full historical comparison, and legally compliant commercial weather data with 99.9% uptime.
- **Worst Case:** A bad database migration locks an existing table if shared with the host product.
- **What Is Hard to Undo:** Dropping or overwriting existing database columns—therefore we will **only run additive migrations** in a dedicated schema (`sat_monitor`) and take a pre-migration snapshot first.
- **What Stays Untouched:** All existing host-folder database schemas and tables.
- **How to Undo:** Drop the additive `sat_monitor` schema or restore from the automated pre-migration snapshot; cancel Open-Meteo Stripe subscription at period end.
- **Recommendation:** **Approve additive schema isolation + commercial Open-Meteo tier for production.**

---

## 9. Deletion Manifest (Pending Approval)

> **CRITICAL SAFETY HOLD:** Per your rules, **nothing is deleted until you explicitly approve it in plain language** (silence or "sure" is not approval), and **nothing may be listed as safe to delete without repo-wide proof of zero references**. Because this session had no filesystem access, **zero files are currently approved or verified for deletion**.

| Target Item | Current Status | Proof of Zero References | Why Safe / Risk | How to Undo | Client Approval |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Old Frontend #1** *(path TBD in Session 1)* | **BLOCKED — Pending Repo Scan** | **NONE YET** (Requires repo-wide search across host folder, CI, proxies, and backend CORS) | High risk of hidden shared assets or deploy scripts until proven zero-ref. | Restore deleted directory from archival git branch/tag (`archive/pre-rebuild-frontends`). | **NOT REQUESTED YET** |
| **Old Frontend #2** *(path TBD in Session 1)* | **BLOCKED — Pending Repo Scan** | **NONE YET** (Requires repo-wide search across host folder, CI, proxies, and backend CORS) | High risk of hidden shared assets or deploy scripts until proven zero-ref. | Restore deleted directory from archival git branch/tag (`archive/pre-rebuild-frontends`). | **NOT REQUESTED YET** |
| **Legacy Dead Code / Duplicate Twins** *(TBD in Session 1)* | **BLOCKED — Pending Repo Scan** | **NONE YET** | Must prove zero runtime, build, and cron references. | `git revert` from dedicated deletion-only PR. | **NOT REQUESTED YET** |

### Ordered, Reversible Deletion Protocol (To Execute Only After Slice 6 Staging Sign-Off)
1. Tag the repository (`archive/pre-cleanup-YYYYMMDD`) as a permanent instant-restore point.
2. Run automated repo-wide reference checks proving zero imports, route references, CI steps, or host-folder links to each deletion candidate.
3. Present a populated **Deletion Change Request** listing exact file paths, byte counts, and proof logs.
4. Wait for your explicit plain-language approval (e.g., *"Approved: delete Old Frontend #1 and #2"*).
5. Execute deletion in a single isolated commit with zero other code changes so `git revert` restores everything cleanly in seconds.

---

## 10. Roadmap (Thin, Complete Vertical Slices)

Each slice delivers working, end-to-end visible behavior you can click and verify yourself—no dead buttons, no mock placeholders left unwired.

| Slice | Deliverable (Plain Language) | Click-Verifiable Acceptance Checks | Primary Risks & Mitigations |
| :--- | :--- | :--- | :--- |
| **Slice 0: Read-Only Repo Audit & Rewiring Spec** | Inspect the real codebase, populate exact file paths in Sections 2, 3, 5, and 9, and finalize which backend pieces are kept vs. rebuilt. | You review the updated Project Map, Triage Table, and confirmed host-folder boundary before a single line of app code is changed. | **Risk:** Hidden coupling to host folder. **Mitigation:** Fail-closed classification; treat anything ambiguous as `KEEP-PROTECTED`. |
| **Slice 1: Isolated Shell, Auth & Live 3D Globe** | Drop the new isolated frontend into the host folder, connect BFF login, and render the MapLibre v6 3D globe in Dark Ops & Daylight modes on desktop and mobile. | 1. Log in securely.<br>2. Rotate/zoom 3D globe smoothly at 60 fps on desktop & 30+ fps on phone.<br>3. Pan/zoom using only keyboard & buttons (no dragging).<br>4. Confirm host product still works identically. | **Risk:** WebGL2 issues on older mobile devices or host CSS collision. **Mitigation:** Strict CSS isolation + graceful flat-map/low-DPR fallback. |
| **Slice 2: Draw & Save AOIs (Globe + Accessible Path)** | Operators draw polygons/boxes/circles on the globe (Terra Draw) OR create an AOI via place search / coordinates / GeoJSON, save to PostGIS, and reload cleanly. | 1. Draw an AOI on the globe and name it; refresh page and see it persisted.<br>2. Create a second AOI using only keyboard + coordinates.<br>3. Attempt to draw a giant continent-sized AOI and see a clear, friendly area-limit message. | **Risk:** Unbounded AOI sizes causing huge downstream API costs. **Mitigation:** Server-side PostGIS area & vertex validation enforced in BFF. |
| **Slice 3: Live Multi-Sensor Retrieval & Visual Layers** | Selecting an AOI retrieves real Sentinel-2 optical tiles, Sentinel-1 SAR radar, FIRMS VIIRS NOAA-20/21 active fires, GPM rainfall, DEM elevation, and Open-Meteo weather with a freshness/cloud strip. | 1. Click an AOI and see real satellite imagery & active fire dots load under 10s.<br>2. Toggle between Optical, SAR Radar, and Fire layers.<br>3. Inspect a cloudy AOI and see the "Cloud-Occluded" badge instead of misleading blank results. | **Risk:** Upstream API throttling (CDSE/FIRMS). **Mitigation:** TiTiler COG streaming from AWS Open Data + Redis response caching. |
| **Slice 4: Defensible Hazard Risk & Impact Engine** | Compute biome-calibrated wildfire FWI, GloFAS + HAND flood screening, LHASA-style landslide nowcast, and WorldCover land-cover impact with confidence bands and caveats. | 1. View all 3 hazard cards with numeric index, confidence badge, and plain-language limitation.<br>2. Click "Inspect Inputs" to see the exact underlying weather, terrain, and satellite timestamps.<br>3. Switch to HTML Table view and verify identical figures for screen readers. | **Risk:** Slow synchronous calculations. **Mitigation:** Async worker queue with live SSE progress updates. |
| **Slice 5: Citation-Locked AI Briefings & Export** | Generate plain-language impact briefings backed by the Evidence Bundle, checked by the deterministic citation verifier, with click-to-highlight map citations and Markdown/PDF export. | 1. Click "Generate Briefing" and read a clear executive summary.<br>2. Click citation `[1]` and watch the matching fire/flood data highlight with raw timestamp & source.<br>3. Test an incomplete/cloudy AOI and verify the AI explicitly states what it cannot confirm.<br>4. Export a clean briefing document. | **Risk:** LLM fabrication or latency spikes. **Mitigation:** Mandatory JSON citation schema + deterministic verifier gate + abstention fallback. |
| **Slice 6: Mission-Control Monitoring, Alerts & QA** | Scheduled background refreshes across all saved AOIs, live Alert Triage Queue (Active vs. Forecast), acknowledge/resolve workflow, full WCAG 2.2 AA & OWASP security sign-off. | 1. Open Mission Control and see all watched AOIs ranked by live alert urgency.<br>2. Acknowledge an alert and verify audit timestamp.<br>3. Pass automated & manual keyboard/screen-reader accessibility audit.<br>4. Pass staging load & rollback drill. | **Risk:** Alert fatigue from noisy forecasts. **Mitigation:** Separate *Confirmed Detections* from *Weather Watches* and support user-set thresholds. |
| **Slice 7: Cutover & Approved Cleanup** | Unhook old frontends from routing/CORS, promote new frontend to production, and—only after your explicit plain-language approval—execute the verified Deletion Manifest. | 1. Production traffic serves the new AI Satellite Monitor.<br>2. Old frontends are cleanly archived and removed only upon your signed approval.<br>3. Host product verified 100% unaffected. | **Risk:** Regressions during cutover. **Mitigation:** Instant one-commit rollback + archived git tag. |

---

## 11. Decisions You Must Make (Maximum 5)

Each decision offers **two concrete options** in plain language plus our studio recommendation.

### Decision 1: How Should We Give the Studio Access to Inspect the Existing Repository?
- **Option A:** Run the next session in an environment with direct read-only access to your codebase so we can verify every file, backend connector, and host-folder boundary automatically.
- **Option B:** Export and share the repository tree, backend code, and config manifests manually here so we can complete the read-only audit before writing any code.
- **Studio Recommendation:** **Option A** — Direct read-only access guarantees repo-wide proof of zero references before any deletion and eliminates the risk of missing a hidden host-folder dependency.

### Decision 2: Who Are the Launch Operators and How Will They Sign In?
- **Option A:** Reuse the host product's existing user accounts and login system (Single Sign-On) so operators have one identity across both tools.
- **Option B:** Run a standalone operator login system just for AI Satellite Monitor, fully separated from the host product's users.
- **Studio Recommendation:** **Option A** (if the host product already has modern OAuth/OIDC accounts) — It reduces password friction and speeds up launch; if the host folder's auth is incompatible or unrelated, fall back to **Option B** after Slice 0 inspection.

### Decision 3: Commercial Data Budget for MVP Weather & High-Scale Satellite Access
- **Option A:** Start production on a modest paid **Open-Meteo Commercial Plan** (for legally licensed global weather/FWI with 99.9% uptime) combined with **free open AWS/NASA/Copernicus datasets** for everything else.
- **Option B:** Use only free non-commercial tiers during private internal testing and postpone commercial licensing until public customer launch.
- **Studio Recommendation:** **Option A** if external clients or paid operators will use the MVP (free Open-Meteo explicitly excludes commercial use); **Option B** only if MVP is strictly an internal prototype.

### Decision 4: 3D Globe Engine Priority (Speed & Mobile Craft vs. Heavy Aerospace 3D Models)
- **Option A:** Build on **MapLibre GL JS v6 + deck.gl + Terra Draw** for a fast, crisp 3D globe with 3D terrain, superior mobile performance, and zero map-tile vendor lock-in.
- **Option B:** Build on **CesiumJS** for aerospace-grade 3D building meshes and orbital-track visualizations, accepting heavier GPU use and slower mobile load times.
- **Studio Recommendation:** **Option A** — For AOI drawing, wildfire/flood/landslide overlays, and award-caliber mobile + desktop fluidity, MapLibre GL JS v6 + deck.gl delivers a dramatically faster, more reliable operator experience.

### Decision 5: AI Briefing Provider & Data Residency Policy
- **Option A:** Use a commercial hosted LLM API with zero-data-retention enterprise terms so AI briefings are fast, high-accuracy, and require no GPU server maintenance.
- **Option B:** Self-host an open-weights language model on dedicated private cloud GPUs if your operators' AOI coordinates are legally barred from leaving a private VPC.
- **Studio Recommendation:** **Option A** — Zero-data-retention commercial APIs cut weeks of ops overhead and deliver stronger strict-JSON citation adherence unless you have a hard government/defense VPC mandate requiring **Option B**.

---

## 12. Source Log

| URL | Date Accessed | Source Date / Last Updated | What It Supports | Confidence |
| :--- | :--- | :--- | :--- | :--- |
| https://documentation.dataspace.copernicus.eu/Quotas.html | 2026-12-07 | 2024-09-03 *(active 2026)* | CDSE General User quotas (10k SH req/mo, 12 TB/30d, throttling) | High (Primary) |
| https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice | 2026-12-07 | EU Reg 1159/2013 *(current)* | Copernicus free/open commercial license & mandatory attribution text | High (Primary Legal) |
| https://sentiwiki.copernicus.eu/web/s2-mission | 2026-12-07 | 2026 *(active)* | Sentinel-2B/2C twin orbit, 2A extension, 10m/20m bands, 5-day revisit | High (Primary) |
| https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/sentinel-1 | 2026-12-07 | 2026-12-07 | Sentinel-1 C-band SAR COG_SAFE products & all-weather capability | High (Primary) |
| https://www.technicalgis.com/tutorials/sentinel-1-sar-flood-mapping/ | 2026-12-07 | 2026-10-15 | Sentinel-1C 2025 operational 6-day revisit & SAR flood limitations | Medium-High |
| https://www.earthdata.nasa.gov/data/tools/firms/faq | 2026-12-07 | 2026-12-04 | VIIRS 375m latency, Geo fires, **MODIS Terra & VIIRS S-NPP end dates** | High (Primary NASA) |
| https://firms.modaps.eosdis.nasa.gov/api/map_key/ | 2026-12-07 | Current (2026) | FIRMS `MAP_KEY` rate limit (5,000 transactions / 10-min interval) | High (Primary NASA) |
| https://global-flood.emergency.copernicus.eu/news/252-the-new-copernicus-glofas-v50-hydrological-reanalysis-has-been-released | 2026-12-07 | 2026-07-16 | GloFAS v5.0 reanalysis release & operational transition alongside v4.3 | High (Primary CEMS) |
| https://data.jrc.ec.europa.eu/dataset/83cd8a58-765a-4aa5-8e74-5dfc429c3706 | 2026-12-07 | 2026-07-09 | GloFAS v5.0 0.05° (~5 km) daily resolution & CC BY 4.0 license | High (Primary JRC) |
| https://gpm.nasa.gov/data/imerg | 2026-12-07 | 2020-02-26 *(active V07)* | GPM IMERG Early (4 hr), Late (14 hr), Final (3.5 mo) latency & calibration | High (Primary NASA) |
| https://gpm.nasa.gov/node/3176 | 2026-12-07 | Current | GPM IMERG 0.1° (~10 km) half-hourly spatiotemporal resolution | High (Primary NASA) |
| https://dashboard.veda.grss-ieee.org/data-catalog/landsat-element84 | 2026-12-07 | 2025 | USGS Landsat Collection 2 L2 COGs via Element 84 Earth Search STAC | High (IEEE/Primary) |
| https://element84.com/earth-search/ | 2026-12-07 | Current (2026) | Free STAC API over AWS Open Data (Sentinel-2, Landsat, Sentinel-1, DEM) | High (Primary) |
| https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM | 2026-12-07 | 2024-07 *(active 2026)* | Copernicus DEM GLO-30 specs, maintenance, mandatory DLR/Airbus attribution | High (Primary ESA) |
| https://registry.opendata.aws/esa-worldcover-vito/ | 2026-12-07 | Current (2026) | ESA WorldCover 10m CC BY 4.0, AWS S3 COGs, 2020/2021 algorithm caveat | High (Primary) |
| https://aws.amazon.com/marketplace/pp/prodview-vzwv5tv42fili | 2026-12-07 | Current (2025–2026) | Impact Observatory/Esri 10m Annual LULC (2017–2024) on AWS Open Data | High (Primary) |
| https://docs.isric.org/globaldata/soilgrids/SoilGrids_faqs_04.html | 2026-12-07 | 2026-02-24 | SoilGrids CC BY 4.0, 5 calls/min REST cap, not for local/farm scale | High (Primary ISRIC) |
| https://open-meteo.com/en/pricing | 2026-12-07 | Current (2026) | Open-Meteo commercial license, paid tiers (1M–5M calls/mo), 99.9% SLA | High (Primary) |
| https://www.researchgate.net/publication/377851841_Global_use_of_the_Canadian_Fire_Weather_Index_A_review | 2026-12-07 | 2024-01-04 | Peer-reviewed FWI meta-analysis: biome-dependent danger thresholds (25 vs 50) | High (Peer-Reviewed) |
| https://www.weather.gov/media/owp/operations/HAND_factsheet.pdf | 2026-12-07 | 2025-05 | NOAA HAND flood method limits (bathymetry, levees, catchment boundaries) | High (Primary NOAA) |
| https://www.researchgate.net/publication/337017080_An_integrated_evaluation_of_the_National_Water_Model_NWM-Height_Above_Nearest_Drainage_HAND_flood_mapping_methodology | 2026-12-07 | 2026-09-15 | Peer-reviewed evaluation: HAND best as high-level guidance on larger streams | High (Peer-Reviewed) |
| https://lhasa-servir.adpc.net/documents/Landslide%20Hazard%20Assessment%20for%20Situational%20Awareness%20(LHASA).pdf | 2026-12-07 | 2021-05-26 | NASA LHASA 2.0 XGBoost method, inputs (IMERG/SMAP/DEM), rainfall-only limit | High (Peer-Reviewed) |
| https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf | 2026-12-07 | 2024-07-25 | NIST AI 600-1 Generative AI Profile: confabulation & provenance risks | High (Primary NIST) |
| https://aclanthology.org/2026.groundlm-1.58.pdf | 2026-12-07 | 2026-10-29 | CITECHECK framework for retrieval-grounded citation hallucination verification | High (Peer-Reviewed) |
| https://hellonaman.com/blog/reduce-llm-hallucinations | 2026-12-07 | 2026-12-06 | Layered production grounding, abstention, structured schema & eval metrics | Medium |
| https://maplibre.org/news/2026-05-02-maplibre-newsletter-april-2026/ | 2026-12-07 | 2026-05-03 | MapLibre GL JS v6 transition (WebGL2-only, ESM-only, native Globe) | High (Primary) |
| https://makewithmaplibre.com/sdks/maplibre-gl-js/ | 2026-12-07 | 2026 | MapLibre GL JS v6 BSD-3-Clause, worker setup, globe & terrain support | High (Primary) |
| https://deck.gl/docs/whats-new | 2026-12-07 | 2026-09-05 | deck.gl v9.4 `@deck.gl/maplibre` support for MapLibre v6 & GlobeView | High (Primary) |
| https://www.npmjs.com/package/cesium | 2026-12-07 | 2026-12-03 | CesiumJS `1.148.1` current release & Apache 2.0 license | High (Primary) |
| https://workshops.terradraw.water-gis.com/workshops/foss4g2026/other-libraries/cesium/ | 2026-12-07 | 2026 | Terra Draw Cesium adapter newly experimental (FOSS4G 2026) vs mature MapLibre | High (Primary) |
| https://ororatech.com/resources/news-blog/don-t-call-us-a-unicorn-yet | 2026-12-07 | 2026-11 | OroraTech thermal intelligence competitor positioning | High (Primary) |
| https://www.jupiterintel.com/ | 2026-12-07 | Current (2026) | Jupiter Intelligence ClimateScore Global MRM-grade transparency positioning | High (Primary) |
| https://www.earthdata.nasa.gov/data/tools/worldview | 2026-12-07 | 2026-12-04 | NASA Worldview / GIBS capabilities & browse-only limits | High (Primary NASA) |
| https://climatetrace.org/ | 2026-12-07 | 2026-10 | Climate TRACE visual storytelling, asset scale, and methodology design | High (Primary) |
| https://winners.webbyawards.com/winners/websites-and-mobile-sites/features-design/best-data-visualization | 2026-12-07 | 2026 | 2026 Webby Best Data Visualization winners (WWF Blue Corridors, Climate TRACE) | High (Primary) |
| https://orbitalradar.com/worlds | 2026-12-07 | 2026-12-07 | Live 3D interactive Earth/orbital telemetry reference | High (Primary) |
| https://react.dev/blog/2026/09/09/react-19-3 | 2026-12-07 | 2026-09-09 | React `19.3.0` stable release (`<ViewTransition>`, Fragment Refs) | High (Primary) |
| https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-rc/ | 2026-12-07 | 2026-12-05 | TypeScript 7.0.2 stable / 7.1 RC (Go-native compiler) | High (Primary) |
| https://www.npmjs.com/package/@tailwindcss/vite | 2026-12-07 | 2026-11-06 | Tailwind CSS v4 (`4.3.5`) Vite plugin & browser requirements | High (Primary) |
| https://pypi.org/project/fastapi/ | 2026-12-07 | 2026-12-05 | FastAPI `0.165.2` release, Python 3.11–3.15, request limits, OpenTelemetry | High (Primary) |
| https://pypi.org/project/titiler/ | 2026-12-07 | 2026-06-06 | TiTiler `0.25.0` MIT dynamic COG/STAC tiler on FastAPI | High (Primary) |
| https://postgis.net/2026/10/PostGIS-3.7.0/ | 2026-12-07 | 2026-10-30 | PostGIS `3.7.0` release & PostgreSQL 19 compatibility | High (Primary) |
| https://nextjs.org/blog/upcoming-nextjs-security-release-december-2026 | 2026-12-07 | 2026-12-01 | Next.js 16.5.0 scheduled December 15, 2026 security release notice | High (Primary) |
| https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/ | 2026-12-07 | 2026-10-31 | IETF OAuth 2.1 draft-17 (mandatory PKCE, exact redirects, no implicit flow) | High (Primary IETF) |
| https://api-security.owasp.org/editions/2023/en/0x11-t10/ | 2026-12-07 | 2023 *(current)* | OWASP API Security Top 10 (BOLA, Resource Consumption, SSRF) | High (Primary OWASP) |
| https://www.w3.org/TR/WCAG22/ | 2026-12-07 | 2024-12-12 | W3C WCAG 2.2 AA official standard (2.5.7, 2.5.8, 2.4.11) | High (Primary W3C) |
| https://kaleidr.com/blog/accessible-interactive-maps-wcag-ai | 2026-12-07 | 2026-10-07 | Practical WCAG 2.2 architecture for accessible interactive maps | Medium-High |

---

## 13. Technical Appendix (Optional Reading)

### Verified Recommended Stack & Licensing Matrix (As of December 7, 2026)

| Component | Recommended Version | Release Date | Support Status | License | Security / Upgrade Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **React** | `19.3.0` | Sep 9, 2026 | Current Stable | MIT | Includes stable `<ViewTransition>` & Trusted Types support; pair with React Compiler 1.0+. |
| **TypeScript** | `7.0.2` *(7.1 RC available)* | Jul 8, 2026 | Current Stable | Apache-2.0 | Native Go-based compiler (~10× faster builds); pin `7.0.x` until `7.1` GA. |
| **Vite** | `8.x` (`8.3.1` observed) | Nov 2026 | Current Stable | MIT | Uses Rolldown production bundler; verify exact latest `8.x` patch via `npm` during Slice 1. |
| **Tailwind CSS** | `4.3.5` (`@tailwindcss/vite`) | Nov 6, 2026 | Current Stable | MIT | CSS-first `@theme` tokens; requires Safari 16.4+, Chrome 111+, Firefox 128+. |
| **MapLibre GL JS** | `6.21.0` | 2026 | Current Stable | BSD-3-Clause | ESM-only, WebGL2-only; must call `setWorkerUrl()` with Vite `?worker&url` in production builds. |
| **deck.gl** | `9.4.x` (`@deck.gl/maplibre`) | Sep 5, 2026 | Final v9 Stable | MIT | Native MapLibre v6 & GlobeView support; note upcoming v10 will be a major breaking upgrade. |
| **Terra Draw** | `1.35.x` | Nov 2026 | Active Stable | MIT | Mature MapLibre adapter; avoids experimental Cesium adapter instability. |
| **FastAPI** | `0.165.2` | Dec 5, 2026 | Current Stable | MIT | Requires Python 3.11–3.15 (Python 3.10 dropped in `0.162.6`); includes native OpenTelemetry & body/form size limits (`0.164+`) for DoS protection. |
| **TiTiler** | `0.25.0` | Jun 6, 2026 | Current Stable | MIT | Python 3.11–3.13; enforce strict SSRF domain allow-list before exposing COG/STAC tiling endpoints. |
| **PostgreSQL + PostGIS** | PostGIS `3.7.0` (w/ PG 17–19) | Oct 30, 2026 | Current Stable | PostgreSQL / GPL-2.0 | Verify exact managed Postgres version in host infra during Slice 0; isolate into `sat_monitor` schema. |
| **Not Selected: Next.js** | `16.5.0` | Dec 2, 2026 | Active | MIT | Scheduled security release Dec 15, 2026; avoided to eliminate unnecessary Node SSR attack surface & host coupling. |
| **Not Selected: CesiumJS** | `1.148.1` | Dec 3, 2026 | Current Stable | Apache-2.0 | Heavier mobile GPU load, ion token reliance, experimental Terra Draw adapter. |

### Open Questions to Resolve in Slice 0 (Repo Audit)
1. What language and framework does the existing AI Satellite Monitor backend currently run on?
2. Does the existing backend already hold commercial API keys (e.g., Open-Meteo, CDSE/CREODIAS, LLM provider) or is it running on free/expired keys?
3. Are existing AOIs and assessments stored in the same database as the host product or a separate database?
4. Does the host folder use a monorepo workspace (pnpm/Turborepo/Nx) or independent deployment pipelines?
5. Are there specific regional compliance regimes (e.g., EU GDPR-only residency, HIPAA, or defense export controls) required by launch customers?

---

## 14. Decision Log

*(Empty table for later sessions to append approved decisions, Change Requests, and Deletion Manifest sign-offs.)*

| Date | Decision / CR ID | Topic | Chosen Option | Approved By (Exact Plain-Language Confirmation) | Impact / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| | | | | | |