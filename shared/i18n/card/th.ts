/**
 * Thai copy for the share card and the share page (see ./en.ts for where each message shows, its slots and its
 * limits; docs/i18n/th.md §3.1, §3.3, §3.5, §3.6, §5, §6 and §7 decide every line here). Pure TypeScript, no DOM, Node
 * or src/ imports: the server reads it through cardMessages('th'), and the app's Thai bundle lists this very module.
 *
 * Why it is built this way:
 *  - The headline is set by phrase, as Japanese is (§3.5, docs/I18N.md "The share card"): Thai is written closed up,
 *    and the card's renderers break a line only at a space, so each text part is one display line, never broken
 *    inside. Every part is a line-sized phrase (the count, the verb, a satellite's name on its own), at most four
 *    before the place.
 *  - The place is the last block, the accent, alone: Thai is subject, verb, object, and the weight falls on the last
 *    word. No full stop follows it (Thai writes none), so a place cut short needs no change and `cut` is unused.
 *  - A count is noun, number, classifier (§5.3). In the headline the noun is tied to its number as well as the number
 *    to its classifier («ดาวเทียม 7 ดวง»): a display line must not open on a bare number. Zero is its own sentence
 *    (ไม่มี…), never «0 ดวง».
 *  - Names are inserted bare, a plain space on each side, never a class noun before a slot (§5.1, §5.2): the label
 *    may be a station or an ocean. A nameless satellite is ดาวเทียมดวงหนึ่ง in a sentence or headline and
 *    ดาวเทียมไม่ทราบชื่อ as a label on its own.
 *  - "Novus" is เฝ้ามอง and nothing else; the four pass frames keep one vocabulary with the verdicts (§3.6):
 *    เฝ้ามอง · กวาดภาพผ่าน · อาจหันมามอง · โคจรผ่านเหนือ. What a picture shows is เห็น (เห็นแต่เมฆ); what a camera may
 *    have done stays มอง with อาจ.
 *  - Outside the headline a line of the card wraps only at its spaces, so each is short enough for its line or is
 *    clauses a space apart, which is how Thai separates clauses anyway (§6.1). No sentence ends in a full stop.
 *  - Dates come from Intl's Gregorian Thai through dates.ts at the place's zone, with explicit fields (§6.4):
 *    «อาทิตย์ 1 พ.ย. 2026» in the stamp, «3 พ.ย.» in a chip. The week's stamp carries no weekday: อาทิตย์ beside
 *    «7 วัน» would also read "week". The share page's sentence opens on a dateline, so a clock never follows a
 *    satellite's name, which often ends in a number (§3.4).
 *  - "Over" is เหนือ followed at once by the place; a heading always carries ทิศ (§4.2).
 *  - Units are the international symbols after a no-break space, written as an escape (§6.3, §6.6); numbers go
 *    through fmt('th') (Western digits). Mono labels are stored as shown: Thai has no capitals.
 *
 * Rejected: the place before the verb, a full stop as the accent's last part, «0 ดวง», a weekday in the week's
 * stamp, ภาพถ่าย for the week's lead picture (it may be a mosaic or a radar image: ภาพ).
 */
import { fmt } from '../format.js'
import { formatDate } from '../dates.js'
import { accent, type Rich } from '../parts.js'
import type { CardMessages, CardWhen, PassFacts, SatName } from './index.js'

const f = fmt('th')

// ── Days at the place, from Intl (explicit fields: a date style would print «ค.ศ.») ──────────────────────────────────

const DAY_YEAR: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' }

/** «อาทิตย์ 1 พ.ย. 2026»: the card is the one place a short date carries the year */
const weekdayYear = (ms: number, timeZone: string) => formatDate('th', ms, timeZone, { ...DAY_YEAR, weekday: 'short' })
/** «1 พ.ย. 2026» */
const dayYear = (ms: number, timeZone: string) => formatDate('th', ms, timeZone, DAY_YEAR)
/** «3 พ.ย.» */
const dayMonth = (ms: number, timeZone: string) => formatDate('th', ms, timeZone, { day: 'numeric', month: 'short' })

