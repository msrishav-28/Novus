/**
 * Thai place names (กรุงเทพมหานคร, เชียงใหม่, ลอนดอน, มอสโก) for display and for search: the table
 * scripts/build-exonyms.ts generates from GeoNames (./exonyms.gen.ts, never edited: a wrong name is fixed in
 * scripts/exonyms.ts, then generated again; the rules for Thai are docs/I18N.md's Place names and docs/i18n/th.md §8).
 * Countries take the browser's names (`countries`); `home` is the language's own country.
 *
 * Why a chunk of its own: the table writes every name in Thai script, three bytes a letter before compression and
 * ~18 kB after, more than the first screen should carry, so neither the Thai chunk nor the first paint holds it. `load`
 * fetches it, once, and fills `names` in; src/imagery/exonyms.ts calls it at idle once the landing is up and awaits it
 * before anything shows a place name (a search, a pin, a report, a switch to Thai), so a name is never shown first in
 * English and then changed. A failed download never reloads the page (../optionalChunks.ts tableChunk): the names show
 * as they came.
 */
import type en from '../en/exonyms'
import { tableChunk } from '../optionalChunks'

const exonyms: typeof en = {
  names: '',
  countries: true,
  ownScript: true,
  home: ['TH'],
  // The names Thai speakers usually type for countries the browser names otherwise (search only; shown as CLDR names
  // them): อเมริกา for สหรัฐอเมริกา, พม่า for เมียนมา, เกาหลี for South Korea, the country most searches mean by it.
  countryAliases: {
    US: ['อเมริกา'],
    GB: ['ยูเค'],
    MM: ['พม่า', 'เมียนมาร์'],
    KR: ['เกาหลี'],
    KH: ['เขมร'],
    NL: ['ฮอลแลนด์'],
    TR: ['ตุรกี', 'ทูร์เคีย'],
    AE: ['ยูเออี', 'เอมิเรตส์'],
  },
}
export default tableChunk(exonyms, () => import('./exonyms.gen'))
