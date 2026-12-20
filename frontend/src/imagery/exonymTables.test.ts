/**
 * The generated place-name tables (src/i18n/<locale>/exonyms.gen.ts) and the rules that choose their names
 * (scripts/exonyms.ts): the choices pinned on small cases, then the committed tables held to their size budget (owner
 * rule: costs nothing, stays fast) and to the names the languages' guides decide.
 */
import { describe, expect, it } from 'vitest'
import {
  addDisplay,
  addNamesake,
  cleanName,
  displayName,
  latinWorthWriting,
  pickName,
  RULES,
  serializeDisplay,
  stripAdmin,
  thaiForm,
  type AltName,
  type DisplayTable,
  type Lang,
} from '../../../scripts/exonyms'
import de from '@/i18n/de/exonyms.gen'
import it_ from '@/i18n/it/exonyms.gen'
import uk from '@/i18n/uk/exonyms.gen'
import ru from '@/i18n/ru/exonyms.gen'
import vi from '@/i18n/vi/exonyms.gen'
import hu from '@/i18n/hu/exonyms.gen'
import th from '@/i18n/th/exonyms.gen'
import deNs from '@/i18n/de/exonyms'
import itNs from '@/i18n/it/exonyms'
import ukNs from '@/i18n/uk/exonyms'
import ruNs from '@/i18n/ru/exonyms'
import viNs from '@/i18n/vi/exonyms'
import huNs from '@/i18n/hu/exonyms'
import thNs from '@/i18n/th/exonyms'
import { parseExonyms } from './exonyms'
import { placeKey } from './placeKey'

const alt = (name: string, flags = ''): AltName => ({
  name,
  preferred: flags.includes('P'),
  short: flags.includes('S'),
  colloquial: flags.includes('C'),
  historic: flags.includes('H'),
})

