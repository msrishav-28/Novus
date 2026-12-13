/**
 * Thai copy for the globe's own words (see docs/i18n/th.md §1.1, §3.7, §4.1, §4.2, §5.1, §6.3, §6.6, §7): the
 * satellite callouts, the capture line, the acquisition countdown, the dropped pin's card and the no-3D note.
 *
 * Why these words: the callouts are mono labels on the scene, and Thai has no capitals for CSS to set, so each is a
 * label by its wording: a short verb phrase or noun with no particle. One event gets one word: the moment of the
 * picture is «บันทึกภาพ» in the callout, the capture line and the countdown alike, the instrument's verb (English
 * "imaged", "acquired") and never the product verb «เฝ้ามอง», which belongs to the prose; it also holds for a radar
 * and a weather scan, where «ถ่ายภาพ» would say a camera. When it has happened it takes «แล้ว» (§1.1). Closest
 * approach is «ใกล้ที่สุด» (§4.1). Satellite names in these rows are bare, after the middle dot (§5.2). A clock is
 * tied to its zone and a number to its unit by the escaped no-break space (§6.6); units stay «km» and «m» (§6.3);
 * the altitude slot is handed back as the very part it was given (the frame loop finds it by identity).
 *
 * The pin is «หมุด», dropped: «ปักหมุด» (§4.1). "Over" a place is «เหนือ» followed at once by its noun («โคจรผ่าน
 * เหนือ [PLACE]», «เหนือจุดนี้»), so it is never read as north (§4.2); the place and the coordinates are inserted
 * bare with a plain space on each side (§5.1). What the reader does is «ดู» (§9.1: the reader views, a satellite
 * does not). The spoken lines are two clauses split by one space, no full stop. The no-name line must fit whole in
 * 156 px, so it is «ไม่มีชื่อสถานที่ใกล้เคียง» (17 cells against the English 21). The move hint says what to do
 * and what it is for in 22 cells, for a 320 px phone: «แตะ…ค้างไว้» is the phone's own phrase for press and hold.
 */
import type en from '../en/globe'
import { fmt } from '@shared/i18n/format'
import type { Part, Rich } from '@shared/i18n/parts'

const f = fmt('th')

const globe: typeof en = {
  // ── Satellite callouts ──
  noradName: (id: string) => `NORAD ${id}`,
  calloutMeta: (norad: Part, altitude: Part): Rich => ['NORAD ', norad, ' · ', altitude, '\u00a0km'],
  calloutMetaImaged: (norad: Part, altitude: Part, imaged: string): Rich => ['NORAD ', norad, ' · ', altitude, '\u00a0km', ' · ', imaged],
  calloutMetaCompact: (altitude: Part): Rich => ['· ', altitude, '\u00a0km'],
  imaged: (clock: string, zone: string) => `บันทึกภาพ ${clock}\u00a0${zone}`,
  imagedAbout: (clock: string, zone: string) => `บันทึกภาพ ≈ ${clock}\u00a0${zone}`,

  // ── The capture line ──
  acquired: (clock: string, zone: string, resolution: string) => `บันทึกภาพ ${clock}\u00a0${zone} · ${resolution}`,
  acquiredAbout: (clock: string, zone: string, resolution: string) => `บันทึกภาพ ≈ ${clock}\u00a0${zone} · ${resolution}`,
  resolutionM: (metres: number) => `${f.int(metres)}\u00a0m`,
  resolutionKm: (km: number) => `${f.int(km)}\u00a0km`,

  // ── The acquisition countdown ──
  acquisitionOf: (satellite: string) => `บันทึกภาพ · ${satellite}`,
  closestApproachOf: (satellite: string) => `ใกล้ที่สุด · ${satellite}`,
  acquiredNow: 'บันทึกภาพแล้ว',
  closestApproachNow: 'ใกล้ที่สุด',

  pin: {
    card: 'หมุดที่ปักไว้',
    naming: 'กำลังหาชื่อจุดนี้',
    noName: 'ไม่มีชื่อสถานที่ใกล้เคียง',
    // Both parts are data, mostly Latin: the comma and space the guide keeps between Latin items (§6.1).
    placeTitle: (name: string, area: string) => `${name}, ${area}`,
    searchAria: (place: string) => `ดูว่ามีอะไรโคจรผ่านเหนือ ${place}`,
    searchTitle: 'ค้นหาที่นี่ (Enter)',
    removeAria: 'ลบหมุด',
    removeTitle: 'ลบหมุด (Esc)',
    moveHint: 'แตะลูกโลกค้างไว้เพื่อย้ายหมุด',
    droppedAt: (coords: string) => `ปักหมุดแล้วที่ ${coords}`,
    droppedIn: (place: string) => `ปักหมุดแล้วที่ ${place} กด Enter หรือลูกศรเพื่อดูว่ามีอะไรโคจรผ่านเหนือจุดนี้`,
    droppedUnnamed: 'ปักหมุดแล้ว กด Enter หรือลูกศรเพื่อดูว่ามีอะไรโคจรผ่านเหนือจุดนี้',
  },

  noGl: {
    title: 'แสดงมุมมอง 3D ไม่ได้',
    reason: 'WebGL 2 ปิดอยู่ในเบราว์เซอร์นี้',
  },
}
export default globe
