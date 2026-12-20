/**
 * English copy for the About page ("How this works", src/ui/pages/AboutPage.tsx): every heading, paragraph, fact,
 * credit and key. The copy is the owner's: short, plain, second person, no em dashes. Its own chunk, like the page.
 *
 * Paragraphs with a link or a mono number are rich parts, so a translation orders the whole sentence itself:
 *   'text'               plain text
 *   { link: [...] }      the paragraph's one link (the page knows where it goes: CelesTrak or the maker on GitHub)
 *   num('16,893')        a number set in the mono face
 * Nothing else in a paragraph is styled. The verdict names and their one-line definitions are the results'
 * vocabulary (the 'verdicts' namespace, ./verdicts.ts), shown here as they are there; verdictMore adds the About page's
 * longer word after each.
 *
 * Left in English on purpose, in the page itself: the data licences' attribution lines (Copernicus, EUMETSAT, USGS),
 * product and agency names, the maker's handle, the version, and key symbols (/ ↑ ↓ ← → F + − 0 ?).
 */
import { fmt } from '@shared/i18n/format'
import { accent, num, type Part, type Rich } from '@shared/i18n/parts'
import { ns } from '../ns'

const en = fmt('en')

/** A paragraph's one link: the page supplies where it goes. */
export interface LinkPart {
  link: Part[]
}
/** A part of an About paragraph: text, a mono number, or the paragraph's link. */
export type AboutPart = Part | LinkPart

const link = (...parts: Part[]): LinkPart => ({ link: parts })

/** A question or term (mono caps) and its answer. */
interface Fact {
  term: string
  text: string
}

