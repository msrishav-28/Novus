/**
 * Italian copy for the About page ("Come funziona", src/ui/pages/AboutPage.tsx; see src/i18n/en/about.ts, and
 * docs/i18n/it.md §1, §2, §3.6, §3.7, which give the title, lede, section headings, fact terms and verdict lines word
 * for word and are the authority on every one).
 *
 * Why it reads this way: the page talks to one reader in tu, and the product is *noi* (*Calcoliamo*, *Conserviamo*),
 * plain and conversational as the owner's English is; nothing agrees with the reader (*Se eri a portata*, never *Sei
 * stato…*). The questions are the reader's own (*Un satellite può vedermi?*: with no subject, *Può vedermi?* reads as
 * the formal *Lei*), answered plainly (*No.*), never with *Tranquillo*.
 * The title is *Come / funziona.*, the accent on the verb, the full stop outside it. The quoted verdict is the results'
 * own title in « » (*«poteva puntare qui»*), lowercase mid-sentence as English writes it. *foto* only where the item is
 * certainly a Sentinel-2 or Landsat photograph; anything that may be radar or a weather frame is *immagine*. Swath is
 * *fascia* (never *striscia*), instruments look *dritto verso il basso*, radar looks *di lato*, and the geostationary
 * satellites *osservano*, the product verb. The privacy rows say exactly what the English says, with no legalese
 * (*Non lo leggiamo mai.*), and active *noi* verbs instead of *viene* passives. Licence lines, product, agency and
 * people's names stay as they are; OpenStreetMap's attribution stays in its English form (§4). Key caps are the names
 * printed on Italian keyboards (*Invio*, *Spazio*, *Esc*). The loaded count agrees with *oggetto* in all three CLDR
 * categories (the exact-million `many` takes *di* outside the mono number), and the ISO stamp follows *aggiornati al*
 * (*al* never elides before a year: every year from 2000 on starts with a consonant sound). A number never parts from
 * its unit (U+00A0).
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('it')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

const about: typeof en = {
  bar: 'Informazioni',
  close: 'Chiudi',
  sectionsLabel: 'Sezioni',
  /** "Come / *funziona*." (it.md §3.1): the accent on the verb, the full stop outside it */
  title: [['Come'], [accent('funziona'), '.']] as Rich[],
  lede: 'Scegli un’area di interesse in qualsiasi punto della Terra, per nome, coordinate, riquadro di delimitazione o GeoJSON. Novus combina telemetria ambientale in tempo reale su più rischi, geometria dei passaggi orbitali e immagini satellitari pubbliche, tutto basato su dati aperti.',

  sections: {
    short: 'La versione breve',
    method: 'Come Novus monitora un’area',
    /** ≤ 24 characters, as the other long ones: the index is a mono caps column of about 233 px at 1101 px */
    words: 'Cosa dicono le etichette',
    accuracy: 'Limiti e accuratezza',
    privacy: 'Privacy',
    credits: 'Crediti',
    keys: 'Tastiera',
  },

  short: {
    live: {
      term: 'Quali dati sono in tempo reale?',
      text: 'La telemetria ambientale si aggiorna continuamente: meteo, qualità dell’aria e portata dei fiumi da Open-Meteo e GloFAS; hotspot termici da NASA FIRMS; terremoti da USGS; eventi da NASA EONET. Le scene satellitari ottiche arrivano negli archivi pubblici da alcune ore a un paio di giorni dopo l’acquisizione.',
    },
    /** it.md §2, example 3, word for word */
    seeMe: {
      term: 'Cosa si distingue nelle immagini?',
      text: 'Le immagini ottiche pubbliche di Sentinel-2 hanno una risoluzione di 10 m per pixel, quelle di Landsat e Sentinel-1 di 15–20 m. Non si possono quindi distinguere singole persone o veicoli. Novus esamina aree di 10, 25 o 50 km per valutare le condizioni ambientali, non per sorvegliare.',
    },
    every: {
      term: 'Quali sensori e satelliti vengono seguiti?',
      text: 'Circa 400 satelliti pubblici per immagini, radar, meteo e con equipaggio da CelesTrak, più i sensori termici VIIRS attivi NOAA-20 e NOAA-21. Sono escluse le fonti dismesse nel 2026 (MODIS Terra e VIIRS S-NPP); gli obiettivi delle missioni militari o private non sono pubblici.',
    },
  },

  method: {
    /** The link stays on CelesTrak's name; US Space Force is a name and stays (feminine, as agencies are: *della*) */
    orbits: [
      'Ogni oggetto in orbita ha una serie di numeri pubblici che ne descrive la traiettoria. ',
      link('CelesTrak'),
      ' li pubblica in base ai dati di tracciamento della US Space Force, e ogni sei ore ne scarichiamo una copia aggiornata.',
    ] as AboutPart[],
    /** "Questa pagina ha caricato 16.893 oggetti, aggiornati al 2026-11-08 03:34Z." (the participle agrees with *oggetto*) */
    loaded: (count: number, stamp: string): AboutPart[] => [
      'Questa pagina ha caricato ',
      num(f.int(count)),
      f.plural(count, {
        one: ' oggetto, aggiornato al ',
        many: ' di oggetti, aggiornati al ',
        other: ' oggetti, aggiornati al ',
      }),
      num(stamp),
      '.',
    ],
    sgp4: 'Novus propaga con SGP4 le orbite di ogni satellite negli ultimi sette giorni per individuare i passaggi sulla tua area di interesse. Nel frattempo valuta il rischio di incendi boschivi, le anomalie di alluvione GloFAS, lo stress da calore secondo Rothfusz, la saturazione del deflusso superficiale e la pressione delle tempeste sinottiche.',
    facts: {
      straightDown: {
        term: 'Dritto verso il basso',
        text: 'Sentinel-2 e Landsat guardano dritto verso il basso su una fascia di terreno larga circa 290 km per Sentinel-2 e 185 km per Landsat. L’area deve trovarsi all’interno della fascia.',
      },
      /** Quotes the could verdict's title, «poteva puntare qui» (it.md §3.7), lowercase mid-sentence as English writes it */
      tilting: {
        term: 'Fotocamere orientabili',
        text: 'I sensori ottici commerciali possono ruotare di 30–45 gradi rispetto alla traiettoria. Se un’area è raggiungibile, Novus indica che il passaggio «avrebbe potuto puntare qui».',
      },
      daylight: {
        term: 'Luce del giorno',
        text: 'Le fotocamere ottiche hanno bisogno della luce solare. Un passaggio notturno non produce mai un’immagine visibile.',
      },
      /** Radar is never *foto* (it.md §4): *immagini*, shown in grey; *chiari* / *scuri* are tones here, not a sky state */
      radar: {
        term: 'Radar',
        text: 'Sentinel-1 trasporta un radar ad apertura sintetica in banda C che trasmette microonde e ne registra il retrodiffuso, anche attraverso le nuvole e al buio. I terreni accidentati e le strutture appaiono chiari; l’acqua calma appare scura.',
      },
      weather: {
        term: 'Satelliti meteo',
        text: 'I sensori geostazionari osservano un emisfero dall’equatore ogni 10–30 minuti. La tua area resta coperta dal meteo quando la sua elevazione supera i 5 gradi.',
      },
      observability: {
        term: 'Priorità SAR con copertura nuvolosa',
        text: 'Quando la copertura nuvolosa ottica media supera il 40% (o non ci sono scene ottiche senza nuvole), Novus evita conclusioni oscurate dalle nuvole e aumenta la priorità del radar SAR Sentinel-1 nell’indicatore di osservabilità e nel pacchetto di prove.',
      },
      hazards: {
        term: 'Bollettini verificati [E1..E7]',
        text: 'Ogni bollettino situazionale collega direttamente le proprie affermazioni a indicatori di prova verificati dal server ([E1]–[E7]), relativi a punteggi di rischio, meteo al suolo, qualità dell’aria, copertura orbitale, hotspot termici FIRMS, esposizione IPCC Tier-1 e portata fluviale GloFAS.',
      },
    },
    archives:
      'Le immagini provengono da Microsoft Planetary Computer, Element 84 Earth Search, NASA GIBS ed EUMETSAT Meteosat. Gli endpoint edge (/api/analyze, /api/firms, /api/planetary, /api/insights) uniscono i flussi in tempo reale di meteo, qualità dell’aria, alluvioni, calore e rischi globali.',
    photoFacts: {
      touchUps: {
        term: 'Ritocchi',
        text: 'Le scene Sentinel-2 e Landsat vengono bilanciate nei colori, uniformate e leggermente rese più nitide per la visualizzazione, allo stesso modo su ogni riquadro. Non aggiungiamo né rimuoviamo nulla.',
      },
      /** The photo viewer's north arrow is labelled N (gallery.north) */
      whichWayUp: {
        term: 'Dov’è il nord',
        text: 'I ritagli Sentinel-2 e Landsat mantengono la griglia cartografica UTM dell’archivio per il luogo, quindi il nord può discostarsi di qualche grado dalla verticale. La freccia N indica il nord geografico.',
      },
    },
  },

  /** After each verdict's definition, as the next sentence (it.md §3.6, word for word) */
  verdictMore: {
    imaged: 'Se la mostriamo, è l’immagine vera.',
    likely: 'La foto non è ancora pubblica, oppure è stata scartata per le nuvole.',
    could: 'Non c’è modo di sapere se l’ha fatto davvero.',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: 'Posizioni esatte',
      text: 'Gli elementi orbitali pubblici hanno una precisione di circa un chilometro e derivano leggermente ogni giorno, quindi gli orari previsti dei passaggi possono spostarsi di qualche secondo.',
    },
    secret: {
      term: 'Asset privati e militari',
      text: 'Le acquisizioni commerciali ad alta risoluzione e i veicoli spaziali classificati non compaiono negli archivi aperti.',
    },
    clouds: {
      term: 'Nuvole',
      text: 'Molti passaggi ottici catturano solo nuvole. Novus controlla maschere SCL/QA_PIXEL 64×64 sull’area obiettivo e si astiene dalle valutazioni ottiche quando la copertura nuvolosa supera il 40%.',
    },
    screening: {
      term: 'Ambito dell’analisi dei rischi',
      text: 'Gli indici misurano il pericolo ambientale circostante, non le difese locali contro le alluvioni, le cause d’innesco o le ispezioni tecniche. Le stime di esposizione usano una densità uniforme di biomassa IPCC Tier-1 (150 tC/ha), mentre VIIRS a 375 m rileva anomalie termiche attive, non tracce ormai fredde.',
    },
    delays: { term: 'Ritardi', text: 'I dati meteo, GloFAS, FIRMS, USGS ed EONET si aggiornano continuamente, ma la pubblicazione delle immagini ottiche d’archivio può richiedere da alcune ore a due giorni.' },
  },

  /** Exactly the English, no more and no less (it.md §8): plain words, no GDPR legalese */
  privacy: {
    where: { term: 'Dove funziona', text: 'I calcoli orbitali e il rendering del globo avvengono nel tuo browser; gli endpoint edge di Novus (/api/analyze, /api/firms, /api/planetary, /api/insights) aggregano fonti aperte di rischi e dati ambientali.' },
    kept: {
      term: 'Cosa conserviamo',
      text: 'Le aree fissate nella Watchlist salvano l’etichetta del luogo scelto, le coordinate arrotondate, il raggio e i punteggi dell’istantanea tramite RPC Supabase opzionali o nella memoria del browser. Le statistiche aggregate contano solo celle di circa 10 km e visualizzazioni condivise, senza indirizzi IP né cookie di tracciamento.',
    },
    others: {
      term: 'Chi altro riceve dati',
      text: 'I frammenti integrati risolvono offline la maggior parte dei nomi di luogo; le ricerche online interrogano Open-Meteo, Photon o Nominatim. Le fonti di immagini e rischi contattano Planetary Computer, Element 84, NASA (GIBS, FIRMS, EONET), USGS, EUMETSAT, Copernicus CDSE e, se configurati, Gemini o Earth Engine.',
    },
    links: {
      term: 'Link di condivisione',
      text: 'Vengono creati solo quando condividi un bollettino o un passaggio. Chi ha il link vede il nome del luogo, le coordinate arrotondate a circa 1 km e il passaggio o il riepilogo condiviso.',
    },
  },

  /** Product, agency, licence and people's names as they are; *via* stays *via* (it.md §4) */
  credits: {
    madeBy: { who: 'Realizzato da', text: (handle: string): AboutPart[] => ['', link(handle), ' su X'] },
    support: { who: 'Sostieni', text: [link('Aiuta Novus a restare gratuito :)')] as AboutPart[] },
    monitoring: {
      who: 'Rischi e clima',
      text: 'Meteo e qualità dell’aria Open-Meteo, alluvioni Copernicus GloFAS; NASA FIRMS VIIRS da NOAA-20/21; rischi sismici USGS; eventi NASA EONET.',
    },
    gibs: 'Immagini da NASA GIBS, parte di EOSDIS. GOES via NOAA e CIRA, Himawari via JMA.',
    archives: {
      who: 'Archivi',
      text: 'Microsoft Planetary Computer ed Element 84 Earth Search; la banda da 15 m di Landsat dal Copernicus Data Space Ecosystem.',
    },
    orbits: { who: 'Orbite', text: 'Elementi orbitali da CelesTrak. SGP4 di satellite.js.' },
    /** The attribution line stays in its English form, as the licence words it (it.md §4) */
    placeNames: { who: 'Nomi dei luoghi', text: 'Photon di komoot. Dati cartografici © OpenStreetMap contributors (ODbL).' },
    textures: { who: 'Texture della Terra', text: 'Solar System Scope (CC BY 4.0), da NASA Blue Marble e Black Marble.' },
    type: { who: 'Caratteri', text: 'Instrument Sans e Serif di Instrument, Martian Mono di Evil Martians (SIL OFL).' },
  },

  /** tu imperatives and noun labels, as the rest of the UI */
  keys: {
    search: 'Cerca un luogo',
    suggestions: 'Scorri i suggerimenti',
    choose: 'Scegli',
    passes: 'Scorri i passaggi',
    photos: 'Foto precedente / successiva',
    expand: 'Ingrandisci la foto',
    zoom: 'Zoom (con la foto ingrandita)',
    /** Space plays the pass's replay: a media control, so *Riproduci* (never the noun *il replay*) */
    play: 'Riproduci o metti in pausa il passaggio',
    back: 'Indietro o chiudi',
    help: 'Questa pagina',
  },
  /** The names printed on Italian keyboards' caps */
  keyNames: { enter: 'Invio', space: 'Spazio', esc: 'Esc' },

  /** "Built by", as the landing's credit says it (landing.builtBy): one phrase for the same credit */
  builtBy: (handle: string): AboutPart[] => ['Realizzato da ', link(handle)],
  footerNote: 'Basato su dati pubblici di orbite, osservazione della Terra e rischi ambientali. Non gestiamo nessuno di questi sensori.',
}

export default about
