/**
 * Hungarian copy the report engine emits as MessageRefs (see docs/i18n/hu.md §2.2, §3.6, §3.7, §5.3, §7): the
 * computing readout's rows and the footnotes about degraded data.
 *
 * Why these forms:
 *  - The rows are log lines in noun style (§3.7), in sentence case (CSS sets them in capitals), about 40 characters
 *    to a line. A step in progress is a verbal noun (*betöltése, Pályaszámítás, átnézése, párosítása, ellenőrzése*),
 *    the words the results' own rows use for the same steps (*Pályakatalógus*, *Pályaszámítás · 7 nap*, *Archívumok
 *    átnézve*, *Felvételek párosítva*). A noun after a numeral is singular (§5.3), so a count needs no plural table:
 *    *16 912 objektum, 403 pálya, 7 nap*. NASA's weather mosaics are *napi mozaikok*, the product's own name for
 *    these pictures (the results header says the same line while they are checked): with *időjárási* the row and its
 *    counter ran to 45 characters, and *NASA-mozaik* would be a second name for one thing.
 *  - The footnotes say what failed and what that means, in plain past and present, with "we" only in the verb ending
 *    (*mutatjuk, számoltuk*). A service or an archive is the subject where it can be; where a case is needed the name
 *    takes a classifier that carries it (*a NASA GIBS szolgáltatásból*, *az Earth Search archívum*), so no name is
 *    inflected, and a count never takes a suffix: *35 felvétele közül 3 nem érkezett meg* (the count is the subject).
 *  - A verdict is quoted by its title in Hungarian quotation marks, in the guide's own phrase (§3.6): *ez az áthaladás
 *    „Figyelte” besorolást kap*; the passes NASA GIBS could not confirm keep *„Valószínűleg figyelte”*.
 *  - "VIIRS images the whole globe" is *felvételt készít*, not *végigpásztázza*: that verb is the "likely" verdict's,
 *    and the sentence explains why the pass counts as *Figyelte*.
 *  - A number is tied to its noun by a no-break space (§5.3).
 */
import type en from '../en/engine'
import { fmt } from '@shared/i18n/format'

const f = fmt('hu')

/** *16 912 objektum*, *7 nap*: a count and its noun, always singular, tied with a no-break space */
const count = (n: number, noun: string) => `${f.int(n)}\u00a0${noun}`

/** *Az időjárási műholdak 35 felvétele közül 3*: how many of the week's weather pictures are missing (the subject) */
const ofTotal = (missing: number, total: number) => `az időjárási műholdak ${count(total, 'felvétele')} közül ${f.int(missing)}`
/** The passes those pictures belong to keep the *Valószínűleg figyelte* verdict: one pass or several */
const staysLikely = (missing: number) =>
  f.plural(missing, {
    one: 'ez az áthaladás „Valószínűleg figyelte” besorolást kap.',
    other: 'ezek az áthaladások „Valószínűleg figyelte” besorolást kapnak.',
  })

const engine: typeof en = {
  progress: {
    loadingCatalog: 'Pályakatalógus betöltése',
    catalog: ({ objects }: { objects: number }) => `Katalógus · ${count(objects, 'objektum')}`,
    propagateStart: ({ orbits, days }: { orbits: number; days: number }) => `Pályaszámítás: ${count(orbits, 'pálya')} · ${count(days, 'nap')}`,
    propagating: ({ done, total }: { done: number; total: number }) => `Pályaszámítás · ${f.int(done)} / ${f.int(total)}`,
    // 40 characters, the English row's length: the results' own row (*Sentinel-2 + Landsat archívumok*) and its verb.
    searchingArchives: 'Sentinel-2 + Landsat archívumok átnézése',
    matching: ({ scenes, passes }: { scenes: number; passes: number }) =>
      `${count(scenes, 'felvétel')} párosítása ${count(passes, 'áthaladással')}`,
    verifyingWeatherStart: 'Napi mozaikok ellenőrzése',
    verifyingWeather: ({ settled, total }: { settled: number; total: number }) =>
      `Napi mozaikok ellenőrzése · ${f.int(settled)} / ${f.int(total)}`,
    done: ({ passes, images }: { passes: number; images: number }) => `${count(passes, 'áthaladás')} · ${count(images, 'felvétel')}`,
  },

  note: {
    archiveSlow:
      'A Sentinel-2 és a Landsat archívumai túl lassan válaszoltak; az áthaladásokat csak a pályageometria alapján mutatjuk.',
    archiveDown:
      'A Sentinel-2 és a Landsat archívumait nem sikerült elérni; az áthaladásokat csak a pályageometria alapján mutatjuk.',
    // *bélyegkép*: the software word for a thumbnail; *kivágott részlet*: the crop to the place.
    sentinel2Thumbnails:
      'A Sentinel-2 felvételeit az Earth Search archívum listázta; néhánynál a teljes felvétel bélyegképe látszik, nem a kivágott részlet.',
    sentinel2EarthSearch: 'A Sentinel-2 felvételeit az Earth Search archívum listázta (a Planetary Computer keresője nem érhető el).',
    // Terse, like the English log line; *a felvételei*: the possessive keeps the name bare.
    sentinel2Down: 'A Sentinel-2 archívuma nem érhető el; a felvételei hiányozhatnak.',
    landsatDown: 'A Landsat archívuma nem érhető el; a felvételei hiányozhatnak.',
    // *felvételezési terv*, never *felvételi* (an entrance exam, §9.1).
    openOcean: 'Ez a pont kívül esik a Sentinel-2 felvételezési tervén (nyílt óceán).',
    // *3 naposak*: the suffix is on our noun (§0); always 3 or more.
    elementsOld: ({ days }: { days: number }) =>
      `A pályaelemek ${count(days, 'naposak')}, ezért az áthaladások időpontjai néhány perccel eltérhetnek.`,
    elementsNewer:
      'Ezeket az áthaladásokat újabb pályaelemekből számoltuk vissza, ezért az időpontjaik néhány perccel eltérhetnek.',
    // English says "one" as a word, so `one` is *egy*; the count is the object before our noun (*3 VIIRS-felvételt*).
    gibsUnconfirmed: ({ n }: { n: number }) =>
      f.plural(n, {
        one: 'A NASA GIBS egy VIIRS-felvételt nem erősített meg időben; a VIIRS naponta az egész Földről felvételt készít, ezért ez az áthaladás „Figyelte” besorolást kap.',
        other: `A NASA GIBS ${count(n, 'VIIRS-felvételt')} nem erősített meg időben; a VIIRS naponta az egész Földről felvételt készít, ezért ezek az áthaladások „Figyelte” besorolást kapnak.`,
      }),
    gibsSlowAll: 'A NASA GIBS nem válaszolt időben, ezért az időjárási műholdak felvételeit nem mutatjuk.',
    gibsSlowSome: ({ missing, total }: { missing: number; total: number }) =>
      `A NASA GIBS szolgáltatásból ${ofTotal(missing, total)} nem érkezett meg időben; ${staysLikely(missing)}`,
    gibsDownAll: 'A NASA GIBS szolgáltatást nem sikerült elérni, ezért az időjárási műholdak felvételeit nem mutatjuk.',
    gibsDownSome: ({ missing, total }: { missing: number; total: number }) =>
      `A NASA GIBS szolgáltatásból ${ofTotal(missing, total)} nem érkezett meg; ${staysLikely(missing)}`,
  },
}
export default engine
