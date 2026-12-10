import { describe, expect, it } from 'vitest'
import { publisherName } from './publisherName'

describe('publisherName', () => {
  it('drops the section after a spaced dash', () => {
    expect(publisherName('Le Figaro – Actualités')).toBe('Le Figaro')
    expect(publisherName('franceinfo - Économie')).toBe('franceinfo')
    expect(publisherName('AlloCiné · Actualités')).toBe('AlloCiné')
  })

  it('keeps names without a section, hyphenated ones included', () => {
    expect(publisherName('Le Journal Tech')).toBe('Le Journal Tech')
    expect(publisherName('Sud-Ouest')).toBe('Sud-Ouest')
  })
})
