import { activeSets, buildPool, type CharsetOptions } from './charsets'
import { entropyBits } from './entropy'
import { randomInt, shuffle, type RandomSource } from './random'

export const MIN_LENGTH = 8
export const MAX_LENGTH = 128

export interface GeneratorOptions extends CharsetOptions {
  length: number
}

export const DEFAULT_OPTIONS: GeneratorOptions = {
  length: 20,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
  excludeLookAlikes: false,
}

/**
 * Generates a password that is uniform over the configured pool *except* for
 * one forced character per enabled set.
 *
 * SECURITY: one character from each enabled set is seeded first, then the
 * remainder is drawn uniformly from the union and the whole thing is shuffled
 * with an unbiased Fisher–Yates. Seeding first and shuffling after keeps the
 * "at least one of each" guarantee without making later positions predictable
 * (a common bug is appending the guaranteed characters at the end).
 */
export function generatePassword(
  options: GeneratorOptions = DEFAULT_OPTIONS,
  source?: RandomSource,
): string {
  const sets = activeSets(options)
  if (sets.length === 0) {
    throw new Error('generatePassword: enable at least one character set')
  }

  const length = Math.trunc(options.length)
  if (length < MIN_LENGTH || length > MAX_LENGTH) {
    throw new Error(
      `generatePassword: length must be between ${MIN_LENGTH} and ${MAX_LENGTH}`,
    )
  }
  if (length < sets.length) {
    throw new Error('generatePassword: length is too small for the enabled sets')
  }

  const pool = buildPool(options)
  const chars: string[] = []

  // Guarantee one character from every enabled set.
  for (const set of sets) {
    chars.push(set[randomInt(set.length, source)] as string)
  }

  // Fill the rest uniformly from the union of all enabled sets.
  const poolChars = [...pool]
  while (chars.length < length) {
    chars.push(poolChars[randomInt(poolChars.length, source)] as string)
  }

  return shuffle(chars, source).join('')
}

/** Entropy of the configured generator, in bits. */
export function passwordEntropyBits(options: GeneratorOptions): number {
  return entropyBits(buildPool(options).length, options.length)
}