export default ns('about', {
  /** The bar at the top: the wordmark, then "/ About" */
  bar: 'About',
  /** The close button's text and accessible name; its key cap is keyNames.esc */
  close: 'Close',
  /** The section index on the left (aria only) */
  sectionsLabel: 'Sections',
  /**
   * The title, one phrase as display lines (each wipes in): "How this / works." The accent (the serif) goes on one
   * word, the one that means "works" or carries the phrase; keep the full stop outside it if your language allows.
   */
  title: [['How this'], [accent('works'), '.']] as Rich[],
  /** Under the title */
  lede: 'Pick an area of interest anywhere on Earth by name, coordinates, bounding box, or GeoJSON. Novus pairs live multi-hazard environmental telemetry, orbital pass geometry, and public satellite imagery, all on public data.',

  /** Section headings: in the index and over each section (keep them short: the index is a narrow column) */
  sections: {
    short: 'The short version',
    method: 'How Novus monitors an AOI',
    words: 'What the labels mean',
    accuracy: 'Limits & accuracy',
    privacy: 'Privacy',
    credits: 'Credits',
    keys: 'Keyboard',
  },

  /** 00 · The short version */
  short: {
    live: {
      term: 'Is it live?',
      text: 'Environmental telemetry updates continuously: Open-Meteo weather, air quality, and GloFAS river discharge, NASA FIRMS thermal hotspots, USGS earthquakes, and NASA EONET events. Optical satellite scenes arrive in public archives hours to a couple of days after capture.',
    },
    seeMe: {
      term: 'What can the imagery resolve?',
      text: 'Public Sentinel-2 optical imagery is 10 m per pixel and Landsat/Sentinel-1 are 15–20 m, so individual people or vehicles cannot be resolved. Novus screens 10, 25, or 50 km AOIs for environmental conditions, not surveillance.',
    },
    every: {
      term: 'Which sensors and satellites are tracked?',
      text: 'About 400 public imaging, radar, weather, and crewed satellites from CelesTrak, plus active NOAA-20 and NOAA-21 VIIRS thermal sensors. Retired 2026 feeds (MODIS Terra and VIIRS S-NPP) are omitted, and military or private tasking targets are not public.',
    },
  } satisfies Record<string, Fact>,

  /** 01 · How Novus monitors an AOI */
  method: {
    /** The first paragraph; its link is CelesTrak's page (keep the name) */
    orbits: [
      'Every object in orbit has a public set of numbers that describes its path. ',
      link('CelesTrak'),
      ' publishes them from US Space Force tracking, and we grab a fresh copy every six hours.',
    ] as AboutPart[],
    /**
     * Added to that paragraph once the catalog is in: how many objects this page loaded (mono) and when they were
     * fetched (`stamp`, an ISO time, "2026-11-08 03:34Z", mono: keep it as it is).
     */
    loaded: (count: number, stamp: string): AboutPart[] => [
      'This page loaded ',
      num(en.int(count)),
      ` ${en.plural(count, { one: 'object', other: 'objects' })}, fetched `,
      num(stamp),
      '.',
    ],
    sgp4: 'Novus propagates each satellite with SGP4 across the past seven days to find passes over your area of interest, while concurrently assessing wildfire danger, GloFAS flood anomalies, Rothfusz heat stress, runoff saturation, and synoptic storm pressure.',
    facts: {
      straightDown: {
        term: 'Straight down',
        text: 'Sentinel-2 and Landsat look straight down at a strip of ground, about 290 km wide for Sentinel-2 and 185 km for Landsat. The AOI has to sit inside that swath.',
      },
      /** Quotes the verdict name "Could have pointed here" (results vocabulary): use your translation of it, in your quotation marks */
      tilting: {
        term: 'Tilting cameras',
        text: 'Commercial optical sensors can slew 30 to 45 degrees off track. When an area sits within reach, Novus marks the pass “could have pointed here”.',
      },
      daylight: { term: 'Daylight', text: 'Optical cameras need sunlight. A nighttime pass never produces a visible photo.' },
      radar: {
        term: 'Radar',
        text: 'Sentinel-1 carries C-band synthetic aperture radar that transmits microwaves and records backscatter through cloud and darkness. Rough terrain and structures render bright; calm water renders dark.',
      },
      weather: {
        term: 'Weather satellites',
        text: 'Geostationary imagers sit over the equator and scan a hemisphere every 10 to 30 minutes, keeping your AOI in continuous weather coverage whenever elevation exceeds 5 degrees.',
      },
      observability: {
        term: 'Cloud-blind SAR priority',
        text: 'When mean optical cloud cover exceeds 40% (or no clear optical scenes exist), Novus abstains from cloud-obscured claims and elevates Sentinel-1 SAR radar priority in the observability badge and evidence bundle.',
      },
      hazards: {
        term: 'Verified briefs [E1..E7]',
        text: 'Every situational brief links claims directly to server-verified evidence badges ([E1] through [E7]), covering hazard scores, surface weather, air quality, orbital coverage, FIRMS thermal hotspots, IPCC Tier-1 exposure, and GloFAS river discharge.',
      },
    } satisfies Record<string, Fact>,
    archives:
      'Imagery comes from Microsoft Planetary Computer, Element 84 Earth Search, NASA GIBS, and EUMETSAT Meteosat; edge endpoints (/api/analyze, /api/firms, /api/planetary, /api/insights) merge live weather, AQI, flood, thermal, and global hazard streams.',
    photoFacts: {
      touchUps: {
        term: 'Touch-ups',
        text: 'Sentinel-2 and Landsat scenes are colour-balanced, smoothed, and lightly sharpened uniformly across each tile for display. Nothing is added or removed.',
      },
      /** "N arrow": the photo viewer's north arrow, labelled N */
      whichWayUp: {
        term: 'Which way is up',
        text: 'Sentinel-2 and Landsat crops preserve the archive’s UTM map grid for the location, so north can tilt a few degrees from vertical. The N arrow marks true north.',
      },
    } satisfies Record<string, Fact>,
  },

  /**
   * 02 · What the labels mean: said after each verdict's one-sentence definition (results vocabulary, shown above it),
   * as the next sentence. "could" refers back to that definition ("…doesn’t say whether it looked. There’s no way to
   * know if it actually did."). Empty: nothing more.
   */
  verdictMore: {
    imaged: 'If we show it, it’s the actual photo.',
    likely: 'The photo isn’t public yet, or it got tossed because of clouds.',
    could: 'There’s no way to know if it actually did.',
    overhead: '',
  },

  /** 03 · Limits & accuracy */
  accuracy: {
    positions: {
      term: 'Exact positions',
      text: 'Public orbital elements are accurate to about a kilometre and drift slightly each day, so predicted pass times can shift by a few seconds.',
    },
    secret: { term: 'Private & military assets', text: 'High-resolution commercial tasking and classified spacecraft do not appear in open archives.' },
    clouds: {
      term: 'Clouds',
      text: 'Many optical passes capture only cloud. Novus checks 64x64 SCL/QA_PIXEL masks over the target and triggers optical abstention above 40% cloud cover.',
    },
    screening: {
      term: 'Hazard screening scope',
      text: 'Hazard indices measure ambient environmental danger rather than local flood defenses, ignition triggers, or engineering inspections. Exposure estimates use uniform IPCC Tier-1 biomass density (150 tC/ha), and VIIRS 375 m detects active heat anomalies rather than cold scars.',
    },
    delays: { term: 'Delays', text: 'While weather, GloFAS, FIRMS, USGS, and EONET feeds update continuously, optical archive tiles can take hours to two days to publish.' },
  } satisfies Record<string, Fact>,

  /** 04 · Privacy (what is kept and who sees what: translate exactly, promise nothing more or less) */
  privacy: {
    where: { term: 'Where it runs', text: 'Orbit math and globe rendering run in your browser; Novus edge routes (/api/analyze, /api/firms, /api/planetary, /api/insights) aggregate open hazard and environmental feeds.' },
    kept: {
      term: 'What we keep',
      text: 'Pinned Watchlist AOIs store your chosen place label, rounded coordinates, radius, and snapshot scores in optional Supabase RPCs or browser storage. Aggregate usage tallies count only ~10 km cells and shared views, with no IP addresses or tracking cookies.',
    },
    others: {
      term: 'Who else sees it',
      text: 'Built-in shards resolve most place names offline; online searches query Open-Meteo, Photon, or Nominatim. Imagery and hazard feeds contact Planetary Computer, Element 84, NASA (GIBS, FIRMS, EONET), USGS, EUMETSAT, Copernicus CDSE, and optional Gemini or Earth Engine when configured.',
    },
    links: {
      term: 'Share links',
      text: 'Only created when you share a briefing or pass. Anyone with the link sees the place name, coordinates rounded to about 1 km, and the shared pass or summary.',
    },
  } satisfies Record<string, Fact>,

  /** 05 · Credits: a label (mono caps) and a line. Keep every product, agency, licence and person's name as it is */
  credits: {
    /** `handle` is the maker's GitHub handle ("@msrishav-28", the link) */
    madeBy: { who: 'Made by', text: (handle: string): AboutPart[] => [link(handle), ' on GitHub'] },
    /** The row under it: the results' ask, which is the link to the maker's Buy Me a Coffee page. Keep the brand "Novus" */
    support: { who: 'Support', text: [link('Help keep Novus free :)')] as AboutPart[] },
    monitoring: {
      who: 'Hazards & climate',
      text: 'Open-Meteo Weather, Air Quality & Copernicus GloFAS Flood; NASA FIRMS VIIRS NOAA-20/21; USGS Earthquake Hazards; NASA EONET.',
    },
    gibs: 'Imagery from NASA’s GIBS, part of EOSDIS. GOES via NOAA and CIRA, Himawari via JMA.',
    archives: {
      who: 'Archives',
      text: 'Microsoft Planetary Computer and Element 84 Earth Search; Landsat’s 15 m band from the Copernicus Data Space Ecosystem.',
    },
    orbits: { who: 'Orbits', text: 'Element sets from CelesTrak. SGP4 by satellite.js.' },
    /** Keep "© OpenStreetMap contributors (ODbL)" in the form OpenStreetMap's attribution guidelines give for your language (or as it is) */
    placeNames: { who: 'Place names', text: 'Photon by komoot. Map data © OpenStreetMap contributors (ODbL).' },
    textures: { who: 'Earth textures', text: 'Solar System Scope (CC BY 4.0), from NASA Blue Marble and Black Marble.' },
    /** The typefaces (names as they are) */
    type: { who: 'Type', text: 'Instrument Sans and Serif by Instrument, Martian Mono by Evil Martians (SIL OFL).' },
  },

  /** 06 · Keyboard (desktops only): what each key does */
  keys: {
    search: 'Search for a place',
    suggestions: 'Move through suggestions',
    choose: 'Choose',
    passes: 'Step through passes',
    photos: 'Previous / next photo',
    expand: 'Expand the photo',
    zoom: 'Zoom (when expanded)',
    play: 'Play or pause the replay',
    back: 'Back, or close',
    help: 'This page',
  },
  /** Key caps with names (mono caps in a small box): use the name printed on keyboards in your language */
  keyNames: { enter: 'Enter', space: 'Space', esc: 'Esc' },

  /** The page's foot: "Built by @msrishav-28" (the handle is the link) */
  builtBy: (handle: string): AboutPart[] => ['Built by ', link(handle)],
  footerNote: 'Built on public orbital, Earth observation, and hazard telemetry. We operate none of these sensors.',
})
