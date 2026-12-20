/**
 * Hungarian copy for the shared primitives (src/ui/system; see docs/i18n/hu.md §1.3): the few words a component says
 * itself.
 *
 * Why these forms: they are buttons' accessible names, and a standard command is an action noun in Hungarian software,
 * its object first and in the possessive (*Bezárás*, *Panel kibontása*, *Panel összecsukása*), never a te imperative
 * (*Zárd be*) and never the infinitive. *Kibontás* / *összecsukás* are the pair the operating systems use for a thing
 * that opens out and folds back. The counter stays «3 / 12»: Hungarian writes a short date with full stops («11. 3.»),
 * so a slash never reads as one.
 */
import type en from '../en/system'
import { fmt } from '@shared/i18n/format'

const f = fmt('hu')

const system: typeof en = {
  close: 'Bezárás',
  expandPanel: 'Panel kibontása',
  collapsePanel: 'Panel összecsukása',
  counter: (k: number, n: number, digits = 1) =>
    [f.int(k).padStart(digits, '0'), ` / ${f.int(n).padStart(digits, '0')}`] as const,
}
export default system
