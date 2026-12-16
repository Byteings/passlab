/**
 * Entropy math.
 *
 * Entropy is reported in bits and assumes the attacker knows the generator's
 * configuration (length, enabled sets, word list) and tries passwords in
 * descending probability order. It measures how much an attacker must *guess*,
 * not how strong the password "feels".
 */

export function log2(n: number): number {
  return Math.log(n) / Math.LN2
}

/** Bits for each character drawn uniformly from `poolSize` symbols. */
export function entropyBits(poolSize: number, length: number): number {
  if (poolSize < 2 || length < 1) return 0
  return log2(poolSize) * length
}

/** Bits for `words` words drawn uniformly from a list of `listSize` words. */
export function passphraseEntropyBits(listSize: number, words: number): number {
  return entropyBits(listSize, words)
}

export function formatBits(bits: number): string {
  return `${bits.toFixed(1)} bits`
}

export type EntropyTier = 'weak' | 'fair' | 'strong' | 'excellent'

/**
 * Rough buckets for a status badge. The numbers come from the same guidance
 * that drives the "is this enough" advice: 50 bits is around the floor for a
 * password a throttled online attacker cannot simply grind, and 100 bits is
 * comfortably beyond any offline attack against a slow KDF.
 */
export function entropyTier(bits: number): EntropyTier {
  if (bits < 50) return 'weak'
  if (bits < 70) return 'fair'
  if (bits < 100) return 'strong'
  return 'excellent'
}
