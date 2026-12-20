/**
 * Thai date and time words (see docs/i18n/th.md §0, §5.4, §6.4, §6.6, §6.7), shared by every screen that says when
 * something happened.
 *
 * Why Intl for every word, with explicit fields: months and weekdays come from CLDR through api/_lib/i18n/dates.ts
 * («อาทิตย์ 1 พ.ย.», «1 พ.ย.», «วันอาทิตย์ที่ 1 พฤศจิกายน»), whose tag is th-u-ca-gregory: Gregorian years and Western
 * digits. Never a dateStyle (the long one prints «ค.ศ.») and never a hand-made month table. The full stops of «พ.ย.»
 * are Intl's own, the only ones on a Thai screen (§6.4). The words are formatted from `p`, the day the code already
 * computed at the place, set at noon UTC: a label always names the same day as the row's own fields, whatever zone or
 * fixed offset produced them.
 *
 * The timeline's narrow day label takes the calendar's one- and two-letter weekdays (Intl's narrow form: «อา จ อ พ
 * พฤ ศ ส», what a Thai wall calendar prints over its columns): the short form «อาทิตย์ 1» is seven cells in a slot
 * made for about five, and the letters are told apart at a glance («อา» Sunday, «อ» Tuesday; «พ» Wednesday, «พฤ»
 * Thursday). Elsewhere the weekday is the short form, the day's name without «วัน»: beside a date «อาทิตย์» is
 * Sunday, which is why a week is always «สัปดาห์» in this product (§3.1).
 *
 * Relative times are numeric (an instrument says «30 ชม. ที่แล้ว», not "yesterday evening"): Intl's short style on
 * screen («12 นาทีที่แล้ว», «ใน 3 ชม.»), its long style for screen readers («12 นาทีที่ผ่านมา», «ในอีก 3 ชั่วโมง»),
 * and «เมื่อสักครู่» under 45 s. A number never parts from its unit, and a clock never from its zone (the escaped
 * no-break space, §6.6). Durations use the words Thai writes for time («4 นาที 12 วินาที»), with Intl's «ชม.» for
 * the hour as the relative rows have it (§6.7). Spans keep the house arrow, the month written once when both ends
 * share it («1 → 8 พ.ย.», §6.4). Clocks, zones and the T− countdown stay international: no «น.» after a clock.
 */
import type en from '../en/time'
import { formatDate, relativeFormat, relativeParts } from '@shared/i18n/dates'
import type { DateFields } from '@/ui/results/lib/time'

const pad2 = (n: number) => String(n).padStart(2, '0')

const WEEKDAY: Intl.DateTimeFormatOptions = { weekday: 'short' }
const WEEKDAY_NARROW: Intl.DateTimeFormatOptions = { weekday: 'narrow' }
const DAY: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }
const DAY_MONTH: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }
const SPOKEN: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }

/** A local date (the place's own fields) as Intl words: formatted at noon UTC on that calendar day. */
const words = (p: DateFields, opts: Intl.DateTimeFormatOptions) =>
  formatDate('th', Date.UTC(p.year, p.month - 1, p.day, 12), 'UTC', opts)

/** A number never parts from its unit: Intl's ordinary space after a digit becomes a no-break space. */
const tie = (s: string) => s.replace(/(\d) /g, '$1\u00a0')

/** «เมื่อสักครู่», «12 นาทีที่แล้ว», «30 ชม. ที่แล้ว», «3 วันที่แล้ว», «ใน 3 ชม.»; spoken: «12 นาทีที่ผ่านมา». */
function relative(ms: number, now: number, spoken: boolean): string {
  const r = relativeParts(ms, now)
  if (r.unit === 'second') return 'เมื่อสักครู่'
  return tie(relativeFormat('th', spoken ? 'long' : 'short').format(r.value, r.unit))
}

const time: typeof en = {
  // «อาทิตย์», «พฤหัส»
  weekdayShort: (_ms: number, _timeZone: string, p: DateFields) => words(p, WEEKDAY),
  // «อา 1», «พฤ 12»: the calendar's letters, then the day (about 5 cells)
  dayCompact: (_ms: number, _timeZone: string, p: DateFields) => `${words(p, WEEKDAY_NARROW)}\u00a0${p.day}`,
  // «อาทิตย์ 1 พ.ย.»
  day: (_ms: number, _timeZone: string, p: DateFields) => words(p, DAY),
  // «29 ต.ค.»
  dayMonth: (_ms: number, _timeZone: string, p: DateFields) => words(p, DAY_MONTH),
  // «1 → 8 พ.ย.», «29 ต.ค. → 5 พ.ย.»: the month once when both ends share it
  dayRange: (_startMs: number, _endMs: number, _timeZone: string, a: DateFields, b: DateFields) =>
    `${a.year === b.year && a.month === b.month ? a.day : words(a, DAY_MONTH)} → ${words(b, DAY_MONTH)}`,
  // «วันศุกร์ที่ 6 พฤศจิกายน»
  daySpoken: (_ms: number, _timeZone: string, p: DateFields) => words(p, SPOKEN),
  // «อาทิตย์ 1 พ.ย. · 11:21 EST»
  stamp: (_ms: number, _timeZone: string, p: DateFields, clock: string, zone: string) => `${words(p, DAY)} · ${clock}\u00a0${zone}`,
  relative: (ms: number, now: number) => relative(ms, now, false),
  relativeSpoken: (ms: number, now: number) => relative(ms, now, true),
  durationSeconds: (s: number) => `${s}\u00a0วินาที`,
  durationMinutes: (min: number, s: number) => `${min}\u00a0นาที ${pad2(s)}\u00a0วินาที`,
  durationHours: (h: number, min: number) => `${h}\u00a0ชม. ${pad2(min)}\u00a0นาที`,
  // «UTC−9 · กลางทะเล»
  atSea: (zone: string) => `${zone} · กลางทะเล`,
}
export default time
