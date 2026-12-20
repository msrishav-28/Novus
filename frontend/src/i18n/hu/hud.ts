/**
 * Hungarian copy for the HUD, the instrument chrome in the four corners (src/ui/hud; see docs/i18n/hu.md §3.7, §4.1,
 * §5.3, §5.4, §6.6, §7).
 *
 * Why these forms: every corner line is a mono readout, uppercased by CSS under `lang="hu"`, on one nowrap line, and
 * on a 375 px phone the top corners nearly touch. So the About link is the guide's «Névjegy» (7 characters against the
 * English 14), the sun line «Nap» before the coordinates, which stay exactly as they arrive («NAP 16.2°S 063.0°E»,
 * international notation), and the replay's clock is «Ekkor», the moment the globe shows, set against the results'
 * «Most»: «Jelenet» is a scene on a stage, and «Visszajátszás» is 13 characters in the corner that crowds first.
 * Labels are sentence-case nouns without a verb; what is done is a participle («Letöltve»), what runs a verbal noun
 * («Katalógus betöltése»). The catalog's age is Intl's narrow relative form, the one rows use everywhere («42 perce»,
 * «5 órája», «3 napja»: the ending sits on our own unit and never changes with the number, §5.4), with «<1 perce»
 * under a minute and «Elavult, » first when stale. A noun after a numeral stays singular («16 893 objektum», grouped
 * by fmt('hu')), and zero has its own words. A number never parts from its unit (U+00A0). GMST has no Hungarian
 * acronym, so it stays, like the ISO stamps and the brand; GitHub stays bare before our own noun («a GitHub oldalán»).
 */
import type en from '../en/hud'
import { relativeFormat } from '@shared/i18n/dates'
import { fmt } from '@shared/i18n/format'
import { num, type Rich } from '@shared/i18n/parts'
import type { AgeUnit } from '@/ui/hud/readouts'

const f = fmt('hu')

/** «42 perce», «5 órája», «3 napja»: Intl's narrow form, the number tied to its unit. */
const ago = (n: number, unit: 'minute' | 'hour' | 'day') =>
  relativeFormat('hu', 'narrow').format(-n, unit).replace(/(\d) /g, '$1\u00a0')

/** The catalog's compact age: «<1 perce», «42 perce», «5 órája», «3 napja». */
function age(unit: AgeUnit, n: number): string {
  if (unit === 'underMinute') return `<${ago(1, 'minute')}`
  return ago(n, unit)
}

const hud: typeof en = {
  about: 'Névjegy',
  sourceLink: 'Nyílt forráskód',
  sourceLinkLabel: 'Nyílt forráskód: a kód a GitHub oldalán',
  home: 'Novus, kezdőlap',
  regionTime: 'Idő',
  regionCatalog: 'Pályakatalógus',
  regionSun: 'Nap',

  scene: 'Ekkor',
  sun: (lat: string, lon: string) => `Nap ${lat} ${lon}`,
  subsolar: 'Szubszoláris pont',
  gmst: (time: string) => `GMST ${time}`,

  objects: (n: number) =>
    n === 0 ? 'Nincs objektum' : f.plural(n, { one: `${f.int(n)}\u00a0objektum`, other: `${f.int(n)}\u00a0objektum` }),
  objectsPending: (count: string): Rich => [num(count), '\u00a0objektum'],
  catalog: 'Katalógus',
  fetched: (stamp: string) => `Letöltve ${stamp}`,
  catalogAge: (unit: AgeUnit, n: number, stale: boolean) => `${stale ? 'Elavult, ' : ''}${age(unit, n)}`,
  catalogUnavailable: 'A katalógus nem érhető el',
  catalogLoading: 'Katalógus betöltése',
}
export default hud
