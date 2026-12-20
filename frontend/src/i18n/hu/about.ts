/**
 * Hungarian copy for the About page ("Így működik.", src/ui/pages/AboutPage.tsx; see docs/i18n/hu.md §1, §2, §3.6,
 * §3.7, §4, §5, §8.1): every heading, paragraph, fact, credit and key.
 *
 * Why it reads this way:
 *  - The title is «Így / működik.»: a display headline is declarative with a full stop (§1.1), and «Hogyan működik.»
 *    would be a question that lost its mark. The accent is the verb, the full stop outside it.
 *  - About is the owner's plain voice: te, a little more conversational than the results, "we" only through the verb
 *    ending («kiszámoljuk», «megnézzük», «nem olvassuk ki») and «mi» only for contrast («mi pedig hatóránként…», «nem
 *    mi készítettük»). "Your" is the possessive suffix («a pontod», «a böngésződ», «a képernyődhöz»). The questions
 *    are the ones a reader would ask («Ez élő?», «Lát engem?», the guide's own). «Te nem vagy rajta.» keeps its
 *    pronoun on purpose: it is set against the car in the sentence before.
 *  - Glossary words throughout: «áthaladás», «képpont», «üzemeltető», «hatótávolságon belül», «irányítható kamera»,
 *    «követési adatok» (never «figyel» for tracking, §1.4). «fotó» only where the English says photo about Sentinel-2,
 *    Landsat or daylight cameras; anything that can be radar, a mosaic or a full-disc frame is «felvétel» (§0), so the
 *    lede, the archives paragraph, verdictMore, the privacy row and the footer say «felvétel». A spectral band is
 *    «csatorna», as in sats.ts and the pass view («sáv» is the swath).
 *  - "Spy satellites" is «felderítő műholdak», the Hungarian term for reconnaissance satellites: §2.3 keeps
 *    «kémműhold» out of the product.
 *  - The credits section is «Készítők és források»: its rows are the maker, the ask, the data's sources and the
 *    typefaces' makers, and «Források» alone would leave the first and the last out. An image is matched to the
 *    pass «amelyiken készült»: a pass is an event, it makes nothing.
 *  - The tilting row quotes the verdict's title in „…” («Ide nézhetett», §3.6); verdictMore is the next sentence after
 *    each definition from the 'verdicts' namespace, and «megtette-e» follows the could definition's «odanézett-e».
 *  - No name takes a suffix: satellites and services are subjects, stand after a colon, or lend the case to our noun
 *    («a Sentinel-1 radarjának», «az SGP4 nevű … pályamodellel», «a Nominatim szolgáltatáshoz»). The loaded count
 *    stands before its singular noun («16 893 objektumot»), zero is its own sentence («egyetlen objektumot sem»,
 *    §5.3), and the stamp follows a colon. The one exception is «az X-en»: fixed copy, and how Hungarian writes it.
 *  - The north arrow is «É», as the photo viewer labels it (gallery.ts). The privacy rows say exactly what the
 *    English says, with no reassurance added (§8.1); a cookie is «süti», which a host «elhelyez». Licence lines,
 *    product, agency and person names stay as they are; OpenStreetMap's credit is in its Hungarian form. A number
 *    is tied to its unit by a no-break space (§6.3).
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('hu')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

/** A count as it is set: grouped from five digits («16 893»), a fraction kept. */
const count = (n: number) => (Number.isInteger(n) ? f.int(n) : f.dec(n, 1))

