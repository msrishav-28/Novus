/**
 * Hungarian place names (Bécs, Kolozsvár, Pozsony, Párizs, Fekete-tenger) for display and for search: the table
 * scripts/build-exonyms.ts generates from GeoNames (./exonyms.gen.ts, never edited: a wrong name is fixed in
 * scripts/exonyms.ts, then generated again; the rules for Hungarian are docs/i18n/hu.md §8's). Countries take the
 * browser's names (`countries`); `home` is the language's own country.
 *
 * Why a chunk of its own: the table writes its differing names, ~15 kB compressed (the towns next door have Hungarian
 * names of their own down to 5,000 people), more than the first screen should carry, so neither the Hungarian chunk
 * nor the first paint holds it. `load` fetches it, once, and fills `names` in; src/imagery/exonyms.ts calls it at idle
 * once the landing is up and awaits it before anything shows a place name (a search, a pin, a report, a switch to
 * Hungarian), so a name is never shown first in English and then changed.
 * A failed download never reloads the page (../optionalChunks.ts tableChunk): the names show as they came.
 */
import type en from '../en/exonyms'
import { tableChunk } from '../optionalChunks'

const exonyms: typeof en = {
  names: '',
  countries: true,
  home: ['HU'],
  // The names Hungarian readers type for countries the browser names otherwise (search only; shown as CLDR names
  // them: Belarusz, Mianmar, Észak-Macedónia, Egyesült Királyság; the US is USA in a where line, hu.md §8.3).
  countryAliases: {
    US: ['Amerika', 'Amerikai Egyesült Államok'],
    GB: ['Nagy-Britannia'],
    BY: ['Fehéroroszország'],
    MM: ['Burma'],
    MK: ['Macedónia'],
    MD: ['Moldávia'],
  },
}
export default tableChunk(exonyms, () => import('./exonyms.gen'))
