/**
 * GET /api/gee-tiles?layer=temperature|fire|vegetation|warming|ozone
 *
 * Mints an XYZ tile-URL template for one Earth Engine dataset, so the app can draw a raster overlay. The
 * service-account credential stays server side; the browser only ever receives a tile address.
 *
 * Optional by design: the endpoint must never break a deployment that does not use it.
 *   - Earth Engine is imported through a runtime-computed specifier, so a missing `@google/earthengine`
 *     dependency cannot fail the bundler or the deploy.
 *   - A missing or unparseable `GEE_SERVICE_ACCOUNT_JSON` answers 200 `{ configured: false, tileUrlTemplate: null }`.
 *   - A layer Earth Engine cannot mint for answers 200 `{ configured: true, tileUrlTemplate: null }`.
 * The app reads a null template as "no overlay".
 *
 *   200  application/json · 30 minutes when minted, no-store otherwise · 405 for anything but GET or HEAD
 */
export const GEE_LAYERS = ['temperature', 'fire', 'vegetation', 'warming', 'ozone'] as const
export type GeeLayer = (typeof GEE_LAYERS)[number]

/** The parts of the `ee` module this handler touches (typed here: the optional dependency may not be installed). */
interface EeMapInfo {
  urlFormat?: string
  mapid?: string
}

interface EeImage {
  getMap(vis: EeVis, callback: (map: EeMapInfo | null, err?: unknown) => void): void
  multiply(n: number): EeImage
  subtract(imageOrNumber: EeImage | number): EeImage
}

interface EeImageCollection {
  select(name: string): EeImageCollection
  filterDate(start: unknown, end?: unknown): EeImageCollection
  limit(n: number, field: string, ascending: boolean): EeImageCollection
  mean(): EeImage
  max(): EeImage
}

interface EeDate {
  advance(n: number, unit: string): unknown
}

interface EarthEngine {
  data: {
    authenticateViaPrivateKey(key: unknown, onSuccess: () => void, onError: (err: unknown) => void): void
  }
  initialize(
    baseurl: string | null,
    tileurl: string | null,
    onSuccess: () => void,
    onError: (err: unknown) => void,
  ): void
  ImageCollection(id: string): EeImageCollection
  Date(input: number | string): EeDate
}

interface EeVis {
  min: number
  max: number
  palette: string[]
}

/** The Node/Vercel environment. A Worker may have no `process` at all, in which case there is nothing to read. */
function processEnv(name: string): string | undefined {
  return typeof process === 'undefined' ? undefined : process.env[name]
}

/** The first Earth Engine that authenticated, and the credential it authenticated with. */
let eePromise: Promise<EarthEngine> | null = null
let eePromiseKey: string | null = null

/**
 * Load and initialize Earth Engine, once per credential. Rejects when the dependency or the credential is
 * missing, which the caller answers as `configured: false`.
 */
function initEarthEngine(rawJson: string | undefined): Promise<EarthEngine> {
  const key = rawJson?.trim()
  if (!key) return Promise.reject(new Error('GEE_SERVICE_ACCOUNT_JSON not set'))
  if (eePromise && eePromiseKey === key) return eePromise
  eePromiseKey = key
  eePromise = (async () => {
    let credential: unknown
    try {
      credential = JSON.parse(key)
    } catch {
      throw new Error('GEE_SERVICE_ACCOUNT_JSON is not valid JSON')
    }
    // A specifier computed at runtime: the bundler cannot resolve it at build time, so the optional
    // dependency may be absent and this throws here instead of failing the build.
    const pkg = ['@google', 'earthengine'].join('/')
    const mod: unknown = await import(pkg)
    const ee = ((mod as { default?: unknown }).default ?? mod) as EarthEngine
    await new Promise<void>((resolve, reject) => {
      ee.data.authenticateViaPrivateKey(credential, () => ee.initialize(null, null, resolve, reject), reject)
    })
    return ee
  })()
  return eePromise
}

/**
 * Map a layer id to an `ee.Image` and its visualization. Recent composites, so the raster is current without the
 * client passing a date. An unknown layer gets the land-surface temperature default.
 */
