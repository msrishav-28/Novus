/**
 * Hungarian copy for the photo viewer (see docs/i18n/hu.md §0, §1.3, §3.7, §4.1, §6.2, §7): its top bar, the chips on
 * the photo, the metadata under it, its Replay and Share buttons and the filmstrip.
 *
 * Why these words: the viewer shows every kind of picture (radar and mosaics too), so it says «felvétel», as the
 * gallery does, and the words a photo carries everywhere come from the gallery namespace («Legközelebbről»,
 * «Beborult», «Fátyolfelhő»). The viewer itself is a «képnézegető», the word Hungarian systems use («kép» in
 * compounds, §0). The time-lapse is «Évről évre», the feature's name, and its button's accessible name the guide's
 * «Évről évre: ez a hely az évek során» (the feature's name, then the line under it, §3.7). Buttons are action nouns («Nagyítás», «Kicsinyítés», «Megosztás», §1.3); zoom owns
 * «Nagyítás», which is why the gallery's expand says «nagyban». Replay is «Lejátszás», the gallery button's short
 * form, because the stacked Replay and Share column takes its width from the metadata beside it; the accessible name
 * keeps the glossary's «visszajátszása». A position is an ordinal written with its full stop, which takes no ending:
 * «3. felvétel, összesen 12», and a thumbnail is «3. felvétel» (§5.3). The zoom readout goes through fmt('hu') for its
 * decimal comma («2,5×»), and the suffix in the pan tooltip sits on the unit («15 m-es», §6.3). A spectral band is
 * «csatorna», as on the About page and in the satellites' blurbs («sáv» is the swath). "pan" stays in the product
 * line: it is the band's code, like "C2 L2" beside it.
 */
import type en from '../en/lightbox'
import { fmt } from '@shared/i18n/format'

const f = fmt('hu')

const lightbox: typeof en = {
  dialogLabel: 'Felvételek',
  spokenPosition: (k: number, n: number, lead?: 'closest' | 'clouded') =>
    `${f.int(k)}. felvétel, összesen ${f.int(n)}${lead === 'closest' ? ', legközelebbről' : lead === 'clouded' ? ', beborult' : ''}`,
  spokenLastClear: 'Az utolsó felhőtlen felvétel, még a hét előttről',
  timelapseLabel: 'Évről évre: ez a hely az évek során',
  timelapse: 'Évről évre',
  zoomOut: 'Kicsinyítés',
  zoomOutTitle: 'Kicsinyítés (−)',
  zoomIn: 'Nagyítás',
  zoomInTitle: 'Nagyítás (+)',
  zoom: (k: number) => `${f.dec(k, 1)}×`,
  close: 'A képnézegető bezárása',
  closeTitle: 'Bezárás (Esc)',
  // `pixel` arrives written («10 m»): «10 m / KÉPPONT».
  perPixel: (pixel: string) => `${pixel} / képpont`,
  panTitle: 'A Landsat 15\u00a0m-es pankromatikus csatornájával élesítve',
  panProduct: (pixel: string) => `Landsat C2 L2 + L1 pan · ${pixel}`,
  status: {
    clouded: (pct?: number) => `Felhős${pct !== undefined ? ` · ${f.int(pct)}%` : ''}`,
    clearAtSpot: 'A pontod felhőtlen',
  },
  replayLabel: 'Az áthaladás visszajátszása a földgömbön',
  replay: 'Lejátszás',
  shareLabel: 'A felvétel megosztása',
  share: 'Megosztás',
  filmstripLabel: 'Összes felvétel',
  thumbLabel: (i: number) => `${f.int(i)}. felvétel`,
}
export default lightbox
