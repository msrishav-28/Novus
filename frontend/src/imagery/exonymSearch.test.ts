/**
 * Searching in the visitor's own names (./exonymSearch.ts through geocode.ts searchPlaces): a query typed as the
 * language writes a place finds it in the offline list, ranked as the place itself, with no network when the list
 * knows it. The real offline list (public/places) and the real generated tables.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { setBundleForTests } from '@/i18n/runtime'
import viExonyms from '@/i18n/vi/exonyms'
import deExonyms from '@/i18n/de/exonyms'
import itExonyms from '@/i18n/it/exonyms'
import ukExonyms from '@/i18n/uk/exonyms'
import ruExonyms from '@/i18n/ru/exonyms'
import huExonyms from '@/i18n/hu/exonyms'
import thExonyms from '@/i18n/th/exonyms'
import deNames from '@/i18n/de/exonyms.gen'
import itNames from '@/i18n/it/exonyms.gen'
import ukNames from '@/i18n/uk/exonyms.gen'
import ruNames from '@/i18n/ru/exonyms.gen'
import huNames from '@/i18n/hu/exonyms.gen'
import thNames from '@/i18n/th/exonyms.gen'
import { exonymSearch, typedKey } from './exonymSearch'
import type { Place } from '@/types'
import { displayLabel, displaySublabel, reversePlace, searchPlaces } from './geocode'
import { OPEN_METEO_GEOCODE } from './endpoints'
import { englishCountryKey, ensureExonyms, exonymAlternates, exonymHome } from './exonyms'
import { countryName, LIST_COUNTRY_NAMES, parsePlaces, searchLocal, shownCountryName } from './localPlaces'
import { PLACES_VERSION } from './localPlaces.gen'
import { placeKey } from './placeKey'

const FILES = import.meta.glob<string>('/public/places/**/*.txt', { query: '?raw', import: 'default' })
// Node's file system by a runtime specifier (the app's tsconfig has no Node types), as src/styles/scriptFonts.test.ts.
interface NodeFs {
  readdirSync(path: string): string[]
  readFileSync(path: string, encoding: 'utf8'): string
}
const fs = (await import('node:fs' as string)) as NodeFs
const { fileURLToPath } = (await import('node:url' as string)) as { fileURLToPath(url: URL): string }

/** Serves the committed place files; any other request (a network geocoder) is recorded and answered empty. */
function serveFiles() {
  const f = vi.fn(async (input: string) => {
    const url = String(input)
    if (url.startsWith('/places/')) {
      const file = FILES[`/public${url}`]
      return file ? new Response(await file()) : new Response('', { status: 404 })
    }
    return Response.json({ results: [], features: [] })
  })
  vi.stubGlobal('fetch', f)
  return { network: () => f.mock.calls.map((c) => String(c[0])).filter((u) => !u.startsWith('/places/')) }
}

/** Each language's own countries, as its namespace gives them (a name at home leads the same name abroad). */
const HOME = { de: deExonyms, it: itExonyms, uk: ukExonyms, ru: ruExonyms, vi: viExonyms, hu: huExonyms, th: thExonyms }

const as = async (locale: keyof typeof HOME, names?: string) => {
  const { home, umlauts } = HOME[locale]
  setBundleForTests(locale, { exonyms: names === undefined ? viExonyms : { names, countries: true, home, umlauts } })
  await ensureExonyms()
}

describe('typedKey', () => {
  it('folds a name as it is typed in each script', () => {
    expect(typedKey('Hà Nội')).toBe(typedKey('ha noi'))
    expect(typedKey('Đà Nẵng')).toBe('da nang')
    expect([typedKey('Győr'), typedKey('Bécs'), typedKey('Újvidék')]).toEqual(['gyor', 'becs', 'ujvidek']) // ő, é, Ú, í
    expect(typedKey('Москва')).toBe(typedKey('МОСКВА'))
    expect(typedKey('Кам’янське')).toBe(typedKey("Кам'янське"))
    // As keyboards type them: Ukrainian on a Russian layout or with a Latin i.
    expect(typedKey('харкив')).toBe(typedKey('Харків'))
    expect(typedKey('Кривий Рiг')).toBe(typedKey('Кривий Ріг'))
    expect(typedKey('Белгород')).toBe(typedKey('Бєлгород'))
    expect(typedKey('Hanoi')).toBe('hanoi') // Latin stays Latin
    // Thai as it is typed: a tone mark, ์ or ็ more or less, a zero-width space an input method leaves, sara am as two
    // signs (with a tone mark between them or after), ๅ for า, two เ for แ, and ฯ ending the word.
    expect(typedKey('เท็กซัส')).toBe(typedKey('เทกซัส'))
    expect(typedKey('เชียงใหม')).toBe(typedKey('เชียงใหม่'))
    expect(typedKey('เชียง\u200bใหม่')).toBe(typedKey('เชียงใหม่'))
    expect([typedKey('ลํา\u0e1bาง'), typedKey('นํ้าพอง'), typedKey('นำ้พอง')]).toEqual([typedKey('ลำปาง'), typedKey('น้ำพอง'), typedKey('น้ำพอง')])
    expect([typedKey('เเม่สอด'), typedKey('ชลบุรๅ')]).toEqual([typedKey('แม่สอด'), typedKey('ชลบุรา')])
    expect(typedKey('กรุงเทพฯ')).toBe(typedKey('กรุงเทพ'))
  })
})

