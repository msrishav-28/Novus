/**
 * Thai copy for the HUD, the instrument chrome in the four corners (src/ui/hud; see docs/i18n/th.md §1.1, §3.7, §4.1,
 * §4.2, §5.3, §5.4, §6.5, §6.6, §7, §9.1).
 *
 * Why these forms: every corner line is a mono readout on one nowrap line, and on a 375 px phone the top corners
 * nearly touch. Thai has no capitals, so a label is a label by its wording: a noun phrase with no verb and no
 * particle. The About link is the guide's «เกี่ยวกับ» (six cells against the English fourteen), which pays for the
 * sun line: it must be «ดวงอาทิตย์», never the shorter «อาทิตย์» (also Sunday and a week, §9.1). The coordinates
 * after it stay exactly as they arrive, with their international letters (§4.2). The replay's clock is «ขณะนั้น»,
 * the moment the globe shows, set against the results' «ตอนนี้»: «ฉาก» is a scene on a stage. The sub-solar point
 * is «จุดใต้ดวงอาทิตย์», the astronomy term; «ใต้» followed at once by its noun is "under", never south (§4.2).
 *
 * A count is noun, number, classifier, the number tied to its classifier (§5.3): «วัตถุ 16,893 ชิ้น» (the catalog
 * holds satellites and debris alike, so the noun is «วัตถุ» and its classifier «ชิ้น», not «ดวง»), and zero is its
 * own words. What is done takes «เมื่อ» and its stamp («โหลดเมื่อ …»); what runs is «กำลัง…» (§1.1). The catalog's
 * age is Intl's short relative form, the one the rows use everywhere («42 นาทีที่แล้ว», «5 ชม. ที่แล้ว», §5.4),
 * and under a minute the 'time' namespace's own «เมื่อสักครู่»: a «<1» set against a Thai phrase («<1 นาทีที่แล้ว»)
 * is read symbol by symbol, and one age must not be said two ways on one screen. When stale, «ข้อมูลเก่า» comes
 * before a middle dot: Thai puts no comma between two phrases, and a bare «เก่า 3 วันที่แล้ว» would read as "went
 * stale three days ago". GMST has no Thai acronym, so it stays, like the ISO stamps, GitHub and the brand.
 */
import type en from '../en/hud'
import { relativeFormat } from '@shared/i18n/dates'
import { fmt } from '@shared/i18n/format'
import { num, type Rich } from '@shared/i18n/parts'
import type { AgeUnit } from '@/ui/hud/readouts'

const f = fmt('th')

/** «42 นาทีที่แล้ว», «5 ชม. ที่แล้ว», «3 วันที่แล้ว»: Intl's short form, the number tied to its unit. */
const ago = (n: number, unit: 'minute' | 'hour' | 'day') =>
  relativeFormat('th', 'short').format(-n, unit).replace(/(\d) /g, '$1\u00a0')

/** The catalog's compact age: «เมื่อสักครู่», «42 นาทีที่แล้ว», «5 ชม. ที่แล้ว», «3 วันที่แล้ว». */
function age(unit: AgeUnit, n: number): string {
  if (unit === 'underMinute') return 'เมื่อสักครู่'
  return ago(n, unit)
}

const hud: typeof en = {
  about: 'เกี่ยวกับ',
  sourceLink: 'โอเพนซอร์ส',
  sourceLinkLabel: 'โอเพนซอร์ส: โค้ดบน GitHub',
  home: 'Novus หน้าแรก',
  regionTime: 'เวลา',
  regionCatalog: 'แค็ตตาล็อกวงโคจร',
  regionSun: 'ดวงอาทิตย์',

  scene: 'ขณะนั้น',
  sun: (lat: string, lon: string) => `ดวงอาทิตย์ ${lat} ${lon}`,
  subsolar: 'จุดใต้ดวงอาทิตย์',
  gmst: (time: string) => `GMST ${time}`,

  objects: (n: number) => (n === 0 ? 'ไม่มีวัตถุ' : f.plural(n, { other: `วัตถุ ${f.int(n)}\u00a0ชิ้น` })),
  objectsPending: (count: string): Rich => ['วัตถุ ', num(count), '\u00a0ชิ้น'],
  catalog: 'แค็ตตาล็อก',
  fetched: (stamp: string) => `โหลดเมื่อ ${stamp}`,
  catalogAge: (unit: AgeUnit, n: number, stale: boolean) => `${stale ? 'ข้อมูลเก่า · ' : ''}${age(unit, n)}`,
  catalogUnavailable: 'ใช้แค็ตตาล็อกไม่ได้',
  catalogLoading: 'กำลังโหลดแค็ตตาล็อก',
}
export default hud