// ── Pieces the sentences share ──────────────────────────────────────────────────────────────────────────────────────

/** «25%»: no space before the sign (§6.3) */
const pct = (p: number) => `${f.int(p)}%`
/** «795 km»: whole kilometres, the unit tied to its number */
const km = (n: number) => `${f.int(n)}\u00a0km`

/** A satellite with no name, inside a sentence or a headline (§3.5) */
const SOME_SATELLITE = 'ดาวเทียมดวงหนึ่ง'
const named = (sat: SatName) => sat ?? SOME_SATELLITE
/**
 * The satellite opening a sentence, its verb next: a name is data and takes its plain space (§5.2); the nameless one
 * is Thai prose and closes up against its verb, since a space inside a Thai clause reads as a stop (§9.1).
 */
const subject = (sat: SatName) => (sat ? `${sat} ` : SOME_SATELLITE)
/** …and after «จาก»: « Sentinel-2C», or «ดาวเทียมดวงหนึ่ง» closed up */
const from = (sat: SatName) => (sat ? ` ${sat}` : SOME_SATELLITE)

/**
 * «ดาวเทียม 7 ดวง» «เฝ้ามอง», or the zero sentence's three phrases: the headline's lead parts, one display line each.
 * One plural category, so one string for every count.
 */
const watched = (n: number) =>
  n > 0
    ? [f.plural(n, { other: `ดาวเทียม\u00a0${f.int(n)}\u00a0ดวง` }), 'เฝ้ามอง']
    : ['ไม่มีดาวเทียม', 'ที่เราติดตาม', 'เฝ้ามอง']

/** Where it was heading, 0 north … 7 northwest: each a whole phrase with ทิศ (§4.2) */
const COMPASS = [
  'ทิศเหนือ',
  'ทิศตะวันออกเฉียงเหนือ',
  'ทิศตะวันออก',
  'ทิศตะวันออกเฉียงใต้',
  'ทิศใต้',
  'ทิศตะวันตกเฉียงใต้',
  'ทิศตะวันตก',
  'ทิศตะวันตกเฉียงเหนือ',
]
/** « มุ่งหน้าไปทางทิศใต้», or nothing when the heading is unknown */
const moving = (heading?: number) =>
  heading !== undefined && COMPASS[heading] ? ` มุ่งหน้าไปทาง${COMPASS[heading]}` : ''
/** «อาทิตย์ 1 พ.ย. 2026 11:21 EST »: the description's dateline, then a space, which is the stop (§3.5) */
const dateline = (w?: CardWhen) => (w ? `${weekdayYear(w.ms, w.timeZone)} ${w.clock}\u00a0${w.zone} ` : '')