describe('exonymSearch', () => {
  const T = 'VN:Ho Chi Minh City=Thành phố Hồ Chí Minh;Hanoi=Hà Nội;*Hanoi=Hà Nội;~Ho Chi Minh City=Sài Gòn|CN:Hainan=Hải Nam'
  const key = (cc: string) => cc.toLowerCase()

  it('finds a name exactly, by its start, by its later words, and by a search name, best first', () => {
    const find = (q: string) => exonymSearch(T, q, key).map((a) => `${a.cc}:${a.key}:${a.kind}${a.exact ? '!' : ''}`)
    expect(find('Hà Nội')).toEqual(['VN:hanoi:town!', 'VN:hanoi:region!'])
    expect(find('ha noi')).toEqual(['VN:hanoi:town!', 'VN:hanoi:region!'])
    expect(find('Hồ Chí Minh')).toEqual(['VN:ho chi minh city:town']) // the name after its class noun, not whole
    expect(find('Sài Gòn')).toEqual(['VN:ho chi minh city:town!'])
    expect(find('ha')).toEqual(['VN:hanoi:town', 'VN:hanoi:region', 'CN:hainan:town'])
    expect(find('xyz')).toEqual([])
  })

  it('puts the home country’s names first among those a query only starts, before the cap', () => {
    const T2 = 'CN:Hainan=Hải Nam;Henan=Hà Nam;Wuhan=Vũ Hán;Hangzhou=Hàng Châu;Hengyang=Hành Dương;Hanzhong=Hán Trung;Hanchuan=Hán Xuyên|VN:Hanoi=Hà Nội'
    const find = (home: string[]) => exonymSearch(T2, 'Hà N', key, [], home).map((a) => a.key)
    expect(find([])).not.toContain('hanoi')
    expect(find(['VN'])[0]).toBe('hanoi')
  })

  it('looks a name two English names share up under both, as one place', () => {
    const r = exonymSearch('UA:Zaporizhzhia=Saporischschja;Zaporizhzhya=Saporischschja;*Zaporizhzhia=Oblast Saporischschja', 'Saporischschja', key)
    expect(r.map((a) => [a.key, a.kind, a.also])).toEqual([
      ['zaporizhzhia', 'town', ['zaporizhzhya']],
      ['zaporizhzhia', 'region', undefined],
    ])
  })

  it('finds a region by its own label too', () => {
    const r = exonymSearch('US:New York City=Нью-Йорк;*New York=Нью-Йорк;#New York=Штат Нью-Йорк', 'Штат Нью-Йорк', key)
    expect(r.map((a) => [a.key, a.kind, a.exact])).toEqual([['new york', 'region', true]])
  })

  it('finds a German name typed without its umlauts', () => {
    const r = exonymSearch('DE:Cologne=Köln|VN:Thai Nguyen=Thái Nguyên', 'Koeln', key)
    expect(r).toEqual([{ key: 'cologne', cc: 'DE', kind: 'town', exact: true, shown: 'Köln' }])
  })

  it('finds a country by a name the language types for it, shown as the browser names it', () => {
    const r = exonymSearch(T, 'Белоруссия', key, [{ compact: typedKey('Белоруссия').replace(/ /g, ''), cc: 'BY', shown: 'Беларусь' }])
    expect(r).toEqual([{ key: 'by', cc: 'BY', kind: 'country', exact: true, shown: 'Беларусь' }])
  })

  it('finds the countries the browser names in the language', () => {
    const r = exonymSearch(T, 'Đức', key, [{ compact: typedKey('Đức'), cc: 'DE', shown: 'Đức' }])
    expect(r).toEqual([{ key: 'de', cc: 'DE', kind: 'country', exact: true, shown: 'Đức' }])
  })
})

