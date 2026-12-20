/**
 * Spanish copy for the About page ("Cómo funciona", src/ui/pages/AboutPage.tsx; see src/i18n/en/about.ts, and
 * docs/i18n/es.md, which is the authority on every word here and gives the title, the section names, the verdict lines,
 * the privacy terms and the credit prose word for word).
 *
 * Why it reads this way: the page talks to one reader in tú, plainly, with an implied *nosotros* in the verbs
 * (*calculamos*, *no podemos ver*), never the pronoun (es.md §1). The questions name their subject (*¿Puede verme un
 * satélite?*), because a bare third-person verb reads as usted. *foto* only in a sentence that names Sentinel-2, Landsat
 * or daylight cameras; anything that can be radar, a mosaic or a geostationary frame is *imagen* (§4). The searched
 * place is *el lugar que elegiste* or *el punto exacto*, never *tu punto* (§9). The privacy rows say exactly what the
 * English says and promise nothing more (*una zona aproximada de 10 km*, *ninguna cookie propia*, *nunca* only where
 * the English has "never", §8). Numbers typed into the text keep a no-break space before their unit (*10 m*); the
 * loaded count and the fetch stamp arrive as mono parts, the count grouped by fmt('es'), the stamp kept as it is.
 * The licence attribution lines stay English in the page itself; only the credit prose is translated (§8).
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('es')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

const about: typeof en = {
  bar: 'Acerca de',
  close: 'Cerrar',
  sectionsLabel: 'Secciones',
  /** "Cómo / *funciona*." (es.md, decisions log 39): the accent on the word that means "works", the full stop outside it */
  title: [['Cómo'], [accent('funciona'), '.']] as Rich[],
  lede: 'Elige una zona de interés en cualquier lugar de la Tierra por nombre, coordenadas, cuadro delimitador o GeoJSON. Novus combina telemetría ambiental en directo sobre múltiples peligros, geometría de pasos orbitales e imágenes satelitales públicas, todo con datos abiertos.',

  /** es.md, decisions log 39 */
  sections: {
    short: 'En resumen',
    method: 'Cómo Novus vigila una zona',
    words: 'Qué significan las etiquetas',
    accuracy: 'Límites y precisión',
    privacy: 'Privacidad',
    credits: 'Créditos',
    keys: 'Teclado',
  },

  short: {
    live: {
      term: '¿Qué datos están en directo?',
      text: 'La telemetría ambiental se actualiza continuamente: meteorología, calidad del aire y caudal fluvial de Open-Meteo y GloFAS; focos térmicos de NASA FIRMS; terremotos de USGS y eventos de NASA EONET. Las escenas ópticas de satélite llegan a los archivos públicos entre unas horas y un par de días después de capturarse.',
    },
    /** es.md §2 (before and after): the subject named, *auto* for every region, the quietly uncanny ending */
    seeMe: {
      term: '¿Qué pueden distinguir las imágenes?',
      text: 'Las imágenes ópticas públicas de Sentinel-2 tienen 10 m por píxel, y las de Landsat y Sentinel-1, entre 15 y 20 m. Por eso no permiten distinguir personas ni vehículos. Novus analiza zonas de 10, 25 o 50 km para evaluar condiciones ambientales, no para vigilar.',
    },
    every: {
      term: '¿Qué sensores y satélites se siguen?',
      text: 'Unos 400 satélites públicos de imagen, radar, meteorología y vuelos tripulados de CelesTrak, además de los sensores térmicos VIIRS activos NOAA-20 y NOAA-21. Se omiten las fuentes retiradas en 2026 (MODIS Terra y VIIRS S-NPP), y los objetivos de observación militares o privados no son públicos.',
    },
  },

  method: {
    /** The link stays on CelesTrak's name; US Space Force is a name and stays */
    orbits: [
      'Cada objeto en órbita tiene un conjunto público de números que describe su trayectoria. ',
      link('CelesTrak'),
      ' los publica a partir de los datos de seguimiento de la US Space Force. Cada seis horas descargamos una copia nueva.',
    ] as AboutPart[],
    /** "Esta página cargó 16 893 objetos, descargados el 2026-11-08 03:34Z." The participle agrees with the count */
    loaded: (count: number, stamp: string): AboutPart[] => [
      'Esta página cargó ',
      num(f.int(count)),
      ` ${f.plural(count, { one: 'objeto, descargado', many: 'objetos, descargados', other: 'objetos, descargados' })} el `,
      num(stamp),
      '.',
    ],
    sgp4: 'Novus propaga las órbitas de cada satélite con SGP4 durante los últimos siete días para encontrar los pasos sobre tu zona de interés, mientras evalúa a la vez el peligro de incendios forestales, las anomalías de inundación de GloFAS, el estrés térmico según Rothfusz, la saturación de escorrentía y la presión de tormentas sinópticas.',
    facts: {
      straightDown: {
        term: 'Directamente hacia abajo',
        text: 'Sentinel-2 y Landsat miran directamente hacia abajo, a una franja de terreno de unos 290 km de ancho en Sentinel-2 y 185 km en Landsat. La zona de interés debe quedar dentro de esa franja.',
      },
      /** Quotes the could verdict's title as the results show it, in “ ” (es.md §3.5) */
      tilting: {
        term: 'Cámaras orientables',
        text: 'Los sensores ópticos comerciales pueden girar entre 30 y 45 grados fuera de su trayectoria. Si una zona queda a su alcance, Novus marca el paso como «podría haber apuntado aquí».',
      },
      /** The second sentence is es.md §4's (photo) */
      daylight: {
        term: 'Luz del día',
        text: 'Las cámaras ópticas necesitan luz solar. Un paso nocturno nunca produce una imagen visible.',
      },
      /** Radar is never *foto* (es.md §4) */
      radar: {
        term: 'Radar',
        text: 'Sentinel-1 lleva un radar de apertura sintética de banda C que transmite microondas y registra su retrodispersión a través de las nubes y en la oscuridad. El terreno abrupto y las estructuras aparecen claros; el agua tranquila, oscura.',
      },
      /** "frame" is *imagen* (es.md §4) */
      weather: {
        term: 'Satélites meteorológicos',
        text: 'Los satélites geoestacionarios observan un hemisferio cada 10 a 30 minutos desde encima del ecuador. Tu zona mantiene cobertura meteorológica continua cuando su elevación supera los 5 grados.',
      },
      observability: {
        term: 'Prioridad SAR cuando las nubes impiden observar',
        text: 'Cuando la cobertura nubosa óptica media supera el 40 % (o no hay escenas ópticas despejadas), Novus se abstiene de hacer afirmaciones ocultas por las nubes y da prioridad al radar SAR de Sentinel-1 en el indicador de observabilidad y el paquete de evidencias.',
      },
      hazards: {
        term: 'Informes verificados [E1..E7]',
        text: 'Cada informe situacional vincula sus afirmaciones directamente con indicadores de evidencia verificados en el servidor ([E1] a [E7]), sobre puntuaciones de peligro, meteorología de superficie, calidad del aire, cobertura orbital, focos térmicos de FIRMS, exposición IPCC de nivel 1 y caudal fluvial de GloFAS.',
      },
    },
    archives:
      'Las imágenes proceden de Microsoft Planetary Computer, Element 84 Earth Search, NASA GIBS y EUMETSAT Meteosat. Los endpoints (/api/analyze, /api/firms, /api/planetary, /api/insights) combinan datos en directo de meteorología, calidad del aire, inundaciones, focos térmicos y peligros globales.',
    photoFacts: {
      touchUps: {
        term: 'Retoques',
        text: 'Ajustamos el color de las escenas de Sentinel-2 y Landsat, las suavizamos y las enfocamos ligeramente para mostrarlas, de forma uniforme en cada tesela. No añadimos ni quitamos nada.',
      },
      /** The photo viewer's north arrow is labelled N (*norte*), as in English */
      whichWayUp: {
        term: 'Dónde está el norte',
        text: 'Los recortes de Sentinel-2 y Landsat conservan la cuadrícula cartográfica UTM del archivo para cada lugar, así que el norte puede desviarse unos grados de la vertical. La flecha N señala el norte geográfico.',
      },
    },
  },

  /** After each verdict's definition, as the next sentence (es.md §3.5, "About, one more line") */
  verdictMore: {
    imaged: 'Si la mostramos, es la imagen real.',
    likely: 'La imagen aún no es pública o se descartó por las nubes.',
    could: 'No hay forma de saber si lo hizo.',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: 'Posiciones exactas',
      text: 'Los elementos orbitales públicos tienen una precisión de alrededor de un kilómetro y se desvían ligeramente cada día, así que la hora prevista de un paso puede cambiar unos segundos.',
    },
    secret: { term: 'Activos privados y militares', text: 'Las tareas comerciales de alta resolución y las naves espaciales clasificadas no aparecen en los archivos abiertos.' },
    clouds: {
      term: 'Nubes',
      text: 'Muchos pasos ópticos captan solo nubes. Novus comprueba máscaras SCL/QA_PIXEL de 64×64 sobre el objetivo y se abstiene de evaluar imágenes ópticas si la nubosidad supera el 40 %.',
    },
    screening: {
      term: 'Alcance del análisis de peligros',
      text: 'Los índices miden el peligro ambiental general, no las defensas locales contra inundaciones, las causas de ignición ni las inspecciones de ingeniería. Las estimaciones de exposición usan una densidad uniforme de biomasa IPCC de nivel 1 (150 tC/ha), y VIIRS, con 375 m de resolución, detecta anomalías térmicas activas, no cicatrices frías.',
    },
    delays: { term: 'Retrasos', text: 'Los datos meteorológicos, GloFAS, FIRMS, USGS y EONET se actualizan continuamente, pero las imágenes ópticas de archivo pueden tardar de unas horas a dos días en publicarse.' },
  },

  /** Exactly the English, no more and no less (es.md §8) */
  privacy: {
    where: { term: 'Dónde funciona', text: 'Los cálculos orbitales y la representación del globo se ejecutan en tu navegador; los endpoints de Novus (/api/analyze, /api/firms, /api/planetary, /api/insights) agregan fuentes abiertas de peligros y medioambiente.' },
    kept: {
      term: 'Qué guardamos',
      text: 'Las zonas fijadas en la lista de seguimiento guardan la etiqueta del lugar elegido, coordenadas redondeadas, radio y puntuaciones de la instantánea mediante RPC opcionales de Supabase o almacenamiento del navegador. Las métricas de uso agregadas solo cuentan celdas de unos 10 km y vistas compartidas, sin direcciones IP ni cookies de seguimiento.',
    },
    others: {
      term: 'Quién más recibe datos',
      text: 'Los fragmentos integrados resuelven sin conexión la mayoría de los nombres de lugares; las búsquedas en línea consultan Open-Meteo, Photon o Nominatim. Las fuentes de imágenes y peligros contactan con Planetary Computer, Element 84, NASA (GIBS, FIRMS, EONET), USGS, EUMETSAT, Copernicus CDSE y, si se configuran, Gemini o Earth Engine.',
    },
    links: {
      term: 'Enlaces para compartir',
      text: 'Solo se crean al compartir un informe o un paso. Quien tenga el enlace ve el nombre del lugar, las coordenadas redondeadas a aproximadamente 1 km y el paso o resumen compartido.',
    },
  },

  /** Product, agency, licence and people's names as they are; the prose is es.md §8's, OpenStreetMap's own Spanish wording */
  credits: {
    madeBy: { who: 'Hecho por', text: (handle: string): AboutPart[] => ['', link(handle), ' en GitHub'] },
    support: { who: 'Apoyo', text: [link('Ayuda a que Novus siga siendo gratis :)')] as AboutPart[] },
    monitoring: {
      who: 'Peligros y clima',
      text: 'Meteorología y calidad del aire de Open-Meteo, e inundaciones de Copernicus GloFAS; NASA FIRMS VIIRS de NOAA-20/21; peligros sísmicos de USGS; eventos de NASA EONET.',
    },
    gibs: 'Imágenes de GIBS de la NASA, parte de EOSDIS. GOES a través de la NOAA y CIRA; Himawari, de la JMA.',
    archives: {
      who: 'Archivos',
      text: 'Microsoft Planetary Computer y Element 84 Earth Search; la banda de 15 m de Landsat, del Copernicus Data Space Ecosystem.',
    },
    orbits: { who: 'Órbitas', text: 'Elementos orbitales de CelesTrak. SGP4, de satellite.js.' },
    placeNames: { who: 'Nombres de lugares', text: 'Photon, de komoot. Datos del mapa © colaboradores de OpenStreetMap (ODbL).' },
    textures: { who: 'Texturas de la Tierra', text: 'Solar System Scope (CC BY 4.0), a partir de Blue Marble y Black Marble, de la NASA.' },
    type: { who: 'Tipografía', text: 'Instrument Sans y Serif, de Instrument; Martian Mono, de Evil Martians (SIL OFL).' },
  },

  /** Infinitives, no address (es.md §1); *imagen* and *Ampliar* as the viewer says them (§4) */
  keys: {
    search: 'Buscar un lugar',
    suggestions: 'Moverse por las sugerencias',
    choose: 'Elegir',
    passes: 'Recorrer las pasadas',
    photos: 'Imagen anterior / siguiente',
    expand: 'Ampliar la imagen',
    zoom: 'Acercar o alejar la imagen ampliada',
    play: 'Reproducir o pausar la repetición',
    back: 'Volver o cerrar',
    help: 'Esta página',
  },
  /** The names printed on Spanish keyboards' caps (es.md §4: *Enter*, *Espacio*, *Esc*; never *Intro*) */
  keyNames: { enter: 'Enter', space: 'Espacio', esc: 'Esc' },

  builtBy: (handle: string): AboutPart[] => ['Creado por ', link(handle)],
  footerNote: 'Con datos orbitales, de observación de la Tierra y de peligros ambientales públicos. No operamos ninguno de estos sensores.',
}

export default about
