/**
 * French copy for the About page («Comment ça marche», src/ui/pages/AboutPage.tsx; see src/i18n/en/about.ts, and
 * docs/i18n/fr.md §3.7, which gives the title, lede, sections, short answers, the tilting row and the privacy opening
 * word for word, and §3.6 for the verdicts' longer word).
 *
 * Why it reads this way: About is *vous*, plain and conversational but declarative; the visitor's own questions use
 * *on* or the first person (*Peut-on me voir ?*), and the product's *we* is *nous* for what it does, keeps or cannot
 * see (§1.1). Nothing agrees with *vous* or a satellite name (§1.3): Sentinel-1's sentence goes through *son radar …
 * il*, the weather row through *quelques-uns* (the term's *satellites*). The searched spot is *l’endroit choisi*,
 * echoing the lede's *Choisissez un endroit*. *image* is the umbrella word wherever the item can be radar, a mosaic or
 * a full-disc frame; *photo* only for Sentinel-2 and Landsat pictures (§3.9). *Fauchée* is glossed once, in the
 * straight-down row (§2.1). Counts are digits even in prose (*toutes les 6 heures*, *les 7 derniers jours*, §2.2),
 * the loaded count arrives as a mono part grouped by fmt('fr') with every plural form, and the fetch stamp stays as it
 * is. The privacy rows say exactly what the English says. Key caps are *Entrée*, *Espace*, *Échap*; OpenStreetMap's
 * attribution is its French form. Typography: U+00A0 before a colon and between a number and its unit or noun,
 * U+202F before ; ? and inside « », one colon per sentence.
 */
import type en from '../en/about'
import type { AboutPart, LinkPart } from '../en/about'
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'

const f = fmt('fr')

const link = (...parts: Part[]): LinkPart => ({ link: parts })

/** "1 objet, récupéré", "16 893 objets, récupérés", "1 000 000 d’objets, récupérés": the form follows the number shown. */
const objects = (count: number) =>
  f.plural(Math.round(count), {
    one: '\u00a0objet, récupéré le ',
    many: '\u00a0d’objets, récupérés le ',
    other: '\u00a0objets, récupérés le ',
  })

