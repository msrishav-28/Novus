/**
 * Thai copy for the share sheet, the post text it prefills and the PNG's file name (see docs/i18n/th.md §1.1, §3.4,
 * §3.5 "Share page and post", §5 and §7). The card and the share page speak from api/_lib/i18n/card/th.ts.
 *
 * Why it is built this way:
 *  - Buttons are a bare verb, or verb and object (แชร์, คัดลอกลิงก์, บันทึก PNG): never กรุณา, never กด, never a
 *    nominalised การ… (§0). A running state is กำลัง… with «…», a finished one …แล้ว (§1.1). Three buttons share a
 *    phone's row, about 12 cells each: the longest here, คัดลอกลิงก์, is 8.
 *  - What the sheet makes is a picture of the card, and Thai has the one word ภาพ for it and for what a satellite
 *    took, so the buttons say ภาพ too (never รูป, §0).
 *  - The post opens with a dateline («วันอาทิตย์ที่ 1 พฤศจิกายน เวลา 11:21 ตามเวลาท้องถิ่น»): the time phrase opens a
 *    Thai sentence and makes the space before the next one read as a stop (§2.2, §3.4). The day is Intl's long form,
 *    which carries วัน…ที่ (a post is prose, and a bare อาทิตย์ is also "week" and "sun"); ตามเวลาท้องถิ่น is the
 *    English "local", and it puts a Thai word between the clock and a satellite's name.
 *  - The sentence after it is the card headline's frame (§3.5, §3.6): the satellite bare as the subject, its verb at
 *    once (a name often ends in a number), the place bare after the verb or after เหนือ, then the height on our own
 *    word (จากความสูง for a look, ที่ความสูง for a pass).
 *  - The pixel's size trails the last sentence (ความละเอียด 10 m ต่อพิกเซล), so it never stands against the height's
 *    number and the sentence reads with and without it.
 *  - "The spot" is จุดนี้, not จุดของคุณ: the post is read by people who never searched the place.
 *  - `could` ends on the card's own sentence (`couldHave`), so the post and the share page never drift apart.
 *  - No full stop, no comma between clauses (§6.1); numbers through fmt('th'), each tied to its unit by an escaped
 *    no-break space. File names stay lowercase ASCII: they travel through every app and file system.
 */
import type en from '../en/share'
import type { PostWhen } from '../en/share'
import { fmt } from '@shared/i18n/format'
import { formatDate } from '@shared/i18n/dates'
import card from '@shared/i18n/card/th'

const f = fmt('th')

const LONG_DAY: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }

/** «795 km», «35,786 km»: the satellite's altitude, whole kilometres */
const km = (altitudeKm: number) => `${f.int(altitudeKm)}\u00a0km`
/** «10 m», «2 km»: a pixel's size, whole metres, or whole kilometres from 1,000 m */
const pixel = (m: number) => (m >= 1000 ? `${f.int(m / 1000)}\u00a0km` : `${f.int(m)}\u00a0m`)
/** «วันอาทิตย์ที่ 1 พฤศจิกายน เวลา 11:21 ตามเวลาท้องถิ่น»: the post's dateline; a space after it is the stop */
const dateline = (w: PostWhen) => `${formatDate('th', w.ms, w.timeZone, LONG_DAY)} เวลา ${w.clock} ตามเวลาท้องถิ่น`

