/**
 * Hungarian copy for the language switcher (see docs/i18n/hu.md §1.3, §3.7). The languages are listed by their own
 * names (LOCALE_INFO.native), so `current` arrives as "Magyar", "English", "Deutsch": it only ever follows a colon,
 * where any name stays bare, and the trigger ends on the action noun a Hungarian button says («Módosítás», the results
 * header's word for Change), not an imperative.
 */
import type en from '../en/switcher'

const switcher: typeof en = {
  title: 'Nyelv',
  trigger: (current: string) => `Nyelv: ${current}. Módosítás`,
}
export default switcher
