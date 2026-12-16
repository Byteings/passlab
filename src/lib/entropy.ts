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
