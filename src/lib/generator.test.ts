import { describe, expect, it } from 'vitest'
import { buildPool, LOOK_ALIKES, LOWERCASE, NUMBERS, SYMBOLS, UPPERCASE } from './charsets'
import {
  DEFAULT_OPTIONS,
  generatePassword,
  MAX_LENGTH,
  MIN_LENGTH,
  passwordEntropyBits,
  type GeneratorOptions,
} from './generator'
import { randomInt } from './random'

const ALL_SETS: GeneratorOptions = {
  length: 32,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
  excludeLookAlikes: false,
}

describe('generatePassword length', () => {
  it.each([MIN_LENGTH, 12, 20, 64, MAX_LENGTH])('returns exactly %i characters', (length) => {
    const password = generatePassword({ ...ALL_SETS, length })
    expect(password).toHaveLength(length)
  })

  it('rejects lengths outside 8–128', () => {
    expect(() => generatePassword({ ...ALL_SETS, length: 7 })).toThrow(/between 8 and 128/)
    expect(() => generatePassword({ ...ALL_SETS, length: 129 })).toThrow(/between 8 and 128/)
  })

  it('rejects a configuration with no character sets enabled', () => {
    expect(() =>
      generatePassword({
        length: 16,
        uppercase: false,
        lowercase: false,
        numbers: false,
        symbols: false,
        excludeLookAlikes: false,
      }),
    ).toThrow(/at least one character set/)
  })
})

describe('generatePassword charset rules', () => {
  it('always includes at least one character from each enabled set', () => {
    // Run many times: the guarantee must hold on every single output.
    for (let i = 0; i < 300; i++) {
      const password = generatePassword({ ...ALL_SETS, length: 8 })
      expect(password).toMatch(/[A-Z]/)
      expect(password).toMatch(/[a-z]/)
      expect(password).toMatch(/[0-9]/)
      expect(password).toMatch(/[^A-Za-z0-9]/)
    }
  })

  it('never emits characters from a disabled set', () => {
    for (let i = 0; i < 200; i++) {
      const password = generatePassword({
        ...ALL_SETS,
        length: 24,
        uppercase: false,
        symbols: false,
      })
      expect(password).toMatch(/^[a-z0-9]+$/)
    }
  })

  it('only uses lowercase when that is the only enabled set', () => {
    const password = generatePassword({
      length: 40,
      uppercase: false,
      lowercase: true,
      numbers: false,
      symbols: false,
      excludeLookAlikes: false,
    })
    expect(password).toMatch(new RegExp(`^[${LOWERCASE}]+$`))
  })
})

describe('generatePassword look-alike exclusion', () => {
  it('excludes 0 O 1 l I when the option is on', () => {
    for (let i = 0; i < 300; i++) {
      const password = generatePassword({ ...ALL_SETS, excludeLookAlikes: true })
      for (const bad of LOOK_ALIKES) {
        expect(password).not.toContain(bad)
      }
    }
  })

  it('keeps the remaining characters of each set', () => {
    const pool = buildPool({ ...ALL_SETS, excludeLookAlikes: true })
    expect(pool).not.toContain('0')
    expect(pool).not.toContain('1')
    // Numbers 2–9 must survive, so removing look-alikes never empties the set.
    expect(pool).toContain('2')
    expect(pool).toContain('9')
    expect([...pool].filter((c) => NUMBERS.includes(c))).toHaveLength(8)
  })

  it('includes look-alikes when the option is off', () => {
    const pool = buildPool(ALL_SETS)
    expect(pool).toContain('0')
    expect(pool).toContain('1')
    expect(pool).toContain('O')
    expect(pool).toContain('I')
    expect(pool).toContain('l')
  })

  it('covers every character of every enabled set over many runs', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 4000; i++) {
      for (const c of generatePassword({ ...ALL_SETS, length: 40 })) seen.add(c)
    }
    const expected = new Set([
      ...UPPERCASE,
      ...LOWERCASE,
      ...NUMBERS,
      ...SYMBOLS,
    ])
    expect(seen.size).toBe(expected.size)
  })
})

describe('randomness quality (smoke test)', () => {
  it('randomInt stays within range and is roughly uniform', () => {
    const buckets = 10
    const samples = 100_000
    const counts = new Array<number>(buckets).fill(0)

    for (let i = 0; i < samples; i++) {
      const value = randomInt(buckets)
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(buckets)
      counts[value] = (counts[value] as number) + 1
    }

    const expected = samples / buckets
    // ±5% of the expected count is ~5 standard deviations here, so a correct
    // generator virtually never crosses it and a biased one always will.
    for (const count of counts) {
      expect(Math.abs(count - expected)).toBeLessThan(expected * 0.05)
    }
  })

  it('rejection sampling produces no bias for a modulus that does not divide 2^32', () => {
    // The pool size (86 with every set on) does not divide 2^32, so plain
    // `value % 86` would favour the low values. Check the spread is tight.
    const buckets = buildPool(ALL_SETS).length
    const samples = 100_000
    const counts = new Array<number>(buckets).fill(0)
    for (let i = 0; i < samples; i++) {
      const value = randomInt(buckets)
      counts[value] = (counts[value] as number) + 1
    }

    const expected = samples / buckets
    for (const count of counts) {
      expect(Math.abs(count - expected)).toBeLessThan(expected * 0.1)
    }
  })

  it('one character of each enabled set is guaranteed, which slightly favours small sets', () => {
    // Documented trade-off: the "at least one of each" rule intentionally makes
    // characters in small sets (symbols) a little more likely than uniform.
    const counts = new Map<string, number>()
    for (let i = 0; i < 2000; i++) {
      const password = generatePassword({ ...ALL_SETS, length: 32 })
      for (const c of password) counts.set(c, (counts.get(c) ?? 0) + 1)
    }
    // Every character in the pool must still appear at all.
    expect(counts.size).toBe(buildPool(ALL_SETS).length)
  })

  it('never repeats the same password twice in a row at full length', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 500; i++) {
      const password = generatePassword(ALL_SETS)
      expect(seen.has(password)).toBe(false)
      seen.add(password)
    }
  })
})

describe('passwordEntropyBits', () => {
  it('is length × log2(pool size)', () => {
    const poolSize = buildPool(DEFAULT_OPTIONS).length
    const expected = Math.log2(poolSize) * DEFAULT_OPTIONS.length
    expect(passwordEntropyBits(DEFAULT_OPTIONS)).toBeCloseTo(expected, 10)
  })

  it('grows with length and shrinks when sets are removed', () => {
    const short = passwordEntropyBits({ ...ALL_SETS, length: 16 })
    const long = passwordEntropyBits({ ...ALL_SETS, length: 32 })
    const narrow = passwordEntropyBits({ ...ALL_SETS, length: 16, symbols: false })

    expect(long).toBeGreaterThan(short)
    expect(narrow).toBeLessThan(short)
  })

  it('is zero when nothing can be drawn', () => {
    expect(
      passwordEntropyBits({
        length: 16,
        uppercase: false,
        lowercase: false,
        numbers: false,
        symbols: false,
        excludeLookAlikes: false,
      }),
    ).toBe(0)
  })
})
