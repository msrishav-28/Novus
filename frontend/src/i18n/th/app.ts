/**
 * Thai copy for the app's own words (src/app; see docs/i18n/th.md §1.1, §1.2, §2.3, §3.1, §3.7, §4.1): the fault
 * notice, the controller's progress lines and the browser tab's title.
 *
 * Why it reads this way: a fault says what happened, a space, then the one action, with no apology and no «กรุณา»
 * (§1.1, §1.2); the action is a bare verb, as a Thai button or instruction is written, and no full stop closes
 * either clause. The fallback is «เกิดข้อผิดพลาด», never «…บางอย่าง»: that would echo the hero's «บางสิ่ง» and say
 * nothing (§2.3). The label over it is the same word as a noun, «ข้อผิดพลาด». The retry button is «ลองอีกครั้ง»;
 * while it runs it is «กำลังลอง…» (§1.1 status lines: «กำลัง» and the English's ellipsis); «กลับ» is the standard
 * word for Back. The compute fault names the place as «สถานที่นี้» (§1.3) and the passes as «การโคจรผ่าน» (§4.1).
 * The readout's row is a log line, a bare verb and its object as the engine's rows are (§3.7): «โหลดองค์ประกอบ
 * วงโคจร». The tab title is the boot title, character for character (src/i18n/th/boot.ts, §3.1), so the title does
 * not change when the app takes over. The stats keep logging the ENGLISH sentence of each ref (en/app.ts), so these
 * words can change without splitting the admin page's counts.
 */
import type en from '../en/app'

const app: typeof en = {
  documentTitle: 'Watched · มีบางสิ่งเฝ้ามองคุณสัปดาห์นี้',

  notice: {
    label: 'ข้อผิดพลาด',
    fallback: 'เกิดข้อผิดพลาด',
    tryAgain: 'ลองอีกครั้ง',
    trying: 'กำลังลอง…',
    back: 'กลับ',
  },

  faults: {
    catalog: 'โหลดแค็ตตาล็อกวงโคจรไม่ได้ ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง',
    compute: 'เกิดข้อผิดพลาดขณะคำนวณการโคจรผ่านของสถานที่นี้ ลองอีกครั้งในอีกสักครู่',
  },

  progress: {
    catalog: 'โหลดองค์ประกอบวงโคจร',
    done: 'รายงานพร้อมแล้ว',
  },
}
export default app