describe('choosing a name', () => {
  it('takes the preferred name, else the first plain one, else a short one; never a historic or colloquial one', () => {
    const any = () => true
    expect(pickName([alt('Muenchen'), alt('München', 'P')], any)).toBe('München')
    expect(pickName([alt('СПб', 'S'), alt('Ленинград', 'H'), alt('Питер', 'C'), alt('Санкт-Петербург')], any)).toBe('Санкт-Петербург')
    expect(pickName([alt('TPHCM', 'S')], any)).toBe('TPHCM')
    expect(pickName([alt('Sài Gòn', 'H')], any)).toBeUndefined()
    // A first-level region in a Latin table: its short name is its usual one.
    expect(pickName([alt('Kanton Tessin', 'P'), alt('Tessin', 'S')], any, undefined, true)).toBe('Tessin')
  })

  it('writes each language in its own script and forms', () => {
    expect(displayName([alt('Moskva'), alt('Москва', 'P')], 'ru')).toBe('Москва')
    expect(displayName([alt('Bakhmut'), alt('Бахмут', 'P')], 'uk')).toBe('Бахмут')
    expect(displayName([alt("Кам'янське")], 'uk')).toBe('Кам’янське') // the apostrophe the faces draw
    expect(displayName([alt('Свердловская Область')], 'ru', { region: true })).toBe('Свердловская область')
    expect(displayName([alt('Свердловск'), alt('Екатеринбург')], 'ru')).toBe('Екатеринбург') // never the Soviet name
    expect(displayName([alt('Paris')], 'ru')).toBeUndefined() // not its script
    // A script table takes a name with its settlement type only if the place has no other.
    expect(displayName([alt('город Тверь'), alt('Тверь')], 'ru')).toBe('Тверь')
    expect(displayName([alt('город Тверь')], 'ru')).toBe('Город Тверь')
  })

  it('drops a Vietnamese class noun, and abroad takes only a Vietnamese name', () => {
    expect(displayName([alt('Thành Phố Nam Định')], 'vi', { home: true })).toBe('Nam Định')
    expect(displayName([alt('Luân Đôn')], 'vi')).toBe('Luân Đôn')
    expect(displayName([alt('Moskva')], 'vi')).toBeUndefined()
    expect(displayName([alt('GJien Bien')], 'de', { cc: 'VN' })).toBeUndefined()
  })

  it('in a Latin table, writes a name only where it is the language’s own', () => {
    expect(latinWorthWriting('Munich', 'München', false)).toBe(true)
    expect(latinWorthWriting('Biên Hòa', 'Bien Hoa', false)).toBe(false) // accents dropped
    expect(latinWorthWriting('Osaka', 'Ōsaka', false)).toBe(false) // accents added abroad
    expect(latinWorthWriting('Da Nang', 'Đà Nẵng', true)).toBe(true) // and at home
    expect(latinWorthWriting('Kanagawa', 'Präfektur Kanagawa', false)).toBe(false)
    expect(latinWorthWriting('New York', 'New York City', false)).toBe(false)
    expect(latinWorthWriting('Nghệ An Province', 'Nghệ An', true)).toBe(true) // an English class word dropped
    expect(latinWorthWriting('Sankt Augustin', 'St. Augustin', true)).toBe(false)
    // A feature's English class word dropped is the language's name too (Rügen for Rügen Island), not a town's.
    expect([latinWorthWriting('Rügen Island', 'Rügen', true, true), latinWorthWriting('Rügen Island', 'Rügen', true)]).toEqual([true, false])
    // An Italian name for a place abroad is never a scholarly transliteration.
    expect(displayName([alt('Čerkasy')], 'it')).toBeUndefined()
    expect(displayName([alt('Leopoli')], 'it')).toBe('Leopoli')
    expect(displayName([alt('Città del Messico')], 'it')).toBe('Città del Messico')
    expect(displayName([alt('Provincia di Teheran')], 'it', { region: true })).toBe('Teheran')
  })

  it('writes a region’s own label apart from its where-line name, and a Vietnamese one as a Vietnamese map labels it', () => {
    const t: DisplayTable = new Map()
    const vi = (shown: string, cc: string, english: string[]) => RULES.vi.regionLabel!({ shown, cc, english, alts: [] })
    addDisplay(t, { english: ['Thanh Hóa Province'], cc: 'VN', region: true, pop: 2 }, 'Thanh Hóa')
    addDisplay(t, { english: ['Thanh Hóa Province'], cc: 'VN', region: false, pop: 2 }, vi('Thanh Hóa', 'VN', ['Thanh Hóa Province'])!, { forced: true, label: true })
    expect(serializeDisplay(t, false)).toBe('VN:*Thanh Hóa Province=Thanh Hóa;#Thanh Hóa Province=Tỉnh Thanh Hóa')
    expect([vi('Thanh Hóa', 'VN', ['Thanh Hóa Province']), vi('Hải Phòng', 'VN', ['Hai Phong']), vi('Thượng Hải', 'CN', ['Shanghai', 'Shanghai Municipality'])]).toEqual([
      'Tỉnh Thanh Hóa',
      'Thành phố Hải Phòng',
      'Thành phố Thượng Hải',
    ])
  })

  it('names a Vietnamese province and city under the geocoders’ spellings of it too', () => {
    const forms = RULES.vi.regionForms!
    expect(forms({ shown: 'Khánh Hòa', english: ['Khanh Hoa'] })).toEqual([
      'Khanh Hoa',
      'Khanh Hoa City',
      'Khanh Hoa Province',
      'Tỉnh Khánh Hòa',
    ])
    expect(forms({ shown: 'Huế', english: ['Thừa Thiên Huế Province'] })).toEqual([
      'Thừa Thiên Huế',
      'Hue',
      'Hue City',
      'Thành phố Huế',
    ])
    expect(forms({ shown: 'Thành phố Hồ Chí Minh', english: ['Ho Chi Minh City (HCMC)'] })).toEqual([
      'Ho Chi Minh City (HCMC)',
      'Ho Chi Minh',
      'Ho Chi Minh City',
      'Thành phố Hồ Chí Minh',
    ])
    expect(forms({ shown: 'Đắk Lắk', english: ['Dak Lak'] })).toContain('Dak Lak Province')
  })

  it('names Hungarian’s neighbours by region, its counties under the geocoders’ spellings, and never an old name', () => {
    // Transylvania's counties, not Romania: beyond the Carpathians GeoNames lists medieval names (hu.md §8.4).
    const near = RULES.hu.near!.countries
    expect([near.includes('RO.13'), near.includes('SK'), near.includes('RS.VO'), near.includes('RO'), near.includes('RS')]).toEqual([true, true, true, false, false])
    expect(RULES.hu.regionForms!({ shown: 'Pest vármegye', english: ['Pest County'] })).toEqual(['Pest', 'Pest County'])
    expect(RULES.hu.regionForms!({ shown: 'Budapest', english: ['Budapest'] })).toEqual([])
    expect(displayName([alt('Boroszló', 'H'), alt('Wrocław', 'P')], 'hu', { cc: 'PL' })).toBe('Wrocław')
    expect(displayName([alt('Bécs')], 'hu', { cc: 'AT' })).toBe('Bécs')
    expect(latinWorthWriting('Vienna', 'Bécs', false)).toBe(true)
    expect(latinWorthWriting('Deva', 'Déva', false)).toBe(false) // an accent alone is written only by hand (OVERRIDES)
    // A namesake with no Hungarian name leaves the name to neither (Rules.ownNamesakes: Dumbrăveni in two counties).
    const t: DisplayTable = new Map()
    addDisplay(t, { english: ['Dumbrăveni'], cc: 'RO', region: false, pop: 8_000 }, 'Erzsébetváros')
    addNamesake(t, { english: ['Dumbrăveni'], cc: 'RO', region: false, pop: 8_000 }, undefined, { ownNames: RULES.hu.ownNamesakes!.includes('RO') })
    expect(serializeDisplay(t, true)).toBe('')
  })

  it('writes Thai in Thai script, a town and a province of Thailand without their class noun, a region abroad with one', () => {
    // GeoNames names a town by its municipality or its district as often as by its name.
    expect(displayName([alt('เทศบาลนครเชียงใหม่')], 'th', { home: true, cc: 'TH' })).toBe('เชียงใหม่')
    expect(displayName([alt('อำเภอเมืองนนทบุรี')], 'th', { home: true, cc: 'TH' })).toBe('นนทบุรี')
    expect(displayName([alt('เขตบางรัก'), alt('Bang Rak')], 'th', { home: true, cc: 'TH' })).toBe('บางรัก')
    // เมือง, นคร and กรุง begin names: never cut.
    expect(['เมืองพล', 'นครปฐม', 'กรุงเทพมหานคร', 'บ้านฉาง'].map((n) => stripAdmin(n, 'th'))).toEqual(['เมืองพล', 'นครปฐม', 'กรุงเทพมหานคร', 'บ้านฉาง'])
    expect(displayName([alt('จังหวัดเชียงใหม่')], 'th', { region: true, home: true, cc: 'TH' })).toBe('เชียงใหม่')
    expect(displayName([alt('แคลิฟอร์เนีย'), alt('รัฐแคลิฟอร์เนีย')], 'th', { region: true, cc: 'US' })).toBe('รัฐแคลิฟอร์เนีย')
    expect(displayName([alt('จังหวัดเกียวโต')], 'th', { region: true, cc: 'JP' })).toBe('จังหวัดเกียวโต')
    // Not its script: a romanized name, a Lao one; a number inside a name is.
    expect([displayName([alt('Chiang Mai')], 'th'), displayName([alt('ວຽງຈັນ')], 'th'), displayName([alt('สะพานพระราม 6')], 'th')]).toEqual([undefined, undefined, 'สะพานพระราม 6'])
    // A zero-width space, a qualifier, "town, region", sara am typed as two signs, two เ for แ, a space before ฯ.
    expect(thaiForm('เชียง\u200bใหม่')).toBe('เชียงใหม่')
    expect([cleanName('ภูเก็ต (เมือง)', 'th'), cleanName('ฟิลาเดลเฟีย, เพนซิลเวเนีย', 'th')]).toEqual(['ภูเก็ต', 'ฟิลาเดลเฟีย'])
    expect([thaiForm('ลํา\u0e1bาง'), thaiForm('นํ้าพอง'), thaiForm('เเม่สอด'), thaiForm('กรุงเทพ ฯ')]).toEqual(['ลำปาง', 'น้ำพอง', 'แม่สอด', 'กรุงเทพฯ'])
    // A province named like its capital: its own label, and the geocoders' other spelling of it; Bangkok is no province.
    const label = (shown: string) => RULES.th.regionLabel!({ shown, cc: 'TH', english: [], alts: [] })
    expect([label('เชียงใหม่'), label('กรุงเทพมหานคร'), RULES.th.regionLabel!({ shown: 'จังหวัดเกียวโต', cc: 'JP', english: [], alts: [] })]).toEqual(['จังหวัดเชียงใหม่', undefined, undefined])
    expect(RULES.th.regionForms!({ shown: 'ระนอง', english: ['Ranong province'] })).toEqual(['Ranong', 'Ranong Province'])
  })

  it('cleans each language’s forms (native review, 2026-11-22)', () => {
    // Cyrillic class words in lower case, and no qualifier; Italian's apostrophe; Vietnamese Đ.
    expect(cleanName('Тихий Океан', 'ru')).toBe('Тихий океан')
    expect(cleanName('Ла-Манш (пролив)', 'ru')).toBe('Ла-Манш')
    expect(cleanName("Francoforte sull'Oder", 'it')).toBe('Francoforte sull’Oder')
    expect(cleanName('Ðà Lạt', 'vi')).toBe('Đà Lạt')
    // Ukrainian г abroad, ґ at home; an Italian region without its article.
    expect(displayName([alt('Гамбурґ')], 'uk')).toBe('Гамбург')
    expect(displayName([alt('Ґорґани')], 'uk', { home: true })).toBe('Ґорґани')
    expect(displayName([alt('La Piccola Polonia')], 'it', { region: true })).toBe('Piccola Polonia')
    expect(displayName([alt('La Spezia')], 'it', { home: true })).toBe('La Spezia')
  })

  it('takes a language’s own name, not a transliteration, and a region’s full name where its short one is a town’s', () => {
    expect(displayName([alt('Jerevan')], 'it', { cc: 'AM' })).toBeUndefined()
    expect(displayName([alt('Qostanay')], 'it', { cc: 'KZ' })).toBeUndefined()
    expect(displayName([alt('Lago d’Aral')], 'it', { cc: 'KZ' })).toBe('Lago d’Aral')
    expect(displayName([alt('Erevan')], 'it', { cc: 'AM' })).toBe('Erevan')
    // Sino-Vietnamese names need no Vietnamese letter in China; a tone mark over a plain vowel counts as one.
    expect(displayName([alt('Nam Ninh')], 'vi', { cc: 'CN', english: ['Nanning'] })).toBe('Nam Ninh')
    expect(displayName([alt('Nanning')], 'vi', { cc: 'CN', english: ['Nanning'] })).toBeUndefined()
    expect(displayName([alt('Nam Ninh')], 'vi', { cc: 'RU' })).toBeUndefined()
    expect(displayName([alt('Vũ Hán')], 'vi', { cc: 'CN' })).toBe('Vũ Hán')
    const town = (n: string) => n === 'Krasnodar'
    expect(displayName([alt('Region Krasnodar', 'P'), alt('Krasnodar', 'S')], 'de', { region: true, avoid: town })).toBe('Region Krasnodar')
    expect(displayName([alt('Region Krasnodar', 'P'), alt('Krasnodar', 'S')], 'de', { region: true })).toBe('Krasnodar')
    expect(stripAdmin('Thị Trấn Đông Triều', 'vi')).toBe('Đông Triều')
    expect(stripAdmin('Quận Mười', 'vi')).toBe('Quận Mười') // a number is no name: Quận 10 is fixed by hand
    // Italian's longer articles first: the region is Piccola Polonia, not la Piccola Polonia.
    expect(displayName([alt('voivodato della Piccola Polonia')], 'it', { region: true, cc: 'PL' })).toBe('Piccola Polonia')
    expect(stripAdmin('Regione della Mecca', 'it')).toBe('Mecca')
  })
})

