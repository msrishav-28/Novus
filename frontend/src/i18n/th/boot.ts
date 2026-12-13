/**
 * The three Thai strings the loading screen shows before the app runs (src/i18n/bootText.ts; docs/i18n/th.md §3.1,
 * which gives all three word for word). They are read before any bundle loads, so they live apart from it.
 *
 * Why these words: the loading screen's name is a status, so it is «กำลัง…» with the brand in its own letters after
 * the verb. The slow line is two short clauses split by a space, the only stop Thai writes: no full stop, no apology
 * and no «กรุณารอ». The tab title is the brand, then the hero's sentence closed up as Thai writes one clause, word
 * for word as app.documentTitle writes it, so the title does not change when the app takes over.
 */
import type { BootText } from '../bootText.ts'

export default {
  loading: 'กำลังโหลด Watched',
  slow: 'การเชื่อมต่อช้า ยังโหลดอยู่',
  title: 'Watched · มีบางสิ่งเฝ้ามองคุณสัปดาห์นี้',
} satisfies BootText