describe('searching in the visitor’s own names (real data)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    setBundleForTests('en', null)
  })

  it('ranks the capital Hà Nội above the hamlet of that name, and finds it however it is typed', async () => {
    serveFiles()
    await as('vi')
    for (const q of ['Hà Nội', 'Ha Noi', 'ha noi']) {
      const r = await searchLocal(q, undefined, 6, exonymAlternates(q, countryName))
      expect(r[0]).toMatchObject({ name: 'Hanoi', cc: 'VN', exact: true, lat: 21.024 })
      expect(r[1]).toMatchObject({ name: 'Hanoi', cc: 'VN', p: 0, lat: 20.328 }) // the hamlet in Ninh Bình, below
    }
    const hcmc = await searchPlaces('Sài Gòn')
    expect(hcmc[0]).toMatchObject({ label: 'Ho Chi Minh City', countryCode: 'vn' })
    expect(displayLabel(hcmc[0])).toBe('Thành phố Hồ Chí Minh')
  })

  it('settles a name shared by places: home first, the place named as typed, the town before its region', async () => {
    serveFiles()
    await as('vi')
    const first = async (q: string) => (await searchLocal(q, undefined, 6, exonymAlternates(q, countryName), exonymHome()))[0]
    expect(await first('Thái Nguyên')).toMatchObject({ cc: 'VN' }) // not Taiyuan, which Vietnamese also calls so
    expect(await first('thai nguyen')).toMatchObject({ cc: 'VN' })
    expect(await first('Nha Trang')).toMatchObject({ name: 'Nha Trang', cc: 'VN' }) // not Nhà Trắng, the White House
    // A landmark's name stands for the landmark only: White House, Tennessee is not Nhà Trắng.
    const nhaTrang = await searchLocal('Nhà Trắng', undefined, 6, exonymAlternates('Nhà Trắng', countryName), exonymHome())
    expect(nhaTrang.filter((r) => r.name === 'White House').map((r) => r.kind)).toEqual(['l'])
    expect(await first('Luân Đôn')).toMatchObject({ name: 'London', cc: 'GB' }) // not Tower Bridge, Cầu Tháp Luân Đôn
  })

  it('answers a Cyrillic query offline when the table knows the place, and asks the network when it does not', async () => {
    const files = serveFiles()
    await as('ru', ruNames)
    const moscow = await searchPlaces('Москва')
    expect(moscow[0]).toMatchObject({ label: 'Moscow', countryCode: 'ru' })
    expect(displayLabel(moscow[0])).toBe('Москва')
    expect((await searchPlaces('Киев'))[0]).toMatchObject({ label: 'Kyiv', countryCode: 'ua' })
    expect(files.network()).toEqual([])
    // As it is typed, the city leads its landmarks (a prefix with few rows may still ask the network, as in English).
    expect((await searchPlaces('Моск'))[0]).toMatchObject({ label: 'Moscow' })
    await searchPlaces('Урюпинская улица')
    expect(files.network().length).toBeGreaterThan(0)
  })

  it('in Ukrainian too, with the place shown in that language', async () => {
    serveFiles()
    await as('uk', ukNames)
    const kharkiv = (await searchPlaces('Харків'))[0]
    expect(kharkiv).toMatchObject({ label: 'Kharkiv', countryCode: 'ua' })
    expect(displayLabel(kharkiv)).toBe('Харків')
  })

  it('reads a Latin query’s own files while the names download, and shows nothing before they are in', async () => {
    const asked: string[] = []
    vi.stubGlobal('fetch', async (input: string) => {
      const url = String(input)
      asked.push(url)
      const file = FILES[`/public${url}`]
      return file ? new Response(await file()) : Response.json({ results: [], features: [] })
    })
    // Fresh modules: the files earlier tests read stay in memory.
    vi.resetModules()
    const runtime = await import('@/i18n/runtime')
    const geocode = await import('./geocode')
    let arrive: (() => void) | undefined
    const ns: { names: string; countries: boolean; load: () => Promise<void> } = {
      names: '',
      countries: true,
      load: () => new Promise<void>((done) => (arrive = () => ((ns.names = ruNames), done()))),
    }
    runtime.setBundleForTests('ru', { exonyms: ns })
    let found: Place[] | undefined
    const search = geocode.searchPlaces('Paris').then((r) => (found = r))
    await vi.waitFor(() => expect(arrive).toBeDefined())
    const files = [`/places/${PLACES_VERSION}/s/pari.txt`, `/places/${PLACES_VERSION}/l.txt`]
    await vi.waitFor(() => expect(asked).toEqual(expect.arrayContaining(files)))
    await new Promise((r) => setTimeout(r, 50))
    expect(found).toBeUndefined()
    arrive?.()
    await search
    expect(geocode.displayLabel(found![0])).toBe('Париж')
    expect(asked.filter((u) => u === files[0])).toHaveLength(1) // read once
    runtime.setBundleForTests('en', null)
  })

  it('shows nothing of a search or a pin before the table is in, so its names never change once shown', async () => {
    serveFiles()
    let arrive: (() => void) | undefined
    const ns: { names: string; countries: boolean; load: () => Promise<void> } = {
      names: '',
      countries: true,
      load: () => new Promise<void>((done) => (arrive = () => ((ns.names = ruNames), done()))),
    }
    setBundleForTests('ru', { exonyms: ns })
    let found: Awaited<ReturnType<typeof searchPlaces>> | undefined
    let pinned: Awaited<ReturnType<typeof reversePlace>> | undefined
    const search = searchPlaces('Москва').then((r) => (found = r))
    const pin = reversePlace(55.756, 37.617).then((p) => (pinned = p))
    await vi.waitFor(() => expect(arrive).toBeDefined())
    await new Promise((r) => setTimeout(r, 50))
    expect([found, pinned]).toEqual([undefined, undefined])
    arrive?.()
    await Promise.all([search, pin])
    expect(displayLabel(found![0])).toBe('Москва')
    expect(displayLabel(pinned!)).toBe('Москва')
  })

  it('finds what the native review typed (2026-11-22), offline and first', async () => {
    const files = serveFiles()
    const first = async (q: string) => (await searchPlaces(q))[0]
    await as('de', deNames)
    expect(await first('Kiew')).toMatchObject({ label: 'Kyiv', countryCode: 'ua' })
    expect(await first('Koeln')).toMatchObject({ label: 'Köln', countryCode: 'de' })
    expect(await first('Bodensee')).toMatchObject({ label: 'Lake Constance', countryCode: 'de' })
    const kherson = await first('Cherson')
    expect([kherson.label, displayLabel(kherson)]).toEqual(['Kherson', 'Cherson']) // the city, not its oblast
    // Umlauts typed out, for towns the table has no entry for; an old name's landmark row gives way to the city.
    expect(await first('Muenster')).toMatchObject({ label: 'Münster', countryCode: 'de' })
    expect(await first('Luebeck')).toMatchObject({ label: 'Lübeck', countryCode: 'de' })
    expect(await first('Peking')).toMatchObject({ label: 'Beijing', countryCode: 'cn' })
    // The table writes a geocoder's spelling first, which the list has no row for: the city still leads its oblast.
    expect(await first('Saporischschja')).toMatchObject({ label: 'Zaporizhzhya', countryCode: 'ua', lat: 47.852 })
    expect(await first('Mykolajiw')).toMatchObject({ label: 'Mykolayiv', countryCode: 'ua', lat: 46.976 })
    await as('it', itNames)
    expect(await first('Kiev')).toMatchObject({ label: 'Kyiv', countryCode: 'ua' })
    expect(await first('Betlemme')).toMatchObject({ label: 'Bethlehem', countryCode: 'ps' }) // not a hamlet in Apulia
    await as('vi')
    // The city before the province the table names alike, however either was found; an exact name at home first.
    for (const [q, label] of [['Huế', 'Huế'], ['hue', 'Huế'], ['Thanh Hoá', 'Thanh Hóa'], ['Hải Phòng', 'Haiphong'], ['hai phong', 'Haiphong']])
      expect([q, (await first(q)).label, (await first(q)).kind]).toEqual([q, label, undefined])
    expect(await first('Quận 1')).toMatchObject({ label: 'Quận Một' })
    // Two rows that read alike within 25 km are one (the city and the province around it, a city-state and its state).
    expect((await searchPlaces('Huế')).filter((p) => displayLabel(p) === 'Huế')).toHaveLength(1)
    await as('it', itNames)
    expect((await searchPlaces('Berlino')).map(displayLabel)).toEqual(['Berlino'])
    await as('uk', ukNames)
    expect(await first('харкив')).toMatchObject({ label: 'Kharkiv' }) // и for і, from a Russian layout
    expect(await first('Киев')).toMatchObject({ label: 'Kyiv' }) // a search name, never shown
    expect(displayLabel(await first('Бунге'))).toBe('Бунге')
    setBundleForTests('ru', { exonyms: { ...ruExonyms, names: ruNames } })
    await ensureExonyms()
    expect(await first('Белоруссия')).toMatchObject({ label: 'Belarus', countryCode: 'by' }) // a search name for it
    await as('ru', ruNames)
    const murmansk = await first('Мурманск')
    expect([murmansk.label, murmansk.kind, displayLabel(murmansk)]).toEqual(['Murmansk', undefined, 'Мурманск'])
    expect(files.network()).toEqual([])
  })

  it('finds what the third review typed (2026-11-22), offline and first, shown in the language', async () => {
    const files = serveFiles()
    const first = async (q: string) => (await searchPlaces(q))[0]
    const shown = async (q: string) => displayLabel(await first(q))
    await as('de', deNames)
    for (const [q, name] of [['Tschernobyl', 'Tschernobyl'], ['Vesuv', 'Vesuv'], ['Eiffelturm', 'Eiffelturm'], ['Gardasee', 'Gardasee'], ['Slowjansk', 'Slowjansk'], ['Straße von Hormus', 'Straße von Hormus'], ['Vierwaldstättersee', 'Vierwaldstättersee']])
      expect([q, await shown(q)]).toEqual([q, name])
    expect(await first('Rjasan')).toMatchObject({ label: 'Ryazan’', countryCode: 'ru' }) // the city before its oblast
    await as('it', itNames)
    for (const [q, name] of [['Striscia di Gaza', 'Striscia di Gaza'], ['Cisgiordania', 'Cisgiordania'], ['Piazza San Pietro', 'Piazza San Pietro'], ['Fontana di Trevi', 'Fontana di Trevi'], ['Pirenei', 'Pirenei'], ['Gomel', 'Gomel']])
      expect([q, await shown(q)]).toEqual([q, name])
    await as('uk', ukNames)
    for (const [q, name] of [['Газа', 'Газа'], ['Венеція', 'Венеція'], ['Перська затока', 'Перська затока'], ['Говерла', 'Говерла'], ['Борщагівка', 'Борщагівка']])
      expect([q, await shown(q)]).toEqual([q, name])
    expect(await first('Луганск')).toMatchObject({ label: 'Luhansk' }) // its Russian spelling, a search name
    await as('ru', ruNames)
    for (const [q, name] of [['Краматорск', 'Краматорск'], ['Этна', 'Этна'], ['Алушта', 'Алушта']]) expect([q, await shown(q)]).toEqual([q, name])
    await as('vi')
    expect(await first('Quần đảo Hoàng Sa')).toMatchObject({ lat: 16.5, lon: 112 })
    expect(await first('Sapa')).toMatchObject({ label: 'Sa Pa', countryCode: 'vn' })
    // The bare names find the archipelagos first: «Trường Sa» is also Changsha (Trường Sa, Hồ Nam) and three namesakes.
    expect(await first('Trường Sa')).toMatchObject({ lat: 10, lon: 114 })
    expect(await first('Truong Sa')).toMatchObject({ lat: 10, lon: 114 })
    // «Hoàng Sa» is Vietnam's own district for the Paracels first (Đà Nẵng), then the archipelago.
    const paracels = await searchPlaces('Hoàng Sa')
    expect(paracels[0]).toMatchObject({ countryCode: 'vn' })
    expect(paracels.slice(0, 4).some((p) => p.lat === 16.5 && p.lon === 112)).toBe(true)
    expect(files.network()).toEqual([])
  })

  it('in Thai: answered offline, a town and its province as two rows, a name with or without its class noun', async () => {
    const files = serveFiles()
    const first = async (q: string) => (await searchPlaces(q))[0]
    const read = (p: Place) => `${displayLabel(p)} · ${displaySublabel(p) ?? ''}`
    setBundleForTests('th', { exonyms: { ...thExonyms, names: thNames, load: undefined } })
    await ensureExonyms()
    // Bangkok by its full name, however it is typed: the short forms start it, บางกอก and กทม are search names.
    for (const q of ['กรุงเทพ', 'กรุงเทพฯ', 'กรุงเทพมหานคร', 'บางกอก', 'กทม'])
      expect([q, (await first(q)).label, displayLabel(await first(q))]).toEqual([q, 'Bangkok', 'กรุงเทพมหานคร'])
    // The town, then its province under a label of its own, where the offline list has a row for the province (it has
    // one only where the province's English name is not its capital's: Nonthaburi, Buriram, Lopburi, Ranong); a where
    // line names the province bare.
    for (const [q, town, province] of [
      ['นนทบุรี', 'นนทบุรี · นนทบุรี, ไทย', 'จังหวัดนนทบุรี · ไทย'],
      ['บุรีรัมย์', 'บุรีรัมย์ · บุรีรัมย์, ไทย', 'จังหวัดบุรีรัมย์ · ไทย'],
    ]) {
      const rows = (await searchPlaces(q)).slice(0, 2)
      expect([q, rows.map((p) => p.kind), rows.map(read)]).toEqual([q, [undefined, 'region'], [town, province]])
    }
    expect(read(await first('จังหวัดระนอง'))).toBe('จังหวัดระนอง · ไทย')
    expect((await searchPlaces('เชียงใหม่')).slice(0, 2).map(read)).toEqual(['เชียงใหม่ · ไทย', 'ท่าอากาศยานเชียงใหม่ · เชียงใหม่, ไทย'])
    expect(read(await first('หาดใหญ่'))).toBe('หาดใหญ่ · สงขลา, ไทย')
    expect(files.network()).toEqual([])
    // Abroad, in the Royal Society's spelling and in the popular one (search only).
    for (const [q, label, shown] of [
      ['ลอนดอน', 'London', 'ลอนดอน'],
      ['มอสโก', 'Moscow', 'มอสโก'],
      ['มอสโคว์', 'Moscow', 'มอสโก'],
      ['โอซาก้า', 'Osaka', 'โอซากะ'],
      ['ซานฟรานซิสโก', 'San Francisco', 'แซนแฟรนซิสโก'],
      ['กือยิว', 'Kyiv', 'เคียฟ'],
      ['เท็กซัส', 'Texas', 'รัฐเทกซัส'],
    ])
      expect([q, (await first(q)).label, displayLabel(await first(q))]).toEqual([q, label, shown])
    expect(read(await first('ลอนดอน'))).toBe('ลอนดอน · อังกฤษ, สหราชอาณาจักร')
    // A name without the class noun Thai writes before it finds the region, the sea, the island.
    for (const [q, label] of [['แคลิฟอร์เนีย', 'California'], ['รัฐแคลิฟอร์เนีย', 'California'], ['เมดิเตอร์เรเนียน', 'Mediterranean Sea'], ['อันดามัน', 'Andaman Sea'], ['ฉนวนกาซา', 'Gaza Strip']])
      expect([q, (await first(q)).label]).toEqual([q, label])
    // Under a Thai label, a part of the where line the table cannot name is left out rather than shown in Latin letters
    // (the list files Venice under Veneto, which the table does not name).
    expect([(await first('เวนิส')).sublabel, read(await first('เวนิส'))]).toEqual(['Veneto, Italy', 'เวนิส · อิตาลี'])
    // Everyday names and a former one: search only.
    for (const [q, shown] of [['โคราช', 'นครราชสีมา'], ['สมุย', 'เกาะสมุย'], ['สนามบินสุวรรณภูมิ', 'ท่าอากาศยานสุวรรณภูมิ'], ['ไซ่ง่อน', 'นครโฮจิมินห์']])
      expect([q, displayLabel(await first(q))]).toEqual([q, shown])
    // The war zones and Crimea, and Cambodia's Preah Vihear province by today's common Thai name, in Cambodia.
    expect([read(await first('เวสต์แบงก์')), read(await first('ไครเมีย')), read(await first('พระวิหาร'))]).toEqual([
      'เวสต์แบงก์ · ดินแดนปาเลสไตน์',
      'ไครเมีย · ยูเครน',
      'จังหวัดพระวิหาร · กัมพูชา',
    ])
    // A country by the browser's name, and by the one Thai speakers type.
    expect(await first('ญี่ปุ่น')).toMatchObject({ label: 'Japan', countryCode: 'jp' })
    expect(await first('พม่า')).toMatchObject({ countryCode: 'mm' })
  })

  it('in Hungarian: its names next door with today’s country, typed with or without accents (hu.md §8.4)', async () => {
    const files = serveFiles()
    const first = async (q: string) => (await searchPlaces(q))[0]
    const read = (p: Place) => `${displayLabel(p)} · ${displaySublabel(p) ?? ''}`
    await as('hu', huNames)
    // A neighbour's town by its Hungarian name, under today's region and country.
    for (const q of ['Kolozsvár', 'Kolozsvar', 'kolozsvár']) expect([q, read(await first(q))]).toEqual([q, 'Kolozsvár · Kolozs megye, Románia'])
    expect(read(await first('Csíkszereda'))).toBe('Csíkszereda · Hargita megye, Románia')
    expect(read(await first('Dunaszerdahely'))).toBe('Dunaszerdahely · Nagyszombati kerület, Szlovákia')
    expect(read(await first('Pozsony'))).toBe('Pozsony · Szlovákia') // the list files the capital under no region
    expect(read(await first('Beregszász'))).toBe('Beregszász · Kárpátalja, Ukrajna')
    expect(read(await first('Kismarton'))).toBe('Kismarton · Burgenland, Ausztria')
    expect(read(await first('Eszék'))).toBe('Eszék · Horvátország')
    expect(read(await first('Ungvár'))).toBe('Ungvár · Kárpátalja, Ukrajna')
    expect(read(await first('Szabadka'))).toBe('Szabadka · Vajdaság, Szerbia')
    // With or without accents: a name of the table, and a town at home the table has no entry for.
    for (const q of ['Bécs', 'Becs']) expect([q, (await first(q)).label, displayLabel(await first(q))]).toEqual([q, 'Vienna', 'Bécs'])
    for (const q of ['Győr', 'Gyor']) expect([q, read(await first(q))]).toEqual([q, 'Győr · Magyarország'])
    for (const q of ['Hévíz', 'Heviz']) expect([q, read(await first(q))]).toEqual([q, 'Hévíz · Zala vármegye, Magyarország'])
    for (const [q, label] of [['Párizs', 'Paris'], ['Parizs', 'Paris'], ['Fekete-tenger', 'Black Sea'], ['Balaton', 'Balaton Lake']])
      expect([q, (await first(q)).label]).toEqual([q, label])
    // A name at home and abroad: the town on Lake Velence first, then Venice by the same name.
    expect((await searchPlaces('Velence')).slice(0, 2).map((p) => [p.label, p.countryCode, displayLabel(p)])).toEqual([
      ['Velence', 'hu', 'Velence'],
      ['Venice', 'it', 'Velence'],
    ])
    // Search names find the place and are never shown: Kijiv and the data's Kyiv for Kijev, an old name for Wrocław.
    for (const q of ['Kijiv', 'Kyiv', 'Kijev']) expect([q, (await first(q)).label, displayLabel(await first(q))]).toEqual([q, 'Kyiv', 'Kijev'])
    const wroclaw = await first('Boroszló')
    expect([wroclaw.label, displayLabel(wroclaw)]).toEqual(['Wrocław', 'Wrocław'])
    expect(displayLabel(await first('Fiume'))).toBe('Rijeka')
    // A county by its official name, and by megye, its name until 2023 (search only).
    for (const q of ['Pest vármegye', 'Pest megye', 'pest megye']) expect([q, read(await first(q))]).toEqual([q, 'Pest vármegye · Magyarország'])
    // The name both towns go by finds the one at home first; the Slovak one by its everyday name too.
    expect(await first('Komárom')).toMatchObject({ label: 'Komárom', countryCode: 'hu' })
    expect(read(await first('Révkomárom'))).toBe('Komárom · Nyitrai kerület, Szlovákia')
    // The United States is USA in a where line (hu.md §8.3), and found by it.
    expect(read(await first('Central Park'))).toBe('Central Park · New York, USA')
    setBundleForTests('hu', { exonyms: { ...huExonyms, names: huNames, load: undefined } })
    await ensureExonyms()
    expect(await first('USA')).toMatchObject({ label: 'United States', countryCode: 'us' })
    expect(await first('Fehéroroszország')).toMatchObject({ label: 'Belarus', countryCode: 'by' })
    expect(files.network()).toEqual([])
  })

  it('shows one row of those that read alike in one country, the best-ranked', async () => {
    serveFiles()
    const read = (ps: Place[]) => ps.map((p) => `${displayLabel(p)} · ${displaySublabel(p) ?? ''}`)
    // The city and two villages of that name in its oblast; the capital and a hamlet; the country and its region.
    await as('uk', ukNames)
    const zaporizhzhia = await searchPlaces('Запоріжжя')
    expect([read(zaporizhzhia), zaporizhzhia[0].lat]).toEqual([['Запоріжжя · Запорізька область, Україна'], 47.852])
    await as('ru', ruNames)
    expect(read(await searchPlaces('Запорожье'))).toEqual(['Запорожье · Запорожская область, Украина'])
    await as('vi')
    expect((await searchPlaces('Hà Nội')).map((p) => [p.label, p.lat])).toEqual([['Hanoi', 21.024]])
    expect((await searchPlaces('Đài Loan')).map((p) => [displayLabel(p), p.kind])).toEqual([['Đài Loan', undefined]])
    // A country and its capital that read alike are two places, both shown.
    await as('ru', ruNames)
    const djibouti = await searchPlaces('Джибути')
    const rows = djibouti.map((p) => [displayLabel(p), p.lat.toFixed(1)]).sort()
    expect(rows).toEqual([['Джибути', '11.6'], ['Джибути', '11.8']])
    // English shows each row as it came.
    setBundleForTests('en', null)
    expect(read(await searchPlaces('Zaporizhzhya'))).toEqual(Array(3).fill('Zaporizhzhya · Zaporizhzhia, Ukraine'))
  })

  it('counts the places found, not the rows shown, before it asks the network', async () => {
    // The city and its two namesake villages are three places offline, enough as in English, shown as one row.
    const files = serveFiles()
    const typing = (word: string) => Array.from({ length: word.length - 1 }, (_, i) => word.slice(0, i + 2))
    await as('uk', ukNames)
    for (const q of typing('Запоріжжя')) await searchPlaces(q)
    expect((await searchPlaces('Запоріж')).map((p) => displayLabel(p))).toEqual(['Запоріжжя'])
    await as('ru', ruNames)
    for (const q of typing('Запорожье')) await searchPlaces(q)
    const zaporozhye = (await searchPlaces('Запорож')).map((p) => displayLabel(p))
    expect(zaporozhye.sort()).toEqual(['Запорожская область', 'Запорожье'])
    await as('vi')
    for (const q of ['Đài L', 'Đài Lo']) await searchPlaces(q)
    expect(files.network()).toEqual([])
  })

  it('keeps rows that read otherwise: a city whose where line repeats its name, a namesake abroad', async () => {
    const geocoder = (name: string, admin1: string, cc: string, country: string, lat: number, ADM1 = false) => ({
      name,
      latitude: lat,
      longitude: 30,
      country_code: cc,
      country,
      admin1,
      population: 1000,
      ...(ADM1 ? { feature_code: 'ADM1' } : {}),
    })
    vi.stubGlobal('fetch', async (input: string) => {
      const url = String(input)
      const file = url.startsWith('/places/') ? FILES[`/public${url}`] : undefined
      if (url.startsWith('/places/')) return file ? new Response(await file()) : new Response('', { status: 404 })
      if (!url.startsWith(OPEN_METEO_GEOCODE)) return Response.json({ features: [] })
      return Response.json({
        results: [
          geocoder('Qwertyburg', 'Qwertyburg Krai', 'RU', 'Russia', 50),
          geocoder('Qwertyburg Krai', '', 'RU', 'Russia', 51, true),
          geocoder('Qwertyburg', 'Tver Oblast', 'RU', 'Russia', 52),
          geocoder('Qwertyburg', 'Tver Oblast', 'RU', 'Russia', 54),
          geocoder('Qwertyburg', 'Tver Oblast', 'BY', 'Belarus', 56),
        ],
      })
    })
    // A city and its region named alike, as Санкт-Петербург is; two towns alike in one oblast; one in another country.
    const table = 'RU:Qwertyburg=Квертиград;*Qwertyburg Krai=Квертиград;*Tver Oblast=Тверская область'
    await as('ru', `${table}|BY:Qwertyburg=Квертиград`)
    const read = (ps: Place[]) => ps.map((p) => `${displayLabel(p)} · ${displaySublabel(p) ?? ''}`)
    expect(read(await searchPlaces('Qwertyburg'))).toEqual([
      'Квертиград · Квертиград, Россия',
      'Квертиград · Россия',
      'Квертиград · Тверская область, Россия',
      'Квертиград · Tver Oblast, Беларусь',
    ])
  })

  it('keeps the country where a region ranked above it reads alike', async () => {
    // No offline list (its files will not load): the geocoder's region, then its country 50 km off, both Đài Loan.
    const taiwan = (feature_code: string, population: number, latitude: number) =>
      ({ name: 'Taiwan', latitude, longitude: 121, country_code: 'TW', country: 'Taiwan', feature_code, population })
    const results = [taiwan('ADM1', 2, 24), taiwan('PCLI', 1, 23.5)]
    vi.stubGlobal('fetch', async (input: string) =>
      String(input).startsWith(OPEN_METEO_GEOCODE) ? Response.json({ results }) : new Response('', { status: 404 }),
    )
    // Fresh modules: the files earlier tests read stay in memory, and the list knows Taiwan.
    vi.resetModules()
    const runtime = await import('@/i18n/runtime')
    const geocode = await import('./geocode')
    runtime.setBundleForTests('vi', { exonyms: (await import('@/i18n/vi/exonyms')).default })
    await (await import('./exonyms')).ensureExonyms()
    const rows = await geocode.searchPlaces('Taiwan')
    expect(rows.map((p) => [geocode.displayLabel(p), p.kind])).toEqual([['Đài Loan', undefined]])
    runtime.setBundleForTests('en', null)
  })

  it('finds a country the list names otherwise by the browser’s name for it, offline and first', async () => {
    const files = serveFiles()
    const first = async (q: string) => (await searchPlaces(q))[0]
    const palestine = { label: 'Palestinian Territory', countryCode: 'ps' }
    // The list says Palestinian Territory (GeoNames), the browser Palestine or Palestinian Territories (CLDR).
    const asks: [keyof typeof HOME, string, string[]][] = [
      ['ru', ruNames, ['Палестина', 'Палестинские территории']],
      ['uk', ukNames, ['Палестина']],
      ['it', itNames, ['Palestina']],
      ['hu', huNames, ['Palesztina', 'Palesztin Autonómia']],
      ['de', deNames, ['Palästina', 'Palästinensische Autonomiegebiete']],
    ]
    for (const [lang, names, qs] of asks) {
      await as(lang, names)
      for (const q of qs) expect([lang, q, await first(q)]).toMatchObject([lang, q, palestine])
    }
    // And in a file of its own name, not the browser's: The Netherlands, Ivory Coast, Democratic Republic of the Congo.
    await as('de', deNames)
    expect(await first('Niederlande')).toMatchObject({ label: 'The Netherlands', countryCode: 'nl' })
    expect(await first('Türkei')).toMatchObject({ label: 'Turkey', countryCode: 'tr' })
    await as('vi')
    expect(await first('Thành Vatican')).toMatchObject({ countryCode: 'va' })
    expect(await first('Hà Lan')).toMatchObject({ label: 'The Netherlands', countryCode: 'nl' })
    expect(await first('Thổ Nhĩ Kỳ')).toMatchObject({ label: 'Turkey', countryCode: 'tr' })
    await as('ru', ruNames)
    expect(await first('Кот-д’Ивуар')).toMatchObject({ label: 'Ivory Coast', countryCode: 'ci' })
    const congo = { label: 'Democratic Republic of the Congo', countryCode: 'cd' }
    expect(await first('Конго - Киншаса')).toMatchObject(congo)
    expect(await first('Мьянма (Бирма)')).toMatchObject({ label: 'Myanmar', countryCode: 'mm' })
    // A code the browser reads as another's (CS, Serbia and Montenegro, as Serbia) is not that country.
    expect((await searchPlaces('Сербия')).map((p) => p.label)).toEqual(['Serbia'])
    expect(files.network()).toEqual([])
  })

  it('names a country the list names otherwise as its where line does, and as it came in English', async () => {
    serveFiles()
    const first = async (q: string) => (await searchPlaces(q))[0]
    await as('de', deNames)
    const typed = await first('Palestinian')
    expect([typed.label, displayLabel(typed)]).toEqual(['Palestinian Territory', 'Palästinensische Autonomiegebiete'])
    for (const q of ['Niederlande', 'Türkei', 'Côte d’Ivoire']) expect(displayLabel(await first(q))).toBe(q)
    await as('ru', ruNames)
    expect(displayLabel(await first('Палестина'))).toBe(shownCountryName('PS', 'ru'))
    for (const q of ['Турция', 'Кот-д’Ивуар', 'Нидерланды']) expect(displayLabel(await first(q))).toBe(q)
    await as('vi')
    for (const q of ['Hà Lan', 'Thổ Nhĩ Kỳ']) expect(displayLabel(await first(q))).toBe(q)
    setBundleForTests('en', null)
    expect(displayLabel(await first('Palestin'))).toBe('Palestinian Territory')
  })

  it('names a country as the list does before its file is read, and the same after', async () => {
    // Open-Meteo names a country as GeoNames does, so as the list does (Ivory Coast), whatever list files were read.
    vi.stubGlobal('fetch', async (input: string) => {
      const file = FILES[`/public${String(input)}`]
      return file ? new Response(await file()) : Response.json({ results: [], features: [] })
    })
    // Fresh modules: the files earlier tests read stay in memory.
    vi.resetModules()
    const runtime = await import('@/i18n/runtime')
    const geocode = await import('./geocode')
    const { shownCountryName } = await import('./localPlaces')
    runtime.setBundleForTests('ru', { exonyms: { names: ruNames, countries: true } })
    await (await import('./exonyms')).ensureExonyms()
    const geocoded = { label: 'Ivory Coast', countryCode: 'ci' }
    const shown = geocode.displayLabel(geocoded)
    // The list's file for it, with its country row.
    expect((await geocode.searchPlaces('Ivory Coast'))[0]).toMatchObject(geocoded)
    expect([shown, geocode.displayLabel(geocoded)]).toEqual(Array(2).fill(shownCountryName('CI', 'ru')))
    runtime.setBundleForTests('en', null)
  })

  it('knows the list’s own name for each country it names otherwise than the browser', () => {
    const dir = fileURLToPath(new URL(`../../public/places/${PLACES_VERSION}/s/`, import.meta.url))
    const rows = fs
      .readdirSync(dir)
      .flatMap((f) => parsePlaces(fs.readFileSync(`${dir}${f}`, 'utf8')))
      .filter((r) => r.kind === 'c' && new Intl.Locale(`und-${r.cc}`).region === r.cc)
    expect(rows.length).toBeGreaterThan(240)
    for (const r of rows) {
      const browser = [countryName(r.cc), shownCountryName(r.cc, 'en')].map(englishCountryKey)
      const listed = placeKey(LIST_COUNTRY_NAMES[r.cc] ?? '')
      expect([r.cc, browser.includes(r.key) || listed === r.key]).toEqual([r.cc, true])
    }
    for (const [cc, name] of Object.entries(LIST_COUNTRY_NAMES))
      expect([cc, rows.find((r) => r.cc === cc)?.key]).toEqual([cc, placeKey(name)])
  })

  it('finds a German or Italian exonym, and a country by the browser’s name for it', async () => {
    serveFiles()
    await as('de', deNames)
    expect((await searchPlaces('München'))[0]).toMatchObject({ label: 'Munich', countryCode: 'de' })
    expect((await searchPlaces('Mailand'))[0]).toMatchObject({ label: 'Milan', countryCode: 'it' })
    const germany = (await searchPlaces('Deutschland'))[0]
    expect(germany).toMatchObject({ label: 'Germany', countryCode: 'de' })
    expect(displayLabel(germany)).toBe('Deutschland')
  })
})
