/**
 * Hungarian copy for one pass's paragraph (see docs/i18n/hu.md §3.4, §5.1, §5.2, §5.4, §5.5): the sentences under a
 * pass's picture or plan view, and the 16-point bearings of its readouts. Every frame here is the guide's own (§3.4),
 * in the English order of facts: what crossed, when, where and how it moved → what that means for the picture → what
 * we can't know.
 *
 * Why it is built this way:
 *  - **No suffix on an inserted name** (§5.1, §5.2). The satellite is always the subject, with its article computed
 *    from its first sound (`az()`: *a Sentinel-2C*, *az ISS*, *az MTG-I2*), so it never needs a case. A crossing
 *    opens with its clock and puts the verb right after the name (*16:14:21 UTC-kor a Landsat 9 haladt át…*): a name
 *    that ends in a number then never runs into the clock or the height (*Landsat 9 16:14*, *Landsat 9 786 km*). The
 *    place is inserted in two positions only: bare before the postposition *fölé* (geo.reached) and bare at the head
 *    of a sentence (could.insideSwath). Everywhere else a case is needed, so our own nouns carry it: *ezt a helyet*,
 *    *erről a helyről*, *a pontod fölött*, *a pontodtól*. English's `placeInProse` (the "the" before seas) has no
 *    Hungarian counterpart: an article from code is forbidden, and these frames need none.
 *  - **An article before a number is computed too**: *a 290 km széles*, but *az 55 km széles*, *az 1270 km széles*
 *    (ötvenöt, ezerkétszázhetven), and *a 0.2°W hosszúságon*, but *az 1.5°E*. `az()` reads a number's first sound.
 *  - **A suffix sits only on a unit, inside the number part** (§3.4), so it is set in the unit's face: the clock is
 *    `num(time, 'UTC-kor')` (*-kor* never harmonises, so any zone takes it), a distance *km-re*, a height above the
 *    Equator *km-rel*, an angle *°-kal* (a unit that opens with ° attaches to its number without a space), a cadence
 *    *percenként*. "At about" is the bare clock and the postposition *körül*.
 *  - **Two verbs for "crossed"**: *haladt át* straight over the spot, *haladt el* when it passed to one side or only
 *    through your sky (§4.1). Height is always *[N] km magasan*.
 *  - **Directions are two closed tables** (§5.5): the bare word before *felé* (where it, or a scan line, was heading)
 *    and the lative (*61 km-re nyugatra*: where it was from the spot; *tőled délnyugatra*: where in your sky it
 *    stood). Readout bearings are the Hungarian abbreviations, *Ny* with its lowercase y (CSS capitals make it NY in a
 *    caps row).
 *  - **Who the subject is** (§3.4): after a sentence about the satellite, the next ones drop the subject and stay on
 *    it (*Egyenesen lefelé nézett.*); after one whose subject is the place or *a pontod*, the satellite's part is named
 *    again with a possessive (*A radarja…, Az üzemeltetője…, A felvételei…*).
 *  - "We can't know whether it did" is always *Nem tudhatjuk, megtette-e.* (*-e* on the verb, never *hogy vajon*).
 *    Every "could" is one potential suffix (*figyelhette, feltérképezhette*), never an adverb on top of it (§2.1).
 *  - One minute's cadence is the word *percenként* alone (*1 percenként* is not said); numbers come from fmt('hu')
 *    (*7,46 km/s*, *35 786 km*, *5,3°*).
 */
import type en from '../en/pass'
import type { Offset } from '../en/pass'
import { Az, az } from '@shared/i18n/card/huNames'
import { fmt } from '@shared/i18n/format'
import { num, type Part, type Rich } from '@shared/i18n/parts'
import type { Compass8 } from '@/ui/results/lib/copy'

const f = fmt('hu')

/** Before *felé*: where the satellite (or a scan line) was heading */
const TOWARD: Record<Compass8, string> = {
  n: 'észak',
  ne: 'északkelet',
  e: 'kelet',
  se: 'délkelet',
  s: 'dél',
  sw: 'délnyugat',
  w: 'nyugat',
  nw: 'északnyugat',
}

/** Where it was from the spot, the lative: *a pontodtól 61 km-re nyugatra*, and in your sky, *tőled délnyugatra* */
const FROM_SPOT: Record<Compass8, string> = {
  n: 'északra',
  ne: 'északkeletre',
  e: 'keletre',
  se: 'délkeletre',
  s: 'délre',
  sw: 'délnyugatra',
  w: 'nyugatra',
  nw: 'északnyugatra',
}