const share: typeof en = {
  // ── The sheet ─────────────────────────────────────────────────────────────────────────────────────────────────────
  // «ครั้งนี้» / «นี้» are English's "this": the pass, image or week on screen (§1.1).
  titlePass: 'แชร์การโคจรผ่านครั้งนี้',
  titleImage: 'แชร์ภาพนี้',
  titleWeek: 'แชร์สัปดาห์นี้',
  close: 'ปิด',
  closeTitle: 'ปิด (Esc)',

  // ── Buttons ───────────────────────────────────────────────────────────────────────────────────────────────────────
  shareImage: 'แชร์ภาพ',
  preparingImage: 'กำลังเตรียมภาพ…',
  share: 'แชร์',
  // 8 cells: the phone's row of three holds the object too, so both sizes say the same.
  copyLink: 'คัดลอกลิงก์',
  copyLinkDesktop: 'คัดลอกลิงก์',
  copied: 'คัดลอกแล้ว',
  // «ลง» is where a post goes in Thai (โพสต์ลงเฟซบุ๊ก); X keeps its name.
  postToX: 'โพสต์ลง X',
  copyImage: 'คัดลอกภาพ',
  savePng: 'บันทึก PNG',
  tryAgain: 'ลองอีกครั้ง',

  // ── The link and the post preview ─────────────────────────────────────────────────────────────────────────────────
  linkLabel: 'ลิงก์',
  // What happened, no apology (§1.1).
  directLink: 'ลิงก์ตรง: ตอนนี้สร้างลิงก์สั้นไม่ได้',
  creatingLink: 'กำลังสร้างลิงก์…',
  linkLater: 'สร้างเมื่อคุณแชร์',
  postLabel: 'โพสต์',
  // Two clauses, a space and «แต่» between them (§2.3). English's "here" is this browser: «ที่นี่» is the searched
  // place on every other screen (§1.3).
  renderFailed: 'วาดการ์ดในเบราว์เซอร์นี้ไม่ได้ แต่ลิงก์ยังใช้ได้',

  // ── The post ──────────────────────────────────────────────────────────────────────────────────────────────────────
  post: {
    // «ภาพจริง» is "actual" (§3.2).
    imaged: (sat: string, place: string, altitudeKm: number, w: PostWhen, pixelM?: number) =>
      `${dateline(w)} ${sat} เฝ้ามอง ${place} จากความสูง ${km(altitudeKm)} นี่คือภาพจริง${pixelM !== undefined ? ` ความละเอียด ${pixel(pixelM)} ต่อพิกเซล` : ''}`,
    // `cloud` is the card's own sentence («เห็นแต่เมฆ», «จุดนี้ถูกเมฆบัง»).
    clouded: (sat: string, place: string, altitudeKm: number, w: PostWhen, cloud: string) =>
      `${dateline(w)} ${sat} เฝ้ามอง ${place} จากความสูง ${km(altitudeKm)} ${cloud}`,
    // The second sentence names the part, since the first one's subject was the satellite (§3.4).
    likely: (sat: string, place: string, altitudeKm: number, w: PostWhen) =>
      `${dateline(w)} ${sat} กวาดภาพผ่าน ${place} จากความสูง ${km(altitudeKm)} แนวกวาดภาพของกล้องครอบคลุมจุดนี้`,
    could: (sat: string, place: string, w: PostWhen) =>
      `${dateline(w)} ${sat} โคจรผ่านในระยะมองเห็น ${place} ${card.couldHave}`,
    overhead: (sat: string, place: string, altitudeKm: number, w: PostWhen) =>
      `${dateline(w)} ${sat} โคจรผ่านเหนือ ${place} ที่ความสูง ${km(altitudeKm)}`,
  },
  // The hero's words with «เช่นกัน» for "too" (§3.5).
  hookWatched: 'สัปดาห์นี้มีบางสิ่งเฝ้ามองคุณเช่นกัน',
  // «เหนือศีรษะคุณ»: here the reader is the place (§4.1).
  hookPassed: 'สัปดาห์นี้มีอะไรผ่านเหนือศีรษะคุณบ้าง?',
  // «via» is what Thai posts on X write too; «ผ่าน» beside a satellite's post would read as a pass (§9.1).
  credit: (handle: string) => `via ${handle}`,

  // ── File names (lowercase ASCII, as English) ──────────────────────────────────────────────────────────────────────
  pngName: (sat: string, place: string, day: string) => `watched-${sat}-${place}-${day}.png`,
  weekPngName: (place: string, day: string) => `watched-${place}-week-${day}.png`,
}

export default share
