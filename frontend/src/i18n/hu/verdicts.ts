/**
 * The ONE verdict vocabulary in Hungarian (see src/i18n/en/verdicts.ts for where each word shows; docs/i18n/hu.md §3.6
 * gives every word here, and the engine's footnotes, About, the pass list and the share card quote these titles).
 *
 * Why these words:
 *  - The titles are past forms with the satellite as the implied subject and the place as the implied object, one
 *    voice for all four: «Figyelte», «Valószínűleg figyelte», «Ide nézhetett», «Elhaladt fölötte». The definite
 *    conjugation («figyelte», not «figyelt») is what says "it watched IT" with no name to inflect (§0, §9.1). «figyel»
 *    is the product's verb and is never escalated to «megfigyel» (the secret-police word) nor swapped for «fényképez»
 *    (§2.3); «Ide nézhetett» keeps the could verdict a possibility with the one hedge Hungarian needs, «-hat/-het»
 *    (§2.1, §8.1).
 *  - The lanes are one mono word each, at most 9 letters (§7): «Felvétel» (never «Fotó»: the lane also holds radar
 *    images and daily mosaics, and «felvétel» is the glossary's word for all of them), «Valószínű», «Nézhetett»,
 *    «Fölötte». The product writes the «ö» forms throughout («fölött, fölötte»), never «felett» (§3.3).
 *  - Every verdict counts passes, and a noun after a numeral is singular in Hungarian («1 áthaladás», «31 áthaladás»),
 *    so CLDR's two forms are one word (§5.3). «áthaladás», never «átrepülés» (aircraft) or «átvonulás» (weather).
 *  - `verb` is said alone after the satellite's name in a row's spoken summary («Sentinel-2C, figyelte, november 6.,
 *    péntek, 16:14 EST»), so each is a finite past form that needs no article and no suffix on the name before it.
 *  - In the definitions the place is «ez a hely» (a case ending needs a noun of ours, §5.1), the passive is the
 *    impersonal plural («nem tettek közzé», §2.2), "whether" is «-e» on the verb («odanézett-e», §9.1), and the
 *    operator is «üzemeltető», never «operátor» (§4.1). The could definition's «Az üzemeltetője» follows a sentence
 *    whose subject is the camera, so the possessive lands on the right owner (§3.4).
 */
import type en from '../en/verdicts'
import { fmt } from '@shared/i18n/format'

const f = fmt('hu')

/** «1 áthaladás», «31 áthaladás»: every verdict counts passes, singular after any number */
const passes = (n: number) => f.plural(n, { one: 'áthaladás', other: 'áthaladás' })

const verdicts: typeof en = {
  imaged: {
    title: 'Figyelte',
    // The lane holds radar images and daily mosaics too: «Felvétel», never «Fotó» (English says Image; owner).
    short: 'Felvétel',
    unit: passes,
    definition: 'Erről a helyről valódi felvétel van egy nyilvános archívumban.',
    verb: 'figyelte',
  },
  likely: {
    title: 'Valószínűleg figyelte',
    short: 'Valószínű',
    unit: passes,
    // «pásztázási sáv» is the glossary's swath; «róla» is the place the first sentence has just named.
    definition: 'Egy rögzített kamera pásztázási sávja lefedte ezt a helyet. Felvételt nem tettek közzé róla.',
    verb: 'végigpásztázta',
  },
  could: {
    title: 'Ide nézhetett',
    short: 'Nézhetett',
    unit: passes,
    // «nem nyilvános», never «kém-» anything: a claim we cannot make (§2.3). «elárul» is what one does with
    // something kept back.
    definition: 'Egy irányítható vagy nem nyilvános kamera hatótávolságon belül volt. Az üzemeltetője nem árulja el, odanézett-e.',
    verb: 'látótávolságon belül haladt el',
  },
  overhead: {
    title: 'Elhaladt fölötte',
    short: 'Fölötte',
    unit: passes,
    // «az eged»: English's "your sky" as a possessive suffix, never the pronoun (§1.4).
    definition: 'Átszelte az eged. Űrállomások és minden más.',
    verb: 'elhaladt fölötte',
  },
}

export default verdicts
