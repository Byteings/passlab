import { describe, expect, it } from 'vitest'
import { passphraseEntropyBits } from './entropy'
import {
  DEFAULT_PASSPHRASE,
  generatePassphrase,
  MAX_WORDS,
  MIN_WORDS,
  passphraseEntropy,
} from './passphrase'
import { WORD_LIST, WORD_LIST_SIZE } from './wordlist'

describe('word list', () => {
  it('is de-duplicated', () => {
    expect(new Set(WORD_LIST).size).toBe(WORD_LIST_SIZE)
  })

  it('is large enough for meaningful passphrases', () => {
    expect(WORD_LIST_SIZE).toBeGreaterThanOrEqual(256)
  })

  it('contains only simple lower-case words', () => {
    for (const word of WORD_LIST) {
      expect(word).toMatch(/^[a-z]{3,8}$/)
    }
  })
})

describe('generatePassphrase', () => {
  it('returns the requested number of words', () => {
    for (const wordCount of [MIN_WORDS, 5, MAX_WORDS]) {
      const passphrase = generatePassphrase({ wordCount, separator: '-' })
      expect(passphrase.split('-')).toHaveLength(wordCount)
    }
  })

  it('uses only words from the embedded list', () => {
    const passphrase = generatePassphrase({ wordCount: 6, separator: ' ' })
    for (const word of passphrase.split(' ')) {
      expect(WORD_LIST).toContain(word)
    }
  })

  it('honours a custom separator', () => {
    const passphrase = generatePassphrase({ wordCount: 4, separator: '.' })
    expect(passphrase.split('.')).toHaveLength(4)
    expect(passphrase).not.toContain('-')
  })

  it('rejects word counts outside 3–12', () => {
    expect(() => generatePassphrase({ wordCount: 2, separator: '-' })).toThrow(/3–12/)
    expect(() => generatePassphrase({ wordCount: 13, separator: '-' })).toThrow(/3–12/)
  })

  it('produces different passphrases over repeated calls', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 200; i++) seen.add(generatePassphrase(DEFAULT_PASSPHRASE))
    expect(seen.size).toBe(200)
  })
})

describe('passphraseEntropy', () => {
  it('is words × log2(list size)', () => {
    const expected = passphraseEntropyBits(WORD_LIST_SIZE, 5)
    expect(passphraseEntropy({ wordCount: 5, separator: '-' })).toBeCloseTo(expected, 10)
  })

  it('grows linearly with word count', () => {
    const five = passphraseEntropy({ wordCount: 5, separator: '-' })
    const ten = passphraseEntropy({ wordCount: 10, separator: '-' })
    expect(ten).toBeCloseTo(five * 2, 6)
  })
})
