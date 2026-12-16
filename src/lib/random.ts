/**
 * Cryptographically secure randomness helpers.
 *
 * SECURITY: every random value in this app comes from `crypto.getRandomValues`.
 * `Math.random()` is a PRNG seeded from time/internal state and is trivially
 * predictable once an attacker observes a few outputs, which would let them
 * reconstruct generated passwords. It is never used here.
 *
 * SECURITY: `randomInt` uses rejection sampling. A naive `value % max` gives
 * lower numbers a slightly higher probability whenever `max` does not divide
 * 2^32. That bias shrinks the real keyspace and is measurable with enough
 * samples, so we discard the incomplete final block of the 32-bit range.
 */

/** Fills `dest` with random words. Injectable so tests can drive a fake source. */
export type RandomSource = (dest: Uint32Array) => void

const webCryptoSource: RandomSource = (dest) => {
  crypto.getRandomValues(dest)
}

/**
 * Uniform integer in [0, maxExclusive).
 * Rejects the top, incomplete block of the 2^32 range so every value is
 * equally likely (modulo bias elimination).
 */
export function randomInt(
  maxExclusive: number,
  source: RandomSource = webCryptoSource,
): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive < 1) {
    throw new Error('randomInt: maxExclusive must be a positive integer')
  }
  if (maxExclusive > 0x100000000) {
    throw new Error('randomInt: maxExclusive must be <= 2^32')
  }

  const range = 0x100000000
  const limit = Math.floor(range / maxExclusive) * maxExclusive
  const buf = new Uint32Array(1)

  // Expected iterations < 2; the loop only spins when we land in the rejected tail.
  for (;;) {
    source(buf)
    const value = buf[0] as number
    if (value < limit) return value % maxExclusive
  }
}

/** Uniform random byte array (used for salts). */
export function randomBytes(length: number): Uint8Array {
  const out = new Uint8Array(length)
  crypto.getRandomValues(out)
  return out
}

/** Uniformly picks one element. */
export function pickOne<T>(items: readonly T[], source: RandomSource = webCryptoSource): T {
  const index = randomInt(items.length, source)
  const value = items[index]
  if (value === undefined) throw new Error('pickOne: empty collection')
  return value
}

/**
 * Fisher–Yates shuffle, in place. Every permutation is equally likely only if
 * the index draw is unbiased, which is why this uses `randomInt` and not modulo.
 */
export function shuffle<T>(items: T[], source: RandomSource = webCryptoSource): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, source)
    const a = items[i] as T
    const b = items[j] as T
    items[i] = b
    items[j] = a
  }
  return items
}
