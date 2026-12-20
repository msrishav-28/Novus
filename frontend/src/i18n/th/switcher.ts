/**
 * Thai copy for the language switcher (see docs/i18n/th.md §1.1, §3.7, §6.1). The languages are listed by their own
 * names (LOCALE_INFO.native), so `current` arrives as "ไทย", "English", "Deutsch": it stands after a colon, as a
 * label's value does, with a plain space on each side like any inserted name. No full stop parts the state from the
 * action: a space is the stop Thai writes, and the trigger ends on «เปลี่ยน», the bare verb a Thai button says (the
 * results header's word for Change).
 */
import type en from '../en/switcher'

const switcher: typeof en = {
  title: 'ภาษา',
  trigger: (current: string) => `ภาษา: ${current} เปลี่ยน`,
}
export default switcher
