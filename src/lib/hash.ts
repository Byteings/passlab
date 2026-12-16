/**
 * Hashing demos.
 *
 * SECURITY: the point of this module is to *show* why unsalted, fast hashes are
 * unusable for passwords, so it deliberately includes one. `hashSha256` is here
 * as a teaching counter-example, not as something to copy into a real app: it
 * is fast by design, and the same password always yields the same digest, so
 * an attacker can precompute a table once and match every leaked hash against
 * it instantly.
 *
 * SECURITY: the salted, deliberately slow functions below get their salt from
 * `crypto.getRandomValues` - never from a counter, the password, or the time.
 * A predictable salt defeats the whole purpose, because it lets an attacker
 * build one rainbow table that covers all users instead of one per user.
 */

import { argon2id, bcrypt, sha256 } from 'hash-wasm'
import { randomBytes, randomInt } from './random'

/** bcrypt cost factors below 10 are only interesting as a speed comparison. */
export const BCRYPT_MIN_COST = 4
export const BCRYPT_MAX_COST = 14
export const DEFAULT_BCRYPT_COST = 12

/** Argon2 memory is expressed in KiB (1024 bytes), matching hash-wasm. */
export const ARGON2_MIN_MEMORY = 8192
export const ARGON2_MAX_MEMORY = 131072
export const DEFAULT_ARGON2_MEMORY = 65536
export const ARGON2_MIN_ITERATIONS = 1
export const ARGON2_MAX_ITERATIONS = 10
export const DEFAULT_ARGON2_ITERATIONS = 2

/** Argon2 parallelism must stay at 1 in the browser: hash-wasm runs single-threaded. */
export const ARGON2_PARALLELISM = 1

export const ARGON2_SALT_BYTES = 16

export interface HashResult {
  /** The digest, hex for SHA-256/Argon2id and the full encoded string for bcrypt. */
  value: string
  /** Human readable salt, empty when the algorithm does not use one. */
  salt: string
  /** Wall-clock time. This is the number that makes slow hashes slow. */
  milliseconds: number
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = ''
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, '0')
  }
  return hex
}

/**
 * Unsalted SHA-256. Identical input always produces identical output, and one
 * modern GPU does billions of these per second.
 */
export async function hashSha256(password: string): Promise<HashResult> {
  const started = performance.now()
  const value = await sha256(password)
  return { value, salt: '', milliseconds: performance.now() - started }
}

/**
 * bcrypt requires exactly 16 printable ASCII bytes as its salt. The character
 * set below is the alphabet bcrypt's own base64 variant expects, so we draw
 * each character with the rejection-sampled `randomInt` rather than rounding a
 * random byte down (which would bias toward the start of the alphabet).
 */
const BCRYPT_SALT_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789./'

export function createBcryptSalt(): string {
  let salt = ''
  for (let index = 0; index < 16; index += 1) {
    salt += BCRYPT_SALT_ALPHABET[randomInt(BCRYPT_SALT_ALPHABET.length)]
  }
  return salt
}

/**
 * bcrypt. Cost is logarithmic: each extra unit doubles the work, so cost 12 is
 * ~256x slower than cost 4. The cost is embedded in the output string, which is
 * how a verifier knows how many rounds to run.
 */
export async function hashBcrypt(password: string, cost: number): Promise<HashResult> {
  const salt = createBcryptSalt()
  const started = performance.now()
  const value = await bcrypt({
    password,
    salt,
    costFactor: cost,
    outputType: 'encoded',
  })
  return { value, salt, milliseconds: performance.now() - started }
}

export interface Argon2Settings {
  /** Memory in KiB. Argon2 is memory-hard: this is what makes GPU/ASIC attacks expensive. */
  memorySize: number
  iterations: number
}

/**
 * Argon2id with a fresh 16-byte salt.
 *
 * Argon2id is the current default recommendation (RFC 9106) for new password
 * storage: it mixes the side-channel resistance of Argon2i with the
 * GPU-resistance of Argon2d, and its memory cost cannot be traded away for
 * parallel hardware the way bcrypt's CPU cost can.
 */
export async function hashArgon2id(
  password: string,
  settings: Argon2Settings,
): Promise<HashResult> {
  const salt = randomBytes(ARGON2_SALT_BYTES)
  const started = performance.now()
  const value = await argon2id({
    password,
    salt,
    memorySize: settings.memorySize,
    iterations: settings.iterations,
    parallelism: ARGON2_PARALLELISM,
    hashLength: 32,
    outputType: 'hex',
  })
  return { value, salt: bytesToHex(salt), milliseconds: performance.now() - started }
}
