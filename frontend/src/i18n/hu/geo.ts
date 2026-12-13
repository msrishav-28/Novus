/**
 * Hungarian copy for a place's "where" line (src/imagery/geocode.ts; see docs/i18n/hu.md §5.1, §8.3, §8.5). `rest` is
 * the geocoder's own text, one opaque piece of data, and `country` comes from Intl.DisplayNames('hu') («Kanada»,
 * «Németország»): both are bare labels, so they are only ever joined by a comma, most specific first, as Hungarian
 * writes an address line. Nothing is put before or after either that would need a case ending the code cannot give.
 * `parts` is left out: the default «, » is Hungarian's own list separator.
 */
import type en from '../en/geo'

const geo: typeof en = {
  where: (rest: string | undefined, country: string) => (rest === undefined ? country : `${rest}, ${country}`),
}
export default geo
