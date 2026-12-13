/**
 * The share card in Thai: measured by its own cuts' advances, so a headline's size is one its phrases fit at.
 *
 * Why its own tests: Thai is the one language of the card whose width is not a count of letters (its vowel signs
 * above and below a letter and its tone marks take no room), whose lines no renderer but a browser can break (it
 * writes no spaces between words), and whose marks stack above and below the line, so its leading is its own.
 */
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import type { ReactElement } from 'react'
import satori, { init } from 'satori/standalone'
import { beforeAll, describe, expect, it } from 'vitest'
import '@shared/i18n/card/server'
import { defaultCard, shareCard } from './card.js'
import { subEm, textEm, textPx, unbreakable, widestPiecePx } from '@shared/card/cardMeasure'
import {
  CARD_FS,
  HEAD,
  HEAD_THAI,
  PANEL,
  buildCardSpec,
  buildSummarySpec,
  cardTracked,
  headByPhrase,
  headLeading,
  headTracking,
  headlineSizeThai,
  thaiPieces,
  type SummaryInput,
} from '@shared/card/cardSpec'
import { cardFonts } from './fonts.js'
import { textOf } from './h.js'
import { LOCALES } from '@shared/i18n/locales'
import { accent } from '@shared/i18n/parts'
import { cardInputFromShare, cardLocale, shareFromParams } from './share.js'

beforeAll(async () => {
  await init(await readFile(createRequire(import.meta.url).resolve('satori/yoga.wasm')))
})

describe('Thai on the card: widths', () => {
  it('counts a mark above or below a letter, and a tone mark, as no width', () => {
    for (const role of ['display', 'serif'] as const) {
      // ท + sara ii + mai ek is as wide as ท alone; ก + sara uu + mai tho as ก
      expect(textEm('ที่', role, 'th')).toBe(textEm('ท', role, 'th'))
      expect(textEm('กู้', role, 'th')).toBe(textEm('ก', role, 'th'))
      // sara am is a letter's width of its own
      expect(textEm('น้ำ', role, 'th')).toBeGreaterThan(textEm('น', role, 'th') + 0.2)
    }
    expect(subEm('ที่')).toBe(subEm('ท'))
  })

  it('measures a Thai word in the role’s cut: the condensed display narrower than the sans, to the faces’ numbers', () => {
    // HarfBuzz sets «กรุงเทพมหานคร» 5.78 em wide in the display's cut (wdth 75) and 6.55 em in the sans (wdth 100)
    expect(textEm('กรุงเทพมหานคร', 'display', 'th')).toBeCloseTo(5.78, 2)
    expect(subEm('กรุงเทพมหานคร')).toBeCloseTo(6.55, 2)
    // the same on any card: a Thai place under an English headline is drawn in the same cuts
    expect(textEm('กรุงเทพมหานคร', 'serif', 'en')).toBe(textEm('กรุงเทพมหานคร', 'serif', 'th'))
  })

  it('never tracks Thai, and keeps a run of it whole', () => {
    expect(textPx('เชียงใหม่', 'display', 84, -0.02, 'en')).toBe(textEm('เชียงใหม่', 'display', 'en') * 84)
    expect(unbreakable('ดาวเทียม 256 ดวง เฝ้ามองคุณ')).toEqual(['ดาวเทียม', '256', 'ดวง', 'เฝ้ามองคุณ'])
    expect(widestPiecePx('ดาวเทียม 256 ดวง', 'display', 84, 0, 'th')).toBe(textPx('ดาวเทียม', 'display', 84, 0, 'th'))
  })

  it('measures the Latin and digits of a Thai line in the brand faces, as an English card’s', () => {
    expect(textEm('Sentinel-2C', 'display', 'th')).toBe(textEm('Sentinel-2C', 'display', 'en'))
    expect(textEm('ดาวเทียม 256 ดวง', 'display', 'th')).toBeCloseTo(textEm('ดาวเทียม', 'display', 'th') + textEm(' 256 ', 'display', 'en') + textEm('ดวง', 'display', 'th'), 2)
  })
})

const week = (placeLabel: string): SummaryInput => ({
  placeLabel,
  lat: 13.75,
  lon: 100.5,
  satellites: 256,
  counts: { imaged: 31, likely: 220, could: 1544, overhead: 66 },
  windowEnd: Date.UTC(2026, 10, 3, 4),
  timeZone: 'Asia/Bangkok',
  host: '',
})

