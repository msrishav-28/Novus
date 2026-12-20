/**
 * German copy for the About page („Wie das funktioniert“, src/ui/pages/AboutPage.tsx; see src/i18n/en/about.ts, and
 * docs/i18n/de.md §3.7, which gives the bar, title, lede, section headings, the short answers, the tilting row, where
 * it runs, what we keep, the credit and the key names word for word, and §3.6 for the verdicts' longer word).
 *
 * Why it reads this way: About keeps the hero's voice, *du* in full plain sentences, never *Sie* (§1.1), and *wir* for
 * what the product does, keeps or cannot see. No sentence opens with a capitalised *Sie* or *Ihr* as a pronoun, which
 * would read as formal address (§1.4): the secret-satellites row says *Hier tauchen sie nicht auf.* No pronoun points
 * back to a bare satellite name (§5.2): Sentinel-1's row goes through *Das Radar an Bord … es*. *Bild* is the umbrella
 * word wherever the item can be radar, a mosaic or a full-disc frame; *Foto* only where English means the optical
 * pictures of Sentinel-2 and Landsat, or a camera's (§4.1, §9.1). Off-nadir's *Senkrechte* is never used for a
 * picture's top: north "off straight up" is *nicht genau nach oben*. The loaded count is a mono part grouped by
 * fmt('de'), with both plural forms and a *keine* for zero (§5.3); the fetch stamp is ISO and stays as it is. The
 * privacy rows say exactly what the English says, no more and no less (§8): *auf etwa 10 km genau*, never *anonym*,
 * and no number compound inside these plain lines (*15 m pro Pixel*, not *15-m-Kanal*, §6.1). Key caps are *Enter*,
 * *Leertaste*, *Esc*; OpenStreetMap's credit is its German form (*OpenStreetMap-Mitwirkende*). Typography: „…“
 * quotes, a no-break space (U+00A0) between a number and its unit or noun, no dashes in prose (§6.1).
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('de')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

const about: typeof en = {
  bar: 'Info',
  close: 'Schließen',
  sectionsLabel: 'Abschnitte',
  /** `Wie das` / `*funktioniert*.` (§3.7): the accent on the verb, the full stop outside it */
  title: [['Wie das'], [accent('funktioniert'), '.']] as Rich[],
  lede: 'Wähle überall auf der Erde ein Untersuchungsgebiet aus: nach Namen, Koordinaten, Begrenzungsrahmen oder GeoJSON. Novus verbindet aktuelle Umweltdaten zu mehreren Gefahren, berechnete Satellitenüberflüge und öffentliche Satellitenbilder, alles auf Basis offener Daten.',

  sections: {
    short: 'Kurz gesagt',
    method: 'Wie Novus ein Gebiet überwacht',
    words: 'Was die Begriffe bedeuten',
    accuracy: 'Grenzen und Genauigkeit',
    privacy: 'Datenschutz',
    credits: 'Quellen',
    keys: 'Tastatur',
  },

  short: {
    live: {
      term: 'Was ist live?',
      text: 'Umweltdaten werden laufend aktualisiert: Wetter, Luftqualität und Flussabfluss von Open-Meteo und GloFAS, thermische Hotspots von NASA FIRMS, Erdbeben von USGS und Ereignisse von NASA EONET. Optische Satellitenbilder erscheinen erst Stunden bis einige Tage nach der Aufnahme in öffentlichen Archiven.',
    },
    seeMe: {
      term: 'Was lässt sich auf den Bildern erkennen?',
      text: 'Öffentliche optische Sentinel-2-Bilder haben 10 m pro Pixel, Landsat und Sentinel-1 15 bis 20 m. Einzelne Menschen oder Fahrzeuge sind daher nicht erkennbar. Novus prüft Gebiete mit 10, 25 oder 50 km Durchmesser auf Umweltbedingungen, nicht zur Überwachung.',
    },
    every: {
      term: 'Welche Sensoren und Satelliten werden erfasst?',
      text: 'Etwa 400 öffentliche Bild-, Radar-, Wetter- und bemannte Satelliten von CelesTrak sowie die aktiven thermischen VIIRS-Sensoren NOAA-20 und NOAA-21. Eingestellte Datenquellen von 2026 (MODIS Terra und VIIRS S-NPP) sind nicht enthalten; militärische und private Beobachtungsziele sind nicht öffentlich.',
    },
  },

  method: {
    /** The link stays on CelesTrak's name; "tracking" is *Bahnverfolgung*, never *Tracking* (§2.4) */
    orbits: [
      'Zu jedem Objekt im Orbit gibt es öffentliche Zahlen, die seine Bahn beschreiben. ',
      link('CelesTrak'),
      ' veröffentlicht sie auf Basis der Bahnverfolgung durch die US Space Force, und wir holen uns alle sechs Stunden eine frische Kopie.',
    ] as AboutPart[],
    /** „Diese Seite hat 16.893 Objekte geladen, abgerufen am 2026-11-08 03:34Z.“; zero says *keine Objekte* (§5.3) */
    loaded: (count: number, stamp: string): AboutPart[] =>
      count === 0
        ? ['Diese Seite hat keine Objekte geladen, abgerufen am ', num(stamp), '.']
        : [
            'Diese Seite hat ',
            num(f.int(count)),
            ` ${f.plural(count, { one: 'Objekt', other: 'Objekte' })} geladen, abgerufen am `,
            num(stamp),
            '.',
          ],
    sgp4: 'Novus berechnet mit SGP4 die Satellitenbahnen der vergangenen sieben Tage, um Überflüge über deinem Gebiet zu finden. Gleichzeitig bewertet Novus Waldbrandgefahr, GloFAS-Hochwasseranomalien, Hitzestress nach Rothfusz, Oberflächenabfluss-Sättigung und den Druck großräumiger Stürme.',
    facts: {
      straightDown: {
        term: 'Senkrecht nach unten',
        text: 'Sentinel-2 und Landsat blicken senkrecht nach unten auf einen etwa 290 km breiten Streifen bei Sentinel-2 und 185 km bei Landsat. Dein Gebiet muss innerhalb dieses Streifens liegen.',
      },
      /** Quotes the could verdict's title as the results show it, in „…“ (§3.7) */
      tilting: {
        term: 'Schwenkbare Kameras',
        text: 'Kommerzielle optische Sensoren können um 30 bis 45 Grad von der Flugbahn wegschwenken. Liegt ein Gebiet in Reichweite, kennzeichnet Novus den Überflug mit „Hätte hierher zeigen können“.',
      },
      /** A camera's picture in the dark: *Foto* is honest here (optical only) */
      daylight: {
        term: 'Tageslicht',
        text: 'Optische Kameras brauchen Sonnenlicht. Ein nächtlicher Überflug liefert nie ein sichtbares Bild.',
      },
      /**
       * *Das Radar an Bord … es*, never a pronoun after the bare name (§5.2); radar is never *Foto*. *und wir zeigen sie
       * in Graustufen*, not *darum*: the grey is not a consequence of the images being public
       */
      radar: {
        term: 'Radar',
        text: 'Sentinel-1 trägt ein C-Band-SAR-Radar, das Mikrowellen aussendet und deren Rückstreuung aufzeichnet, auch durch Wolken und bei Dunkelheit. Raues Gelände und Bauwerke erscheinen hell, ruhiges Wasser dunkel.',
      },
      weather: {
        term: 'Wettersatelliten',
        text: 'Geostationäre Imager stehen über dem Äquator und erfassen alle 10 bis 30 Minuten eine Erdhalbkugel. Liegt dein Gebiet mehr als 5 Grad über dem Horizont, bleibt es ständig im Wetterbild.',
      },
      observability: {
        term: 'SAR-Vorrang bei Wolken',
        text: 'Liegt die mittlere optische Bewölkung über 40 % oder gibt es keine wolkenfreien optischen Bilder, verzichtet Novus auf Aussagen, die durch Wolken verdeckt wären, und stuft Sentinel-1-SAR im Beobachtbarkeitshinweis und Evidenzpaket höher ein.',
      },
      hazards: {
        term: 'Verifizierte Lageberichte [E1..E7]',
        text: 'Jeder Lagebericht verknüpft seine Aussagen direkt mit serverseitig verifizierten Evidenzhinweisen ([E1] bis [E7]): Gefahrenwerte, Bodenwetter, Luftqualität, Satellitenabdeckung, thermische Hotspots von FIRMS, Exposition nach IPCC Tier 1 und GloFAS-Flussabfluss.',
      },
    },
    archives:
      'Die Bilder stammen von Microsoft Planetary Computer, Element 84 Earth Search, NASA GIBS und EUMETSAT Meteosat. Edge-Endpunkte (/api/analyze, /api/firms, /api/planetary, /api/insights) bündeln aktuelle Wetter-, Luftqualitäts-, Hochwasser-, Wärme- und globale Gefahrenmeldungen.',
    photoFacts: {
      /** *farblich abgestimmt*, the time-lapse note's words for the same toning (§3.8) */
      touchUps: {
        term: 'Nachbearbeitung',
        text: 'Sentinel-2- und Landsat-Szenen werden für die Anzeige auf jeder Kachel gleichmäßig farblich abgestimmt, geglättet und leicht geschärft. Es wird nichts hinzugefügt oder entfernt.',
      },
      /** "N arrow": the photo viewer's north arrow, labelled N in German too; "straight up" is the picture's top */
      whichWayUp: {
        term: 'Wo oben ist',
        text: 'Sentinel-2- und Landsat-Ausschnitte behalten das UTM-Kartengitter des Archivs für den Ort bei. Norden kann daher um ein paar Grad von der Senkrechten abweichen. Der N-Pfeil zeigt nach geografisch Nord.',
      },
    },
  },

  /** The next sentence after each verdict's definition (§3.6); *sie* in `could` is the definition's *Kamera* */
  verdictMore: {
    imaged: 'Was wir zeigen, ist das echte Bild.',
    likely: 'Das Bild ist noch nicht öffentlich, oder es wurde wegen Wolken verworfen.',
    could: 'Ob sie es wirklich getan hat, lässt sich von außen nicht sagen.',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: 'Genaue Positionen',
      text: 'Öffentliche Bahnelemente sind auf etwa einen Kilometer genau und driften täglich leicht ab. Vorhergesagte Überflugzeiten können sich daher um einige Sekunden verschieben.',
    },
    /** Never a sentence opening on *Sie* (§1.4) */
    secret: {
      term: 'Private und militärische Systeme',
      text: 'Kommerzielle Aufträge für hochauflösende Aufnahmen und klassifizierte Raumfahrzeuge erscheinen nicht in offenen Archiven.',
    },
    clouds: {
      term: 'Wolken',
      text: 'Viele optische Überflüge erfassen nur Wolken. Novus prüft 64×64-SCL-/QA_PIXEL-Masken über dem Zielgebiet und enthält sich optischer Aussagen, wenn die Bewölkung 40 % übersteigt.',
    },
    screening: {
      term: 'Umfang der Gefahrenprüfung',
      text: 'Gefahrenindizes messen die allgemeine Umweltgefahr, nicht lokale Hochwasserschutzmaßnahmen, Zündursachen oder technische Inspektionen. Expositionsschätzungen verwenden eine einheitliche IPCC-Tier-1-Biomassedichte (150 tC/ha), und VIIRS erkennt mit 375 m aktive Wärme-Anomalien statt erkalteter Brandspuren.',
    },
    delays: { term: 'Verzögerungen', text: 'Wetter-, GloFAS-, FIRMS-, USGS- und EONET-Daten werden laufend aktualisiert; optische Archivbilder können jedoch Stunden bis zwei Tage bis zur Veröffentlichung brauchen.' },
  },

  /**
   * Exactly the English, no more and no less (§3.7, §8). *beides ohne Cookies*: the tail covers the counting and the
   * measuring, never only the page's loading
   */
  privacy: {
    where: { term: 'Wo es läuft', text: 'Bahnberechnungen und Globusdarstellung laufen in deinem Browser. Die Novus-Edge-Endpunkte (/api/analyze, /api/firms, /api/planetary, /api/insights) bündeln offene Gefahren- und Umweltdaten.' },
    kept: {
      term: 'Was wir speichern',
      text: 'Angeheftete Watchlist-Gebiete speichern deine Ortsbezeichnung, gerundete Koordinaten, den Radius und Snapshot-Werte über optionale Supabase-RPCs oder im Browserspeicher. Aggregierte Nutzungszahlen erfassen nur Zellen von ungefähr 10 km und geteilte Ansichten, ohne IP-Adressen oder Tracking-Cookies.',
    },
    others: {
      term: 'Wer sonst noch Zugriff hat',
      text: 'Die meisten Ortsnamen werden offline aus eingebauten Datenbeständen aufgelöst; Online-Suchen fragen Open-Meteo, Photon oder Nominatim ab. Bild- und Gefahrenquellen verbinden sich mit Planetary Computer, Element 84, NASA (GIBS, FIRMS, EONET), USGS, EUMETSAT und Copernicus CDSE sowie optional mit Gemini oder Earth Engine, sofern eingerichtet.',
    },
    links: {
      term: 'Links zum Teilen',
      text: 'Ein Link wird nur erstellt, wenn du einen Lagebericht oder Überflug teilst. Alle mit dem Link sehen den Ortsnamen, auf etwa 1 km gerundete Koordinaten und den geteilten Überflug oder die Zusammenfassung.',
    },
  },

  /** Product, agency, licence and people's names as they are; agencies take their article (§5.2) */
  credits: {
    madeBy: { who: 'Gemacht von', text: (handle: string): AboutPart[] => ['', link(handle), ' auf GitHub'] },
    support: { who: 'Unterstützen', text: [link('Hilf mit, dass Novus kostenlos bleibt :)')] as AboutPart[] },
    monitoring: {
      who: 'Gefahren und Klima',
      text: 'Open-Meteo Wetter und Luftqualität sowie Copernicus GloFAS Hochwasser; NASA FIRMS VIIRS von NOAA-20/21; USGS Erdbebengefahren; NASA EONET.',
    },
    gibs: 'Bilder vom NASA-Dienst GIBS, einem Teil von EOSDIS. GOES über die NOAA und das CIRA, Himawari über die JMA.',
    archives: {
      who: 'Archive',
      text: 'Microsoft Planetary Computer und Element 84 Earth Search; der Landsat-Kanal mit 15 m pro Pixel aus dem Copernicus Data Space Ecosystem.',
    },
    orbits: { who: 'Bahnen', text: 'Bahnelemente von CelesTrak. SGP4 von satellite.js.' },
    /** OpenStreetMap's German attribution */
    placeNames: { who: 'Ortsnamen', text: 'Photon von komoot. Kartendaten © OpenStreetMap-Mitwirkende (ODbL).' },
    textures: { who: 'Erdtexturen', text: 'Solar System Scope (CC BY 4.0), auf Basis von NASA Blue Marble und Black Marble.' },
    type: { who: 'Schriften', text: 'Instrument Sans und Serif von Instrument, Martian Mono von Evil Martians (SIL OFL).' },
  },

  /** Infinitives for actions (§1.1), in the words the app uses for them (*Bild vergrößern*, *Wiedergabe starten*) */
  keys: {
    search: 'Ort suchen',
    suggestions: 'Durch die Vorschläge gehen',
    choose: 'Auswählen',
    passes: 'Durch die Überflüge gehen',
    photos: 'Voriges / nächstes Bild',
    expand: 'Bild vergrößern',
    zoom: 'Zoomen (im vergrößerten Bild)',
    play: 'Wiedergabe starten oder anhalten',
    back: 'Zurück oder schließen',
    help: 'Diese Seite',
  },
  /** The common names of the keys (§3.7): some German keyboards print *Eingabe* on Enter */
  keyNames: { enter: 'Enter', space: 'Leertaste', esc: 'Esc' },

  builtBy: (handle: string): AboutPart[] => ['Von ', link(handle)],
  footerNote: 'Auf Basis öffentlicher Bahn-, Erdbeobachtungs- und Gefahrenmeldungen. Keiner dieser Sensoren wird von uns betrieben.',
}

export default about
