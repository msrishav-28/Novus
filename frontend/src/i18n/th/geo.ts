/**
 * Thai copy for a place's "where" line (src/imagery/geocode.ts; see docs/i18n/th.md §4.4, §5.1, §8.3, §8.5). `rest`
 * is one opaque piece of data and `country` comes from the browser's Thai country names («แคนาดา», «เยอรมนี»): both
 * are bare labels, most specific first, and nothing is put before or after either.
 *
 * Why the join looks at `rest`: Thai lists short Thai names with a space and no comma («ปารีส ฝรั่งเศส»), which is
 * how the curated places' where lines are written, but a part in Latin letters has spaces of its own («Tierra del
 * Fuego»), so a comma must close it or the line cannot be told apart (§4.4). The geocoder's line as it came is Latin
 * (or, rarely, another script: only a line wholly in Thai takes the space) and keeps its commas, with one more
 * before the country; a line the page has named in Thai is joined by `parts`, a space, and takes the country after a
 * space too. `rest` itself is never split, reordered or re-punctuated.
 */
import type en from '../en/geo'

/** A letter of any script but Thai: such a part may hold spaces of its own, so the country follows a comma. */
const FOREIGN = /(?!\p{sc=Thai})\p{L}/u

const geo: typeof en = {
  where: (rest: string | undefined, country: string) =>
    rest === undefined ? country : `${rest}${FOREIGN.test(rest) ? ', ' : ' '}${country}`,
  parts: ' ',
}
export default geo