describe('Thai on the card: the headline', () => {
  const SUB = 'มีภาพ 31 ภาพที่เผยแพร่สู่สาธารณะ'

  it('is set by phrase at Thai’s leading, untracked, in Thai only', () => {
    const spec = buildSummarySpec(week('กรุงเทพมหานคร'), 'th')
    expect(spec.thai).toBe(true)
    expect('cjk' in spec).toBe(false)
    expect(headByPhrase(spec)).toBe(true)
    expect(headLeading(spec)).toBe(HEAD_THAI)
    expect(headTracking('th')).toEqual({ lead: 0, place: 0 })
    expect(LOCALES.filter((l) => !cardTracked(l))).toEqual(['th'])
    for (const l of ['en', 'ja', 'vi', 'ar'] as const) expect('thai' in buildSummarySpec(week('Waterloo'), l)).toBe(false)
    // a line's lower vowel (0.27 em under the baseline) clears the stacked marks of the line below (1.02 em over its own)
    expect(HEAD_THAI.leadLH).toBeGreaterThanOrEqual(1.29)
    expect(HEAD_THAI.placeLH).toBeGreaterThanOrEqual(1.35)
  })

  it('fits every phrase on one line, the place on two at most, and the block in its band', () => {
    const head = ['ในสัปดาห์นี้', 'ดาวเทียม 256 ดวง', 'เฝ้ามอง', accent('กรุงเทพมหานคร')]
    const S = headlineSizeThai(head, SUB)
    for (const t of head.slice(0, 3) as string[]) expect(textPx(t, 'display', S, 0, 'th')).toBeLessThanOrEqual(PANEL.w)
    expect(textPx('กรุงเทพมหานคร', 'serif', S * HEAD.placeScale, 0, 'th')).toBeLessThanOrEqual(PANEL.w)
    const height = 3 * S * HEAD_THAI.leadLH + S * HEAD.placeScale * (HEAD_THAI.placeLH + 3 * HEAD.placeGap) + HEAD.subGap + CARD_FS.sub * HEAD.subLH
    expect(height).toBeLessThanOrEqual(PANEL.headBottom - PANEL.headTop)
    expect(S).toBeGreaterThanOrEqual(52)
  })

  it('is as large as the Latin headline when everything is short, and smaller for a long phrase, name or place', () => {
    expect(headlineSizeThai(['ดาวเทียม 7 ดวง', 'เฝ้ามอง', accent('ตาก')])).toBe(84)
    const long = headlineSizeThai(['ไม่มีดาวเทียมที่เราติดตามดวงใดเลย', 'เฝ้ามอง', accent('ตาก')])
    expect(long).toBeLessThan(84)
    expect(textPx('ไม่มีดาวเทียมที่เราติดตามดวงใดเลย', 'display', long, 0, 'th')).toBeLessThanOrEqual(PANEL.w)
    // a satellite's name in capitals is measured in the brand face it is drawn in
    const named = headlineSizeThai(['HYPERSPECTRAL-2 PROTOMETHEE', 'ผ่านเหนือ', accent('ตาก')])
    expect(textPx('HYPERSPECTRAL-2 PROTOMETHEE', 'display', named, 0, 'th')).toBeLessThanOrEqual(PANEL.w)
    // a place no line holds steps the size down until its longest word fits
    const place = headlineSizeThai(['ดาวเทียม 7 ดวง', 'เฝ้ามอง', accent('กรุงเทพมหานครอมรรัตนโกสินทร์')])
    expect(textPx('กรุงเทพมหานครอมรรัตนโกสินทร์', 'serif', place * HEAD.placeScale, 0, 'th')).toBeLessThanOrEqual(PANEL.w)
  })
})

