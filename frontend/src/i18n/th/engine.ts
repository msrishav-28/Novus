/**
 * Thai copy the report engine emits as MessageRefs (see docs/i18n/th.md §2.2, §3.3, §3.6, §3.7, §4.1, §5.3, §6.1):
 * the computing readout's rows and the footnotes about degraded data.
 *
 * Why these forms:
 *  - The rows are log lines (§3.7), each a bare verb and its object as the results' own rows are («คำนวณวงโคจร ·
 *    7 วัน»): no «กำลัง», which would add five cells to every row of a column that holds about forty, and no capitals
 *    to lose (Thai has none; CSS still uppercases the Latin names). A count is noun, number, classifier, the number
 *    tied to its classifier (§5.3): «วัตถุ 16,912 ชิ้น», «วงโคจร 403 วง», «ภาพ 12 ภาพ», «31 ครั้ง». NASA's weather
 *    mosaics are «โมเสกรายวัน», the product's own name for these pictures (§3.7 Products): with «อุตุนิยมวิทยา»
 *    the row and its counter ran past a phone's line.
 *  - The footnotes say what failed and what that means, as two short clauses split by one space: where English has a
 *    semicolon or a full stop Thai has the space, and the second clause carries «จึง» (§2.2, §6.1). No «ถูก» passive:
 *    the archive or the service is the subject, or the verb stands without one («เชื่อมต่อ…ไม่ได้»).
 *  - A verdict is quoted by its title in “…” (§3.6): a pass «นับเป็น “เฝ้ามอง”»; the passes NASA GIBS could not
 *    confirm are shown as «“น่าจะเฝ้ามอง”».
 *  - "VIIRS images the whole globe" is «ถ่ายภาพ»: the sentence is about taking pictures, not the product verb, and
 *    «กวาดภาพ» is the "likely" verdict's own word. After a sensor's or an archive's name comes a Thai word, never the
 *    count (§5.2): «ยืนยันภาพจาก VIIRS ล่าช้า 3 ภาพ».
 *  - "Could" and "may" stay «อาจ» (times «อาจคลาดเคลื่อน», images «อาจขาดไป»): nothing is claimed that English
 *    does not claim.
 */
import type en from '../en/engine'
import { fmt } from '@shared/i18n/format'

const f = fmt('th')

/** «16,912 ชิ้น», «7 วัน»: a number tied to its classifier (the noun, where there is one, goes before it) */
const count = (n: number, classifier: string) => f.plural(n, { other: `${f.int(n)}\u00a0${classifier}` })

/** «3 จาก 35 ภาพ»: how many of the week's weather pictures are missing */
const ofTotal = (missing: number, total: number) => `${f.int(missing)} จาก ${count(total, 'ภาพ')}`
/** The passes those pictures belong to: one pass or several */
const thosePasses = (n: number) => (n === 1 ? 'การโคจรผ่านครั้งนั้น' : 'การโคจรผ่านเหล่านั้น')

