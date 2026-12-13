/**
 * The language menu's order (LanguageSwitcher.tsx ORDER): every language once, so none is missing from the menu or
 * listed twice when a locale is added or retired, English first, and the two Chinese side by side wherever the counts
 * would put them.
 */
import { describe, expect, it } from 'vitest'
import { LOCALES } from '@shared/i18n/locales'
import { ORDER } from './LanguageSwitcher'

describe('the language menu’s order', () => {
  it('lists every language of the app exactly once', () => {
    expect([...ORDER].sort()).toEqual([...LOCALES].sort())
  })

  it('opens with English and keeps Simplified and Traditional Chinese together', () => {
    expect(ORDER[0]).toBe('en')
    expect(ORDER.indexOf('zh-Hant') - ORDER.indexOf('zh-Hans')).toBe(1)
  })
})
