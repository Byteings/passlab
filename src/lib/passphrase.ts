import { passphraseEntropyBits } from './entropy'
import { pickOne, shuffle, type RandomSource } from './random'
import { WORD_LIST, WORD_LIST_SIZE } from './wordlist'

export const MIN_WORDS = 3
export const MAX_WORDS = 12

export interface PassphraseOptions {
  wordCount: number
  separator: string
}

export const DEFAULT_PASSPHRASE: PassphraseOptions = {
  wordCount: 5,
  separator: '-',
}

/**
 * Generates a passphrase by drawing `wordCount` words uniformly from the
 * embedded list (with replacement, so repeated words are possible and the
 * entropy formula stays exact).
 *
 * SECURITY: words are drawn with replacement rather than shuffled-and-sliced,
 * because without replacement each later word has fewer candidates and the
 * simple `words * log2(listSize)` figure would overstate the real strength.
 */
export function generatePassphrase(
  options: PassphraseOptions,
  source?: RandomSource,
): string {
  const count = Math.trunc(options.wordCount)
  if (count < MIN_WORDS || count > MAX_WORDS) {
    throw new Error(`generatePassphrase: word count must be ${MIN_WORDS}–${MAX_WORDS}`)
  }

  const words: string[] = []
  for (let i = 0; i < count; i++) {
    words.push(pickOne(WORD_LIST, source))
  }

  // Shuffle adds nothing to entropy (the positions are already random draws),
  // but keeps output from looking like it has an order.
  return shuffle(words, source).join(options.separator)
}

export function passphraseEntropy(options: PassphraseOptions): number {
  return passphraseEntropyBits(WORD_LIST_SIZE, Math.trunc(options.wordCount))
}
