/**
 * Hungarian copy for the share card and the share page (see ./en.ts for where each message shows, its slots and its
 * limits; docs/i18n/hu.md §3.1, §3.2, §3.5, §5, §6 and §7 decide every line here). Pure TypeScript, no DOM, Node or
 * src/ imports: the server reads it through cardMessages('hu'), and the app's Hungarian bundle lists this very module.
 *
 * Why it is built this way:
 *  - No inserted name ever takes a suffix (§5): a Hungarian case ending follows how the name is said (*Waterloot,
 *    Bordeaux-t*), which code cannot know. The place stands bare before the postposition *fölött*, and it opens the
 *    headline, where a bare name reads as a title whether or not Hungarian would give it an article in mid-sentence
 *    (*Eiffel-torony fölött …*). So the serif block comes first and carries *fölött* with it (a postposition must not
 *    part from its noun), and the condensed lead follows in lowercase, because it continues the sentence the place
 *    opened: «*Waterloo fölött* 7 műhold figyelt.» The page's title is the same blocks joined by a space.
 *  - The full stop closes the lead, never the place: a place cut short («Llanfairpwll… fölött») needs no change, so
 *    `cut` is unused.
 *  - "Watched" is *figyelt*, intransitive with *fölött* (§0); never *megfigyelt*. The four pass frames keep one
 *    vocabulary with the verdicts: *figyelt* · *pásztázott* · *látóterébe került* (there the place is the bare subject,
 *    with no postposition) · *haladt el*.
 *  - A satellite in a sentence takes its article from az() (./huNames.ts): *a Sentinel-2C*, *az ISS*. No article is
 *    typed before a slot. A nameless one is *egy műhold*, written by each sentence (none opens with the satellite:
 *    the place does); `aSatellite` is only the chips' and the plan callout's label. Chips, labels and rows print
 *    names bare.
 *  - A noun after a numeral is singular and so is its verb (*1 műhold, 256 műhold figyelt*), so the two CLDR forms
 *    are the same words; zero is its own sentence with *egyetlen … sem*, never «0 műhold» (§5.3).
 *  - The second line is the impersonal plural of *közzétesz*, the one verb for "made public" on every screen: «31
 *    felvételt tettek közzé» (§3.3). *felvétel* is every picture (photos, mosaics and radar images alike); *fotó* only
 *    where English says "photo" of the optical pictures.
 *  - Dates come from Intl's `hu` at the place's zone, never a hand-made table: «2026. nov. 1., V» in the stamp, «nov.
 *    3.» in a chip. A date takes no case ending (*1-jén* depends on how the number is read), so the share page's
 *    description opens with a dateline («2026. nov. 1., V, 11:21 EST.»), and the week's stamp ends on *-ig* after the
 *    day's numeral, which never harmonises («7 nap, 2026. nov. 1-ig», §3.5).
 *  - The place comes first on the share page too (§5.1): it opens the sentence after the dateline («Waterloo fölött a
 *    Sentinel-2C haladt át, 795 km magasan, dél felé tartva.»), and an address-bar link's title and description open
 *    with it and a colon («Waterloo: mi figyelt fölötte a héten»). After a verb or a noun the article some places
 *    need would be missed («…haladt át Eiffel-torony fölött»). The verb follows the satellite's name at once, so a
 *    name that ends in a number never runs into the height («a Landsat 9 705 km magasan»).
 *  - Suffixes sit only on our own words and on units: *81%-a, 5,3°-kal, magasan*. Numbers go through fmt('hu'): a
 *    decimal comma, a no-break space grouping thousands from five digits (*1715, 12 345*).
 *  - Card text ties with a no-break space what must not part: a number and its noun or unit, a clock and its zone, the
 *    article and the name after it in the headline's lead, and the last short token of a satellite's name («Landsat 9»,
 *    «Legion 4»; a whole multi-word name is not tied, it would become one word wider than the 466 px column). Running
 *    sentences of the description tie only numbers.
 *  - Mono labels are stored in sentence case and uppercased by each renderer; units stay lowercase (../units.ts).
 *
 * Rejected: «figyelte Waterloot» (a computed accusative), the lead before the place («7 műhold figyelt | Waterloo
 * fölött»: the place after the verb misses the article some places need), a date with *-án/-én*, «megfigyelt»,
 * the longer idiom for "made public" that the guide rejects (§3.3: heavier, and 484 px in the second line's 466).
 */
