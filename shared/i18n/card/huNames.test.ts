/**
 * The Hungarian article before a satellite's name (docs/i18n/hu.md §5.2): every display name the engine's profiles
 * give, the constellation names the catalog writes, and the digit and spelled-out rules, each with the article a
 * Hungarian reader says.
 */
import { describe, expect, it } from 'vitest'
import { Az, WithAz, az, withAz } from './huNames.js'

const A = [
  'Sentinel-2C', 'Sentinel-3A', 'Landsat 8', 'Landsat 9', 'NOAA-20', 'NOAA-21', 'Suomi NPP', 'Terra', 'MetOp-B', 'GOES-19',
  'Himawari-9', 'Meteosat-12', 'GEO-KOMPSAT-2A', 'Fengyun-4B', 'WorldView-3', 'WorldView Legion 4', 'GeoEye-1',
  'Pléiades 1A', 'Pléiades Neo 3', 'SPOT 6', 'KOMPSAT-3A', 'TerraSAR-X', 'TanDEM-X', 'PAZ', 'RADARSAT-2', 'NISAR', 'Tiangong',
  'Capella-14', 'SkySat-C12', 'BlackSky Global 5', 'SuperView Neo 1-01', 'Gaofen-7', 'Yaogan-35', 'Jilin-1', 'COSMO-SkyMed 4',
  'SAOCOM 1A', 'GF-7', 'HJ-2A', 'ZY-3', 'GPM', 'TRMM', 'NORAD 60989', 'VIIRS', 'MODIS', 'SEVIRI', 'TIRS', 'SAR',
  '東京', 'Метеор-М 2', '2 műhold', '10 perc', '15 nap', '100 km', '12 345', '(ZARYA)',
]
const AZ = [
  'ISS', 'ISS (ZARYA)', 'Aqua', 'ALOS-2', 'ALOS-4', 'INSAT-3D', 'INSAT-3DR', 'Elektro-L 3', 'MTG-I2', 'ICEYE-X2', 'Umbra-08',
  'USA 245', 'EROS-B', 'FY-3D', 'NPP', 'MSI', 'OLI', 'ABI', 'AHI', 'FCI', 'AMI', 'AGRI', 'MSU-GS', 'AVHRR', 'SLSTR', 'OLCI', 'ETM+',
  'X-37B', 'SES-14', 'LRO', 'Öveges-1', 'Űrállomás', '1 nap', '5 km', '50 perc', '500 m', '1000 km', '1 000 000', '5.2°W', 'Object A',
]

describe('the Hungarian article before a name', () => {
  it('is "a" before a consonant sound', () => {
    for (const name of A) expect([name, az(name)]).toEqual([name, 'a'])
  })

  it('is "az" before a vowel sound, a spelled-out letter or a number read with a vowel first', () => {
    for (const name of AZ) expect([name, az(name)]).toEqual([name, 'az'])
  })

  it('reads a number by its first word: egy and öt take "az", tíz and száz do not', () => {
    expect(['1', '5', '51', '1715', '5000', '1000000'].map(az)).toEqual(['az', 'az', 'az', 'az', 'az', 'az'])
    expect(['2', '10', '11', '19', '100', '199', '10000', '100000', '0.2°W', '140.8°E'].map(az)).toEqual(Array(10).fill('a'))
  })

  it('is capitalised at the start of a sentence, and joins the name with a plain space', () => {
    expect([Az('ISS'), Az('Terra')]).toEqual(['Az', 'A'])
    expect([withAz('ISS'), withAz('Sentinel-2C'), WithAz('Aqua'), WithAz('Landsat 9')]).toEqual(['az ISS', 'a Sentinel-2C', 'Az Aqua', 'A Landsat 9'])
  })

  it('has an article for an empty or wordless name rather than throwing', () => {
    expect([az(''), az('…'), az('-')]).toEqual(['a', 'a', 'a'])
  })
})