const th: CardMessages = {
  // ── The headline: one phrase a line, the place last and alone in the serif ────────────────────────────────────────

  headline: (satellites: number, place: string, _cut: boolean): Rich => [...watched(satellites), accent(place)],
  headlineBy: {
    imaged: (sat: SatName, place: string, _cut: boolean): Rich => [named(sat), 'เฝ้ามอง', accent(place)],
    likely: (sat: SatName, place: string, _cut: boolean): Rich => [named(sat), 'กวาดภาพผ่าน', accent(place)],
    // The verdict's own title: อาจ keeps it a possibility (§3.6).
    could: (sat: SatName, place: string, _cut: boolean): Rich => [named(sat), 'อาจหันมามอง', accent(place)],
    // เหนือ closes its line and the place opens the next: "over" with its noun right after it (§4.2).
    overhead: (sat: SatName, place: string, _cut: boolean): Rich => [named(sat), 'โคจรผ่านเหนือ', accent(place)],
  },
  // Thai opens on the time, so «สัปดาห์นี้» leads and the place still closes.
  headlineWeek: (satellites: number, place: string, _cut: boolean): Rich => [
    'สัปดาห์นี้',
    ...watched(satellites),
    accent(place),
  ],

  // ── The line under the headline ───────────────────────────────────────────────────────────────────────────────────

  // The results' second line (§3.3): the count closes the sentence, and «อย่างน้อย» stands between spaces, so the
  // line reads with and without it and may wrap there. The headline above already says the week.
  photos: (count: number, atLeast: boolean) =>
    count <= 0
      ? 'ไม่มีภาพเผยแพร่สู่สาธารณะ'
      : f.plural(count, {
          other: `มีภาพเผยแพร่สู่สาธารณะ${atLeast ? ' อย่างน้อย' : ''} ${f.int(count)}\u00a0ภาพ`,
        }),
  archiveDown: 'คลังภาพไม่ตอบกลับ ตอนนี้เราจึงนับภาพสาธารณะไม่ได้',
  archiveDownShort: 'คลังภาพไม่ตอบกลับ',
  // เห็น, not มอง: these say what the picture shows. «จุดนี้», not «จุดของคุณ»: a card is read by people who never
  // searched the place. ถูกเมฆบัง is the one natural ถูก passive (§2.2).
  cloud: {
    only: {
      sub: (_pct: number) => 'เมฆปกคลุม เห็นแต่เมฆ',
      chip: (p: number) => `เมฆปกคลุม · ${pct(p)}`,
      post: (_pct: number) => 'เห็นแต่เมฆ',
      desc: (p: number) => `เห็นแต่เมฆ (${pct(p)})`,
    },
    mostly: {
      sub: (p: number) => `ส่วนใหญ่เป็นเมฆ: ${pct(p)} ของภาพ`,
      chip: (p: number) => `เมฆมาก · ${pct(p)}`,
      post: (p: number) => `เห็นเมฆเป็นส่วนใหญ่ (${pct(p)})`,
      desc: (p: number) => `เห็นเมฆเป็นส่วนใหญ่ (${pct(p)})`,
    },
    spot: {
      sub: 'มีเมฆเหนือจุดนี้พอดี',
      chip: 'เมฆบังจุด',
      post: 'จุดนี้ถูกเมฆบัง',
      desc: 'จุดนี้ถูกเมฆบัง',
    },
  },

  // ── The top row ───────────────────────────────────────────────────────────────────────────────────────────────────

  // «อาทิตย์ 1 พ.ย. 2026 · 11:21 EST»: about 26 cells; the clock is tied to its zone (§6.6).
  stamp: (ms: number, timeZone: string, clock: string, zone: string) =>
    `${weekdayYear(ms, timeZone)} · ${clock}\u00a0${zone}`,
  // No weekday here: อาทิตย์ beside «7 วัน» would also read "week".
  weekTo: (ms: number, timeZone: string) => `7\u00a0วัน ถึง ${dayYear(ms, timeZone)}`,
  // The landing's kicker (§3.7).
  lastWeek: '7\u00a0วันล่าสุด',

  // ── Readouts (§7: about 12 cells) ─────────────────────────────────────────────────────────────────────────────────

  readout: {
    altitude: 'ความสูง',
    // «มุมเงย», the label; «ความสูง» is already the altitude's word (§4.1).
    elevation: 'มุมเงย',
    speed: 'ความเร็ว',
    // Never «นาเดียร์» (§4.1).
    offNadir: 'มุมเอียง',
    pixel: 'พิกเซล',
    mosaicPixel: 'พิกเซลโมเสก',
    closest: 'ใกล้ที่สุด',
  },
  // The results' lane words (§3.6), 7 cells at most in the 116 px column.
  lane: { imaged: 'ภาพ', likely: 'น่าจะมอง', could: 'อาจมอง', overhead: 'บนฟ้า' },
  // International symbols, never «กม.»: its full stop would read as a sentence end (§0).
  unit: { km: 'km', m: 'm', kmPerSecond: 'km/s' },
  decimal: (n: number, digits: number) => f.dec(n, digits),

  // ── Over the picture ──────────────────────────────────────────────────────────────────────────────────────────────

  pixelSize: (metres: number) =>
    metres >= 1000 ? `${f.int(metres / 1000)}\u00a0km` : `${metres < 1 ? f.dec(metres, 2) : f.int(metres)}\u00a0m`,
  distance: (n: number) => km(n),
  scale: (n: number) => (n >= 1 ? `${f.int(n)}\u00a0km` : `${f.int(n * 1000)}\u00a0m`),
  // «ทิศเหนืออยู่บน»: the plan's corner words (§7); a direction always with ทิศ.
  geometry: 'แผนผังการโคจรผ่าน · ทิศเหนืออยู่บน',
  // Each note is one or two clauses a space apart: a mono line of the plate that may wrap only there.
  note: {
    imageInApp: 'เปิดดูภาพได้ในแอป',
    imageUnavailable: 'ตอนนี้โหลดภาพไม่ได้',
    // «ไม่เปิดเผย» is "not public" of something kept back (§4.1), never «ส่วนตัว».
    commercial: 'คลังภาพเชิงพาณิชย์ ไม่เปิดเผย',
    inSwath: 'อยู่ในแนวกวาดภาพ ยังไม่มีภาพเผยแพร่',
    groundTrack: 'แนวโคจรบนพื้นโลกขณะใกล้ที่สุด',
  },
  // The gallery's own word for a picture on its way («กำลังรับภาพ»), so the preview and the panel say the same.
  acquiring: 'กำลังรับภาพ…',
  // The results' own sentence (§3.3). «ภาพ», not «ภาพถ่าย»: this shows when the week's count of every kind of image
  // is zero.
  noPublicPhoto: 'สัปดาห์นี้ไม่มีภาพเผยแพร่สู่สาธารณะ',
  noPhoto: 'ไม่มีภาพให้แสดง',
  look: {
    // The gallery's tags (§4.1).
    closest: 'ภาพใกล้ที่สุด',
    lastClear: 'ภาพไร้เมฆล่าสุด',
    clouded: 'เมฆปกคลุม',
    radar: 'เรดาร์',
  },
  lookDay: (ms: number, timeZone: string) => dayMonth(ms, timeZone),
  // A lone label (chips, the plan plate's callout); sentences say «ดาวเทียมดวงหนึ่ง» themselves.
  aSatellite: 'ดาวเทียมไม่ทราบชื่อ',
  // §7: beside the host in the 466 px row.
  invite: 'ติดตามทุกสถานที่บนโลก',

  // ── The default card ──────────────────────────────────────────────────────────────────────────────────────────────

  // The landing hero, line for line (§3.1): «คุณ» touches its verb, as Thai writes a verb and its object, and no full
  // stop closes it.
  hero: [['มีบางสิ่ง'], ['หมุนเวียน ', accent('เหนือคุณ')], ['สัปดาห์นี้']] as Rich[],
  // «เลือก» covers every way in (typing, a chip, a pin), as the sub line has it (§3.2).
  enterAnyPlace: 'เลือกสถานที่ใดก็ได้บนโลก',
  // Thai has no settled name for it: it keeps its Latin letters (§4.4).
  defaultPlace: 'Palm Jumeirah',
  // «ภาพถ่าย»: a Sentinel-2 optical picture (§0). The alt quotes the card's own two lines.
  defaultAlt:
    'ภาพถ่ายจริงจากดาวเทียม Sentinel-2 ของ Palm Jumeirah ในดูไบ ข้างข้อความ: มีบางสิ่งหมุนเวียนเหนือคุณสัปดาห์นี้ เลือกสถานที่ใดก็ได้บนโลก',

  // ── The share page ────────────────────────────────────────────────────────────────────────────────────────────────

  page: {
    // The hero in one line (§3.1).
    title: 'มีบางสิ่งหมุนเวียนเหนือคุณสัปดาห์นี้',
    // The landing's sub line, word for word (§3.2).
    description:
      'เลือกสถานที่ใดก็ได้บนโลก แล้วดูดาวเทียมทุกดวงที่โคจรผ่านเหนือที่นั่นใน 7\u00a0วันที่ผ่านมา พร้อมภาพจริงที่ดาวเทียมถ่ายไว้',
    // A heading, so a noun phrase and no question mark: "what watched <place> this week".
    placeTitle: (place: string) => `สิ่งที่หมุนเวียนเหนือ ${place} สัปดาห์นี้`,
    placeDescription: (place: string) =>
      `ดาวเทียมทุกดวงที่โคจรผ่านเหนือ ${place} ใน 7\u00a0วันที่ผ่านมา พร้อมภาพจริงที่ดาวเทียมถ่ายไว้ สัปดาห์นี้มีอะไรหมุนเวียนเหนือคุณบ้าง?`,
    opening: ['กำลังเปิด ', accent('Novus')] as Rich,
  },
  // «อาทิตย์ 1 พ.ย. 2026 11:21 EST Sentinel-2C โคจรผ่านเหนือ Waterloo ที่ความสูง 795 km มุ่งหน้าไปทางทิศใต้» (§3.5)
  // The dateline opens, so the verb follows the satellite's name at once and a name that ends in a number never runs
  // into a clock or a height (§3.4). Thai says "crossed" and "passed over" with the one verb โคจรผ่านเหนือ, and each
  // missing part (the moment, the height, the heading) drops its own clause.
  crossed: (o: PassFacts & { verdict: 'imaged' | 'likely' | 'overhead'; altitudeKm?: number }) =>
    `${dateline(o.when)}${subject(o.sat)}โคจรผ่านเหนือ ${o.place}${o.altitudeKm !== undefined ? ` ที่ความสูง ${km(o.altitudeKm)}` : ''}${moving(o.heading)}`,
  // The verdict's row verb, with โคจร: beside a satellite ผ่าน alone could read "via" (§9.1).
  withinView: (o: PassFacts) =>
    `${dateline(o.when)}${subject(o.sat)}โคจรผ่านในระยะมองเห็น ${o.place}${moving(o.heading)}`,
  // One hedge, อาจ; no subject, so no มัน (§1.3, §2.4).
  couldHave: 'อาจหันมามองที่นี่ ผู้ดำเนินการไม่เปิดเผยว่าได้หันมามองหรือไม่',
  // The part is named, since Thai has no "it" for a satellite (§3.4).
  straightDown: 'กล้องมองตรงลงมา',
  offNadir: (deg: number) => `กล้องมองเอียงจากแนวดิ่ง ${f.dec(deg, 1)}°`,
  cloudCover: (p: number) => `เมฆปกคลุมทั้งภาพ: ${pct(p)}`,
  // "Its swath": the camera's, named again after a sentence that opens on the place (§3.4).
  inSwath: (place: string) => `${place} อยู่ในแนวกวาดภาพของกล้อง`,
  // «มาจาก»: the name stands bare after it, a space between (§5.2); the nameless one closes up. «ภาพ»: the lead picture may be a mosaic or a radar image.
  bestFrom: {
    closest: (sat: SatName) => `ภาพใกล้ที่สุดมาจาก${from(sat)}`,
    lastClear: (sat: SatName) => `ภาพไร้เมฆล่าสุดมาจาก${from(sat)}`,
    first: (sat: SatName) => `ภาพแรกมาจาก${from(sat)}`,
  },
  question: 'สัปดาห์นี้มีอะไรหมุนเวียนเหนือคุณบ้าง?',
  cardAlt: {
    withPhoto: (sat: SatName) => `การ์ดแชร์ พร้อมภาพใกล้ที่สุดของสัปดาห์ จาก${from(sat)}`,
    plain: 'การ์ดแชร์',
  },
}

export default th