import { fmt } from '../format.js'
import { dateFormat, formatDate } from '../dates.js'
import { accent, type Rich } from '../parts.js'
import type { CardMessages, CardWhen, PassFacts, SatName } from './index.js'
import { az, withAz } from './huNames.js'

const f = fmt('hu')

// ── Days at the place, from Intl ────────────────────────────────────────────────────────────────────────────────────

const DAY_YEAR: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' }
const WEEKDAY_YEAR: Intl.DateTimeFormatOptions = { ...DAY_YEAR, weekday: 'short' }

/** «2026. nov. 1., V»: the card is the one place a short date carries the year */
const dayYear = (ms: number, timeZone: string) => formatDate('hu', ms, timeZone, WEEKDAY_YEAR)
/** «nov. 3.» */
const dayMonth = (ms: number, timeZone: string) => formatDate('hu', ms, timeZone, { day: 'numeric', month: 'short' })
/**
 * «2026. nov. 1-ig»: Intl's own parts up to the day's numeral (year, month and the marks between them), then *-ig*
 * in place of the day's full stop. No weekday: it would stand between the day and its ending.
 */
function untilDay(ms: number, timeZone: string): string {
  const parts = dateFormat('hu', timeZone, DAY_YEAR).formatToParts(ms)
  const day = parts.findIndex((p) => p.type === 'day')
  return `${parts.slice(0, day + 1).map((p) => p.value).join('')}-ig`
}

// ── Pieces the sentences share ──────────────────────────────────────────────────────────────────────────────────────

/** «25%»: no space before the sign (§6.3) */
const pct = f.pct
/**
 * «7 műhold figyelt.» / «egyetlen általunk követett műhold sem figyelt.» (the results headline's N). Lowercase: it
 * continues the sentence the place opened. The count is tied to its noun, so a line breaks before or after the pair.
 */
const watched = (n: number) =>
  n > 0
    ? f.plural(n, { one: `${f.int(n)}\u00a0műhold figyelt.`, other: `${f.int(n)}\u00a0műhold figyelt.` })
    : 'egyetlen általunk követett műhold sem figyelt.'
/** «31 felvételt tettek közzé.»: the impersonal plural, the noun singular after its numeral (§3.3, §5.3) */
const madePublic = (n: number) =>
  f.plural(n, {
    one: `${f.int(n)}\u00a0felvételt tettek közzé.`,
    other: `${f.int(n)}\u00a0felvételt tettek közzé.`,
  })
/** The serif block: the place and its postposition, «Waterloo fölött» (a cut place keeps it: «Llanfair… fölött») */
const over = (place: string) => accent(place, ' fölött')

/** A satellite's name in display text: its last short token kept with the one before it («Landsat 9», «NORAD 60989») */
const tie = (sat: string) => sat.replace(/ (?=\S{1,5}$)/u, '\u00a0')
/** In the headline's lead: «a Sentinel-2C», «az ISS», the article tied to the name; nameless: «egy műhold» */
const leadSat = (s: SatName) => (s !== undefined ? `${az(s)}\u00a0${tie(s)}` : 'egy műhold')
/** Inside a running sentence: «a Sentinel-2C», «az ISS», «egy műhold» */
const sat = (s: SatName) => (s !== undefined ? withAz(s) : 'egy műhold')

/** Where it was heading, 0 north … 7 northwest: a bare direction before *felé* (§5.5) */
const COMPASS = ['észak', 'északkelet', 'kelet', 'délkelet', 'dél', 'délnyugat', 'nyugat', 'északnyugat']
const toward = (heading?: number) =>
  heading !== undefined && COMPASS[heading] ? `${COMPASS[heading]} felé` : undefined
/** «2026. nov. 1., V, 11:21 EST. »: the description's dateline, a sentence of its own, so nothing takes a suffix */
const dateline = (w?: CardWhen) => (w ? `${dayYear(w.ms, w.timeZone)}, ${w.clock}\u00a0${w.zone}. ` : '')