describe('building a table', () => {
  it('names a key only if every place under it in the country shares the name', () => {
    const t: DisplayTable = new Map()
    addDisplay(t, { english: ['Kyiv', 'Kiev'], cc: 'UA', region: false, pop: 2_900_000 }, 'Київ')
    addDisplay(t, { english: ['Kyiv City'], cc: 'UA', region: true, pop: 2_900_000 }, 'місто Київ')
    addDisplay(t, { english: ['Troitsk'], cc: 'RU', region: false, pop: 60_000 }, 'Троицк')
    addDisplay(t, { english: ['Troitsk'], cc: 'RU', region: false, pop: 70_000 }, 'Троицк')
    addDisplay(t, { english: ['Novyi'], cc: 'UA', region: false, pop: 20_000 }, 'Новий')
    addDisplay(t, { english: ['Novyi'], cc: 'UA', region: false, pop: 30_000 }, 'Нове')
    // A namesake too small for the table: a hamlet never takes a city's name away; a town its size does.
    addDisplay(t, { english: ['Hanoi'], cc: 'VN', region: false, pop: 8_000_000 }, 'Hà Nội')
    addNamesake(t, { english: ['Hanoi'], cc: 'VN', region: false, pop: 0 }, 'Lâm')
    addDisplay(t, { english: ['Oleksandriia'], cc: 'UA', region: false, pop: 80_000 }, 'Олександрія')
    addNamesake(t, { english: ['Oleksandriia'], cc: 'UA', region: false, pop: 50_000 }, 'Александрия')
    expect(serializeDisplay(t, false, [{ cc: 'UA', english: 'Kyiv', alias: 'Київ-місто' }])).toBe(
      'VN:Hanoi=Hà Nội|UA:Kyiv=Київ;Kiev=Київ;*Kyiv City=місто Київ;~Kyiv=Київ-місто|RU:Troitsk=Троицк',
    )
    // The largest country first, each country's names largest first; a key two names claim is left out (Novyi).
    expect(serializeDisplay(t, true)).toMatch(/^VN:Hanoi=Hà Nội\|/)
  })

  it('writes a name fixed by hand as it is, a landmark a town shares for landmarks only, and Sino-Vietnamese namesakes apart', () => {
    const t: DisplayTable = new Map()
    // Not "worth writing" by latinWorthWriting (Thừa Thiên is no English class word), but fixed by hand.
    addDisplay(t, { english: ['Thừa Thiên Huế Province'], cc: 'VN', region: true, pop: 1 }, 'Huế', { forced: true })
    addDisplay(t, { english: ['White House'], cc: 'US', region: false, pop: 1 }, 'Nhà Trắng', { landmark: true })
    addDisplay(t, { english: ['Suzhou'], cc: 'CN', region: false, pop: 6_000_000 }, 'Tô Châu')
    addNamesake(t, { english: ['Suzhou'], cc: 'CN', region: false, pop: 1_600_000 }, undefined, { ownNames: true })
    expect(serializeDisplay(t, true)).toBe('US:^White House=Nhà Trắng|VN:*Thừa Thiên Huế Province=Huế')
  })
})

