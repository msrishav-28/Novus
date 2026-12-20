/**
 * Thai copy for one pass's paragraph (see src/i18n/en/pass.ts; docs/i18n/th.md §3.4 holds the frames, §4.2 the
 * compass, §5.1 to §5.3 the slots): the sentences under a pass's picture or plan, and the bearings of its readouts.
 *
 * Why it is built this way:
 *  - **The clock opens every crossing and the verb follows the name** (§3.4). Satellite names end in numbers
 *    (Landsat 9, GOES-19): a clock or a height straight after one reads as one run of digits. «เวลา [TIME]» at the
 *    head also makes the space before it read as the stop, which Thai needs because it writes no full stop (§6.1).
 *    "At about" is «ราว [TIME]».
 *  - **No full stop, no comma between clauses**: a sentence ends where the string ends, a clause at one plain space.
 *  - **Names are inserted bare, a plain space on each side** (§5.1, §5.2): no class noun before a satellite (the ISS
 *    is a station) or a place (it may be a sea). English's `placeInProse` has no Thai counterpart.
 *  - **«เหนือ» is "over" and "north"** (rule 3): "over" is «เหนือ» followed at once by its noun («เหนือจุดของคุณ»,
 *    «เหนือเส้นศูนย์สูตร»), and every direction is a whole phrase from one table that already carries «ทิศ», after
 *    «ไปทาง» (where it moved, how far off it was) or «ทาง» (where in your sky it stood). Thai says a direction the
 *    same way in all three, so one table serves.
 *  - **No «มัน» for the satellite** (§1.3): after a sentence whose subject is the satellite the next ones drop the
 *    subject or name the part («กล้อง», «เรดาร์», «ผู้ดำเนินการ»); a station is «สถานี».
 *  - **Nothing claims more than English** (§8.1): every "could" is one «อาจ», "would have" is «น่าจะ», "almost
 *    certainly" «แทบจะแน่นอน»; «มอง» (looked) is never «เห็น» (saw), except where English itself says the imager saw
 *    your clouds. What a camera or a radar does to a place is «บันทึกภาพ» (records), the product verb «เฝ้ามอง»
 *    only where English says "watched".
 *  - A unit sits inside its number part, so it is set with it (`num('786', 'km')`); units are the international
 *    symbols (§6.3), minutes the word «นาที». A count written inside a plain string ties its number to its unit
 *    with the escape for a no-break space (§6.6).
 *  - The readouts' 16 bearings keep the international letters (N, SSW), like the coordinates beside them (§4.2).
 */
import type en from '../en/pass'
import type { Offset } from '../en/pass'
import { fmt } from '@shared/i18n/format'
import { num, type Part, type Rich } from '@shared/i18n/parts'
import type { Compass8 } from '@/ui/results/lib/copy'

const f = fmt('th')

/** The whole phrase after «ไปทาง» / «ทาง»: a direction never stands without «ทิศ» (docs/i18n/th.md §4.2) */
const DIR: Record<Compass8, string> = {
  n: 'ทิศเหนือ',
  ne: 'ทิศตะวันออกเฉียงเหนือ',
  e: 'ทิศตะวันออก',
  se: 'ทิศตะวันออกเฉียงใต้',
  s: 'ทิศใต้',
  sw: 'ทิศตะวันตกเฉียงใต้',
  w: 'ทิศตะวันตก',
  nw: 'ทิศตะวันตกเฉียงเหนือ',
}

const km = (n: number) => num(f.int(n), 'km')
/** «10 นาที»: a cadence, its unit set like a number's */
const minutes = (n: number) => num(f.int(n), f.plural(n, { other: 'นาที' }))
const clock = (time: string, zone: string) => num(time, zone)

/**
 * «เวลา 16:14:21 UTC Sentinel-2C โคจรผ่านเหนือจุดของคุณพอดี ที่ความสูง 786 km» / «… โคจรผ่านที่ความสูง 786 km
 * ห่างจากจุดของคุณ 61 km ไปทางทิศตะวันตก»: the clause the watched and likely sentences share (§3.4)
 */
const crossedAt = (sat: string, altKm: number, time: string, zone: string, offset?: Offset): Part[] => [
  'เวลา ',
  clock(time, zone),
  offset ? ` ${sat} โคจรผ่านที่ความสูง ` : ` ${sat} โคจรผ่านเหนือจุดของคุณพอดี ที่ความสูง `,
  km(altKm),
  ...(offset ? [' ห่างจากจุดของคุณ ', km(offset.km), ` ไปทาง${DIR[offset.dir]}`] : []),
]

