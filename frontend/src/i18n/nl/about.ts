/**
 * Dutch copy for the About page ("Hoe het werkt", src/ui/pages/AboutPage.tsx; see src/i18n/en/about.ts, and
 * docs/i18n/nl.md §3.7 "About", which gives the title, the section names, the answers, the privacy rows and the
 * credit lines word for word). Native review changed seven of those rows, each by the guide's own rules: the index
 * entry `Hoe we overvluchten vinden` (fits the narrow index on one line), `Zijn dit alle satellieten?` (the natural
 * question, checklist 19), `de waarnemingen van de US Space Force` (no English `tracking`, §9), the closed compound
 * `standaardbaanmodel` (§6), `waar het noorden ligt` (no clipped ending), `Zoomen (in het vergrote beeld)` (the
 * condition, not a verb) and the footer's `Op basis van openbare data.` (no third `gemaakt` beside `Gemaakt door`).
 *
 * Why it reads this way: About is the most conversational surface, but the register is the same `je` and `we` as
 * everywhere (§1), in the owner's short, plain sentences. The stressed forms appear only where Dutch stresses them
 * (`Kunnen ze mij zien?`, `Jij staat er niet op.`). `foto` stands only where the thing is certainly a Sentinel-2 or
 * Landsat photo (daylight cameras, touch-ups, which way is up, clouds); anything that can be radar, a mosaic or a
 * full-disc frame is a `beeld` (§4.2). The quoted verdict is the could title's participle phrase, lowercase, in curly
 * quotes (§5). Numbers mirror the English: digits where it has digits, words where it spells them (`elke zes uur`,
 * `zeven dagen`, `30 tot 45 graden`, §2), and a number never parts from its unit (U+00A0). The loaded count and the
 * fetch stamp arrive as mono parts, the count grouped by fmt('nl'), the ISO stamp kept as it is (§6). The licence
 * attribution lines stay English in the page itself; only the credit prose is Dutch, with OpenStreetMap's Dutch
 * wording (`© OpenStreetMap-bijdragers`).
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('nl')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

const about: typeof en = {
  bar: 'Over',
  close: 'Sluiten',
  sectionsLabel: 'Onderdelen',
  /** "Hoe het / *werkt*." (§3.1): the accent on the verb, the full stop outside it */
  title: [['Hoe het'], [accent('werkt'), '.']] as Rich[],
  lede: 'Kies ergens op aarde een gebied van belang op basis van naam, coördinaten, begrenzingskader of GeoJSON. Novus combineert actuele milieutelemetrie voor meerdere gevaren, de geometrie van satellietpassages en openbare satellietbeelden, allemaal op basis van open data.',

  /** Sentence case, never title case (§6); no article in `Hoe we overvluchten vinden`, so it fits the index column */
  sections: {
    short: 'De korte versie',
    method: 'Hoe Novus een gebied bewaakt',
    words: 'Wat de labels betekenen',
    accuracy: 'Grenzen en nauwkeurigheid',
    privacy: 'Privacy',
    credits: 'Met dank aan',
    keys: 'Toetsenbord',
  },

  short: {
    live: {
      term: 'Welke gegevens zijn live?',
      text: 'Milieutelemetrie wordt voortdurend bijgewerkt: weer, luchtkwaliteit en rivierafvoer van Open-Meteo en GloFAS; thermische hotspots van NASA FIRMS; aardbevingen van USGS; en gebeurtenissen van NASA EONET. Optische satellietbeelden verschijnen pas uren tot enkele dagen na de opname in openbare archieven.',
    },
    /** The stressed `mij` and `Jij` (§1); `er niet op staan` is the idiom for not being in a picture */
    seeMe: {
      term: 'Wat is er op de beelden te onderscheiden?',
      text: 'Openbare optische beelden van Sentinel-2 hebben 10 m per pixel; Landsat en Sentinel-1 hebben 15–20 m. Individuele mensen of voertuigen zijn dus niet te onderscheiden. Novus onderzoekt gebieden van 10, 25 of 50 km op milieuomstandigheden, niet voor bewaking.',
    },
    every: {
      term: 'Welke sensoren en satellieten worden gevolgd?',
      text: 'Ongeveer 400 openbare beeld-, radar-, weer- en bemande satellieten van CelesTrak, plus de actieve thermische VIIRS-sensoren NOAA-20 en NOAA-21. Bronnen die in 2026 zijn uitgefaseerd (MODIS Terra en VIIRS S-NPP) zijn weggelaten; militaire of particuliere observatiedoelen zijn niet openbaar.',
    },
  },

  method: {
    /** The link stays on CelesTrak's name; US Space Force is a name and stays; its tracking is `waarnemingen` (§9) */
    orbits: [
      'Elk object in een baan om de aarde heeft een openbare reeks getallen die zijn baan beschrijft. ',
      link('CelesTrak'),
      ' publiceert die op basis van de waarnemingen van de US Space Force, en we halen elke zes uur een verse kopie op.',
    ] as AboutPart[],
    /** "Deze pagina laadde 16.893 objecten, opgehaald 2026-11-08 03:34Z." The participle does not change with the count */
    loaded: (count: number, stamp: string): AboutPart[] => [
      'Deze pagina laadde ',
      num(f.int(count)),
      ` ${f.plural(count, { one: 'object', other: 'objecten' })}, opgehaald `,
      num(stamp),
      '.',
    ],
    sgp4: 'Novus berekent met SGP4 de banen van satellieten over de afgelopen zeven dagen om passages boven je interessegebied te vinden. Tegelijk beoordeelt Novus het risico op bosbrand, GloFAS-overstromingsanomalieën, hittestress volgens Rothfusz, verzadiging van oppervlakkige afstroming en de druk van synoptische stormen.',
    facts: {
      straightDown: {
        term: 'Recht naar beneden',
        text: 'Sentinel-2 en Landsat kijken recht naar beneden naar een strook grond van ongeveer 290 km breed bij Sentinel-2 en 185 km bij Landsat. Je gebied moet binnen die strook liggen.',
      },
      /** Quotes the could verdict as a lowercase phrase in “ ” (§5) */
      tilting: {
        term: 'Kantelbare camera’s',
        text: 'Commerciële optische sensoren kunnen 30 tot 45 graden van hun baan af draaien. Ligt een gebied binnen bereik, dan markeert Novus de passage als “had hierheen kunnen wijzen”.',
      },
      /** `foto`: a daylight camera's picture is certainly a photo (§4.2) */
      daylight: { term: 'Zonlicht', text: 'Optische camera’s hebben zonlicht nodig. Een passage in het donker levert nooit een zichtbaar beeld op.' },
      /** Radar is never a `foto`; `de satelliet` and `de radar` instead of a pronoun (§5) */
      radar: {
        term: 'Radar',
        text: 'Sentinel-1 heeft een C-band-synthetic-aperture-radar die microgolven uitzendt en de terugverstrooiing registreert, ook door wolken en in het donker. Ruw terrein en bouwwerken zijn licht; kalm water is donker.',
      },
      /** "frame" is a full-disc `beeld` here, not a time-lapse `frame` (§4.1) */
      weather: {
        term: 'Weersatellieten',
        text: 'Geostationaire beeldvormers staan boven de evenaar en scannen elke 10 tot 30 minuten een halfrond. Je gebied blijft doorlopend in beeld voor het weer zodra de elevatie boven 5 graden ligt.',
      },
      observability: {
        term: 'SAR-prioriteit bij bewolking',
        text: 'Als de gemiddelde optische bewolking boven 40% uitkomt (of er geen heldere optische beelden zijn), doet Novus geen uitspraken over wat door wolken aan het zicht wordt onttrokken en krijgt Sentinel-1-SAR-radar een hogere prioriteit in de waarneembaarheidsbadge en de bewijsbundel.',
      },
      hazards: {
        term: 'Geverifieerde situatierapporten [E1..E7]',
        text: 'Elk situatierapport koppelt claims rechtstreeks aan bewijsbadges die op de server zijn geverifieerd ([E1] tot en met [E7]). Die omvatten gevarenscores, weer aan het aardoppervlak, luchtkwaliteit, baandekking, thermische hotspots van FIRMS, IPCC Tier-1-blootstelling en rivierafvoer van GloFAS.',
      },
    },
    archives:
      'De beelden komen van Microsoft Planetary Computer, Element 84 Earth Search, NASA GIBS en EUMETSAT Meteosat. Edge-endpoints (/api/analyze, /api/firms, /api/planetary, /api/insights) combineren livegegevens over weer, luchtkwaliteit, overstromingen, hitte en wereldwijde gevaren.',
    photoFacts: {
      touchUps: {
        term: 'Bewerking',
        text: 'Scènes van Sentinel-2 en Landsat worden voor weergave kleurbalans gegeven, gladgestreken en licht verscherpt, op elke tegel op dezelfde manier. Er wordt niets toegevoegd of weggehaald.',
      },
      /** The photo viewer's north arrow is labelled N in Dutch too; the sentence ends on what it shows (§2) */
      whichWayUp: {
        term: 'Waar boven is',
        text: 'Uitsneden van Sentinel-2 en Landsat behouden het UTM-kaartraster van het archief voor die locatie, waardoor het noorden een paar graden van verticaal kan afwijken. De N-pijl geeft het ware noorden aan.',
      },
    },
  },

  /**
   * After each verdict's definition, as the next sentence (§3.5). The could line answers the definition's
   * `De exploitant zegt niet of er gekeken is.`
   */
  verdictMore: {
    imaged: 'Wat we tonen, is het echte beeld.',
    likely: 'Het beeld is nog niet openbaar, of het is afgekeurd vanwege wolken.',
    could: 'Of dat ook echt gebeurd is, valt niet te weten.',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: 'Precieze posities',
      text: 'Openbare baanelementen zijn tot op ongeveer een kilometer nauwkeurig en wijken dagelijks iets af, waardoor voorspelde passagetijden enkele seconden kunnen verschuiven.',
    },
    secret: { term: 'Particuliere en militaire systemen', text: 'Commerciële opdrachten voor beelden met hoge resolutie en geclassificeerde ruimtevaartuigen staan niet in openbare archieven.' },
    clouds: {
      term: 'Wolken',
      text: 'Veel optische passages leggen alleen wolken vast. Novus controleert 64×64 SCL/QA_PIXEL-maskers boven het doelgebied en onthoudt zich van optische beoordelingen zodra de bewolking boven 40% uitkomt.',
    },
    screening: {
      term: 'Reikwijdte van gevarenscreening',
      text: 'Gevarenindices meten het algemene omgevingsgevaar, niet lokale overstromingsweringen, ontstekingsoorzaken of technische inspecties. Blootstellingsschattingen gebruiken een uniforme IPCC Tier-1-biomassadichtheid (150 tC/ha), en VIIRS met 375 m resolutie detecteert actieve warmteafwijkingen, geen afgekoelde brandsporen.',
    },
    delays: { term: 'Vertraging', text: 'Weer-, GloFAS-, FIRMS-, USGS- en EONET-gegevens worden voortdurend bijgewerkt, maar publicatie van optische archiefbeelden kan uren tot twee dagen duren.' },
  },

  /** Exactly as exact as the English: no softening, no inflating (§8) */
  privacy: {
    where: { term: 'Waar het draait', text: 'De baanberekeningen en weergave van de globe draaien in je browser; de edge-routes van Novus (/api/analyze, /api/firms, /api/planetary, /api/insights) combineren openbare gevaren- en milieugegevens.' },
    kept: {
      term: 'Wat we bewaren',
      text: 'Vastgezette Watchlist-gebieden bewaren het gekozen plaatslabel, afgeronde coördinaten, de straal en momentopnamescores via optionele Supabase-RPC’s of browseropslag. Geaggregeerde gebruikstellingen tellen alleen cellen van ongeveer 10 km en gedeelde weergaven, zonder IP-adressen of trackingcookies.',
    },
    others: {
      term: 'Wie er nog meer gegevens ontvangt',
      text: 'Ingebouwde gegevensfragmenten lossen de meeste plaatsnamen offline op; online zoekopdrachten vragen Open-Meteo, Photon of Nominatim op. Beeld- en gevarenbronnen maken verbinding met Planetary Computer, Element 84, NASA (GIBS, FIRMS, EONET), USGS, EUMETSAT, Copernicus CDSE en, indien ingesteld, Gemini of Earth Engine.',
    },
    links: {
      term: 'Deellinks',
      text: 'Alleen aangemaakt wanneer je een briefing of passage deelt. Iedereen met de link ziet de plaatsnaam, coördinaten afgerond op ongeveer 1 km en de gedeelde passage of samenvatting.',
    },
  },

  /**
   * Product, agency, licence and people's names as they are; `van` for "by", `via` where the English has it, no
   * possessive `’s` (§6). Landsat's 15 m band is named as the photo viewer names it (lightbox.panTitle).
   */
  credits: {
    madeBy: { who: 'Gemaakt door', text: (handle: string): AboutPart[] => ['', link(handle), ' op X'] },
    support: { who: 'Steunen', text: [link('Help Novus gratis te houden :)')] as AboutPart[] },
    monitoring: {
      who: 'Gevaren en klimaat',
      text: 'Open-Meteo weer en luchtkwaliteit, Copernicus GloFAS-overstromingen; NASA FIRMS VIIRS van NOAA-20/21; USGS aardbevingsgevaren; NASA EONET-gebeurtenissen.',
    },
    gibs: 'Beelden van NASA GIBS, onderdeel van EOSDIS. GOES via NOAA en CIRA, Himawari via JMA.',
    archives: {
      who: 'Archieven',
      text: 'Microsoft Planetary Computer en Element 84 Earth Search; de panchromatische band van Landsat (15 m) uit het Copernicus Data Space Ecosystem.',
    },
    orbits: { who: 'Banen', text: 'Baanelementen van CelesTrak. SGP4 via satellite.js.' },
    placeNames: { who: 'Plaatsnamen', text: 'Photon van komoot. Kaartgegevens © OpenStreetMap-bijdragers (ODbL).' },
    textures: { who: 'Aardtexturen', text: 'Solar System Scope (CC BY 4.0), op basis van Blue Marble en Black Marble van NASA.' },
    type: { who: 'Letters', text: 'Instrument Sans en Serif van Instrument, Martian Mono van Evil Martians (SIL OFL).' },
  },

  /** Infinitives, no pronoun (§1); `beeld` and `vergroten` as the photo viewer says them (zoom: `in het vergrote beeld`) */
  keys: {
    search: 'Een plek zoeken',
    suggestions: 'Door de suggesties gaan',
    choose: 'Kiezen',
    passes: 'Door de overvluchten gaan',
    photos: 'Vorig / volgend beeld',
    expand: 'Beeld vergroten',
    zoom: 'Zoomen (in het vergrote beeld)',
    play: 'De herhaling afspelen of pauzeren',
    back: 'Terug, of sluiten',
    help: 'Deze pagina',
  },
  /** The names on Dutch keyboards' caps (§4.1: `Spatie`, never `Space`) */
  keyNames: { enter: 'Enter', space: 'Spatie', esc: 'Esc' },

  /** `Gemaakt door`, never the calque `Gebouwd door` (§9); the note beside it avoids a third `gemaakt` */
  builtBy: (handle: string): AboutPart[] => ['Gemaakt door ', link(handle)],
  footerNote: 'Gebaseerd op openbare baan-, aardobservatie- en gevarentelemetrie. We beheren geen van deze sensoren.',
}

export default about
