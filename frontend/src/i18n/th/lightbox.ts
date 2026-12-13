/**
 * Thai copy for the photo viewer (see docs/i18n/th.md §0, §3.7, §4.1, §5.3, §6.3, §7): its top bar, the chips on the
 * photo, the metadata under it, its Replay and Share buttons and the filmstrip.
 *
 * Why these words: the viewer shows every kind of picture (radar and mosaics too), so it says «ภาพ», as the gallery
 * does, and the words a photo carries everywhere are the gallery's («ภาพใกล้ที่สุด», «เมฆปกคลุม», «เมฆมาก»,
 * «ไร้เมฆ»), so the panel and the viewer never disagree. The time-lapse is «ไทม์แลปส์», the feature's name, and its
 * button's accessible name is that name and the line under it (§3.7). Buttons are a bare verb or verb and object
 * («แชร์», «เล่นซ้ำ», «ปิด»). Zoom is «ซูมเข้า» / «ซูมออก», the pair every Thai phone and map says, which leaves
 * «ขยาย» to the gallery's expand. A position is «ภาพที่ 3 จาก 12 ภาพ» (§5.3), each number tied to the word it counts
 * by a no-break space; why the cover leads follows after a space, the only stop Thai writes. The zoom readout goes
 * through fmt('th'). A clouded picture is «เมฆมาก» only when its percentage says so (70% and more); one that is
 * clouded because cloud sits on the place says «เมฆบังจุด», whatever the scene's percentage. In the pan tooltip the
 * band's size stands before «ของ Landsat», so no number follows the satellite's name; "pan" stays in the product
 * line: it is the band's code, like "C2 L2" beside it.
 */
import type en from '../en/lightbox'
import { fmt } from '@shared/i18n/format'

const f = fmt('th')

const lightbox: typeof en = {
  dialogLabel: 'ภาพ',
  spokenPosition: (k: number, n: number, lead?: 'closest' | 'clouded') =>
    `ภาพที่\u00a0${f.int(k)} จาก ${f.int(n)}\u00a0ภาพ${lead === 'closest' ? ' ภาพใกล้ที่สุด' : lead === 'clouded' ? ' เมฆปกคลุม' : ''}`,
  spokenLastClear: 'ภาพไร้เมฆล่าสุด จากก่อนสัปดาห์นี้',
  timelapseLabel: 'ไทม์แลปส์: สถานที่นี้ในแต่ละปี',
  timelapse: 'ไทม์แลปส์',
  zoomOut: 'ซูมออก',
  zoomOutTitle: 'ซูมออก (−)',
  zoomIn: 'ซูมเข้า',
  zoomInTitle: 'ซูมเข้า (+)',
  zoom: (k: number) => `${f.dec(k, 1)}×`,
  close: 'ปิดหน้าดูภาพ',
  closeTitle: 'ปิด (Esc)',
  // `pixel` arrives written («10 m»): «10 m / พิกเซล».
  perPixel: (pixel: string) => `${pixel} / พิกเซล`,
  panTitle: 'ปรับให้คมชัดขึ้นด้วยช่วงคลื่น 15\u00a0m ของ Landsat',
  panProduct: (pixel: string) => `Landsat C2 L2 + L1 pan · ${pixel}`,
  status: {
    // A picture is clouded at 70% of the scene or with cloud on the place (CLOUDED_PCT): «เมฆมาก» is true only of
    // the first, so under 70% the words are the pass list's and the card's for cloud on the place, «เมฆบังจุด».
    clouded: (pct?: number) =>
      pct === undefined ? 'เมฆบังจุด' : `${pct >= 70 ? 'เมฆมาก' : 'เมฆบังจุด'} · ${f.int(pct)}%`,
    clearAtSpot: 'จุดของคุณไร้เมฆ',
  },
  replayLabel: 'เล่นซ้ำการโคจรผ่านครั้งนี้บนลูกโลก',
  replay: 'เล่นซ้ำ',
  shareLabel: 'แชร์ภาพนี้',
  share: 'แชร์',
  filmstripLabel: 'ภาพทั้งหมด',
  thumbLabel: (i: number) => `ภาพที่\u00a0${f.int(i)}`,
}
export default lightbox
