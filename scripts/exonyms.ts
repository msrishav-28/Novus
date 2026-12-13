/**
 * How scripts/build-exonyms.ts chooses the names in the generated display tables (src/i18n/<locale>/exonyms.gen.ts,
 * read by src/imagery/exonyms.ts): the name a German, Italian, Ukrainian, Russian, Vietnamese, Hungarian or Thai map
 * gives a place that the data (GeoNames, and the geocoders asked in English) names in English: München, Mosca, Київ,
 * Москва, Hà Nội, Bécs, กรุงเทพมหานคร.
 *
 * Why these rules:
 *  - Every name ships in its language's table, a chunk of its own, and must earn its bytes (owner rule: costs nothing,
 *    stays fast). A Latin-script language writes only the names that differ from the English (München, not Berlin);
 *    a language in another script (Cyrillic) writes every name, so its table covers fewer places (RULES: the large
 *    towns everywhere, more at home, every first-level region at home), sized to stay under 20 kB compressed
 *    (src/imagery/exonymTables.test.ts: a table is a chunk of its own, fetched at idle after the landing, never on the
 *    first screen).
 *  - GeoNames marks few names preferred (Mailand, Londra and Київ are not), and lists historic, colloquial, inflected
 *    and administrative forms beside the name itself (Ленинград, Питер, Киевом, Thành phố Nam Định). So pickName takes
 *    the preferred name, else the first plain one, else a short one; never a historic or colloquial one; only in the
 *    language's script; and never a form `penalty` marks while a plain one exists.
 *  - The data is not always right for a reader (Kyiv's first German name is Kiew): OVERRIDES fixes a name by GeoNames
 *    id or first-level code, and is the only place a name is written by hand. A wrong name is fixed there, then the
 *    tables are generated again.
 *  - A name is the same place's in every language, so one town is one row in the usage stats: a table only displays,
 *    and adds search names (ALIASES: Sài Gòn) that find the place without ever being shown.
 *
 * Pure TypeScript with no Node or DOM dependency: the build script reads the files and calls these, and the app's tests
 * check them.
 */
import { placeKey } from '@/imagery/placeKey'

/** One alternate name, with GeoNames' flags. */
export interface AltName {
  name: string
  preferred: boolean
  short: boolean
  colloquial: boolean
  historic: boolean
}

/** The languages that get a generated table. */
export const LANGS = ['de', 'it', 'uk', 'ru', 'vi', 'hu', 'th'] as const
export type Lang = (typeof LANGS)[number]