const hu: CardMessages = {
  // ── The headline: the place and «fölött» first, in the serif; the lead after it ────────────────────────────────────

  headline: (satellites: number, place: string, _cut: boolean): Rich => [over(place), watched(satellites)],
  headlineBy: {
    imaged: (s: SatName, place: string, _cut: boolean): Rich => [over(place), `${leadSat(s)} figyelt.`],
    likely: (s: SatName, place: string, _cut: boolean): Rich => [over(place), `${leadSat(s)} pásztázott.`],
    // The place is the subject here, so it stands alone in its block: «Waterloo | az ISS látóterébe került.»
    could: (s: SatName, place: string, _cut: boolean): Rich => [accent(place), `${leadSat(s)} látóterébe került.`],
    // «haladt el» is tied: the two-letter particle would stand alone on the lead's last line («a NOAA-20 haladt / el.»).
    overhead: (s: SatName, place: string, _cut: boolean): Rich => [over(place), `${leadSat(s)} haladt\u00a0el.`],
  },
  // «a héten», not «ezen a héten»: the hero's own words for "this week" (§3.1).
  headlineWeek: (satellites: number, place: string, _cut: boolean): Rich => [
    over(place),
    `a\u00a0héten ${watched(satellites)}`,
  ],

  // ── The line under the headline ───────────────────────────────────────────────────────────────────────────────────

  // «Legalább» stands right before the number, so the sentence reads the same with and without it (§3.3). The
  // headline above already says the week, so zero says only what happened. *közzétesz* is also what fits: at 24 px
  // every form is one line of the 466 px column («Legalább 40 felvételt tettek közzé.» 375 px, «Legalább 12 345 …»
  // 414 px, the zero sentence 388 px), where the longer idiom the guide rejects (§3.3) was 484 px.
  photos: (count: number, atLeast: boolean) =>
    count <= 0 ? 'Egyetlen felvételt sem tettek közzé.' : `${atLeast ? 'Legalább ' : ''}${madePublic(count)}`,
  archiveDown: 'A képarchívumok nem válaszoltak, így most nem tudjuk megszámolni a nyilvános felvételeket.',
  archiveDownShort: 'A képarchívumok nem válaszoltak.',
  // «látott» keeps the satellite as the subject (the sentence before it is the satellite's); the spot's lines say what
  // the cloud did. «a pont», not «a pontod»: a card is read by people who never searched the place.
  cloud: {
    only: {
      sub: (_pct: number) => 'Beborult. Csak felhőt látott.',
      chip: (p: number) => `Beborult · ${pct(p)}`,
      post: (_pct: number) => 'Csak felhőt látott.',
      desc: (p: number) => `Csak felhőt látott (${pct(p)}).`,
    },
    mostly: {
      // «81%-a»: the ending sits on the unit, *százalék*, whatever the number (§6.3).
      sub: (p: number) => `Főleg felhő: a felvétel ${pct(p)}-a.`,
      chip: (p: number) => `Főleg felhő · ${pct(p)}`,
      post: (p: number) => `Főleg felhőt látott (${pct(p)}).`,
      desc: (p: number) => `Főleg felhőt látott (${pct(p)}).`,
    },
    spot: {
      sub: 'Épp a pont fölött felhő.',
      chip: 'Felhő a pont fölött',
      post: 'A pontot felhő takarta.',
      desc: 'A pontot felhő takarta.',
    },
  },

  // ── The top row ───────────────────────────────────────────────────────────────────────────────────────────────────

  // 28 characters as a rule; the longest («2026. szept. 30., Sze · 17:45 UTC+5:45») is 355 px and still ends 20 px
  // clear of the wordmark.
  stamp: (ms: number, timeZone: string, clock: string, zone: string) =>
    `${dayYear(ms, timeZone)} · ${clock}\u00a0${zone}`,
  weekTo: (ms: number, timeZone: string) => `7\u00a0nap, ${untilDay(ms, timeZone)}`,
  lastWeek: 'Elmúlt 7\u00a0nap',

  // ── Readouts ──────────────────────────────────────────────────────────────────────────────────────────────────────

  readout: {
    altitude: 'Magasság',
    // «Magasság» is already the altitude's word, and «Horizont fölött» (141 px in mono caps) runs over the 133 px the
    // middle column of three leaves before the next hairline: «Eleváció», the satellite trackers' word (§4.1, §7).
    elevation: 'Eleváció',
    speed: 'Sebesség',
    // «Nézési szög», never «nadír» (§4.1).
    offNadir: 'Nézési szög',
    pixel: 'Képpont',
    mosaicPixel: 'Mozaik-képpont',
    closest: 'Legközelebb',
  },
  // The results' lane words (§3.6): the longest are 9 characters in the 116 px column.
  lane: { imaged: 'Felvétel', likely: 'Valószínű', could: 'Nézhetett', overhead: 'Fölötte' },
  unit: { km: 'km', m: 'm', kmPerSecond: 'km/s' },
  decimal: (n: number, digits: number) => f.dec(n, digits),

  // ── Over the picture ──────────────────────────────────────────────────────────────────────────────────────────────

  pixelSize: (metres: number) =>
    metres >= 1000 ? `${f.int(metres / 1000)}\u00a0km` : `${metres < 1 ? f.dec(metres, 2) : f.int(metres)}\u00a0m`,
  distance: (km: number) => `${f.int(km)}\u00a0km`,
  scale: (km: number) => (km >= 1 ? `${f.int(km)}\u00a0km` : `${f.int(km * 1000)}\u00a0m`),
  // Shorter than the English (24): the chip shares the drawing's top edge with the scale bar.
  geometry: 'Geometria · észak fönt',
  note: {
    // «az oldalon»: the site; the brand takes no suffix (§2.3).
    imageInApp: 'A felvétel az oldalon nyílik meg',
    imageUnavailable: 'A felvétel most nem érhető el',
    commercial: 'Kereskedelmi archívum, nem nyilvános',
    inSwath: 'A sávban, még nincs nyilvános felvétel',
    groundTrack: 'Felszíni nyomvonal a legközelebbi ponton',
  },
  acquiring: 'Betöltés…',
  // «fotó» mirrors the English "photo", as the guide writes these two labels (§3.5); the count line beside them says
  // «felvétel».
  noPublicPhoto: 'A héten nincs nyilvános fotó',
  noPhoto: 'Nincs megjeleníthető fotó',
  look: {
    // The gallery's chip words (§0): the adverb, as a chip says how the picture was taken.
    closest: 'Legközelebbről',
    // Shorter than the gallery's tag («Utolsó felhőtlen kép»): this chip also holds the day, the satellite's name and
    // the pixel size, and with a noun after the adjective summaryLookFit had to drop the name (§3.5).
    lastClear: 'Utolsó felhőtlen',
    clouded: 'Beborult',
    radar: 'Radar',
  },
  lookDay: (ms: number, timeZone: string) => dayMonth(ms, timeZone),
  // A lone label (chips, the plan plate's callout); sentences say «egy műhold» themselves.
  aSatellite: 'Egy műhold',
  // A te imperative: it speaks to the reader (§1.3). 26 characters, beside the host in the 466 px row.
  invite: 'Nézd meg, mi figyelt téged',

  // ── The default card ──────────────────────────────────────────────────────────────────────────────────────────────

  // English's own order, which is also neutral Hungarian; the accent is «téged» alone (§3.1).
  hero: [['Valami'], ['figyelt ', accent('téged')], ['a héten.']] as Rich[],
  // «Válassz» covers every way in (typing, a chip, a pin); the sub line's «bárhol» has no room here.
  enterAnyPlace: 'Válassz egy helyet a Földön',
  defaultPlace: 'Palm Jumeirah',
  // «szigetről» carries the case, so the name stays as it is; the alt quotes the card's own two lines.
  defaultAlt:
    'Valódi Sentinel-2 műholdfotó a dubaji Palm Jumeirah szigetről, mellette a felirat: Valami figyelt téged a héten. Válassz egy helyet a Földön.',

  // ── The share page ────────────────────────────────────────────────────────────────────────────────────────────────

  page: {
    title: 'Valami figyelt téged a héten.',
    // The landing's sub line (§3.2): «fölötte» and «róla» are the place, «felvételeket» because the pictures include
    // mosaics and radar images.
    description:
      'Válassz egy helyet bárhol a Földön. Nézd meg az összes műholdat, amely az elmúlt 7\u00a0napban elhaladt fölötte, és a róla készült valódi felvételeket.',
    // A heading: no full stop. The place opens it, bare, and a colon sets it off (§5.1): after the verb («Mi figyelt
    // a héten Eiffel-torony fölött») the article some places need would be missed. «fölötte» is the place.
    placeTitle: (place: string) => `${place}: mi figyelt fölötte a héten`,
    // The same order; «fölötte» and «róla» are the place, as in the generic description above.
    placeDescription: (place: string) =>
      `${place}: az összes műhold, amely az elmúlt 7\u00a0napban elhaladt fölötte, és a róla készült valódi felvételek. Téged mi figyelt a héten?`,
    // The brand is the subject, so it stays bare (§2.3).
    opening: ['Megnyílik a ', accent('Novus')] as Rich,
  },
  // «2026. nov. 1., V, 11:21 EST. Waterloo fölött a Sentinel-2C haladt át, 795 km magasan, dél felé tartva.» (§3.5)
  // The place opens the sentence, bare before *fölött* (§5.1). The satellite stands in the focus before the verb, so
  // the prefix follows the verb (*haladt át*; a pass that only went over: *haladt el*, the verb *elhalad*, §4.1), and
  // the verb parts the name from the height: a name that ends in a number never runs into it. The height and the
  // heading are clauses of their own after commas, so every missing part drops cleanly.
  crossed: (o: PassFacts & { verdict: 'imaged' | 'likely' | 'overhead'; altitudeKm?: number }) => {
    const went = o.verdict === 'overhead' ? 'haladt el' : 'haladt át'
    const high = o.altitudeKm !== undefined ? `, ${f.int(o.altitudeKm)}\u00a0km magasan` : ''
    const dir = toward(o.heading)
    return `${dateline(o.when)}${o.place} fölött ${sat(o.sat)} ${went}${high}${dir ? `, ${dir} tartva` : ''}.`
  },
  // The place opens the sentence as its subject, bare; the heading is the satellite's, so a second clause names it
  // again («; a műhold dél felé tartott»: a bare *tartott* or an *amely* would be read of the place, §3.5).
  withinView: (o: PassFacts) => {
    const dir = toward(o.heading)
    return `${dateline(o.when)}${o.place} ${sat(o.sat)} látóterébe került${dir ? `; a műhold ${dir} tartott` : ''}.`
  },
  // The potential *-hat* is the one hedge; *-e* is "whether" (§9.1).
  couldHave: 'Ide is nézhetett. Az üzemeltetője nem árulja el, megtette-e.',
  straightDown: 'Egyenesen lefelé nézett.',
  // «a függőlegestől … eltérve», never «nadír» in running text (§4.1); the ending sits on the degree sign.
  offNadir: (deg: number) => `A függőlegestől ${f.dec(deg, 1)}°-kal eltérve nézett.`,
  cloudCover: (p: number) => `Felhőzet: ${pct(p)}.`,
  // Follows `crossed`, whose subject is the satellite: «sávjába» is its swath.
  inSwath: (place: string) => `${place} a pásztázási sávjába esett.`,
  // The satellite is the subject before the verb, so it takes no suffix (§5.2).
  bestFrom: {
    closest: (s: SatName) => `A legközelebbi felvételt ${sat(s)} készítette.`,
    lastClear: (s: SatName) => `Az utolsó felhőtlen felvételt ${sat(s)} készítette.`,
    first: (s: SatName) => `Az első felvételt ${sat(s)} készítette.`,
  },
  // Focus on «téged»: the hook's order, not the hero's (§3.1).
  question: 'Téged mi figyelt a héten?',
  cardAlt: {
    // Two sentences: the picture may be a mosaic or a radar image, so «felvétel», and the satellite stays the subject.
    withPhoto: (s: SatName) => `A megosztott kártya. A hét legközelebbi felvételét ${sat(s)} készítette.`,
    plain: 'A megosztott kártya.',
  },
}

export default hu