const pass: typeof en = {
  compass16: {
    n: 'N',
    nne: 'NNE',
    ne: 'NE',
    ene: 'ENE',
    e: 'E',
    ese: 'ESE',
    se: 'SE',
    sse: 'SSE',
    s: 'S',
    ssw: 'SSW',
    sw: 'SW',
    wsw: 'WSW',
    w: 'W',
    wnw: 'WNW',
    nw: 'NW',
    nnw: 'NNW',
  },

  // ── a geostationary scan ─────────────────────────────────────────────────────────────────
  geo: {
    /**
     * The guide's frame (§3.4), one sentence: the name, then «ไม่ได้โคจรผ่าน» at once. No seat: «ตรงลองจิจูด …»
     * drops; no cadence: the sentence ends at «ใต้ดาวเทียม» («ใต้» + its noun: under, never south)
     */
    sits: (o: { sat: string; altKm: number; seat?: string; cadenceMin?: number }): Rich => [
      `${o.sat} ไม่ได้โคจรผ่าน แต่ลอยนิ่งเหนือเส้นศูนย์สูตรที่ความสูง `,
      km(o.altKm),
      `${o.seat !== undefined ? ` ตรงลองจิจูด ${o.seat}` : ''} และกวาดภาพโลกทั้งซีกที่อยู่ใต้ดาวเทียม`,
      ...(o.cadenceMin ? ['ทุก ', minutes(o.cadenceMin)] : []),
    ],
    /**
     * The scan's line is «เส้นกวาด» (the swath is «แนวกวาดภาพ») and "this scan" the geometry readout's «การกวาดภาพ
     * ครั้งนี้»; the place bare after the verb, a space each side
     */
    reached: (o: { place: string; time: string; zone: string; heading: Compass8 }): Rich => [
      'ราว ',
      clock(o.time, o.zone),
      ` เส้นกวาดของการกวาดภาพครั้งนี้มาถึง ${o.place} ขณะเคลื่อนไปทาง${DIR[o.heading]}`,
    ],
    infrared: 'ที่นี่มืดอยู่ ภาพนี้จึงเป็นภาพอินฟราเรด: แสดงยอดเมฆตามอุณหภูมิ ยิ่งเย็นยิ่งสว่าง',
  },

  // ── a pass with a picture («เฝ้ามอง») ────────────────────────────────────────────────────
  crossed: (o: { sat: string; altKm: number; offset?: Offset; time: string; zone: string; heading: Compass8; speedKmS: number }): Rich => [
    ...crossedAt(o.sat, o.altKm, o.time, o.zone, o.offset),
    ` มุ่งหน้าไปทาง${DIR[o.heading]}ด้วยความเร็ว `,
    num(f.dec(o.speedKmS, 2), 'km/s'),
  ],
  /** An imager is «กล้อง», as the guide's «กล้องอุตุนิยมวิทยา»; the sensor's name follows it, then a Thai verb */
  mosaic: (o: { sensor: string; place: string; gsdM: number }): Rich => [
    `กล้อง ${o.sensor} กวาดภาพ ${o.place} ลงในโมเสกรายวันสีจริงของ NASA ที่ความละเอียด `,
    num(f.int(o.gsdM), 'm'),
    ' ต่อพิกเซล',
  ],
  /** «บันทึกภาพ», not «ถ่ายภาพ»: a radar image is not a photograph */
  radarImaged: (o: { deg: number; place: string; gsdM: number; dark: boolean }): Rich => [
    'เรดาร์มองเอียงไปด้านข้าง ',
    num(f.dec(o.deg, 1), '°'),
    ` และบันทึกภาพ ${o.place} ที่ความละเอียด `,
    num(f.int(o.gsdM), 'm'),
    o.dark ? ' ต่อพิกเซล ในความมืด' : ' ต่อพิกเซล',
  ],
  lookingDown: 'กล้องมองตรงลงมา',
  lookingOff: (deg: number): Rich => ['กล้องมองเอียงจากแนวดิ่ง ', num(f.dec(deg, 1), '°')],
  cloudCover: (pct: number): Rich => ['เมฆปกคลุมทั้งภาพ: ', num(f.int(pct), '%')],

  // ── «น่าจะเฝ้ามอง» ───────────────────────────────────────────────────────────────────────
  likely: {
    /** The swath clause names the place as «สถานที่นี้»: «จุดของคุณ» was just said by the overhead form */
    crossed: (o: { sat: string; altKm: number; offset?: Offset; time: string; zone: string; swathKm?: number }): Rich => [
      ...crossedAt(o.sat, o.altKm, o.time, o.zone, o.offset),
      ...(o.swathKm ? [' สถานที่นี้อยู่ในแนวกวาดภาพกว้าง ', km(o.swathKm)] : []),
    ],
    /** "Would have" is the likely verdict's own hedge, «น่าจะ»; notYet's is «แทบจะแน่นอน» (§2.1) */
    archiveFailed: 'ตอนนั้นเป็นกลางวัน กล้องจึงน่าจะบันทึกภาพจุดนี้ไว้ ตอนนี้ค้นคลังภาพไม่ได้',
    noScene: 'ไม่มีภาพจากการโคจรผ่านครั้งนี้ Sentinel-2 บันทึกภาพเฉพาะแผ่นดินและน่านน้ำชายฝั่ง และอาจไม่ได้กำหนดให้บันทึกจุดนี้',
    notYet:
      'ตอนนั้นเป็นกลางวัน จึงแทบจะแน่นอนว่ากล้องบันทึกภาพจุดนี้ไว้ ' +
      'ยังไม่มีภาพจากการโคจรผ่านครั้งนี้เผยแพร่ คลังภาพอาจล่าช้า 1\u00a0วันหรือนานกว่านั้น',
    dark: 'ที่นี่มืดอยู่ กล้องอุตุนิยมวิทยายังกวาดภาพตอนกลางคืนด้วยอินฟราเรด จึงเห็นเมฆของคุณ ไม่ใช่ถนนของคุณ',
    // The verb and its «ไม่ได้» stay together at the head: what could not be confirmed follows «ว่า».
    mosaicUnconfirmed: 'ยืนยันไม่ได้ว่าโมเสกรายวันของ NASA จากการโคจรผ่านครั้งนี้มีภาพจุดของคุณ',
    notPublished: 'ภาพจากดาวเทียมดวงนี้ใช้ในการพยากรณ์อากาศ ไม่ได้เผยแพร่เป็นภาพที่เรานำมาแสดงได้',
  },

  // ── «อาจหันมามอง» ────────────────────────────────────────────────────────────────────────
  could: {
    /** The verdict's own verb («ผ่านในระยะมองเห็น») with «โคจร», as beside any satellite (§9.1 «ผ่าน») */
    withinView: (o: { sat: string; time: string; zone: string; offset?: Offset }): Rich => [
      'เวลา ',
      clock(o.time, o.zone),
      ` ${o.sat} โคจรผ่านในระยะมองเห็น`,
      ...(o.offset ? [' ห่างจากจุดของคุณ ', km(o.offset.km), ` ไปทาง${DIR[o.offset.dir]}`] : [' เหนือจุดของคุณพอดี']),
    ],
    /** The guide's frame: the place opens the sentence as its subject (§5.1) */
    insideSwath: (o: { place: string; swathKm: number }): Rich => [
      `${o.place} อยู่ในแนวกวาดภาพกว้าง `,
      km(o.swathKm),
      ' ผู้ดำเนินการไม่เปิดเผยว่าถ่ายภาพที่ใด เราจึงไม่อาจรู้ได้',
    ],
    /** The subject is dropped after «เรดาร์…»; "mapped" is «บันทึกภาพ», as radarImaged */
    radar: (o: { place: string; deg?: number; openArchive: boolean }): Rich => [
      `เรดาร์มองทะลุเมฆและความมืด อาจบันทึกภาพ ${o.place} ได้`,
      ...(o.deg === undefined ? [] : ['โดยเอียงไปด้านข้าง ', num(f.dec(o.deg, 1), '°')]),
      o.openArchive ? ' เราไม่พบภาพที่เผยแพร่จากการโคจรผ่านครั้งนี้' : ' เราไม่อาจรู้ได้ว่าได้บันทึกหรือไม่',
    ],
    /**
     * The guide's frame (§3.4), which names the place as «สถานที่นี้»: the label is not inserted, so nothing stands
     * between «เฝ้ามอง» and «ได้โดย…»
     */
    camera: (o: { place: string; deg?: number }): Rich => [
      ...(o.deg === undefined
        ? ['อาจเฝ้ามองสถานที่นี้ได้โดยมองตรงลงมา']
        : ['อาจเฝ้ามองสถานที่นี้ได้โดยเอียงจากแนวดิ่ง ', num(f.dec(o.deg, 1), '°')]),
      ' เราไม่อาจรู้ได้ว่าได้มองหรือไม่',
    ],
  },

  // ── «ผ่านบนฟ้า» ──────────────────────────────────────────────────────────────────────────
  /**
   * The guide's frame; near the zenith a direction means nothing, so «เกือบตรงเหนือศีรษะคุณ» takes its place (the
   * reader is the place here: it is their sky, §4.1)
   */
  overhead: (o: { sat: string; altKm: number; time: string; zone: string; elevationDeg: number; toward?: Compass8 }): Rich => [
    'เวลา ',
    clock(o.time, o.zone),
    ` ${o.sat} โคจรผ่านที่ความสูง `,
    km(o.altKm),
    o.toward === undefined ? ' เกือบตรงเหนือศีรษะคุณ สูงจากขอบฟ้า ' : ` ทาง${DIR[o.toward]}ของคุณ สูงจากขอบฟ้า `,
    num(f.int(o.elevationDeg), '°'),
  ],
  darkStation: 'ที่ที่คุณอยู่มืดแล้ว หากสถานียังรับแสงอาทิตย์ สถานีจะเป็นจุดสว่างนิ่งที่เคลื่อนข้ามท้องฟ้าของคุณ',
}
export default pass