const LATIN_NAME = /^[\p{Script=Latin}\p{M}\p{N}][\p{Script=Latin}\p{M}\p{N} .,'’()/-]*$/u
const CYRILLIC_NAME = /^[\p{Script=Cyrillic}\p{M}\p{N}][\p{Script=Cyrillic}\p{M}\p{N} .,'’ʼ()-]*$/u
/**
 * Thai letters, vowel signs, tone marks and digits (all of the Thai script), with the punctuation Thai names use: ฯ and
 * ๆ (in the script too), a hyphen, parentheses and a period, and a number as Thai writes most of them (สะพานพระราม 6).
 * No Latin letter and no Lao one: GeoNames tags a few Lao and romanized names as Thai.
 */
const THAI_NAME = /^\p{Script=Thai}[\p{Script=Thai}\d .()-]*$/u

/** How a language's table is built. */
export interface Rules {
  /** What a shown name may be written in */
  script: RegExp
  /** Latin script: a name is written only where it differs from the English one (the rest show as they come) */
  latin: boolean
  /** The language's own countries: ISO codes, or a country's first-level region (CH.TI: Ticino, Switzerland's Italian canton) */
  home: readonly string[]
  /** Which towns abroad get their names (by size, fame and rank: `famous`) */
  abroad: (t: TownFacts) => boolean
  /** And a town this large at home */
  homeMinPop: number
  /**
   * And a town this large in the neighbours its readers search most (Ukraine's towns in Russian): ISO codes, or a
   * country's first-level region (RO.13: Cluj County, where Hungarian has a name for every town; not all of Romania)
   */
  near?: { countries: readonly string[]; minPop: number }
  /**
   * First-level regions named: every one at home, and abroad the regions of the countries listed (or all), and any
   * other that OVERRIDES names by its code (Xinjiang in Hungarian: Hszincsiang)
   */
  regionsAbroad: 'all' | readonly string[]
  /** How many of the best-known seas, oceans, gulfs and straits get their names (countryless) */
  waters: number
  /**
   * In a Sino-Vietnamese reading, one romanization is many names (Suzhou is Tô Châu in Jiangsu and Túc Châu in Anhui):
   * in these countries a namesake with no name of its own is not presumed to share the larger place's (addNamesake).
   */
  ownNamesakes?: readonly string[]
  /** Towns named whatever their size, by GeoNames id: the ones its readers know that the thresholds miss (Sotschi, Милан) */
  include?: readonly string[]
  /**
   * A script table writes one English spelling of a place (the data's). Its home regions, and these countries', get
   * every current English one too (Kharkiv Oblast, Rostov Oblast, Republic of Tatarstan): what Photon and Open-Meteo
   * write in a where line.
   */
  spelledRegions?: readonly string[]
  /**
   * The other spellings the geocoders give a region at home (Photon's and Nominatim's Khanh Hoa province, Bac Ninh
   * City, Thành phố Hà Nội), from its name in the table (`shown`) and the data's English ones: each names it in a
   * where line as the table does, so a line shows no province in English, nor a city twice (Hà Nội, Thành phố Hà Nội).
   */
  regionForms?: (region: { shown: string; english: readonly string[] }) => readonly string[]
  /**
   * How many of the named features at home the offline list carries get their names (its lakes, castles, islands,
   * airports: scripts/features.ts), the best known first; none if unset. A Latin table writes only the ones that
   * differ.
   */
  homeFeatures?: number
  /**
   * At home, a town GeoNames names by one part of the data's compound (Valmadrera for Valmadrera-Caserta, ISTAT's
   * census localities) or in another case only (Cassano all’Ionio for Cassano All'Ionio) takes that name.
   */
  compounds?: boolean
  /**
   * Search names in another language's spelling for the large towns at home (Ukrainian: Russian's, Луганск for
   * Луганськ, as many readers type a town's Russian name): `lang`'s name for each town of `minPop` people, never shown.
   */
  searchAs?: { lang: Lang; minPop: number }
  /**
   * The label of a region named like a town of its country, apart from its where-line name (a search lists both: Thanh
   * Hóa and Tỉnh Thanh Hóa); undefined to leave the two alike.
   */
  regionLabel?: (region: { shown: string; cc: string; english: readonly string[]; alts: readonly AltName[] | undefined }) => string | undefined
}

/** What the rules know of a town. */
export interface TownFacts {
  pop: number
  /** How many names it has in other languages in GeoNames: how widely it is known (Venice has 150, Weifang 24) */
  names: number
  capital: boolean
  /** ISO country code */
  cc: string
}

/**
 * The dependent territories (ISO codes of places with no seat at the UN): most of their capitals are villages and small
 * towns (Adamstown, Grytviken, Port-aux-Français, Mata-Utu), which a script table names only from TERRITORY_CAPITAL
 * people (San Juan, Saint-Denis, Nouméa) or as it would any town, and so are the capitals of small states far away
 * (Yaren, Majuro, Kingstown: few readers search them, and every name costs a script table its bytes). The territory or
 * state itself is named by the browser; Europe's small states keep their capitals (SMALL_STATES: Vaduz, Valletta, the
 * Vatican).
 */
const TERRITORIES = new Set(
  'AI AS AW AX BL BM BQ BV CC CK CW CX FK FO GF GG GI GL GP GS GU HM IM IO JE KY MF MP MQ MS NC NF NU PF PM PN PR RE SH SJ SX TC TF TK UM VG VI WF YT'.split(' '),
)

/**
 * Abroad, a table names the capitals and the towns that are large and widely known: population alone would spend a
 * script table's bytes on districts of Shanghai and on cities few readers search, and leave out Venice. A Latin table
 * writes only its differing names, so it can name many more.
 */
const LATIN_ABROAD = (t: TownFacts) => t.capital || t.pop >= 1_000_000 || (t.pop >= 100_000 && t.names >= 50) || t.names >= 90
const TERRITORY_CAPITAL = 50_000
/** Europe's small states, whose capitals a script table names whatever their size (Vaduz, Valletta, the Vatican). */
const SMALL_STATES = new Set(['VA', 'SM', 'LI', 'MC', 'AD', 'MT', 'LU'])
const SCRIPT_ABROAD = (t: TownFacts) =>
  (t.capital && (t.pop >= TERRITORY_CAPITAL || (!TERRITORIES.has(t.cc) && SMALL_STATES.has(t.cc)))) ||
  t.pop >= 5_000_000 ||
  (t.pop >= 1_000_000 && t.names >= 60) ||
  (t.pop >= 300_000 && t.names >= 90)

/**
 * The thresholds per language, chosen by size (src/imagery/exonymTables.test.ts holds each table to its budget).
 *
 * A Latin table writes only the names that differ from the English (München, not Berlin), so it names every town of
 * 5,000 people at home, the neighbours' towns of 50,000 (Ukraine's too in German: Cherson, Winnyzja; in Hungarian
 * those of 5,000, but only where its names are the ones in use: HUNGARIAN_NAMED), the known towns abroad
 * (LATIN_ABROAD) and the regions of the countries its readers know, in a few kB. A table in another script
 * writes every name it has, at ~12 bytes compressed a name, so it names what its readers search: the capitals and the
 * large, widely known towns abroad (SCRIPT_ABROAD, ~400, and by id the ones the thresholds miss: Милан), every region
 * at home and the regions of a few large countries (the US states, the UK's nations), the home countries' towns down
 * to a size that fits (Russia's, Belarus's, Kazakhstan's and Kyrgyzstan's of 100,000+; Ukraine's of 10,000+, as
 * docs/i18n/uk.md §4.3 asks) and every regional seat there, Ukraine's towns of 100,000+ in Russian, the neighbours'
 * large towns, the curated landmarks GeoNames knows and the well-known seas. The native review (2026-11-22) set the
 * regions abroad and the towns added by id.
 *
 * Thai writes three bytes a letter and GeoNames has a Thai name for few places abroad (none for Istanbul, Baghdad or
 * most seas), so its table is the one most made by hand: the towns abroad its readers know (THAI_ABROAD and
 * RULES.th.include, ~330, and ~120 more named in OVERRIDES.th: the neighbours' border and tourist towns, Japan's),
 * Thailand's towns of 25,000+ and every province (bare in a where line, จังหวัด… as its own label), the regions of the
 * US, the UK, Japan, China and the four neighbours, each with its class noun (รัฐ, จังหวัด, มณฑล, แขวง), 24 features at
 * home, the landmarks and the seas.
 */
/**
 * Vietnamese: a province's label (Tỉnh Thanh Hóa), a centrally governed city's (Thành phố Hải Phòng, and China's
 * municipalities: Thành phố Thượng Hải), Vientiane's prefecture (Thủ đô Viêng Chăn), as a Vietnamese map labels them.
 */
const VIETNAMESE_CITIES = new Set(['Hà Nội', 'Hải Phòng', 'Đà Nẵng', 'Cần Thơ', 'Huế'])
const VIETNAMESE_REGION: Rules['regionLabel'] = ({ shown, cc, english, alts }) => {
  if (!['VN', 'CN', 'LA'].includes(cc) || /^(Tỉnh|Thành phố|Thủ đô) /iu.test(shown)) return undefined
  if (cc === 'VN' && VIETNAMESE_CITIES.has(shown)) return `Thành phố ${shown}`
  const own = (alts ?? []).map((a) => cleanName(a.name, 'vi')).find((n) => /^(Tỉnh|Thành phố) /iu.test(n) && stripAdmin(n, 'vi') === shown)
  if (own) return own.charAt(0).toLocaleUpperCase('vi') + own.slice(1)
  if (english.some((e) => /\b(city|municipality)\b/i.test(e))) return `Thành phố ${shown}`
  if (english.some((e) => /\bprefecture\b/i.test(e))) return `Thủ đô ${shown}`
  return `Tỉnh ${shown}`
}
/**
 * Vietnamese: the spellings Photon and Nominatim, asked in English, give the provinces and cities since the 2025
 * merger (read 2026-11-22), beside GeoNames': without accents (Quang Ninh, Ha Noi), with "Province" or "City" after the
 * name in either case (Khanh Hoa province, Lâm Đồng Province, Bac Ninh City and Quang Ninh City for provinces too), the
 * data's name without its class word (Thừa Thiên Huế, which Photon still writes «Thừa Thiên - Huế»), and with the
 * Vietnamese class noun before it, as OpenStreetMap names a place it has no English name for (Thành phố Hà Nội; Tỉnh
 * Thanh Hóa). A key folds accents and case (placeKey), so one spelling stands for both ways of writing it.
 */
const VIETNAMESE_FORMS: Rules['regionForms'] = ({ shown, english }) => {
  const bare = stripAdmin(shown, 'vi')
  const plain = bare.normalize('NFD').replace(/\p{M}/gu, '').replace(/Đ/g, 'D').replace(/đ/g, 'd')
  const city = bare !== shown || VIETNAMESE_CITIES.has(bare)
  return [
    ...new Set([
      ...english.map((e) => e.replace(/ (Province|City)$/i, '')),
      plain,
      `${plain} City`,
      ...(city ? [] : [`${plain} Province`]),
      `${city ? 'Thành phố' : 'Tỉnh'} ${bare}`,
    ]),
  ]
}

/**
 * Hungarian: where its names for the towns next door are the ones in use today (docs/i18n/hu.md §8.4), as hu.wikipedia
 * titles them and the Hungarian press there writes them: Slovakia, Transylvania with the Partium and the Banat
 * (Romania's sixteen counties inside the Carpathians), Vojvodina, Transcarpathia, Burgenland, and Croatia between the
 * Drava and the Sava, with Zagreb's and Karlovac's counties. Not the rest of those countries: beyond the Carpathians
 * GeoNames lists the medieval names (Bodzavásár for Buzău, Szörényvár for Turnu Severin, Árpatarló for Ruma), which
 * no reader expects; the few in use there are named by hand (Bukarest, Jászvásár, Belgrád, Fiume).
 */
const HUNGARIAN_NAMED = [
  'SK',
  ...['01', '02', '05', '06', '09', '12', '13', '15', '20', '21', '25', '27', '31', '32', '33', '36'].map((c) => `RO.${c}`),
  'RS.VO',
  'UA.25',
  'AT.01',
  ...['01', '02', '05', '06', '07', '09', '10', '11', '14', '16', '17', '18', '20', '21'].map((c) => `HR.${c}`),
]

/**
 * Thai writes three bytes a letter, so its table names fewer towns abroad than a Cyrillic one for the same 20 kB: the
 * capitals, the cities of five million, and below that only the most widely known (Barcelona, Sydney; not Kanpur or
 * Zibo). The towns its readers search that this misses are named by hand (OVERRIDES.th: Chiang Khan, Luang Prabang,
 * Nara, Venice).
 */
const THAI_ABROAD = (t: TownFacts) =>
  (t.capital && (t.pop >= TERRITORY_CAPITAL || (!TERRITORIES.has(t.cc) && SMALL_STATES.has(t.cc)))) ||
  t.pop >= 5_000_000 ||
  (t.pop >= 1_000_000 && t.names >= 90) ||
  (t.pop >= 300_000 && t.names >= 120)
/**
 * Thai: the countries whose large towns Thai readers search beyond the capitals and the world's famous cities, the
 * neighbours and East Asia (Mandalay, Penang's George Town, Da Nang, Osaka, Busan, Kaohsiung).
 */
const THAI_NEAR = ['LA', 'KH', 'MM', 'MY', 'VN', 'SG', 'JP', 'KR', 'TW', 'HK', 'MO']

export const RULES: Record<Lang, Rules> = {
  de: {
    script: LATIN_NAME,
    latin: true,
    home: ['DE', 'AT', 'CH', 'LI'],
    abroad: LATIN_ABROAD,
    homeMinPop: 5_000,
    near: { countries: ['IT', 'FR', 'BE', 'NL', 'LU', 'DK', 'PL', 'CZ', 'SK', 'HU', 'SI', 'HR', 'UA'], minPop: 50_000 },
    regionsAbroad: ['IT', 'FR', 'BE', 'NL', 'PL', 'CZ', 'ES', 'GB', 'US', 'RU', 'UA', 'GR', 'PS', 'CN', 'HU', 'DK', 'TR'],
    waters: 50,
    homeFeatures: 2_000,
  },
  it: {
    script: LATIN_NAME,
    latin: true,
    home: ['IT', 'SM', 'VA', 'CH.TI'],
    abroad: LATIN_ABROAD,
    homeMinPop: 5_000,
    near: { countries: ['CH', 'FR', 'DE', 'AT', 'SI', 'HR', 'ES', 'MT', 'BE', 'GR'], minPop: 50_000 },
    regionsAbroad: ['CH', 'FR', 'DE', 'AT', 'ES', 'BE', 'GB', 'US', 'RU', 'GR', 'MT', 'PL', 'NL', 'ZA', 'DK', 'RS', 'UA', 'CZ', 'PS', 'BY'],
    waters: 50,
    homeFeatures: 2_000,
    compounds: true,
  },
  uk: {
    script: CYRILLIC_NAME,
    latin: false,
    home: ['UA'],
    abroad: SCRIPT_ABROAD,
    homeMinPop: 10_000,
    near: { countries: ['RU', 'BY', 'PL', 'MD'], minPop: 500_000 },
    regionsAbroad: ['US', 'GB', 'PL', 'DE', 'CA', 'BY', 'RU', 'PS'],
    waters: 45,
    searchAs: { lang: 'ru', minPop: 100_000 },
  },
  ru: {
    script: CYRILLIC_NAME,
    latin: false,
    home: ['RU', 'BY', 'KZ', 'KG'],
    abroad: SCRIPT_ABROAD,
    homeMinPop: 100_000,
    near: { countries: ['UA'], minPop: 100_000 },
    regionsAbroad: ['UA', 'US', 'GB', 'DE', 'PL', 'CA', 'PS'],
    spelledRegions: ['UA'],
    waters: 45,
    include: ['3173435', '3164603', '3165524', '2660646', '1853909', '1216265', '1217662', '615532', '311046', '361291', '360995', '1151254', '1614295', '5809844', '5506956', '4164138', '6173331', '294801', '688533'],
  },
  vi: {
    script: LATIN_NAME,
    latin: true,
    home: ['VN'],
    abroad: LATIN_ABROAD,
    homeMinPop: 5_000,
    near: { countries: ['CN', 'LA', 'KH', 'TH'], minPop: 100_000 },
    regionsAbroad: ['CN', 'LA', 'KH', 'US', 'GB', 'TW', 'PS'],
    waters: 50,
    ownNamesakes: ['CN', 'TW'],
    homeFeatures: 2_000,
    regionLabel: VIETNAMESE_REGION,
    regionForms: VIETNAMESE_FORMS,
  },
  th: {
    script: THAI_NAME,
    latin: false,
    home: ['TH'],
    abroad: THAI_ABROAD,
    homeMinPop: 25_000,
    near: { countries: THAI_NEAR, minPop: 1_000_000 },
    regionsAbroad: ['US', 'GB', 'JP', 'CN', 'LA', 'KH', 'MM', 'MY', 'PS'],
    waters: 45,
    // The cities Thai readers know that THAI_ABROAD's thresholds leave out (Dubai, Zürich, Florence, Mecca, Houston, Nha Trang).
    include: [
      ...['292223', '2063523', '2078025', '3911925', '2657896', '1529102', '1815577', '2935022', '2509954'],
      ...['2650225', '2655603', '293397', '1264527', '1269515', '99072', '124665', '418863', '3172394', '3176959', '1526384'],
      ...['2553604', '1732752', '1734634', '1736376', '3094802', '1496747', '2013348', '104515', '105343', '109223', '170063'],
      ...['702550', '709717', '4180439', '4684888', '4699066', '4930956', '5308655', '5391811', '5856195', '1572151', '1007311'],
    ],
    homeFeatures: 24,
    // A province named like its capital: จังหวัดเชียงใหม่ beside the city เชียงใหม่; bare in a where line, as a Thai
    // address ends (… อำเภอปาย เชียงใหม่). Bangkok is no province: the city and its region are both กรุงเทพมหานคร.
    regionLabel: ({ shown, cc }) => (cc === 'TH' && shown !== 'กรุงเทพมหานคร' ? `จังหวัด${shown}` : undefined),
    // A province under the geocoders' other spelling of it: Photon's and Nominatim's "Chiang Mai Province".
    regionForms: ({ shown, english }) => {
      if (shown === 'กรุงเทพมหานคร') return ['Bangkok Metropolis', 'Krung Thep Maha Nakhon']
      const bare = english[0].replace(/ province$/i, '')
      return [bare, `${bare} Province`]
    },
  },
  hu: {
    script: LATIN_NAME,
    latin: true,
    home: ['HU'],
    abroad: LATIN_ABROAD,
    homeMinPop: 5_000,
    near: { countries: HUNGARIAN_NAMED, minPop: 5_000 },
    regionsAbroad: ['RO', 'SK', 'RS', 'UA', 'AT', 'HR', 'DE', 'IT', 'FR', 'ES', 'GB', 'US', 'PL', 'PS'],
    waters: 50,
    // Romanian, Serbian and Croatian villages share names across the country (Dumbrăveni is Erzsébetváros in Sibiu
    // County and has no Hungarian name in Suceava's): a namesake without one leaves the name to neither.
    ownNamesakes: ['RO', 'RS', 'HR', 'UA', 'AT'],
    // Ukraine's cities and the towns its war's reporting names, which GeoNames names in Hungarian transcription
    // (Zaporizzsja, Krivij Rih, Zsitomir, Bahmut, Kramatorszk): too few other languages name them for LATIN_ABROAD.
    include: [
      ...['687700', '703845', '689558', '702320', '686967', '692194', '707471', '709932', '702569', '713716'],
      ...['700051', '691999', '702972', '713174', '688148', '709611', '706448', '707565', '704508', '707292'],
      ...['712160', '692372', '704901', '693942', '707688', '6559559'],
    ],
    homeFeatures: 2_000,
    // A county under the geocoders' other spellings of it: bare (Photon's and Open-Meteo's Pest) and "Pest County".
    regionForms: ({ shown }) => {
      const bare = shown.replace(/ vármegye$/, '')
      return bare === shown ? [] : [bare, `${bare} County`]
    },
  },
}

/** Is a place (its country, and its first-level code `CC.xx`) at home for the language? */
export function atHome(rules: Rules, cc: string, admin1Code: string): boolean {
  return rules.home.some((h) => (h.includes('.') ? h === admin1Code : h === cc))
}

/** Characters the table's format reserves (src/i18n/en/exonyms.ts). */
const RESERVED = /[|;=:*~\n]/

/**
 * Names never shown in any language, whatever GeoNames' flags say: the Soviet-era names it lists as current beside
 * the city's own (Свердловск for Екатеринбург, Днепропетровск for Дніпро).
 */
const NEVER = new Set(
  [
    'Ленинград', 'Свердловск', 'Горький', 'Куйбышев', 'Калинин', 'Сталинград', 'Царицын', 'Днепропетровск', 'Дніпропетровськ',
    'Кировоград', 'Кіровоград', 'Артёмовск', 'Артемовск', 'Артемівськ', 'Ворошиловград', 'Жданов', 'Загорск', 'Орджоникидзе',
    'Фрунзе', 'Ленинабад', 'Ленинакан', 'Целиноград', 'Акмола', 'Гурьев', 'Петроград', 'Станислав', 'Станиславов',
    'Станіслав', 'Кировабад', 'Молотов', 'Ворошилов',
  ].map((n) => n.normalize('NFC')),
)

/**
 * Administrative forms that are not the place's name, per language: a Russian or Ukrainian settlement type (город,
 * село); in a Latin table, the class noun before a name (Thành phố Nam Định, Provinz Nghe An, Provincia di Teheran),
 * which is dropped, so that what is left is the language's own name for the place or nothing new. A script table takes
 * a name with one only if the place has no other (and a region's is its usual form: місто Київ, the city that is a
 * region of its own). Italian's longer articles are tried first: voivodato della Piccola Polonia is Piccola Polonia,
 * not la Piccola Polonia.
 */
export const ADMIN_FORMS: Partial<Record<Lang, RegExp>> = {
  ru: /^(город|посёлок|поселок|село|деревня|станица|пгт|аул) /iu,
  uk: /^(місто|селище|село) /iu,
  vi: /^(thành phố|tp\.?|thị xã|thị trấn|tỉnh|huyện|quận|xã|phường) /iu,
  // Thai writes no space after a class noun (อำเภอปาย, เทศบาลนครเชียงใหม่). เมือง, นคร and กรุง are not here: they begin
  // names (เมืองพล, นครปฐม, กรุงเทพมหานคร); อำเภอเมือง is the district around a province's capital, named as the town is.
  th: /^(เทศบาลนคร|เทศบาลเมือง|เทศบาลตำบล|อำเภอเมือง|กิ่งอำเภอ|อำเภอ|ตำบล|เขต|จังหวัด|อ\.|ต\.|จ\.) ?/u,
  de: /^(Bundesstaat|Bundesland|Provinz|Präfektur|Distrikt|Departement|Département|Gouvernement|Gouvernorat|Woiwodschaft|Kanton|Region|Republik|Staat|Emirat|Bezirk|Landkreis|Kreis|Gemeinde|Stadt|Municipio) /u,
  it: /^(Provincia|Regione|Stato|Distretto|Divisione|Dipartimento|Governatorato|Prefettura|Cantone|Canton|Repubblica|Contea|Voivodato|Città-Stato|Città metropolitana|Comune|Municipio|Emirato)( autonoma| autonomo| federale)?( della| dello| delle| degli| dell[’']| dei| del| di|d[’'])? ?/iu,
}

/**
 * A name without its class noun (ADMIN_FORMS), unless what is left is a number: Ho Chi Minh City's districts are Quận
 * 10, not 10 (nor Mười).
 */
export function stripAdmin(name: string, lang: Lang): string {
  const admin = ADMIN_FORMS[lang]
  if (!admin) return name
  const bare = name.replace(admin, '').trim()
  if (lang === 'th') return bare || name
  return /^(\d+|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười)( |$)/iu.test(bare) ? name : bare
}

/**
 * A Thai region abroad is named with its class noun, as Thai writes one (รัฐแคลิฟอร์เนีย, มณฑลกวางตุ้ง, จังหวัดเกียวโต,
 * แขวงจำปาศักดิ์): bare, it reads as the town of that name (นิวยอร์ก, วอชิงตัน). A province of Thailand is bare in a
 * where line (RULES.th.regionLabel).
 */
const THAI_CLASSED = /^(รัฐ|มณฑล|จังหวัด|แคว้น|แขวง|เขต|นคร|กรุง|ภาค|ดินแดน|สาธารณรัฐ|เกาะ|หมู่เกาะ|เทศบาลนคร)/u

/**
 * Names a language never takes for a place abroad: in Italian, a scholarly transliteration of a Cyrillic name (Iževsk,
 * Charkiv, Tjumen'), which is no Italian name; Italian has one only where it is a word of its own (Leopoli, Mosca).
 */
const FOREIGN_FORM: Partial<Record<Lang, RegExp>> = { it: /[čšžČŠŽ]|(?<!Oblast)['’](?= |$)/u }
/**
 * And in Italian, in the countries that write Cyrillic or a Turkic or Caucasian Latin alphabet: a transliteration's
 * letters (Jerevan, Semej, Ul'janovsk, Mahilëŭ, Şımkent, Qostanay, Aşgabat, Gäncä), which Italian names never have
 * there (an elided d’ or l’ is Italian: Lago d’Aral).
 */
const FOREIGN_LETTERS: Partial<Record<Lang, { countries: ReadonlySet<string>; letters: RegExp }>> = {
  it: { countries: new Set(['RU', 'UA', 'BY', 'KZ', 'KG', 'TJ', 'UZ', 'TM', 'AZ', 'AM', 'GE', 'MD']), letters: /[jJqQëŭşŞıİäöüğĞʹ]|(?<![dDlL])['’]/u },
}

/**
 * A Vietnamese letter: it tells a Vietnamese name for a foreign place (Luân Đôn, Bắc Kinh, Vũ Hán) from the place's own
 * (Moskva). Its tone marks over a plain vowel count too (à, í, ũ): Vũ Hán, Cam Túc.
 */
const VIETNAMESE = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹàáãèéìíòóõùúýĩũ]/iu
/**
 * The countries whose towns Vietnamese names by Sino-Vietnamese readings, which need no Vietnamese letter to be its own
 * (Nam Ninh for Nanning, Nam Kinh for Nanjing): any name that is not the data's spelling is one.
 */
const SINO_VIETNAMESE = new Set(['CN', 'TW', 'HK', 'MO'])

const marks = (s: string) => (s.normalize('NFD').match(/\p{M}/gu) ?? []).length
/** Is the key `inner` a whole-word run of the key `outer`? */
const within = (inner: string, outer: string) => ` ${outer} `.includes(` ${inner} `)

/**
 * In a Latin table, is `shown` worth writing for a place the data spells `english`? Not if it only drops or changes
 * accents (Bien Hoa for Biên Hòa, Hué for Huế, Ōsaka for Osaka), or only adds or drops words around the same name
 * (Präfektur Kanagawa, New York City for New York, Washington for Washington D.C.), or abbreviates (St. Augustin):
 * those are spellings, not the language's own name. Dropping an English class word is (Nghệ An for Nghệ An Province),
 * and so, at home, is adding the language's accents (Đà Nẵng for Da Nang, Zürich for Zurich).
 */
export function latinWorthWriting(english: string, shown: string, home: boolean, feature = false): boolean {
  const a = placeKey(english)
  const b = placeKey(shown)
  if (!a || !b || (shown.includes('.') && !english.includes('.'))) return false
  if (a === b) return home && marks(shown) > marks(english)
  // Dropping an English class word is the language's own name (Nghệ An for Nghệ An Province, Gent for Ghent City; for a
  // feature, Rügen for Rügen Island, Wartburg for Wartburg Castle).
  if (within(b, a)) {
    const rest = ` ${a} `.replace(` ${b} `, ' ').trim()
    return ENGLISH_CLASS.test(rest) || (feature && FEATURE_CLASS.test(rest))
  }
  return !within(a, b)
}

/** The English class words around a feature's name in the offline list (Rügen Island, Mount Pilatus, Wartburg Castle). */
const FEATURE_CLASS = /^((lake|castle|palace|island|isle|mount|mountains|glacier|forest|national park|park|the|of) ?)+$/

/** The English class words around a place's name in the data (Nghệ An Province, Kyiv City, Moscow Oblast). */
const ENGLISH_CLASS = /^((province|city|region|district|oblast|governorate|prefecture|state|municipality|county|division|krai|kray|republic|voivodeship|autonomous|okrug|territory|of|the) ?)+$/

/** Ukrainian writes its apostrophe as ’ (U+2019): the faces cannot draw ʼ (U+02BC), and ' is a typewriter's. */
const ukApostrophe = (s: string) => s.replace(/['ʼ]/g, '’')

/**
 * A Thai name as the table writes it: no zero-width or direction characters (a zero-width space marks a word break
 * inside some of GeoNames' names), only the town's part of "เมือง, รัฐ", no qualifier in brackets after the name
 * (ภูเก็ต (เมือง)), sara am as one letter (ำ, not nikhahit and sara aa), and no space before ฯ.
 */
export function thaiForm(s: string): string {
  return s
    .normalize('NFC')
    .replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, '')
    .split(/\s*,\s*/)[0]
    .replace(/\s*\([^)]*\)$/u, '')
    .replace(/\u0e4d([\u0e48-\u0e4b]?)\u0e32/g, '$1\u0e33')
    .replace(/เเ/g, 'แ')
    .replace(/\s+ฯ/g, 'ฯ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * A name as the language's table writes it: Unicode normalization, the Cyrillic apostrophe, no stress marks (GeoNames
 * marks the stress on a few names), a class word in lower case as Russian and Ukrainian write it (GeoNames writes
 * «Свердловская Область», «Тихий Океан»), Italian's typographic apostrophe (Francoforte sull’Oder, it.md),
 * Vietnamese Đ where GeoNames writes the Icelandic Ð (Ðà Lạt), and Thai's forms (thaiForm).
 */
export function cleanName(name: string, lang: Lang): string {
  const s = name.normalize('NFC').trim()
  if (lang === 'uk' || lang === 'ru')
    return ukApostrophe(s)
      .replace(/[\u0300\u0301]/g, '')
      // A qualifier GeoNames adds (Ла-Манш (пролив)) is not the name.
      .replace(/\s*\([^)]*\)$/u, '')
      .replace(/ (Область|Край|Округ|Автономный Округ|Автономна Республіка|Океан|Море|Озеро|Залив|Затока|Пролив|Протока)(?= |$)/gu, (w) => w.toLowerCase())
  if (lang === 'it') return s.replace(/'/g, '’')
  if (lang === 'th') return thaiForm(s)
  if (lang === 'vi') return s.replace(/Ð/g, 'Đ').replace(/ð/g, 'đ')
  return s
}

/**
 * What depends on the place, not only the language: Ukrainian writes г, not ґ, in a foreign place's name (Правопис 2019
 * §122: Гамбург, Гібралтар; ґ stays at home, Ґорґани), and an Italian region takes no article (Piccola Polonia, not La
 * Piccola Polonia: a label never starts with one, as OVERRIDES' Pentagono).
 */
function placeForm(name: string, lang: Lang, { home, region }: { home: boolean; region: boolean }): string {
  if (lang === 'uk' && !home) return name.replace(/ґ/g, 'г').replace(/Ґ/g, 'Г')
  if (lang === 'it' && region) return name.replace(/^(La|Il|Lo|Le|Gli|I) (?=\p{Lu})|^L’(?=\p{Lu})/u, '')
  return name
}

/**
 * A language's name for a place among its alternate names in that language: the preferred one, else the first that
 * is neither short nor flagged, else a short one; never a historic or colloquial name, and only one `ok` accepts.
 * A name `penalty` marks (an administrative form) is taken only if nothing else is left.
 * `region`: a first-level region in a Latin table, whose short name is its usual one (Bayern, Tessin), not an
 * abbreviation (a Russian region's short name drops its class word: Челябинская).
 */
export function pickName(
  alts: readonly AltName[] | undefined,
  ok: (name: string) => boolean,
  penalty: (name: string) => boolean = () => false,
  region = false,
): string | undefined {
  const usable = (alts ?? []).filter((a) => !a.historic && !a.colloquial && ok(a.name))
  const plain = usable.filter((a) => !penalty(a.name))
  const order = region
    ? [plain.filter((a) => a.preferred && a.short), plain.filter((a) => a.short), plain.filter((a) => a.preferred), plain, usable]
    : [plain.filter((a) => a.preferred), plain.filter((a) => !a.short), usable.filter((a) => a.preferred), usable.filter((a) => !a.short), usable]
  for (const list of order) if (list.length) return list[0].name
  return undefined
}

/**
 * A display name as the table writes it, or undefined if the language has none for the place. `home`: the place is
 * in one of the language's own countries (abroad, a Vietnamese name must be Vietnamese: Luân Đôn, not Moskva). `cc`:
 * its country (GeoNames writes some Vietnamese places' Đ as GJ in other languages: GJien Bien).
 */
export function displayName(
  alts: readonly AltName[] | undefined,
  lang: Lang,
  { region = false, home = false, cc = '', english = [] as readonly string[], avoid }: { region?: boolean; home?: boolean; cc?: string; english?: readonly string[]; avoid?: (name: string) => boolean } = {},
): string | undefined {
  const rules = RULES[lang]
  const admin = ADMIN_FORMS[lang]
  const cleaned = (alts ?? []).map((a) => ({ ...a, name: placeForm(cleanName(a.name, lang), lang, { home, region }) }))
  let usable = cleaned
  if (rules.latin && admin) usable = usable.map((a) => ({ ...a, name: stripAdmin(a.name, lang) }))
  // Thai: a town is named without its class noun (เทศบาลนครเชียงใหม่ and อำเภอเมืองเชียงใหม่ are เชียงใหม่), and so is a
  // province of Thailand.
  if (lang === 'th' && (!region || home)) usable = usable.map((a) => ({ ...a, name: stripAdmin(a.name, lang) }))
  const foreign = home ? undefined : FOREIGN_FORM[lang]
  const letters = home ? undefined : FOREIGN_LETTERS[lang]
  const theData = new Set(english.map(placeKey))
  const ok = (n: string) =>
    !!n &&
    rules.script.test(n) &&
    !RESERVED.test(n) &&
    !NEVER.has(n) &&
    (lang !== 'vi' || home || VIETNAMESE.test(n) || (SINO_VIETNAMESE.has(cc) && !theData.has(placeKey(n)))) &&
    !(cc === 'VN' && /G[Jj]/.test(n)) &&
    !foreign?.test(n) &&
    !(letters?.countries.has(cc) && letters.letters.test(n))
  const pick = (list: AltName[], asRegion: boolean, fine: (n: string) => boolean) =>
    pickName(list, (n) => ok(n) && fine(n), (n) => !rules.latin && !region && !!admin?.test(n), asRegion)
  let picked = (lang === 'th' && region && !home ? pick(usable, false, (n) => THAI_CLASSED.test(n)) : undefined) ?? pick(usable, region && rules.latin, () => true)
  // A Latin region's short or bare name that is a town's (Krasnodar for Region Krasnodar, Tscheljabinsk for Oblast
  // Tscheljabinsk, Columbia for Distretto di Columbia) or another region's names the wrong place: its full name.
  if (picked && region && rules.latin && avoid?.(picked)) picked = pick(cleaned, false, (n) => !avoid(n)) ?? picked
  if (!picked) return undefined
  // A name GeoNames writes in lower case ("oblast' di Zaporižžja") starts a label with a capital.
  return picked.charAt(0).toLocaleUpperCase(lang) + picked.slice(1)
}

/** A place a table may name: its English spellings (the data's), and what it is. */
export interface Named {
  /** The English spellings the data may carry: GeoNames' own name first (the offline list's), then its English name */
  english: readonly string[]
  cc: string
  region: boolean
  /** People (a region's: its towns'), for the order and for namesakes */
  pop: number
  /** In one of the language's own countries */
  home?: boolean
  /** A natural feature or a building (a lake, a castle: latinWorthWriting's class words) */
  feature?: boolean
}

/** One key of a table being built: the data's spellings, the name shown (null: ambiguous), and its people. */
export interface Entry {
  spellings: Set<string>
  shown: string | null
  pop: number
  /** In one of the language's own countries */
  home: boolean
  /** Written whatever latinWorthWriting says: a name fixed by hand (OVERRIDES), or the data's own name cleaned at home */
  forced?: boolean
  /** A landmark's or feature's name that a town shares the key of: written for landmarks only (`^`) */
  landmark?: boolean
  /** A natural feature's or a building's (Named.feature) */
  feature?: boolean
}
/** A table being built: by country, then by key (`*` before a region's). */
export type DisplayTable = Map<string, Map<string, Entry>>

const keyOf = (english: string, region: boolean) => `${region ? '*' : ''}${placeKey(english)}`

/**
 * Add a place's name to a table, under each of its English spellings' keys. Where another place in the same country
 * has the same key and another name, the key names neither (`shown` null): the label could be either. `label`: a
 * region's own label (`#`), apart from its name in a where line.
 */
export function addDisplay(table: DisplayTable, place: Named, shown: string, { forced = false, landmark = false, label = false } = {}) {
  let country = table.get(place.cc)
  if (!country) table.set(place.cc, (country = new Map()))
  for (const english of place.english) {
    if (!placeKey(english) || RESERVED.test(english)) continue
    const key = label ? `#${placeKey(english)}` : `${landmark ? '^' : ''}${keyOf(english, place.region)}`
    const had = country.get(key)
    if (!had)
      country.set(key, {
        spellings: new Set([english]),
        shown,
        pop: place.pop,
        home: !!place.home,
        ...(forced ? { forced } : {}),
        ...(landmark ? { landmark } : {}),
        ...(place.feature ? { feature: true } : {}),
      })
    else {
      had.spellings.add(english)
      had.pop = Math.max(had.pop, place.pop)
      if (had.shown !== shown) had.shown = null
    }
  }
}

/**
 * A place too small for the table (`shown`: its own name in the language, if it has one): a key it shares with a
 * place in the table, in the same country, names neither if their names differ and the namesake is not tiny beside
 * it (a tenth of its people or more). A namesake with no name in the language is presumed to share the larger
 * place's (unless `ownNames`: Rules.ownNamesakes), and so is a hamlet (Hanoi has a namesake of no people that GeoNames
 * calls Lâm in Vietnamese). A name fixed by hand stays.
 */
export function addNamesake(table: DisplayTable, place: Named, shown: string | undefined, { ownNames = false } = {}) {
  const country = table.get(place.cc)
  if (!country || (shown === undefined && !ownNames)) return
  for (const english of place.english) {
    const had = country.get(keyOf(english, place.region))
    if (had && had.shown !== null && !had.forced && had.shown !== shown && place.pop * 10 >= had.pop) had.shown = null
  }
}

/** A search-only name (ALIASES): finds a place, never shown. */
export interface Alias {
  cc: string
  english: string
  alias: string
}

/**
 * The table as src/i18n/en/exonyms.ts describes it, by country (the countries with the largest places first, the
 * countryless names last), each country's names largest first, so a search ranks by the order: a key's entry only if
 * it names one place and some spelling of it in the data is worth the bytes (in a Latin table, latinWorthWriting:
 * Zurich for Zürich at home; in a script table, any spelling; a name fixed by hand, any spelling it is not), written
 * under that spelling. A region gets its own entry even where a town of its name is shown alike (Moscow), since a
 * region's label is looked up among regions only.
 */
export function serializeDisplay(table: DisplayTable, latin: boolean, aliases: readonly Alias[] = []): string {
  const groups: { cc: string; top: number; entries: string[] }[] = []
  const countries = new Set([...table.keys(), ...aliases.map((a) => a.cc)])
  for (const cc of countries) {
    const rows: { pop: number; text: string }[] = []
    const here = table.get(cc)
    for (const [key, e] of here ?? []) {
      if (e.shown === null) continue
      const shown = e.shown
      const differs = (s: string) => placeKey(s) !== placeKey(shown) || s !== shown
      const english = [...e.spellings].find((s) => (e.forced ? differs(s) : latin ? latinWorthWriting(s, shown, e.home, e.feature) : placeKey(s) !== placeKey(shown)))
      if (english === undefined) continue
      rows.push({ pop: e.pop, text: `${/^[*^#]/.test(key) ? key[0] : ''}${english}=${e.shown}` })
    }
    rows.sort((a, b) => b.pop - a.pop)
    const entries = rows.map((r) => r.text)
    for (const a of aliases) if (a.cc === cc && !RESERVED.test(a.english.replace(/^\*/, '') + a.alias)) entries.push(`~${a.english}=${a.alias}`)
    if (entries.length) groups.push({ cc, top: cc ? (rows[0]?.pop ?? 0) : -1, entries })
  }
  groups.sort((a, b) => b.top - a.top || a.cc.localeCompare(b.cc))
  return groups.map((g) => `${g.cc}:${g.entries.join(';')}`).join('|')
}

// ── Curated names ────────────────────────────────────────────────────────────────────────

/**
 * Names fixed by hand, by GeoNames id (a town, a landmark's feature), by first-level code (`UA.01`), or by
 * `<CC>:<English name>` for a name the data gives in that country (a curated landmark's, scripts/landmarks.ts),
 * `:<English name>` for a place with no country (a sea). An empty name removes the entry: the place shows as it
 * comes. Each says why.
 *
 * The landmarks' names were read in every language (2026-11-22): GeoNames matched a few to a neighbour (Mecca to the
 * Kaaba, the Moai to Easter Island, LAX to Los Angeles), and spells a few as an import from the US gazetteer would
 * (Деас Вэлли for Death Valley); those are written here.
 */
export const OVERRIDES: Record<Lang, Record<string, string>> = {
  /**
   * German: Ukraine's oblasts and capital as docs/i18n/de.md §8 writes them (Kyjiw, Oblast Kyjiw: GeoNames mixes Kiew
   * and city names), Spain's and France's regions by their German names (GeoNames has Nordkastilien, Neuguitanien), the
   * Klagemauer; names GeoNames gives that are old, ancient or another language's are removed (Haltern in Westfalen,
   * Tralleis, Gäncä, Merath), and Aarhus is spelt so since 2011.
   */
  de: {
    'UA.02': 'Oblast Tschernihiw',
    'UA.05': 'Oblast Donezk',
    'UA.07': 'Oblast Charkiw',
    'UA.12': 'Kyjiw',
    'UA.13': 'Oblast Kyjiw',
    'UA.15': 'Oblast Lwiw',
    'UA.19': 'Oblast Riwne',
    'UA.27': 'Oblast Schytomyr',
    'ES.55': 'Kastilien und León',
    'ES.54': 'Kastilien-La Mancha',
    'ES.34': 'Asturien',
    'ES.32': 'Navarra',
    'FR.75': 'Nouvelle-Aquitaine',
    'IL:Western Wall': 'Klagemauer',
    'DE:Haltern am See': '',
    'DE:Burgdorf, Hanover': '',
    'DE:Heppenheim an der Bergstrasse': '',
    'DE:Rotenburg (Wümme)': '',
    'TR:Aydın': '',
    'TR:Afyonkarahisar': '',
    'KG:Manas': '',
    'AZ:Ganja': '',
    'UZ:Samarkand': '',
    'IN:Meerut': '',
    'IN:Howrah': '',
    /**
     * Native review (2026-11-22). Ukraine's towns by their Ukrainian-based German names (de.md §8: Saporischschja,
     * Iwano-Frankiwsk, Mykolajiw; GeoNames has Stanislau and nothing), Peking and Breslau (GeoNames prefers Beijing and
     * marks Breslau historic), Pskow and Czernowitz over Pleskau and Tschernowitz, and the regions in their full names.
     */
    'CN:Beijing': 'Peking',
    'CN.22': 'Peking',
    3081368: 'Breslau',
    687700: 'Saporischschja',
    707471: 'Iwano-Frankiwsk',
    700569: 'Mykolajiw',
    703845: 'Krywyj Rih',
    711350: 'Butscha',
    504341: 'Pskow',
    710719: 'Czernowitz',
    491422: 'Sotschi',
    2542997: 'Marrakesch',
    1135689: 'Kundus',
    1133616: 'Masar-e Scharif',
    359792: 'Assuan',
    3073803: 'Karlsbad',
    2624652: 'Aarhus',
    3991164: 'Querétaro',
    3522507: '',
    295514: 'Bne Berak',
    'UA.24': 'Oblast Wolyn',
    'RU.32': 'Autonomer Kreis der Chanten und Mansen',
    'RU.29': 'Oblast Kemerowo',
    'RU.59': 'Region Primorje',
    'RU.93': 'Region Transbaikalien',
    'RU.92': 'Region Kamtschatka',
    'PL.79': 'Woiwodschaft Oppeln',
    'PL.76': 'Woiwodschaft Lebus',
    'PL.84': 'Woiwodschaft Heiligkreuz',
    'CZ.80': 'Region Vysočina',
    'CZ.88': 'Mittelböhmische Region',
    'CH.SG': 'St. Gallen',
    'PS.GZ': 'Gazastreifen',
    'PS.WE': 'Westjordanland',
    'CN.20': 'Innere Mongolei',
    ':Yellow Sea': 'Gelbes Meer',
    /** South Tyrol's towns by their German names: the province is bilingual, with a German-speaking majority. */
    3173577: 'Meran',
    3181550: 'Brixen',
    3181480: 'Bruneck',
    3175235: 'Leifers',
    3164065: 'Sterzing',
    /** Gaza's towns as German reporting writes them (the data has Khān Yūnis, Jabālyā). */
    'PS:Khān Yūnis': 'Chan Yunis',
    'PS:Rafaḩ': 'Rafah',
    'PS:Jabālyā': 'Dschabalija',
    'PS:Dayr al Balaḩ': 'Deir al-Balah',
    'PS:Bayt Lāhyā': 'Beit Lahia',
    /** Features at home and nearby that German readers know in German. */
    'DE:Lake Constance': 'Bodensee',
    'CH:Lake Zurich': 'Zürichsee',
    'CH:Lake Leman': 'Genfersee',
    'CH:Lake Geneva': 'Genfersee',
    'AT:Lake Neusiedl': 'Neusiedler See',
    'DE:Black Forest': 'Schwarzwald',
    'DE:Thuringian Forest': 'Thüringer Wald',
    'DE:Heligoland': 'Helgoland',
    'CH:Rhine Falls': 'Rheinfall',
    'DE:Neuschwanstein Castle': 'Schloss Neuschwanstein',
    'DE:Cologne Cathedral': 'Kölner Dom',
    ':Alps': 'Alpen',
    'NL:Wadden Sea': 'Wattenmeer',
    ':Pyrenees': 'Pyrenäen',
    ':Carpathian Mountains': 'Karpaten',
    ':Iberian Peninsula': 'Iberische Halbinsel',
    'ES:Iberian Peninsula': 'Iberische Halbinsel',
    'ES:Majorca': 'Mallorca',
    'ES:Tenerife': 'Teneriffa',
    'GR:Crete': 'Kreta',
    /**
     * Names German reporting no longer uses (de.wikipedia's titles are the towns' own): the pre-1945 names of Polish,
     * Czech, Slovak, Hungarian and Romanian towns other than the large cities still called so (Warschau, Krakau,
     * Danzig, Stettin, Posen, Kattowitz, Breslau; Prag, Brünn, Pilsen, Budweis, Olmütz; Hermannstadt, Kronstadt,
     * Temeswar, Klausenburg), and other dated forms.
     */
    'PL:Gdynia': '',
    'PL:Częstochowa': '',
    'PL:Gliwice': '',
    'PL:Toruń': '',
    'PL:Bielsko-Biala': '',
    'PL:Elbląg': '',
    'PL:Zielona Góra': '',
    'PL:Kalisz': '',
    'PL:Legnica': '',
    'PL:Słupsk': '',
    'PL:Grudziądz': '',
    'PL:Nowy Sącz': '',
    'PL:Lubin': '',
    'PL:Fordon': '',
    'PL:Żory': '',
    'PL:Tarnowskie Góry': '',
    'PL:Świdnica': '',
    'PL:Racibórz': '',
    'PL:Ełk': '',
    'CZ:Liberec': '',
    'CZ:Ústí nad Labem': '',
    'CZ:Most': '',
    'CZ:Opava': '',
    'CZ:Teplice': '',
    'CZ:Jihlava': '',
    'CZ:Hradec Králové': '',
    'SK:Nitra': '',
    'SK:Žilina': '',
    'SK:Banská Bystrica': '',
    'SK:Trenčín': '',
    'HU:Szeged': '',
    'HU:Pécs': '',
    'HU:Sopron': '',
    'HU:Veszprém': '',
    'HU:Eger': '',
    'RO:Galaţi': '',
    'RO:Oradea': '',
    'RO:Satu Mare': '',
    "NL:'s-Hertogenbosch": '',
    'TN:Kairouan': '',
    'CH:Saint-Imier': '',
    'IT:Benevento': '',
    'BE:Mechelen': '',
    'SY:Deir ez-Zor': '',
    'PH:Magugpo Poblacion': '',
    'AU:Sydney Opera House': '',
    'UA:Moshchena': '',
    'ZA:Gqeberha': '',
    'MO:Macau': '',
    'UA:Sheptytskyi': 'Scheptyzkyj',
    ':White Sea': 'Weißes Meer',
    /**
     * Second pass over the native review (2026-11-22): the regions GeoNames names as their capital or not at all
     * (Region Stawropol, Oblast Orjol, Republik Altai; Luhansk, Sumy and Ternopil, the offline list's bare oblast names
     * in a where line), and the seas and straits GeoNames has no German name for (Golf von Biskaya, Straße von
     * Gibraltar, Beringmeer); Wattenmeer without GeoNames' qualifier, Korallenmeer in one word.
     */
    'RU.70': 'Region Stawropol',
    'RU.56': 'Oblast Orjol',
    'RU.03': 'Republik Altai',
    'RU.49': 'Oblast Murmansk',
    'UA.14': 'Oblast Luhansk',
    'UA.21': 'Oblast Sumy',
    'UA.22': 'Oblast Ternopil',
    // Photon's spellings of two cities the data spells otherwise (Mykolayiv, Zaporizhzhya).
    'UA:Mykolaiv': 'Mykolajiw',
    'UA:Zaporizhzhia': 'Saporischschja',
    ':Bay of Biscay': 'Golf von Biskaya',
    ':Strait of Gibraltar': 'Straße von Gibraltar',
    ':Bering Sea': 'Beringmeer',
    ':East China Sea': 'Ostchinesisches Meer',
    ':Sea of Japan': 'Japanisches Meer',
    ':Barents Sea': 'Barentssee',
    ':Gulf of Finland': 'Finnischer Meerbusen',
    ':Gulf of Bothnia': 'Bottnischer Meerbusen',
    ':Irish Sea': 'Irische See',
    ':Ionian Sea': 'Ionisches Meer',
    ':Kara Sea': 'Karasee',
    ':Laptev Sea': 'Laptewsee',
    ':Gulf of Thailand': 'Golf von Thailand',
    ':Gulf of Tonkin': 'Golf von Tonkin',
    ':Andaman Sea': 'Andamanensee',
    ':Tasman Sea': 'Tasmansee',
    ':Coral Sea': 'Korallenmeer',
    ':Wadden Sea': 'Wattenmeer',
    /**
     * Third review (2026-11-22). Photon's spellings of the city and the oblast (Zaporizhia) and of Stavropol Krai; the
     * world's landmarks German knows by German names, as Italian's block names them; the features at home GeoNames
     * names wrongly or not at all (Würmsee is Lake Starnberg's old name, Rhein-Main-Flughafen and DHM are not what
     * German readers call them); the lakes and mountains next door; Ukraine's towns German war reporting names
     * daily, and Russia's regional capitals beside their oblasts, in the Ukrainian- and Russian-based German forms
     * (de.md §8); the Czech regions by today's names (Region Liberec, not the pre-1945 Reichenberger Region).
     */
    'UA:Zaporizhia': 'Saporischschja',
    'UA:*Zaporizhia Oblast': 'Oblast Saporischschja',
    'RU:*Stavropol Krai': 'Region Stawropol',
    'FR:Eiffel Tower': 'Eiffelturm',
    'RU:Kremlin': 'Kreml',
    'CN:Great Wall of China': 'Chinesische Mauer',
    'CN:Forbidden City': 'Verbotene Stadt',
    'GR:Acropolis': 'Akropolis',
    'IT:Leaning Tower of Pisa': 'Schiefer Turm von Pisa',
    'BR:Christ the Redeemer': 'Cristo Redentor',
    'EG:Great Sphinx of Giza': 'Sphinx von Gizeh',
    'EG:Valley of the Kings': 'Tal der Könige',
    'EC:Galápagos Islands': 'Galápagos-Inseln',
    'AR:Iguazu Falls': 'Iguaçu-Wasserfälle',
    'VN:Ha Long Bay': 'Halong-Bucht',
    'BR:Amazon River': 'Amazonas',
    'TZ:Mount Kilimanjaro': 'Kilimandscharo',
    'DE:Lake Starnberg': 'Starnberger See',
    'CH:Lake Lucerne': 'Vierwaldstättersee',
    'DE:Lake Schwerin': 'Schweriner See',
    'DE:Hohenzollern Castle': 'Burg Hohenzollern',
    'DE:Eltz Castle': 'Burg Eltz',
    'DE:Reichenau Island': 'Reichenau',
    'CH:Rhône Glacier': 'Rhonegletscher',
    'DE:Franconian Forest': 'Frankenwald',
    'DE:Technical University Munich': 'Technische Universität München',
    'DE:University Cologne': 'Universität zu Köln',
    'DE:University of Hamburg': 'Universität Hamburg',
    'CH:University of Basel': 'Universität Basel',
    'AT:Vienna University of Technology': 'Technische Universität Wien',
    'AT:Graz University of Technology': 'Technische Universität Graz',
    'DE:Heinrich-Heine-University Dusseldorf': 'Heinrich-Heine-Universität Düsseldorf',
    'CH:Glarus Alps': 'Glarner Alpen',
    'AT:Allgau Alps': 'Allgäuer Alpen',
    'DE:Bellevue Palace': 'Schloss Bellevue',
    'DE:New Palace Potsdam': 'Neues Palais',
    'DE:Friedenstein Castle': 'Schloss Friedenstein',
    'AT:Ambras Castle': 'Schloss Ambras',
    'CH:Lake Hallwil': 'Hallwilersee',
    'CH:Lake Sempach': 'Sempachersee',
    'DE:Great Plön Lake': 'Großer Plöner See',
    'AT:Pasterze Glacier': 'Pasterze',
    'DE:Lake Kochel': 'Kochelsee',
    'DE:Lake Walchen': 'Walchensee',
    'DE:Lake Kummerow': 'Kummerower See',
    'DE:Lake Steinhude': 'Steinhuder Meer',
    'DE:Lake Stechlin': 'Stechlinsee',
    'DE:Rhön Mountains': 'Rhön',
    'DE:Palatinate Forest': 'Pfälzerwald',
    'DE:Vogelsberg Mountains': 'Vogelsberg',
    'DE:Frankfurt Airport': 'Flughafen Frankfurt am Main',
    'DE:Cologne Bonn Airport': 'Flughafen Köln/Bonn',
    'DE:Münster Osnabrück International Airport': 'Flughafen Münster/Osnabrück',
    'AT:Linz Airport': 'Flughafen Linz',
    'DE:German Historical Museum': 'Deutsches Historisches Museum',
    'DE:Stuttgart University of Applied Science': '',
    'DE:Memorial Park': '',
    'DE:Opera House': '',
    'DE:Carthusian monastery Astheim': '',
    'DE:Zoological Museum (c. 1809-1889)': '',
    'IT:Lake Garda': 'Gardasee',
    'IT:Lake Como': 'Comer See',
    'IT:Lake Maggiore': 'Lago Maggiore',
    'IT:Dolomites': 'Dolomiten',
    'IL:Sea of Galilee': 'See Genezareth',
    'TZ:Lake Victoria': 'Victoriasee',
    ':Himalayas': 'Himalaya',
    693468: 'Slowjansk',
    702972: 'Lyssytschansk',
    702320: 'Makijiwka',
    709932: 'Kamjanske',
    712451: 'Berdjansk',
    713716: 'Altschewsk',
    688148: 'Jenakijewe',
    707292: 'Isjum',
    703656: 'Kupjansk',
    713122: 'Awdijiwka',
    699839: 'Nowa Kachowka',
    707244: 'Kachowka',
    690823: 'Wuhledar',
    710915: 'Tschassiw Jar',
    695357: 'Kurachowe',
    713749: 'Ochtyrka',
    709334: 'Dschankoj',
    712160: 'Bilhorod-Dnistrowskyj',
    709611: 'Drohobytsch',
    500096: 'Rjasan',
    515012: 'Orjol',
    581049: 'Archangelsk',
    571476: 'Brjansk',
    511565: 'Pensa',
    487846: 'Stawropol',
    2025339: 'Tschita',
    1506271: 'Gorno-Altaisk',
    'CZ.83': 'Region Liberec',
    'CZ.89': 'Region Ústí',
    'CZ.82': 'Region Hradec Králové',
    'CZ.86': 'Region Pardubice',
    'CZ.87': 'Region Pilsen',
    'CZ.84': 'Region Olmütz',
    'CZ.81': 'Region Karlsbad',
    'CZ.90': 'Region Zlín',
    'OM:Strait of Hormuz': 'Straße von Hormus',
    'SY:Dayr az Zawr': 'Deir ez-Zor',
    2658822: 'St. Gallen',
    'ES.57': '',
    'DK.17': 'Region Hovedstaden',
    'UA.25': 'Oblast Transkarpatien',
    'RU.15': 'Autonomer Kreis der Tschuktschen',
    'HU.02': 'Komitat Baranya',
    'IT:Reggio Calabria': '',
    "AG:St John's": '',
    'GG:St Peter Port': '',
    // Egypt's governorates German tourists' where lines carry (GeoNames' German names transliterate the Arabic).
    'EG:*Red Sea': 'Rotes Meer',
    'EG:*South Sinai': 'Südsinai',
    'EG:*North Sinai': 'Nordsinai',
    'EG:*Cairo Governorate': 'Kairo',
    'EG:*Giza Governorate': 'Gizeh',
    'EG:*Luxor Governorate': 'Luxor',
    'EG:*Aswan Governorate': 'Assuan',
    // Pre-ship review (2026-11-22): Photon's usual name for Crimea's region (de.md §8: die Krim, assigned to no one).
    'UA:*Republic of Crimea': 'Krim',
  },
  /**
   * Italian: France's new regions by their Italian names (GeoNames has the provisional ones: Nord-Passo di
   * Calais-Piccardia), Flanders, Togliatti; ancient and colonial names removed (Iconio, Tralli, Gimma, Poona), and a
   * label never takes an article (Pentagono, not Il Pentagono).
   */
  it: {
    'FR.32': 'Alta Francia',
    'FR.75': 'Nuova Aquitania',
    'FR.44': '',
    'BE:*Flanders': 'Fiandre',
    'BE:*Flemish Region': 'Fiandre',
    'RU:*Mariy-El Republic': '',
    'RU:Tolyatti': 'Togliatti',
    'US:Pentagon': 'Pentagono',
    'CA:CN Tower': '',
    'TR:Kayseri': '',
    'TR:Konya': '',
    'TR:Antakya': '',
    'TR:Aydın': '',
    'TR:Edirne': '',
    'IN:Pune': '',
    'ET:Jimma': '',
    'IT:Lido di Jesolo': '',
    'IT:Cerese': '',
    /** Ukraine's towns as the gazetteer gives them (docs/i18n/it.md §8: Kyiv, Kharkiv, Odesa), Italian's own exonyms kept. */
    'UA:Kharkiv': '',
    'UA:Donetsk': '',
    'UA:Kremenchuk': '',
    'UA:Chernivtsi': '',
    /**
     * Native review (2026-11-22): the Persian Gulf as it.md §8 names it, Cadice, the District of Columbia whole, the
     * Altai Republic without an article, the neutral Santa Sofia, Italian exonyms the thresholds or the old-spelling
     * rule missed (Zara, La Valletta, Coira, Mentone, the bilingual Istrian and Slovene towns, Bengasi, Gedda,
     * Betlemme, Calcutta), and the scholarly transliterations GeoNames gives (Lipeck, Habarovsk, Vicebsk) removed.
     */
    ':Persian Gulf': 'Golfo Persico',
    ':Arabian Gulf': 'Golfo Persico',
    'ES.60': 'Comunità Valenciana',
    'ES.34': 'Asturie',
    'US.DC': 'Distretto di Columbia',
    'RU.03': 'Repubblica dell’Altaj',
    'RU.04': 'Territorio dell’Altaj',
    'RU.66': 'San Pietroburgo',
    'SA:*Mecca Region': 'Regione della Mecca',
    2520600: 'Cadice',
    'TR:Hagia Sophia': 'Santa Sofia',
    315373: '',
    2473449: '',
    99532: 'Bassora',
    105343: 'Gedda',
    728193: '',
    146384: '',
    1804879: '',
    2518559: '',
    6534221: '',
    2022890: '',
    535121: '',
    620127: '',
    1519922: '',
    616052: 'Erevan',
    2863941: '',
    3033123: '',
    418863: '',
    99072: '',
    1512569: '',
    3703443: 'Città di Panama',
    285787: '',
    108410: 'Riad',
    261745: '',
    2794055: '',
    3186952: 'Zara',
    2562305: 'La Valletta',
    2661169: 'Coira',
    2994497: 'Mentone',
    3197753: 'Capodistria',
    3193341: 'Pirano',
    3199017: 'Isola',
    3191518: 'Rovigno',
    3192699: 'Parenzo',
    3188498: 'Umago',
    88319: 'Bengasi',
    2214846: 'Misurata',
    284315: 'Betlemme',
    284899: 'Gerico',
    359792: 'Assuan',
    2463679: 'Corfù',
    267008: 'Tiro',
    2472706: 'Biserta',
    3184081: 'Scutari',
    2750053: 'Nimega',
    1275004: 'Calcutta',
    1809858: 'Canton',
    2519240: 'Cordova',
    'UA:Odesa': '',
    /** Home towns that GeoNames misspells, and the comuni its statistical localities stand for. */
    3179337: 'Cava de’ Tirreni',
    3172996: 'Montecatini Terme',
    3219114: 'Spinea',
    3172979: 'Montecchio Maggiore',
    3170657: 'Piove di Sacco',
    3173985: 'Marcon',
    3182854: 'Ariano Irpino',
    3181209: 'Caldogno',
    3181762: 'Borgoricco',
    3176277: 'Gavardo',
    3173660: 'Medicina',
    3183257: 'Almese',
    3173385: 'Mira',
    2522849: 'Troina',
    3165018: 'Usmate Velate',
    3167562: 'Santa Maria a Vico',
    3170487: 'Poggio a Caiano',
    3179297: 'Cavaria con Premezzo',
    3179629: 'Castelletto sopra Ticino',
    /** Features and landmarks Italians know only by their Italian names. */
    'IT:Leaning Tower of Pisa': 'Torre di Pisa',
    'IT:Lake Garda': 'Lago di Garda',
    'IT:Lake Como': 'Lago di Como',
    'IT:Lake Maggiore': 'Lago Maggiore',
    'IT:Lake Iseo': 'Lago d’Iseo',
    'CH:Lake Lugano': 'Lago di Lugano',
    'IT:Mount Etna': 'Etna',
    'IT:Mount Vesuvius': 'Vesuvio',
    'IT:Vesuvius': 'Vesuvio',
    'IT:Dolomites': 'Dolomiti',
    'IT:Aeolian Islands': 'Isole Eolie',
    'IT:Gulf of Naples': 'Golfo di Napoli',
    'IT:Herculaneum': 'Ercolano',
    ':Alps': 'Alpi',
    'FR:Eiffel Tower': 'Torre Eiffel',
    'RU:Kremlin': 'Cremlino',
    'CN:Great Wall of China': 'Grande Muraglia cinese',
    'CN:Forbidden City': 'Città Proibita',
    'BR:Christ the Redeemer': 'Cristo Redentore',
    'GR:Acropolis': 'Acropoli di Atene',
    'DE:Brandenburg Gate': 'Porta di Brandeburgo',
    'DE:Neuschwanstein Castle': 'Castello di Neuschwanstein',
    'EG:Great Sphinx of Giza': 'Sfinge di Giza',
    'EG:Valley of the Kings': 'Valle dei Re',
    'OM:Strait of Hormuz': 'Stretto di Hormuz',
    'TZ:Mount Kilimanjaro': 'Kilimangiaro',
    'US:Death Valley': 'Valle della Morte',
    'AU:Great Barrier Reef': 'Grande barriera corallina',
    'EC:Galápagos Islands': 'Isole Galápagos',
    'BR:Amazon River': 'Rio delle Amazzoni',
    'VN:Ha Long Bay': 'Baia di Ha Long',
    'AR:Iguazu Falls': 'Cascate dell’Iguazú',
    'MY:Petronas Towers': 'Torri Petronas',
    'NP:Mount Everest': 'Everest',
    'BO:Lake Titicaca': 'Lago Titicaca',
    'SA:Mecca': 'La Mecca',
    'IL:Western Wall': 'Muro del Pianto',
    'US:Hollywood Sign': 'Scritta Hollywood',
    'AU:Sydney Opera House': 'Opera House di Sydney',
    'ZA:Gqeberha': '',
    'XK:Pristina': '',
    'RU:Lake Baikal': 'Lago Baikal',
    'KZ:Aral Sea': 'Lago d’Aral',
    ':Indian Ocean': 'Oceano Indiano',
    ':Arctic Ocean': 'Oceano Artico',
    ':Southern Ocean': 'Oceano Antartico',
    ':Caspian Sea': 'Mar Caspio',
    ':Arabian Sea': 'Mar Arabico',
    ':Sea of Azov': 'Mar d’Azov',
    ':Gulf of Aqaba': 'Golfo di Aqaba',
    ':Strait of Gibraltar': 'Stretto di Gibilterra',
    ':Ionian Sea': 'Mar Ionio',
    ':Aegean Sea': 'Mar Egeo',
    ':South China Sea': 'Mar Cinese Meridionale',
    ':Sea of Japan': 'Mar del Giappone',
    ':Bay of Biscay': 'Golfo di Biscaglia',
    /**
     * Second pass over the native review (2026-11-22): Marrakech (GeoNames' Italian name is not kept), Heraklion for
     * the data's Irákleion, Lago di Ginevra, Friburgo for the Swiss city as for its canton, the Danish capital region
     * and central Serbia, Ukraine's oblasts as the table writes Kyiv's (Oblast di Kharkiv, in the gazetteer's spelling,
     * it.md §17), and the Greenland Sea.
     */
    2542997: 'Marrakech',
    'GR:Irákleion': 'Heraklion',
    'CH:Lake Leman': 'Lago di Ginevra',
    'CH:Lake Geneva': 'Lago di Ginevra',
    'CH:Fribourg': 'Friburgo',
    'RS.SE': 'Serbia centrale',
    ':Greenland Sea': 'Mare di Groenlandia',
    'UA.01': 'Oblast di Cherkasy',
    'UA.02': 'Oblast di Chernihiv',
    'UA.03': 'Oblast di Chernivtsi',
    'UA.04': 'Oblast di Dnipropetrovsk',
    'UA.05': 'Oblast di Donetsk',
    'UA.06': 'Oblast di Ivano-Frankivsk',
    'UA.07': 'Oblast di Kharkiv',
    'UA.08': 'Oblast di Kherson',
    'UA.09': 'Oblast di Khmelnytskyi',
    'UA.10': 'Oblast di Kirovohrad',
    'UA.14': 'Oblast di Luhansk',
    'UA.15': 'Oblast di Leopoli',
    'UA.16': 'Oblast di Mykolaiv',
    'UA.17': 'Oblast di Odesa',
    'UA.18': 'Oblast di Poltava',
    'UA.19': 'Oblast di Rivne',
    'UA.21': 'Oblast di Sumy',
    'UA.22': 'Oblast di Ternopil',
    'UA.23': 'Oblast di Vinnytsia',
    'UA.24': 'Oblast di Volinia',
    'UA.25': 'Transcarpazia',
    'UA.26': 'Oblast di Zaporizhzhia',
    'UA.27': 'Oblast di Zhytomyr',
    /**
     * Third review (2026-11-22). The Gaza Strip and the West Bank as it.md §8 names them (Striscia di Gaza,
     * Cisgiordania; Israel's "Judea and Samaria Area" takes the West Bank's name, geocode.ts westBank), Gaza's towns as
     * Italian reporting writes them; the features at home GeoNames names wrongly or not at all (Reggia di Caserta, not
     * the palace's other name; Campidoglio is the hill, not its square); the seas, ranges and lakes German already
     * names; the landmarks' where lines (Isola di Pasqua, Stretto della Sonda); Belarus's cities and regions as Italian
     * writes them (Mogilev, Gomel, Grodno); regions abroad in Italian (Ninive, Bengala Occidentale, Baden-Württemberg).
     */
    'PS.GZ': 'Striscia di Gaza',
    'PS.WE': 'Cisgiordania',
    'PS:Khān Yūnis': 'Khan Yunis',
    'PS:Rafaḩ': 'Rafah',
    'PS:Jabālyā': 'Jabalia',
    'PS:Dayr al Balaḩ': 'Deir el-Balah',
    "VA:Saint Peter's Square": 'Piazza San Pietro',
    'VA:Vatican museum': 'Musei Vaticani',
    'IT:Roman Forum': 'Foro Romano',
    'IT:Trevi Fountain': 'Fontana di Trevi',
    'IT:Caserta Palace': 'Reggia di Caserta',
    'IT:Field of Miracles': 'Piazza dei Miracoli',
    'IT:Appennines': 'Appennini',
    'IT:Gulf of Genoa': 'Golfo di Genova',
    'IT:Capitoline Hill': 'Campidoglio',
    'IT:Archaeological museum of Milan': 'Museo archeologico di Milano',
    'IT:Milano Malpensa Airport': 'Aeroporto di Milano-Malpensa',
    'IT:Liberty Bridge': 'Ponte della Libertà',
    'IT:International museum and library of music': 'Museo internazionale e biblioteca della musica',
    'IT:Crotone Airport': 'Aeroporto di Crotone',
    'IT:Island Sardinia': 'Sardegna',
    'IT:Sicily island': 'Sicilia',
    'IT:Pompeii': 'Scavi di Pompei',
    'IT:Eppan': 'Appiano sulla Strada del Vino',
    ':Strait of Bonifacio': 'Bocche di Bonifacio',
    'FR:Palace of Versailles': 'Reggia di Versailles',
    'KZ:Baikonur Cosmodrome': 'Cosmodromo di Bajkonur',
    'CL:Easter Island': 'Isola di Pasqua',
    'ID:Sunda Strait': 'Stretto della Sonda',
    'IO:Chagos Archipelago': 'Arcipelago delle Chagos',
    ':Pyrenees': 'Pirenei',
    ':Carpathian Mountains': 'Carpazi',
    ':Iberian Peninsula': 'Penisola iberica',
    'ES:Iberian Peninsula': 'Penisola iberica',
    ':Barents Sea': 'Mare di Barents',
    ':Bering Sea': 'Mare di Bering',
    ':Coral Sea': 'Mar dei Coralli',
    ':East China Sea': 'Mar Cinese Orientale',
    ':Gulf of Bothnia': 'Golfo di Botnia',
    ':Gulf of Finland': 'Golfo di Finlandia',
    ':Gulf of Thailand': 'Golfo di Thailandia',
    ':Gulf of Tonkin': 'Golfo del Tonchino',
    ':Kara Sea': 'Mare di Kara',
    ':Laptev Sea': 'Mare di Laptev',
    ':Tasman Sea': 'Mar di Tasman',
    ':Wadden Sea': 'Mare dei Wadden',
    'NL:Wadden Sea': 'Mare dei Wadden',
    ':White Sea': 'Mar Bianco',
    ':Andaman Sea': 'Mare delle Andamane',
    ':Himalayas': 'Himalaya',
    'DE:Lake Constance': 'Lago di Costanza',
    'TZ:Lake Victoria': 'Lago Vittoria',
    625665: 'Mogilev',
    627907: 'Gomel',
    'BY:Hrodna': 'Grodno',
    'BY.01': 'Regione di Brest',
    'BY.02': 'Regione di Gomel',
    'BY.03': 'Regione di Grodno',
    'BY.05': 'Regione di Minsk',
    'BY.06': 'Regione di Mogilev',
    'BY.07': 'Regione di Vitebsk',
    'DE:*Baden-Wurttemberg': 'Baden-Württemberg',
    'IQ:*Nineveh': 'Ninive',
    'LY:*Banghazi': 'Bengasi',
    'IN:*West Bengal': 'Bengala Occidentale',
    'LB:*South Governorate': 'Governatorato del Sud',
    'IL:*Northern District': 'Distretto Settentrionale',
    'IL:*Central District': 'Distretto Centrale',
    'IL:*Southern District': 'Distretto Meridionale',
    'IL:*Jerusalem District': 'Distretto di Gerusalemme',
    'IL:*Haifa District': 'Distretto di Haifa',
    'IL:*Tel Aviv District': 'Distretto di Tel Aviv',
    'RU:Khabarovsk': 'Chabarovsk',
    'DE:Hameln': '',
    'YT:Mamoudzou': '',
    'IT:Ischia Porto': '',
    'DK.17': 'Hovedstaden',
    // Pre-ship review (2026-11-22): Photon's usual name for Crimea's region (it.md §8: Crimea, attributed to no state).
    'UA:*Republic of Crimea': 'Crimea',
  },
  /**
   * Ukraine's first-level names as its Constitution lists them (docs/i18n/uk.md §4.3: official names are never
   * "corrected": the city is Дніпро, the oblast still Дніпропетровська). GeoNames' own Ukrainian names capitalise
   * «Область» and call Crimea «Республіка Крим».
   */
  uk: {
    'UA.01': 'Черкаська область',
    'UA.02': 'Чернігівська область',
    'UA.03': 'Чернівецька область',
    'UA.04': 'Дніпропетровська область',
    'UA.05': 'Донецька область',
    'UA.06': 'Івано-Франківська область',
    'UA.07': 'Харківська область',
    'UA.08': 'Херсонська область',
    'UA.09': 'Хмельницька область',
    'UA.10': 'Кіровоградська область',
    'UA.11': 'Автономна Республіка Крим',
    'UA.12': 'місто Київ',
    'UA.13': 'Київська область',
    'UA.14': 'Луганська область',
    'UA.15': 'Львівська область',
    'UA.16': 'Миколаївська область',
    'UA.17': 'Одеська область',
    'UA.18': 'Полтавська область',
    'UA.19': 'Рівненська область',
    'UA.20': 'місто Севастополь',
    'UA.21': 'Сумська область',
    'UA.22': 'Тернопільська область',
    'UA.23': 'Вінницька область',
    'UA.24': 'Волинська область',
    'UA.25': 'Закарпатська область',
    'UA.26': 'Запорізька область',
    'UA.27': 'Житомирська область',
    'TR:Hagia Sophia': 'Айя-Софія',
    'IN:Taj Mahal': 'Тадж-Махал',
    'CL:Moai': 'Моаї',
    'CH:Matterhorn': 'Маттерхорн',
    'GF:Guiana Space Centre': 'Гвіанський космічний центр',
    /** Towns renamed since 2016 that GeoNames still names in Ukrainian by their Soviet names (Красний Луч, Щорс). */
    'UA:Khrustalnyi': 'Хрустальний',
    'UA:Sheptytskyi': 'Шептицький',
    'UA:Khrestivka': 'Хрестівка',
    'UA:Holubivka': 'Голубівка',
    'UA:Snovsk': 'Сновськ',
    'UA:Chystyakove': 'Чистякове',
    'UA:Khanzhonkivskyi': '',
    'RU:Yekaterinburg': 'Єкатеринбург',
    "BY:Homyel'": 'Гомель',
    /**
     * Native review (2026-11-22). Towns GeoNames still names by a former name (Ювілейне for Katerynivka,
     * Юнокомунарівськ for Bunhe, renamed in 2016) or by a neighbour's (Станично-Луганське), and towns it has no
     * Ukrainian name for, or too few people (Druzhkivka, Kadiyivka); Delhi, not Old Delhi; the Golden Gate Bridge as
     * uk.md §4.4 names it; the standard spellings where GeoNames' first is another (Сан-Франциско, Братислава,
     * Брюссель, Макао; abroad, г for ґ by Правопис §122); the capitals and large cities GeoNames has no Ukrainian name
     * for; and Chernobyl's plant.
     */
    688073: 'Бунге',
    8354605: 'Святопетрівське',
    688089: 'Катеринівка',
    692953: 'Станиця Луганська',
    695965: 'П’ятихатки',
    616743: 'Дружківка',
    692975: 'Кадіївка',
    702417: 'Люботин',
    697592: 'Сокологірськ',
    699675: 'Новоазовськ',
    1273294: 'Делі',
    5391959: 'Сан-Франциско',
    1821274: 'Макао',
    1651944: 'В’єнтьян',
    3060972: 'Братислава',
    2800866: 'Брюссель',
    2729907: 'Лонг’їр',
    618426: 'Кишинів',
    'MD:Kishinev': 'Кишинів',
    538560: 'Курськ',
    578072: 'Бєлгород',
    571476: 'Брянськ',
    479561: 'Уфа',
    1502026: 'Красноярськ',
    472045: 'Воронеж',
    542420: 'Краснодар',
    1488754: 'Тюмень',
    482283: 'Тольятті',
    629634: 'Брест',
    627904: 'Гродно',
    620127: 'Вітебськ',
    625665: 'Могильов',
    761168: 'Перемишль',
    759734: 'Ряшів',
    765876: 'Люблін',
    774558: 'Холм',
    617239: 'Тирасполь',
    618605: 'Бєльці',
    112931: 'Тегеран',
    1261481: 'Нью-Делі',
    1269843: 'Хайдарабад',
    1526273: 'Астана',
    3871336: 'Сантьяго',
    2267057: 'Лісабон',
    792680: 'Белград',
    1221874: 'Душанбе',
    3703443: 'Панама',
    3598132: 'Гватемала',
    285787: 'Кувейт',
    6691831: 'Ватикан',
    2993458: 'Монако',
    3489854: 'Кінгстон',
    2422465: 'Конакрі',
    2427123: 'Нджамена',
    373303: 'Джуба',
    3041563: 'Андорра-ла-Велья',
    3042030: 'Вадуц',
    3173435: 'Мілан',
    1853909: 'Осака',
    1848354: 'Йокогама',
    6173331: 'Ванкувер',
    2925533: 'Франкфурт-на-Майні',
    2643123: 'Манчестер',
    311046: 'Ізмір',
    360995: 'Гіза',
    'US:Golden Gate Bridge': 'Міст Золоті Ворота',
    'US:Hartsfield–Jackson Airport': 'Аеропорт Гартсфілд-Джексон',
    'US:JFK Airport': 'Аеропорт імені Джона Кеннеді',
    'FR:Charles de Gaulle Airport': 'Аеропорт Шарль-де-Голль',
    'GB:Wembley Stadium': 'Стадіон «Вемблі»',
    'US:Lake Tahoe': 'Озеро Тахо',
    'UA:Chernobyl': 'Чорнобильська АЕС',
    ':Sea of Azov': 'Азовське море',
    'AE:Burj Khalifa': 'Бурдж-Халіфа',
    'CN:Great Wall of China': 'Великий китайський мур',
    'CN:Forbidden City': 'Заборонене місто',
    'PE:Machu Picchu': 'Мачу-Пікчу',
    'BR:Christ the Redeemer': 'Статуя Христа-Спасителя',
    'ES:Sagrada Família': 'Саграда Фамілія',
    'GR:Acropolis': 'Акрополь',
    'IT:Leaning Tower of Pisa': 'Пізанська вежа',
    'DE:Brandenburg Gate': 'Бранденбурзькі ворота',
    'KZ:Baikonur Cosmodrome': 'Космодром Байконур',
    'RU:Lake Baikal': 'Байкал',
    'NP:Mount Everest': 'Еверест',
    'AU:Ayers Rock': 'Улуру',
    ':Laptev Sea': 'Море Лаптєвих',
    /**
     * Second pass over the native review (2026-11-22): the towns of 10–16k a namesake's junk name hid (Миколаївка,
     * Слобожанське, Гірник, Кальміуське: one name for every town so spelt), the best-known districts, the regions of
     * Belarus, Poland and Russia GeoNames has no Ukrainian name for, OpenStreetMap's spellings of two oblasts,
     * Washington, D.C. as a where line writes it, Chornobyl's plant as the geocoders name it, and Uluru.
     */
    'UA:Mykolaivka': 'Миколаївка',
    // The districts of Kyiv, Kharkiv, Lviv and Odesa readers know by name, which a pin in the city is named by (the
    // table names no section of a city by rule: GeoNames' Ukrainian names for them are a namesake's as often as not).
    'UA:Obolon': 'Оболонь',
    'UA:Podil': 'Поділ',
    'UA:Pechersk': 'Печерськ',
    'UA:Vyhurivshchyna-Troyeshchyna': 'Вигурівщина-Троєщина',
    'UA:Darnytsya': 'Дарниця',
    'UA:Pozniaky': 'Позняки',
    'UA:Teremky': 'Теремки',
    'UA:Lukyanivka': 'Лук’янівка',
    'UA:Shulyavka': 'Шулявка',
    'UA:Kurenivka': 'Куренівка',
    'UA:Rusanivka': 'Русанівка',
    'UA:Svyatoshyn': 'Святошин',
    'UA:Holosiyiv': 'Голосіїв',
    'UA:Vynohradar': 'Виноградар',
    'UA:Saltivka': 'Салтівка',
    'UA:Sykhiv': 'Сихів',
    'UA:Moldavanka': 'Молдаванка',
    'UA:Slobozhanske': 'Слобожанське',
    'UA:Hirnyk': 'Гірник',
    "UA:Kal'mius'ke": 'Кальміуське',
    'UA:Chornobyl Nuclear Power Plant': 'Чорнобильська АЕС',
    'UA:*Zaporizhia Oblast': 'Запорізька область',
    'UA:*Vinnytsya Oblast': 'Вінницька область',
    'AU:Uluru': 'Улуру',
    'US:Washington, D.C.': 'Вашингтон',
    'BY.01': 'Брестська область',
    'BY.03': 'Гродненська область',
    'BY.06': 'Могильовська область',
    'PL.73': 'Куявсько-Поморське воєводство',
    'PL.78': 'Мазовецьке воєводство',
    'PL.79': 'Опольське воєводство',
    'PL.81': 'Підляське воєводство',
    'PL.82': 'Поморське воєводство',
    'PL.83': 'Сілезьке воєводство',
    'PL.84': 'Свентокшиське воєводство',
    'RU.29': 'Кемеровська область',
    'RU.32': 'Ханти-Мансійський автономний округ',
    'RU.66': 'Санкт-Петербург',
    'RU.68': 'Північна Осетія',
    'RU.80': 'Удмуртія',
    'RU.91': 'Красноярський край',
    'RU.92': 'Камчатський край',
    /**
     * Third review (2026-11-22). Gaza, the Gaza Strip and the West Bank as uk.md §8 names them, and Gaza's towns; the
     * geocoders' "Republic of Crimea"; Gomel's region (GeoNames marks the right spelling historic); any kremlin is
     * Кремль (the English key reaches Tula's too); the airports without «Міжнародний», as the others; the cities the
     * thresholds miss that Ukrainian readers search (Venice is §4.4's Венеція); Ukraine's own features, the seas and
     * the largest districts of Kyiv and Kharkiv, by hand (GeoNames' names for sections are often a namesake's); the
     * state of Washington as a state, and New York's as one on its own row.
     */
    'PS:Gaza': 'Газа',
    'PS.GZ': 'Сектор Гази',
    'PS.WE': 'Західний берег',
    'PS:Khān Yūnis': 'Хан-Юніс',
    'PS:Rafaḩ': 'Рафах',
    'PS:Jabālyā': 'Джабалія',
    294801: 'Хайфа',
    'UA:*Republic of Crimea': 'Автономна Республіка Крим',
    'BY.02': 'Гомельська область',
    'RU:Kremlin': 'Кремль',
    'AE:Dubai International Airport': 'Аеропорт Дубай',
    'CA:Pearson Airport': 'Аеропорт Торонто-Пірсон',
    'PL:*Lower Silesia': 'Нижньосілезьке воєводство',
    'US.WA': 'Штат Вашингтон',
    'US:#New York': 'Штат Нью-Йорк',
    3164603: 'Венеція',
    3165524: 'Турин',
    2660646: 'Женева',
    5809844: 'Сіетл',
    5506956: 'Лас-Вегас',
    4164138: 'Маямі',
    554234: 'Калінінград',
    491422: 'Сочі',
    518255: 'Новоросійськ',
    1856057: 'Нагоя',
    2825297: 'Штутгарт',
    2934246: 'Дюссельдорф',
    'SA:Mecca': 'Мекка',
    'OM:Strait of Hormuz': 'Ормузька протока',
    'AU:Great Barrier Reef': 'Великий Бар’єрний риф',
    'UA:Snake Island': 'Острів Зміїний',
    'UA:Hoverla': 'Говерла',
    'UA:Babi Yar': 'Бабин Яр',
    'UA:Ostriv Khortytsia': 'Хортиця',
    'UA:Svitiaz Lake': 'Світязь',
    'UA:Kerch Strait': 'Керченська протока',
    'UA:Crimean Bridge': 'Кримський міст',
    'UA:Trukhaniv Island': 'Труханів острів',
    'UA:Chonhar Peninsula': 'Чонгар',
    'UA:Boryspil Airport': 'Аеропорт Бориспіль',
    'UA:Odesa International Airport': 'Аеропорт Одеса',
    'UA:Kharkiv International Airport': 'Аеропорт Харків',
    ':Persian Gulf': 'Перська затока',
    ':English Channel': 'Ла-Манш',
    'GB:English Channel': 'Ла-Манш',
    ':Gulf of Finland': 'Фінська затока',
    ':Gulf of Aden': 'Аденська затока',
    ':Strait of Gibraltar': 'Гібралтарська протока',
    ':Bay of Biscay': 'Біскайська затока',
    ':Gulf of Thailand': 'Сіамська затока',
    ':Gulf of Tonkin': 'Тонкінська затока',
    ':Gulf of Oman': 'Оманська затока',
    'UA:Dniprovskyi': 'Дніпровський район',
    'UA:Saltivskyi': 'Салтівський район',
    'UA:Shevchenkivskyi': 'Шевченківський район',
    'UA:Borshchahivka': 'Борщагівка',
    'UA:Kholodna Hora': 'Холодна Гора',
    'UA:Oleksiyivka': 'Олексіївка',
    'UA:Nyvky': 'Нивки',
    'UA:Solomyanka': 'Солом’янка',
    'UA:Syrets': 'Сирець',
    'UA:Novyi Lviv': 'Новий Львів',
  },
  /**
   * Russian: Ukraine's oblasts by their standard Russian names (docs/i18n/ru.md §8: Днепропетровская, Кировоградская;
   * Crimea is Крым, in Ukraine, with no «Республика»: that is the occupying administration's name), and Sevastopol.
   */
  ru: {
    'UA.01': 'Черкасская область',
    'UA.02': 'Черниговская область',
    'UA.03': 'Черновицкая область',
    'UA.04': 'Днепропетровская область',
    'UA.05': 'Донецкая область',
    'UA.06': 'Ивано-Франковская область',
    'UA.07': 'Харьковская область',
    'UA.08': 'Херсонская область',
    'UA.09': 'Хмельницкая область',
    'UA.10': 'Кировоградская область',
    'UA.11': 'Крым',
    'UA.12': 'Киев',
    'UA.13': 'Киевская область',
    'UA.14': 'Луганская область',
    'UA.15': 'Львовская область',
    'UA.16': 'Николаевская область',
    'UA.17': 'Одесская область',
    'UA.18': 'Полтавская область',
    'UA.19': 'Ровенская область',
    'UA.20': 'Севастополь',
    'UA.21': 'Сумская область',
    'UA.22': 'Тернопольская область',
    'UA.23': 'Винницкая область',
    'UA.24': 'Волынская область',
    'UA.25': 'Закарпатская область',
    'UA.26': 'Запорожская область',
    'UA.27': 'Житомирская область',
    /** Brasília is Бразилиа (GeoNames gives it the country's name, Бразилия). */
    3469058: 'Бразилиа',
    'SA:Mecca': 'Мекка',
    'CL:Moai': 'Моаи',
    'TR:Hagia Sophia': 'Айя-София',
    'GF:Guiana Space Centre': 'Гвианский космический центр',
    'US:Vandenberg Space Force Base': 'База Ванденберг',
    'US:Yosemite Valley': 'Долина Йосемити',
    'US:Death Valley': 'Долина Смерти',
    'US:LAX': '',
    'US:Golden Gate Park': '',
    'PK:K2': '',
    'OM:Strait of Hormuz': 'Ормузский пролив',
    /** Regions in full, where GeoNames abbreviates or uses a colloquial name (Ставрополье, Ямало-Ненецкий АО). */
    'RU.70': 'Ставропольский край',
    'RU.29': 'Кемеровская область',
    'RU.64': 'Сахалинская область',
    'RU.87': 'Ямало-Ненецкий автономный округ',
    'RU.89': 'Еврейская автономная область',
    'RU.50': 'Ненецкий автономный округ',
    'RU.15': 'Чукотский автономный округ',
    /**
     * Native review (2026-11-22). Murmansk (GeoNames marks its only Russian name colloquial), Kherson and Bakhmut
     * (below the 100,000 the rule takes in Ukraine), Batken; Puebla, not its ceremonial name; ё where Russian writes it
     * (Могилёвская); misspelt capitals (Гитеге, Пагопаго); the republics by their usual short names, Коми with its
     * class word; the forms Russian readers use (Анталья, Калькутта, Алеппо, Кремниевая долина); short airport names;
     * the Golden Gate Bridge and Chernobyl's plant as ru.md §4.3 names them; and the places readers know in Russian
     * that GeoNames names but the thresholds miss (Rules.include).
     */
    524305: 'Мурманск',
    706448: 'Херсон',
    713174: 'Бахмут',
    1528735: 'Баткен',
    'KG:Issyk-Kul': 'Иссык-Куль',
    3521081: 'Пуэбла',
    'BY.06': 'Могилёвская область',
    9983718: 'Черёмушки',
    323777: 'Анталья',
    426272: 'Гитега',
    4795467: 'Шарлотта-Амалия',
    5881576: 'Паго-Паго',
    3579925: 'Сент-Джорджес',
    'RU.27': 'Карачаево-Черкесия',
    'RU.08': 'Башкортостан',
    'RU.11': 'Бурятия',
    'RU.79': 'Тыва',
    'RU.34': 'Республика Коми',
    1275004: 'Калькутта',
    170063: 'Алеппо',
    1521368: 'Байконур',
    'NZ:Milford Sound': 'Милфорд-Саунд',
    'US:Silicon Valley': 'Кремниевая долина',
    'US:Golden Gate Bridge': 'Мост Золотые Ворота',
    'US:JFK Airport': 'Аэропорт имени Кеннеди',
    'US:Hartsfield–Jackson Airport': 'Аэропорт Хартсфилд-Джексон',
    "US:O'Hare Airport": 'Аэропорт О’Хара',
    'CA:Pearson Airport': 'Аэропорт Пирсон',
    'US:Lake Tahoe': 'Озеро Тахо',
    'US:Mount Rainier': 'Гора Рейнир',
    'GB:Wembley Stadium': 'Стадион Уэмбли',
    'SG:Changi Airport': 'Аэропорт Чанги',
    'AQ:McMurdo Station': 'Станция Мак-Мердо',
    'AR:Iguazu Falls': 'Водопады Игуасу',
    'UA:Chernobyl': 'Чернобыльская АЭС',
    'KZ:Baikonur Cosmodrome': 'Космодром Байконур',
    'MD:Kishinev': 'Кишинёв',
    'AE:Burj Khalifa': 'Бурдж-Халифа',
    'CN:Great Wall of China': 'Великая Китайская стена',
    'CN:Forbidden City': 'Запретный город',
    'BR:Christ the Redeemer': 'Статуя Христа-Искупителя',
    'GR:Acropolis': 'Акрополь',
    'DE:Brandenburg Gate': 'Бранденбургские ворота',
    'NP:Mount Everest': 'Эверест',
    'JP:Mount Fuji': 'Фудзи',
    'US:Area 51': 'Зона 51',
    'EG:Pyramids of Giza': 'Пирамиды Гизы',
    'AU:Ayers Rock': 'Улуру',
    'US:Kennedy Space Center': 'Космический центр Кеннеди',
    'PA:Panama Canal': 'Панамский канал',
    'EG:Suez Canal': 'Суэцкий канал',
    'IT:Mount Vesuvius': 'Везувий',
    'IT:Vesuvius': 'Везувий',
    'ZA:Table Mountain': 'Столовая гора',
    'KH:Angkor Wat': 'Ангкор-Ват',
    ':Gulf of Tonkin': 'Тонкинский залив',
    'RU.63': 'Якутия',
    ':English Channel': 'Ла-Манш',
    /**
     * Second pass over the native review (2026-11-22): the regional seats under the size rule (Анадырь, Нарьян-Мар,
     * Магас), Moscow, Almaty and Osh as regions, Mecklenburg-Vorpommern, OpenStreetMap's spellings of the republics
     * and krais and of three regions of Belarus and Kazakhstan (what Photon writes in a where line), Washington, D.C.
     * as a landmark's where line writes it, and Uluru.
     */
    'RU:Anadyr': 'Анадырь',
    "RU:Nar'yan-Mar": 'Нарьян-Мар',
    'RU:Magas': 'Магас',
    'RU.48': 'Москва',
    'KZ.02': 'Алматы',
    'KG.10': 'Ош',
    'DE.12': 'Мекленбург — Передняя Померания',
    'AU:Uluru': 'Улуру',
    'US:Washington, D.C.': 'Вашингтон',
    'RU:*Republic of Tatarstan': 'Татарстан',
    'RU:*Republic of Bashkortostan': 'Башкортостан',
    'RU:*Republic of Mordovia': 'Мордовия',
    'RU:*Primorsky Krai': 'Приморский край',
    'RU:*Stavropol Krai': 'Ставропольский край',
    'RU:*Zabaykalsky Krai': 'Забайкальский край',
    'RU:*Republic of Dagestan': 'Дагестан',
    'RU:*Udmurt Republic': 'Удмуртия',
    'RU:*Republic of Buryatia': 'Бурятия',
    'RU:*Sakha Republic': 'Якутия',
    'RU:*Republic of Ingushetia': 'Ингушетия',
    'RU:*Kabardino-Balkarian Republic': 'Кабардино-Балкария',
    'RU:*Karachay-Cherkess Republic': 'Карачаево-Черкесия',
    'RU:*Republic of Adygea': 'Адыгея',
    'RU:*Republic of Kalmykia': 'Калмыкия',
    'RU:*Republic of Khakassia': 'Хакасия',
    'RU:*Mari El Republic': 'Марий Эл',
    'RU:*Khanty-Mansi Autonomous Okrug': 'Ханты-Мансийский автономный округ',
    'BY:*Hrodna Region': 'Гродненская область',
    'BY:*Grodno Region': 'Гродненская область',
    'KZ:*Jetisu Region': 'Жетысуская область',
    /**
     * Third review (2026-11-22). The geocoders' "Republic of Crimea" is Крым (ru.md §8), and Crimea's resort towns; the
     * Ukrainian towns the news names whose GeoNames populations are stale (Краматорск, Славянск, Буча, Ирпень); the
     * tourist places, the best-known cities of Europe and the US, and the home towns under 100,000 Russian readers
     * search; the world's best-known landmarks; Gaza, the Gaza Strip and the West Bank; the state of Washington as
     * ru.md §4.3 writes it, and New York's as a state on its own row; Dubai's airport as short as the others, the
     * Gateway Arch as ru.wikipedia names it; two home regions as Open-Meteo spells them.
     */
    'UA:*Republic of Crimea': 'Крым',
    713513: 'Алушта',
    692315: 'Судак',
    709161: 'Феодосия',
    697124: 'Коктебель',
    712969: 'Бахчисарай',
    704508: 'Краматорск',
    693468: 'Славянск',
    702972: 'Лисичанск',
    704422: 'Покровск',
    711350: 'Буча',
    707565: 'Ирпень',
    707292: 'Изюм',
    349340: 'Шарм-эль-Шейх',
    324190: 'Аланья',
    1572151: 'Нячанг',
    1645528: 'Денпасар',
    2643123: 'Манчестер',
    2644210: 'Ливерпуль',
    2996944: 'Лион',
    2990440: 'Ницца',
    2825297: 'Штутгарт',
    2934246: 'Дюссельдорф',
    2910831: 'Ганновер',
    2861650: 'Нюрнберг',
    2944388: 'Бремен',
    2747891: 'Роттердам',
    2514256: 'Малага',
    2510911: 'Севилья',
    5110302: 'Бруклин',
    5125771: 'Манхэттен',
    470546: 'Выборг',
    582182: 'Анапа',
    510291: 'Петергоф',
    'ES:Sagrada Família': 'Саграда Фамилия',
    'MX:Chichén Itzá': 'Чичен-Ица',
    'MX:Teotihuacan': 'Теотиуакан',
    'AU:Great Barrier Reef': 'Большой Барьерный риф',
    'VN:Ha Long Bay': 'Бухта Халонг',
    'EC:Galápagos Islands': 'Галапагосские острова',
    'US:Yellowstone': 'Йеллоустон',
    'US:Mount Rushmore': 'Гора Рашмор',
    'US:Mauna Kea': 'Мауна-Кеа',
    'TR:Cappadocia': 'Каппадокия',
    'BR:Amazon River': 'Амазонка',
    'BR:Maracanã': 'Маракана',
    'MY:Petronas Towers': 'Башни Петронас',
    'ID:Borobudur': 'Боробудур',
    'EG:Great Sphinx of Giza': 'Большой сфинкс',
    'EG:Valley of the Kings': 'Долина царей',
    'NL:Schiphol': 'Схипхол',
    'FR:Charles de Gaulle Airport': 'Аэропорт Шарль-де-Голль',
    'CU:Guantanamo Bay': 'Гуантанамо',
    'JP:Fukushima Daiichi': 'АЭС Фукусима-1',
    'PH:Mount Pinatubo': 'Пинатубо',
    'IS:Eyjafjallajökull': 'Эйяфьядлайёкюдль',
    'BO:Salar de Uyuni': 'Солончак Уюни',
    'VE:Angel Falls': 'Анхель',
    'PS:Gaza': 'Газа',
    'PS.GZ': 'Сектор Газа',
    'PS.WE': 'Западный берег реки Иордан',
    'US.WA': 'Штат Вашингтон',
    'US:#New York': 'Штат Нью-Йорк',
    'AE:Dubai International Airport': 'Аэропорт Дубай',
    'US:Gateway Arch': 'Ворота на Запад',
    'RU:*Khanty-Mansiysk Autonomous Okrug – Ugra': 'Ханты-Мансийский автономный округ — Югра',
    'RU:*Sakha (Yakutia)': 'Якутия',
  },
  /**
   * Vietnamese: the 34 provinces and cities since the 2025 merger by their Vietnamese names (GeoNames has few, and
   * writes the new ones in ASCII), bare as a where line writes them (Nghệ An, not Tỉnh Nghệ An); Ho Chi Minh City by
   * its official name, as the task and docs/i18n/vi.md write it. The East Sea and its islands by their Vietnamese names
   * on Vietnamese pages, display only, as Korean shows 동해 (vi.md §8; approved by the owner, 2026-11-22): countryless,
   * and in the countries the data files them under.
   */
  vi: {
    'VN.01': 'Hà Nội',
    'VN.04': 'Cao Bằng',
    'VN.08': 'Tuyên Quang',
    'VN.11': 'Điện Biên',
    'VN.12': 'Lai Châu',
    'VN.14': 'Sơn La',
    'VN.15': 'Lào Cai',
    'VN.19': 'Thái Nguyên',
    'VN.20': 'Lạng Sơn',
    'VN.22': 'Quảng Ninh',
    'VN.24': 'Bắc Ninh',
    'VN.25': 'Phú Thọ',
    'VN.31': 'Hải Phòng',
    'VN.33': 'Hưng Yên',
    'VN.37': 'Ninh Bình',
    'VN.38': 'Thanh Hóa',
    'VN.40': 'Nghệ An',
    'VN.42': 'Hà Tĩnh',
    'VN.44': 'Quảng Trị',
    'VN.46': 'Huế',
    'VN.48': 'Đà Nẵng',
    'VN.51': 'Quảng Ngãi',
    'VN.52': 'Gia Lai',
    'VN.56': 'Khánh Hòa',
    'VN.66': 'Đắk Lắk',
    'VN.68': 'Lâm Đồng',
    'VN.75': 'Đồng Nai',
    'VN.79': 'Thành phố Hồ Chí Minh',
    'VN.80': 'Tây Ninh',
    'VN.82': 'Đồng Tháp',
    'VN.86': 'Vĩnh Long',
    'VN.91': 'An Giang',
    'VN.92': 'Cần Thơ',
    'VN.96': 'Cà Mau',
    1566083: 'Thành phố Hồ Chí Minh',
    ':South China Sea': 'Biển Đông',
    'VN:South China Sea': 'Biển Đông',
    'TH:South China Sea': 'Biển Đông',
    ':Paracel Islands': 'Quần đảo Hoàng Sa',
    ':Xisha Islands': 'Quần đảo Hoàng Sa',
    ':Spratly Islands': 'Quần đảo Trường Sa',
    ':Nansha Islands': 'Quần đảo Trường Sa',
    'FR:Mont Blanc': '',
    /** Modern Vietnamese writes these as their own names (Busan, Incheon, Pleiku), not as old Sino-Vietnamese ones. */
    'KR:Busan': '',
    'KR:Incheon': '',
    'KR:Daegu': '',
    'VN:Pleiku': '',
    'NZ:Lower Hutt': '',
    'US:Palm Desert': '',
    'KH:*Kampot': '',
    /**
     * Native review (2026-11-22). The Paracels as the offline list names them (Xisha Islands(Paracel Islands)), the
     * islands and reefs of both archipelagos by their Vietnamese names wherever the data files them (display only, as
     * Biển Đông: vi.md §8, approved by the owner on 2026-11-22; the country GeoNames gives some, China, is still the
     * owner's to decide), the country's own features, airports and sights in Vietnamese, Ho Chi Minh City's districts
     * by number, GeoNames' misspellings at home, the Chinese provinces and towns GeoNames names in pinyin, and
     * namesakes that took another place's name (Longshan as Liêu Nguyên).
     */
    ':Xisha Islands(Paracel Islands)': 'Quần đảo Hoàng Sa',
    'CN:Johnson Reef': 'Đá Gạc Ma',
    'CN:Meiji Reef': 'Đá Vành Khăn',
    'CN:Mischief Reef': 'Đá Vành Khăn',
    'CN:Sand Cay': 'Đảo Sơn Ca',
    'CN:Triton Island': 'Đảo Tri Tôn',
    'CN:Tree Island': 'Đảo Cây',
    'CN:Rocky Island': 'Đảo Đá',
    ':Woody Island': 'Đảo Phú Lâm',
    'CN:Yongxing Island Airport': 'Sân bay đảo Phú Lâm',
    'CN:Taiping Island Airport': 'Sân bay đảo Ba Bình',
    'CN:Walker Shoal': 'Bãi Walker',
    'CN:North Danger Reef': 'Cụm Song Tử',
    'VN:Pattle Island': 'Đảo Hoàng Sa',
    'VN:Spratly Island': 'Đảo Trường Sa',
    'VN:Amboyna Cay': 'Đảo An Bang',
    'VN:Namyit Island': 'Đảo Nam Yết',
    ':Sin Cowe Island': 'Đảo Sinh Tồn',
    ':Southwest Cay': 'Đảo Song Tử Tây',
    'VN:Pulau Kondor Islands': 'Côn Đảo',
    'VN:Ha Long Bay': 'Vịnh Hạ Long',
    'VN:Hạ Long Bay': 'Vịnh Hạ Long',
    ':Gulf of Tonkin': 'Vịnh Bắc Bộ',
    ':Gulf of Thailand': 'Vịnh Thái Lan',
    'VN:Mekong Delta': 'Đồng bằng sông Cửu Long',
    7304197: 'Mũi Né',
    'VN:Noi Bai International Airport': 'Sân bay quốc tế Nội Bài',
    'VN:Tan Son Nhat International Airport': 'Sân bay quốc tế Tân Sơn Nhất',
    'VN:Da Nang International Airport': 'Sân bay quốc tế Đà Nẵng',
    'VN:Ho Chi Minh Mausoleum': 'Lăng Chủ tịch Hồ Chí Minh',
    'VN:Turtle Tower': 'Tháp Rùa',
    'VN:Long Bien Bridge': 'Cầu Long Biên',
    'VN:Quận Một': 'Quận 1',
    'VN:Quận Hai': 'Quận 2',
    'VN:Quận Ba': 'Quận 3',
    'VN:Quận Bốn': 'Quận 4',
    'VN:Quận Năm': 'Quận 5',
    'VN:Quận Sáu': 'Quận 6',
    'VN:Quận Bảy': 'Quận 7',
    'VN:Quận Chín': 'Quận 9',
    'VN:Quận Mười': 'Quận 10',
    'VN:Quận Mười Một': 'Quận 11',
    'VN:Đưc Trọng': 'Đức Trọng',
    1587048: 'Ea Na',
    1590428: 'Ea Hiao',
    'CN:Longshan': '',
    1810821: 'Phúc Châu',
    'CN.10': 'Hà Bắc',
    'CN.09': 'Hà Nam',
    'CN.01': 'An Huy',
    'CN.15': 'Cam Túc',
    'CN.13': 'Tân Cương',
    'CN.21': 'Ninh Hạ',
    'CN.33': 'Trùng Khánh',
    1673820: 'Cao Hùng',
    'TW.02': 'Cao Hùng',
    'GB.ENG': 'Anh',
    'LA.24': 'Viêng Chăn',
    1651944: 'Viêng Chăn',
    'US:Central Park': '',
    1822214: '',
    3067696: 'Praha',
    'US.SC': 'Nam Carolina',
    'US.SD': 'Nam Dakota',
    'UA:Kyiv': '',
    'US:Denali': '',
    'MO:Macau': '',
    'MO:Macao': '',
    'GB:Newcastle upon Tyne': '',
    'US:Golden Gate Park': '',
    /**
     * Second pass over the native review (2026-11-22): Itu Aba (Đảo Ba Bình) as the offline list names it, the regions
     * named like their cities (Bắc Kinh, Thượng Hải, Thiên Tân, Phnôm Pênh), Taiwan's two, and the seas GeoNames has no
     * Vietnamese name for; Taishan and Fuyang are two cities each in China with one English name, so neither is named
     * (a search still finds the larger by its name, ALIASES).
     */
    ':Itu Aba Island': 'Đảo Ba Bình',
    'CN.22': 'Bắc Kinh',
    'CN.23': 'Thượng Hải',
    'CN.28': 'Thiên Tân',
    'KH.22': 'Phnôm Pênh',
    'TW.01': 'Phúc Kiến',
    'TW.04': 'Đài Loan',
    'CN:Taishan': '',
    'CN:Fuyang': '',
    ':Mediterranean Sea': 'Địa Trung Hải',
    ':Red Sea': 'Biển Đỏ',
    ':East China Sea': 'Biển Hoa Đông',
    ':Arctic Ocean': 'Bắc Băng Dương',
    ':Southern Ocean': 'Nam Đại Dương',
    ':Andaman Sea': 'Biển Andaman',
    ':Persian Gulf': 'Vịnh Ba Tư',
    ':Arabian Sea': 'Biển Ả Rập',
    ':Caspian Sea': 'Biển Caspi',
    ':Sea of Japan': 'Biển Nhật Bản',
    ':North Sea': 'Biển Bắc',
    ':Baltic Sea': 'Biển Baltic',
    ':Gulf of Mexico': 'Vịnh Mexico',
    /**
     * Third review (2026-11-22). Yagong Dao is Đảo Ba Ba (Đảo Quang Ảnh is Money Island, 23 km off); the reefs and
     * islands of the archipelagos take their Vietnamese names (vi.md §8: GeoNames' where it has them, the usual names
     * otherwise); the features at home the offline list shows in English or half in English (Ba Bể Lake); Laos's and
     * Cambodia's provinces without the English "Province" (Lào and Campuchia are in the regions abroad); Changsha,
     * whose namesake in Guangdong is written with the same characters; the Tyrrhenian Sea as the press writes it; Phnom
     * Penh one way, the city's.
     */
    ':Yagong Dao': 'Đảo Ba Ba',
    ':Robert Island': 'Đảo Hữu Nhật',
    ':Bombay Reef': 'Đá Bông Bay',
    ':Loaita Island': 'Đảo Loại Ta',
    ':Cornwallis South Reef': 'Đá Núi Le',
    ':Commodore Reef': 'Đá Công Đo',
    ':Half Moon Shoal': 'Bãi Trăng Khuyết',
    ':Hughes Reef': 'Đá Tư Nghĩa',
    'MY:Swallow Reef': 'Đá Hoa Lau',
    ':Cuarteron Reef': 'Đá Châu Viên',
    ':Ardasier Reef': 'Đá Kiệu Ngựa',
    ':Mariveles Reef': 'Đá Kỳ Vân',
    ':Ladd Reef': 'Đá Lát',
    ':Erica Reef': 'Đá Én Ca',
    ':Collins Reef': 'Đá Cô Lin',
    ':Gaven Reefs': 'Đá Ga Ven',
    ':Tizard Bank': 'Cụm Nam Yết',
    'PH:Thitu Island': 'Đảo Thị Tứ',
    ':Northeast Cay': 'Đảo Song Tử Đông',
    ':Flat Island': 'Đảo Bình Nguyên',
    ':Irving Reef': 'Đá Cá Nhám',
    ':Lankiam Cay': 'Đảo Panata',
    ':Investigator Shoal': 'Bãi Thám Hiểm',
    'VN:Nanshan Island': 'Đảo Vĩnh Viễn',
    'VN:Cam Ranh International Airport': 'Sân bay quốc tế Cam Ranh',
    'VN:Can Tho International Airport': 'Sân bay quốc tế Cần Thơ',
    'VN:Phu Quoc International Airport': 'Sân bay quốc tế Phú Quốc',
    'VN:Cat Bi International Airport': 'Sân bay quốc tế Cát Bi',
    'VN:Phu Quoc Island': 'Đảo Phú Quốc',
    'VN:Ba Bể Lake': 'Hồ Ba Bể',
    'VN:Trúc Bạch Lake': 'Hồ Trúc Bạch',
    'VN:Bạch Long Vĩ Island': 'Đảo Bạch Long Vĩ',
    'VN:Côn Sơn Island': 'Đảo Côn Sơn',
    'VN:Cat Ba Island': 'Đảo Cát Bà',
    'VN:Temple of Literature': 'Văn Miếu – Quốc Tử Giám',
    'VN:Phong Nha-Ke Bang National Park': 'Vườn quốc gia Phong Nha – Kẻ Bàng',
    'VN:Presidential Palace, Hanoi': 'Phủ Chủ tịch',
    'VN:Hoa Binh Dam': 'Thủy điện Hòa Bình',
    'VN:Vietnam Museum of Ethnology': 'Bảo tàng Dân tộc học Việt Nam',
    'VN:Ngok Linh': 'Ngọc Linh',
    'VN:Hoan Kiem Lake': 'Hồ Hoàn Kiếm',
    'VN:Tra Que Vegetable Village': 'Làng rau Trà Quế',
    'LA:*Champasak Province': 'Chămpasắc',
    'LA:*Savannakhet Province': 'Savannakhet',
    'LA:*Khammouane Province': 'Khăm Muộn',
    'LA:*Luang Prabang Province': 'Luông Pha Băng',
    'LA:*Salavan Province': 'Salavan',
    'KH:*Kampong Speu Province': 'Kampong Speu',
    'KH:*Phnom Penh': '',
    1815577: 'Trường Sa',
    ':Tyrrhenian Sea': 'Biển Tyrrhenian',
    /**
     * Pre-ship review (2026-11-22). The time-lapse's war zones as vi.md §8 names them: the Gaza Strip and the West Bank
     * (Gaza, Kyiv, Kharkiv and Odesa keep their own names, and Ukraine and Lebanon are countries, which the browser
     * names), and Crimea as Crimea under each of the geocoders' names for it (Photon's "Republic of Crimea" most often;
     * GeoNames' Cộng hòa Tự trị Krym is the qualifier vi.md rules out).
     */
    'PS.GZ': 'Dải Gaza',
    'PS.WE': 'Bờ Tây',
    'UA.11': 'Crimea',
    'UA:*Autonomous Republic of Crimea': 'Crimea',
    'UA:*Republic of Crimea': 'Crimea',
  },
  /**
   * Hungarian (docs/i18n/hu.md §4.3, §8.2–8.4). GeoNames has a Hungarian name for about one place in three of those
   * the table could name, and no flag tells a name in use from a medieval one, so the table was read whole against
   * hu.wikipedia's article titles (2026-11-29) and what is written here is what that reading changed: the name
   * Hungarian uses today, in Hungarian transcription for a name from another script (Harkiv, Csengtu, Dzsidda), and
   * never an old name for a place Hungarian now calls by its own (Boroszló, Grác, Kisinyov, Drinápoly: search names
   * in ALIASES).
   *
   * Home first: the counties by their official name since 2023, vármegye (hu.md §8.3; Csongrád-Csanád since 2020),
   * Photon's three statistical regions, and the features the offline list shows under an English name.
   */
  hu: {
    'HU.01': 'Bács-Kiskun vármegye',
    'HU.02': 'Baranya vármegye',
    'HU.03': 'Békés vármegye',
    'HU.04': 'Borsod-Abaúj-Zemplén vármegye',
    'HU.06': 'Csongrád-Csanád vármegye',
    'HU.08': 'Fejér vármegye',
    'HU.09': 'Győr-Moson-Sopron vármegye',
    'HU.10': 'Hajdú-Bihar vármegye',
    'HU.11': 'Heves vármegye',
    'HU.12': 'Komárom-Esztergom vármegye',
    'HU.14': 'Nógrád vármegye',
    'HU.16': 'Pest vármegye',
    'HU.17': 'Somogy vármegye',
    'HU.18': 'Szabolcs-Szatmár-Bereg vármegye',
    'HU.20': 'Jász-Nagykun-Szolnok vármegye',
    'HU.21': 'Tolna vármegye',
    'HU.22': 'Vas vármegye',
    'HU.23': 'Veszprém vármegye',
    'HU.24': 'Zala vármegye',
    'HU:*Great Plain and North': 'Alföld és Észak',
    'HU:*Transdanubia': 'Dunántúl',
    'HU:*Central Hungary': 'Közép-Magyarország',
    'HU:Balaton Lake': 'Balaton',
    'HU:Lake Balaton': 'Balaton',
    'HU:Margaret Island': 'Margit-sziget',
    'HU:Velence Lake': 'Velencei-tó',
    'HU:Lake Velence': 'Velencei-tó',
    'HU:Lake Tisza': 'Tisza-tó',
    'HU:Lake Fehér': 'Fehér-tó',
    'HU:Lake Garancsi': 'Garancsi-tó',
    'HU:Budapest City Park': 'Városliget',
    'HU:Buda Castle': 'Budavári Palota',
    'HU:Hungarian Parliament Building': 'Országház',
    "HU:Fisherman's Bastion": 'Halászbástya',
    'HU:Elizabeth Lookout': 'Erzsébet-kilátó',
    'HU:Liberty Bridge': 'Szabadság híd',
    'HU:Elisabeth Bridge': 'Erzsébet híd',
    'HU:Dohány Street Synagogue': 'Dohány utcai zsinagóga',
    'HU:Hungarian National Gallery': 'Magyar Nemzeti Galéria',
    'HU:Ethnographic Museum (Budapest)': 'Néprajzi Múzeum',
    'HU:Holocaust Memorial Center': 'Holokauszt Emlékközpont',
    'HU:House of Terror': 'Terror Háza',
    'HU:Budapest Ghetto': 'Budapesti gettó',
    'HU:Kekesteto TV Tower': 'Kékestetői tévétorony',
    'HU:Crasna River': 'Kraszna',
    'HU:Hévíz-Balaton Airport': 'Hévíz–Balaton repülőtér',
    'HU:Fertőszentmiklós Airport': 'Fertőszentmiklósi repülőtér',
    'HU:Pecs - Pogany Airport': 'Pécs-Pogány repülőtér',
    'HU:Szeged Airport': 'Szegedi repülőtér',
    'HU:Siófok-Kiliti Airport': 'Siófok-Kiliti repülőtér',
    'HU:Kecskemét Air Base': 'Kecskeméti repülőbázis',
    'HU:Szolnok Air Base': 'Szolnoki repülőbázis',
    /**
     * The neighbours' regions (§8.4: the where line names today's country and region). Romania's județe are megye,
     * Transylvania's by their Hungarian names (GeoNames has Temes, Maros and Szatmár vármegye among them), the rest by
     * their own; Slovakia's kraje are kerület (GeoNames: körzet), Croatia's županije megye, Ukraine's oblasts terület,
     * with Transcarpathia as Hungarian calls it; Crimea one way under each of the geocoders' names for it (§8.3).
     */
    'RO.01': 'Fehér megye',
    'RO.02': 'Arad megye',
    'RO.05': 'Bihar megye',
    'RO.06': 'Beszterce-Naszód megye',
    'RO.09': 'Brassó megye',
    'RO.10': 'Bukarest',
    'RO.12': 'Krassó-Szörény megye',
    'RO.13': 'Kolozs megye',
    'RO.15': 'Kovászna megye',
    'RO.20': 'Hargita megye',
    'RO.21': 'Hunyad megye',
    'RO.25': 'Máramaros megye',
    'RO.27': 'Maros megye',
    'RO.31': 'Szilágy megye',
    'RO.32': 'Szatmár megye',
    'RO.33': 'Szeben megye',
    'RO.36': 'Temes megye',
    'RO.38': 'Vaslui megye',
    'SK.01': 'Besztercebányai kerület',
    'SK.02': 'Pozsonyi kerület',
    'SK.03': 'Kassai kerület',
    'SK.04': 'Nyitrai kerület',
    'SK.05': 'Eperjesi kerület',
    'SK.06': 'Trencséni kerület',
    'SK.07': 'Nagyszombati kerület',
    'SK.08': 'Zsolnai kerület',
    'RS.VO': 'Vajdaság',
    'RS.SE': 'Közép-Szerbia',
    'AT.09': 'Bécs',
    'HR.01': 'Belovár-Bilogora megye',
    'HR.02': 'Bród-Szávamente megye',
    'HR.03': 'Dubrovnik-Neretva megye',
    'HR.04': 'Isztria megye',
    'HR.05': 'Károlyváros megye',
    'HR.06': 'Kapronca-Kőrös megye',
    'HR.07': 'Krapina-Zagorje megye',
    'HR.08': 'Lika-Zengg megye',
    'HR.09': 'Muraköz megye',
    'HR.10': 'Eszék-Baranya megye',
    'HR.11': 'Pozsega-Szlavónia megye',
    'HR.12': 'Tengermellék-Hegyvidék megye',
    'HR.13': 'Šibenik-Knin megye',
    'HR.14': 'Sziszek-Monoszló megye',
    'HR.15': 'Split-Dalmácia megye',
    'HR.16': 'Varasd megye',
    'HR.17': 'Verőce-Drávamente megye',
    'HR.18': 'Vukovár-Szerém megye',
    'HR.19': 'Zadar megye',
    'HR.20': 'Zágráb megye',
    'HR.21': 'Zágráb',
    'UA.11': 'Krím',
    'UA:*Autonomous Republic of Crimea': 'Krím',
    'UA:*Republic of Crimea': 'Krím',
    'UA.12': 'Kijev',
    'UA.13': 'Kijevi terület',
    'UA.20': 'Szevasztopol',
    'UA.25': 'Kárpátalja',
    'UA.27': 'Zsitomiri terület',
    'UA:*Zaporizhia Oblast': 'Zaporizzsjai terület',
    /**
     * Their towns. Where GeoNames' first name is a variant or a neighbour's (Pancsal for Pancsova, Ótura for Vágújhely,
     * Kiskelecsény for Újtölgyes), an accent it does not write as a name of its own (Déva, Poprád, Vukovár), or the
     * name hu.wikipedia titles the town by where GeoNames has none; the Slovak Komárno is Komárom (Révkomárom finds
     * it); the well-known small ones the thresholds miss (Tusnádfürdő, Torockó, Lendva, Felsőpulya). A name villages
     * of the country share is left alone (Lupeni is Lupény and Farkaslaka, Bălan Balánbánya and Almásbalázsháza),
     * but for three towns whose namesakes are hamlets (Beregszász, Kovászna, Bród).
     */
    712423: 'Beregszász',
    680430: 'Kovászna',
    3190586: 'Bród',
    3059435: 'Komárom',
    3059436: 'Komárom',
    3058477: 'Vágújhely',
    3058496: 'Újtölgyes',
    724156: 'Mezőlaborc',
    3056889: 'Senkőc',
    723846: 'Poprád',
    3060219: 'Galánta',
    3059564: 'Károlyfalu',
    3058117: 'Pozsonypüspöki',
    3056708: 'Vereknye',
    3056523: 'Garamszentkereszt',
    3057630: 'Szakolca',
    3057757: 'Somorja',
    3058611: 'Miava',
    3061107: 'Cseklész',
    3057480: 'Ótura',
    3056816: 'Nagymegyer',
    3057108: 'Trsztena',
    723246: 'Nagysáros',
    3057831: 'Csölle',
    725017: 'Hernádcsány',
    3060224: 'Bős',
    3056853: 'Nagyfödémes',
    3060267: 'Udvard',
    664750: 'Maroshévíz',
    672922: 'Majszin',
    665497: 'Tatrang',
    665104: 'Mezőtelegd',
    678361: 'Barcaföldvár',
    667059: 'Marosszentkirály',
    668548: 'Rozávlya',
    665606: 'Nagytalmács',
    679310: 'Ditró',
    679452: 'Déva',
    683974: 'Brád',
    671681: 'Orsova',
    668997: 'Szászrégen',
    667526: 'Szászsebes',
    670969: 'Petrilla',
    671757: 'Szászváros',
    684612: 'Balázsfalva',
    674541: 'Marosludas',
    662699: 'Felsővisó',
    681502: 'Nagydisznód',
    672365: 'Avasfelsőfalu',
    668552: 'Pécska',
    683030: 'Pusztakalán',
    671603: 'Nándorhegy',
    675223: 'Zsombolya',
    667437: 'Szinérváralja',
    672497: 'Naszód',
    686507: 'Élesd',
    664163: 'Hobicaurikány',
    675727: 'Radnót',
    675585: 'Bodzaforduló',
    669058: 'Temesrékas',
    662161: 'Zalatna',
    667029: 'Oláhszentgyörgy',
    682009: 'Kisjenő',
    666821: 'Világos',
    677581: 'Gátalja',
    667243: 'Madéfalva',
    679456: 'Detta',
    673440: 'Nyárádszereda',
    680901: 'Kiskapus',
    665318: 'Tövis',
    670794: 'Pankota',
    676351: 'Halmi',
    667966: 'Nagysármás',
    666475: 'Nagysomkút',
    672123: 'Szilágynagyfalu',
    665469: 'Tasnád',
    685782: 'Tusnádfürdő',
    684143: 'Borszék',
    668900: 'Torockó',
    682442: 'Szilágycseh',
    667032: 'Erdőszentgyörgy',
    787237: 'Pancsova',
    3187297: 'Verbász',
    789168: 'Kevevára',
    785544: 'Tárcsó',
    791672: 'Csúrog',
    790015: '',
    3191429: '',
    3190342: 'Zombor',
    3190103: 'Szávaszentdemeter',
    3204674: 'Palánka',
    3204672: 'Topolya',
    787615: 'Újpazova',
    3198513: 'Káty',
    792794: 'Fehértemplom',
    3190101: 'Karlóca',
    3202318: 'Cservenka',
    784068: 'Zsablya',
    789178: 'Antalfalva',
    3204665: 'Petrőc',
    791589: 'Torontálvásárhely',
    787610: 'Törökbecse',
    3190169: 'Szenttamás',
    3196973: 'Kúla',
    3194209: 'Hódság',
    3195707: 'Kishegyes',
    783887: 'Bégaszentgyörgy',
    787621: 'Magyarcsernye',
    695859: 'Rahó',
    712699: 'Bedőháza',
    709505: 'Alsóapsa',
    695099: 'Úrmező',
    693001: 'Középapsa',
    688749: 'Tiszaújlak',
    3187047: 'Vukovár',
    3202184: 'Daruvár',
    3202186: 'Dárda',
    2769242: '',
    2777216: 'Németújvár',
    2769812: 'Felsőpulya',
    2766939: 'Ruszt',
    2775089: 'Gyanafalva',
    2767815: 'Rohonc',
    2768071: 'Doborján',
    2779430: 'Fraknó',
    3196681: 'Lendva',
    3194648: 'Muraszombat',
    /**
     * Beyond those regions, the neighbours' towns Hungarian has a name in use for (Jászvásár, Konstanca and Bákó;
     * Zimony, Szendrő and Szabács; Bécsújhely), and no other: GeoNames' Galac, Brajla, Bodzavásár, Szörényvár or
     * Grác are search names at most (hu.wikipedia titles Galați and Graz so), and the Adriatic's towns stay as the
     * data and today's travellers name them (Rijeka, Zadar, Pula, Opatija: Fiume, Zára, Póla and Abbázia find them).
     */
    675810: 'Jászvásár',
    680963: 'Konstanca',
    685948: 'Bákó',
    677697: '',
    683902: '',
    683123: '',
    783920: 'Zimony',
    785756: 'Szendrő',
    3191376: 'Szabács',
    3191648: '',
    2761353: 'Bécsújhely',
    2778067: '',
    /**
     * Ukraine in Hungarian transcription, as hu.wikipedia and the Hungarian press write it (Harkiv, Mikolajiv,
     * Zaporizzsja): the large cities GeoNames has no Hungarian name for, and the towns the war's reporting names.
     * Kyiv is Kijev (§8.4: the Geographical Names Committee's form; Kijiv is a search name), Chornobyl the town
     * Csernobil (the curated place is the plant).
     */
    'UA:Kiev': 'Kijev',
    710403: 'Csernobil',
    706483: 'Harkiv',
    700569: 'Mikolajiv',
    'UA:Mykolaiv': 'Mikolajiv',
    'UA:Zaporizhzhia': 'Zaporizzsja',
    'UA:Zaporizhia': 'Zaporizzsja',
    706369: 'Hmelnickij',
    705812: 'Kropivnickij',
    712165: 'Bila Cerkva',
    711390: 'Brovari',
    706950: 'Kamjanec-Pogyilszkij',
    688105: 'Jevpatorija',
    712451: 'Bergyanszk',
    690688: 'Umany',
    688533: 'Jalta',
    698625: 'Olekszandrija',
    692975: 'Kagyijivka',
    712441: 'Bergyicsiv',
    707308: 'Izmajil',
    709161: 'Feodoszija',
    705104: 'Kosztyantinyivka',
    699942: 'Nyizsin',
    693457: 'Szmila',
    707099: 'Kalus',
    710554: 'Septickij',
    711660: 'Boriszpil',
    705392: 'Kolomija',
    704422: 'Pokrovszk',
    699553: 'Zvjahel',
    696108: 'Priluki',
    713259: 'Antracit',
    693468: 'Szlovjanszk',
    711350: 'Bucsa',
    708251: 'Hosztomel',
    703656: 'Kupjanszk',
    690823: 'Vuhledar',
    710915: 'Csasziv Jar',
    709354: 'Toreck',
    699839: 'Nova Kahovka',
    707244: 'Kahovka',
    704204: 'Liman',
    706757: 'Szoledar',
    689304: 'Vovcsanszk',
    713749: 'Ohtirka',
    707898: 'Huljajpole',
    698770: 'Ocsakiv',
    708878: 'Henyicseszk',
    693709: 'Szkadovszk',
    699753: 'Novhorod-Sziverszkij',
    704670: 'Kocjubinszke',
    'UA:Pripyat': 'Pripjaty',
    'UA:Crimea': 'Krím',
    'UA:Kerch Strait': 'Kercsi-szoros',
    'UA:Crimean Bridge': 'Krími híd',
    'UA:Snake Island': 'Kígyó-sziget',
    'UA:Babi Yar': 'Babij Jar',
    /**
     * Russia likewise (Kazany, Voronyezs, Krasznodar: GeoNames has Kazán and nothing). Of its regions only the two
     * capitals' are named: eighty-five oblasts would be a tenth of the table.
     */
    551487: 'Kazany',
    1502026: 'Krasznojarszk',
    472045: 'Voronyezs',
    472757: 'Volgográd',
    482283: 'Toljatti',
    532096: 'Mahacskala',
    538560: 'Kurszk',
    519336: 'Velikij Novgorod',
    542420: 'Krasznodar',
    491422: 'Szocsi',
    500096: 'Rjazany',
    571476: 'Brjanszk',
    581049: 'Arhangelszk',
    2013159: 'Jakutszk',
    473249: 'Vlagyikavkaz',
    487846: 'Sztavropol',
    518255: 'Novorosszijszk',
    'RU.48': 'Moszkva',
    'RU.47': 'Moszkvai terület',
    'RU.66': 'Szentpétervár',
    'RU.42': 'Leningrádi terület',
    'RU:Kremlin': 'Kreml',
    'RU:Lake Baikal': 'Bajkál-tó',
    'RU:Siberia': 'Szibéria',
    /**
     * The world's towns Hungarian has a name for and GeoNames none, or a wrong one: Velence, Mexikóváros, Újdelhi,
     * Szingapúr; an accent that is the whole difference (Várna, Ammán, Gíza, Gáza); Baku and Asgabat (GeoNames gives
     * their Azeri and Turkmen spellings), Granada (its Grenada is the island), and the names it has that are another
     * place's, a district's or another century's (Edessza for Şanlıurfa, Antiochia, Bein Berak, Dzsalalabad for
     * Manas). Gaza's towns as Hungarian reporting writes them (§8.2).
     */
    3164603: 'Velence',
    3530597: 'Mexikóváros',
    3598132: 'Guatemalaváros',
    3703443: 'Panamaváros',
    285787: 'Kuvaitváros',
    6691831: 'Vatikán',
    1880252: 'Szingapúr',
    1261481: 'Újdelhi',
    1253405: 'Váránaszi',
    1283240: 'Katmandu',
    71137: 'Szanaa',
    415189: 'Áden',
    1221874: 'Dusanbe',
    1216265: 'Szamarkand',
    1518980: 'Simkent',
    6611854: 'Nepjida',
    104515: 'Mekka',
    'SA:Mecca': 'Mekka',
    99532: 'Baszra',
    94824: 'Kerbela',
    124665: 'Meshed',
    113646: 'Tebriz',
    1856057: 'Nagoja',
    1862415: 'Hirosima',
    1856177: 'Nagaszaki',
    'JP:Shizuoka': 'Sizuoka',
    'JP:Fukushima': 'Fukusima',
    1838524: 'Puszan',
    1835329: 'Tegu',
    1835235: 'Tedzson',
    1835553: 'Szuvon',
    1833747: 'Ulszan',
    1673820: 'Kaohsziung',
    1668399: 'Tajcsung',
    734077: 'Szaloniki',
    2803138: 'Antwerpen',
    'BE:Ghent': 'Gent',
    'DE:Constance': 'Konstanz',
    2542997: 'Marrákes',
    2548885: 'Fez',
    2530335: 'Tanger',
    2473449: 'Kairuán',
    88319: 'Bengázi',
    359792: 'Asszuán',
    361055: 'Iszmáilija',
    360995: 'Gíza',
    250774: 'Akaba',
    250441: 'Ammán',
    170063: 'Aleppó',
    290340: 'Manáma',
    726050: 'Várna',
    2411585: 'Gibraltár',
    586523: 'Gandzsa',
    587084: '',
    162183: 'Asgabat',
    2517117: '',
    618426: '',
    4407066: '',
    1176734: '',
    295514: '',
    293397: 'Tel-Aviv',
    298333: '',
    323779: '',
    747712: '',
    738927: '',
    'KG:Manas': '',
    'PH:Magugpo Poblacion': '',
    1701966: '',
    1729085: '',
    7670941: '',
    'UA:Moshchena': '',
    281133: 'Gáza',
    282239: 'Rámalláh',
    281124: 'Hán Júnisz',
    281102: 'Rafah',
    281129: 'Dzsabálija',
    281141: 'Dajr el-Balah',
    281145: 'Beit Lahia',
    /**
     * China and India: the Hungarian form only for the places a reader meets in Hungarian news (Peking, Sanghaj,
     * Kanton, Vuhan, Csengtu, Sencsen, Csungking, Tiencsin, Nanking, Hszian, Hangcsou, Lhásza, Kasgar, Ürümcsi, with
     * Tibet, Hszincsiang and Belső-Mongólia; Újdelhi, Kalkutta, Csennai, Dzsaipur, Ahmadábád, Amritszár, Szrinagar,
     * Váránaszi). GeoNames has the same transcription for mid-size cities few would know by it (Tungkuan, Cunji,
     * Sicsiacsuang; Kojambuttúr, Tiruccsirápalli), which stay as the data names them.
     */
    1790630: 'Hszian',
    1799962: 'Nanking',
    'CN.13': 'Hszincsiang',
    'CN.14': 'Tibet',
    'CN.20': 'Belső-Mongólia',
    'CN.22': 'Peking',
    'CN.23': 'Sanghaj',
    'CN.28': 'Tiencsin',
    'CN.33': 'Csungking',
    1812545: '',
    1808722: '',
    2034937: '',
    1805753: '',
    1797929: '',
    1886760: '',
    1784658: '',
    1795270: '',
    2038180: '',
    1793511: '',
    1790645: '',
    1790923: '',
    1804430: '',
    1810821: '',
    1795940: '',
    1815456: '',
    1815577: '',
    1809078: '',
    2038432: '',
    1791388: '',
    1788852: '',
    1800163: '',
    1783621: '',
    2036502: '',
    2037355: '',
    1801792: '',
    1790587: '',
    1805518: '',
    1790353: '',
    1273865: '',
    7626690: '',
    1261731: '',
    1264521: '',
    1269300: '',
    1263214: '',
    1253184: '',
    1258526: '',
    1269633: '',
    1268865: '',
    1258980: '',
    1254388: '',
    1268782: '',
    1269317: '',
    1265873: '',
    1253914: '',
    1278946: '',
    1254649: '',
    1268159: '',
    /**
     * Regions abroad GeoNames has no Hungarian name for, or not hu.wikipedia's: Germany's, Italy's, Spain's and
     * France's, Poland's vajdaság in one case (Nagy-lengyelországi, as Kis-lengyelországi); the Gaza Strip and the
     * West Bank (§8.2: Gázai övezet, Ciszjordánia; Israel's "Judea and Samaria Area" takes the West Bank's name,
     * geocode.ts westBank).
     */
    'DE.15': 'Türingia',
    'IT.02': 'Basilicata',
    'IT.09': 'Lombardia',
    'IT.10': 'Marche',
    'IT.13': 'Puglia',
    'IT.14': 'Szardínia',
    'IT.19': 'Valle d’Aosta',
    'ES.07': 'Baleár-szigetek',
    'ES.52': 'Aragónia',
    'ES.56': 'Katalónia',
    'ES.59': 'Baszkföld',
    'FR.28': 'Normandia',
    'FR.52': '',
    'FR.75': 'Új-Aquitania',
    'FR.76': 'Okcitánia',
    'FR.94': 'Korzika',
    'PL.73': 'Kujávia-pomerániai vajdaság',
    'PL.78': 'Mazóviai vajdaság',
    'PL.79': 'Opolei vajdaság',
    'PL.81': 'Podlasiei vajdaság',
    'PL.82': 'Pomerániai vajdaság',
    'PL.83': 'Sziléziai vajdaság',
    'PL.84': 'Szentkereszt vajdaság',
    'PL.85': 'Varmia-mazúriai vajdaság',
    'PL.86': 'Nagy-lengyelországi vajdaság',
    'PL.87': 'Nyugat-pomerániai vajdaság',
    'PS.GZ': 'Gázai övezet',
    'PS.WE': 'Ciszjordánia',
    'AU:*Northern Territory': 'Északi terület',
    /**
     * Seas, and the mountains and lakes a where line or a search names: GeoNames has a Hungarian name for one sea in
     * three. Written by Hungarian orthography (AkH. 12): a hyphen before the common noun (Csendes-óceán, Bodeni-tó),
     * none where the noun only explains (Fertő tó). The Persian Gulf under either of the data's names (§8.3).
     */
    ':Pacific Ocean': 'Csendes-óceán',
    ':Indian Ocean': 'Indiai-óceán',
    ':Arctic Ocean': 'Jeges-tenger',
    ':Southern Ocean': 'Déli-óceán',
    ':Caspian Sea': 'Kaszpi-tenger',
    ':Red Sea': 'Vörös-tenger',
    ':Persian Gulf': 'Perzsa-öböl',
    ':Arabian Gulf': 'Perzsa-öböl',
    ':Arabian Sea': 'Arab-tenger',
    ':South China Sea': 'Dél-kínai-tenger',
    ':East China Sea': 'Kelet-kínai-tenger',
    ':Yellow Sea': 'Sárga-tenger',
    ':Sea of Japan': 'Japán-tenger',
    ':Baltic Sea': 'Balti-tenger',
    ':North Sea': 'Északi-tenger',
    ':English Channel': 'La Manche',
    ':Aegean Sea': 'Égei-tenger',
    ':Sea of Azov': 'Azovi-tenger',
    ':Bering Sea': 'Bering-tenger',
    ':White Sea': 'Fehér-tenger',
    ':Barents Sea': 'Barents-tenger',
    ':Gulf of Aden': 'Ádeni-öböl',
    ':Gulf of Oman': 'Ománi-öböl',
    ':Gulf of Thailand': 'Thai-öböl',
    ':Gulf of Tonkin': 'Tonkini-öböl',
    ':Andaman Sea': 'Andamán-tenger',
    ':Strait of Gibraltar': 'Gibraltári-szoros',
    ':Ionian Sea': 'Jón-tenger',
    ':Bay of Biscay': 'Vizcayai-öböl',
    ':Gulf of Finland': 'Finn-öböl',
    ':Kara Sea': 'Kara-tenger',
    ':Laptev Sea': 'Laptyev-tenger',
    ':Gulf of Bothnia': 'Botteni-öböl',
    ':Coral Sea': 'Korall-tenger',
    ':Tasman Sea': 'Tasman-tenger',
    ':Irish Sea': 'Ír-tenger',
    ':Gulf of Aqaba': 'Akabai-öböl',
    ':Wadden Sea': 'Watt-tenger',
    'NL:Wadden Sea': 'Watt-tenger',
    ':Alps': 'Alpok',
    ':Pyrenees': 'Pireneusok',
    ':Carpathian Mountains': 'Kárpátok',
    ':Himalayas': 'Himalája',
    ':Iberian Peninsula': 'Ibériai-félsziget',
    'ES:Iberian Peninsula': 'Ibériai-félsziget',
    'AT:Lake Neusiedl': 'Fertő tó',
    'SK:High Tatras': 'Magas-Tátra',
    'SK:Tatra Mountains': 'Tátra',
    'SK:Bratislava Castle': 'Pozsonyi vár',
    'SK:Spiš Castle': 'Szepesi vár',
    'SK:Orava Castle': 'Árvai vár',
    'RO:Danube Delta': 'Duna-delta',
    'RO:Lake Saint Ana': 'Szent Anna-tó',
    'RO:Lacul Roşu': 'Gyilkos-tó',
    'RO:Făgăraș Mountains': 'Fogarasi-havasok',
    'RO:Southern Carpathians': 'Déli-Kárpátok',
    'RS:Iron Gate of the Danube': 'Vaskapu',
    'HR:Plitvice Lakes National Park': 'Plitvicei-tavak Nemzeti Park',
    'SI:Lake Bled': 'Bledi-tó',
    'SI:Lake Bohinj': 'Bohinji-tó',
    'SI:Julian Alps': 'Júliai-Alpok',
    'DE:Lake Constance': 'Bodeni-tó',
    'DE:Black Forest': 'Fekete-erdő',
    'DE:Cologne Cathedral': 'Kölni dóm',
    'CH:Lake Geneva': 'Genfi-tó',
    'CH:Lake Leman': 'Genfi-tó',
    'IT:Lake Garda': 'Garda-tó',
    'IT:Lake Como': 'Comói-tó',
    'IT:Dolomites': 'Dolomitok',
    'IT:Vesuvius': 'Vezúv',
    'GR:Crete': 'Kréta',
    'GR:Cyclades': 'Kükládok',
    'TZ:Lake Victoria': 'Viktória-tó',
    /**
     * The curated landmarks (scripts/landmarks.ts) as Hungarian names them, and the parts of their where lines.
     * A bridge, a square or a building stands apart from its name (Golden Gate híd, Brandenburgi kapu); a label never
     * starts with an article (Szahara szeme).
     */
    'FR:Eiffel Tower': 'Eiffel-torony',
    'FR:Palace of Versailles': 'Versailles-i kastély',
    'FR:Charles de Gaulle Airport': 'Charles de Gaulle repülőtér',
    'US:Golden Gate Bridge': 'Golden Gate híd',
    'US:Mount Rushmore': 'Rushmore-hegy',
    'US:Hollywood Sign': 'Hollywood felirat',
    'US:Death Valley': 'Halál-völgy',
    'US:Yosemite Valley': 'Yosemite-völgy',
    'US:JFK Airport': 'JFK repülőtér',
    "US:O'Hare Airport": 'O’Hare repülőtér',
    'US:Hartsfield–Jackson Airport': 'Hartsfield–Jackson repülőtér',
    'GB:Heathrow Airport': 'Heathrow repülőtér',
    'SG:Changi Airport': 'Changi repülőtér',
    'CA:Pearson Airport': 'Pearson repülőtér',
    'AE:Burj Khalifa': 'Burdzs Kalifa',
    'CN:Great Wall of China': 'Kínai nagy fal',
    'CN:Forbidden City': 'Tiltott Város',
    'BR:Christ the Redeemer': 'Megváltó Krisztus szobra',
    'BR:Amazon River': 'Amazonas',
    'GR:Acropolis': 'Akropolisz',
    'IT:Leaning Tower of Pisa': 'Pisai ferde torony',
    'DE:Brandenburg Gate': 'Brandenburgi kapu',
    'DE:Neuschwanstein Castle': 'Neuschwansteini kastély',
    'MY:Petronas Towers': 'Petronas-ikertorony',
    'EG:Great Sphinx of Giza': 'Gízai szfinx',
    'EG:Valley of the Kings': 'Királyok völgye',
    'EG:Abu Simbel': 'Abu Szimbel',
    'EG:Lake Nasser': 'Nasszer-tó',
    'IL:Western Wall': 'Siratófal',
    'KZ:Baikonur Cosmodrome': 'Bajkonuri űrrepülőtér',
    'GF:Guiana Space Centre': 'Guyana Űrközpont',
    'CU:Guantanamo Bay': 'Guantánamói-öböl',
    'JP:Fukushima Daiichi': 'Fukusima Daiicsi',
    'MH:Bikini Atoll': 'Bikini-atoll',
    'OM:Strait of Hormuz': 'Hormuzi-szoros',
    'TZ:Mount Kilimanjaro': 'Kilimandzsáró',
    'PH:Mount Pinatubo': 'Pinatubo',
    'MR:Eye of the Sahara': 'Szahara szeme',
    'MR:Sahara': 'Szahara',
    'AU:Great Barrier Reef': 'Nagy-korallzátony',
    'VN:Ha Long Bay': 'Ha Long-öböl',
    'EC:Galápagos Islands': 'Galápagos-szigetek',
    'AR:Iguazu Falls': 'Iguazú-vízesés',
    'VE:Angel Falls': 'Angel-vízesés',
    'TR:Cappadocia': 'Kappadókia',
    'CL:Easter Island': 'Húsvét-sziget',
    'ID:Sunda Strait': 'Szunda-szoros',
    'PA:Gatun Locks': 'Gatún-zsilipek',
    'PF:Society Islands': 'Társaság-szigetek',
    'NA:Namib Desert': 'Namib-sivatag',
    'IO:Chagos Archipelago': 'Chagos-szigetek',
    'AQ:Ross Island': 'Ross-sziget',
  },
  /**
   * Thai. The table was read whole (2026-12-01) against th.wikipedia's article titles (through Wikidata, by GeoNames
   * id) and the Royal Society of Thailand's spellings, by reviewers working from those sources; no native speaker has
   * read it. The rules: a capital as the Royal Society's announcement on the names of countries, territories and
   * capitals spells it; any other place as th.wikipedia titles it, unless the title is a respelling Thai news does not
   * use (ฮัมบวร์ค, แอสแฟฮอน, คาร์กิว, ออแดซา: then the familiar spelling shows, ฮัมบูร์ก, อิสฟาฮาน, คาร์คิฟ, โอเดสซา, and
   * the title finds it); a town without its class noun (นิวยอร์ก, not นครนิวยอร์ก; หาดใหญ่, not เทศบาลนครหาดใหญ่), a
   * region abroad with one. Neutral names for contested places: ฉนวนกาซา, เวสต์แบงก์, ไครเมีย, อ่าวเปอร์เซีย, ทะเลญี่ปุ่น,
   * ทะเลจีนใต้, เคียฟ; Cambodia's border provinces by today's common Thai names (จังหวัดพระวิหาร, จังหวัดอุดรมีชัย), the data's
   * country left as it is.
   */
  th: {
    'TH.40': 'กรุงเทพมหานคร',
    // The Persian Gulf by either of the data's names for it.
    ':Arabian Gulf': 'อ่าวเปอร์เซีย',
    // The last read of the generated table (2026-12-01): two of GeoNames' names misspelt.
    'US.NH': 'รัฐนิวแฮมป์เชียร์',
    709717: 'โดเนตสก์',
    // Crimea one way under each of the geocoders' names for it, never a name that assigns it.
    'UA.11': 'ไครเมีย',
    'UA:*Autonomous Republic of Crimea': 'ไครเมีย',
    'UA:*Republic of Crimea': 'ไครเมีย',
    // Towns the thresholds take that few Thai readers search (mid-size cities of China and Korea, the capitals of
    // far territories): left as they come, to keep the table inside its 20 kB.
    ...Object.fromEntries(
      [
        ...['1784658', '1787093', '1791681', '1793511', '1795270', '1798524', '1805753', '1808722', '1811103', '1812545', '2038180'],
        ...['1799869', '3464975', '3674962', '1253573', '1842485', '1846326', '1833747', '1835553', '6940394', '1859642', '501175'],
        ...['1587923', '292672', '3513090', '3382160', '3570675', '2139521', '935264', '921815', '4568127'],
      ].map((id) => [id, '']),
    ),
    /**
     * Thailand's towns: GeoNames' Thai name is often the village a point sits in (บ้านคลอง…), misspelt (พระไขนง), or missing; each
     * is the district's, the municipality's or the subdistrict's name.
     */
    1117652: 'ตลาดใหญ่', // Ban Talat Yai
    1117656: 'ตลาดเหนือ', // Ban Talat Nua
    1149698: 'เพชรบุรี', // Phetchaburi
    1150275: 'ท่ามะกา', // Tha Maka
    1152432: 'หลังสวน', // Lang Suan
    1154770: 'เกาะสิเหร่', // Ban Ko Sire
    1157266: 'กมลา', // Ban Kamala
    1157662: 'บางสะพาน', // Bang Saphan
    1595679: 'หนองกุงศรี', // Nong Kung Si
    1599640: 'หนองวัวซอ', // Ban Nong Wua So
    1602708: 'บางบอน', // Ban Khlong Bang Bon
    1603235: 'ห้วยแถลง', // Ban Huai Thalaeng
    1604452: 'บางเสาธง', // Ban Khlong Bang Sao Thong
    1604654: 'นากลาง', // Na Klang
    1605279: 'ตราด', // Trat
    1605467: 'ท่ายาง', // Tha Yang
    1607257: 'ประโคนชัย', // Prakhon Chai
    1607542: 'พระโขนง', // Phra Khanong
    1607615: 'พรเจริญ', // Phon Charoen
    1610227: 'กันทรลักษ์', // Kantharalak
    1611424: 'ชัยบาดาล', // Chai Badan
    1611439: 'ฉะเชิงเทรา', // Chachoengsao
    1612696: 'ท่าข้าม', // Ban Tha Kham
    1613284: 'เสลภูมิ', // Ban Selaphum
    1613549: 'แสมดำ', // Ban Samae Dam
    1614288: 'บ้านเพ', // Ban Phe
    1614336: 'พันดอน', // Ban Phan Don
    1617111: 'ลำลูกกา', // Ban Lam Luk Ka
    1618177: 'ประเวศ', // Ban Khlong Prawet
    1618363: 'บางระมาด', // Ban Khlong Bang Ramat
    1619423: 'บางละมุง', // Bang Lamung
    1620875: 'บางกะดี', // Ban Bang Kadi
    1620924: 'บางบำหรุ', // Ban Bang Bamru
    1620954: 'อ่างศิลา', // Ban Ang Sila
    1621020: 'อรัญประเทศ', // Aranyaprathet
    1897926: 'แหลมฉบัง', // Laem Chabang
    1948015: 'สีคิ้ว', // Amphoe Sikhiu
    6696291: 'วิชิต', // Wichit
    7091861: 'ฉลอง', // Ban Chalong
    7091912: 'รัษฎา', // Ban Ratsada
    7503760: 'หลักสอง', // Ban Lak Song
    7504194: 'บางแค', // Khwaeng Bang Khae
    8205089: 'อรัญญิก', // Ban Aranyik
    13494061: 'สามเสนใน', // Sam Sen Nai
    13494069: 'คลองสามวา', // Khlong Sam Wa
    13494094: 'จตุจักร', // Chatuchak subdistrict
    /**
     * The towns Thai readers search that the thresholds miss (a name here puts a town in the table): Thailand's small
     * provincial seats, islands and resorts, the neighbours' border and tourist towns, Japan's and China's tourist towns,
     * Gaza's and the West Bank's towns and Ukraine's cities in the spellings Thai news uses.
     */
    1611200: 'เชียงคาน', // Chiang Khan
    1152222: 'แม่ฮ่องสอน', // Mae Hong Son
    1151464: 'พังงา', // Phang Nga
    1611187: 'เชียงแสน', // Chiang Saen
    1150735: 'สังขละบุรี', // Sangkhla Buri
    1611475: 'บึงกาฬ', // Bueng Kan
    1621035: 'อ่างทอง', // Ang Thong
    6698658: 'เกาะพะงัน', // Ko Pha Ngan
    1152670: 'เกาะลันตา', // Ko Lanta
    13590588: 'เกาะช้าง', // Ko Chang
    8355831: 'เกาะกูด', // Ko Kut
    1153673: 'เชียงดาว', // Chiang Dao
    1153427: 'ฝาง', // Fang
    1155010: 'ราไวย์', // Rawai
    1150133: 'ทองผาภูมิ', // Thong Pha Phum
    1149975: 'อุ้มผาง', // Umphang
    1609479: 'เกาะสีชัง', // Ko Si Chang
    6845590: 'ดอนเมือง', // Don Mueang
    1151601: 'ปาย', // Pai
    6941772: 'ป่าตอง', // Patong
    1655559: 'หลวงพระบาง', // Luang Prabang
    1655087: 'วังเวียง', // Vang Vieng
    1655199: 'ท่าแขก', // Thakhèk
    1654379: 'ปากเซ', // Pakse
    1653316: 'สุวรรณเขต', // Savannakhet
    1822214: 'เสียมราฐ', // Siem Reap
    1830194: 'ปอยเปต', // Paoy Paet
    1831112: 'กำปอด', // Kampot
    1830468: 'เกาะกง', // Koh Kong
    1831142: 'สีหนุวิลล์', // Sihanoukville
    1831797: 'พระตะบอง', // Battambang
    1295301: 'ท่าขี้เหล็ก', // Tachilek
    1293625: 'ทวาย', // Dawei
    1309611: 'มะริด', // Myeik
    1302849: 'พะอัน', // Hpa-An
    1308465: 'เมาะลำเลิง', // Mawlamyine
    1308052: 'เมียวดี', // Myawaddy
    1319573: 'เกาะสอง', // Kawthoung
    1735106: 'จอร์จทาวน์', // George Town
    1736309: 'อาโลร์เซอตาร์', // Alor Setar
    1753004: 'ปาดังเบซาร์', // Padang Besar
    1580541: 'ฮอยอัน', // Hoi An
    1584071: 'ดาลัต', // Ðà Lạt
    1568043: 'ซาปา', // Sa Pa
    1583477: 'เดียนเบียนฟู', // Dien Bien Phu
    1846266: 'เชจู', // Jeju City
    2659811: 'ลูเซิร์น', // Luzern
    2660646: 'เจนีวา', // Geneva
    5506956: 'ลาสเวกัส', // Las Vegas
    4164138: 'ไมแอมี', // Miami
    5809844: 'ซีแอตเทิล', // Seattle
    4167147: 'ออร์แลนโด', // Orlando
    1275389: 'พุทธคยา', // Bodh Gaya
    1253405: 'พาราณสี', // Varanasi
    1279259: 'อาครา', // Agra
    1282898: 'โปขรา', // Pokhara
    281133: 'กาซา', // Gaza
    281102: 'ราฟาห์', // Rafaḩ
    281124: 'คานยูนิส', // Khān Yūnis
    282239: 'รามัลลาห์', // Ramallah
    284315: 'เบธเลเฮม', // Bethlehem
    285066: 'เฮบรอน', // Hebron
    282615: 'นาบลุส', // Nablus
    294801: 'ไฮฟา', // Haifa
    693805: 'ซิมเฟโรโปล', // Simferopol
    688533: 'ยัลตา', // Yalta
    706448: 'เคอร์ซอน', // Kherson
    709930: 'ดนีโปร', // Dnipro
    702658: 'ลูฮันสก์', // Luhansk
    711350: 'บูชา', // Bucha
    706483: 'คาร์คิฟ', // Kharkiv
    694423: 'เซวัสโตโปล', // Sevastopol
    701822: 'มารีอูโปล', // Mariupol
    713174: 'บัคมุต', // Bakhmut
    1621177: 'ยกยาการ์ตา', // Yogyakarta
    1650357: 'บันดุง', // Bandung
    1645528: 'เด็นปาซาร์', // Denpasar
    1622846: 'อูบุด', // Ubud
    1717512: 'เซบู', // Cebu City
    1715348: 'ดาเวา', // Davao
    1241622: 'แคนดี', // Kandy
    1855612: 'นาระ', // Nara-shi
    1856035: 'นาฮะ', // Naha
    1856177: 'นางาซากิ', // Nagasaki
    1860243: 'คานาซาวะ', // Kanazawa
    1850892: 'ทากายามะ', // Takayama
    2130188: 'ฮาโกดาเตะ', // Hakodate
    1855395: 'นิกโก', // Nikkō
    2128574: 'โอตารุ', // Otaru
    1860672: 'คามากูระ', // Kamakura
    1863357: 'ฮาโกเนะ', // Hakone
    1864750: 'เบ็ปปุ', // Beppu
    2130306: 'ฟูราโนะ', // Furano
    1841603: 'คย็องจู', // Gyeongju
    1674504: 'ฮวาเหลียน', // Hualien City
    1678836: 'เจียอี้', // Chiayi City
    1819609: 'เกาลูน', // Kowloon
    1813171: 'จางเจียเจี้ย', // Zhangjiajie
    1814093: 'ต้าหลี่', // Dali
    1280849: 'คัชการ์', // Kashgar
    1809498: 'กุ้ยหลิน', // Guilin
    1813253: 'ลี่เจียง', // Lijiang
    1796556: 'ซานย่า', // Sanya
    1790645: 'เซี่ยเหมิน', // Xiamen
    1280737: 'ลาซา', // Lhasa
    3164603: 'เวนิส', // Venice
    3173435: 'มิลาน', // Milan
    3170647: 'ปิซา', // Pisa
    2766824: 'ซาลซ์บูร์ก', // Salzburg
    2990440: 'นิส', // Nice
    2996944: 'ลียง', // Lyon
    2643123: 'แมนเชสเตอร์', // Manchester
    2644210: 'ลิเวอร์พูล', // Liverpool
    2640729: 'ออกซฟอร์ด', // Oxford
    2653941: 'เคมบริดจ์', // Cambridge
    2747891: 'รอตเทอร์ดาม', // Rotterdam
    6204696: 'ควีนส์ทาวน์', // Queenstown
    6173331: 'แวนคูเวอร์', // Vancouver
    360502: 'ลักซอร์', // Luxor
    1157290: '', // Ban I Chang
    /**
     * Thailand's features: a dam GeoNames names as its neighbour (Lam Takhong), a misspelt one (เขึ่อนภูมิพล), the airports and
     * islands as th.wikipedia titles them.
     */
    1596352: 'ท่าอากาศยานนานาชาติขอนแก่น', // Khon Kaen Airport
    1116869: 'ท่าอากาศยานเชียงใหม่', // Chiang Mai International Airport
    6452619: 'ท่าอากาศยานแม่ฟ้าหลวง เชียงราย', // Mae Fah Luang-Chiang Rai International Airport
    1609200: 'เขื่อนลำตะคอง', // Lam Takhong Dam
    1151226: 'เขื่อนภูมิพล', // Khuean Bhumibol
    1152349: 'เกาะลิบง', // Ko Ta Libong
    8593784: 'สะพานพระราม 6', // Rama VI Bridge
    1158425: 'ทะเลอันดามัน', // Andaman Sea
    1116071: 'เขาหลวง', // Khao Luang
    /**
     * Asia's towns: Japan's in the Royal Society's transliteration th.wikipedia uses (GeoNames has an older syllable-by-syllable
     * one: โยะโกะฮะมะ, นะโงะยะ), China's and Korea's likewise, the neighbours' by the names Thai uses.
     */
    2034937: 'เฉิ่นหยาง', // Shenyang
    1269843: 'ไฮเดอราบาด', // Hyderabad
    1277333: 'เบงคลูรู', // Bengaluru
    1279233: 'อะห์มดาบาด', // Ahmedabad
    1848354: 'โยโกฮามะ', // Yokohama
    1853909: 'โอซากะ', // Osaka
    1856057: 'นาโงยะ', // Nagoya
    1857910: 'เกียวโต', // Kyoto
    1858421: 'คูมาโมโตะ', // Kumamoto
    1860827: 'คาโงชิมะ', // Kagoshima
    1862415: 'ฮิโรชิมะ', // Hiroshima
    1863967: 'ฟูกูโอกะ', // Fukuoka
    2111149: 'เซ็นได', // Sendai
    2128295: 'ซัปโปโระ', // Sapporo
    1835235: 'แทจ็อน', // Daejeon
    6611854: 'เนปยีดอ', // Nay Pyi Taw
    1821274: 'มาเก๊า', // Macau
    1282027: 'มาเล', // Male
    1733432: 'โกตากีนาบาลู', // Kota Kinabalu
    1734759: 'มะละกา', // Malacca
    1880252: 'สิงคโปร์', // Singapore
    1668355: 'ไถหนาน', // Tainan
    1668399: 'ไถจง', // Taichung
    1673820: 'เกาสฺยง', // Kaohsiung
    12908892: 'ซินเป่ย์', // New Taipei City
    1566083: 'นครโฮจิมินห์', // Ho Chi Minh City
    1583992: 'ดานัง', // Da Nang
    1586203: 'เกิ่นเทอ', // Cần Thơ
    /**
     * The rest of the world's towns: every capital by the Royal Society's announcement on the names of countries, territories
     * and capitals, the large towns by th.wikipedia's titles (นิวยอร์ก without นคร, แซนแฟรนซิสโก), GeoNames having none for
     * many (Istanbul, Baghdad, Washington).
     */
    3041563: 'อันดอร์ราลาเวลลา', // Andorra la Vella
    3576022: 'เซนต์จอนส์', // Saint John’s
    3469058: 'บราซิเลีย', // Brasília
    6077243: 'มอนทรีออล', // Montréal
    2389853: 'บังกี', // Bangui
    2260535: 'บราซาวีล', // Brazzaville
    426272: 'กีเตกา', // Gitega
    3374036: 'บริดจ์ทาวน์', // Bridgetown
    2925533: 'แฟรงก์เฟิร์ต', // Frankfurt am Main
    3492908: 'ซานโตโดมิงโก', // Santo Domingo
    344979: 'แอดดิสอาบาบา', // Addis Ababa
    2995469: 'มาร์แซย์', // Marseille
    611717: 'ทบิลิซี', // Tbilisi
    2422465: 'โกนากรี', // Conakry
    98182: 'แบกแดด', // Baghdad
    3489854: 'คิงส์ตัน', // Kingston
    1526273: 'อัสตานา', // Astana
    3042030: 'วาดุซ', // Vaduz
    2993458: 'โมนาโก', // Monaco
    618426: 'คีชีเนา', // Chisinau
    2460596: 'บามาโก', // Bamako
    2193733: 'ออกแลนด์', // Auckland
    683506: 'บูคาเรสต์', // Bucharest
    792680: 'เบลเกรด', // Belgrade
    379252: 'คาร์ทูม', // Khartoum
    3383330: 'ปารามาริโบ', // Paramaribo
    373303: 'จูบา', // Juba
    2427123: 'เอ็นจาเมนา', // N'Djamena
    1221874: 'ดูชานเบ', // Dushanbe
    323777: 'อันทัลยา', // Antalya
    745044: 'อิสตันบูล', // Istanbul
    698740: 'โอเดสซา', // Odesa
    4140963: 'วอชิงตัน ดี.ซี.', // Washington
    5128581: 'นิวยอร์ก', // New York City
    5391959: 'แซนแฟรนซิสโก', // San Francisco
    6691831: 'นครวาติกัน', // Vatican City
    786714: 'พริสตีนา', // Pristina
    71137: 'ซานา', // Sanaa
    /**
     * Regions abroad, one pattern a country, each with its class noun: รัฐ (the US, Malaysia, Myanmar's states), จังหวัด (Japan,
     * Cambodia), มณฑล and เขตปกครองตนเอง (China), แขวง (Laos), ภาค (Myanmar's regions); the UK's four bare.
     */
    'CN.14': 'เขตปกครองตนเองทิเบต', // Tibet
    'CN.06': 'มณฑลชิงไห่', // Qinghai
    'CN.13': 'เขตปกครองตนเองซินเจียงอุยกูร์', // Xinjiang
    'CN.02': 'มณฑลเจ้อเจียง', // Zhejiang
    'CN.29': 'มณฑลยูนนาน', // Yunnan
    'CN.28': 'นครเทียนจิน', // Tianjin
    'CN.32': 'มณฑลเสฉวน', // Sichuan
    'CN.24': 'มณฑลชานซี', // Shanxi
    'CN.23': 'นครเซี่ยงไฮ้', // Shanghai
    'CN.25': 'มณฑลชานตง', // Shandong
    'CN.26': 'มณฑลฉ่านซี', // Shaanxi
    'CN.21': 'เขตปกครองตนเองหนิงเซี่ยหุย', // Ningxia
    'CN.03': 'มณฑลเจียงซี', // Jiangxi
    'CN.04': 'มณฑลเจียงซู', // Jiangsu
    'CN.11': 'มณฑลหูหนาน', // Hunan
    'CN.12': 'มณฑลหูเป่ย์', // Hubei
    'CN.09': 'มณฑลเหอหนาน', // Henan
    'CN.10': 'มณฑลเหอเป่ย์', // Hebei
    'CN.31': 'มณฑลไหหลำ', // Hainan
    'CN.18': 'มณฑลกุ้ยโจว', // Guizhou
    'CN.16': 'เขตปกครองตนเองกว่างซีจ้วง', // Guangxi
    'CN.30': 'มณฑลกวางตุ้ง', // Guangdong
    'CN.15': 'มณฑลกานซู่', // Gansu
    'CN.33': 'นครฉงชิ่ง', // Chongqing
    'CN.01': 'มณฑลอานฮุย', // Anhui
    'CN.20': 'เขตปกครองตนเองมองโกเลียใน', // Inner Mongolia
    'CN.19': 'มณฑลเหลียวหนิง', // Liaoning
    'CN.05': 'มณฑลจี๋หลิน', // Jilin
    'CN.08': 'มณฑลเฮย์หลงเจียง', // Heilongjiang
    'CN.22': 'นครปักกิ่ง', // Beijing
    'GB.SCT': 'สกอตแลนด์', // Scotland
    'GB.NIR': 'ไอร์แลนด์เหนือ', // Northern Ireland
    'GB.ENG': 'อังกฤษ', // England
    'JP.43': 'จังหวัดวากายามะ', // Wakayama
    'JP.40': 'กรุงโตเกียว', // Tokyo
    'JP.12': 'จังหวัดฮกไกโด', // Hokkaido
    'KH.19': 'จังหวัดตาแก้ว', // Takeo
    'KH.27': 'จังหวัดอุดรมีชัย', // Ŏtâr Méanchey
    'KH.24': 'จังหวัดเสียมราฐ', // Siem Reap
    'KH.22': 'ราชธานีพนมเปญ', // Phnom Penh
    'KH.10': 'จังหวัดมณฑลคีรี', // Mondolkiri
    'KH.09': 'จังหวัดกระแจะ', // Kratie
    'KH.26': 'จังหวัดแกบ', // Kep
    'KH.03': 'จังหวัดกำปงฉนัง', // Kampong Chhnang
    'KH.28': 'จังหวัดพระสีหนุ', // Preah Sihanouk
    'KH.31': 'จังหวัดตะโบงคมุม', // Tboung Khmum
    'LA.14': 'แขวงเชียงขวาง', // Xiangkhoang
    'LA.13': 'แขวงไชยบุรี', // Xiagnabouli
    'LA.18': 'แขวงพงสาลี', // Phôngsali
    'LA.07': 'แขวงอุดมไซ', // Oudômxai
    'LA.16': 'แขวงหลวงน้ำทา', // Loungnamtha
    'LA.03': 'แขวงหัวพัน', // Houaphan
    'LA.01': 'แขวงอัตตะปือ', // Attapu
    'LA.26': 'แขวงเซกอง', // Xékong
    'LA.28': 'แขวงไชยสมบูรณ์', // Xaisomboun
    'MM.01': 'รัฐยะไข่', // Rakhine
    'MM.13': 'รัฐมอญ', // Mon
    'MM.15': 'ภาคมะเกว', // Magway
    'MM.03': 'ภาคอิรวดี', // Ayeyarwady
    'MM.18': 'ดินแดนสหภาพเนปยีดอ', // Nay Pyi Taw
    'MY.04': 'รัฐมะละกา', // Melaka
    'MY.14': 'ดินแดนสหพันธ์กัวลาลัมเปอร์', // Kuala Lumpur
    'MY.15': 'ดินแดนสหพันธ์ลาบวน', // Labuan
    'MY.17': 'ดินแดนสหพันธ์ปูตราจายา', // Putrajaya
    'PS.WE': 'เวสต์แบงก์', // West Bank
    'US.DC': 'วอชิงตัน ดี.ซี.', // District of Columbia
    'US.GA': 'รัฐจอร์เจีย', // Georgia
    /**
     * The landmarks and the seas: GeoNames has no Thai name for most seas (ทะเลเมดิเตอร์เรเนียน, อ่าวเปอร์เซีย, ทะเลญี่ปุ่น) and for
     * half the landmarks, and matched a few to a neighbour (the Moai to Easter Island, Mecca to the Kaaba).
     */
    'AE:Burj Khalifa': 'เบิร์จคาลิฟา', // Burj Khalifa
    'VA:Vatican City': 'นครวาติกัน', // Vatican City
    'CN:Great Wall of China': 'กำแพงเมืองจีน', // Great Wall of China
    'CN:Forbidden City': 'พระราชวังต้องห้าม', // Forbidden City
    'BR:Christ the Redeemer': 'กริชตูเรเดงโตร์', // Christ the Redeemer
    'ES:Sagrada Família': 'ซากราดาฟามิลิอา', // Sagrada Família
    'GR:Acropolis': 'อะโครโพลิส', // Acropolis
    'IT:Leaning Tower of Pisa': 'หอเอนปิซา', // Leaning Tower of Pisa
    'RU:Kremlin': 'เครมลินแห่งมอสโก', // Kremlin
    'DE:Brandenburg Gate': 'ประตูบรันเดินบวร์ค', // Brandenburg Gate
    'US:Mount Rushmore': 'ภูเขารัชมอร์', // Mount Rushmore
    'US:Hollywood Sign': 'ป้ายฮอลลีวูด', // Hollywood Sign
    'US:Space Needle': 'สเปซนีเดิล', // Space Needle
    'US:Gateway Arch': 'เกตเวย์อาร์ช', // Gateway Arch
    'SG:Marina Bay Sands': 'มารีนาเบย์แซนส์', // Marina Bay Sands
    'MY:Petronas Towers': 'ตึกแฝดเปโตรนาส', // Petronas Towers
    'KH:Angkor Thom': 'นครธม', // Angkor Thom
    'ID:Borobudur': 'บุโรพุทโธ', // Borobudur
    'MX:Chichén Itzá': 'ชิเชนอิตซา', // Chichén Itzá
    'MX:Teotihuacan': 'เตโอตีวากัน', // Teotihuacan
    'EG:Great Sphinx of Giza': 'มหาสฟิงซ์', // Great Sphinx of Giza
    'EG:Valley of the Kings': 'หุบเขากษัตริย์', // Valley of the Kings
    'EG:Abu Simbel': 'อาบูซิมเบล', // Abu Simbel
    'CL:Moai': 'โมอาย', // Moai
    'TR:Hagia Sophia': 'ฮาเกียโซเฟีย', // Hagia Sophia
    'SA:Mecca': 'มักกะฮ์', // Mecca
    'IL:Western Wall': 'กำแพงประจิม', // Western Wall
    'GB:Hyde Park': 'ไฮด์พาร์ก', // Hyde Park
    'CA:Stanley Park': 'สแตนลีย์พาร์ก', // Stanley Park
    'US:Golden Gate Park': 'โกลเดนเกตพาร์ก', // Golden Gate Park
    'US:Disneyland': 'ดิสนีย์แลนด์', // Disneyland
    'US:Walt Disney World': 'วอลต์ดิสนีย์เวิลด์', // Walt Disney World
    'US:Burning Man': 'เบิร์นนิงแมน', // Burning Man
    'US:Apple Park': 'แอปเปิลพาร์ก', // Apple Park
    'BR:Maracanã': 'สนามกีฬามารากานัง', // Maracanã
    'SG:Changi Airport': 'ท่าอากาศยานชางงีสิงคโปร์', // Changi Airport
    'US:Hartsfield–Jackson Airport': 'ท่าอากาศยานนานาชาติฮาร์ตสฟีลด์-แจ็กสัน แอตแลนตา', // Hartsfield–Jackson Airport
    'NL:Schiphol': 'ท่าอากาศยานอัมสเตอร์ดัมสคิปโฮล', // Schiphol
    'US:Cape Canaveral': 'แหลมคะแนเวอรัล', // Cape Canaveral
    'US:Starbase': 'สตาร์เบส', // Starbase
    'US:Vandenberg Space Force Base': 'ฐานทัพอวกาศแวนเดนเบิร์ก', // Vandenberg Space Force Base
    'KZ:Baikonur Cosmodrome': 'ท่าอวกาศยานบัยโกเงอร์', // Baikonur Cosmodrome
    'GF:Guiana Space Centre': 'ศูนย์อวกาศเกียนา', // Guiana Space Centre
    'AU:Pine Gap': 'ไพน์แก็ป', // Pine Gap
    'CU:Guantanamo Bay': 'อ่าวกวนตานาโม', // Guantanamo Bay
    'JP:Fukushima Daiichi': 'โรงไฟฟ้านิวเคลียร์ฟูกูชิมะไดอิจิ', // Fukushima Daiichi
    'UA:Pripyat': 'ปรือปิยัจ', // Pripyat
    'MH:Bikini Atoll': 'บิกีนีอะทอลล์', // Bikini Atoll
    'SJ:Svalbard Global Seed Vault': 'ห้องนิรภัยเมล็ดพันธุ์โลกสฟาลบาร์', // Svalbard Global Seed Vault
    'AQ:McMurdo Station': 'สถานีแมกเมอร์โด', // McMurdo Station
    'OM:Strait of Hormuz': 'ช่องแคบฮอร์มุซ', // Strait of Hormuz
    'PK:K2': 'เขาเคทู', // K2
    'US:Denali': 'เขาเดนาลี', // Denali
    'TZ:Mount Kilimanjaro': 'ยอดเขาคิลิมันจาโร', // Mount Kilimanjaro
    'US:Mount Rainier': 'ภูเขาเรเนียร์', // Mount Rainier
    'US:Mauna Kea': 'เมานาเคอา', // Mauna Kea
    'ID:Krakatoa': 'ภูเขาไฟกรากะตัว', // Krakatoa
    'PH:Mount Pinatubo': 'เขาปีนาตูโบ', // Mount Pinatubo
    'IS:Eyjafjallajökull': 'เอยาฟยาตลาเยอคุตล์', // Eyjafjallajökull
    'US:Half Dome': 'ฮาล์ฟโดม', // Half Dome
    'US:Yosemite Valley': 'หุบเขาโยเซมิตี', // Yosemite Valley
    'US:Yellowstone': 'อุทยานแห่งชาติเยลโลว์สโตน', // Yellowstone
    'US:Death Valley': 'เดทแวลลีย์', // Death Valley
    'US:Bonneville Salt Flats': 'ที่ราบเกลือบอนเนวิลล์', // Bonneville Salt Flats
    'BO:Salar de Uyuni': 'ซาลาร์เดอูยูนี', // Salar de Uyuni
    'AU:Ayers Rock': 'อูลูรู', // Ayers Rock
    'MR:Eye of the Sahara': 'ดวงตาแห่งสะฮารา', // Eye of the Sahara
    'AU:Great Barrier Reef': 'เกรตแบร์ริเออร์รีฟ', // Great Barrier Reef
    'VN:Ha Long Bay': 'อ่าวหะล็อง', // Ha Long Bay
    'EC:Galápagos Islands': 'หมู่เกาะกาลาปาโกส', // Galápagos Islands
    'AR:Iguazu Falls': 'น้ำตกอีกวาซู', // Iguazu Falls
    'VE:Angel Falls': 'น้ำตกเอนเจล', // Angel Falls
    'RU:Lake Baikal': 'ทะเลสาบไบคาล', // Lake Baikal
    'KZ:Aral Sea': 'ทะเลอารัล', // Aral Sea
    'US:Lake Tahoe': 'ทะเลสาบทาโฮ', // Lake Tahoe
    'TR:Cappadocia': 'แคปพาโดเชีย', // Cappadocia
    'NZ:Milford Sound': 'มิลฟอร์ดซาวด์', // Milford Sound
    'BR:Amazon River': 'แม่น้ำแอมะซอน', // Amazon River
    'BE:Ghent': 'เกนต์', // Ghent
    'IN:Gurgaon': 'คุรุคราม', // Gurgaon
    'DE:Constance': 'ค็อนชตันทซ์', // Constance
    'DK:Aarhus': 'ออร์ฮูส', // Aarhus
    'DE:Freiburg im Breisgau': 'ไฟรบวร์คอิมไบรส์เกา', // Freiburg im Breisgau
    'MD:Kishinev': 'คีชีเนา', // Kishinev
    'US:NYC': 'นิวยอร์ก', // NYC
    'DE:Frankfurt': 'แฟรงก์เฟิร์ต', // Frankfurt
    'RU:Nizhny Novgorod': 'นิจนีนอฟโกรอด', // Nizhny Novgorod
    ':Arctic Ocean': 'มหาสมุทรอาร์กติก', // Arctic Ocean
    ':Southern Ocean': 'มหาสมุทรใต้', // Southern Ocean
    ':Mediterranean Sea': 'ทะเลเมดิเตอร์เรเนียน', // Mediterranean Sea
    ':Caspian Sea': 'ทะเลแคสเปียน', // Caspian Sea
    ':Red Sea': 'ทะเลแดง', // Red Sea
    ':Persian Gulf': 'อ่าวเปอร์เซีย', // Persian Gulf
    ':Arabian Sea': 'ทะเลอาหรับ', // Arabian Sea
    ':East China Sea': 'ทะเลจีนตะวันออก', // East China Sea
    ':Yellow Sea': 'ทะเลเหลือง', // Yellow Sea
    ':Sea of Japan': 'ทะเลญี่ปุ่น', // Sea of Japan
    ':Baltic Sea': 'ทะเลบอลติก', // Baltic Sea
    ':North Sea': 'ทะเลเหนือ', // North Sea
    ':Gulf of Mexico': 'อ่าวเม็กซิโก', // Gulf of Mexico
    ':English Channel': 'ช่องแคบอังกฤษ', // English Channel
    ':Aegean Sea': 'ทะเลอีเจียน', // Aegean Sea
    ':Adriatic Sea': 'ทะเลเอเดรียติก', // Adriatic Sea
    ':Sea of Azov': 'ทะเลอะซอฟ', // Sea of Azov
    ':Bering Sea': 'ทะเลเบริง', // Bering Sea
    ':White Sea': 'ทะเลขาว', // White Sea
    ':Barents Sea': 'ทะเลแบเร็นตส์', // Barents Sea
    ':Gulf of Aden': 'อ่าวเอเดน', // Gulf of Aden
    ':Gulf of Thailand': 'อ่าวไทย', // Gulf of Thailand
    ':Gulf of Tonkin': 'อ่าวตังเกี๋ย', // Gulf of Tonkin
    ':Andaman Sea': 'ทะเลอันดามัน', // Andaman Sea
    ':Strait of Gibraltar': 'ช่องแคบยิบรอลตาร์', // Strait of Gibraltar
    ':Ionian Sea': 'ทะเลไอโอเนียน', // Ionian Sea
    ':Bay of Biscay': 'อ่าวบิสเคย์', // Bay of Biscay
    ':Sea of Marmara': 'ทะเลมาร์มะรา', // Sea of Marmara
    ':Gulf of Finland': 'อ่าวฟินแลนด์', // Gulf of Finland
    ':Kara Sea': 'ทะเลคารา', // Kara Sea
    ':Laptev Sea': 'ทะเลลัปเตฟ', // Laptev Sea
    ':Gulf of Bothnia': 'อ่าวบอทเนีย', // Gulf of Bothnia
    ':Coral Sea': 'ทะเลคอรัล', // Coral Sea
    ':Tasman Sea': 'ทะเลแทสมัน', // Tasman Sea
  },
}

/**
 * Search-only names, by GeoNames id or by `CC:English` (`CC:*English` for a region): what people type for a place whose
 * shown name is another (Sài Gòn for Ho Chi Minh City, colloquial and never shown, docs/i18n/vi.md; Kiew for Kyiv in
 * German, Киев for Київ in Ukrainian, a former name for a renamed town). Never displayed.
 */
export const ALIASES: Record<Lang, Record<string, readonly string[]>> = {
  de: { 703448: ['Kiew'], 702550: ['Lemberg'], 706483: ['Charkow'], 698740: ['Odesa'] },
  it: {
    698740: ['Odessa'],
    703448: ['Kiev'],
    360630: ['Il Cairo'],
    3553478: ['Avana'],
    2747373: ['Aia'],
    'IL:Western Wall': ['Muro Occidentale'],
    'CH:Lake Leman': ['Lago Lemano'],
    'RU:Lake Baikal': ['Lago Bajkal'],
  },
  uk: {
    703448: ['Киев'],
    698740: ['Одесса'],
    706483: ['Харьков'],
    700569: ['Николаев'],
    687700: ['Запорожье'],
    709930: ['Днепр', 'Дніпропетровськ', 'Днепропетровск'],
    705812: ['Кіровоград', 'Кировоград'],
    702550: ['Львов'],
    // The towns' former names, as people still type them (search only).
    709932: ['Дніпродзержинськ'],
    699445: ['Новомосковськ'],
    704403: ['Краснодон'],
    710554: ['Червоноград'],
    713174: ['Артемівськ'],
  },
  ru: {
    498817: ['Петербург', 'Питер'],
    'RU:*Moscow Oblast': ['Подмосковье'],
    1526384: ['Алма-Ата'],
    323777: ['Анталия'],
    588409: ['Таллинн'],
    'UA:Chernobyl': ['Чернобыль'],
    709930: ['Днепропетровск'],
    1526273: ['Нур-Султан'],
  },
  vi: {
    1566083: ['Sài Gòn', 'Hồ Chí Minh', 'TP Hồ Chí Minh', 'TPHCM'],
    1586896: ['Buôn Mê Thuột', 'Ban Mê Thuột'],
    // Two cities in China each, one English name: shown as it comes, found by the larger's name (Jiangsu's, Fujian's, Anhui's).
    'CN:Suzhou': ['Tô Châu'],
    'CN:Fuzhou': ['Phúc Châu'],
    'CN:Fuyang': ['Phụ Dương'],
    1568043: ['Sapa'],
    'VN:Đỉnh Phan Xi Phăng': ['Phan Xi Păng', 'Fansipan'],
    1822214: ['Xiêm Riệp'],
    // The archipelagos by their bare names, which Vietnamese readers type for them: «Trường Sa» found Changsha's four
    // towns (Trường Sa, Hồ Nam) before the Spratlys.
    ':Spratly Islands': ['Trường Sa'],
    ':Xisha Islands(Paracel Islands)': ['Hoàng Sa'],
  },
  /**
   * Hungarian: Kijiv for Kijev (hu.md §8.4), the old names readers still type for a place now shown by its own
   * (Boroszló, Lemberg, Grác, Kisinyov, Konstantinápoly, Nándorfehérvár, Rodostó, Edessza; Fiume, Zára and Galac for
   * Rijeka, Zadar and Galați), Révkomárom for the Slovak Komárom, the Soviet-era and Russian-based names
   * of Ukraine's cities, Ferihegy for the airport, and megye for each of Hungary's counties.
   */
  hu: {
    703448: ['Kijiv'],
    706483: ['Harkov'],
    709930: ['Dnyipropetrovszk', 'Dnyepropetrovszk'],
    700569: ['Nyikolajev'],
    687700: ['Zaporozsje'],
    691999: ['Szjevjerodoneck'],
    702550: ['Lemberg'],
    3081368: ['Boroszló'],
    2778067: ['Grác'],
    618426: ['Kisinyov'],
    1298824: ['Rangun'],
    745044: ['Konstantinápoly', 'Sztambul'],
    747712: ['Drinápoly'],
    738927: ['Rodostó'],
    792680: ['Nándorfehérvár'],
    498817: ['Leningrád', 'Pétervár'],
    3059435: ['Révkomárom', 'Észak-Komárom'],
    3186952: ['Zára'],
    3192224: ['Póla'],
    3194099: ['Abbázia'],
    3201047: ['Raguza'],
    3191648: ['Fiume'],
    3191429: ['Árpatarló'],
    298333: ['Edessza'],
    323779: ['Antiochia'],
    677697: ['Galac'],
    683123: ['Bodzavásár'],
    665850: ['Szucsáva'],
    678817: ['Szörényvár'],
    670889: ['Karácsonkő'],
    667268: ['Szeben'],
    667873: ['Szatmár'],
    665004: ['Vásárhely'],
    'HU:Budapest Ferenc Liszt International Airport': ['Ferihegy', 'Liszt Ferenc repülőtér'],
    // The counties as they were called until 2023, and still are in speech: Pest megye finds Pest vármegye.
    ...Object.fromEntries(
      [
        ...['Bács-Kiskun', 'Baranya', 'Bekes County', 'Borsod-Abaúj-Zemplén', 'Fejér', 'Győr-Moson-Sopron', 'Hajdú-Bihar'],
        ...['Heves County', 'Komárom-Esztergom', 'Nógrád', 'Pest County', 'Somogy County', 'Szabolcs-Szatmár-Bereg'],
        ...['Jász-Nagykun-Szolnok', 'Tolna County', 'Vas County', 'Veszprém', 'Zala County'],
      ].map((county) => [`HU:*${county}`, [`${county.replace(/ County$/, '').replace('Bekes', 'Békés')} megye`]]),
    ),
    'HU:*Csongrád': ['Csongrád-Csanád megye', 'Csongrád megye'],
    'IL:Western Wall': ['Nyugati fal'],
    ':Arctic Ocean': ['Északi-Jeges-tenger'],
    ':Bay of Biscay': ['Biscayai-öböl'],
  },
  /**
   * Thai: the spellings readers type that the label is not (ซานฟรานซิสโก for แซนแฟรนซิสโก, โอซาก้า, กวางเจา, มอสโคว์; a
   * tone mark, ์ or ็ more or less needs none: the search folds them), th.wikipedia's title where the label is the
   * familiar spelling (กือยิว, คาร์กิว, ออแดซา), the everyday names of Thailand's towns (โคราช, แปดริ้ว, ปากน้ำโพ, บางกอก)
   * and airports (สนามบิน…), and former names (ไซ่ง่อน, บอมเบย์, ร่างกุ้ง). A name without its class noun needs no entry
   * either (แคลิฟอร์เนีย finds รัฐแคลิฟอร์เนีย: exonymSearch.ts thaiBare).
   */
  th: {
    // The landing's copy names it แอเรีย 51 (src/i18n/th/places.ts); th.wikipedia's title finds it.
    'US:Area 51': ['พื้นที่ 51'],
    // Bangkok as it is most often typed: กรุงเทพฯ (and กรุงเทพ, which the search reads the same) is the whole name to a
    // reader, so it is one here, and the search asks no network for it.
    1609350: ['กรุงเทพฯ', 'บางกอก', 'กทม'],
    1156046: ['นาสาร'], // Ban Na San
    1607532: ['อยุธยา'], // Phra Nakhon Si Ayutthaya
    1608527: ['ปากน้ำโพ'], // Nakhon Sawan
    1608529: ['โคราช'], // Nakhon Ratchasima
    1610227: ['กันทรลักษณ์'], // Kantharalak
    1611424: ['ลำนารายณ์'], // Chai Badan
    1611439: ['แปดริ้ว'], // Chachoengsao
    1621020: ['อรัญญประเทศ'], // Aranyaprathet
    7026897: ['สาธร'], // Sathon
    1822214: ['เสียมเรียบ'], // Siem Reap
    1831112: ['กำปอต'], // Kampot
    1830468: ['เขมรภูมินทร์'], // Koh Kong
    1831142: ['พระสีหนุ'], // Sihanoukville
    1308465: ['มะละแหม่ง'], // Mawlamyine
    1736309: ['อลอร์สตาร์'], // Alor Setar
    1584071: ['ด่าหลัต'], // Ðà Lạt
    1846266: ['เจจู'], // Jeju City
    4164138: ['ไมอามี'], // Miami
    1253405: ['วาราณสี'], // Varanasi
    1279259: ['อัครา'], // Agra
    281102: ['เราะฟะห์'], // Rafaḩ
    281124: ['ข่านยูนิส'], // Khān Yūnis
    282239: ['รอมัลลอฮ์'], // Ramallah
    285066: ['เฮโบรน'], // Hebron
    693805: ['ซิมเฟโรปอล'], // Simferopol
    688533: ['ยอลตา'], // Yalta
    706448: ['แคร์ซอน'], // Kherson
    709930: ['ดนีปรอ'], // Dnipro
    706483: ['คาร์กิว'], // Kharkiv
    694423: ['เซวัสโตปอล'], // Sevastopol
    701822: ['มารีอูปอล'], // Mariupol
    1715348: ['ดาเบา'], // Davao
    1241622: ['กัณฏิ'], // Kandy
    2766824: ['ซัลทซ์บวร์ค'], // Salzburg
    'TH:Suvarnabhumi Airport': ['สนามบินสุวรรณภูมิ'], // Suvarnabhumi Airport
    'TH:Don Mueang International Airport': ['สนามบินดอนเมือง'], // Don Mueang International Airport
    'TH:Phuket International Airport': ['สนามบินภูเก็ต'], // Phuket International Airport
    'TH:U-Tapao International Airport': ['สนามบินอู่ตะเภา', 'ท่าอากาศยานอู่ตะเภา'], // U-Tapao International Airport
    'TH:Khon Kaen Airport': ['ท่าอากาศยานขอนแก่น', 'สนามบินขอนแก่น'], // Khon Kaen Airport
    'TH:Chiang Mai International Airport': ['ท่าอากาศยานนานาชาติเชียงใหม่', 'สนามบินเชียงใหม่'], // Chiang Mai International Airport
    'TH:Mae Fah Luang-Chiang Rai International Airport': ['ท่าอากาศยานนานาชาติแม่ฟ้าหลวง เชียงราย', 'สนามบินเชียงราย', 'ท่าอากาศยานเชียงราย', 'สนามบินแม่ฟ้าหลวง'], // Mae Fah Luang-Chiang Rai International Airport
    'TH:Khuean Bhumibol': ['เขื่อนยันฮี'], // Khuean Bhumibol
    'TH:Ko Ta Libong': ['เกาะตะลิบง'], // Ko Ta Libong
    'TH:Rama VI Bridge': ['สะพานพระรามหก'], // Rama VI Bridge
    'TH:Wat Phra Kaew': ['วัดพระแก้ว'], // Wat Phra Kaew
    'TH:Ko Pha-ngan': ['เกาะพงัน'], // Ko Pha-ngan
    'TH:Phi Phi Islands': ['เกาะพีพี'], // Phi Phi Islands
    'TH:Trat Airport': ['สนามบินตราด'], // Trat Airport
    'TH:Ranong Airport': ['สนามบินระนอง'], // Ranong Airport
    'TH:Narathiwat Airport': ['สนามบินนราธิวาส'], // Narathiwat Airport
    1792947: ['เทียนสิน'], // Tianjin
    1799962: ['นานกิง'], // Nanjing
    1808926: ['หังโจว'], // Hangzhou
    1809858: ['กวางเจา'], // Guangzhou
    1814906: ['จุงกิง'], // Chongqing
    1816670: ['เป่ย์จิง'], // Beijing
    2034937: ['เสิ่นหยาง'], // Shenyang
    1275004: ['กัลกัตตา'], // Kolkata
    1275339: ['บอมเบย์'], // Mumbai
    1264527: ['มัทราส'], // Chennai
    1277333: ['บังคาลอร์'], // Bengaluru
    1279233: ['อาห์เมดาบัด'], // Ahmedabad
    1269515: ['ไจปูร์'], // Jaipur
    1259229: ['ปูเน'], // Pune
    1848354: ['โยโกฮาม่า'], // Yokohama
    1853909: ['โอซาก้า'], // Osaka
    1856057: ['นาโกย่า'], // Nagoya
    1862415: ['ฮิโรชิม่า'], // Hiroshima
    1863967: ['ฟุกุโอกะ'], // Fukuoka
    1835235: ['แดจอน'], // Daejeon
    1835329: ['แดกู'], // Daegu
    1838524: ['พูซาน'], // Busan
    1841811: ['กวางจู'], // Gwangju
    1651944: ['เวียงจันทร์'], // Vientiane
    1298824: ['ร่างกุ้ง'], // Yangon
    6611854: ['เนปิดอว์'], // Nay Pyi Taw
    1732752: ['โจโฮร์บะฮ์รู'], // Johor Bahru
    1733432: ['โกตาคินาบาลู'], // Kota Kinabalu
    1734634: ['อีโปะฮ์'], // Ipoh
    1283240: ['กาฐมัณฑุ'], // Kathmandu
    1673820: ['เกาสง'], // Kaohsiung
    12908892: ['นิวไทเป'], // New Taipei City
    1566083: ['ไซ่ง่อน'], // Ho Chi Minh City
    1572151: ['นาตรัง'], // Nha Trang
    1583992: ['ด่าหนัง'], // Da Nang
    1586203: ['กานโธ'], // Cần Thơ
    3448439: ['เซาเปาโล'], // São Paulo
    3451190: ['ริโอเดจาเนโร'], // Rio de Janeiro
    625144: ['มินสค์'], // Minsk
    6077243: ['มอนทรีอัล'], // Montréal
    6167865: ['โตรอนโต'], // Toronto
    2657896: ['ซูริค'], // Zürich
    3871336: ['ซานติอาโก'], // Santiago
    3553478: ['อาบานา'], // Havana
    2867714: ['มิวนิค'], // Munich
    2911298: ['ฮัมบวร์ค'], // Hamburg
    2925533: ['แฟรงค์เฟิร์ต'], // Frankfurt am Main
    361058: ['อเล็กซานเดรีย'], // Alexandria
    344979: ['อาดดิสอาบาบา'], // Addis Ababa
    2650225: ['เอดินเบิร์ก'], // Edinburgh
    611717: ['ทบิลีซี'], // Tbilisi
    2422465: ['โคนาครี'], // Conakry
    124665: ['แมชแฮด'], // Mashhad
    418863: ['เอสแฟฮอน'], // Isfahan
    3176959: ['ฟิเรนเซ'], // Florence
    1526273: ['นูร์-ซุลตัน'], // Astana
    1526384: ['อัลมาเตอ'], // Almaty
    2274895: ['มอนโรเวีย'], // Monrovia
    2553604: ['คาซาบลังกา'], // Casablanca
    1070940: ['อันตานานารีโว'], // Antananarivo
    2377450: ['นูอากช็อต'], // Nouakchott
    1040652: ['มาปูตู'], // Maputo
    2332459: ['ลากอส'], // Lagos
    2193733: ['โอ๊คแลนด์'], // Auckland
    3439389: ['อาซุนซิออน'], // Asunción
    498817: ['เซนต์ปีเตอส์เบิร์ก'], // Saint Petersburg
    524901: ['มอสโคว์'], // Moscow
    104515: ['เมกกะ'], // Makkah
    105343: ['เจดดาห์'], // Jeddah
    108410: ['รียาด'], // Riyadh
    109223: ['เมดินา'], // Madinah
    2427123: ['อึนจาเมนา'], // N'Djamena
    323777: ['อันตัลยา'], // Antalya
    698740: ['ออแดซา'], // Odesa
    702550: ['ลวิว'], // Lviv
    703448: ['กือยิว'], // Kyiv
    709717: ['ดอแนตสก์'], // Donetsk
    1653316: ['สะหวันนะเขต'], // Savannakhet, as Lao says it; the province is แขวงสุวรรณเขต
    4684888: ['ดัลลัส'], // Dallas
    5368361: ['ลอสแองเจลิส'], // Los Angeles
    5391811: ['ซานดิเอโก'], // San Diego
    5391959: ['ซานฟรานซิสโก'], // San Francisco
    'CN:*Fujian': ['ฮกเกี้ยน'], // Fujian
    'JP:*Hokkaido': ['ฮอกไกโด'], // Hokkaido
    'MM:*Shan State': ['ไทใหญ่'], // Shan State
    'MM:*Rakhine': ['อาระกัน'], // Rakhine
    'MY:*Kedah': ['ไทรบุรี'], // Kedah
    'MY:*Selangor': ['สลังงอร์'], // Selangor
    'US:*Alaska': ['อลาสก้า'], // Alaska
    'US:*Louisiana': ['หลุยเซียนา'], // Louisiana
    'US:Statue of Liberty': ['เทพีเสรีภาพ'], // Statue of Liberty
    'IT:Colosseum': ['โคลีเซียม'], // Colosseum
    'CN:Forbidden City': ['กู้กง'], // Forbidden City
    'BR:Christ the Redeemer': ['รูปปั้นพระเยซู'], // Christ the Redeemer
    'GR:Acropolis': ['อโครโปลิส'], // Acropolis
    'IT:Leaning Tower of Pisa': ['หอเอนเมืองปิซา'], // Leaning Tower of Pisa
    'US:Hollywood Sign': ['ฮอลลีวูด'], // Hollywood Sign
    'US:Pentagon': ['เพนตากอน'], // Pentagon
    'ID:Borobudur': ['บรมพุทโธ'], // Borobudur
    'EG:Great Sphinx of Giza': ['สฟิงซ์'], // Great Sphinx of Giza
    'CL:Moai': ['เกาะอีสเตอร์'], // Moai
    'TR:Hagia Sophia': ['สุเหร่าโซเฟีย'], // Hagia Sophia
    'SA:Mecca': ['เมกกะ'], // Mecca
    'IL:Western Wall': ['กำแพงร้องไห้'], // Western Wall
    'US:Walt Disney World': ['ดิสนีย์เวิลด์'], // Walt Disney World
    'US:Silicon Valley': ['ซิลิคอนวัลเลย์'], // Silicon Valley
    'GB:Heathrow Airport': ['สนามบินฮีทโธรว์'], // Heathrow Airport
    'SG:Changi Airport': ['สนามบินชางงี'], // Changi Airport
    'UA:Pripyat': ['พริเพียต'], // Pripyat
    'US:Yosemite Valley': ['โยเซมิตี'], // Yosemite Valley
    'US:Death Valley': ['หุบเขามรณะ'], // Death Valley
    'BO:Salar de Uyuni': ['ทะเลเกลืออูยูนี'], // Salar de Uyuni
    'AU:Ayers Rock': ['แอร์สร็อก'], // Ayers Rock
    'AU:Great Barrier Reef': ['เกรทแบร์ริเออร์รีฟ'], // Great Barrier Reef
    'VN:Ha Long Bay': ['ฮาลองเบย์'], // Ha Long Bay
    'TR:Cappadocia': ['คัปปาโดเกีย'], // Cappadocia
    'BR:Amazon River': ['อเมซอน'], // Amazon River
    'IN:Bombay': ['บอมเบย์'], // Bombay
    'UA:Kiev': ['กือยิว'], // Kiev
    ':Southern Ocean': ['มหาสมุทรแอนตาร์กติก'], // Southern Ocean
  },
}