/** The committed tables, compressed as a browser fetches them (gzip). */
const TABLES = { de, it: it_, uk, ru, vi, hu, th }
const NAMESPACES = { de: deNs, it: itNs, uk: ukNs, ru: ruNs, vi: viNs, hu: huNs, th: thNs }
const gzip = async (s: string) => (await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()).byteLength

describe('the generated tables', () => {
  it('stay within their budget: a chunk of its own up to 20 KiB compressed, one in the language’s chunk up to 5 KiB', async () => {
    for (const [lang, src] of Object.entries(TABLES)) {
      const size = await gzip(src)
      const lazy = !!NAMESPACES[lang as keyof typeof NAMESPACES].load
      expect({ lang, fits: size <= (lazy ? 20 * 1024 : 5 * 1024) }).toEqual({ lang, fits: true })
    }
  })

  it('know each language’s own countries as the rules do', () => {
    for (const [lang, ns] of Object.entries(NAMESPACES)) expect([lang, ns.home]).toEqual([lang, RULES[lang as Lang].home.filter((h) => !h.includes('.'))])
  })

  it('parse whole, with no reserved character inside a name', () => {
    for (const src of Object.values(TABLES)) {
      const t = parseExonyms(src)
      expect(t.towns.size + t.regions.size).toBeGreaterThan(200)
      for (const group of src.split('|')) for (const entry of group.slice(group.indexOf(':') + 1).split(';')) expect(entry.split('=')).toHaveLength(2)
    }
  })

  it('name the places each language’s guide decides', () => {
    const name = (src: string, cc: string, english: string, region = false) => parseExonyms(src)[region ? 'regions' : 'towns'].get(`${cc}|${english.toLowerCase()}`)
    expect([name(de, 'DE', 'munich'), name(de, 'IT', 'milan'), name(de, 'RU', 'moscow'), name(de, 'UA', 'kyiv')]).toEqual(['München', 'Mailand', 'Moskau', 'Kyjiw'])
    expect([name(it_, 'DE', 'munich'), name(it_, 'GB', 'london'), name(it_, 'RU', 'moscow'), name(it_, 'CN', 'beijing')]).toEqual([
      'Monaco di Baviera',
      'Londra',
      'Mosca',
      'Pechino',
    ])
    expect([name(uk, 'UA', 'kyiv'), name(uk, 'UA', 'kharkiv'), name(uk, 'UA', 'lviv'), name(uk, 'RU', 'moscow'), name(uk, 'UA', 'crimea', true)]).toEqual([
      'Київ',
      'Харків',
      'Львів',
      'Москва',
      'Автономна Республіка Крим',
    ])
    expect([name(ru, 'UA', 'kyiv'), name(ru, 'UA', 'kharkiv'), name(ru, 'UA', 'odesa'), name(ru, 'UA', 'dnipro'), name(ru, 'UA', 'crimea', true)]).toEqual([
      'Киев',
      'Харьков',
      'Одесса',
      'Днепр',
      'Крым',
    ])
    // Never a Soviet-era, colonial or colloquial name on screen (Sài Gòn is a search name only).
    const shown = new Set(Object.values(TABLES).flatMap((src) => [...parseExonyms(src).towns.values(), ...parseExonyms(src).regions.values()]))
    for (const never of ['Ленинград', 'Свердловск', 'Днепропетровск', 'Дніпропетровськ', 'Кіровоград', 'Sài Gòn']) expect(shown).not.toContain(never)
    expect([name(vi, 'VN', 'hanoi'), name(vi, 'VN', 'ho chi minh city'), name(vi, 'VN', 'da nang'), name(vi, '', 'south china sea')]).toEqual([
      'Hà Nội',
      'Thành phố Hồ Chí Minh',
      'Đà Nẵng',
      'Biển Đông',
    ])
    expect(vi).toContain('~Ho Chi Minh City=Sài Gòn') // a search name, never shown
    // Hungarian (hu.md §8.3, §8.4): its own names next door, Kijev, the seas, and Hungary's counties as vármegye.
    expect([name(hu, 'AT', 'vienna'), name(hu, 'RO', 'cluj napoca'), name(hu, 'SK', 'bratislava'), name(hu, 'RS', 'subotica'), name(hu, 'UA', 'uzhhorod')]).toEqual([
      'Bécs',
      'Kolozsvár',
      'Pozsony',
      'Szabadka',
      'Ungvár',
    ])
    expect([name(hu, 'UA', 'kyiv'), name(hu, 'UA', 'kharkiv'), name(hu, 'FR', 'paris'), name(hu, 'IT', 'venice'), name(hu, 'IN', 'new delhi'), name(hu, 'CN', 'beijing')]).toEqual([
      'Kijev',
      'Harkiv',
      'Párizs',
      'Velence',
      'Újdelhi',
      'Peking',
    ])
    expect([name(hu, '', 'pacific ocean'), name(hu, '', 'persian gulf'), name(hu, '', 'arabian gulf'), name(hu, '', 'sea of japan'), name(hu, '', 'south china sea')]).toEqual([
      'Csendes-óceán',
      'Perzsa-öböl',
      'Perzsa-öböl',
      'Japán-tenger',
      'Dél-kínai-tenger',
    ])
    expect([name(hu, 'HU', 'pest county', true), name(hu, 'HU', 'pest', true), name(hu, 'HU', 'csongrad', true), name(hu, 'RO', 'cluj county', true), name(hu, 'SK', 'kosice region', true)]).toEqual([
      'Pest vármegye',
      'Pest vármegye',
      'Csongrád-Csanád vármegye',
      'Kolozs megye',
      'Kassai kerület',
    ])
    expect([name(hu, 'HU', 'balaton lake'), name(hu, 'HU', 'hungarian parliament building'), name(hu, 'FR', 'eiffel tower'), name(hu, 'DE', 'bavaria', true), name(hu, 'US', 'new mexico', true)]).toEqual([
      'Balaton',
      'Országház',
      'Eiffel-torony',
      'Bajorország',
      'Új-Mexikó',
    ])
    // An old name is a search name at most, and the place shows as it comes (Wrocław, Rijeka, Graz, Chișinău); a
    // medieval one beyond the Carpathians is not in the table at all, nor a mid-size Chinese city's transcription.
    expect([name(hu, 'PL', 'wroclaw'), name(hu, 'HR', 'rijeka'), name(hu, 'AT', 'graz'), name(hu, 'MD', 'chisinau'), name(hu, 'RO', 'buzau'), name(hu, 'CN', 'hefei')]).toEqual(Array(6).fill(undefined))
    for (const alias of ['~Kyiv=Kijiv', '~Wrocław=Boroszló', '~Rijeka=Fiume', '~Graz=Grác', '~Chisinau=Kisinyov', '~Komárno=Révkomárom']) expect(hu).toContain(alias)
    const shownHu = new Set(Object.values(parseExonyms(hu)).flatMap((m) => [...m.values()]))
    for (const never of ['Kijiv', 'Boroszló', 'Fiume', 'Grác', 'Kisinyov', 'Konstantinápoly', 'Lemberg', 'Leningrád', 'Nándorfehérvár', 'Bodzavásár', 'Nyulak szigete'])
      expect(shownHu).not.toContain(never)
    // Thai (docs/I18N.md, Place names): Bangkok by its full name, a province bare in a where line with a label of its
    // own, the Royal Society's spellings abroad, a region abroad with its class noun, the seas as Thai maps name them.
    expect([name(th, 'TH', 'bangkok'), name(th, 'TH', 'bangkok', true), name(th, 'TH', 'chiang mai'), name(th, 'TH', 'chiang mai', true), name(th, 'TH', 'chiang mai province', true)]).toEqual([
      'กรุงเทพมหานคร',
      'กรุงเทพมหานคร',
      'เชียงใหม่',
      'เชียงใหม่',
      'เชียงใหม่',
    ])
    expect([parseExonyms(th).labels.get('TH|chiang mai'), parseExonyms(th).labels.get('TH|bangkok')]).toEqual(['จังหวัดเชียงใหม่', undefined])
    expect([name(th, 'GB', 'london'), name(th, 'RU', 'moscow'), name(th, 'US', 'new york city'), name(th, 'CN', 'beijing'), name(th, 'JP', 'tokyo'), name(th, 'UA', 'kyiv')]).toEqual([
      'ลอนดอน',
      'มอสโก',
      'นิวยอร์ก',
      'ปักกิ่ง',
      'โตเกียว',
      'เคียฟ',
    ])
    expect([name(th, 'JP', 'yokohama'), name(th, 'US', 'san francisco'), name(th, 'LA', 'vientiane'), name(th, 'MM', 'yangon'), name(th, 'KH', 'siem reap'), name(th, 'VN', 'ho chi minh city')]).toEqual([
      'โยโกฮามะ',
      'แซนแฟรนซิสโก',
      'เวียงจันทน์',
      'ย่างกุ้ง',
      'เสียมราฐ',
      'นครโฮจิมินห์',
    ])
    expect([name(th, 'US', 'california', true), name(th, 'JP', 'kyoto', true), name(th, 'CN', 'guangdong', true), name(th, 'LA', 'champasak province', true), name(th, 'GB', 'england', true)]).toEqual([
      'รัฐแคลิฟอร์เนีย',
      'จังหวัดเกียวโต',
      'มณฑลกวางตุ้ง',
      'แขวงจำปาศักดิ์',
      'อังกฤษ',
    ])
    expect([name(th, '', 'pacific ocean'), name(th, '', 'persian gulf'), name(th, '', 'arabian gulf'), name(th, '', 'sea of japan'), name(th, '', 'south china sea'), name(th, '', 'gulf of thailand')]).toEqual([
      'มหาสมุทรแปซิฟิก',
      'อ่าวเปอร์เซีย',
      'อ่าวเปอร์เซีย',
      'ทะเลญี่ปุ่น',
      'ทะเลจีนใต้',
      'อ่าวไทย',
    ])
    // Cambodia's border provinces by today's common Thai names, in Cambodia as the data has them.
    expect([name(th, 'KH', 'preah vihear', true), name(th, 'KH', 'siem reap', true)]).toEqual(['จังหวัดพระวิหาร', 'จังหวัดเสียมราฐ'])
    // A popular spelling, a former name and Bangkok's everyday names find the place and are never shown.
    for (const alias of ['~Kyiv=กือยิว', '~San Francisco=ซานฟรานซิสโก', '~Osaka=โอซาก้า', '~Ho Chi Minh City=ไซ่ง่อน', '~Bangkok=บางกอก', '~Nakhon Ratchasima=โคราช']) expect(th).toContain(alias)
    const shownTh = new Set(Object.values(parseExonyms(th)).flatMap((m) => [...m.values()]))
    for (const never of ['กือยิว', 'ซานฟรานซิสโก', 'ไซ่ง่อน', 'บางกอก', 'โคราช', 'ร่างกุ้ง', 'อ่าวอาหรับ', 'โยะโกะฮะมะ']) expect(shownTh).not.toContain(never)
    // Thai script only (a number is: สะพานพระราม 6; the landing's copy keeps a few names in Latin letters, th/places.ts),
    // sara am as one letter, nothing invisible.
    for (const n of shownTh) if (!/[A-Za-z]/.test(n)) expect(n).toMatch(/^[\u0e01-\u0e3a\u0e40-\u0e4c\u0e50-\u0e59][\u0e01-\u0e3a\u0e40-\u0e4c\u0e50-\u0e59\u0e2f\u0e46\d .()-]*$/)
    expect(th).not.toMatch(/\u0e4d\u0e32|[\u200b-\u200f\ufeff]/)
    // What the native review (2026-11-22) found wrong, as the guides decide it.
    expect([name(de, 'UA', 'kherson'), name(de, 'UA', 'zaporizhzhya'), name(de, 'CN', 'beijing'), name(de, 'PS', 'west bank', true), name(de, '', 'yellow sea')]).toEqual([
      'Cherson',
      'Saporischschja',
      'Peking',
      'Westjordanland',
      'Gelbes Meer',
    ])
    expect([name(it_, '', 'persian gulf'), name(it_, 'ES', 'valencia', true), name(it_, 'ES', 'cadiz'), name(it_, 'US', 'district of columbia', true)]).toEqual([
      'Golfo Persico',
      'Comunità Valenciana',
      'Cadice',
      'Distretto di Columbia',
    ])
    expect([name(uk, 'UA', 'bunhe'), name(uk, 'IN', 'delhi'), name(uk, 'US', 'golden gate bridge'), name(uk, 'MD', 'chisinau')]).toEqual(['Бунге', 'Делі', 'Міст Золоті Ворота', 'Кишинів'])
    expect([name(ru, 'RU', 'murmansk'), name(ru, 'UA', 'kherson'), name(ru, 'RU', 'chelyabinsk', true), name(ru, '', 'pacific ocean')]).toEqual([
      'Мурманск',
      'Херсон',
      'Челябинская область',
      'Тихий океан',
    ])
    expect([name(vi, '', 'xisha islands paracel islands'), name(vi, 'VN', 'thua thien hue province', true), name(vi, 'UA', 'kyiv')]).toEqual(['Quần đảo Hoàng Sa', 'Huế', undefined])
    // And what a second pass over it found (a class noun cut with its article, a bare oblast in a where line, the
    // city's own region, a district, a key two cities share).
    expect([name(it_, 'PL', 'lesser poland', true), name(de, 'UA', 'luhansk', true), name(ru, 'RU', 'moscow', true)]).toEqual([
      'Piccola Polonia',
      'Oblast Luhansk',
      'Москва',
    ])
    expect([name(uk, 'UA', 'obolon'), name(vi, 'CN', 'taishan'), name(de, '', 'bay of biscay')]).toEqual(['Оболонь', undefined, 'Golf von Biskaya'])
    // A landmark a town shares is a landmark's name only.
    expect(vi).toMatch(/\|US:[^|]*;\^White House=Nhà Trắng[;|]/)
  })

  it('name the time-lapse’s war zones as each guide does, Crimea under each geocoder’s name (pre-ship review)', () => {
    // As a where line or a label shows it: the table's name, else the data's.
    const shown = (src: string, cc: string, english: string, region = false) =>
      parseExonyms(src)[region ? 'regions' : 'towns'].get(`${cc}|${placeKey(english)}`) ?? english
    const zones = (src: string) => [
      shown(src, 'PS', 'Gaza'),
      shown(src, 'PS', 'Gaza Strip', true),
      shown(src, 'PS', 'West Bank', true),
    ]
    const crimea = (src: string) =>
      ['Crimea', 'Autonomous Republic of Crimea', 'Republic of Crimea'].map((e) => shown(src, 'UA', e, true))
    expect([zones(vi), crimea(vi)]).toEqual([
      ['Gaza', 'Dải Gaza', 'Bờ Tây'],
      ['Crimea', 'Crimea', 'Crimea'],
    ])
    expect([zones(de), zones(it_), zones(uk), zones(ru), zones(hu), zones(th)]).toEqual([
      ['Gaza', 'Gazastreifen', 'Westjordanland'],
      ['Gaza', 'Striscia di Gaza', 'Cisgiordania'],
      ['Газа', 'Сектор Гази', 'Західний берег'],
      ['Газа', 'Сектор Газа', 'Западный берег реки Иордан'],
      ['Gáza', 'Gázai övezet', 'Ciszjordánia'],
      ['กาซา', 'ฉนวนกาซา', 'เวสต์แบงก์'],
    ])
    for (const [src, krim] of [
      [de, 'Krim'],
      [it_, 'Crimea'],
      [uk, 'Автономна Республіка Крим'],
      [ru, 'Крым'],
      [hu, 'Krím'],
      [th, 'ไครเมีย'],
    ])
      expect(crimea(src)).toEqual([krim, krim, krim])
  })

  it('name Vietnam’s provinces under the geocoders’ spellings, so a where line says a city once (pre-ship)', () => {
    const t = parseExonyms(vi)
    const region = (english: string) => t.regions.get(`VN|${placeKey(english)}`)
    // Photon's and Nominatim's states and cities (2026-11-22).
    const states = ['Khanh Hoa province', 'Phu Tho province', 'Lâm Đồng Province', 'Bac Ninh City', 'Quang Ninh City']
    expect(states.map(region)).toEqual([
      'Khánh Hòa',
      'Phú Thọ',
      'Lâm Đồng',
      'Bắc Ninh',
      'Quảng Ninh',
    ])
    expect(['Quang Ninh', 'Thành phố Hà Nội', 'Ha Noi', 'Hồ Chí Minh', 'Thừa Thiên - Huế'].map(region)).toEqual([
      'Quảng Ninh',
      'Hà Nội',
      'Hà Nội',
      'Thành phố Hồ Chí Minh',
      'Huế',
    ])
    // The city's row and its region's read alike, so a where line says it once (Hà Nội, Việt Nam).
    expect(t.towns.get('VN|hanoi')).toBe(region('Thành phố Hà Nội'))
    // A region's own label is unchanged: a province's is Tỉnh, a city's Thành phố.
    expect([t.labels.get('VN|khanh hoa'), t.labels.get('VN|hanoi')]).toEqual(['Tỉnh Khánh Hòa', 'Thành phố Hà Nội'])
  })
})