const km = (n: number) => num(f.int(n), 'km')
/** *a 290 km széles pásztázási sávjába*, *az 55 km széles…*: the swath's width with the article its number takes */
const theWide = (swathKm: number): Part[] => [
  `${az(String(Math.round(swathKm)))} `,
  km(swathKm),
  ' széles pásztázási sávjába',
]
/** A clock inside a sentence: *16:14:21 UTC-kor*, the suffix inside the unit (§5.4) */
const at = (time: string, zone: string) => num(time, `${zone}-kor`)
/** The clock, then the satellite with its article: *16:14:21 UTC-kor a Sentinel-2C* (the verb follows) */
const when = (o: { sat: string; time: string; zone: string }): Part[] => [at(o.time, o.zone), ` ${az(o.sat)} ${o.sat}`]
/** *a pontodtól 61 km-re nyugatra* */
const fromSpot = (o: Offset): Part[] => ['a pontodtól ', num(f.int(o.km), 'km-re'), ` ${FROM_SPOT[o.dir]}`]
/**
 * *16:14:21 UTC-kor a Sentinel-2C haladt át közvetlenül a pontod fölött, 786 km magasan* / *…haladt el 786 km magasan,
 * a pontodtól 61 km-re nyugatra*: the sentence up to (not including) what closes it
 */
const crossedAt = (o: { sat: string; altKm: number; offset?: Offset; time: string; zone: string }): Part[] =>
  o.offset
    ? [...when(o), ' haladt el ', km(o.altKm), ' magasan, ', ...fromSpot(o.offset)]
    : [...when(o), ' haladt át közvetlenül a pontod fölött, ', km(o.altKm), ' magasan']

