/**
 * Character sets and the pool builder.
 *
 * Look-alike characters are stripped per character, not per string, so removing
 * them never silently drops the whole set (e.g. the number set still contains
 * 2–9 after 0 and 1 are gone).
 */

export const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz'
export const NUMBERS = '0123456789'
export const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?/'

/**
 * Characters that are easy to confuse when a password is read off a screen or
 * copied by hand: zero/letter-O, one/letter-l/letter-I (and backtick/quote
 * pairs are avoided in SYMBOLS already).
 */
export const LOOK_ALIKES = new Set(['0', 'O', '1', 'l', 'I'])

export interface CharsetOptions {
  uppercase: boolean
  lowercase: boolean
  numbers: boolean
  symbols: boolean
  excludeLookAlikes: boolean
}

export function stripLookAlikes(chars: string): string {
  return [...chars].filter((c) => !LOOK_ALIKES.has(c)).join('')
}

/** The enabled sets, already filtered. Order is stable (used for the guarantee). */
export function activeSets(options: CharsetOptions): string[] {
  const filter = (chars: string) =>
    options.excludeLookAlikes ? stripLookAlikes(chars) : chars

  const sets: string[] = []
  if (options.uppercase) sets.push(filter(UPPERCASE))
  if (options.lowercase) sets.push(filter(LOWERCASE))
  if (options.numbers) sets.push(filter(NUMBERS))
  if (options.symbols) sets.push(filter(SYMBOLS))
  return sets
}

/** Union of the enabled sets — the alphabet a generated password is drawn from. */
export function buildPool(options: CharsetOptions): string {
  return activeSets(options).join('')
}