const about: typeof en = {
  bar: 'À propos',
  close: 'Fermer',
  sectionsLabel: 'Sections',
  /** «Comment ça / *marche*.» (§3.7): the accent on the verb, the full stop outside it */
  title: [['Comment ça'], [accent('marche'), '.']] as Rich[],
  lede: 'Choisissez une zone d’intérêt n’importe où sur Terre, par son nom, ses coordonnées, son rectangle englobant ou son GeoJSON. Novus combine des données environnementales en direct couvrant plusieurs risques, la géométrie des passages orbitaux et des images satellitaires publiques, uniquement à partir de données ouvertes.',

  sections: {
    short: 'L’essentiel',
    method: 'Comment Novus surveille une zone',
    words: 'Ce que veulent dire les libellés',
    accuracy: 'Limites et précision',
    privacy: 'Confidentialité',
    credits: 'Crédits',
    keys: 'Clavier',
  },

  short: {
    live: {
      term: 'Quelles données sont en direct\u202f?',
      text: 'Les données environnementales sont actualisées en continu\u00a0: météo, qualité de l’air et débit des cours d’eau par Open-Meteo et GloFAS\u00a0; foyers thermiques par NASA FIRMS\u00a0; séismes par l’USGS\u00a0; événements par NASA EONET. Les images optiques arrivent dans les archives publiques quelques heures à deux jours après leur capture.',
    },
    seeMe: {
      term: 'Que peut-on distinguer sur les images\u202f?',
      text: 'Les images optiques publiques de Sentinel-2 ont une résolution de 10\u00a0m par pixel, celles de Landsat et Sentinel-1 de 15 à 20\u00a0m. On ne peut donc pas y distinguer des personnes ou des véhicules. Novus analyse des zones de 10, 25 ou 50\u00a0km pour évaluer les conditions environnementales, pas pour surveiller.',
    },
    every: {
      term: 'Quels capteurs et satellites sont suivis\u202f?',
      text: 'Environ 400 satellites publics d’imagerie, radar, météo et habités provenant de CelesTrak, ainsi que les capteurs thermiques VIIRS actifs NOAA-20 et NOAA-21. Les sources retirées en 2026 (MODIS Terra et VIIRS S-NPP) sont exclues, et les cibles de missions militaires ou privées ne sont pas publiques.',
    },
  },

  method: {
    /** The link stays on CelesTrak's name; *l’US Space Force* takes its article in prose (§4.1) */
    orbits: [
      'Pour chaque objet en orbite, un jeu de nombres public décrit sa trajectoire. ',
      link('CelesTrak'),
      ' les publie d’après le suivi de l’US Space Force, et nous en récupérons une copie à jour toutes les 6\u00a0heures.',
    ] as AboutPart[],
    /** «Cette page a chargé 16 893 objets, récupérés le 2026-11-08 03:34Z.» (*récupérés* agrees with *objets*) */
    loaded: (count: number, stamp: string): AboutPart[] => [
      'Cette page a chargé ',
      num(f.int(count)),
      objects(count),
      num(stamp),
      '.',
    ],
    sgp4: 'Novus propage les orbites de chaque satellite avec SGP4 sur les sept derniers jours afin de trouver les passages au-dessus de votre zone d’intérêt. En parallèle, il évalue le risque d’incendie, les anomalies d’inondation GloFAS, le stress thermique selon Rothfusz, la saturation du ruissellement et la pression des tempêtes synoptiques.',
    facts: {
      /** Glosses *fauchée* once, for the rest of the product (§2.1); never *bande* (§4.1) */
      straightDown: {
        term: 'À la verticale',
        text: 'Sentinel-2 et Landsat regardent droit vers le sol sur une fauchée d’environ 290\u00a0km pour Sentinel-2 et 185\u00a0km pour Landsat. Votre zone doit se trouver dans cette fauchée.',
      },
      /** Quotes the could verdict's title as the results show it, in « » (§3.7) */
      tilting: {
        term: 'Caméras orientables',
        text: 'Les capteurs optiques commerciaux peuvent pivoter de 30 à 45\u00a0degrés hors de leur trajectoire. Si une zone est à leur portée, Novus signale que le passage «\u202faurait pu pointer ici\u202f».',
      },
      daylight: {
        term: 'Lumière du jour',
        text: 'Les caméras optiques ont besoin de la lumière du soleil. Un passage de nuit ne produit jamais d’image visible.',
      },
      /** Radar is never *photo*; one colon per sentence (§2.2) */
      radar: {
        term: 'Radar',
        text: 'Sentinel-1 embarque un radar à synthèse d’ouverture en bande C qui émet des micro-ondes et enregistre leur rétrodiffusion, à travers les nuages comme dans l’obscurité. Les terrains accidentés et les structures apparaissent clairs, l’eau calme sombre.',
      },
      weather: {
        term: 'Satellites météo',
        text: 'Les imageurs géostationnaires restent au-dessus de l’équateur et balayent un hémisphère toutes les 10 à 30\u00a0minutes. Votre zone bénéficie d’une couverture météo continue lorsque son élévation dépasse 5\u00a0degrés.',
      },
      observability: {
        term: 'Priorité SAR quand les nuages masquent',
        text: 'Lorsque la couverture nuageuse optique moyenne dépasse 40\u00a0% (ou qu’aucune scène optique dégagée n’existe), Novus s’abstient de tirer des conclusions masquées par les nuages et augmente la priorité du radar SAR de Sentinel-1 dans l’indicateur d’observabilité et le dossier de preuves.',
      },
      hazards: {
        term: 'Bulletins vérifiés [E1..E7]',
        text: 'Chaque bulletin de situation relie directement ses affirmations à des indicateurs de preuve vérifiés côté serveur ([E1] à [E7]) couvrant les scores de risque, la météo de surface, la qualité de l’air, la couverture orbitale, les foyers thermiques FIRMS, l’exposition IPCC Tier-1 et le débit fluvial GloFAS.',
      },
    },
    archives:
      'Les images proviennent de Microsoft Planetary Computer, Element 84 Earth Search, NASA GIBS et EUMETSAT Meteosat. Les points d’accès (/api/analyze, /api/firms, /api/planetary, /api/insights) agrègent les flux en direct de météo, qualité de l’air, inondations, chaleur et risques mondiaux.',
    photoFacts: {
      touchUps: {
        term: 'Retouches',
        text: 'Les scènes Sentinel-2 et Landsat sont équilibrées en couleur, lissées et légèrement accentuées pour l’affichage, de façon uniforme sur chaque tuile. Rien n’est ajouté ni retiré.',
      },
      /** The photo viewer's north arrow is labelled N in French too; "straight up" is the image's top, not *la verticale* (nadir) */
      whichWayUp: {
        term: 'Où est le nord',
        text: 'Les extraits Sentinel-2 et Landsat conservent la grille cartographique UTM de l’archive pour le lieu. Le nord peut donc s’écarter de quelques degrés de la verticale. La flèche N indique le nord géographique.',
      },
    },
  },

  /** The next sentence after each verdict's definition (§3.6); *la*, *l’image*, *elle* refer back to it */
  verdictMore: {
    imaged: 'Si nous la montrons, c’est l’image réelle.',
    likely: 'L’image n’est pas encore publique, ou elle a été écartée à cause des nuages.',
    could: 'Rien ne permet de savoir si elle l’a vraiment fait.',
    overhead: '',
  },

  accuracy: {
    positions: {
      term: 'Positions exactes',
      text: 'Les éléments orbitaux publics sont précis à environ un kilomètre et dérivent légèrement chaque jour\u00a0; les horaires de passage prévus peuvent donc varier de quelques secondes.',
    },
    secret: {
      term: 'Actifs privés et militaires',
      text: 'Les missions commerciales d’imagerie haute résolution et les engins spatiaux classifiés ne figurent pas dans les archives ouvertes.',
    },
    clouds: {
      term: 'Nuages',
      text: 'De nombreux passages optiques ne capturent que des nuages. Novus vérifie des masques SCL/QA_PIXEL de 64×64 sur la zone ciblée et s’abstient d’évaluer l’optique au-delà de 40\u00a0% de couverture nuageuse.',
    },
    screening: {
      term: 'Périmètre du dépistage des risques',
      text: 'Les indices mesurent le danger environnemental ambiant, pas les protections locales contre les inondations, les causes d’ignition ni les inspections techniques. Les estimations d’exposition utilisent une densité uniforme de biomasse IPCC Tier-1 (150 tC/ha), et VIIRS, à 375 m, détecte les anomalies thermiques actives plutôt que les cicatrices froides.',
    },
    delays: { term: 'Délais', text: 'Les flux météo, GloFAS, FIRMS, USGS et EONET sont actualisés en continu, mais les images optiques d’archives peuvent mettre de quelques heures à deux jours à être publiées.' },
  },

  /** Exactly the English, no more and no less (§3.7, §8) */
  privacy: {
    where: { term: 'Où fonctionne le service', text: 'Les calculs orbitaux et le rendu du globe s’exécutent dans votre navigateur. Les routes edge de Novus (/api/analyze, /api/firms, /api/planetary, /api/insights) agrègent des flux ouverts sur les risques et l’environnement.' },
    kept: {
      term: 'Ce que nous conservons',
      text: 'Les zones épinglées dans la liste de suivi enregistrent le libellé du lieu choisi, des coordonnées arrondies, le rayon et les scores instantanés via des RPC Supabase facultatives ou le stockage du navigateur. Les statistiques d’usage agrégées ne comptent que les cellules d’environ 10\u00a0km et les vues partagées, sans adresse IP ni cookie de suivi.',
    },
    others: {
      term: 'Qui d’autre reçoit des données',
      text: 'Les fragments intégrés résolvent hors ligne la plupart des noms de lieux. Les recherches en ligne interrogent Open-Meteo, Photon ou Nominatim. Les sources d’images et de risques contactent Planetary Computer, Element 84, NASA (GIBS, FIRMS, EONET), l’USGS, EUMETSAT, Copernicus CDSE, et éventuellement Gemini ou Earth Engine si ces services sont configurés.',
    },
    links: {
      term: 'Liens de partage',
      text: 'Un lien n’est créé que lorsque vous partagez un bulletin ou un passage. Toute personne qui l’a voit le nom du lieu, les coordonnées arrondies à environ 1\u00a0km et le passage ou le résumé partagé.',
    },
  },

  /** Product, agency, licence and people's names as they are; OpenStreetMap's French attribution */
  credits: {
    madeBy: { who: 'Créé par', text: (handle: string): AboutPart[] => ['', link(handle), ' sur GitHub'] },
    support: { who: 'Soutenir', text: [link('Aidez Novus à rester gratuit :)')] as AboutPart[] },
    monitoring: {
      who: 'Risques et climat',
      text: 'Météo et qualité de l’air Open-Meteo, inondations Copernicus GloFAS\u00a0; NASA FIRMS VIIRS de NOAA-20/21\u00a0; risques sismiques USGS\u00a0; événements NASA EONET.',
    },
    gibs: 'Images du service GIBS de la NASA, qui fait partie d’EOSDIS. GOES via la NOAA et le CIRA, Himawari via la JMA.',
    archives: {
      who: 'Archives',
      text: 'Microsoft Planetary Computer et Element 84 Earth Search\u202f; la bande à 15\u00a0m de Landsat vient du Copernicus Data Space Ecosystem.',
    },
    orbits: { who: 'Orbites', text: 'Éléments orbitaux de CelesTrak. SGP4 par satellite.js.' },
    placeNames: {
      who: 'Noms de lieux',
      text: 'Photon par komoot. Données cartographiques © les contributeurs d’OpenStreetMap (ODbL).',
    },
    textures: { who: 'Textures de la Terre', text: 'Solar System Scope (CC BY 4.0), d’après NASA Blue Marble et Black Marble.' },
    type: { who: 'Polices', text: 'Instrument Sans et Serif par Instrument, Martian Mono par Evil Martians (SIL OFL).' },
  },

  /** Infinitives for actions (§1.1); the viewer's words (*Image précédente*, *Agrandir l’image*, *Reconstitution*) */
  keys: {
    search: 'Rechercher un lieu',
    suggestions: 'Parcourir les suggestions',
    choose: 'Choisir',
    passes: 'Parcourir les passages',
    photos: 'Image précédente / suivante',
    expand: 'Agrandir l’image',
    zoom: 'Zoom (image agrandie)',
    play: 'Lancer ou mettre en pause la reconstitution',
    back: 'Revenir en arrière ou fermer',
    help: 'Cette page',
  },
  /** The names printed on French keyboards' caps (§3.7) */
  keyNames: { enter: 'Entrée', space: 'Espace', esc: 'Échap' },

  builtBy: (handle: string): AboutPart[] => ['Créé par ', link(handle)],
  footerNote: 'À partir de données publiques sur les orbites, l’observation de la Terre et les risques. Nous n’exploitons aucun de ces capteurs.',
}

export default about