const pass: typeof en = {
  // The Hungarian abbreviations, clockwise from north (É észak, K kelet, D dél, Ny nyugat); at most 5 characters.
  compass16: {
    n: 'É',
    nne: 'ÉÉK',
    ne: 'ÉK',
    ene: 'KÉK',
    e: 'K',
    ese: 'KDK',
    se: 'DK',
    sse: 'DDK',
    s: 'D',
    ssw: 'DDNy',
    sw: 'DNy',
    wsw: 'NyDNy',
    w: 'Ny',
    wnw: 'NyÉNy',
    nw: 'ÉNy',
    nnw: 'ÉÉNy',
  },

  // ── a geostationary scan ─────────────────────────────────────────────────────────────────
  geo: {
    // The seat arrives in international notation (*0.2°W*): our noun *hosszúságon* follows it, and the article before
    // it comes from az()'s digit rule (*a 0.2°W*, *az 1.5°E*, *a 140.8°E*). Without a cadence nothing is said about
    // how often (never *folyamatosan*, which would claim more).
    sits: (o: { sat: string; altKm: number; seat?: string; cadenceMin?: number }): Rich => [
      `${Az(o.sat)} ${o.sat} nem halad át. `,
      num(f.int(o.altKm), 'km-rel'),
      o.seat !== undefined ? ` az Egyenlítő fölött áll, ${az(o.seat)} ${o.seat} hosszúságon, és ` : ' az Egyenlítő fölött áll, és ',
      ...(o.cadenceMin
        ? f.plural<Part[]>(o.cadenceMin, { one: ['percenként '], other: [num(f.int(o.cadenceMin), 'percenként'), ' '] })
        : []),
      'végigpásztázza a Föld alatta lévő teljes oldalát.',
    ],
    // The place stays bare before the postposition *fölé*; "at about" is the clock and *körül*.
    reached: (o: { place: string; time: string; zone: string; heading: Compass8 }): Rich => [
      'Ennek a pásztázásnak a vonala ',
      num(o.time, o.zone),
      ` körül ért ${o.place} fölé, ${TOWARD[o.heading]} felé haladva.`,
    ],
    infrared: 'Itt sötét volt, ezért ez infravörös felvétel: a felhőtetők hőmérséklet szerint, a hidegebb a világosabb.',
  },

  // ── a pass with a picture („Figyelte”) ───────────────────────────────────────────────────
  crossed: (o: { sat: string; altKm: number; offset?: Offset; time: string; zone: string; heading: Compass8; speedKmS: number }): Rich => [
    ...crossedAt(o),
    `; ${TOWARD[o.heading]} felé tartott, `,
    num(f.dec(o.speedKmS, 2), 'km/s'),
    ' sebességgel.',
  ],
  // *A műhold VIIRS képalkotója*: the satellite's imager, by its name (a bare *A VIIRS képalkotója* reads as the imager
  // of something called VIIRS); the place is *ezt a helyet*, because an accusative needs our own noun.
  mosaic: (o: { sensor: string; place: string; gsdM: number }): Rich => [
    `A műhold ${o.sensor} képalkotója végigpásztázta ezt a helyet, és a felvétel bekerült a NASA napi valós színű mozaikjába, képpontonként `,
    num(f.int(o.gsdM), 'm'),
    ' felbontással.',
  ],
  // *A radarja*: the satellite is still the topic after the crossing sentence. *sötétben* closes the sentence.
  radarImaged: (o: { deg: number; place: string; gsdM: number; dark: boolean }): Rich => [
    'A radarja ',
    num(f.dec(o.deg, 1), '°-kal'),
    ' oldalra nézve készített felvételt erről a helyről, képpontonként ',
    num(f.int(o.gsdM), 'm'),
    o.dark ? ' felbontással, sötétben.' : ' felbontással.',
  ],
  // No subject pronoun: the sentence stays on the satellite (§2.4).
  lookingDown: 'Egyenesen lefelé nézett.',
  lookingOff: (deg: number): Rich => ['A függőlegestől ', num(f.dec(deg, 1), '°'), ' eltéréssel nézett.'],
  // *a teljes felvételen*: the archive's whole scene, not the spot.
  cloudCover: (pct: number): Rich => ['Felhőzet a teljes felvételen: ', num(f.int(pct), '%'), '.'],

  // ── „Valószínűleg figyelte” ──────────────────────────────────────────────────────────────
  likely: {
    // The crossing without its heading clause; the swath is a sentence of its own, with *a pontod* as its subject.
    crossed: (o: { sat: string; altKm: number; offset?: Offset; time: string; zone: string; swathKm?: number }): Rich => [
      ...crossedAt(o),
      '.',
      ...(o.swathKm ? [' A pontod ', ...theWide(o.swathKm), ' esett.'] : []),
    ],
    archiveFailed: 'Nappal volt, így bizonyára rögzítette ezt a pontot. Az archívumban most nem lehetett keresni.',
    noScene:
      'Ehhez az áthaladáshoz nincs felvétel. A Sentinel-2 csak a szárazföldet és a part menti vizeket rögzíti, és lehet, hogy ezt a pontot nem ütemezte be.',
    notYet:
      'Nappal volt, így szinte biztosan rögzítette ezt a pontot. ' +
      'Ennek az áthaladásnak még egyetlen felvételét sem tették közzé; az archívumok egy napot vagy többet is késhetnek.',
    dark: 'Itt sötét volt. Az időjárási képalkotók éjjel is pásztáznak, infravörösben, így a felhőidet látta, nem az utcáidat.',
    mosaicUnconfirmed: 'A NASA ehhez az áthaladáshoz tartozó napi mozaikját a pontodon nem sikerült megerősíteni.',
    // *A felvételei*: the possessive names the satellite again; the impersonal plural is the passive (§2.2).
    notPublished: 'A felvételei időjárás-előrejelzésekhez készülnek; megmutatható képként nem teszik közzé őket.',
  },

  // ── „Ide nézhetett” ──────────────────────────────────────────────────────────────────────
  could: {
    withinView: (o: { sat: string; time: string; zone: string; offset?: Offset }): Rich => [
      ...when(o),
      ' haladt el látótávolságon belül, ',
      ...(o.offset ? [...fromSpot(o.offset), '.'] : ['közvetlenül a pontod fölött.']),
    ],
    // The place opens the sentence, bare (§5.1); after it *Az üzemeltetője* names the satellite's side again.
    insideSwath: (o: { place: string; swathKm: number }): Rich => [
      `${o.place} `,
      ...theWide(o.swathKm),
      ' esett. Az üzemeltetője nem teszi közzé, hol készített felvételt, így nem tudhatjuk, készített-e.',
    ],
    // With an open archive (Sentinel-1) we looked and found nothing: *róla* is the place of the sentence before.
    radar: (o: { place: string; deg?: number; openArchive: boolean }): Rich => [
      'A radar átlát a felhőn és a sötétségen. ',
      ...(o.deg === undefined ? ['Feltérképezhette ezt a helyet.'] : [num(f.dec(o.deg, 1), '°-kal'), ' oldalra nézve feltérképezhette ezt a helyet.']),
      o.openArchive ? ' Ebből az áthaladásból nem találtunk róla közzétett felvételt.' : ' Nem tudhatjuk, megtette-e.',
    ],
    // *figyelhette*: the product's verb in the potential, definite because *ezt a helyet* is its object (§9.1).
    camera: (o: { place: string; deg?: number }): Rich => [
      ...(o.deg === undefined
        ? ['Egyenesen lefelé nézve figyelhette ezt a helyet.']
        : ['A függőlegestől ', num(f.dec(o.deg, 1), '°-kal'), ' eltérve figyelhette ezt a helyet.']),
      ' Nem tudhatjuk, megtette-e.',
    ],
  },

  // ── „Elhaladt fölötte” ───────────────────────────────────────────────────────────────────
  // Where in your sky it stood is the lative (*tőled délnyugatra*): *délnyugat felé* after *haladt el* would read as
  // where it was heading. Near the zenith a direction means nothing: *szinte pontosan a fejed fölött* (the reader is
  // the place here).
  overhead: (o: { sat: string; altKm: number; time: string; zone: string; elevationDeg: number; toward?: Compass8 }): Rich => [
    ...when(o),
    ' haladt el ',
    km(o.altKm),
    o.toward === undefined ? ' magasan, ' : ` magasan, tőled ${FROM_SPOT[o.toward]}, `,
    num(f.int(o.elevationDeg), '°-kal'),
    o.toward === undefined ? ' a horizontod fölött, szinte pontosan a fejed fölött.' : ' a horizontod fölött.',
  ],
  // *Nálad*: the reader really is there. The station is the dropped subject of *szelte át*.
  darkStation: 'Nálad sötét volt. Ha az állomást még érte a napfény, fényes, egyenletes pontként szelte át az eged.',
}
export default pass
