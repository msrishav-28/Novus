/**
 * The ONE verdict vocabulary in Thai (see src/i18n/en/verdicts.ts for where each word shows; docs/i18n/th.md §3.6
 * gives every word here, and the engine's footnotes, About, the pass list and the share card quote these titles).
 *
 * Why these words:
 *  - The titles are bare verb phrases with the satellite as the implied subject, one voice for all four: «เฝ้ามอง»,
 *    «น่าจะเฝ้ามอง», «อาจหันมามอง», «ผ่านบนฟ้า». «เฝ้ามอง» is the product's verb and is never escalated («จับตามอง»,
 *    «สอดแนม») nor swapped for «ถ่ายภาพ» (§0, §8.1). Each hedge is one word, the one English has: «น่าจะ» (likely),
 *    «อาจ» (could). «มอง» (to look) is what a camera may have done; «เห็น» (to see) would claim a result (§3.6).
 *  - The lanes are short mono words, about 8 cells (§7): «ภาพ» (never «ภาพถ่าย»: the lane also holds radar images and
 *    daily mosaics, and «ภาพ» is the glossary's word for all of them), «น่าจะมอง», «อาจมอง», «บนฟ้า».
 *  - Every verdict counts passes with the one classifier «ครั้ง», and Thai has only CLDR's `other` (§5.3): «1 ครั้ง»,
 *    «31 ครั้ง». Never «รอบ» (a whole orbit) or «เที่ยว» (a trip).
 *  - `verb` is said alone after the satellite's name in a row's spoken summary, so each is a verb phrase that needs
 *    nothing before it: a Thai word, never a number, follows a name that may end in digits (§5.2).
 *  - The definitions write no full stop: a space is the stop (§6.1). The place is «สถานที่นี้»; "is published" is
 *    «เผยแพร่» with «มี…» / «ยังไม่มี…» instead of a «ถูก» passive (§2.2); the operator is «ผู้ดำเนินการ», who
 *    «ไม่เปิดเผย» (never «ส่วนตัว», §4.1); "your sky" is «ท้องฟ้าของคุณ» (§1.3).
 */
import type en from '../en/verdicts'
import { fmt } from '@shared/i18n/format'

const f = fmt('th')

/** «1 ครั้ง», «31 ครั้ง»: every verdict counts passes, and Thai has the one form */
const passes = (n: number) => f.plural(n, { other: 'ครั้ง' })

const verdicts: typeof en = {
  imaged: {
    title: 'เฝ้ามอง',
    // The lane holds radar images and daily mosaics too: «ภาพ», never «ภาพถ่าย» (English says Image; owner).
    short: 'ภาพ',
    unit: passes,
    definition: 'มีภาพจริงของสถานที่นี้อยู่ในคลังภาพสาธารณะ',
    verb: 'เฝ้ามอง',
  },
  likely: {
    title: 'น่าจะเฝ้ามอง',
    short: 'น่าจะมอง',
    unit: passes,
    // «แนวกวาดภาพ» is the glossary's swath; «กล้องแบบตายตัว» its fixed camera.
    definition: 'แนวกวาดภาพของกล้องแบบตายตัวครอบคลุมสถานที่นี้ ยังไม่มีภาพเผยแพร่',
    verb: 'กวาดภาพผ่าน',
  },
  could: {
    title: 'อาจหันมามอง',
    short: 'อาจมอง',
    unit: passes,
    // «ไม่เปิดเผย» twice on purpose: the camera that is not public, and what its operator keeps back (§2.4).
    definition: 'กล้องที่หันได้หรือกล้องที่ไม่เปิดเผยอยู่ในระยะ ผู้ดำเนินการไม่เปิดเผยว่าได้หันมามองหรือไม่',
    verb: 'ผ่านในระยะมองเห็น',
  },
  overhead: {
    title: 'ผ่านบนฟ้า',
    short: 'บนฟ้า',
    unit: passes,
    definition: 'เคลื่อนข้ามท้องฟ้าของคุณ ทั้งสถานีอวกาศและอย่างอื่นทั้งหมด',
    verb: 'ผ่านบนฟ้า',
  },
}

export default verdicts
