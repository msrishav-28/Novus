/**
 * The definite article a Hungarian sentence puts before an inserted name it cannot inflect (docs/i18n/hu.md §5.2):
 * *a Sentinel-2C*, but *az ISS*. Shared by the share card's copy (./hu.ts) and the app's Hungarian catalog
 * (src/i18n/hu/*), so a headline, a post and a page description write the same satellite the same way.
 *
 * Why it is computed: Hungarian names a satellite with its article (*A Sentinel-2C áthaladt*; without it the sentence
 * reads as a telegram), and the article is *az* before a vowel sound, *a* before a consonant. That depends only on how
 * the name BEGINS, which a few rules decide with no data and no request, unlike a case ending, which depends on the
 * whole name's vowels and spelling and is never computed (§5.1: every frame keeps the name bare).
 *
 * The rules, in order:
 *  - A digit is read as its number: *egy* and *öt* start with a vowel, so 1, 5 and every number whose name starts with
 *    them take *az* (az 1, az 5, az 50, az 500, az 1000; but a 10, a 15, a 100: tíz, tizenöt, száz).
 *  - Capitals that are spelled out letter by letter take the first letter's NAME: ef, el, em, en, er, es, iksz,
 *    ipszilon start with a vowel (az FY-3D, az MTG-I2, az NPP, az MSI, az SLSTR). A first word in capitals is spelled
 *    out when it has no vowel, is a single letter, or opens with two consonants Hungarian cannot say together
 *    (MS-, MT-, NR-, FC-); otherwise it is read as a word (a NOAA-20, a NISAR, a SPOT 6, a GOES-19).
 *  - Any other name by its first letter: a vowel takes *az* (az Aqua, az ISS, az Elektro-L 3), anything else *a*
 *    (a Landsat 9, a Tiangong; a name in another script too: the article is a guess there, and *a* is the common one).
 *
 * Why it lives here: the card is built on the server, which never imports the app (src/), while the app may import
 * api/_lib/i18n; so the one function both speak sits beside the card's copy, like ./deNames.ts. Pure TypeScript, no
 * imports. Places never come through here: whether a place takes an article is a matter of what it is (a town takes
 * none, a tower does), which code cannot know, so place frames are written to need none.
 */

/** Names the rules get wrong, by their first word in capitals: spelled out although they look like words. */
const SPELLED_OUT = new Set(['SES', 'LRO', 'NSS', 'SJ'])
/** …and read as a word although they look spelled out. */
const READ_AS_WORD = new Set<string>([])

const VOWELS = 'aáeéiíoóöőuúüűàâäãåæèêëìîïòôõøùûœ'
/** Letters whose Hungarian name starts with a vowel: a, e, ef, i, el, em, en, o, er, es, u, iksz, ipszilon. */
const VOWEL_NAMED = 'AEFILMNORSUXYÁÉÍÓÖŐÚÜŰ'
/** Two consonants a Hungarian reader says together at the start of a word (SPOT, GLONASS, TRMM is not a word). */
const ONSETS = new Set([
  'BL', 'BR', 'CH', 'CL', 'CR', 'CS', 'DR', 'DZ', 'FL', 'FR', 'GL', 'GR', 'GY', 'KL', 'KR', 'LY', 'NY', 'PH', 'PL', 'PR',
  'SC', 'SH', 'SK', 'SL', 'SM', 'SN', 'SP', 'ST', 'SW', 'SZ', 'TH', 'TR', 'TS', 'TW', 'TY', 'WH', 'WR', 'ZS',
])

const isVowel = (ch: string) => VOWELS.includes(ch.toLowerCase())

/** True when a number written in digits is read with a vowel first: egy… (1, 1 000, 1 000 000) or öt… (5, 50, 500). */
function numberStartsWithVowel(digits: string): boolean {
  if (digits[0] === '5') return true
  return digits[0] === '1' && digits.length % 3 === 1
}

/** True when the first word, all capitals, is said letter by letter (MTG, FY, NPP) and not as a word (NOAA, SPOT). */
function spelledOut(word: string): boolean {
  if (SPELLED_OUT.has(word)) return true
  if (READ_AS_WORD.has(word)) return false
  if (word.length === 1) return true
  if (![...word].some(isVowel)) return true
  return !isVowel(word[0]) && !isVowel(word[1]) && !ONSETS.has(word.slice(0, 2))
}

/** True when `name` is said with a vowel first, so its article is *az*. */
function startsWithVowelSound(name: string): boolean {
  // Skip what is not said: an opening bracket or quotation mark.
  const s = name.replace(/^[^\p{L}\p{N}]+/u, '')
  if (!s) return false
  const digits = /^\d+/.exec(s)?.[0]
  if (digits) return numberStartsWithVowel(digits)
  const word = /^\p{L}+/u.exec(s)?.[0] ?? ''
  const capitals = word === word.toUpperCase() && word !== word.toLowerCase()
  if (capitals && spelledOut(word)) return VOWEL_NAMED.includes(word[0])
  return isVowel(word[0])
}

/** The article before `name` inside a sentence: "a" or "az". */
export const az = (name: string): 'a' | 'az' => (startsWithVowelSound(name) ? 'az' : 'a')

/** The article before `name` at the start of a sentence: "A" or "Az". */
export const Az = (name: string): 'A' | 'Az' => (startsWithVowelSound(name) ? 'Az' : 'A')

/** `name` with its article, inside a sentence: "a Sentinel-2C", "az ISS" (a no-break space would tie them; callers add it where a headline needs it). */
export const withAz = (name: string): string => `${az(name)} ${name}`

/** `name` with its article, at the start of a sentence: "A Sentinel-2C", "Az ISS". */
export const WithAz = (name: string): string => `${Az(name)} ${name}`
