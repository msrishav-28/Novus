# Third-party notices

Novus's own source code is MIT-licensed (see [`LICENSE`](LICENSE)). This repository also contains, or queries at
run time, the third-party material and public APIs listed below. Each keeps its own license or data policy; required
attributions are provided here. npm dependencies are not vendored: their licenses travel with them in `node_modules`
(see `package-lock.json`).

## Fonts

| Files | What | License | Requirement |
| --- | --- | --- | --- |
| `backend/api/_fonts/display-*.ttf`, `backend/api/_fonts/sans-*.ttf` | Instrument Sans, static instances | SIL OFL 1.1 | License text travels with the fonts: [`backend/api/_fonts/OFL.txt`](backend/api/_fonts/OFL.txt) |
| `backend/api/_fonts/serif-italic-*.ttf` | Instrument Serif Italic, subsets | SIL OFL 1.1 | as above |
| `backend/api/_fonts/mono-*.ttf` | Martian Mono, static instances | SIL OFL 1.1 | as above |
| (npm) `@fontsource*/instrument-sans`, `instrument-serif`, `martian-mono` | The same families, self-hosted in the web app | SIL OFL 1.1 | License ships in each package |
| `backend/api/_fonts/*-vietnamese.ttf` | Noto Sans, Noto Serif Display Italic and JetBrains Mono, static instances (Vietnamese cards) | SIL OFL 1.1 | as `backend/api/_fonts` above |
| `backend/api/_fonts/*-thai.ttf` | Noto Sans Thai and Noto Serif Thai, static instances (Thai cards, a Thai place name on any card) | SIL OFL 1.1 | as `backend/api/_fonts` above |
| `frontend/src/assets/fonts/noto-sans-latin-ext-a-*.woff2`, `noto-serif-display-vietnamese-*.woff2`, `jetbrains-mono-*.woff2` | Noto Sans, Noto Serif Display Italic and JetBrains Mono, subsets and instances (Vietnamese pages) | SIL OFL 1.1 | License text travels with the fonts: [`frontend/src/assets/fonts/OFL.txt`](frontend/src/assets/fonts/OFL.txt) |
| `frontend/src/assets/fonts/noto-sans-thai-*.woff2`, `noto-serif-thai-*.woff2` | Noto Sans Thai and Noto Serif Thai, subsets and instances (Thai pages) | SIL OFL 1.1 | as `frontend/src/assets/fonts` above |
| `frontend/src/assets/fonts/amiri-400-arabic.woff2`, `noto-sans-arabic-*.woff2` | Amiri and Noto Sans Arabic, subsets (Arabic pages) | SIL OFL 1.1 | as `frontend/src/assets/fonts` above |

