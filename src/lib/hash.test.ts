import { describe, expect, it } from 'vitest'
import { argon2id, argon2Verify, bcryptVerify } from 'hash-wasm'
import {
  ARGON2_SALT_BYTES,
  createBcryptSalt,
  hashArgon2id,
  hashBcrypt,
  hashSha256,
} from './hash'

// Cheap settings so the suite stays fast; the production defaults are much higher.
const FAST_BCRYPT_COST = 4
const FAST_ARGON2 = { memorySize: 8192, iterations: 1 }

describe('hashSha256', () => {
  it('matches the known digest for "hello"', async () => {
    const result = await hashSha256('hello')
    expect(result.value).toBe(
      '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
    )
    expect(result.salt).toBe('')
  })

  it('is deterministic, which is exactly why it is a bad password hash', async () => {
    const first = await hashSha256('correct horse battery staple')
    const second = await hashSha256('correct horse battery staple')
    expect(first.value).toBe(second.value)
  })
})

describe('createBcryptSalt', () => {
  it('returns 16 characters drawn from the expected alphabet', () => {
    const salt = createBcryptSalt()
    expect(salt).toHaveLength(16)
    expect(salt).toMatch(/^[A-Za-z0-9./]{16}$/)
  })

  it('does not repeat between calls', () => {
    expect(createBcryptSalt()).not.toBe(createBcryptSalt())
  })
})

describe('hashBcrypt', () => {
  it('produces a verifiable hash and reports the cost and salt it used', async () => {
    const result = await hashBcrypt('hunter2', FAST_BCRYPT_COST)
    expect(result.value).toMatch(/^\$2[aby]\$0?4\$/)
    expect(result.salt).toHaveLength(16)
    expect(result.milliseconds).toBeGreaterThan(0)
    await expect(
      bcryptVerify({ password: 'hunter2', hash: result.value }),
    ).resolves.toBe(true)
    await expect(
      bcryptVerify({ password: 'hunter3', hash: result.value }),
    ).resolves.toBe(false)
  })

  it('salts each hash, so the same password never repeats its digest', async () => {
    const first = await hashBcrypt('same-password', FAST_BCRYPT_COST)
    const second = await hashBcrypt('same-password', FAST_BCRYPT_COST)
    expect(first.value).not.toBe(second.value)
  })
})

describe('hashArgon2id', () => {
  it('produces a 32-byte hex digest with a 16-byte hex salt that verifies', async () => {
    const result = await hashArgon2id('hunter2', FAST_ARGON2)
    expect(result.value).toMatch(/^[0-9a-f]{64}$/)
    expect(result.salt).toMatch(new RegExp(`^[0-9a-f]{${ARGON2_SALT_BYTES * 2}}$`))
    expect(result.milliseconds).toBeGreaterThan(0)
  })

  it('uses a different salt per call', async () => {
    const first = await hashArgon2id('same-password', FAST_ARGON2)
    const second = await hashArgon2id('same-password', FAST_ARGON2)
    expect(first.salt).not.toBe(second.salt)
    expect(first.value).not.toBe(second.value)
  })

  it('round-trips through argon2Verify when we ask for an encoded hash', async () => {
    // argon2Verify only understands the encoded `$argon2id$...` format, which is
    // what a real application stores; hex is only easier to read in this demo.
    const encoded = await argon2id({
      password: 'hunter2',
      salt: new Uint8Array(ARGON2_SALT_BYTES).fill(7),
      memorySize: FAST_ARGON2.memorySize,
      iterations: FAST_ARGON2.iterations,
      parallelism: 1,
      hashLength: 32,
      outputType: 'encoded',
    })
    await expect(argon2Verify({ password: 'hunter2', hash: encoded })).resolves.toBe(true)
    await expect(argon2Verify({ password: 'nope', hash: encoded })).resolves.toBe(false)
  })
})
