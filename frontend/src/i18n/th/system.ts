/**
 * Thai copy for the shared primitives (src/ui/system; see docs/i18n/th.md §0, §1.1, §5.3): the few words a component
 * says itself.
 *
 * Why these forms: they are buttons' accessible names, and a Thai button is a bare verb or a verb and its object
 * («ปิด», «ขยายแผง», «ย่อแผง»), never «กรุณา…», «กด…» or a nominalised «การ…». «ขยาย» / «ย่อ» are the pair Thai
 * systems use for a thing that opens out and folds back, and «แผง» is the plain word for a panel. The counter stays
 * «3 / 12»: Thai writes a short date with a month name («1 พ.ย.»), so a slash never reads as one, and the digits are
 * Western through fmt('th').
 */
import type en from '../en/system'
import { fmt } from '@shared/i18n/format'

const f = fmt('th')

const system: typeof en = {
  close: 'ปิด',
  expandPanel: 'ขยายแผง',
  collapsePanel: 'ย่อแผง',
  counter: (k: number, n: number, digits = 1) =>
    [f.int(k).padStart(digits, '0'), ` / ${f.int(n).padStart(digits, '0')}`] as const,
}
export default system