function buildLayer(ee: EarthEngine, layer: GeeLayer): { image: EeImage; vis: EeVis } {
  const now = Date.now()
  if (layer === 'fire') {
    const image = ee
      .ImageCollection('FIRMS')
      .select('T21')
      .filterDate(ee.Date(now - 2 * 864e5), ee.Date(now))
      .max()
    return { image, vis: { min: 325, max: 400, palette: ['#ffce00', '#ff7a00', '#ff0000', '#ffffff'] } }
  }
  if (layer === 'vegetation') {
    const image = ee
      .ImageCollection('MODIS/061/MOD13A2')
      .select('NDVI')
      .limit(8, 'system:time_start', false)
      .mean()
    return { image, vis: { min: 0, max: 9000, palette: ['#8b5a2b', '#d9a441', '#a3c34d', '#2e7d32'] } }
  }
  if (layer === 'warming') {
    // Global-warming layer: ERA5-Land 2m-temperature anomaly (recent year vs the 1991–2020 climatology), in °C.
    const coll = ee.ImageCollection('ECMWF/ERA5_LAND/MONTHLY_AGGR').select('temperature_2m')
    const recent = coll.filterDate(ee.Date(now).advance(-1, 'year'), ee.Date(now)).mean()
    const baseline = coll.filterDate('1991-01-01', '2020-12-31').mean()
    const image = recent.subtract(baseline)
    return {
      image,
      vis: { min: -3, max: 3, palette: ['#2166ac', '#67a9cf', '#d1e5f0', '#fddbc7', '#ef8a62', '#b2182b'] },
    }
  }
  if (layer === 'ozone') {
    // Ozone-depletion layer: Sentinel-5P total-column ozone (recent mean); depletion renders toward the dark end.
    const image = ee
      .ImageCollection('COPERNICUS/S5P/OFFL/L3_O3')
      .select('O3_column_number_density')
      .filterDate(ee.Date(now).advance(-14, 'day'), ee.Date(now))
      .mean()
    return {
      image,
      vis: { min: 0.12, max: 0.16, palette: ['#3d0f5e', '#3b528b', '#21918c', '#5ec962', '#fde725'] },
    }
  }
  // default: land-surface temperature (°C) — a planetary heat map.
  const image = ee
    .ImageCollection('MODIS/061/MOD11A1')
    .select('LST_Day_1km')
    .limit(8, 'system:time_start', false)
    .mean()
    .multiply(0.02)
    .subtract(273.15)
  return {
    image,
    vis: { min: -20, max: 45, palette: ['#2b6cff', '#00e0ff', '#7cfc00', '#ffd000', '#ff6a00', '#ff0000'] },
  }
}

function isGeeLayer(value: string | undefined): value is GeeLayer {
  return value !== undefined && (GEE_LAYERS as readonly string[]).includes(value)
}

/** Ask Earth Engine for the layer's map; null when it cannot mint one. */
function mintTileTemplate(ee: EarthEngine, layer: GeeLayer): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const { image, vis } = buildLayer(ee, layer)
      image.getMap(vis, (map, err) => {
        if (err || !map) return resolve(null)
        resolve(
          map.urlFormat ||
            (map.mapid ? `https://earthengine.googleapis.com/v1/${map.mapid}/tiles/{z}/{x}/{y}` : null),
        )
      })
    } catch (err) {
      console.error('[gee] layer build failed', err)
      resolve(null)
    }
  })
}

const json = (body: unknown, cacheControl: string, headOnly = false) =>
  new Response(headOnly ? null : JSON.stringify(body), {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': cacheControl,
      'x-content-type-options': 'nosniff',
    },
  })

export async function handleGeeTiles(
  request: Request,
  env?: { GEE_SERVICE_ACCOUNT_JSON?: string },
): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        allow: 'GET, HEAD',
      },
    })
  }
  const headOnly = request.method === 'HEAD'
  const requested = new URL(request.url).searchParams.get('layer')?.trim()
  const layer: GeeLayer = isGeeLayer(requested) ? requested : 'temperature'

  let ee: EarthEngine
  try {
    ee = await initEarthEngine(env?.GEE_SERVICE_ACCOUNT_JSON ?? processEnv('GEE_SERVICE_ACCOUNT_JSON'))
  } catch {
    // Not configured (or the optional dependency is absent): the app shows no overlay, and nothing is cached.
    return json({ layer, tileUrlTemplate: null, configured: false }, 'no-store', headOnly)
  }

  const tileUrlTemplate = await mintTileTemplate(ee, layer)
  if (!tileUrlTemplate) return json({ layer, tileUrlTemplate: null, configured: true }, 'no-store', headOnly)
  return json({ layer, tileUrlTemplate, configured: true }, 'public, max-age=1800, s-maxage=1800', headOnly)
}
