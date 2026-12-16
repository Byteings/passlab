import { describe, expect, it } from 'vitest'
import { analysePassword } from './strength'
import { generatePassword } from './generator'

describe('analysePassword', () => {
  it('returns null for an empty password so the UI can stay idle', () => {
    expect(analysePassword('')).toBeNull()
  })

  it('scores a known-weak password low and names what it recognised', () => {
    const analysis = analysePassword('password123')
    expect(analysis).not.toBeNull()
    expect(analysis!.score).toBeLessThanOrEqual(1)
    expect(analysis!.patterns.some((entry) => entry.pattern === 'dictionary')).toBe(true)
    expect(analysis!.crackTimes).toHaveLength(3)
    for (const scenario of analysis!.crackTimes) {
      expect(scenario.display.length).toBeGreaterThan(0)
    }
  })

  it('scores a generated 20-character password at the top of the scale', () => {
    const analysis = analysePassword(generatePassword())
    expect(analysis).not.toBeNull()
    expect(analysis!.score).toBe(4)
  })

  it('orders the scenarios from slowest attacker to fastest', () => {
    const analysis = analysePassword('Tr0ub4dour&3')!
    const [online, fast, slow] = analysis.crackTimes
    // A throttled login endpoint is far slower than a GPU, and a slow KDF
    // (bcrypt/Argon2id) is a million times slower than a plain fast hash.
    expect(online.seconds).toBeGreaterThan(slow.seconds)
    expect(slow.seconds).toBeGreaterThan(fast.seconds)
  })
})