const engine: typeof en = {
  progress: {
    loadingCatalog: 'โหลดแค็ตตาล็อกวงโคจร',
    catalog: ({ objects }: { objects: number }) => `แค็ตตาล็อก · วัตถุ ${count(objects, 'ชิ้น')}`,
    propagateStart: ({ orbits, days }: { orbits: number; days: number }) => `คำนวณวงโคจร ${count(orbits, 'วง')} · ${count(days, 'วัน')}`,
    propagating: ({ done, total }: { done: number; total: number }) => `คำนวณวงโคจร · ${f.int(done)} / ${f.int(total)}`,
    searchingArchives: 'ค้นคลังภาพ Sentinel-2 + Landsat',
    matching: ({ scenes, passes }: { scenes: number; passes: number }) =>
      `จับคู่ภาพ ${count(scenes, 'ภาพ')}กับการโคจรผ่าน ${count(passes, 'ครั้ง')}`,
    verifyingWeatherStart: 'ตรวจสอบโมเสกรายวันของ NASA',
    verifyingWeather: ({ settled, total }: { settled: number; total: number }) =>
      `ตรวจสอบโมเสกรายวันของ NASA · ${f.int(settled)} / ${f.int(total)}`,
    done: ({ passes, images }: { passes: number; images: number }) => `โคจรผ่าน ${count(passes, 'ครั้ง')} · ภาพ ${count(images, 'ภาพ')}`,
  },

  note: {
    archiveSlow: 'คลังภาพ Sentinel-2 และ Landsat ตอบกลับช้าเกินไป การโคจรผ่านจึงแสดงจากเรขาคณิตของวงโคจรเท่านั้น',
    archiveDown: 'เชื่อมต่อคลังภาพ Sentinel-2 และ Landsat ไม่ได้ การโคจรผ่านจึงแสดงจากเรขาคณิตของวงโคจรเท่านั้น',
    // «ภาพย่อ»: the software word for a thumbnail; the crop is the picture cut to the place.
    sentinel2Thumbnails: 'รายการภาพ Sentinel-2 มาจาก Earth Search บางภาพแสดงเป็นภาพย่อของทั้งภาพ ไม่ใช่ภาพที่ตัดเฉพาะสถานที่นี้',
    sentinel2EarthSearch: 'รายการภาพ Sentinel-2 มาจาก Earth Search (การค้นหาของ Planetary Computer ใช้ไม่ได้)',
    // Terse, like the English log line.
    sentinel2Down: 'เชื่อมต่อคลังภาพ Sentinel-2 ไม่ได้ ภาพจาก Sentinel-2 อาจขาดไป',
    landsatDown: 'เชื่อมต่อคลังภาพ Landsat ไม่ได้ ภาพจาก Landsat อาจขาดไป',
    openOcean: 'จุดนี้อยู่นอกแผนการถ่ายภาพของ Sentinel-2 (กลางมหาสมุทร)',
    // Always 3 or more.
    elementsOld: ({ days }: { days: number }) =>
      `องค์ประกอบวงโคจรมีอายุ ${count(days, 'วัน')} เวลาโคจรผ่านจึงอาจคลาดเคลื่อนไม่กี่นาที`,
    elementsNewer: 'การโคจรผ่านเหล่านี้คำนวณย้อนจากองค์ประกอบวงโคจรที่ใหม่กว่า เวลาจึงอาจคลาดเคลื่อนไม่กี่นาที',
    // English's "one" is still «1 ภาพ» (§5.3); the count closes its clause, after a Thai word.
    gibsUnconfirmed: ({ n }: { n: number }) =>
      `NASA GIBS ยืนยันภาพจาก VIIRS ล่าช้า ${count(n, 'ภาพ')} VIIRS ถ่ายภาพทั้งโลกทุกวัน ${thosePasses(n)}จึงนับเป็น “เฝ้ามอง”`,
    gibsSlowAll: 'NASA GIBS ไม่ตอบกลับทันเวลา จึงไม่แสดงภาพจากดาวเทียมอุตุนิยมวิทยา',
    gibsSlowSome: ({ missing, total }: { missing: number; total: number }) =>
      `NASA GIBS ส่งภาพจากดาวเทียมอุตุนิยมวิทยาไม่ทันเวลา ${ofTotal(missing, total)} ${thosePasses(missing)}จึงแสดงเป็น “น่าจะเฝ้ามอง”`,
    gibsDownAll: 'เชื่อมต่อ NASA GIBS ไม่ได้ จึงไม่แสดงภาพจากดาวเทียมอุตุนิยมวิทยา',
    gibsDownSome: ({ missing, total }: { missing: number; total: number }) =>
      `NASA GIBS ส่งภาพจากดาวเทียมอุตุนิยมวิทยาไม่สำเร็จ ${ofTotal(missing, total)} ${thosePasses(missing)}จึงแสดงเป็น “น่าจะเฝ้ามอง”`,
  },
}
export default engine
