import { describe, expect, it } from 'vitest'
import { hasTopicColours, topicFieldClass } from './topicField'

describe('topic colours', () => {
  it('gives French slugs the colours of the same topic', () => {
    for (const [french, english] of [
      ['environnement', 'environment'],
      ['sciences', 'science'],
      ['politique', 'politics'],
      ['economie', 'economy'],
      ['sante', 'health'],
    ]) {
      expect(hasTopicColours(french)).toBe(true)
      expect(topicFieldClass(french)).toBe(topicFieldClass(english))
    }
  })

  it('leaves unknown topics neutral', () => {
    expect(hasTopicColours('international')).toBe(false)
    expect(hasTopicColours(undefined)).toBe(false)
    expect(topicFieldClass('international')).toBe(topicFieldClass(undefined))
  })
})