describe('Thai on the card: where satori may break a line', () => {
  it('cuts a run of Thai into words, and leaves text with no Thai to satori', () => {
    expect(thaiPieces('31 images were made public.')).toBeNull()
    expect(thaiPieces('東京都')).toBeNull()
    const pieces = thaiPieces('มีภาพ 31 ภาพที่เผยแพร่สู่สาธารณะ')!
    expect(pieces.length).toBeGreaterThan(4)
    // the words, and where the spaces were: the text itself, put back together
    expect(pieces.map((p) => (p.spaced ? ' ' : '') + p.text).join('')).toBe('มีภาพ 31 ภาพที่เผยแพร่สู่สาธารณะ')
    expect(pieces.filter((p) => p.spaced).map((p) => p.text)).toEqual(['31', 'ภาพ'])
    expect(pieces[0].spaced).toBe(false)
  })

  it('never starts a piece with a mark, the repetition sign or the abbreviation sign, nor parts a no-break space’s words', () => {
    for (const text of ['ที่นี่ น้ำ ปี้ กู้ ฏิ ฐู ญี่ปุ่น', 'กรุงเทพฯ และเมืองต่างๆ ที่อยู่ใกล้ๆ', 'เชียงใหม่ ประเทศไทย']) {
      const pieces = thaiPieces(text)!
      for (const p of pieces) expect(p.text).not.toMatch(/^[\p{M}\u0e2f\u0e46]/u)
      expect(pieces.map((p) => (p.spaced ? ' ' : '') + p.text).join('')).toBe(text)
    }
    const tied = thaiPieces('ดาวเทียม\u00a0256\u00a0ดวงเฝ้ามอง')!
    expect(tied[0].text).toContain('256\u00a0ดวง')
    // a Thai place on a card in another language, beside its Latin
    expect(thaiPieces('Wat Arun (วัดอรุณ)')!.map((p) => p.text).join('|')).toMatch(/^Wat\|Arun\|\(/)
  })
})

/** satori's SVG of a card in its own fonts; a glyph it has to ask the fallback loader for fails the test. */
async function svg(element: ReactElement, locale: 'th' | 'en'): Promise<string> {
  const asked: string[] = []
  const out = await satori(element, {
    width: 1200,
    height: 630,
    fonts: await cardFonts(locale, textOf(element)),
    loadAdditionalAsset: async (code, text) => {
      asked.push(`${code}: ${text}`)
      return []
    },
  })
  expect(asked).toEqual([])
  return out
}

/** Every style object of an element tree. */
function styles(node: unknown, out: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(node)) node.forEach((n) => styles(n, out))
  else if (node && typeof node === 'object' && 'props' in node) {
    const { style, children } = (node as ReactElement<{ style?: Record<string, unknown>; children?: unknown }>).props
    if (style) out.push(style)
    styles(children, out)
  }
  return out
}

describe('Thai on the card: the server’s card', () => {
  const pass = (place: string) =>
    shareFromParams(new URLSearchParams(`place=${encodeURIComponent(place)}&lat=13.75&lon=100.5&sat=Sentinel-2C&norad=60989&verdict=could&t=1793549661025&alt=794.9&off=5.26&dist=73&az=104&hdg=195`))!

  it('is drawn in Thai: a Thai link’s card is its own, not the English one', () => {
    expect(cardLocale('th')).toBe('th')
    expect(cardLocale('ar')).toBe('en')
  })

  it('draws a Thai card, and a Thai place on an English card, offline and without a fallback font', async () => {
    const th = shareCard({ spec: buildCardSpec(cardInputFromShare(pass('เชียงใหม่ ที่นี่ น้ำ ปี้ กู้ ฏิ ฐู ญี่ปุ่น'), 'www.watched.earth'), 'th'), image: null })
    expect(await svg(th, 'th')).toContain('<svg')
    expect(await svg(defaultCard({ host: 'www.watched.earth', locale: 'th' }), 'th')).toContain('<svg')
    const en = shareCard({ spec: buildCardSpec(cardInputFromShare(pass('กรุงเทพมหานคร'), 'www.watched.earth'), 'en'), image: null })
    expect(await svg(en, 'en')).toContain('<svg')
  })

  it('tracks nothing on a Thai card, and sets the place word by word in a box that wraps', () => {
    const th = shareCard({ spec: buildCardSpec(cardInputFromShare(pass('เชียงใหม่ ที่นี่'), 'www.watched.earth'), 'th'), image: null })
    for (const s of styles(th)) expect(s.letterSpacing ?? 0).toBe(0)
    const wraps = styles(th).filter((s) => s.flexWrap === 'wrap')
    expect(wraps).toHaveLength(1)
    expect(wraps[0].fontStyle).toBe('italic')
    // an English card is set as it always was: tracked, and nothing wraps by the piece
    const en = shareCard({ spec: buildCardSpec(cardInputFromShare(pass('Waterloo'), 'www.watched.earth'), 'en'), image: null })
    expect(styles(en).some((s) => typeof s.letterSpacing === 'number' && s.letterSpacing > 0)).toBe(true)
    expect(styles(en).some((s) => s.flexWrap === 'wrap')).toBe(false)
  })
})