- Copyright 2022 The Instrument Sans Project Authors (https://github.com/Instrument/instrument-sans)
- Copyright 2022 The Instrument Serif Project Authors (https://github.com/Instrument/instrument-serif)
- Copyright 2021 The Martian Mono Project Authors (https://github.com/evilmartians/mono)
- Copyright 2022 The Noto Project Authors (https://github.com/notofonts/latin-greek-cyrillic); Copyright 2016 Google Inc. (Noto Serif Display)
- Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono)
- Copyright 2022 The Noto Project Authors (https://github.com/notofonts/thai) (Noto Sans Thai, Noto Serif Thai)
- Copyright 2011-2022 The Amiri Project Authors (https://github.com/aliftype/amiri)

The `backend/api/_fonts` files are Modified Versions (instanced and subset by `scripts/backend-fonts.py`) assigned custom
non-reserved internal family identifiers in `backend/api/_lib/fonts.ts`. None of the original fonts declares a Reserved Font Name.

## Earth textures

| Files | Source | License | Requirement |
| --- | --- | --- | --- |
| `frontend/public/textures/earth-day-*.webp`, `earth-night-*.webp`, `earth-clouds-*.webp` | [Solar System Scope](https://www.solarsystemscope.com/textures/) 8k day, night and cloud maps (based on NASA Blue Marble / Black Marble imagery), resized and re-encoded by `scripts/build-textures.py` | CC BY 4.0 | Credit "Solar System Scope" and the license, and note the maps were modified |
| `frontend/public/textures/earth-data-*.webp` | `earth_bump_roughness_clouds_4096.jpg` from the three.js examples, itself Solar System Scope textures "resized and merged"; repacked by `scripts/build-textures.py` (bump + ocean mask) | CC BY 4.0 | as above |

Attribution: *Earth textures © [Solar System Scope](https://www.solarsystemscope.com/textures/), licensed
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); resized, re-encoded and channel-repacked for this project.*

## Satellite imagery & environmental telemetry

| Files / Feed | Source | License | Requirement |
| --- | --- | --- | --- |
| `backend/api/_assets/og-default-plate.jpg` | Sentinel-2C L2A scene `S2C_MSIL2A_20261103T065031_R020_T40RCN_20261103T101659` (Palm Jumeirah, Dubai), cropped and toned, via Microsoft Planetary Computer | Copernicus Sentinel data terms (free, full and open) | "Contains modified Copernicus Sentinel data 2026" |
| `frontend/public/og-default.png` | The default share card, rendered from the plate above and bundled fonts | as its parts | as above |
| Weather, Air Quality & Flood Discharge (`/api/analyze`, `shared/monitoring/weatherAndAir.ts`) | [Open-Meteo](https://open-meteo.com/) Weather Forecast, Air Quality, and **Copernicus GloFAS Flood** APIs | CC BY 4.0 (Open-Meteo) / Copernicus EMS GloFAS open license | Credit Open-Meteo & Copernicus Emergency Management Service (GloFAS) |
| Active Thermal Hotspots (`/api/firms`) | [NASA FIRMS](https://firms.modaps.eosdis.nasa.gov/) VIIRS NOAA-20 & NOAA-21 Near Real-Time active fire detections | Public domain (NASA EOSDIS) | Acknowledge NASA FIRMS / LANCE |

At run time the app also displays (it does not store in this repo) Copernicus Sentinel-1 / Sentinel-2 (ESA, via Microsoft
Planetary Computer and AWS Element 84 Earth Search), Landsat 8/9 (courtesy of the U.S. Geological Survey and NASA;
public domain; 15 m panchromatic band via Copernicus Data Space Ecosystem when configured), NASA GIBS / EOSDIS imagery
(VIIRS NOAA-20/21, MODIS Aqua; NASA data is not copyrighted, credit requested), GOES GeoColor (NOAA / CIRA), Himawari
(JMA), and Meteosat frames from EUMETSAT's map service (EUMETView). When Option A (`GEO_CRON="1"`) is enabled, the
Worker caches each Meteosat frame briefly in KV/R2 (`GEO_FRAMES` / `novus-geo-tiles`) rather than this repo. EUMETSAT's
Data Policy (as amended 25 November 2025) lists those frames as Core data, free and unrestricted, with the attribution
of article 6.3: "Contains modified EUMETSAT Meteosat data" and the year. Credit for each appears in the app and README.

## Data & test fixtures

| Files | Source | License | Requirement |
| --- | --- | --- | --- |
| `frontend/public/places/<version>/**` | [GeoNames](https://www.geonames.org/) offline gazetteer extracts built by `scripts/build-places.ts` | CC BY 4.0 | Credit GeoNames |
| `frontend/src/imagery/__fixtures__/pc-*.json`, `es-*.json` | Recorded STAC API responses (Planetary Computer, Element 84 Earth Search): metadata for Copernicus Sentinel-2, Sentinel-1, and USGS Landsat scenes, used only in tests | Copernicus / USGS open data terms | As above |
| `frontend/src/imagery/__fixtures__/photon-*.json` | Recorded [Photon](https://photon.komoot.io) geocoder responses (small OpenStreetMap extracts), used only in tests | ODbL 1.0 | "© OpenStreetMap contributors" |

## Brand

`frontend/public/brand/*.svg`, `frontend/public/favicon.svg` (and the icons `scripts/build-icons.ts` draws from it) and
the wordmark in `shared/card/wordmark.ts` are original to this project. They are covered by the MIT license as code,
but the **Novus** name and wordmark identify the official site at `www.novus.earth`: please don't use them to present a
fork as the official site.
