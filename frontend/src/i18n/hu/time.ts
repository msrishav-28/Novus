/**
 * Hungarian date and time words (see docs/i18n/hu.md §5.4, §6.4), shared by every screen that says when something
 * happened.
 *
 * Why Intl for every word, read from the local fields: months and weekdays come from CLDR through
 * api/_lib/i18n/dates.ts («nov. 1., V», «november 6., péntek»: month before day, each number with its full stop, the
 * weekday last, all lowercase but the calendar's own one- to three-letter weekdays H K Sze Cs P Szo V), never from a
 * hand-made table. They are formatted from `p`, the day the code already computed at the place, set at noon UTC: so a
 * label always names the same day as the row's own fields, whatever zone or fixed offset produced them. No date here
 * ever takes a case ending (*1-jén, 5-én* depend on how the number is read): a day is a label, and a sentence that
 * needs one puts a postposition after it (§5.4).
 *
 * Relative times are numeric (an instrument says «30 órája», not «tegnap este»): Intl's narrow style on screen («12
 * perce», «3 óra múlva»), its long style for screen readers («12 perccel ezelőtt»), and «épp most» under 45 s. A
 * number never parts from its unit (a no-break space). Durations use the abbreviations Hungarian timetables and
 * stopwatches print («4 perc 12 mp», «1 óra 02 perc»). Spans keep the house arrow, never Intl's formatRange (its en
 * dash reads as a minus beside the mono digits). Clocks, zones and the T− countdown stay international.
 */
import type en from '../en/time'
import { formatDate, relativeFormat, relativeParts } from '@shared/i18n/dates'
import type { DateFields } from '@/ui/results/lib/time'

const pad2 = (n: number) => String(n).padStart(2, '0')

const WEEKDAY: Intl.DateTimeFormatOptions = { weekday: 'short' }
const DAY: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }
const DAY_MONTH: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
const SPOKEN: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }

/** A local date (the place's own fields) as Intl words: formatted at noon UTC on that calendar day. */
const words = (p: DateFields, opts: Intl.DateTimeFormatOptions) =>
  formatDate('hu', Date.UTC(p.year, p.month - 1, p.day, 12), 'UTC', opts)

/** A number never parts from its unit: Intl's ordinary space after a digit becomes a no-break space. */
const tie = (s: string) => s.replace(/(\d) /g, '$1\u00a0')

/** «épp most», «12 perce», «30 órája», «3 napja», «3 óra múlva»; spoken: «12 perccel ezelőtt», «1 órával ezelőtt». */
function relative(ms: number, now: number, spoken: boolean): string {
  const r = relativeParts(ms, now)
  if (r.unit === 'second') return 'épp most'
  return tie(relativeFormat('hu', spoken ? 'long' : 'narrow').format(r.value, r.unit))
}

const time: typeof en = {
  weekdayShort: (_ms: number, _timeZone: string, p: DateFields) => words(p, WEEKDAY),
  // "V 1", "Sze 12": the calendar's weekday, then the day (about 5 characters; the full stop of «1.» has no room)
  dayCompact: (_ms: number, _timeZone: string, p: DateFields) => `${words(p, WEEKDAY)}\u00a0${p.day}`,
  day: (_ms: number, _timeZone: string, p: DateFields) => words(p, DAY),
  dayMonth: (_ms: number, _timeZone: string, p: DateFields) => words(p, DAY_MONTH),
  // "nov. 1. → 8.", "okt. 29. → nov. 5.": the month once when both ends share it, each day with its full stop
  dayRange: (_startMs: number, _endMs: number, _timeZone: string, a: DateFields, b: DateFields) =>
    `${words(a, DAY_MONTH)} → ${a.year === b.year && a.month === b.month ? `${b.day}.` : words(b, DAY_MONTH)}`,
  daySpoken: (_ms: number, _timeZone: string, p: DateFields) => words(p, SPOKEN),
  stamp: (_ms: number, _timeZone: string, p: DateFields, clock: string, zone: string) => `${words(p, DAY)} · ${clock}\u00a0${zone}`,
  relative: (ms: number, now: number) => relative(ms, now, false),
  relativeSpoken: (ms: number, now: number) => relative(ms, now, true),
  durationSeconds: (s: number) => `${s}\u00a0mp`,
  durationMinutes: (min: number, s: number) => `${min}\u00a0perc ${pad2(s)}\u00a0mp`,
  durationHours: (h: number, min: number) => `${h}\u00a0óra ${pad2(min)}\u00a0perc`,
  atSea: (zone: string) => `${zone} · tengeren`,
}
export default time