const about: typeof en = {
  bar: 'Névjegy',
  close: 'Bezárás',
  sectionsLabel: 'Szakaszok',
  title: [['Így'], [accent('működik'), '.']] as Rich[],
  lede: 'Válassz egy érdeklődési területet bárhol a Földön név, koordináták, határoló téglalap vagy GeoJSON alapján. A Novus élő, több veszélytípust lefedő környezeti adatokat, a műhold-átvonulások geometriáját és nyilvános műholdképeket kapcsol össze, mindezt nyílt adatokból.',

  sections: {
    short: 'Röviden',
    method: 'Így figyeli a Novus a területet',
    words: 'Mit jelentenek a címkék',
    accuracy: 'Korlátok és pontosság',
    privacy: 'Adatvédelem',
    credits: 'Készítők és források',
    keys: 'Billentyűzet',
  },

  short: {
    live: {
      term: 'Mi frissül élőben?',
      text: 'A környezeti telemetria folyamatosan frissül: az Open-Meteo időjárási és levegőminőségi adatai, a GloFAS folyóvízhozama, a NASA FIRMS hőpontjai, az USGS földrengései és a NASA EONET eseményei. Az optikai műholdképek a rögzítés után néhány órával vagy akár két nappal kerülnek a nyilvános archívumokba.',
    },
    seeMe: {
      term: 'Mit lehet kivenni a képekből?',
      text: 'A nyilvános Sentinel-2 optikai képeken egy képpont 10\u00a0m, a Landsat és a Sentinel-1 képein 15–20\u00a0m. Így egyes emberek vagy járművek nem különíthetők el. A Novus 10, 25 vagy 50\u00a0km-es területeken vizsgálja a környezeti viszonyokat, nem megfigyelés céljából.',
    },
    every: {
      term: 'Mely érzékelőket és műholdakat követi?',
      text: 'A CelesTrak mintegy 400 nyilvános képalkotó, radaros, időjárási és személyzettel repülő műholdját, valamint az aktív NOAA-20 és NOAA-21 VIIRS hőérzékelőket. A 2026-ban leállított adatforrások (MODIS Terra és VIIRS S-NPP) kimaradnak, a katonai vagy magánmegbízású célpontok pedig nem nyilvánosak.',
    },
  },

  method: {
    orbits: [
      'Minden Föld körül keringő objektumhoz tartozik egy nyilvános számsor, amely leírja a pályáját. A ',
      link('CelesTrak'),
      ' az amerikai űrhaderő követési adataiból teszi közzé ezeket, mi pedig hatóránként letöltünk egy friss másolatot.',
    ] as AboutPart[],
    // The stamp after a colon, so it takes no suffix; zero is its own sentence (§5.3).
    loaded: (n: number, stamp: string): AboutPart[] =>
      n <= 0
        ? ['Ez az oldal egyetlen objektumot sem töltött be. A katalógus letöltve: ', num(stamp), '.']
        : ['Ez az oldal ', num(count(n)), '\u00a0objektumot töltött be. A katalógus letöltve: ', num(stamp), '.'],
    sgp4: 'A Novus az SGP4 modellel számítja végig a műholdak pályáját az elmúlt hét napra, hogy megtalálja a területed feletti áthaladásokat. Eközben értékeli az erdőtüzek veszélyét, a GloFAS árvízi anomáliáit, a Rothfusz szerinti hőstresszt, a felszíni lefolyás telítettségét és a nagytérségű viharok nyomását.',
    facts: {
      straightDown: {
        term: 'Egyenesen lefelé',
        text: 'A Sentinel-2 és a Landsat egyenesen lefelé néz: a Sentinel-2 körülbelül 290\u00a0km, a Landsat 185\u00a0km széles földsávot rögzít. A területednek ebbe a sávba kell esnie.',
      },
      tilting: {
        term: 'Irányítható kamerák',
        text: 'A kereskedelmi optikai érzékelők 30–45 fokkal el tudnak fordulni a pályájukhoz képest. Ha egy terület elérhető közelségben van, a Novus „ide irányulhatott” jelölést ad az áthaladásnak.',
      },
      daylight: {
        term: 'Nappali fény',
        text: 'Az optikai kameráknak napfényre van szükségük. Az éjszakai áthaladásból sosem lesz látható kép.',
      },
      radar: {
        term: 'Radar',
        text: 'A Sentinel-1 C-sávú szintetikus apertúrájú radart hordoz, amely mikrohullámokat bocsát ki, és rögzíti a visszaszóródásukat felhőn át és sötétben is. Az egyenetlen terep és az építmények világosak, a nyugodt víz sötét.',
      },
      weather: {
        term: 'Időjárási műholdak',
        text: 'A geostacionárius képalkotók az Egyenlítő fölött helyezkednek el, és 10–30 percenként pásztázzák a Föld egyik féltekéjét. A területed folyamatos időjárási lefedettséget kap, ha a látóhatár fölötti szöge meghaladja az 5 fokot.',
      },
      observability: {
        term: 'SAR-előny felhőzet esetén',
        text: 'Ha az átlagos optikai felhőborítottság meghaladja a 40%-ot, vagy nincs tiszta optikai felvétel, a Novus nem tesz felhő által takart állításokat, és előrébb sorolja a Sentinel-1 SAR-radart a megfigyelhetőségi jelvényben és a bizonyítékcsomagban.',
      },
      hazards: {
        term: 'Ellenőrzött helyzetjelentések [E1..E7]',
        text: 'Minden helyzetjelentés közvetlenül szerver által ellenőrzött bizonyítékjelvényekhez ([E1]–[E7]) kapcsolja az állításait. Ezek a veszélypontszámokat, a felszíni időjárást, a levegőminőséget, a pályalefedettséget, a FIRMS hőpontjait, az IPCC Tier-1 kitettséget és a GloFAS folyóvízhozamát fedik le.',
      },
    },
    archives:
      'A képek a Microsoft Planetary Computer, az Element 84 Earth Search, a NASA GIBS és az EUMETSAT Meteosat forrásaiból származnak. Az edge-végpontok (/api/analyze, /api/firms, /api/planetary, /api/insights) egyesítik az élő időjárási, levegőminőségi, árvízi, hő- és globális veszélyadatokat.',
    photoFacts: {
      touchUps: {
        term: 'Utómunka',
        text: 'A Sentinel-2- és Landsat-jelenetek színeit kiegyensúlyozzuk, simítjuk és enyhén élesítjük a megjelenítéshez, minden csempén egységesen. Semmit nem adunk hozzá, és semmit nem veszünk el.',
      },
      whichWayUp: {
        term: 'Merre van fönt',
        text: 'A Sentinel-2- és Landsat-kivágások megőrzik az archívum helyhez tartozó UTM térképi rácsát, ezért észak néhány fokkal eltérhet a függőlegestől. Az É nyíl a valódi északot jelöli.',
      },
    },
  },

  verdictMore: {
    imaged: 'Ha megmutatjuk, az maga a valódi felvétel.',
    likely: 'A felvétel még nem nyilvános, vagy a felhők miatt kidobták.',
    could: 'Nem tudhatjuk, tényleg megtette-e.',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: 'Pontos pozíciók',
      text: 'A nyilvános pályaelemek körülbelül egy kilométeres pontosságúak, és naponta kissé elcsúsznak, ezért a becsült áthaladási idők néhány másodperccel változhatnak.',
    },
    secret: {
      term: 'Magán- és katonai eszközök',
      text: 'A nagy felbontású kereskedelmi felvételek megrendelései és a minősített űreszközök nem szerepelnek a nyílt archívumokban.',
    },
    clouds: {
      term: 'Felhők',
      text: 'Sok optikai áthaladás csak felhőt rögzít. A Novus 64×64-es SCL/QA_PIXEL maszkokat ellenőriz a célterület felett, és 40%-nál nagyobb felhőborítottság esetén tartózkodik az optikai értékeléstől.',
    },
    screening: {
      term: 'A veszélyszűrés hatóköre',
      text: 'A veszélyindexek a környezeti veszély mértékét jelzik, nem a helyi árvízvédelmet, a gyújtó okokat vagy a műszaki vizsgálatokat. A kitettségbecslések egységes IPCC Tier-1 biomassza-sűrűséget használnak (150 tC/ha), a 375 m-es VIIRS pedig aktív hőanomáliákat észlel, nem kihűlt nyomokat.',
    },
    delays: { term: 'Késések', text: 'Az időjárási, GloFAS-, FIRMS-, USGS- és EONET-adatok folyamatosan frissülnek, az optikai archívumképek közzététele viszont néhány órától két napig tarthat.' },
  },

  privacy: {
    where: { term: 'Hol működik', text: 'A pályaszámítás és a földgömb megjelenítése a böngésződben fut; a Novus edge-végpontjai (/api/analyze, /api/firms, /api/planetary, /api/insights) nyílt veszély- és környezeti adatokat összesítenek.' },
    kept: {
      term: 'Mit tárolunk',
      text: 'A rögzített Figyelőlista-területek a választott hely címkéjét, kerekített koordinátáit, sugarát és pillanatkép-pontszámait tárolják opcionális Supabase RPC-kben vagy a böngésző tárhelyén. Az összesített használati számlálók csak a körülbelül 10\u00a0km-es cellákat és a megosztott nézeteket számolják, IP-címek és követő sütik nélkül.',
    },
    others: {
      term: 'Ki kap még adatot',
      text: 'A beépített adatcsomagok a legtöbb helynevet offline oldják fel; az online keresések az Open-Meteo, a Photon vagy a Nominatim szolgáltatást kérdezik le. A kép- és veszélyadatok forrásai a Planetary Computerhez, az Element 84-hez, a NASA-hoz (GIBS, FIRMS, EONET), az USGS-hez, az EUMETSAT-hoz, a Copernicus CDSE-hez, valamint beállítás esetén opcionálisan a Geminihez vagy az Earth Engine-höz kapcsolódnak.',
    },
    links: {
      term: 'Megosztási linkek',
      text: 'Csak akkor jönnek létre, ha megosztasz egy tájékoztatót vagy áthaladást. A link birtokosa látja a hely nevét, az 1\u00a0km-re kerekített koordinátákat, valamint a megosztott áthaladást vagy összefoglalót.',
    },
  },

  credits: {
    madeBy: { who: 'Készítette', text: (handle: string): AboutPart[] => ['', link(handle), ' az X-en'] },
    support: { who: 'Támogatás', text: [link('Segíts, hogy a Novus ingyenes maradjon :)')] as AboutPart[] },
    monitoring: {
      who: 'Veszélyek és éghajlat',
      text: 'Open-Meteo időjárás és levegőminőség, Copernicus GloFAS árvizek; NASA FIRMS VIIRS a NOAA-20/21-ről; USGS földrengésveszélyek; NASA EONET események.',
    },
    gibs: 'A felvételek a NASA GIBS szolgáltatásából származnak, amely az EOSDIS része. GOES a NOAA és a CIRA, Himawari a JMA révén.',
    archives: {
      who: 'Archívumok',
      text: 'Microsoft Planetary Computer és Element 84 Earth Search; a Landsat 15\u00a0m-es csatornája a Copernicus Data Space Ecosystem rendszeréből.',
    },
    orbits: { who: 'Pályák', text: 'Pályaelemek: CelesTrak. SGP4: satellite.js.' },
    placeNames: { who: 'Helynevek', text: 'Photon: komoot. Térképadatok © OpenStreetMap közreműködők (ODbL).' },
    textures: {
      who: 'Földtextúrák',
      text: 'Solar System Scope (CC BY 4.0), a NASA Blue Marble és Black Marble képei alapján.',
    },
    type: {
      who: 'Betűtípusok',
      text: 'Instrument Sans és Serif: Instrument. Martian Mono: Evil Martians (SIL OFL).',
    },
  },

  keys: {
    search: 'Hely keresése',
    suggestions: 'Lépkedés a javaslatok között',
    choose: 'Kiválasztás',
    passes: 'Lépkedés az áthaladások között',
    photos: 'Előző / következő felvétel',
    expand: 'Felvétel megnyitása nagyban',
    zoom: 'Nagyítás (nagyban megnyitva)',
    play: 'Visszajátszás indítása vagy szüneteltetése',
    back: 'Vissza vagy bezárás',
    help: 'Ez az oldal',
  },
  keyNames: { enter: 'Enter', space: 'Szóköz', esc: 'Esc' },

  builtBy: (handle: string): AboutPart[] => ['Készítette: ', link(handle)],
  footerNote: 'Nyilvános pálya-, földmegfigyelési és veszélyadatokra épül. Egyik érzékelőt sem mi üzemeltetjük.',
}
export default about
